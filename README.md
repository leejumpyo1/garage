# REDLINE · Car care, game on (우리 차 관리)

게임(NFS/GTA) 스타일 자동차 관리 웹 앱. 언어: Русский / English (자동 감지 + 설정에서 변경, 한국어는 v1.4에서 제거). 하나의 앱, 고객(차고)마다 따로 분리된 데이터베이스.

## 구조
- `index.html` — 앱 전체 (GitHub Pages, PWA)
- `supabase.sql` — 클라우드 DB 스키마 (Supabase 프로젝트 `garage`, 서울 리전, 이미 적용됨)
- `sheets/Code.gs` — 고객 본인 Google 시트용 백엔드 (우리 달력 Code.gs와 같은 형식)

## 데이터 모드
| 모드 | 저장 위치 | 대상 |
|---|---|---|
| ☁️ 계정 | Supabase (`garages` → `garage_members` → `records`) | 판매용 기본. 이메일 가입, 초대 코드로 가족 참여 |
| 📗 구글 시트 | 고객 본인 드라이브 | 무료 플랜 / 우리 달력 사용자 |
| 🎮 체험 | 휴대폰 localStorage | 구매 전 체험 |

- 차고별 분리: RLS `is_member(garage_id)` — 다른 차고 데이터는 읽기·쓰기 불가 (테스트 완료)
- `garages.plan` 컬럼: 나중에 유료 플랜(차량 수 제한 등)에 사용
- 모든 저장은 먼저 휴대폰 대기열 → 인터넷 되면 업로드 (오프라인 OK)

## 레코드 형식 (`records.type`)
- `log` 주유/정비: `{kind, amount, liters, odo, cat, memo}`
- `cfg` 교체 주기 (id `carcfg-<차>`): `{항목: [km, 개월]}`
- `car` 차량 정보 (id `carinfo-<차>`): `{name, model, year, plate, body, color, fuel, owner, insExp, inspDue, tire, oil, memo}`
- `driver` 드라이버 (id `driver-<키>`): `{name, nick, avatar, lic, licDate, renew, car, motto}`

시트 모드에서는 `car_log / car_cfg / car_info / car_driver` 타입으로 저장되어 우리 달력의 🚗 우리 차 관리와 기록을 공유합니다.

## 게임 요소
- 정비 수배 레벨(★): 긴급 미션 ×2 + 곧 할 미션
- XP: 주유 10, 정비 25, 소모품 미션 +15, 주행거리 입력 +5 → 레벨·랭크 (ROOKIE → STREET → RACER → PRO → LEGEND)
- 업적 9개, MISSION PASSED / LEVEL UP 연출

## 차량 사진 (v1.1)
- ☁️ 계정: Supabase Storage 버킷 `car-photos` (비공개, 경로 `<garage_id>/<차>-<ts>.jpg`, 차고 멤버만 접근), 1280px JPEG
- 📗 시트 / 🎮 체험: 휴대폰에만 저장 (720px JPEG, localStorage) — 시트 셀 용량 제한 때문
- 사진이 없으면 차종(세단·SUV·해치백·경차·밴·트럭) + 색상 일러스트

## 소스
`src/` 의 파일을 합쳐서 `index.html` 생성 (style + extra.css + body.html + app.js).

## Telegram Mini App (v1.9)
- Тот же `index.html`: если открыт внутри Telegram (`Telegram.WebApp.initData`), включаются expand, тёмные цвета, BackButton для окон, вибрация, язык из Telegram
- Вход через Telegram: Edge Function `tg-auth` (verify_jwt=false) проверяет подпись initData токеном бота → пользователь `tg<id>@tg.redline.app` → сессия Supabase
- Секрет `TG_BOT_TOKEN` задаётся в Supabase → Edge Functions → Secrets
- Бот: @BotFather → /newapp (или Menu Button) → URL https://leejumpyo1.github.io/garage/
