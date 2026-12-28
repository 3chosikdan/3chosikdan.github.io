/* 머신 사용법 화면: move.html(전체 목록, ?t= ?n= 옛 주소)과 move/*.html(하나씩 따로 된 페이지)이 같이 쓴다.
   move/*.html은 window.MOVE_T(동작 이름)와 window.MOVE_ROOT('../')를 먼저 적어 둔다. 글을 고치면 gen_moves.js를 다시 돌린다. */
(function(){
const ROOT = window.MOVE_ROOT || '';
const pageOf = id=>ROOT+'move/'+id.replace(/_/g,'-')+'.html';
const J = (w,a,b)=>{ w = String(w); const c = w.charCodeAt(w.length-1); return c>=0xAC00 && c<=0xD7A3 ? ((c-0xAC00)%28 ? a : b) : a+'('+b+')'; };
const $ = s=>document.querySelector(s);
const esc = s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dark = !window.MOVE_SSR && document.documentElement.classList.contains('dark');
const MUS = { chest:'가슴', frontdelt:'전면 어깨', sidedelt:'측면 어깨', reardelt:'후면 어깨', lats:'광배근', uppertrap:'승모·능형근', erector:'척추기립근', biceps:'이두', triceps:'삼두', forearm:'전완', abs:'복직근', obliques:'복사근', quads:'대퇴사두', hams:'햄스트링', glutes:'대둔근', glutemed:'중둔근', adductors:'내전근', calves:'종아리' };
const GROUPS = ['가슴','등','어깨','이두','삼두','대퇴사두','햄스트링','둔근','내전','종아리','복부'];
/* ---------- 익명 사용 집계(개수만) ---------- */
function statHit(f){
  try{
    if(!/3cho\.kr$|github\.io$/.test(location.hostname)) return;
    if(/^v\./.test(f)){ const k='3cho:st:'+f; if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,'1'); }
    const d = new Date(Date.now()+9*3600e3).toISOString().slice(0,10).replace(/-/g,'');
    const P = 'projects/chosikdan/databases/(default)/documents/stats/';
    const tr = [{ fieldPath:f, increment:{ integerValue:'1' } }];
    const w = n=>({ update:{ name:P+n, fields:{} }, updateMask:{ fieldPaths:[] }, updateTransforms:tr });
    fetch('https://firestore.googleapis.com/v1/projects/chosikdan/databases/(default)/documents:commit?key=AIzaSyD17qEFamnJnI6QareudsE6_Cy7hoQ7THg',
      { method:'POST', keepalive:true, headers:{'Content-Type':'application/json'}, body:JSON.stringify({ writes:[w('all'), w('d'+d)] }) }).catch(()=>{});
  }catch(_){}
}
function mySetupFor(name){
  if(!name) return null;
  try{ const n = String(name).replace(/\s+/g,''); const L = JSON.parse(localStorage.getItem('3cho:workout:exercises')||'[]')||[];
    return L.find(x=>x && String(x.name||'').replace(/\s+/g,'')===n) || null; }catch(_){ return null; }
}
/* ---------- 근육 지도 ---------- */
function muscleSVG(side, p, s){
  if(window.MOVE_SSR) return '';
  if(window.BODYMAP){ const F = window.BODYMAP.FROM_MOVE; const P = p.map(x=>F[x]), Q = s.map(x=>F[x]);
    return window.BODYMAP.svg({ view:side, cls:'bodymap mmap', skin: dark?'#2c2c2e':'#ececf0', hair: dark?'#3a3a3c':'#d8d8de', muscle: dark?'#3a3a3c':'#dcdce2',
      fill: id=> P.indexOf(id)>=0 ? '#30d158' : Q.indexOf(id)>=0 ? '#a8e6b8' : null }); }
  const col = id=> p.indexOf(id)>=0 ? '#30d158' : s.indexOf(id)>=0 ? '#a8e6b8' : (dark?'#2c2c2e':'#e5e5ea');
  const base = dark ? '#3a3a3c' : '#d1d1d6';
  const E = (id,cx,cy,rx,ry,rot)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col(id)}"${rot?` transform="rotate(${rot} ${cx} ${cy})"`:''}/>`;
  const pair = (id,cx,cy,rx,ry,rot)=>E(id,cx,cy,rx,ry,rot?rot:0)+E(id,120-cx,cy,rx,ry,rot?-rot:0);
  let g = `<circle cx="60" cy="18" r="11" fill="${base}"/><rect x="54" y="27" width="12" height="9" rx="3" fill="${base}"/>
    <path d="M32 44 Q60 36 88 44 L92 70 Q86 104 80 116 L40 116 Q34 104 28 70 Z" fill="${base}"/>
    <path d="M40 114 L80 114 L82 128 L40 128 Z" fill="${base}"/>
    <rect x="20" y="46" width="13" height="56" rx="6" fill="${base}" transform="rotate(8 26 46)"/><rect x="87" y="46" width="13" height="56" rx="6" fill="${base}" transform="rotate(-8 94 46)"/>
    <rect x="15" y="98" width="11" height="40" rx="5" fill="${base}" transform="rotate(6 20 98)"/><rect x="94" y="98" width="11" height="40" rx="5" fill="${base}" transform="rotate(-6 100 98)"/>
    <rect x="40" y="124" width="18" height="64" rx="8" fill="${base}"/><rect x="62" y="124" width="18" height="64" rx="8" fill="${base}"/>
    <rect x="42" y="184" width="14" height="46" rx="6" fill="${base}"/><rect x="64" y="184" width="14" height="46" rx="6" fill="${base}"/>`;
  if(side==='front'){
    g += pair('frontdelt',37,52,7,8,20) + pair('sidedelt',29,57,4.5,8,10) + pair('chest',49,62,11,8.5) + pair('biceps',27,78,5,12,8) + pair('forearm',21,114,4.6,13,6)
      + `<rect x="53" y="74" width="14" height="38" rx="5" fill="${col('abs')}"/>` + pair('obliques',44,94,4.5,13) + pair('glutemed',41,121,4,6)
      + pair('quads',49,152,8.5,26) + pair('adductors',57,140,2.6,13) + pair('calves',49,206,5,14);
  } else {
    g += `<path d="M60 38 L76 50 L60 74 L44 50 Z" fill="${col('uppertrap')}"/>` + pair('reardelt',36,53,6.5,7,-20) + pair('sidedelt',29,57,4.5,8,10)
      + pair('lats',46,84,9,18,12) + pair('triceps',27,78,5,12,8) + pair('forearm',21,114,4.6,13,6)
      + `<rect x="54.5" y="76" width="4.5" height="38" rx="2" fill="${col('erector')}"/><rect x="61" y="76" width="4.5" height="38" rx="2" fill="${col('erector')}"/>`
      + pair('glutemed',41,117,4.5,6) + pair('glutes',50,126,9.5,9) + pair('hams',49,158,8,23) + pair('calves',49,203,6,15);
  }
  return `<svg viewBox="0 0 120 236" role="img" aria-label="${side==='front'?'앞':'뒤'} 근육 지도">${g}<text x="60" y="234" text-anchor="middle" font-size="9" fill="#8e8e93">${side==='front'?'앞':'뒤'}</text></svg>`;
}
/* ---------- 데이터 ---------- */
const DB = window.GYM_DB || []; const MV = window.MOVES || [];
const byId = id=>MV.find(m=>m.id===id);
function machinesOf(id){ const out = []; DB.forEach(b=>b.machines.forEach(m=>{ if(m[4]===id) out.push({ brand:b.ko, name:m[0] }); })); return out; }
const params = new URLSearchParams(window.MOVE_SSR ? '' : location.search);
let anim = null, mode = 'ok', view3d = false;
function stopAnim(){ if(anim && anim.stop) anim.stop(); anim = null; }
function startAnim(mv){
  const el = $('#anim'); if(!el || !window.RIG || !RIG.has(mv.id)) return;
  stopAnim();
  if(view3d && window.THREE){ anim = RIG.rig3D(el, mv.id, { move:mv, bad:mode==='bad', dark }); }
  else anim = RIG.rig2D(el, mv.id, { move:mv, bad:mode==='bad', dark });
  const cap = $('#cap'); if(cap) cap.innerHTML = mode==='bad'
    ? (()=>{ const bx = mv.x[RIG.badIdx ? RIG.badIdx(mv.id) : 0] || mv.x[0]; return `<b>✗ ${esc(bx[0])}</b><br>→ ${esc(bx[1])}`; })() : `<b>✓ ${esc(mv.cue[0])}</b>`;
}
window.setMode = function(m){ if(m==='bad' && window._mv) statHit('bad.'+window._mv.id); mode = m; document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on', b.dataset.m===m)); startAnim(window._mv); };
window.go3d = function(){ if(window._mv) statHit('d3.'+window._mv.id);
  const btn = $('#btn3d');
  if(view3d){ view3d = false; btn.textContent = '3D로 돌려보기'; $('#hint3d').classList.add('hide'); startAnim(window._mv); return; }
  const done = ()=>{ view3d = true; btn.textContent = '2D로 보기'; $('#hint3d').classList.remove('hide'); startAnim(window._mv); };
  if(window.THREE) return done();
  btn.textContent = '3D 불러오는 중…';
  const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  sc.onload = done; sc.onerror = ()=>{ btn.textContent = '3D를 불러오지 못했어요'; };
  document.head.appendChild(sc);
};
/* ---------- 화면 ---------- */
function hubHTML(){
  let h = `<h1>머신 사용법</h1><p class="lead">머신 이름을 치면 세팅 방법, 쓰이는 근육, 자주 하는 실수를 보여줍니다. 대부분의 동작에 애니메이션과 3D가 있어요.</p>
  <input class="search" id="q" type="search" placeholder="머신 이름 (예: 파나타 슈퍼 하이로우, 펙덱)" aria-label="머신 이름" autocomplete="off">
  <div id="qr" class="note" style="margin-top:8px;"></div>`;
  GROUPS.forEach(g=>{ const L = MV.filter(m=>m.grp===g); if(!L.length) return;
    h += `<h2>${g}</h2><div class="grid">` + L.map(m=>`<a class="tile" href="${pageOf(m.id)}">${esc(m.name)}<small>머신 ${machinesOf(m.id).length}종</small></a>`).join('') + `</div>`; });
  h += `<a class="cta" href="${ROOT||'./'}">운동 탭에서 바로 기록하기</a>`;
  return h;
}
function hub(){ statHit('v.hub'); canon('https://3cho.kr/move.html');
  document.title = '머신 사용법 — 세팅·근육·실수 체크 | 3초식단';
  $('#app').innerHTML = hubHTML();
  const q = $('#q'); q.addEventListener('input', ()=>{
    const v = q.value.trim(); const r = $('#qr');
    if(!v){ r.innerHTML=''; return; }
    const m = window.moveOf(v);
    r.innerHTML = m ? `→ <a href="${pageOf(m.id)}?n=${encodeURIComponent(v)}">${esc(m.name)} 사용법 보기</a>` : '아직 분류하지 못한 이름이에요. 아래 목록에서 골라주세요.';
  });
  q.addEventListener('keydown', e=>{ if(e.key==='Enter'){ const m = window.moveOf(q.value); if(m) location.href = `${pageOf(m.id)}?n=${encodeURIComponent(q.value.trim())}`; } });
}
function detailHTML(mv, asked){
  let h = `<h1>${esc(mv.name)}</h1>`;
  if(asked) h += `<p class="note">'${esc(asked)}'${J(asked,'은','는')} <b>${esc(mv.name)}</b> 계열이에요. 브랜드가 달라도 세팅과 궤적 원리는 같아요.</p>`;
  h += `<p class="lead">주로 <b>${mv.p.map(x=>MUS[x]).join(' · ')}</b>${mv.s.length?`, 보조로 ${mv.s.map(x=>MUS[x]).join(' · ')}`:''}${J(MUS[(mv.s.length?mv.s:mv.p).slice(-1)[0]],'을','를')} 씁니다.</p>`;
  if(mv.rig && window.RIG && RIG.has(mv.id)){
    h += `<div class="stage"><div class="anim" id="anim"></div>
      <div class="seg"><button type="button" data-m="ok" class="on" onclick="setMode('ok')">✓ 바른 동작</button><button type="button" data-m="bad" class="bad" onclick="setMode('bad')">✗ 흔한 실수</button></div>
      <div class="cap" id="cap"></div>
      <button type="button" class="btn3d" id="btn3d" onclick="go3d()">3D로 돌려보기</button>
      <p class="hint hide" id="hint3d">손가락으로 끌어서 돌려보세요 · 초록 = 주로 쓰는 근육</p></div>`;
  }
  h += `<h2>쓰이는 근육</h2><div class="mm">${muscleSVG('front', mv.p, mv.s)}${muscleSVG('back', mv.p, mv.s)}</div>
    <div class="legend"><span class="dot" style="background:#30d158"></span>주동근 ${mv.p.map(x=>MUS[x]).join(', ')}${mv.s.length?` &nbsp; <span class="dot" style="background:#a8e6b8"></span>보조 ${mv.s.map(x=>MUS[x]).join(', ')}`:''}</div>`;
  h += `<h2>세팅 체크</h2><ol class="set">${mv.set.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
  { const ex = mySetupFor(asked); const sf = mv.sf || [];
    if(ex && String(ex.setup||'').trim()) h += `<div class="myset">내 세팅 · <b>${esc(ex.setup)}</b><br><span style="opacity:.75">운동 탭 카드의 ⚙에서 바꿀 수 있어요.</span></div>`;
    else if(sf.length) h += `<div class="myset">이 머신은 <b>${sf.map(esc).join(' · ')}</b> 번호만 기억하면 돼요. 맞춘 번호를 운동 탭 카드의 ⚙에 적어두면 다음엔 바로 앉아요.</div>`; }
  h += `<h2>이렇게 움직여요</h2><div class="cue">${mv.cue.map(x=>'· '+esc(x)).join('<br>')}</div>`;
  h += `<h2>자주 하는 실수</h2><div class="ox">${mv.x.map(x=>`<div class="x"><b>✗</b> ${esc(x[0])}</div><div class="o"><b>✓</b> ${esc(x[1])}</div>`).join('')}</div>`;
  // 대체 머신
  const alts = machinesOf(mv.id); const by = {};
  alts.forEach(a=>{ (by[a.brand] = by[a.brand]||[]).push(a.name); });
  const brands = Object.keys(by);
  h += `<h2>같은 계열 머신 · ${alts.length}종</h2><p class="note">원하는 머신이 없으면 같은 계열로 바꿔도 됩니다.</p>`;
  const BSLUG = {"해머스트렝스": "hammer-strength", "파나타": "panatta", "짐80": "gym80", "사이벡스": "cybex", "라이프": "life-fitness", "임펄스": "impulse-fitness", "이카리안": "precor-icarian", "뉴텍": "newtech-wellness", "디랙스": "drax", "노틸러스": "nautilus", "아스널": "arsenal-strength", "짐레코": "gymleco", "프라임": "prime-fitness", "호이스트": "hoist-fitness", "프리모션": "freemotion-fitness", "테크노짐": "technogym", "매트릭스": "matrix-fitness", "매그넘": "matrix-magnum", "아틀란티스": "atlantis", "스타트랙": "star-trac", "바디마스터": "body-masters", "플렉스": "flex-fitness", "메덱스": "medx", "부티빌더": "booty-builder", "DHZ": "dhz-fitness", "왓슨": "watson-gym-equipment", "바디솔리드": "body-solid", "시타델": "citadel-strength", "파라마운트": "paramount-fitness"};
  h += brands.map(b=>`<div class="alt"><div class="bh"><span>${esc(b)}</span>${BSLUG[b]?`<a href="${ROOT}m/${BSLUG[b]}.html" style="font-size:12px;color:#0a8f3c">${esc(b)} 머신 전체 ›</a>`:''}</div><div class="ms">${by[b].map(esc).join(' · ')}</div></div>`).join('');
  // 같은 부위 다른 동작
  const sib = MV.filter(m=>m.grp===mv.grp && m.id!==mv.id);
  if(sib.length) h += `<h2>${mv.grp} 다른 동작</h2><div class="grid">${sib.map(m=>`<a class="tile" href="${pageOf(m.id)}">${esc(m.name)}</a>`).join('')}</div>`;
  h += `<a class="cta" href="${ROOT||'./'}">이 동작 기록하러 가기 → 운동 탭</a>`;
  return h;
}
function detail(mv, asked){
  window._mv = mv;
  statHit('v.'+mv.id);
  if(!window.MOVE_T){ document.title = `${mv.name} 사용법 — 세팅·근육·흔한 실수 | 3초식단`; canon('https://3cho.kr/move/'+mv.id.replace(/_/g,'-')+'.html'); }
  $('#app').innerHTML = detailHTML(mv, asked);
  startAnim(mv);
}
/* 옛 주소(move.html?t=…)로 들어와도 검색 로봇에게는 새 주소를 알려 준다 */
function canon(u){ let l = document.querySelector('link[rel=canonical]'); if(!l){ l = document.createElement('link'); l.rel = 'canonical'; document.head.appendChild(l); } l.href = u; }
/* 검색으로 들어온 수만 센다(어디서 왔는지 이름만) */
function fromSearch(){ try{ const h = new URL(document.referrer).hostname; const w = /(^|\.)naver\.com$/.test(h)?'naver':/(^|\.)google\.[a-z.]+$/.test(h)?'google':/(^|\.)daum\.net$/.test(h)?'daum':/(^|\.)bing\.com$/.test(h)?'bing':''; if(w) statHit('v.mv_from_'+w); }catch(_){} }
function render(){
  stopAnim();
  const t = window.MOVE_T || params.get('t'), n = params.get('n');
  let mv = t ? byId(t) : null;
  if(!mv && n) mv = window.moveOf(n);
  if(mv) detail(mv, n); else hub();
}
if(window.MOVE_SSR) window.MOVE_HTML = { hub:hubHTML, detail:detailHTML, MUS };
else { fromSearch(); render(); document.documentElement.classList.remove('wait'); }
})();
