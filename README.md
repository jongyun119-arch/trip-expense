# 출장비 정산 도우미 (외부망·모바일판)

휴대폰에서 출장을 한 건씩 입력해 **출장비 세부계산내역 PDF·엑셀**과 **출장 건별 영수증 PDF**를 만듭니다.
한국산업인력공단 여비규칙(국내여비 별표1, 자가용 별표5)과 정산 관행을 따릅니다.

- `index.html` : 앱 전체(한 파일). 깃허브 Pages로 배포하면 휴대폰 주소창에서 바로 열립니다.
- `data/fuel.json` : 오피넷 전국 주유소 평균판매가격(일별). 2026년분은 오피넷 통계 내려받기 자료로 넣었고, 이후는 Actions가 매일 추가합니다.
- `scripts/fetch_opinet.py` : 매일 실행(.github/workflows/fuel.yml). 저장소 Secrets에 `OPINET_KEY`(오피넷 무료 API 인증키) 필요.
- `scripts/import_opinet_csv.py`, `scripts/import_opinet_lpg.py` : 오피넷 통계 내려받기 CSV를 합칠 때 사용.

입력 내용과 영수증은 휴대폰 브라우저 안에만 저장되고 서버로 보내지 않습니다.
