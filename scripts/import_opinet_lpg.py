"""오피넷 'LPG충전소 제품별 평균판매가격'(주 단위, 원/kg, cp949 CSV)을 data/fuel.json의 K015kg(일반부탄 원/kg)로 합친다.
기간 '26년01월1주'는 그 달 1~7일, 2주 8~14일, 3주 15~21일, 4주 22~28일, 5주 29일~말일로 펼친다."""
import calendar, csv, io, json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent; out = root / 'data' / 'fuel.json'
raw = pathlib.Path(sys.argv[1]).read_bytes()
for enc in ('utf-8-sig', 'cp949'):
    try: text = raw.decode(enc); break
    except UnicodeDecodeError: pass
rows = list(csv.reader(io.StringIO(text))); head = [h.replace(' ', '') for h in rows[0]]
col = next(i for i, h in enumerate(head) if '부탄' in h)
db = json.loads(out.read_text('utf-8')) if out.exists() else {'prices': {}}
weeks = {}
for r in rows[1:]:
    m = re.match(r'(\d{2,4})년\s*(\d{1,2})월\s*(\d)주', r[0].strip()) if r else None
    if not m: continue
    y = int(m[1]); y = y + 2000 if y < 100 else y; mo, w = int(m[2]), int(m[3])
    weeks[(y, mo, w)] = round(float(r[col].replace(',', '')), 2)
n = 0
for (y, mo, w), v in weeks.items():
    last = calendar.monthrange(y, mo)[1]
    a, b = (w - 1) * 7 + 1, (last if w >= 5 or (w == 4 and (y, mo, 5) not in weeks) else w * 7)
    for d in range(a, min(b, last) + 1):
        db['prices'].setdefault(f'{y}-{mo:02d}-{d:02d}', {})['K015kg'] = v; n += 1
db['prices'] = dict(sorted(db['prices'].items()))
out.write_text(json.dumps(db, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print(f'{len(weeks)}주, {n}일에 일반부탄(원/kg) 반영')
