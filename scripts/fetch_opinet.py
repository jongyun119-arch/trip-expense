"""오피넷 무료 API(전국 주유소 평균가격, avgAllPrice)로 오늘의 전국 평균 유가를 받아 data/fuel.json에 쌓는다.
인증키는 깃허브 저장소 Settings → Secrets → Actions의 OPINET_KEY에 넣는다(페이지에는 드러나지 않음)."""
import json, os, pathlib, sys, urllib.request
KEY = os.environ.get('OPINET_KEY', '').strip()
if not KEY:
    print('OPINET_KEY 비밀값이 아직 없어 건너뜁니다'); sys.exit(0)
out = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'fuel.json'
url = f'https://www.opinet.co.kr/api/avgAllPrice.do?out=json&certkey={KEY}'
with urllib.request.urlopen(url, timeout=30) as r: res = json.load(r)
oil = res.get('RESULT', {}).get('OIL', [])
if not oil: sys.exit(f'응답에 유가가 없습니다: {str(res)[:200]}')
db = json.loads(out.read_text('utf-8')) if out.exists() else {'prices': {}}
for o in oil:
    t = str(o.get('TRADE_DT', '')); code = o.get('PRODCD'); price = o.get('PRICE')
    if len(t) != 8 or not code or price in (None, ''): continue
    d = f'{t[:4]}-{t[4:6]}-{t[6:]}'
    db['prices'].setdefault(d, {})[code] = round(float(price), 2)   # B027 보통휘발유, D047 경유, K015 자동차용부탄(원/ℓ) 등
db['prices'] = dict(sorted(db['prices'].items()))
db['updated'] = max(d for d, v in db['prices'].items() if 'B027' in v)   # 주 단위 LPG(kg) 자료는 앞날까지 채워져 있어 제외; db['source'] = '오피넷 전국 주유소 평균판매가격'
out.write_text(json.dumps(db, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print('저장:', db['updated'], {o.get('PRODCD'): o.get('PRICE') for o in oil})
