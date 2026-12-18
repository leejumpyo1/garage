/**
 * GARAGE · 우리 차 관리 — 고객용 Google 시트 백엔드 (무료, 고객 본인 드라이브에 저장)
 *
 * 1) 새 Google 시트 → 확장 프로그램 → Apps Script → 이 코드를 붙여넣기
 * 2) 아래 PASSWORD를 원하는 비밀번호로 바꾸기
 * 3) 배포 → 새 배포 → 유형: 웹 앱 / 실행 사용자: 나 / 액세스: 모든 사용자
 * 4) 나온 URL과 비밀번호를 앱의 "구글 시트 연결"에 입력
 *
 * 형식은 "우리 달력" Code.gs와 같아서, 우리 달력 시트에도 그대로 연결됩니다.
 */
const PASSWORD = 'CHANGE-ME';
const SHEET_NAME = 'events';
const COLS = ['id','type','title','date','time','endTime','place','note','who','repeat','doneOn','createdAt','updatedAt','by'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), COLS.length).setNumberFormat('@');
  }
  return sh;
}
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const authOk_ = k => PASSWORD && PASSWORD !== 'CHANGE-ME' && String(k || '') === PASSWORD;

function readAll_() {
  const sh = sheet_(), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, COLS.length).getDisplayValues().filter(r => r[0]).map(r => {
    const o = {}; COLS.forEach((c, i) => o[c] = r[i]);
    try { o.doneOn = o.doneOn ? JSON.parse(o.doneOn) : {}; } catch (e) { o.doneOn = {}; }
    o.createdAt = Number(o.createdAt) || 0; o.updatedAt = Number(o.updatedAt) || 0;
    return o;
  });
}
function findRow_(sh, id) {
  const n = sh.getLastRow() - 1; if (n <= 0) return -1;
  const ids = sh.getRange(2, 1, n, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return -1;
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!authOk_(p.key)) return out_({ ok: false, error: 'auth' });
  return out_({ ok: true, events: readAll_() });
}
function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  if (!authOk_(b.key)) return out_({ ok: false, error: 'auth' });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = sheet_();
    if (b.action === 'save' && b.event && b.event.id) {
      const row = COLS.map(c => c === 'doneOn' ? JSON.stringify(b.event.doneOn || {}) : (b.event[c] == null ? '' : String(b.event[c]).slice(0, 5000)));
      const r = findRow_(sh, String(b.event.id));
      sh.getRange(r > 0 ? r : sh.getLastRow() + 1, 1, 1, COLS.length).setNumberFormat('@').setValues([row]);
      return out_({ ok: true });
    }
    if (b.action === 'delete' && b.id) { const r = findRow_(sh, String(b.id)); if (r > 0) sh.deleteRow(r); return out_({ ok: true }); }
    return out_({ ok: false, error: 'unknown_action' });
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
