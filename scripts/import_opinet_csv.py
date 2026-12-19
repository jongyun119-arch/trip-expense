"""오피넷 '주유소 평균판매가격(제품별)' 내려받기 파일(CSV, cp949)을 data/fuel.json에 합친다.
사용: python scripts/import_opinet_csv.py 내려받은파일.csv
열 이름(고급휘발유·보통휘발유·자동차용경유·실내등유·자동차용부탄)으로 제품을 찾는다."""
import csv, io, json, re, sys, pathlib
CODES = {'고급휘발유':'B034', '보통휘발유':'B027', '자동차용경유':'D047', '실내등유':'C004', '자동차용부탄':'K015'}
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'data' / 'fuel.json'
raw = pathlib.Path(sys.argv[1]).read_bytes()
for enc in ('utf-8-sig', 'cp949'):
    try: text = raw.decode(enc); break
    except UnicodeDecodeError: pass
rows = list(csv.reader(io.StringIO(text)))
head = [h.strip().replace(' ', '') for h in rows[0]]
cols = {i: CODES[h] for i, h in enumerate(head) if h in CODES}
db = json.loads(out.read_text('utf-8')) if out.exists() else {'prices': {}}
n = 0
for r in rows[1:]:
    m = re.match(r'(\d{4})\D+(\d{1,2})\D+(\d{1,2})', r[0].strip()) if r else None
    if not m: continue
    d = f'{m[1]}-{int(m[2]):02d}-{int(m[3]):02d}'
    day = db['prices'].setdefault(d, {})
    for i, code in cols.items():
        try: day[code] = round(float(r[i].replace(',', '')), 2)
        except (ValueError, IndexError): pass
    n += 1
db['prices'] = dict(sorted(db['prices'].items()))
db['updated'] = max(db['prices'])
db['source'] = '오피넷 전국 주유소 평균판매가격'
out.write_text(json.dumps(db, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print(f'{n}일 반영, 마지막 날짜 {db["updated"]}, 제품 {sorted(set(cols.values()))}')
