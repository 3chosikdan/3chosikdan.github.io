/* 3초식단 동작 리그 v2 — 관절 키프레임 하나로 2D(SVG)와 3D(three.js)를 같이 그린다.
   좌표: x = 앞(+), y = 위(+), z = 오른쪽(+), 단위 cm. 각도는 +x 기준 반시계(도).
   기본은 옆에서 본 평면(x,y). 옆으로 벌리는 동작은 hz(손 너비)·ab(다리 벌림)·ty(몸통 회전)로 z를 쓴다.
   키프레임 A(시작) ↔ B(끝)를 왕복. bad = 흔한 실수 버전에서 덮어쓸 값. */
(function(){
'use strict';
const L = { tor:50, ua:29, fa:27, th:43, sh:43, ft:20, neck:19 };
const SW = 19, HW = 10;
const rad = d=>d*Math.PI/180;
const dir = d=>[Math.cos(rad(d)), Math.sin(rad(d))];
const add = (a,b,k)=>[a[0]+b[0]*(k==null?1:k), a[1]+b[1]*(k==null?1:k)];
const dist = (a,b)=>Math.hypot(a[0]-b[0], a[1]-b[1]);
const v3 = { add:(a,b,k)=>[a[0]+b[0]*(k==null?1:k), a[1]+b[1]*(k==null?1:k), a[2]+b[2]*(k==null?1:k)],
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len:a=>Math.hypot(a[0],a[1],a[2]),
  norm:a=>{ const l = Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; } };
function ik(root, target, l1, l2, bend){
  let d = dist(root,target); const maxd = l1+l2-0.01, mind = Math.abs(l1-l2)+0.01;
  const base = Math.atan2(target[1]-root[1], target[0]-root[0]);
  d = Math.max(mind, Math.min(maxd, d));
  const a = Math.acos((l1*l1 + d*d - l2*l2)/(2*l1*d));
  const ang = base + (bend>=0 ? a : -a);
  return [root[0]+l1*Math.cos(ang), root[1]+l1*Math.sin(ang)];
}
function ik3(S, W, l1, l2, pole){ // 3D 두 마디: 팔꿈치는 pole 쪽으로
  let u = v3.sub(W,S); let d = v3.len(u); u = v3.norm(u);
  d = Math.max(Math.abs(l1-l2)+0.01, Math.min(l1+l2-0.01, d));
  const a = Math.acos((l1*l1 + d*d - l2*l2)/(2*l1*d));
  let p = v3.sub(pole, v3.add([0,0,0], u, v3.dot(pole,u)));
  if(v3.len(p) < 1e-4) p = Math.abs(u[1])<0.9 ? [0,-1,0] : [-1,0,0];
  p = v3.norm(v3.sub(p, v3.add([0,0,0], u, v3.dot(p,u))));
  return v3.add(v3.add(S, u, l1*Math.cos(a)), p, l1*Math.sin(a));
}
const SEAT = { at:'O', c:[2,-6], len:42, th:8, ang:0 };
const backPad = (d,side,len)=>({ at:'P', along:'tor', d:d||28, side:side==null?11:side, len:len||56, th:7 });
const STAND = { at:'O', c:[6,-90], len:56, th:4, ang:0 };
// 동작별 리그 — view: 2D 시점(side·front·oblique), az: 3D 처음 각도, badIdx: 실수 문구 번호
const RIGS = {
  chest_press: {
    A:{ P:[0,0], tor:100, H:[4,45], th:5, sh:-92 }, B:{ H:[54,47] },
    bad:{ B:{ tor:80, H:[60,44] } }, hold:'H',
    props:[ SEAT, backPad(), { lever:[-12,96] } ]
  },
  incline_press: {
    A:{ P:[0,0], tor:122, H:[-14,52], th:12, sh:-80 }, B:{ H:[16,92] },
    bad:{ B:{ P:[3,8], tor:112 } }, hold:'H',
    props:[ SEAT, backPad(26,11,62), { lever:[-62,8] } ]
  },
  lat_pulldown: {
    A:{ P:[0,0], tor:98, H:[-4,106], th:4, sh:-96 }, B:{ H:[-6,47] },
    bad:{ B:{ tor:128, H:[-14,50] } }, hold:'H',
    props:[ SEAT, { at:'O', c:[33,15], len:16, th:6, ang:0 }, { cable:[-4,150] } ], bar:true
  },
  seated_row: {
    A:{ P:[0,0], tor:92, H:[57,42], th:4, sh:-96 }, B:{ H:[1,40] },
    bad:{ A:{ tor:74 }, B:{ tor:116, H:[-18,38] } }, epick:'back', hold:'H',
    props:[ SEAT, { at:'O', c:[15,38], len:30, th:6, ang:90 }, { lever:[62,92] } ]
  },
  high_row: {
    A:{ P:[0,0], tor:92, H:[44,88], th:4, sh:-96 }, B:{ H:[-8,57] },
    bad:{ B:{ tor:114, H:[-16,58] } }, epick:'back', hold:'H',
    props:[ SEAT, { at:'O', c:[15,38], len:30, th:6, ang:90 }, { lever:[18,128] } ]
  },
  shoulder_press: {
    A:{ P:[0,0], tor:95, H:[2,56], th:5, sh:-92 }, B:{ H:[-2,106] },
    bad:{ B:{ tor:114, P:[4,0], H:[8,104] } }, hold:'H',
    props:[ SEAT, backPad(30,11,60), { lever:[-40,112] } ]
  },
  leg_press: {
    A:{ P:[0,0], tor:132, F:[34,26], H:[8,-4] }, B:{ F:[68,48] },
    bad:{ A:{ F:[25,19], P:[3,6], tor:142 } }, kpick:'y', legIK:true, hold:'H',
    props:[ { at:'O', c:[-2,-6], len:34, th:8, ang:0 }, backPad(26,11,60), { plate:true } ]
  },
  leg_press_book: {  // 레그프레스(책 그림용): 등받이를 고정해 엉덩이가 뜨는 실수가 보이게
    A:{ P:[0,0], tor:132, F:[34,26], H:[8,-4] }, B:{ F:[68,48] },
    bad:{ A:{ F:[26,20], P:[5,11], tor:153, tor2:132 } }, kpick:'y', legIK:true, hold:'H', az:0.3, el:0.2,
    props:[ { at:'O', c:[-2,-6], len:34, th:8, ang:0 }, { at:'O', c:[-25.6,11.9], len:60, th:7, ang:132 }, { plate:true } ]
  },
  hack_squat: {
    A:{ P:[0,0], tor:104, F:[11,-84], H:'S+8,-6' }, B:{ P:[11,-42], F:[11,-84] },
    bad:{ B:{ P:[18,-40], tor:82 } }, kpick:'x', legIK:true, hold:'H',
    props:[ { at:'P', along:104, d:24, side:11, len:60, th:7, rail:true }, { at:'O', c:[16,-90], len:42, th:5, ang:18 } ]
  },
  leg_ext: {
    A:{ P:[0,0], tor:95, th:2, sh:-96, H:[10,-7] }, B:{ sh:4 },
    bad:{ B:{ P:[0,6], tor:112 } }, hold:'H',
    props:[ SEAT, backPad(26,11,52), { roller:'A', side:1 } ]
  },
  leg_curl_lying: {
    A:{ P:[0,0], tor:180, th:-4, sh:-2, ft:-90, H:[-62,-14] }, B:{ sh:106 },
    bad:{ B:{ P:[2,9], th:-24 } }, hold:'H', az:0.75, el:0.55,
    props:[ { at:'O', c:[-22,-10], len:104, th:6, ang:0 }, { roller:'A', side:1 } ]
  },
  // ── 가슴 ──
  decline_press: {
    A:{ P:[0,0], tor:100, H:[4,40], th:5, sh:-92 }, B:{ H:[52,22] },
    bad:{ A:{ H:[22,32] }, fast:true }, badIdx:1, hold:'H',
    props:[ SEAT, backPad(), { lever:[-14,92] } ]
  },
  pec_fly: {
    A:{ P:[0,0], tor:92, th:3, sh:-92, H:[8,46], hz:64 }, B:{ H:[40,46], hz:7 },
    bad:{ B:{ tor:78, sx:6, H:[44,40], hz:10 } }, pole:[-0.6,-0.4,0.7], view:'front',
    props:[ SEAT, backPad(28,11,58), { lever:[-2,96], z:24 } ]
  },
  cable_fly: {
    A:{ P:[0,0], tor:84, th:-90, sh:-90, ft:90, H:[14,54], hz:72 }, B:{ H:[40,26], hz:6 },
    bad:{ B:{ H:[26,36], hz:9 } }, pole:[-0.4,-0.5,0.8], view:'front',
    props:[ { cable3:[-4,104,88] }, { post:[-4,10,92], h:200 }, { at:'O', c:[6,-90], len:50, th:3, ang:0, depth:200 } ]
  },
  dip: {
    A:{ P:[0,0], tor:95, th:3, sh:-92, H:[4,30] }, B:{ H:[8,2] },
    bad:{ A:{ tor:74, H:[18,26] }, B:{ tor:80, H:[16,0] } }, epick:'back', hold:'H',
    props:[ SEAT, backPad(26,11,52), { lever:[44,20] } ]
  },
  // ── 등 ──
  tbar_row: {
    A:{ P:[0,0], tor:45, F:[8,-82], fta:0, H:[40,-16] }, B:{ H:[16,10] },
    bad:{ B:{ tor:72, H:[8,22] } }, badIdx:1, legIK:true, kpick:'x', epick:'back', hold:'H',
    props:[ { at:'P', along:'tor', d:30, side:-12, len:38, th:7 }, { lever:[96,-58] }, { at:'O', c:[10,-89], len:44, th:5, ang:0 } ]
  },
  pullover: {
    A:{ P:[0,0], tor:95, th:3, sh:-92, H:[-8,97], Ep:[-21,74] }, B:{ H:[31,32], Ep:[6,22] },
    bad:{ B:{ H:[-4,48], Ep:[6,22] } }, hold:'H',
    props:[ SEAT, backPad(28,11,56), { pad:'E', off:[0,0,5], size:[9,9,10] }, { lever:[-4,52] } ]
  },
  assist_pullup: {
    A:{ P:[0,0], tor:92, th:-95, sh:185, ft:-90, H:[4,104] }, B:{ P:[0,40] },
    bad:{ A:{ P:[0,22] } }, hold:'H',
    props:[ { at:'K', off:[-16,-6], len:34, th:6, ang:0 }, { at:'O', c:[4,108], len:8, th:5, ang:0, depth:70 }, { post:[-30,40,36], h:170, w:5 } ]
  },
  back_ext: {
    A:{ P:[0,0], tor:58, th:3, sh:-92, H:'S+8,-14' }, B:{ tor:98 },
    bad:{ B:{ tor:124 } }, hold:'none', noHandle:true,
    props:[ SEAT, backPad(40,11,22), { at:'O', c:[26,10], len:22, th:6, ang:0 } ]
  },
  rdl: {
    A:{ P:[0,0], tor:87, F:[6,-83], fta:0, H:[10.5,-4] }, B:{ P:[-21,-5], tor:13, H:[12,-47] },
    bad:{ B:{ P:[-12,-6], tor:30, tor2:-8, H:[20,-44] } }, legIK:true, kpick:'x', bar:true, hold:'H', az:0.75, reach:true,
    props:[ { at:'O', c:[6,-89], len:56, th:4, ang:0, depth:70 } ]
  },
  back_ext45: {  // 45도 백 익스텐션(로만체어): 다리는 45도로 뻗고 골반만 접었다 편다
    A:{ P:[0,0], tor:-28, th:-135, sh:-135, ft:90, H:'S+-16,-5' }, B:{ tor:39, H:'S+-1,-17' },
    bad:{ B:{ tor:66, tor2:78, H:'S+9,-14' } }, hold:'none', noHandle:true, az:0.5,
    props:[ { at:'P', along:-135, d:12, side:10, len:26, th:8 }, { at:'O', c:[-68,-54], len:10, th:10, ang:45, depth:40 }, { at:'O', c:[-66,-70], len:26, th:4, ang:-45, depth:44 }, { at:'O', c:[-24,-92], len:110, th:4, ang:0, depth:60 }, { at:'O', c:[-30,-52], len:6, th:78, ang:-35, depth:8 } ]
  },
  shrug: {
    A:{ P:[0,0], tor:90, th:-90, sh:-90, ft:90, H:'S+2,-54' }, B:{ sy:8 },
    bad:{ B:{ sy:4, H:'S+6,-34' } }, badIdx:1, hold:'H',
    props:[ { cable:[2,-88] }, { at:'O', c:[6,-89], len:50, th:4, ang:0 } ]
  },
  // ── 어깨 ──
  lateral_raise: {
    A:{ P:[0,0], tor:90, th:3, sh:-92, H:[6,8], hz:30 }, B:{ H:[6,48], hz:70 },
    bad:{ B:{ sy:8, H:[6,58], hz:66 } }, pole:[-0.5,-0.6,0.6], view:'front', noHandle:true,
    props:[ SEAT, backPad(28,11,56), { pad:'E', off:[0,5,0], size:[9,8,9] }, { lever:[-6,50], z:24 } ]
  },
  lateral_db: {  // 서서 하는 덤벨 레터럴 레이즈(책 그림용): 주머니 앞에서 시작해 몸 앞쪽 30도(견갑면)로 어깨 높이까지
    A:{ P:[0,0], tor:88, th:-90, sh:-90, ft:90, H:'S+10,-54', hz:15 }, B:{ H:'S+27,-3', hz:66 },
    bad:{ B:{ sy:7, H:'S+22,13', hz:57 } }, pole:[-0.3,0.35,0.9], view:'front', db:true, az:1.0, el:0.32,
    props:[ { at:'O', c:[4,-89], len:60, th:4, ang:0, depth:80 } ]
  },
  rear_delt: {
    A:{ P:[0,0], tor:90, th:3, sh:-92, H:[40,46], hz:8 }, B:{ H:[4,48], hz:66 },
    bad:{ B:{ H:[8,44], hz:34 } }, badIdx:1, pole:[-0.3,-0.3,0.9], view:'front',
    props:[ SEAT, { at:'P', along:'tor', d:32, side:-13, len:40, th:7 }, { lever:[12,96], z:24 } ]
  },
  // ── 팔 ──
  biceps_curl: {
    A:{ P:[0,0], tor:95, th:3, sh:-92, H:[38,15], Ep:[21,35] }, B:{ H:[28,61] },
    bad:{ B:{ tor:114, H:[22,64] } }, hold:'H',
    props:[ SEAT, { at:'O', c:[6,37], len:32, th:6, ang:-30 }, { lever:[21,33] } ]
  },
  triceps_ext: {
    A:{ P:[0,0], tor:95, th:3, sh:-92, H:[19,69], Ep:[24,42] }, B:{ H:[48,31] },
    bad:{ B:{ tor:84, H:[50,46], Ep:[30,52] } }, hold:'H',
    props:[ SEAT, backPad(28,11,52), { at:'O', c:[12,36], len:30, th:6, ang:-15 }, { lever:[24,40] } ]
  },
  // ── 하체 ──
  lunge: {
    A:{ P:[0,-4], tor:92, F:[30,-84], F2:[-38,-80], fta:0, fta2:-50, H:'S+4,6' }, B:{ P:[-2,-40] },
    bad:{ B:{ kz:13 } }, legIK:true, kpick:'x', kpick2:'x', bar:true, view:'oblique', az:0.85, hold:'H',
    props:[ { at:'O', c:[-4,-89], len:110, th:4, ang:0, depth:70 } ]
  },
  split_squat: {  // 맨몸 스플릿 스쿼트(책 그림용): 손은 골반, 상체는 살짝 숙임
    A:{ P:[0,-4], tor:82, F:[30,-84], F2:[-38,-80], fta:0, fta2:-50, H:'P+7,3' }, B:{ P:[-2,-40], tor:72 },
    bad:{ B:{ kz:13 } }, legIK:true, kpick:'x', kpick2:'x', view:'oblique', az:0.85, hold:'none', noHandle:true,
    props:[ { at:'O', c:[-4,-89], len:110, th:4, ang:0, depth:70 } ]
  },
  bss: {  // 불가리안 스플릿 스쿼트(책 그림용): 뒷발은 벤치, 상체는 숙이고, 위에서도 무릎을 다 펴지 않는다
    A:{ P:[0,-12], tor:74, F:[28,-84], F2:[-48,-43], fta:0, fta2:180, H:'P+7,3' }, B:{ P:[-9,-43], tor:58 },
    bad:{ B:{ kz:13 } }, legIK:true, kpick:'x', kpick2:'down', view:'oblique', az:0.6, hold:'none', noHandle:true,
    props:[ { at:'O', c:[-4,-89], len:120, th:4, ang:0, depth:70 }, { at:'O', c:[-56,-68], len:30, th:38, ang:0, depth:56 } ]
  },
  leg_curl_seated: {
    A:{ P:[0,0], tor:100, th:2, sh:-8, H:[14,2] }, B:{ sh:-112 },
    bad:{ B:{ P:[3,8], tor:90 } }, hold:'H',
    props:[ SEAT, backPad(26,11,52), { at:'O', c:[24,10], len:22, th:6, ang:0 }, { roller:'A', side:-1 } ]
  },
  leg_curl_book: {  // 시티드 레그컬(책 그림용): 등받이를 고정해 엉덩이가 뜨는 실수가 보이게
    A:{ P:[0,0], tor:100, th:2, sh:-8, H:[14,2] }, B:{ sh:-112 },
    bad:{ B:{ P:[6,13], tor:104 } }, hold:'H', az:0.12, el:0.15,
    props:[ SEAT, { at:'O', c:[-15.3,23.7], len:52, th:7, ang:100 }, { at:'K', off:[-8,8], len:22, th:6, ang:2 }, { roller:'A', side:-1 } ]
  },
  hip_thrust: {
    A:{ P:[0,-12], tor:147, F:[34,-26], fta:0, ab:13, H:'P+2,10' }, B:{ P:[2,22], tor:185 },
    bad:{ B:{ P:[3,27], tor:190, tor2:204 } }, legIK:true, kpick:'y', hold:'H', az:0.6,
    props:[ { at:'O', c:[-50,5], len:30, th:8, ang:0 }, { at:'P', off:[0,10], len:24, th:6, ang:0 }, { at:'O', c:[16,-30], len:90, th:3, ang:0 } ]
  },
  glute_kick: {
    A:{ P:[0,0], tor:50, th:-60, sh:-120, th2:-90, sh2:-90, ft:90, ft2:90, H:'S+14,-8' }, B:{ th:-150, sh:-166 },
    bad:{ B:{ th:-182, sh:-192, tor2:66 } }, hold:'H',
    props:[ { at:'P', along:'tor', d:28, side:-12, len:34, th:7 }, { pad:'A', only:1, off:[0,0,0], size:[16,8,10] }, { at:'O', c:[2,-89], len:40, th:4, ang:0 } ]
  },
  abduction: {
    A:{ P:[0,0], tor:100, th:2, sh:-92, ab:4, H:[8,-2], hz:28 }, B:{ ab:34 },
    bad:{ A:{ ab:0 }, B:{ ab:40 }, fast:true }, view:'front', noHandle:true,
    props:[ SEAT, backPad(26,11,52), { pad:'K', off:[0,0,8], size:[12,14,6] } ]
  },
  adduction: {
    A:{ P:[0,0], tor:100, th:2, sh:-92, ab:36, H:[8,-2], hz:28 }, B:{ ab:3 },
    bad:{ A:{ ab:40 }, B:{ ab:0 }, fast:true }, badIdx:1, view:'front', noHandle:true,
    props:[ SEAT, backPad(26,11,52), { pad:'K', off:[0,0,-8], size:[12,14,6] } ]
  },
  calf: {
    A:{ P:[0,0], tor:90, th:-90, sh:-90, ft:90, H:'S+8,6' }, B:{ P:[0,9], ft:63 },
    bad:{ B:{ P:[0,5], th:-78, sh:-102, ft:80 } }, badIdx:1, hold:'H',
    props:[ { at:'S', off:[0,8], len:22, th:7, ang:0 }, { at:'O', c:[16,-89], len:14, th:6, ang:0 } ]
  },
  // ── 복부 ──
  ab_crunch: {
    A:{ P:[0,0], tor:95, tor2:95, th:4, sh:-92, H:'S+6,6' }, B:{ tor2:38 },
    bad:{ B:{ tor:52, tor2:52 } }, badIdx:1, hold:'H',
    props:[ SEAT, { at:'S', off:[12,-6], len:6, th:22, ang:0 } ]
  },
  torso_rot: {
    A:{ P:[0,0], tor:90, th:3, sh:-92, ty:-35, handT:[16,-14,10] }, B:{ ty:35 },
    bad:{ A:{ ty:-55 }, B:{ ty:55 }, fast:true }, handT:true, pole:[0,-1,0.3], view:'front', az:1.15, el:0.7, noHandle:true,
    props:[ SEAT, { at:'O', c:[40,8], len:8, th:10, ang:0, depth:40 } ]
  },
};
const SEG_MUSCLE = { tor:['chest','lats','uppertrap','erector','abs','obliques','frontdelt','sidedelt','reardelt'], ua:['biceps','triceps','frontdelt','sidedelt','reardelt'], fa:['forearm'], th:['quads','hams','glutes','adductors','glutemed'], sh:['calves'] };

function parseRel(v, J){ if(typeof v!=='string') return v; const m = v.match(/^([A-Z][a-z]?)\+(-?[\d.]+),(-?[\d.]+)$/); return m ? [J[m[1]][0]+ +m[2], J[m[1]][1]+ +m[3]] : [0,0]; }
function lerp(a,b,t){ if(Array.isArray(a)) return a.map((v,i)=>v+(b[i]-v)*t); if(typeof a==='number') return a+(b-a)*t; return t<0.5?a:b; }
function keyframes(id, bad, ov){
  const R = RIGS[id]; const A = Object.assign({}, R.A); const B = Object.assign({}, R.A, R.B);
  if(bad && R.bad){ Object.assign(A, R.bad.A||{}); Object.assign(B, R.bad.B||{}); }
  if(ov){ Object.assign(A, ov.A||{}); Object.assign(B, ov.A||{}, ov.B||{}); }  // 그림용 자세 덮어쓰기
  return [A,B];
}
function leg2D(R, k, P, s){ // s: 1 = 오른다리(앞), -1 = 왼다리. th2·sh2·F2가 있으면 왼다리만 다르게
  const alt = s<0 && (k.F2!=null || k.th2!=null);
  const th = alt && k.th2!=null ? k.th2 : k.th, sh = alt && k.sh2!=null ? k.sh2 : k.sh, ft = alt && k.ft2!=null ? k.ft2 : k.ft;
  const F = alt && k.F2!=null ? k.F2 : k.F; const fta = alt ? (k.fta2!=null ? k.fta2 : k.fta) : k.fta;
  const o = {};
  if(R.legIK){ o.A = F; const k1 = ik(P, o.A, L.th, L.sh, 1), k2 = ik(P, o.A, L.th, L.sh, -1); const kp = (alt && R.kpick2) || R.kpick; const ax = kp==='x' ? 0 : 1; o.K = kp==='down' ? (k1[1] <= k2[1] ? k1 : k2) : (k1[ax] >= k2[ax] ? k1 : k2); }
  else { o.K = add(P, dir(th), L.th); o.A = add(o.K, dir(sh), L.sh); }
  o.sh = Math.atan2(o.A[1]-o.K[1], o.A[0]-o.K[0])*180/Math.PI;
  o.T = fta!=null ? add(o.A, dir(fta), L.ft) : add(o.A, dir(o.sh + (ft!=null ? ft : 90)), L.ft);
  return o;
}
function pose(id, t, bad, ov){
  const R = RIGS[id]; const [A,B] = keyframes(id, bad, ov);
  const DEF = { tor2:A.tor, sx:0, sy:0, kz:0, ty:0, ab:0 };
  const k = {}, rel = {}; Object.keys(B).forEach(n=>{ const a = A[n]!==undefined ? A[n] : DEF[n];
    if(typeof B[n]==='string' || typeof a==='string'){ rel[n] = [a===undefined ? B[n] : a, B[n]]; k[n] = B[n]; }
    else k[n] = a!==undefined ? lerp(a, B[n], t) : B[n]; });
  const J = {}; J.P = k.P;
  const tor2 = k.tor2!=null ? k.tor2 : k.tor;
  J.M = add(J.P, dir(k.tor), L.tor/2);
  const S0 = add(J.M, dir(tor2), L.tor/2);
  J.Hd = add(S0, dir(tor2), L.neck);
  J.S = [S0[0] + (k.sx||0), S0[1] + (k.sy||0)];
  const ty = rad(k.ty||0);
  // 다리
  const leg = { 1: leg2D(R, k, J.P, 1), '-1': leg2D(R, k, J.P, -1) };
  J.K = leg[1].K; J.A = leg[1].A; J.T = leg[1].T; J._sh = leg[1].sh; J._tor = k.tor; J._tor2 = tor2;
  // 팔 (옆 평면 기본)
  let H = rel.H ? lerp(parseRel(rel.H[0], J), parseRel(rel.H[1], J), t) : parseRel(k.H, J);
  if(R.reach){ const mx = L.ua+L.fa-0.5, dd = dist(J.S, H); if(dd > mx) H = [J.S[0]+(H[0]-J.S[0])*mx/dd, J.S[1]+(H[1]-J.S[1])*mx/dd]; }  // 팔 길이보다 멀면 손을 당겨 온다
  J.W = H;
  const flat = k.hz==null && !R.pole && !k.ty && !R.handT;
  if(flat){ const e1 = ik(J.S, H, L.ua, L.fa, 1), e2 = ik(J.S, H, L.ua, L.fa, -1); J.E = k.Ep ? (dist(e1,k.Ep) <= dist(e2,k.Ep) ? e1 : e2) : R.epick==='back' ? (e1[0] <= e2[0] ? e1 : e2) : R.epick==='front' ? (e1[0] >= e2[0] ? e1 : e2) : R.epick==='up' ? (e1[1] >= e2[1] ? e1 : e2) : (e1[1] <= e2[1] ? e1 : e2); }
  // 좌우 3D 관절
  J.side = {};
  [1,-1].forEach(s=>{
    const o = {};
    o.S = [J.S[0] + s*SW*Math.sin(ty), J.S[1], s*SW*Math.cos(ty)];
    if(R.handT){ const h = k.handT; o.W = [J.S[0] + h[0]*Math.cos(ty) + s*h[2]*Math.sin(ty), J.S[1] + h[1], -h[0]*Math.sin(ty) + s*h[2]*Math.cos(ty)]; }
    else o.W = [H[0], H[1], s*(k.hz!=null ? k.hz : SW)];
    if(flat) o.E = [J.E[0], J.E[1], s*SW];
    else { const pl = R.pole || [0,-1,0]; o.E = ik3(o.S, o.W, L.ua, L.fa, [pl[0], pl[1], s*pl[2]]); }
    const lg = leg[s]; const ab = rad((k.ab||0) * (s>0 || !R.abOne ? 1 : 0));
    const hip = [J.P[0], J.P[1], s*HW];
    const yaw = p=>{ const dx = p[0]-J.P[0]; return [J.P[0] + dx*Math.cos(ab), p[1], s*HW + s*dx*Math.sin(ab)]; };
    o.Hp = hip; o.K = yaw(lg.K); o.A = yaw(lg.A); o.T = yaw(lg.T);
    if(s>0 && k.kz){ o.K = [o.K[0], o.K[1], o.K[2] - k.kz]; }
    J.side[s] = o;
  });
  if(!flat){ J.E = [J.side[1].E[0], J.side[1].E[1]]; J.W = [J.side[1].W[0], J.side[1].W[1]]; }
  return J;
}
// 소품: 3D 상자·선·원통으로 만든다(2D는 투영)
function propsAt(id, J){
  const R = RIGS[id]; const out = [];
  const box = (c, len, th, ang, depth, z)=>out.push({ kind:'box', c:[c[0],c[1],z||0], len, th, ang:ang||0, depth:depth||44 });
  R.props.forEach(p=>{
    if(p.lever){ [1,-1].forEach(s=>out.push({ kind:'line', a:[p.lever[0], p.lever[1], s*(p.z!=null?p.z:SW)], b:J.side[s].W, w:3 })); return; }
    if(p.cable){ [1,-1].forEach(s=>out.push({ kind:'line', a:[p.cable[0], p.cable[1], s*(p.z!=null?p.z:SW)], b:J.side[s].W, w:1.5, thin:true })); out.push({ kind:'cyl', c:[p.cable[0],p.cable[1],0], r:4, len:2*SW+8 }); return; }
    if(p.cable3){ [1,-1].forEach(s=>{ const a = [p.cable3[0], p.cable3[1], s*p.cable3[2]]; out.push({ kind:'line', a, b:J.side[s].W, w:1.5, thin:true }); out.push({ kind:'box', c:[a[0],a[1],a[2]], len:8, th:8, ang:0, depth:8 }); }); return; }
    if(p.post){ [1,-1].forEach(s=>out.push({ kind:'box', c:[p.post[0], p.post[1], s*p.post[2]], len:p.w||6, th:p.h, ang:0, depth:p.w||6 })); return; }
    if(p.plate){ const ang = Math.atan2(J.A[1]-J.P[1], J.A[0]-J.P[0])*180/Math.PI; box(add(J.A, dir(ang), 3), 44, 5, ang+90); return; }
    if(p.roller){ const base = J[p.roller]; const c = add(base, dir(J._sh + 90*p.side), 8); out.push({ kind:'cyl', c:[c[0],c[1],0], r:6, len:40, pad:true }); [1,-1].forEach(s=>out.push({ kind:'line', a:[J.K[0],J.K[1],s*21], b:[c[0],c[1],s*21], w:2.5 })); return; }
    if(p.pad){ // 관절에 붙는 좌우 패드: { pad:'K'|'E'|'A', off:[x,y,z], size:[x,y,z] }
      [1,-1].forEach(s=>{ if(p.only && p.only!==s) return; const b = J.side[s][p.pad]; out.push({ kind:'box3', c:[b[0]+p.off[0], b[1]+p.off[1], b[2]+s*p.off[2]], size:p.size }); }); return; }
    if(p.at==='O'){ box(p.c, p.len, p.th, p.ang, p.depth); return; }
    if(p.off){ const b = J[p.at]; box([b[0]+p.off[0], b[1]+p.off[1]], p.len, p.th, p.ang, p.depth); return; }
    const ang = typeof p.along==='number' ? p.along : (p.along==='tor2' ? J._tor2 : J._tor);
    const base = J[p.at]; const c = add(add(base, dir(ang), p.d), dir(ang+90), p.side);
    box(c, p.len, p.th, ang, p.depth);
  });
  return out;
}
function boxCorners(p){
  if(p.kind==='box3'){ const [c,s] = [p.c,p.size]; const out=[]; [-1,1].forEach(a=>[-1,1].forEach(b=>[-1,1].forEach(d=>out.push([c[0]+a*s[0]/2, c[1]+b*s[1]/2, c[2]+d*s[2]/2])))); return out; }
  if(p.kind==='cyl'){ const out=[]; [-1,1].forEach(a=>[-1,1].forEach(b=>[-1,1].forEach(d=>out.push([p.c[0]+a*p.r, p.c[1]+b*p.r, p.c[2]+d*p.len/2])))); return out; }
  const d = dir(p.ang), n = dir(p.ang+90), out = [];
  [-1,1].forEach(a=>[-1,1].forEach(b=>[-1,1].forEach(z=>{ const q = add(add(p.c, d, a*p.len/2), n, b*p.th/2); out.push([q[0], q[1], p.c[2] + z*p.depth/2]); })));
  return out;
}
const ease = t=>0.5-0.5*Math.cos(Math.PI*t);
function phase(ms, fast){ // 0.4s 멈춤, 1.2s 수축, 0.4s 멈춤, 1.8s 이완 · 반동(fast)은 쉼 없이 1.1초
  if(fast){ const T = 1100, x = ms % T; return x < 450 ? ease(x/450) : 1-ease((x-450)/650); }
  const T = 3800, x = ms % T;
  if(x<400) return 0; if(x<1600) return ease((x-400)/1200); if(x<2000) return 1; return 1-ease((x-2000)/1800);
}
function segColor(seg, mov, base){
  if(!mov || !SEG_MUSCLE[seg]) return base;
  if((mov.p||[]).some(m=>SEG_MUSCLE[seg].indexOf(m)>=0)) return '#30d158';
  if((mov.s||[]).some(m=>SEG_MUSCLE[seg].indexOf(m)>=0)) return '#a8e6b8';
  return base;
}
function projector(R){
  const v = R.view || 'side';
  if(v==='front') return q=>[q[2], q[1]];
  if(v==='oblique') return q=>[q[0] + q[2]*0.42, q[1] + q[2]*0.16];
  if(v==='top') return q=>[q[2], -q[0]];
  return q=>[q[0], q[1]];
}
function allPoints(id, J){
  const pts = [[J.Hd[0],J.Hd[1],0],[J.M[0],J.M[1],0],[J.P[0],J.P[1],0]];
  [1,-1].forEach(s=>{ const o = J.side[s]; ['S','E','W','Hp','K','A','T'].forEach(n=>pts.push(o[n])); });
  propsAt(id,J).forEach(p=>{ if(p.kind==='line'){ pts.push(p.a, p.b); } else boxCorners(p).forEach(q=>pts.push(q)); });
  return pts;
}
function bounds(id, proj){
  let mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
  [false,true].forEach(bad=>{ for(let i=0;i<=10;i++){ const J = pose(id,i/10,bad);
    allPoints(id,J).forEach(q3=>{ const q = proj ? proj(q3) : q3; mnx=Math.min(mnx,q[0]); mny=Math.min(mny,q[1]); mxx=Math.max(mxx,q[0]); mxy=Math.max(mxy,q[1]); });
  }});
  const pad = 14; return [mnx-pad, mny-pad, mxx-mnx+pad*2, mxy-mny+pad*2];
}
function bounds3(id){
  const m = [1e9,1e9,1e9], M = [-1e9,-1e9,-1e9];
  [false,true].forEach(bad=>{ for(let i=0;i<=10;i++){ allPoints(id, pose(id,i/10,bad)).forEach(q=>{ for(let j=0;j<3;j++){ m[j]=Math.min(m[j],q[j]); M[j]=Math.max(M[j],q[j]); } }); } });
  return { min:m, c:[(m[0]+M[0])/2, (m[1]+M[1])/2, (m[2]+M[2])/2], size:Math.max(M[0]-m[0], M[1]-m[1], M[2]-m[2]) + 20 };
}
function hull(pts){
  pts = pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cr = (o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[], up=[];
  pts.forEach(p=>{ while(lo.length>=2 && cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); });
  for(let i=pts.length-1;i>=0;i--){ const p=pts[i]; while(up.length>=2 && cr(up[up.length-2],up[up.length-1],p)<=0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}

/* ---------- 2D ---------- */
function rig2D(el, id, opts){
  opts = opts||{}; const mov = opts.move; const dark = !!opts.dark; const R = RIGS[id];
  const NS = 'http://www.w3.org/2000/svg';
  const proj = projector(R);
  const [bx,by,bw,bh] = bounds(id, proj);
  const svg = document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox', `${bx} ${-(by+bh)} ${bw} ${bh}`); svg.setAttribute('class','rig2d');
  svg.setAttribute('role','img'); svg.setAttribute('aria-label', (opts.bad?'흔한 실수':'바른 동작')+' 애니메이션');
  el.innerHTML=''; el.appendChild(svg);
  const propCol = dark ? '#48484a' : '#d1d1d6', bodyCol = dark ? '#8e8e93' : '#3a3a3c', farCol = dark ? '#5a5a5e' : '#8e8e93';
  const F = q=>{ const p = proj(q.length===3 ? q : [q[0],q[1],0]); return [p[0], -p[1]]; };
  const front = (R.view==='front' || R.view==='top');
  const fast = !!(opts.bad && R.bad && R.bad.fast);
  let raf = 0, t0 = performance.now();
  const L2 = (a,b,col,w,extra)=>{ const A=F(a),B=F(b); return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${extra||''}/>`; };
  function frame(now){
    const J = pose(id, opts.fixedT!=null ? opts.fixedT : phase(now - t0, fast), opts.bad);
    let h = '';
    propsAt(id, J).forEach(p=>{
      if(p.kind==='line') h += L2(p.a, p.b, propCol, p.w, p.thin?' stroke-dasharray="3 3"':'');
      else if(p.kind==='cyl' && !front && R.view!=='oblique'){ const c = F(p.c); h += `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${p.r}" fill="${propCol}"/>`; }
      else { const pts = hull(boxCorners(p).map(F)); h += `<polygon points="${pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${propCol}"/>`; }
    });
    const col = s=>segColor(s, mov, bodyCol);
    const limbs = (s, far)=>{ const o = J.side[s]; const c = far ? (()=>farCol) : col; let x = '';
      x += L2(o.Hp, o.K, c('th'), 13) + L2(o.K, o.A, c('sh'), 9) + L2(o.A, o.T, c('sh'), 6);
      return x; };
    const arms = (s, far)=>{ const o = J.side[s]; const c = far ? (()=>farCol) : col; return L2(o.S, o.E, c('ua'), 8) + L2(o.E, o.W, c('fa'), 7); };
    const nearS = front ? 1 : 1, farS = -1;
    // 뒤쪽 팔다리 → 몸통 → 앞쪽 팔다리
    if(!front){ h += limbs(farS, true) + arms(farS, true); }
    const tc = col('tor');
    if(front){
      const a = J.side[1], b = J.side[-1];
      const quad = [a.S, b.S, b.Hp, a.Hp].map(F);
      h += `<polygon points="${quad.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${tc}" stroke="${tc}" stroke-width="10" stroke-linejoin="round"/>`;
      h += limbs(1, R.view==='top') + limbs(-1, R.view==='top');
    } else {
      h += `<polyline points="${[J.P, J.M, add(J.S, dir(J._tor2), 3)].map(q=>F(q)).map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="none" stroke="${tc}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`;
      h += limbs(nearS);
    }
    h += L2(J.S, add(J.S, dir(J._tor2), 10), bodyCol, 7);
    const hd = F(J.Hd); h += `<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="9.5" fill="${bodyCol}"/>`;
    if(front){ h += arms(1) + arms(-1); } else h += arms(nearS);
    const hand = s=>{ const c = F(J.side[s].W); return `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="3.6" fill="${dark?'#f2f2f7':'#111'}"/>`; };
    h += hand(1); if(front || R.view==='oblique') h += hand(-1);
    svg.innerHTML = h;
    if(opts.fixedT==null) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop(){ cancelAnimationFrame(raf); } };
}

/* ---------- 3D ---------- */
// 마네킹 + 스튜디오 조명: 테이퍼 팔다리, 타원체 몸통, 둥근 패드, 금속 프레임, 바닥 그림자, 일하는 근육은 수축할 때 빛난다.
const MUS3 = { chest:['chest','lats','uppertrap'], delt:['frontdelt','sidedelt','reardelt'], core:['abs','obliques','erector'], hip:['glutes'], hipside:['glutemed'],
  ua:['biceps','triceps'], fa:['forearm'], th:['quads','hams','adductors'], sh:['calves'] };
function lvl3(g, mov){ if(!mov) return 0; const L = MUS3[g]||[]; if((mov.p||[]).some(m=>L.indexOf(m)>=0)) return 2; if((mov.s||[]).some(m=>L.indexOf(m)>=0)) return 1; return 0; }
function rig3D(el, id, opts){
  opts = opts||{}; const THREE = window.THREE; if(!THREE) return null; const R = RIGS[id];
  const mov = opts.move; const dark = !!opts.dark;
  const fast = !!(opts.bad && R.bad && R.bad.fast);
  const w = el.clientWidth || 320, h = el.clientHeight || Math.round(w*0.8);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1)); renderer.setSize(w,h);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 0.95 : 0.85;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.innerHTML=''; el.appendChild(renderer.domElement); renderer.domElement.style.touchAction='none';
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, w/h, 1, 4000);
  const C = s=>new THREE.Color(s).convertSRGBToLinear();
  const junk = [];  // dispose 대상
  // 반사용 스튜디오 환경(소프트박스 3개)
  try {
    const pm = new THREE.PMREMGenerator(renderer); const env = new THREE.Scene(); env.background = C(dark?'#1a1a1c':'#8a8a90');
    const sb = (x,y,z,sx,sy,c)=>{ const m = new THREE.Mesh(new THREE.PlaneGeometry(sx,sy), new THREE.MeshBasicMaterial({ color:c, side:THREE.DoubleSide })); m.position.set(x,y,z); m.lookAt(0,0,0); env.add(m); };
    sb(0,6,4,8,3,0xffffff); sb(-6,2,-2,3,6,0xdfe8ff); sb(6,1,-3,2,5,0xfff1e0); sb(0,-5,0,12,12, dark?0x202022:0x6a6a70);
    const rt = pm.fromScene(env, 0.035); scene.environment = rt.texture; junk.push(rt, pm);
  } catch(e){}
  scene.add(new THREE.HemisphereLight(0xffffff, dark?0x1c1c1e:0x5a5a60, dark?0.25:0.22));
  const B3 = bounds3(id);
  const key = new THREE.DirectionalLight(0xfff8f0, dark?1.6:1.5); key.position.set(B3.size*0.6, B3.size*1.4, B3.size*0.9);
  key.castShadow = true; key.shadow.mapSize.set(1024,1024); key.shadow.bias = -0.0008; key.shadow.radius = 4;
  const sc = key.shadow.camera; sc.left = sc.bottom = -B3.size*0.8; sc.right = sc.top = B3.size*0.8; sc.near = 1; sc.far = B3.size*4;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(dark?0x9fffc0:0xe8fff0, dark?0.9:0.6); rim.position.set(-B3.size, B3.size*0.5, -B3.size); scene.add(rim);
  const root = new THREE.Group(); root.position.set(-B3.c[0], -B3.c[1], -B3.c[2]); scene.add(root);
  // 바닥: 그림자 받기 + 은은한 원형 무대
  const floorY = B3.min[1] - 1;
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(B3.size*4, B3.size*4), new THREE.ShadowMaterial({ opacity: dark?0.55:0.22 }));
  shadowFloor.rotation.x = -Math.PI/2; shadowFloor.position.set(B3.c[0], floorY, B3.c[2]); shadowFloor.receiveShadow = true; root.add(shadowFloor);
  { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const gr = g.createRadialGradient(128,128,0,128,128,128);
    gr.addColorStop(0, dark?'rgba(48,209,88,0.16)':'rgba(0,0,0,0.10)'); gr.addColorStop(0.55, dark?'rgba(48,209,88,0.05)':'rgba(0,0,0,0.035)'); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0,0,256,256); const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding;
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(B3.size*1.7, B3.size*1.7), new THREE.MeshBasicMaterial({ map:tx, transparent:true, depthWrite:false }));
    disc.rotation.x = -Math.PI/2; disc.position.set(B3.c[0], floorY+0.2, B3.c[2]); root.add(disc); junk.push(tx); }
  // 재질
  const skin = C(dark?'#8a8a91':'#c9c9cf');
  const skinMat = new THREE.MeshPhysicalMaterial({ color:skin, roughness:0.42, metalness:0, clearcoat:0.2, clearcoatRoughness:0.6, envMapIntensity:0.32 });
  const musMat = {}; const glowing = [];
  // opts.hot: 주동근 색을 바꾼다(책·영상용 빨강 등). opts.noSec: 보조근은 칠하지 않는다.
  function matFor(g){ let L = lvl3(g, mov); if(L===1 && opts.noSec) L = 0; if(!L) return skinMat; if(musMat[L]) return musMat[L];
    const c1 = L===2 ? (opts.hot||'#0f9d3a') : (opts.hot2||'#a8e3ba'), c2 = L===2 ? (opts.hot||'#0fae3e') : (opts.hot2||'#7fd69a');
    const m = new THREE.MeshPhysicalMaterial({ color:C(c1), roughness:0.4, clearcoat:0.3, clearcoatRoughness:0.45, emissive:C(c2), emissiveIntensity:0.1, envMapIntensity:0.32 });
    m.userData.L = L; glowing.push(m); return (musMat[L] = m); }
  const metal = new THREE.MeshStandardMaterial({ color:C(dark?'#5a5a60':'#4a4a50'), metalness:0.8, roughness:0.3, envMapIntensity:0.8 });
  const cableMat = new THREE.MeshStandardMaterial({ color:C('#1c1c1e'), metalness:0.3, roughness:0.45 });
  const padMat = new THREE.MeshStandardMaterial({ color:C(dark?'#2c2c30':'#26262a'), roughness:0.78, envMapIntensity:0.35 });
  const gripMat = new THREE.MeshStandardMaterial({ color:C('#111113'), roughness:0.85 });
  const up = new THREE.Vector3(0,1,0), vA = new THREE.Vector3(), vB = new THREE.Vector3(), vD = new THREE.Vector3();
  const sph = new THREE.SphereGeometry(1, 32, 22); junk.push(sph);
  const cylGeo = {};  // 테이퍼 원통: 위/아래 반지름 비율별 캐시
  const cylOf = (ra, rb)=>{ const k = ra+'|'+rb; if(!cylGeo[k]){ cylGeo[k] = new THREE.CylinderGeometry(rb, ra, 1, 28, 1, true); junk.push(cylGeo[k]); } return cylGeo[k]; };
  const shadowy = m=>{ m.castShadow = true; m.receiveShadow = true; return m; };
  // 테이퍼 팔다리(A쪽 반지름 ra → B쪽 rb)
  function limb(ra, rb, mat, parent){ const g = new THREE.Group();
    const cyl = shadowy(new THREE.Mesh(cylOf(ra,rb), mat)); const s1 = shadowy(new THREE.Mesh(sph, mat)); const s2 = shadowy(new THREE.Mesh(sph, mat));
    s1.scale.setScalar(ra); s2.scale.setScalar(rb); g.add(cyl,s1,s2); g.userData = { cyl, s1, s2 }; (parent||root).add(g); return g; }
  function place(g, a, b){ vA.set(a[0],a[1],a[2]||0); vB.set(b[0],b[1],b[2]||0); vD.copy(vB).sub(vA); const len = Math.max(0.01, vD.length());
    const u = g.userData; u.cyl.scale.set(1,len,1); u.cyl.position.copy(vA).add(vB).multiplyScalar(0.5); u.cyl.quaternion.setFromUnitVectors(up, vD.normalize()); u.s1.position.copy(vA); u.s2.position.copy(vB); }
  // 몸통: 골반·배·가슴 타원체 + 어깨(삼각근) + 목 + 머리
  const ell = mat=>{ const m = shadowy(new THREE.Mesh(sph, mat)); m.rotation.order = 'YXZ'; root.add(m); return m; };
  const T = { pelvis: ell(skinMat), core: ell(matFor('core')), chest: ell(matFor('chest')), head: ell(skinMat) };
  const delts = [ell(matFor('delt')), ell(matFor('delt'))];
  const glutes = [ell(matFor('hip')), ell(matFor('hip'))];
  const hipSides = lvl3('hipside', mov) ? [ell(matFor('hipside')), ell(matFor('hipside'))] : [];  // 중둔근: 골반 옆 위쪽  // 엉덩이: 골반 뒤쪽 두 덩이
  const neck = limb(4.6, 4.2, skinMat);
  const hands = [ell(skinMat), ell(skinMat)];
  const L3 = { ua:[4.9,3.9,'ua'], fa:[3.9,2.9,'fa'], th:[7.6,5.0,'th'], sh:[5.0,3.3,'sh'], ft:[3.3,2.4,null] };
  const limbs = {}; Object.keys(L3).forEach(s=>{ const [ra,rb,g] = L3[s]; limbs[s] = [limb(ra,rb, g?matFor(g):skinMat), limb(ra,rb, g?matFor(g):skinMat)]; });
  function ellAlong(m, a, b, t, rx, ry, rz, ty){ // a→b 방향으로 누운 타원체, t는 a→b 위치
    const dx = b[0]-a[0], dy = b[1]-a[1]; m.position.set(a[0]+dx*t, a[1]+dy*t, 0); m.rotation.set(0, ty, Math.atan2(dy,dx)); m.scale.set(rx, ry, rz); }
  // 소품: 개수·종류가 프레임마다 같으니 한 번 만들고 위치만 바꾼다
  const propG = new THREE.Group(); root.add(propG); const pool = [];
  const rbox = {};  // 둥근 상자 지오메트리(구를 늘려서 만듦 → 모서리 법선이 정확)
  function rboxGeo(sx, sy, sz){ const k = [sx,sy,sz].map(v=>v.toFixed(1)).join('|'); if(rbox[k]) return rbox[k];
    const r = Math.max(0.6, Math.min(4, Math.min(sx,sy,sz)*0.32)); const g = new THREE.SphereGeometry(r, 24, 16); const p = g.attributes.position;
    const sg = v=>Math.abs(v)<1e-6*r?0:Math.sign(v); const hx = Math.max(0, sx/2-r), hy = Math.max(0, sy/2-r), hz = Math.max(0, sz/2-r);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i); p.setXYZ(i, x+sg(x)*hx, y+sg(y)*hy, z+sg(z)*hz); }
    p.needsUpdate = true; g.computeBoundingSphere(); junk.push(g); return (rbox[k] = g); }
  function setProps(J){
    propsAt(id, J).filter((p,i)=>!(opts.hide||[]).includes(i)).forEach((p,i)=>{  // opts.hide: 그림용으로 소품 일부를 숨긴다
      let it = pool[i];
      if(!it || it.kind!==p.kind){ if(it) propG.remove(it.obj);
        let obj;
        if(p.kind==='line') obj = limb(p.thin?p.w*0.55:p.w*0.9, p.thin?p.w*0.55:p.w*0.9, p.thin?cableMat:metal, propG);
        else if(p.kind==='cyl'){ obj = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(p.r,p.r,p.len,28), p.pad?padMat:metal)); junk.push(obj.geometry); propG.add(obj); }
        else { const s = p.kind==='box3' ? p.size : [p.len, p.th, p.depth]; obj = shadowy(new THREE.Mesh(rboxGeo(s[0],s[1],s[2]), padMat)); propG.add(obj); }
        it = pool[i] = { kind:p.kind, obj }; }
      const o = it.obj;
      if(p.kind==='line') place(o, p.a, p.b);
      else if(p.kind==='cyl'){ o.rotation.set(Math.PI/2,0,0); o.position.set(p.c[0],p.c[1],p.c[2]); }
      else if(p.kind==='box3'){ o.position.set(p.c[0],p.c[1],p.c[2]); }
      else { o.position.set(p.c[0],p.c[1],p.c[2]); o.rotation.set(0,0,rad(p.ang)); }
    });
  }
  const wide = R.A.hz!=null || R.pole || R.handT;
  const handle = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,R.bar?90:2*SW+10,20), metal)); handle.rotation.x = Math.PI/2; if(!wide && !R.noHandle) root.add(handle); junk.push(handle.geometry);
  const gripGeo = new THREE.CylinderGeometry(2.3,2.3,12,20); junk.push(gripGeo);
  const grips = [1,-1].map(()=>{ const m = shadowy(new THREE.Mesh(gripGeo, gripMat)); m.rotation.x = Math.PI/2; if(wide && !R.noHandle) root.add(m); return m; });
  if(R.db){ const dg = new THREE.CylinderGeometry(5.2,5.2,3.4,24); junk.push(dg);  // 덤벨: 손잡이는 앞을 향하고 양끝에 원판
    grips.forEach(m=>{ m.rotation.set(0,0,Math.PI/2); [-1,1].forEach(s=>{ const d = shadowy(new THREE.Mesh(dg, metal)); d.position.y = s*7.2; m.add(d); }); }); }
  // 카메라: 화면비를 보고 전신+기구가 다 들어오게
  const az0 = opts.az!=null ? opts.az : R.az!=null ? R.az : (R.view==='front' ? 1.15 : 0.55), el0 = opts.el!=null ? opts.el : R.el!=null ? R.el : 0.26;
  let az = az0, el2 = el0, dragging=false, lx=0, ly=0;
  const fovV = cam.fov*Math.PI/180, fovH = 2*Math.atan(Math.tan(fovV/2)*cam.aspect);
  const RR = (B3.size*0.5) / Math.tan(Math.min(fovV, fovH)/2) * 1.07 * (opts.zoomOut||1);  // zoomOut: 그림용으로 한 발 물러선다
  function setCam(){ cam.position.set(RR*Math.sin(az)*Math.cos(el2), RR*Math.sin(el2), RR*Math.cos(az)*Math.cos(el2)); cam.lookAt(0,0,0); }
  setCam();
  const cvs = renderer.domElement;
  cvs.addEventListener('pointerdown', e=>{ dragging=true; auto=false; lx=e.clientX; ly=e.clientY; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener('pointermove', e=>{ if(!dragging) return; az -= (e.clientX-lx)*0.01; el2 = Math.max(-0.1, Math.min(1.3, el2 + (e.clientY-ly)*0.006)); lx=e.clientX; ly=e.clientY; setCam(); });
  cvs.addEventListener('pointerup', ()=>{ dragging=false; });
  let raf=0, t0=performance.now(), auto=opts.az==null;
  function frame(now){
    const ph = opts.fixedT!=null ? opts.fixedT : phase(now-t0, fast);
    const J = pose(id, ph, opts.bad, opts.ov);
    const ty = Math.atan2(J.side[1].S[0]-J.S[0], J.side[1].S[2]);
    ellAlong(T.pelvis, J.P, J.M, -0.05, 11, 10, 15.5, 0);
    ellAlong(T.core, J.P, J.M, 0.6, Math.hypot(J.M[0]-J.P[0], J.M[1]-J.P[1])*0.62+3, 8.6, 13.2, (ty)*0.5);
    ellAlong(T.chest, J.M, J.S, 0.5, Math.hypot(J.S[0]-J.M[0], J.S[1]-J.M[1])*0.62+4, 10.4, 17, ty);
    { const gx = J.M[0]-J.P[0], gy = J.M[1]-J.P[1], gl = Math.hypot(gx,gy)||1, ux = gx/gl, uy = gy/gl, bx = -uy, by = ux;
      glutes.forEach((m,i)=>{ const s = i?-1:1; m.position.set(J.P[0]+bx*5-ux*2, J.P[1]+by*5-uy*2, s*7.4); m.rotation.set(0,0,Math.atan2(gy,gx)); m.scale.set(9.4, 7.6, 8.4); });
      hipSides.forEach((m,i)=>{ const s = i?-1:1; m.position.set(J.P[0]+bx*3+ux*3.5, J.P[1]+by*3+uy*3.5, s*11.6); m.rotation.set(0,0,Math.atan2(gy,gx)); m.scale.set(7.5, 6.6, 5.2); }); }
    T.head.position.set(J.Hd[0], J.Hd[1], 0); T.head.scale.set(8.6, 10.2, 8.2); T.head.rotation.set(0, ty, Math.atan2(J.Hd[1]-J.S[1], J.Hd[0]-J.S[0]) - Math.PI/2);
    place(neck, J.S, [J.S[0]+(J.Hd[0]-J.S[0])*0.6, J.S[1]+(J.Hd[1]-J.S[1])*0.6, 0]);
    [1,-1].forEach((s,i)=>{ const o = J.side[s];
      delts[i].position.set(o.S[0], o.S[1], o.S[2]); delts[i].scale.set(6.4, 6.2, 6.4);
      place(limbs.ua[i], o.S, o.E); place(limbs.fa[i], o.E, o.W); place(limbs.th[i], o.Hp, o.K); place(limbs.sh[i], o.K, o.A); place(limbs.ft[i], o.A, o.T);
      hands[i].position.set(o.W[0], o.W[1], o.W[2]); hands[i].scale.set(3.4, 3.8, 3.0);
      grips[i].position.set(o.W[0], o.W[1], o.W[2]); });
    handle.position.set(J.W[0], J.W[1], 0);
    setProps(J);
    // 수축할수록 일하는 근육이 더 밝게
    glowing.forEach(m=>{ m.emissiveIntensity = (m.userData.L===2 ? 0.12 + 0.55*ph : 0.04 + 0.1*ph) * (dark?1.2:1); });
    if(auto){ az = az0 + Math.sin((now-t0)/4000)*0.5; setCam(); }
    renderer.render(scene, cam);
    if(opts.fixedT==null || !frame.once){ frame.once = true; raf = requestAnimationFrame(frame); }
  }
  raf = requestAnimationFrame(frame);
  return { stop(){ cancelAnimationFrame(raf); junk.forEach(j=>{ try{ j.dispose(); }catch(e){} }); renderer.dispose(); } };
}
window.RIG = { ids:Object.keys(RIGS), has:id=>!!RIGS[id], badIdx:id=>(RIGS[id]&&RIGS[id].badIdx)||0, rig2D, rig3D, _pose:pose };
})();
