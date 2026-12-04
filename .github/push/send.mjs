// 3초식단 매일 알림 보내기 — GitHub Actions가 매시간 돌린다.
// 정한 시간이 됐고, 오늘 아직 아무것도 안 적었고, 오늘 아직 안 보낸 사람에게만 한 번.
import webpush from 'web-push';
const KEY = 'AIzaSyD17qEFamnJnI6QareudsE6_Cy7hoQ7THg';
const DB = 'https://firestore.googleapis.com/v1/projects/chosikdan/databases/(default)/documents/push';
const PUB = 'BOnXuCxPRwc8uQej7lgSL_HhuIx0-ht_C_G8Ap3ERwxZQgJJrL1gi1fO71Mt8oVGH6oE_ateW6UA7rwKHEMox1g';
if (!process.env.VAPID_PRIVATE) { console.log('VAPID_PRIVATE 비밀값이 없어서 건너뜀'); process.exit(0); }
webpush.setVapidDetails('https://3cho.kr', PUB, process.env.VAPID_PRIVATE);

const now = new Date(Date.now() + 9 * 3600e3);            // 한국 시간
const today = now.toISOString().slice(0, 10), hour = now.getUTCHours();
const MSG = [
  '오늘 먹은 거 하나만 적어요. 3초면 끝나요.',
  '하루 빠져도 괜찮아요. 오늘 하나만 적으면 다시 이어져요.',
  '단백질 오늘 얼마나 먹었는지 확인해 볼까요?',
  '음식 이름만 검색해서 누르면 끝이에요.',
  '운동했으면 세트 하나만 적어 둬요. 다음 무게 정할 때 써요.',
  '오늘 한 끼만 적어도 충분해요.',
];
const doy = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5);

const val = f => f ? (f.stringValue ?? (f.integerValue != null ? +f.integerValue : f.booleanValue)) : undefined;
async function patch(name, fields) {
  const v = x => typeof x === 'boolean' ? { booleanValue: x } : { stringValue: String(x) };
  const f = {}; Object.keys(fields).forEach(k => f[k] = v(fields[k]));
  const q = Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&');
  const r = await fetch(`https://firestore.googleapis.com/v1/${name}?${q}&key=${KEY}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: f }) });
  if (!r.ok) console.log('patch fail', r.status, await r.text());
}
let docs = [], tok = '';
do {
  const r = await fetch(`${DB}?pageSize=300&key=${KEY}${tok ? '&pageToken=' + tok : ''}`); const j = await r.json();
  if (j.error) { console.log('읽기 실패', j.error.message); process.exit(1); }
  docs = docs.concat(j.documents || []); tok = j.nextPageToken || '';
} while (tok);

let sent = 0, skip = 0, dead = 0, i = 0;
for (const d of docs) {
  const F = d.fields || {}, on = val(F.on), h = val(F.h), last = val(F.last), done = val(F.sent);
  // 정한 시간 ~ 2시간 늦게까지 (깃허브 예약 실행이 늦어질 때 대비)
  if (!on || h == null || hour < h || hour > h + 2 || last === today || done === today) { skip++; continue; }
  let sub; try { sub = JSON.parse(val(F.sub)); } catch (_) { skip++; continue; }
  const body = MSG[(doy + (i++)) % MSG.length];
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title: '3초식단', body, url: './?from=push' }), { TTL: 3 * 3600, urgency: 'normal' });
    await patch(d.name, { sent: today }); sent++;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { await patch(d.name, { on: false, dead: true }); dead++; }
    else console.log('send fail', e.statusCode, String(e.body || e.message).slice(0, 200));
  }
}
console.log(`${today} ${hour}시 · 전체 ${docs.length} · 보냄 ${sent} · 건너뜀 ${skip} · 만료 ${dead}`);
