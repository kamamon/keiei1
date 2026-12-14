/* =========================================================
   選手の編集（エディット）と、新しい選手の作成
   画面では写し（下書き）を編集し、保存したときに選手へ反映する
   ========================================================= */
/* 球速はkm/h（メジャー版は水準が速いぶん範囲も上にずれる） */
function attrRange(k) { return k === 'vel' ? [110 + velOff(), 170 + velOff()] : [1, 99]; }
function velCapMax() { return 172 + velOff(); }
function editDraft(p) {
  return {
    id: p.id, name: p.name, num: p.num, age: p.age, thr: p.thr, bats: p.bats, pos: p.pos, pt: p.pt || 'SP',
    a: Object.assign({}, p.a), cap: Object.assign({}, p.cap), sub: Object.assign({}, p.sub || {}), sk: Object.assign({}, p.sk || {}),
    gt: p.gt, per: p.per, inj: p.inj, pop: Math.round(p.pop || 0), mor: Math.round(p.mor || 0), frn: !!p.frn, gen: !!p.gen,
    sal: p.sal, yrs: p.yrs, svc: p.svc, school: p.pr ? p.pr.school : '', hasStats: !!((p.st && p.st.g) || (p.car && p.car.g) || (p.hist && p.hist.length)), wasP: isP(p),
    tr: (ensureTraits(p), JSON.parse(JSON.stringify(p.tr || {})))
  };
}
/* 下書きの守備位置を投手⇔野手で入れ替えたときに、能力の形を作り直す */
function draftSwitchType(d, pos) {
  const ref = { pos, pt: pos === 'P' ? (d.pt || 'SP') : '', a: {}, cap: {} };
  const keys0 = d.pos === 'P' ? PIT_KEYS : BAT_KEYS;
  const cur = Math.round(d.pos === 'P' ? pitOvr(d.a, d.pt) : batOvr(d.a, d.pos));
  const pot = Math.round(d.pos === 'P' ? pitOvr(d.cap, d.pt) : batOvr(d.cap, d.pos));
  genAttrs(ref, clamp(cur, 20, 95), clamp(pot, 20, 99));
  for (const k of keys0) { delete d.a[k]; delete d.cap[k]; }
  d.a = ref.a; d.cap = ref.cap; d.pos = pos; d.sub = {};
  // 投手⇔野手を入れ替えたら個性も作り直す
  const tmp = { pos, pt: ref.pt, thr: d.thr, bats: d.bats, a: d.a, sk: {}, per: d.per, sub: {} };
  d.tr = genTraits(tmp);
  for (const k of Object.keys(d.sk)) if (SKILLS[k] && SKILLS[k].t !== 'a') delete d.sk[k];
}
function editKeys(d) { return d.pos === 'P' ? PIT_KEYS : BAT_KEYS; }
function draftOvr(d) { return Math.round(d.pos === 'P' ? pitOvr(d.a, d.pt) : batOvr(d.a, d.pos)); }
function draftPot(d) { const c = {}; for (const k of editKeys(d)) c[k] = Math.max(d.cap[k], d.a[k]); return Math.round(d.pos === 'P' ? pitOvr(c, d.pt) : batOvr(c, d.pos)); }

function applyEdit(p, d) {
  const msgs = [];
  const name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!name) return { ok: false, why: '名前を入れてください' };
  if (name !== p.name) { NAMESET.delete(p.name); NAMESET.add(name); p.name = name; }
  const wasP = isP(p), nowP = d.pos === 'P';
  p.age = clamp(Math.round(+d.age || p.age), 15, 50);
  p.thr = d.thr === 'L' ? 'L' : 'R'; p.bats = d.bats === 'L' || d.bats === 'S' ? d.bats : 'R';
  if (wasP !== nowP) {
    p.st = nowP ? blankPit() : blankBat(); p.car = nowP ? blankPit() : blankBat(); p.hist = []; p.preWar = 0; p.ms = null;
    if (p.team >= 0 && isUser(p.team)) cleanManual(p.id);
    msgs.push('投手と野手を入れ替えたので、成績の記録を新しくしました');
  }
  p.pos = POS_JP[d.pos] && d.pos !== 'LF' && d.pos !== 'CF' && d.pos !== 'RF' && d.pos !== 'DH' ? d.pos : p.pos;
  p.pt = isP(p) ? (d.pt === 'RP' ? 'RP' : 'SP') : '';
  const a = {}, c = {};
  for (const k of isP(p) ? PIT_KEYS : BAT_KEYS) {
    const [lo, hi] = attrRange(k);
    a[k] = clamp(+d.a[k] || lo, lo, hi);
    c[k] = clamp(Math.max(+d.cap[k] || 0, a[k]), lo, k === 'vel' ? velCapMax() : 99);
  }
  p.a = a; p.cap = c;
  const sx0 = p.sx || {};
  p.sub = {}; p.sx = {};
  if (!isP(p)) for (const k of SUB_KEYS) {
    const lv = clamp(Math.round(+d.sub[k] || 0), 0, 3);
    if (!lv || k === p.pos) continue;
    p.sub[k] = lv;
    p.sx[k] = clamp(sx0[k] || 0, subNeed(k, lv), lv < 3 ? subNeed(k, lv + 1) - 1 : 1e6);
  }
  p.sk = {};
  for (const k in d.sk) if (d.sk[k] && SKILLS[k]) setSkill(p, k, d.sk[k]);
  pruneSkills(p);
  if (p.prac && ((p.prac.k === 'sub' && (isP(p) || p.prac.key === p.pos)) || (p.prac.k === 'sk' && !skOk(p, p.prac.key)))) p.prac = null;
  p.gt = clamp(Math.round(+d.gt), 0, 2);
  if (PERS[d.per]) p.per = d.per;
  p.inj = clamp(Math.round(+d.inj || 40), 5, 95);
  p.pop = clamp(Math.round(+d.pop || 0), 0, 100);
  p.mor = clamp(Math.round(+d.mor || 0), 0, 100);
  p.frn = !!d.frn; p.gen = !!d.gen;
  if (p.pr && d.school != null && String(d.school).trim()) p.pr.school = String(d.school).trim().slice(0, 20);
  if (p.team >= 0) {
    p.sal = Math.max(p.lv === 3 ? MIN_SAL_IK : MIN_SAL, Math.round(+d.sal || 0));
    p.yrs = clamp(Math.round(+d.yrs || 1), 1, 10);
    p.svc = clamp(Math.round(+d.svc || 0), 0, 30);
    const num = Math.round(+d.num);
    if (isFinite(num) && num !== p.num) {
      const ok = p.lv === 3 ? num >= 100 && num <= 199 : num >= 0 && num <= 99;
      if (!ok) msgs.push(p.lv === 3 ? '育成選手の背番号は100〜199です（変えませんでした）' : '支配下選手の背番号は0〜99です（変えませんでした）');
      else if (isRetiredNum(p.team, num)) msgs.push(`背番号${num}は永久欠番です（変えませんでした）`);
      else {
        const other = roster(p.team).find(x => x !== p && x.num === num);
        const old = p.num; p.num = num;
        if (other) {
          other.num = old >= 0 && ((other.lv === 3) === (old >= 100)) ? old : -1;
          if (other.num < 0) assignNumber(other, other.team);
          msgs.push(`${other.name}の背番号は${numStr(other)}になりました`);
        }
      }
    }
  }
  applyTraitsEdit(p, d.tr);
  p._fx = null;
  DIST = { key: '', d: null };   // データのリーグ内の位置を計算し直す
  G.flags.edited = (G.flags.edited || 0) + 1;
  touch();
  return { ok: true, msgs };
}
/* 個性（打撃・投球のスタイルと球種）を下書きから反映する */
function applyTraitsEdit(p, t) {
  if (!t) { p._sty = null; p._mk = null; return; }
  const out = {};
  if (isP(p)) {
    for (const k of ['gb', 'ri', 'zn']) out[k] = clT(+t[k] || 0);
    out.aa = clamp(Math.round(t.aa != null ? +t.aa : 40), -25, 75); out.ex = r2(+t.ex || 0); out.rh = r2(+t.rh || 0);
    out.ar = normUsage((t.ar || []).filter(x => x && PITCH[x.t]).map(x => ({ t: x.t, u: clamp(+x.u || 1, 1, 100), q: r2(clamp(+x.q || 0, -2, 2.5)), s: r2(+x.s || 0), e: r2(+x.e || 0), v: r2(+x.v || 0) })));
    if (!out.ar.length) out.ar = [{ t: 'FF', u: 100, q: 0, s: 0, e: 0, v: 0 }];
  } else {
    for (const k of ['la', 'pl', 'ag', 'fb', 'sw']) out[k] = clT(+t[k] || 0);
    for (const k of ['bs', 'ev', 'sp', 'ar', 'jp']) out[k] = r2(+t[k] || 0);
    if (t.fr != null || p.pos === 'C') { out.fr = clT(+t.fr || 0); out.pt = r2(+t.pt || 0); }
  }
  p.tr = out; p._sty = null; p._mk = null;
}

/* ---------- データ（計測値）の編集 ----------
   データは能力（p.a）と個性（p.tr）から計算している。データの数値を変えるときは、
   つながっている能力・個性（link）を動かして合わせ、それで届かない分は計測の個人差（ind）で合わせる。
   連動を外したときは個人差だけを動かす（能力・個性は変えないので、試合の結果は変わらない）。
   link は 'a:能力' または 's:個性の軸'、ind は個性に入っている個人差の項目、r は個人差の幅 */
const ED_SPEC_B = [
  ['スイング・打球', [
    { k: 'bs', link: 'a:pow', ind: 'bs' }, { k: 'sl', link: 's:sw' }, { k: 'aa', link: 's:la' }, { k: 'rt', link: 'a:con' },
    { k: 'evx', m: 'ev', est: true, link: 'a:pow', ind: 'ev', r: 8 }
  ]],
  ['選球・ミート', [{ k: 'swg', link: 's:ag' }, { k: 'ch', link: 'a:eye' }, { k: 'ct', link: 'a:con' }]],
  ['走塁・守備', [
    { k: 'spr', link: 'a:spd', ind: 'sp' }, { k: 'h1', link: 'a:spd', ind: 'sp' }, { k: 'arm', link: 'a:arm', ind: 'ar' },
    { k: 'jp', link: 'a:fld', ind: 'jp' }, { k: 'oaa', link: 'a:fld', ind: 'jp' },
    { k: 'pop', link: 'a:arm', ind: 'pt', c: true }, { k: 'frm', link: 's:fr', c: true }
  ]]
];
const ED_SPEC_P = [
  ['球威・フォーム', [{ k: 'mxv', link: 'a:vel' }, { k: 'ext', ind: 'ex' }, { k: 'rh', ind: 'rh' }, { k: 'zone', link: 's:zn' }]]
];
function edSpecs(d) { return d.pos === 'P' ? ED_SPEC_P : ED_SPEC_B.map(([g, l]) => [g, l.filter(s => !s.c || d.pos === 'C')]); }
function edSpec(d, k) { for (const [, l] of edSpecs(d)) { const s = l.find(x => x.k === k); if (s) return s; } return null; }
/* データの名前・単位・桁の元になる項目（打球速度の見込みは平均打球速度と同じ） */
function edMk(k) { return k === 'evx' ? 'ev' : k; }
function edDec(k) { const f = (MET[edMk(k)] || {}).f; return f === 'avg' ? 3 : f || 0; }
/* 下書きを選手のように見立てる（データの計算用）。捕手のフレーミングは保存するときと同じ0から */
function edProbe(d) {
  if (!d.tr) d.tr = {};
  if (d.pos === 'C' && d.tr.fr == null) { d.tr.fr = 0; if (d.tr.pt == null) d.tr.pt = 0; }
  return { id: d.id, pos: d.pos, pt: d.pt, thr: d.thr, bats: d.bats, a: d.a, cap: d.cap, tr: d.tr, sk: d.sk, sub: d.sub };
}
function edMetVal(d, k, pr) { pr = pr || edProbe(d); if (d.pos === 'P') return pitTrack(pr)[k]; return k === 'evx' ? evMu(pr) : batTrack(pr)[k]; }
function edPitchRow(d, t, pr) { return pitchRows(pr || edProbe(d)).find(r => r.t === t) || null; }
/* 能力の球速とつながる直球：ストレート、なければ速球系の最初の球（データの「直球」と同じ決め方） */
function edMainFb(d) {
  const L = ((d.tr && d.tr.ar) || []).filter(x => PITCH[x.t]).sort((a, b) => PITCH_ORDER.indexOf(a.t) - PITCH_ORDER.indexOf(b.t));
  const x = L.find(y => y.t === 'FF') || L.find(y => PITCH[y.t].fam === 'fb') || L[0];
  return x ? x.t : null;
}
function edLinkVar(link) {
  const [t, k] = link.split(':');
  if (t === 'a') { const [lo, hi] = attrRange(k); return { t: 'a', k, lo, hi }; }
  return { t: 's', k, lo: -2.5, hi: 2.5 };
}
function edVars(spec, linked) {
  const L = [];
  if (linked && spec.link) L.push(edLinkVar(spec.link));
  if (spec.ind) L.push({ t: 'i', k: spec.ind, lo: -(spec.r || 6), hi: spec.r || 6 });
  return L;
}
/* 連動を外したときは、個人差のない項目（能力・個性とだけつながる項目）は変えられない */
function edCanEdit(spec, linked) { return !!((linked && spec.link) || spec.ind); }
function edGetVar(d, v) {
  if (v.t === 'a') return +d.a[v.k] || 0;
  if (v.t === 'x') { const x = (d.tr.ar || []).find(y => y.t === v.pt); return x ? +x[v.k] || 0 : 0; }
  return +d.tr[v.k] || 0;
}
function edSetVar(d, v, x) {
  x = clamp(x, v.lo, v.hi);
  if (v.t === 'a') d.a[v.k] = x;
  else if (v.t === 'x') { const y = (d.tr.ar || []).find(z => z.t === v.pt); if (y) y[v.k] = x; }
  else d.tr[v.k] = x;
}
/* 目標の値になるように、vars を順に動かす（どれも値を一方向に動かすので、二分法で探す） */
function edSolve(d, vars, get, target, tol) {
  for (const v of vars) {
    const x0 = edGetVar(d, v);
    const f = x => { edSetVar(d, v, x); return get(); };
    const a = f(v.lo), b = f(v.hi);
    if (!isFinite(a) || !isFinite(b) || Math.abs(b - a) < 1e-9) { edSetVar(d, v, x0); continue; }
    const up = b > a; let lo = v.lo, hi = v.hi, x;
    if (up ? target <= a : target >= a) x = v.lo;
    else if (up ? target >= b : target <= b) x = v.hi;
    else { for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if ((f(m) < target) === up) lo = m; else hi = m; } x = (lo + hi) / 2; }
    edSetVar(d, v, Math.round(x * 100) / 100);
    if (v.t === 'a') d.cap[v.k] = Math.max(+d.cap[v.k] || 0, d.a[v.k]);
    if (Math.abs(get() - target) <= tol) return true;
  }
  return Math.abs(get() - target) <= tol;
}
/* データ1項目を目標の値にする。戻り値の v は実際になった値 */
function edSetMet(d, k, target, linked) {
  const spec = edSpec(d, k); if (!spec || !edCanEdit(spec, linked) || !isFinite(target)) return null;
  const tol = 0.5 * Math.pow(10, -edDec(k)) + 1e-9;
  const get = () => edMetVal(d, k);
  if (Math.abs(get() - target) <= tol) return { ok: true, v: get() };   // 表示どおりの値なら動かさない
  const ok = edSolve(d, edVars(spec, linked), get, target, tol);
  return { ok, v: get() };
}
/* 球種ごとの球速・回転数・回転効率。直球の球速は（連動させるとき）能力の球速を動かす */
function edSetPitch(d, t, fld, target, linked) {
  const x = ((d.tr && d.tr.ar) || []).find(y => y.t === t); if (!x || !isFinite(target)) return null;
  const vars = [];
  if (fld === 'velo') { if (linked && edMainFb(d) === t) vars.push(edLinkVar('a:vel')); vars.push({ t: 'x', pt: t, k: 'v', lo: -12, hi: 12 }); }
  else if (fld === 'spin') vars.push({ t: 'x', pt: t, k: 's', lo: -6, hi: 6 });
  else if (fld === 'eff') vars.push({ t: 'x', pt: t, k: 'e', lo: -6, hi: 6 });
  else return null;
  const get = () => { const r = edPitchRow(d, t); return r ? r[fld] : NaN; };
  const tol = fld === 'velo' ? 0.05 : fld === 'spin' ? 5 : 0.5;
  if (Math.abs(get() - target) <= tol) return { ok: true, v: get() };
  const ok = edSolve(d, vars, get, target, tol);
  return { ok, v: get() };
}

/* 新しい選手を作る。dest：'u2'（自球団の支配下）／'u3'（自球団の育成）／'t:球団番号'／'free'（自由契約） */
function createPlayer(o) {
  const pos = o.pos && (POS_JP[o.pos] && !['LF', 'CF', 'RF', 'DH'].includes(o.pos)) ? o.pos : 'OF';
  const age = clamp(Math.round(+o.age || 24), 15, 50);
  const cur = clamp(Math.round(+o.cur || 55), 15, 95), pot = Math.max(cur, clamp(Math.round(+o.pot || cur + 6), 15, 99));
  const dest = o.dest || 'u2';
  let tid = -1, lv = 2;
  if (dest === 'u2' || dest === 'u3') { tid = G.user.tid; lv = dest === 'u3' ? 3 : 2; }
  else if (dest.startsWith('t:')) tid = +dest.slice(2);
  if (tid >= 0) {
    if (lv === 2 && shihai(tid).length >= LIM.shihai) return { ok: false, why: `${tName(tid)}の支配下登録が${LIM.shihai}人に達しています` };
    if (lv === 3 && rosterLv(tid, 3).length >= LIM.ikusei) return { ok: false, why: `育成選手が${LIM.ikusei}人に達しています` };
  }
  const p = makePlayer({ pos, pt: pos === 'P' ? (o.pt === 'RP' ? 'RP' : 'SP') : '', age, cur, pot, from: 'エディット', gt: 1, frn: !!o.frn });
  if (o.name && String(o.name).trim()) { NAMESET.delete(p.name); p.name = String(o.name).trim().slice(0, 16); NAMESET.add(p.name); }
  p.join = G.year; p.mor = 65; p.pop = 5; p.svc = 0;
  G.players[p.id] = p;
  if (tid < 0) {
    p.team = -1; p.fa = { kind: 'free', from: -1, ask: roundSal(Math.max(MIN_SAL, marketSalary(p) * 0.6)), y: G.year };
    G.fapool.push(p.id);
  } else {
    addToTeam(p, tid, lv);
    p.orig = tid; p.sal = lv === 3 ? MIN_SAL_IK : Math.max(MIN_SAL, marketSalary(p)); p.yrs = 1;
  }
  G.flags.edited = (G.flags.edited || 0) + 1;
  touch();
  return { ok: true, p };
}
