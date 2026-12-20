/* 출장비 정산 도우미용 네이버 지도 중계 서버(Cloudflare Workers)
   - 네이버 클라우드 인증키는 이 코드에 넣지 않고, Workers 설정의 비밀 변수 NCP_ID, NCP_SECRET에 넣는다.
   - 정산 도우미 주소(ALLOW)에서 온 요청만 받는다.
   주소:
     /geo?q=대전광역시 서구 청사로 189         → 주소를 좌표로 (Geocoding)
     /route?s=경도,위도&g=경도,위도            → 자동차 길찾기 거리·시간·경로 (Directions 5)
     /map?center=경도,위도&level=12&w=600&h=320 → 지도 그림 PNG (Static Map, 경로선은 앱이 그 위에 그림)
*/
const ALLOW = ['https://jongyun119-arch.github.io'];
const SITE = 'https://jongyun119-arch.github.io/trip-expense/';
const API = 'https://maps.apigw.ntruss.com';

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {'Access-Control-Allow-Origin': ALLOW.includes(origin) ? origin : ALLOW[0], 'Vary': 'Origin'};
    if (req.method === 'OPTIONS') return new Response(null, {headers: {...cors, 'Access-Control-Allow-Methods': 'GET'}});
    if (origin && !ALLOW.includes(origin)) return new Response('forbidden', {status: 403});
    const u = new URL(req.url), q = u.searchParams;
    const ID = String(env.NCP_ID || '').trim(), SECRET = String(env.NCP_SECRET || '').trim();
    const head = {'x-ncp-apigw-api-key-id': ID, 'x-ncp-apigw-api-key': SECRET, 'Referer': SITE, 'Accept': 'application/json'};
    const json = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...cors, 'Content-Type': 'application/json; charset=utf-8'}});
    const ll = s => /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(s || '');
    try {
      if (u.pathname === '/geo') {
        const r = await fetch(`${API}/map-geocode/v2/geocode?query=${encodeURIComponent(q.get('q') || '')}`, {headers: head});
        const d = await r.json();
        if (!d.addresses) return json({error: 'geo', status: r.status, detail: d}, 502);
        return json({items: (d.addresses || []).slice(0, 5).map(a => ({name: a.roadAddress || a.jibunAddress, lng: +a.x, lat: +a.y}))}, r.status);
      }
      if (u.pathname === '/route') {
        if (!ll(q.get('s')) || !ll(q.get('g'))) return json({error: 'bad point'}, 400);
        const r = await fetch(`${API}/map-direction/v1/driving?start=${q.get('s')}&goal=${q.get('g')}&option=trafast`, {headers: head});
        const d = await r.json(); const t = d.route && d.route.trafast && d.route.trafast[0];
        if (!t) return json({error: d.message || 'no route', code: d.code, status: r.status, detail: d}, 502);
        const p = t.path, step = Math.max(1, Math.floor(p.length / 400));     // 그림용으로 점 수 줄임
        return json({distance: t.summary.distance, duration: t.summary.duration, path: p.filter((_, i) => i % step === 0 || i === p.length - 1)});
      }
      if (u.pathname === '/map') {
        if (!ll(q.get('center'))) return json({error: 'bad center'}, 400);
        const w = Math.min(1024, +q.get('w') || 600), h = Math.min(1024, +q.get('h') || 320), lv = Math.min(20, Math.max(1, +q.get('level') || 12));
        const r = await fetch(`${API}/map-static/v2/raster?w=${w}&h=${h}&center=${q.get('center')}&level=${lv}&scale=2&format=png`, {headers: head});
        if (!r.ok) return json({error: 'map ' + r.status, detail: await r.text()}, 502);
        return new Response(r.body, {headers: {...cors, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400'}});
      }
      if (u.pathname === '/check') return json({id: ID ? ID.length + '자' : '없음', secret: SECRET ? SECRET.length + '자' : '없음'});
      return json({ok: true, use: ['/geo?q=', '/route?s=&g=', '/map?center=&level=&w=&h=']});
    } catch (e) { return json({error: String(e)}, 500); }
  }
};
