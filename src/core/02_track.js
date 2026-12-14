/* =========================================================
   選手の個性（スタイル）とトラッキングデータ
   p.tr ＝ 個性（目に見えない数値。平均0・ばらつき1くらい）
     打者：la 打球の角度（ゴロ⇔フライ）、pl 打球の方向（広角⇔引っ張り）、ag 積極性（待球⇔積極的）、
           fb 得意な球（変化球⇔速球）、sw スイングの大きさ（コンパクト⇔フルスイング）、
           計測の個人差 bs スイング・ev 打球・sp 脚・ar 肩・jp 一歩目、捕手は fr フレーミング・pt ポップタイム
     投手：gb ゴロを打たせる、ri 直球のホップ、zn ゾーンで勝負、aa 腕の角度（度）、ex エクステンション、rh リリースの高さ、
           ar 球種 [{ t 種類, u 割合%, q 出来, s 回転数, e 回転効率, v 球速 }]
   p.bt ＝ 今季の打球（打者は打った打球、投手は打たれた打球。速さ・角度・種類・方向）
   画面の数値は能力（p.a）と個性（p.tr）からその都度計算する（乱数は使わない）
   ========================================================= */

/* ---------- 球種 ----------
   n：[日本版の名前, メジャー版の名前]、fam：fb 速球系・br 曲がる球・os 落ちる球や抜く球
   v：直球との球速差(km/h)、sp/ss：回転数の平均とばらつき、ef/es：回転効率(%)、ivb/hb：縦・横の変化量(cm、横は腕の側が＋)
   ki/kh：変化量が回転数・回転効率・腕の角度でどう変わるか、wh：空振り率の目安(%) */
const PITCH = {
  FF: { n: ['ストレート', 'フォーシーム'], fam: 'fb', v: 0, sp: 2290, ss: 150, ef: 90, es: 6, ivb: 40, hb: 18, ki: [0.012, 0.6, 0.18], kh: [0.004, 0.1, -0.12], wh: 20, c: '#EF4444' },
  SI: { n: ['ツーシーム', 'シンカー'], fam: 'fb', v: -1.5, sp: 2150, ss: 130, ef: 88, es: 7, ivb: 20, hb: 38, ki: [0.008, 0.4, 0.15], kh: [0.004, 0.15, -0.15], wh: 12, c: '#F97316' },
  SH: { n: ['シュート', 'シュート'], fam: 'fb', v: -3, sp: 2200, ss: 140, ef: 86, es: 7, ivb: 26, hb: 40, ki: [0.008, 0.4, 0.15], kh: [0.004, 0.15, -0.15], wh: 14, c: '#F472B6' },
  FC: { n: ['カットボール', 'カッター'], fam: 'fb', v: -8, sp: 2390, ss: 160, ef: 45, es: 12, ivb: 20, hb: -6, ki: [0.006, 0.1, 0.1], kh: [-0.004, -0.05, 0.05], wh: 21, c: '#A855F7' },
  SL: { n: ['スライダー', 'スライダー'], fam: 'br', v: -14, sp: 2430, ss: 170, ef: 32, es: 10, ivb: 3, hb: -12, ki: [0.004, 0.15, 0.05], kh: [-0.006, -0.25, 0.08], wh: 31, c: '#EAB308' },
  ST: { n: ['スイーパー', 'スイーパー'], fam: 'br', v: -19, sp: 2580, ss: 180, ef: 55, es: 10, ivb: 0, hb: -38, ki: [0.002, 0.05, 0.08], kh: [-0.010, -0.4, 0.15], wh: 29, c: '#84CC16' },
  CU: { n: ['カーブ', 'カーブ'], fam: 'br', v: -25, sp: 2550, ss: 230, ef: 70, es: 10, ivb: -25, hb: -22, ki: [-0.012, -0.3, -0.05], kh: [-0.004, -0.1, 0.12], wh: 28, c: '#3B82F6' },
  CH: { n: ['チェンジアップ', 'チェンジアップ'], fam: 'os', v: -14, sp: 1760, ss: 200, ef: 85, es: 8, ivb: 15, hb: 36, ki: [0.010, 0.2, 0.15], kh: [0.004, 0.15, -0.12], wh: 29, c: '#22C55E' },
  FS: { n: ['フォーク', 'スプリット'], fam: 'os', v: -12, sp: 1350, ss: 220, ef: 70, es: 12, ivb: 5, hb: 25, ki: [0.010, 0.15, 0.1], kh: [0.004, 0.1, -0.1], wh: 34, c: '#14B8A6' },
  SC: { n: ['シンカー', 'スクリュー'], fam: 'os', v: -18, sp: 1900, ss: 200, ef: 80, es: 10, ivb: 2, hb: 34, ki: [0.006, 0.15, 0.1], kh: [0.005, 0.15, -0.12], wh: 28, c: '#06B6D4' },
  KN: { n: ['ナックル', 'ナックル'], fam: 'os', v: -30, sp: 300, ss: 80, ef: 30, es: 15, ivb: 3, hb: -2, ki: [0, 0, 0], kh: [0, 0, 0], wh: 28, c: '#9CA3AF' }
};
const PITCH_ORDER = ['FF', 'SI', 'SH', 'FC', 'SL', 'ST', 'CU', 'CH', 'FS', 'SC', 'KN'];
function pitchName(t) { const d = PITCH[t]; return d ? d.n[LG.mlb ? 1 : 0] : t; }
function clT(v) { return Math.round(clamp(v, -2.5, 2.5) * 100) / 100; }
function r2(v) { return Math.round(v * 100) / 100; }
function zA(v) { return (v - 60) / 12; }

/* フォーム（腕の角度）：オーバー／スリークォーター／サイド／アンダー */
function formOf(aa) { return aa >= 50 ? 'オーバースロー' : aa >= 25 ? 'スリークォーター' : aa >= 3 ? 'サイドスロー' : 'アンダースロー'; }

/* ---------- 個性をつくる（新しい選手・古いセーブの選手） ---------- */
function genTraits(p) {
  const a = p.a, s = p.sk || {}; const T = {};
  if (!isP(p)) {
    const zp = zA(a.pow), zc = zA(a.con), ze = zA(a.eye);
    const pw = s.power || s.artist ? 1 : 0, av = s.avg || s.hitman ? 1 : 0;
    T.la = clT(rn(0, 0.9) + 0.12 * zp + 0.25 * pw - 0.25 * av - (s.infhit ? 0.35 : 0) - (s.wide ? 0.15 : 0));
    T.pl = clT(rn(0, 0.9) + 0.10 * zp + 0.15 * pw - (s.wide ? 0.8 : 0));
    T.ag = clT(rn(0, 0.9) - 0.25 * ze + (p.per === 'passion' ? 0.2 : 0) - (s.eyeK ? 0.2 : 0));
    T.fb = clT(rn(0, 1));
    T.sw = clT(rn(0, 0.85) + 0.15 * zp - 0.20 * zc + (s.strikeout ? 0.5 : 0) - (s.eyeK ? 0.4 : 0));
    T.bs = r1(rn(0, 1)); T.ev = r1(rn(0, 1)); T.sp = r1(rn(0, 1)); T.ar = r1(rn(0, 1)); T.jp = r1(rn(0, 1));
    if (p.pos === 'C' || (p.sub && p.sub.C)) { T.fr = clT(rn(0, 0.85) + 0.25 * zA(a.fld) + (s.catcher || 0) * 0.2); T.pt = r1(rn(0, 1)); }
  } else {
    const nobi = s.nobi || 0;
    T.gb = clT(rn(0, 0.85) + (s.lowball ? 0.5 : 0) + (s.heavy || s.monster ? 0.3 : 0) - 0.25 * nobi);
    T.ri = clT(rn(0, 0.8) + 0.35 * nobi - 0.35 * T.gb + (s.light ? 0.2 : 0));
    T.zn = clT(rn(0, 0.85) + 0.2 * zA(a.ctl) + (s.machine ? 0.5 : 0) - (s.walk ? 0.5 : 0) - (s.shaky ? 0.2 : 0));
    const fw = LG.mlb ? [25, 64, 10.7, 0.3] : [30, 57, 12, 1];   // オーバー・スリークォーター・サイド・アンダー（アンダーは日本でもごく少ない）
    const gbF = Math.max(0, T.gb);
    const f = wpick([0, 1, 2, 3], i => fw[i] * (i >= 2 ? 1 + gbF * 0.8 : 1));
    T.aa = Math.round([rn(56, 5), rn(39, 6), rn(15, 5), rn(-12, 5)][f]);
    T.ex = r1(rn(0, 1)); T.rh = r1(rn(0, 1));
    T.ar = genArsenal(p, T);
  }
  p.tr = T; p._sty = null; p._mk = null;
  return T;
}
/* 球種の組み合わせ。速球の多さ・決め球・左右の得意不得意が投手ごとに変わる */
function genArsenal(p, T) {
  const mlb = !!LG.mlb, rp = p.pt === 'RP', L = p.thr === 'L', s = p.sk || {};
  const side = T.aa < 25, kk = s.kk || s.drk;
  const list = [];
  const add = (t, w) => { if (!list.some(x => x.t === t)) list.push({ t, w, q: r2(rn(0, 0.8)), s: r1(rn(0, 1)), e: r1(rn(0, 1)), v: r1(rn(0, 1.2)) }); };
  // 速球系
  const siMain = T.gb > 0.7 && chance(0.55 + (side ? 0.2 : 0));
  if (!siMain || chance(0.6)) add('FF', siMain ? 0.14 : 0.42 + 0.07 * T.ri - 0.05 * T.gb + (rp ? 0.06 : 0));
  if (siMain) add('SI', 0.38 + 0.05 * T.gb);
  else if (chance(clamp(0.22 + 0.25 * T.gb + (side ? 0.25 : 0), 0.03, 0.9))) add('SI', 0.08 + 0.08 * Math.max(0, T.gb));
  if (!mlb && !L && chance(side ? 0.35 : 0.13)) add('SH', 0.09);
  if (chance(mlb ? 0.33 : 0.3)) add('FC', 0.10);
  // 変化球・落ちる球（先発は多め）
  const n = rp ? wpick([1, 2, 3], x => [25, 55, 20][x - 1]) : wpick([2, 3, 4], x => [30, 45, 25][x - 2]);
  const pool = [
    ['SL', 0.62], ['ST', (mlb ? 0.24 : 0.13) * (side ? 2 : 1) * (L ? 0.8 : 1)], ['CU', 0.45],
    ['CH', (mlb ? 0.42 : 0.26) * (L ? 1.6 : 1)], ['FS', (mlb ? 0.17 : 0.5) * (kk ? 1.6 : 1)],
    ['SC', mlb ? 0.01 : (side ? 0.16 : 0.04)], ['KN', 0.003]
  ];
  for (let i = 0; i < n; i++) {
    const c = pool.filter(x => !list.some(y => y.t === x[0]));
    if (!c.length) break;
    add(wpick(c, x => x[1])[0], 0.13);
  }
  // いちばん自信のある球（決め球）は出来がよく、よく投げる
  const nonFb = list.filter(x => PITCH[x.t].fam !== 'fb');
  for (const x of nonFb) { if (s.kire) x.q = r2(x.q + 0.3); if (kk && (x.t === 'FS' || x.t === 'SL' || x.t === 'ST')) x.q = r2(x.q + 0.35); }
  const best = nonFb.length ? maxBy(nonFb, x => x.q) : null;
  if (best) { best.q = r2(best.q + 0.6); best.w += 0.07; }
  for (const x of list) { if (PITCH[x.t].fam !== 'fb') x.w = Math.max(0.04, x.w + 0.04 * x.q); x.q = r2(clamp(x.q, -2, 2.5)); }
  if (s.nobi) { const f = list.find(x => x.t === 'FF'); if (f) f.s = r1(f.s + 0.35 * s.nobi); }
  // 速球系の割合をそろえる（先発は5割ほど、救援は6割ほど）
  const fbT = (rp ? 0.58 : 0.51) + 0.03 * T.ri;
  const fbs = list.filter(x => PITCH[x.t].fam === 'fb'), oth = list.filter(x => PITCH[x.t].fam !== 'fb');
  const sF = sum(fbs, x => x.w) || 1, sO = sum(oth, x => x.w) || 1;
  for (const x of fbs) x.w = x.w / sF * (oth.length ? fbT : 1);
  for (const x of oth) x.w = x.w / sO * (1 - fbT);
  return normUsage(list.map(x => ({ t: x.t, u: x.w, q: x.q, s: x.s, e: x.e, v: x.v })));
}
/* 投球割合を合計100の整数にする（球種表の順に並べる） */
function normUsage(ar) {
  ar = ar.filter(x => PITCH[x.t]);
  const tot = sum(ar, x => Math.max(0.5, +x.u || 0)) || 1;
  for (const x of ar) x.u = Math.max(1, Math.round(Math.max(0.5, +x.u || 0) / tot * 100));
  let d = 100 - sum(ar, x => x.u);
  const big = ar.slice().sort((a, b) => b.u - a.u);
  for (let i = 0; d !== 0 && big.length && i < 200; i++) { const x = big[i % big.length]; if (d > 0) { x.u++; d--; } else if (x.u > 1) { x.u--; d++; } }
  return ar.sort((a, b) => PITCH_ORDER.indexOf(a.t) - PITCH_ORDER.indexOf(b.t));
}
/* ---------- セーブを小さくする（個性と打球の記録を短い文字列・配列にして保存し、読み込みで戻す） ---------- */
const TRK_B = ['la', 'pl', 'ag', 'fb', 'sw', 'bs', 'ev', 'sp', 'ar', 'jp', 'fr', 'pt'];
const TRK_P = ['gb', 'ri', 'zn', 'aa', 'ex', 'rh'];
const BT_K = ['n', 'ev', 'mx', 'hh', 'br', 'ss', 'la', 'gb', 'ld', 'fb', 'pu', 'pul', 'cen', 'opp'];
function numS(v) { return v == null || !isFinite(v) ? '' : String(Math.round(v * 100) / 100); }
function packTr(t) {
  if (!t || typeof t !== 'object') return t;
  if (Array.isArray(t.ar)) return 'P' + TRK_P.map(k => numS(t[k])).join(',') + t.ar.map(x => ';' + x.t + [x.u, x.q, x.s, x.e, x.v].map(numS).join(',')).join('');
  return 'B' + TRK_B.map(k => numS(t[k])).join(',');
}
function unpackTr(s) {
  if (typeof s !== 'string') return s;
  const num = x => x === '' || x == null ? undefined : +x;
  if (s[0] === 'B') { const v = s.slice(1).split(','); const t = {}; TRK_B.forEach((k, i) => { const n = num(v[i]); if (n !== undefined) t[k] = n; }); return t; }
  const parts = s.slice(1).split(';'); const v = parts[0].split(','); const t = {};
  TRK_P.forEach((k, i) => { const n = num(v[i]); if (n !== undefined) t[k] = n; });
  t.ar = parts.slice(1).map(x => { const tp = x.slice(0, 2); const w = x.slice(2).split(','); return { t: tp, u: +w[0] || 1, q: +w[1] || 0, s: +w[2] || 0, e: +w[3] || 0, v: +w[4] || 0 }; }).filter(x => PITCH[x.t]);
  return t;
}
function packBt(b) { return b && typeof b === 'object' && !Array.isArray(b) ? BT_K.map(k => b[k] || 0) : b; }
function unpackBt(a) { if (!Array.isArray(a)) return a; const b = {}; BT_K.forEach((k, i) => b[k] = +a[i] || 0); return b; }
/* 読み込んだ選手の個性・打球の記録を元の形に戻す */
function unpackTrack(p) { if (typeof p.tr === 'string') p.tr = unpackTr(p.tr); if (Array.isArray(p.bt)) p.bt = unpackBt(p.bt); }

/* 古いセーブの選手や個性のない選手に個性をつける（選手ごとに決まった乱数で、読み込み直しても同じになる） */
function ensureTraits(p) {
  if (p.tr && (isP(p) ? Array.isArray(p.tr.ar) && p.tr.gb != null : p.tr.la != null)) return;
  const save = RNG; setSeed(((hash2(p.id, 9177) * 4294967296) >>> 0) || 7);
  try { genTraits(p); } finally { RNG = save; }
}

/* ---------- 試合で使う係数（個性だけから決まるのでキャッシュする） ----------
   個性で増えたり減ったりする分は、リーグ全体の平均が1になるようにそろえる（G.simC.bN / pN）。
   こうすると個性を入れてもリーグ全体の三振・四球・本塁打の数は変わらず、選手ごとの差だけが生まれる */
const DEF_BSTY = { la: 0, pl: 0, ag: 0, fb: 0, sw: 0, mBB: 1, mK: 1, mHR: 1, mBab: 1, mXB: 1 };
const DEF_PSTY = { gb: 0, ri: 0, zn: 0, plt: 0, fz: 0, mBB: 1, mK: 1, mHR: 1, mBab: 1 };
const STY_KEYS_B = ['mBB', 'mK', 'mHR', 'mBab', 'mXB'], STY_KEYS_P = ['mBB', 'mK', 'mHR', 'mBab'];
function batStyRaw(p) {
  const t = p.tr || {}; const la = t.la || 0, pl = t.pl || 0, ag = t.ag || 0, fb = t.fb || 0, sw = t.sw || 0;
  return {
    la, pl, ag, fb, sw,
    mBB: Math.exp(-0.18 * ag), mK: Math.min(1.4, Math.exp(0.05 * la - 0.05 * ag + 0.11 * sw)),
    mHR: Math.min(1.35, Math.exp(0.11 * la + 0.07 * pl + 0.04 * ag + 0.09 * sw)), mBab: 1 + 0.007 * ag + 0.010 * sw - 0.020 * pl, mXB: Math.exp(0.05 * sw)
  };
}
function pitStyRaw(p) {
  const t = p.tr || {}; const gb = t.gb || 0, ri = t.ri || 0, zn = t.zn || 0;
  const sh = arsenalShares(t.ar || []);
  const aa = t.aa != null ? t.aa : 40;
  const plt = clamp(0.5 * (40 - aa) / 15 + (sh.swp - 0.2) / 0.12 * 0.5 - (sh.chg - 0.14) / 0.10 * 0.5, -2, 2.5);
  return {
    gb, ri, zn, plt, fz: clamp((sh.fb - 0.54) / 0.08, -2.5, 2.5),
    mBB: Math.exp(-0.15 * zn), mK: Math.exp(-0.04 * gb + 0.05 * ri - 0.03 * zn), mHR: Math.exp(-0.09 * gb + 0.13 * ri + 0.06 * zn), mBab: 1 + 0.014 * zn
  };
}
function batSty(p) {
  if (p._sty) return p._sty;
  const s = batStyRaw(p); const N = G && G.simC && G.simC.bN;
  if (N) for (const k of STY_KEYS_B) s[k] /= N[k] || 1;
  return (p._sty = s);
}
function pitSty(p) {
  if (p._sty) return p._sty;
  const s = pitStyRaw(p); const N = G && G.simC && G.simC.pN;
  if (N) for (const k of STY_KEYS_P) s[k] /= N[k] || 1;
  return (p._sty = s);
}
/* 個性による増減のリーグ平均（打者はスタメン、投手は先発・勝ちパターン）。シーズンの初めに計算し直す */
function computeStyleNorm() {
  if (!G || !G.simC) return;
  // 本塁打の多い打者ほど本塁打の増減が全体に効くので、それぞれの起こりやすさで重みをつけて平均する
  const bN = {}, pN = {}, bW = {}, pW = {};
  for (const k of STY_KEYS_B) { bN[k] = 0; bW[k] = 0; } for (const k of STY_KEYS_P) { pN[k] = 0; pW[k] = 0; }
  const addW = (N, W, k, v, w) => { N[k] += v * w; W[k] += w; };
  for (const T of G.teams) {
    for (const x of autoLineup(T.id)) {
      const p = x.p; ensureTraits(p); const s = batStyRaw(p);
      const con = nzk(p.a.con, 'con'), pow = nzk(p.a.pow, 'pow'), eye = nzk(p.a.eye, 'eye');
      addW(bN, bW, 'mBB', s.mBB, Math.exp(0.45 * eye)); addW(bN, bW, 'mK', s.mK, Math.exp(-0.55 * con - 0.15 * eye));
      addW(bN, bW, 'mHR', s.mHR, Math.exp(LGC.hrB * pow)); addW(bN, bW, 'mBab', s.mBab, 1); addW(bN, bW, 'mXB', s.mXB, 1);
    }
    const ro = autoRoles(T.id);
    for (const id of ro.rot.concat(ro.su, ro.cl != null ? [ro.cl] : [], ro.mr || [])) {
      const p = P_(id); if (!p) continue; ensureTraits(p); const s = pitStyRaw(p);
      const stf = nzk(velScore(p.a.vel) * 0.45 + p.a.brk * 0.55, 'stuff'), ctl = nzk(p.a.ctl, 'ctl');
      addW(pN, pW, 'mBB', s.mBB, Math.exp(-0.55 * ctl)); addW(pN, pW, 'mK', s.mK, Math.exp(0.55 * stf));
      addW(pN, pW, 'mHR', s.mHR, Math.exp(-0.45 * stf - 0.1 * ctl)); addW(pN, pW, 'mBab', s.mBab, 1);
    }
  }
  for (const k of STY_KEYS_B) bN[k] = bW[k] ? bN[k] / bW[k] : 1;
  for (const k of STY_KEYS_P) pN[k] = pW[k] ? pN[k] / pW[k] : 1;
  G.simC.bN = bN; G.simC.pN = pN;
  // 投手の計測値の基準（球速・変化球・制球のリーグ平均）
  let sv = 0, sb = 0, sc = 0, n = 0;
  for (const T of G.teams) for (const p of rosterLv(T.id, 1)) if (isP(p)) { sv += p.a.vel; sb += p.a.brk; sc += p.a.ctl; n++; }
  if (n) { G.simC.vel = sv / n; G.simC.brk = sb / n; G.simC.ctlP = sc / n; }
  for (const id in G.players) G.players[id]._sty = null;
  for (const p of (G.prospects || []).concat(G.foreign || [])) p._sty = null;
}
/* 速球系・横に曲がる球・抜く球の割合 */
function arsenalShares(ar) {
  const o = { fb: 0, swp: 0, chg: 0 }; const tot = sum(ar, x => x.u) || 1;
  for (const x of ar) {
    const d = PITCH[x.t]; if (!d) continue;
    if (d.fam === 'fb') o.fb += x.u; if (x.t === 'SL') o.swp += x.u; if (x.t === 'ST') o.swp += x.u * 1.5;
    if (x.t === 'CH' || x.t === 'FS' || x.t === 'SC') o.chg += x.u;
  }
  o.fb /= tot; o.swp /= tot; o.chg /= tot;
  return o;
}

/* ---------- 打球の記録（試合中） ---------- */
function btBlank() { return { n: 0, ev: 0, mx: 0, hh: 0, br: 0, ss: 0, la: 0, gb: 0, ld: 0, fb: 0, pu: 0, pul: 0, cen: 0, opp: 0 }; }
/* 打者の打球速度の地力（km/h） */
function evMu(p) { const t = p.tr || {}; return 135.8 + (LG.evAdd || 0) + 3.0 * zC('pow', p.a.pow) + 1.0 * (t.sw || 0) + 1.0 * (t.ev || 0); }
/* リーグの平均を0とした能力の位置（12で1） */
function zC(k, v) { const C = (G && G.simC) || DEF_C; const c = C[k] != null ? C[k] : 60; return (v - c) / 12; }
function expRnd() { return -Math.log(1 - rnd() * 0.999999); }
const BB_TYPES = ['GB', 'LD', 'FB', 'PU'];
const SPRAY = { GB: [0.50, 0.30, 0.20], LD: [0.38, 0.35, 0.27], FB: [0.30, 0.38, 0.32], PU: [0.40, 0.35, 0.25], HR: [0.72, 0.20, 0.08] };
/* 打球の速さ・角度・方向をつくって、打者と投手の今季の記録に足す（結果はすでに決まっている） */
function recBBE(bat, pit, t, res) {
  const tb = bat.tr || {}; const mu = evMu(bat);
  let la, ev;
  if (res === 'HR') { la = clamp(rn(28, 4.5), 18, 46); ev = Math.max(rn(mu + 21, 4.5), 150 + (LG.evAdd || 0) * 0.5); }
  else {
    const l0 = tb.la || 0;
    if (t === 'GB') la = clamp(rn(-10 + 1.5 * l0, 8), -60, 9.9);
    else if (t === 'LD') la = rf(10, 24.9);
    else if (t === 'FB') la = clamp(rn(33 + 1.5 * l0, 6), 25, 49.9);
    else la = clamp(rn(58, 7), 50, 85);
    const hit = res === '1B' || res === '2B' || res === '3B', xbh = res === '2B' || res === '3B';
    // 打ち損じ（詰まった・引っかけた打球）と、しっかり捉えた打球の2つの山
    const ti = t === 'GB' ? 0 : t === 'LD' ? 1 : t === 'FB' ? 2 : 3;
    const weak = [[0.35, 0.12], [0.12, 0.05], [0.25, 0.08], [0.85, 0.5]][ti][hit ? 1 : 0];
    if (rnd() < weak) ev = rn(mu - 28, 11);
    else ev = rn(mu + 11 + [-1, 3, 1, -3][ti] + (hit ? 3 : 0) + (xbh ? 3 : 0), 10.5);
  }
  // 速い打球ほど出にくい（その打者の限界に近づくほど伸びが鈍る）
  const capS = mu + 30; if (ev > capS) ev = capS + (ev - capS) * 0.5;
  ev = clamp(ev, 40, mu + 52);
  const mph = ev / 1.609344;
  const barrel = mph >= 98 && la >= Math.max(8, 26 - (mph - 98)) && la <= Math.min(50, 30 + (mph - 98) * 1.2);
  const hh = ev >= 152.9, ss = la >= 8 && la <= 32;
  const ty = res === 'HR' ? (la >= 25 ? 'FB' : 'LD') : t;
  const sp = SPRAY[res === 'HR' ? 'HR' : t] || SPRAY.LD; const pl = (tb.pl || 0);
  const pu = sp[0] + 0.06 * pl, op = sp[2] - 0.04 * pl; const r = rnd();
  const dir = r < pu ? 'pul' : r < 1 - op ? 'cen' : 'opp';
  for (const x of [bat, pit]) {
    if (!x) continue;
    const b = x.bt || (x.bt = btBlank());
    b.n++; b.ev += Math.round(ev); if (ev > b.mx) b.mx = Math.round(ev * 10) / 10; if (hh) b.hh++; if (barrel) b.br++; if (ss) b.ss++; b.la += Math.round(la);
    b[ty === 'GB' ? 'gb' : ty === 'LD' ? 'ld' : ty === 'FB' ? 'fb' : 'pu']++;
    if (x === bat) b[dir]++;
  }
}

/* ---------- 能力から見込まれる成績（相手・球場・守備は平均） ---------- */
function neutralBat(p) { return { con: nzk(p.a.con, 'con'), pow: nzk(p.a.pow, 'pow'), eye: nzk(p.a.eye, 'eye'), spd: nzk(p.a.spd, 'spd'), bats: p.bats, fx: skFx(p), sty: batSty(p) }; }
function neutralPit(p) {
  const a = p.a, sty = pitSty(p); const fx = skFx(p);
  return { stuff: velScore(a.vel) * 0.45 + a.brk * 0.55, ctl: a.ctl, thr: p.thr, fx, st: fx.st + fx.nobi * 0.03, ct: fx.ct, sty, fbm: pitFbm(p, sty), cfr: 0 };
}
function avgPit(thr) { const C = G.simC || DEF_C; return { stuff: C.stuff, ctl: C.ctl, thr, fx: DEF_FX, st: 0, ct: 0, sty: DEF_PSTY, fbm: 0, cfr: 0 }; }
function avgBat(bats) { return { con: 0, pow: 0, eye: 0, spd: 0, bats, fx: DEF_FX, sty: DEF_BSTY }; }
/* 1打席の結果の見込み（割合）：四球・死球・三振・本塁打・単打・二塁打・三塁打・アウト */
function paExpect(b, pe) {
  const c = paCore(b, pe, 0, 1);
  const bip = Math.max(0, 1 - c.bb - c.hbp - c.k - c.hr);
  const inPlay = bip * (1 - c.e);
  let s1 = 0, s2 = 0, s3 = 0;
  for (let i = 0; i < 4; i++) {
    const ty = c['t' + i], h = c['h' + i];
    const x3 = XB_T[i][0] * c.tK, x2 = XB_T[i][1] * c.dK;
    const hits = inPlay * ty * h;
    s3 += hits * Math.min(1, x3); s2 += hits * Math.min(1, x2); s1 += hits * Math.max(0, 1 - x3 - x2);
    if (i === 0) s1 += inPlay * ty * (1 - h) * c.inf;
  }
  return { bb: c.bb, hbp: c.hbp, k: c.k, hr: c.hr, s1, s2, s3, e: bip * c.e, gb: c.t0, ld: c.t1, fb: c.t2, pu: c.t3 };
}
function mixExpect(list) {
  const o = {}; let wt = 0;
  for (const [x, w] of list) { wt += w; for (const k in x) o[k] = (o[k] || 0) + x[k] * w; }
  for (const k in o) o[k] /= wt;
  return o;
}
function xLine(e) {
  const pa = 1, ab = pa - e.bb - e.hbp - 0.006;
  const h = e.s1 + e.s2 + e.s3 + e.hr;
  const woba = (0.69 * e.bb + 0.72 * e.hbp + 0.89 * e.s1 + 1.27 * e.s2 + 1.62 * e.s3 + 2.10 * e.hr) / pa;
  return { ba: h / ab, slg: (e.s1 + 2 * e.s2 + 3 * e.s3 + 4 * e.hr) / ab, obp: (h + e.bb + e.hbp) / pa, woba, k: e.k, bb: e.bb, hr: e.hr };
}
function batExpect(p) {
  const b = neutralBat(p);
  return xLine(mixExpect([[paExpect(b, avgPit('R')), 0.72], [paExpect(b, avgPit('L')), 0.28]]));
}
function pitExpect(p) {
  const pe = neutralPit(p);
  return xLine(mixExpect([[paExpect(avgBat('R'), pe), 0.6], [paExpect(avgBat('L'), pe), 0.4]]));
}
/* 投手の「速球の多さ×球の速さ」（速球に強い打者との相性に使う） */
function pitFbm(p, sty) { return 0.6 * (sty || pitSty(p)).fz + 0.4 * velZ(p); }
/* 投手の能力のリーグ内の位置 */
function velZ(p) { const C = G && G.simC; const c = C && C.vel ? C.vel : 146 + velOff(); return clamp((p.a.vel - c) / 4.5, -3, 3.5); }
function brkZ(p) { const C = G && G.simC; return (p.a.brk - (C && C.brk ? C.brk : 62)) / 12; }
function ctlZ(p) { const C = G && G.simC; return (p.a.ctl - (C && C.ctlP ? C.ctlP : 62)) / 12; }

/* ---------- 画面に出すデータ ---------- */
const ARM_BASE = { C: 130, '1B': 126, '2B': 129, '3B': 137, SS: 138, OF: 141 };
/* 球種ごとの数値（球速・回転数・回転効率・変化量・空振り率・球質） */
function pitchRows(p) {
  const T = p.tr || {}; const ar = T.ar || [];
  const vz = velZ(p), bz = brkZ(p);
  const ri = T.ri || 0, gb = T.gb || 0, da = (T.aa != null ? T.aa : 40) - 40;
  return ar.map(x => {
    const D = PITCH[x.t]; if (!D) return null;
    const fbF = D.fam === 'fb';
    const velo = p.a.vel - 1.5 + D.v + (x.v || 0) * (fbF ? 0.4 : 1);
    let spin = D.sp + D.ss * (x.s || 0) + (x.t === 'FF' ? 90 * ri : 0) + (D.fam === 'br' ? 50 * (x.q || 0) : 0);
    spin = Math.max(150, spin * (LG.mlb ? 1 : 0.985));
    const eff = clamp(D.ef + D.es * (x.e || 0) + (x.t === 'FF' ? 3 * ri - 1.5 * gb : x.t === 'SI' ? -2 * ri : 0), 5, 100);
    const ivb = D.ivb + D.ki[0] * (spin - D.sp) + D.ki[1] * (eff - D.ef) + D.ki[2] * da + (x.t === 'FF' ? 2.5 * ri : 0) - (x.t === 'SI' ? 2 * gb : 0);
    const hb = D.hb + D.kh[0] * (spin - D.sp) + D.kh[1] * (eff - D.ef) + D.kh[2] * da + (x.t === 'SI' ? 1.5 * gb : 0);
    const wh = clamp(D.wh + 4 * (x.q || 0) + (fbF ? 2.5 * vz + (x.t === 'FF' ? 3 * ri : 0) : 2 * bz), 3, 60);
    const stuff = 100 + 9 * ((x.q || 0) - (fbF ? 0 : 0.25)) + (fbF ? 7 * vz + (x.t === 'FF' ? 5 * ri + 2 * (T.ex || 0) : x.t === 'SI' ? 3 * gb : 0) : 7 * bz);
    return { t: x.t, n: pitchName(x.t), u: x.u, velo, spin, eff, ivb, hb, wh, stuff, c: D.c, fam: D.fam };
  }).filter(Boolean);
}
/* 打撃・走塁・守備の計測値（能力と個性から） */
function batTrack(p) {
  const a = p.a, T = p.tr || {};
  const zp = zC('pow', a.pow), zc = zC('con', a.con), ze = zC('eye', a.eye), zs = zC('spd', a.spd), zr = zC('arm', a.arm), zf = zC('fld', a.fld);
  const la = T.la || 0, ag = T.ag || 0, fb = T.fb || 0, sw = T.sw || 0;
  const m = {};
  m.bs = 112 + (LG.batAdd || 0) + 4.0 * zp + 2.0 * sw + 1.5 * (T.bs || 0) + 0.6 * zc;
  m.sl = clamp(2.22 + 0.08 * sw + 0.03 * zp - 0.03 * zc + 0.03 * (T.bs || 0), 1.8, 2.7);
  m.aa = clamp(10 + 2.8 * la + 0.8 * sw, -5, 25);
  m.rt = clamp(0.165 - 0.0045 * zc - 0.006 * fb - 0.001 * ze, 0.135, 0.195);
  m.swg = clamp(47 + 3.5 * ag + 1.0 * zp - 1.5 * ze, 30, 65);
  m.zsw = clamp(67 + 4.0 * ag + 1.5 * zp + 0.5 * ze, 50, 85);
  m.ch = clamp(28.5 + 3.0 * ag - 4.5 * ze + 1.0 * sw, 12, 48);
  m.ct = clamp(76.5 + 5.0 * zc - 3.5 * sw - 1.0 * zp, 55, 93);
  m.zct = clamp(85 + 4.0 * zc - 2.5 * sw - 0.6 * zp, 68, 97);
  m.wh = 100 - m.ct;
  m.rvf = 0.25 * zc + 0.30 * zp + 0.45 * fb;
  m.rvb = 0.30 * zc + 0.25 * ze + 0.15 * zp - 0.45 * fb;
  m.evx = evMu(p);
  m.spr = clamp(8.23 + 0.30 * zs + 0.12 * (T.sp || 0), 6.6, 9.6);
  m.h1 = clamp(4.40 - 0.55 * (m.spr - 8.23) - (p.bats === 'L' ? 0.10 : p.bats === 'S' ? 0.05 : 0), 3.65, 5.0);
  m.arm = (ARM_BASE[p.pos] || 135) + 8 * zr + 2.5 * (T.ar || 0);
  m.jp = 0.5 * zf + 0.35 * (T.jp || 0) + 0.1 * zs;
  const pw = { C: 0.5, '1B': 0.4, '2B': 1.0, '3B': 0.9, SS: 1.2, OF: 1.0 }[p.pos] || 0.8;
  m.oaa = ((zf * 0.65 + zr * 0.2 + zs * 0.15) * 7 + 2 * (T.jp || 0)) * pw;
  if (p.pos === 'C') {
    m.pop = clamp(1.95 - 0.035 * zr - 0.02 * zf - 0.015 * (T.pt || 0), 1.75, 2.15);
    m.frm = 4 * (T.fr != null ? T.fr : -0.6) + 1.5 * zf;
  }
  return m;
}
/* 投手の計測値 */
function pitTrack(p) {
  const a = p.a, T = p.tr || {}; const rows = pitchRows(p);
  const cz = ctlZ(p), sz = zC('stuff', velScore(a.vel) * 0.45 + a.brk * 0.55);
  const zn = T.zn || 0, ri = T.ri || 0;
  const m = { rows };
  const ff = rows.find(r => r.t === 'FF') || rows.find(r => r.fam === 'fb') || rows[0];
  m.mxv = Math.min(a.vel + 1.5 + 1.5 * hash2(p.id, 71), 166 + velOff());
  m.ffv = ff ? ff.velo : a.vel - 1.5;
  m.ffs = ff ? ff.spin : null; m.ffi = ff ? ff.ivb : null;
  m.ext = 1.93 + (LG.mlb ? 0.02 : 0) + 0.11 * (T.ex || 0);
  const aa = T.aa != null ? T.aa : 40;
  m.aa = aa;
  m.rh = Math.max(0.5, (aa >= 15 ? 1.38 + 0.0095 * aa : 1.5225 - 0.03 * (15 - aa)) + 0.06 * (T.rh || 0));
  m.vaa = ff ? -4.8 + 0.04 * (ff.ivb - 40) - 1.6 * (m.rh - 1.76) + 0.03 * (ff.velo - 144.5 - velOff()) + 0.25 * (m.ext - 1.94) : null;
  m.zone = clamp(49 + 2.5 * zn + 1.0 * cz, 38, 60);
  m.fst = clamp(61 + 2.5 * zn + 2.0 * cz, 50, 72);
  const out = rows.filter(r => r.fam !== 'fb').reduce((b, r) => (!b || r.stuff > b.stuff ? r : b), null);
  m.chs = clamp(29 + 2.2 * brkZ(p) + 1.0 * ri + (out ? (out.stuff - 100) * 0.08 : 0) + 0.6 * cz, 18, 42);
  const tu = sum(rows, r => r.u) || 1;
  m.wh = sum(rows, r => r.wh * r.u) / tu;
  m.csw = clamp(28.5 + 1.6 * sz + 0.8 * cz + 0.6 * ri, 22, 37);
  m.stf = sum(rows, r => r.stuff * r.u) / tu;
  m.loc = 100 + 6 * cz + 1.5 * zn;
  m.ptg = 100 + 0.6 * (m.stf - 100) + 0.8 * (m.loc - 100);
  m.out = out ? out.t : null;
  return m;
}
/* 今季の打球（打者／投手） */
function btStats(p) {
  const b = p.bt; if (!b || !b.n) return null;
  const n = b.n, nt = b.gb + b.ld + b.fb + b.pu || 1, nd = b.pul + b.cen + b.opp || 1;
  return { n, ev: b.ev / n, mx: b.mx, la: b.la / n, hh: b.hh / n * 100, br: b.br / n * 100, ss: b.ss / n * 100, gb: b.gb / nt * 100, ld: b.ld / nt * 100, fb: b.fb / nt * 100, pu: b.pu / nt * 100, pul: b.pul / nd * 100, cen: b.cen / nd * 100, opp: b.opp / nd * 100 };
}
/* リーグ全体のセイバー指標の基準（今季） */
let LGS_CACHE = { key: '', v: null };
function lgSaber() {
  const key = G.year + ':' + G.dayNo;
  if (LGS_CACHE.key === key && LGS_CACHE.v) return LGS_CACHE.v;
  let num = 0, den = 0, runs = 0, pa = 0, er = 0, outs = 0, hr = 0, bb = 0, hbp = 0, so = 0;
  for (const T of G.teams) for (const p of roster(T.id)) {
    const s = p.st; if (!s) continue;
    if (isP(p)) { er += s.er; outs += s.outs; hr += s.hr; bb += s.bb; hbp += s.hbp; so += s.so; }
    else { num += woNum(s); den += woDen(s); runs += s.r; pa += s.pa; }
  }
  const ok = den > 2000 && outs > 3000;
  const era = ok ? er * 27 / outs : (LGC.era0 || 3.7) + 0.1;
  const ip = outs / 3;
  const v = { woba: ok ? num / den : 0.315, rpa: ok && pa ? runs / pa : 0.115, era, fipC: ok ? era - (13 * hr + 3 * (bb + hbp) - 2 * so) / ip : 3.1 };
  LGS_CACHE = { key, v };
  return v;
}
function batSaber(p) {
  const s = p.st; if (!s || s.pa < 1) return null; const L = lgSaber();
  const den = woDen(s); const woba = den ? woNum(s) / den : 0;
  const bd = s.ab - s.so - s.hr + s.sf;
  return { woba, wrc: L.rpa > 0 ? ((woba - L.woba) / 1.2 + L.rpa) / L.rpa * 100 : 100, iso: bSlg(s) - bAvg(s), babip: bd > 0 ? (s.h - s.hr) / bd : 0, kp: s.so / s.pa * 100, bbp: s.bb / s.pa * 100, bbk: s.so ? s.bb / s.so : s.bb };
}
function pitSaber(p) {
  const s = p.st; if (!s || !s.bf || !s.outs) return null; const L = lgSaber();
  const ip = s.outs / 3; const bd = s.bf - s.bb - s.hbp - s.so - s.hr;
  return { fip: (13 * s.hr + 3 * (s.bb + s.hbp) - 2 * s.so) / ip + L.fipC, kp: s.so / s.bf * 100, bbp: s.bb / s.bf * 100, kbb: (s.so - s.bb) / s.bf * 100, babip: bd > 0 ? (s.h - s.hr) / bd : 0, hr9: s.hr * 9 / ip };
}
/* 期待防御率：能力から見込まれる被wOBAを、平均的な投手と比べて防御率に直す */
function xEraOf(x) {
  const L = lgSaber();
  const avgP = xLine(mixExpect([[paExpect(avgBat('R'), avgPit('R')), 0.6], [paExpect(avgBat('L'), avgPit('R')), 0.4]]));
  const ra = v => Math.max(0.02, L.rpa + (v.woba - avgP.woba) / 1.2) * 27 / Math.max(0.4, 1 - v.obp);
  return L.era * ra(x) / ra(avgP);
}

/* ---------- データ項目の一覧（画面・ランキング・パーセンタイル共通） ----------
   g：1＝高いほどよい、-1＝低いほどよい、0＝よし悪しではなく傾向
   s：'abil' 能力から／'bt' 今季の打球（打球40以上）／'sab' 今季の成績（打者100打席・投手100人以上） */
const MET = {
  // 打者：スイング・選球
  bs: { n: 'スイングスピード', u: 'km/h', f: 1, g: 1, s: 'abil', sp: true, h: 'バットの芯（先端から約15cm）が動く速さ' },
  sl: { n: 'スイングの長さ', u: 'm', f: 2, g: 0, s: 'abil', h: '構えからボールを捉えるまでにバットの先が動く距離。長いほど力強く、短いほど確実' },
  aa: { n: 'アタックアングル', u: '°', f: 1, g: 0, s: 'abil', h: 'ボールを捉える瞬間のバットの軌道の角度。大きいほど打球が上がる' },
  rt: { n: '反応時間', u: '秒', f: 3, g: -1, s: 'abil', h: '球種を見極めてスイングを始めるまでの時間。短いほど速い球に対応できる' },
  swg: { n: 'スイング率', u: '%', f: 1, g: 0, s: 'abil', h: '投球のうちバットを振った割合' },
  zsw: { n: 'ゾーン内スイング率', u: '%', f: 1, g: 1, s: 'abil', h: 'ストライクゾーンの球を振った割合' },
  ch: { n: 'チェイス率', u: '%', f: 1, g: -1, s: 'abil', h: 'ボール球を振ってしまう割合' },
  ct: { n: 'コンタクト率', u: '%', f: 1, g: 1, s: 'abil', h: '振ったときにバットに当たる割合' },
  zct: { n: 'ゾーン内コンタクト率', u: '%', f: 1, g: 1, s: 'abil', h: 'ストライクゾーンの球を振って当てた割合' },
  wh: { n: '空振り率', u: '%', f: 1, g: -1, s: 'abil', h: '振ったうち空振りになる割合' },
  rvf: { n: '対速球', u: '', f: 1, g: 1, s: 'abil', sign: true, h: '速球系に対する得点の稼ぎ（100球あたりの得点価値）' },
  rvb: { n: '対変化球', u: '', f: 1, g: 1, s: 'abil', sign: true, h: '変化球・落ちる球に対する得点の稼ぎ（100球あたりの得点価値）' },
  xba: { n: '期待打率', u: '', f: 'avg', g: 1, s: 'abil', h: '能力と打球の質から見込まれる打率（相手・球場は平均）' },
  xslg: { n: '期待長打率', u: '', f: 'avg', g: 1, s: 'abil', h: '能力と打球の質から見込まれる長打率' },
  xwoba: { n: '期待wOBA', u: '', f: 'avg', g: 1, s: 'abil', h: '能力から見込まれる打撃の総合値（wOBA）' },
  // 打者：走塁・守備
  spr: { n: 'スプリントスピード', u: 'm/秒', f: 2, g: 1, s: 'abil', h: '全力で走ったときのいちばん速い1秒間の距離' },
  h1: { n: '一塁到達タイム', u: '秒', f: 2, g: -1, s: 'abil', h: '打ってから一塁に着くまでの時間（左打者は短くなる）' },
  arm: { n: '送球の速さ', u: 'km/h', f: 1, g: 1, s: 'abil', sp: true, grp: 'pos', h: '強い送球の球速（同じ守備位置の中で比べる）' },
  jp: { n: '一歩目の反応', u: 'm', f: 1, g: 1, s: 'abil', sign: true, h: '打球への最初の3秒で平均より余分に進める距離' },
  oaa: { n: '守備範囲（OAA）', u: '', f: 0, g: 1, s: 'abil', sign: true, h: '平均的な野手に比べて1年でいくつ多くアウトを取れるかの見込み' },
  pop: { n: 'ポップタイム', u: '秒', f: 2, g: -1, s: 'abil', grp: 'C', h: '捕手が捕ってから二塁で野手が捕るまでの時間' },
  frm: { n: 'フレーミング', u: '点', f: 1, g: 1, s: 'abil', sign: true, grp: 'C', h: '際どい球をストライクにしてもらう技術で、1年に防ぐ失点の見込み' },
  // 打者：今季の打球
  ev: { n: '平均打球速度', u: 'km/h', f: 1, g: 1, s: 'bt', sp: true, h: '今季打った打球の速さの平均' },
  mx: { n: '最高打球速度', u: 'km/h', f: 1, g: 1, s: 'bt', sp: true, h: '今季いちばん速かった打球' },
  la: { n: '平均打球角度', u: '°', f: 1, g: 0, s: 'bt', h: '打球が上がった角度の平均' },
  hh: { n: 'ハードヒット率', u: '%', f: 1, g: 1, s: 'bt', h: '打球速度153km/h（95マイル）以上の打球の割合' },
  br: { n: 'バレル率', u: '%', f: 1, g: 1, s: 'bt', h: '長打になりやすい速さと角度の組み合わせ（バレル）の打球の割合' },
  ss: { n: 'スイートスポット率', u: '%', f: 1, g: 1, s: 'bt', h: '打球角度8〜32度の打球の割合' },
  gb: { n: 'ゴロ率', u: '%', f: 1, g: 0, s: 'bt' }, ld: { n: 'ライナー率', u: '%', f: 1, g: 1, s: 'bt' }, fb: { n: 'フライ率', u: '%', f: 1, g: 0, s: 'bt' },
  pu: { n: '内野フライ率', u: '%', f: 1, g: -1, s: 'bt' },
  pul: { n: '引っ張り率', u: '%', f: 1, g: 0, s: 'bt' }, cen: { n: 'センター方向', u: '%', f: 1, g: 0, s: 'bt' }, opp: { n: '逆方向', u: '%', f: 1, g: 0, s: 'bt' },
  // 打者：今季の成績から
  woba: { n: 'wOBA', u: '', f: 'avg', g: 1, s: 'sab', h: '打撃の総合値。安打の種類と四死球に得点への貢献の重みをつけた出塁率' },
  wrc: { n: 'wRC+', u: '', f: 0, g: 1, s: 'sab', h: '得点を生み出す力。リーグ平均を100とした値' },
  iso: { n: 'ISO', u: '', f: 'avg', g: 1, s: 'sab', h: '長打率から打率を引いた純粋な長打力' },
  babip: { n: 'BABIP', u: '', f: 'avg', g: 1, s: 'sab', h: '本塁打を除くフェアの打球が安打になった割合（運にも左右される）' },
  kp: { n: '三振率', u: '%', f: 1, g: -1, s: 'sab' }, bbp: { n: '四球率', u: '%', f: 1, g: 1, s: 'sab' },
  bbk: { n: 'BB/K', u: '', f: 2, g: 1, s: 'sab', h: '四球を三振で割った値' },
  // 投手：球威・フォーム
  mxv: { n: '最速', u: 'km/h', f: 0, g: 1, s: 'abil', sp: true, h: '直球のいちばん速い球' },
  ffv: { n: '直球の平均球速', u: 'km/h', f: 1, g: 1, s: 'abil', sp: true },
  ffs: { n: '直球の回転数', u: 'rpm', f: 0, g: 1, s: 'abil', h: '1分あたりの回転数' },
  ffi: { n: '直球の縦の変化', u: 'cm', f: 1, g: 1, s: 'abil', h: '重力だけで落ちた場合に比べてどれだけ落ちなかったか（ホップ成分）' },
  ext: { n: 'エクステンション', u: 'm', f: 2, g: 1, s: 'abil', h: 'プレートから球を離す位置までの前への距離。長いほど打者には速く感じる' },
  paa: { n: '腕の角度', u: '°', f: 0, g: 0, s: 'abil', h: '球を離すときの腕の角度（水平が0度）' },
  rh: { n: 'リリースの高さ', u: 'm', f: 2, g: 0, s: 'abil' },
  vaa: { n: '直球の到達角度', u: '°', f: 1, g: 1, s: 'abil', h: '直球がホームに入るときの角度。0に近い（平ら）ほど高めで空振りを取りやすい' },
  stf: { n: '球質評価（Stuff+）', u: '', f: 0, g: 1, s: 'abil', h: '球速・回転・変化量から見た球の威力。平均100' },
  loc: { n: '制球評価（Location+）', u: '', f: 0, g: 1, s: 'abil', h: '狙ったところへ投げる力。平均100' },
  ptg: { n: '総合評価（Pitching+）', u: '', f: 0, g: 1, s: 'abil', h: '球質と制球を合わせた投球の評価。平均100' },
  zone: { n: 'ゾーン率', u: '%', f: 1, g: 0, s: 'abil', h: '投球のうちストライクゾーンに入る割合' },
  fst: { n: '初球ストライク率', u: '%', f: 1, g: 1, s: 'abil' },
  chs: { n: '被チェイス率', u: '%', f: 1, g: 1, s: 'abil', h: 'ボール球を打者に振らせた割合' },
  pwh: { n: '空振り率', u: '%', f: 1, g: 1, s: 'abil', h: '打者が振ったうち空振りになる割合（球種の割合で平均）' },
  csw: { n: 'CSW率', u: '%', f: 1, g: 1, s: 'abil', h: '見逃しと空振りのストライクの割合' },
  xera: { n: '期待防御率', u: '', f: 2, g: -1, s: 'abil', h: '能力から見込まれる防御率（相手・球場・守備は平均）' },
  // 投手：今季の被打球と成績
  pev: { n: '被平均打球速度', u: 'km/h', f: 1, g: -1, s: 'bt', sp: true }, phh: { n: '被ハードヒット率', u: '%', f: 1, g: -1, s: 'bt' },
  pbr: { n: '被バレル率', u: '%', f: 1, g: -1, s: 'bt' }, pgb: { n: 'ゴロ率', u: '%', f: 1, g: 1, s: 'bt' },
  fip: { n: 'FIP', u: '', f: 2, g: -1, s: 'sab', h: '奪三振・四死球・被本塁打だけで評価した防御率（守備の影響を除く）' },
  pkp: { n: '奪三振率', u: '%', f: 1, g: 1, s: 'sab', h: '対戦した打者のうち三振を奪った割合' }, pbbp: { n: '与四球率', u: '%', f: 1, g: -1, s: 'sab' },
  kbb: { n: 'K-BB%', u: '%', f: 1, g: 1, s: 'sab', h: '奪三振率から与四球率を引いた値' },
  pbab: { n: '被BABIP', u: '', f: 'avg', g: -1, s: 'sab' }, hr9: { n: '被本塁打率', u: '/9回', f: 2, g: -1, s: 'sab', h: '9イニングあたりの被本塁打' }
};
const MET_BAT_ABIL = ['bs', 'sl', 'aa', 'rt', 'swg', 'zsw', 'ch', 'ct', 'zct', 'wh', 'rvf', 'rvb', 'xba', 'xslg', 'xwoba', 'spr', 'h1', 'arm', 'jp', 'oaa', 'pop', 'frm'];
const MET_BAT_BT = ['ev', 'mx', 'la', 'hh', 'br', 'ss', 'gb', 'ld', 'fb', 'pu', 'pul', 'cen', 'opp'];
const MET_BAT_SAB = ['woba', 'wrc', 'iso', 'babip', 'kp', 'bbp', 'bbk'];
const MET_PIT_ABIL = ['mxv', 'ffv', 'ffs', 'ffi', 'ext', 'paa', 'rh', 'vaa', 'stf', 'loc', 'ptg', 'zone', 'fst', 'chs', 'pwh', 'csw', 'xera'];
const MET_PIT_BT = ['pev', 'phh', 'pbr', 'pgb'];
const MET_PIT_SAB = ['fip', 'pkp', 'pbbp', 'kbb', 'pbab', 'hr9'];
const BT_MIN = 40, SAB_MIN = 100;

/* 1人分のデータ（null は「まだない」）。同じ日のあいだはキャッシュする */
function playerData(p) {
  const key = G ? G.year + ':' + G.dayNo + ':' + curTurn() : '';
  if (p._mk && p._mk.key === key) return p._mk.v;
  ensureTraits(p);
  const v = {};
  if (!isP(p)) {
    const t = batTrack(p); Object.assign(v, t);
    v.ev = null; v.mx = null;
    const x = batExpect(p); v.xba = x.ba; v.xslg = x.slg; v.xwoba = x.woba;
    const b = btStats(p);
    for (const k of MET_BAT_BT) v[k] = b && b.n >= BT_MIN ? b[k] : null;
    v.btn = b ? b.n : 0;
    const s = p.st && p.st.pa >= SAB_MIN ? batSaber(p) : null;
    for (const k of MET_BAT_SAB) v[k] = s ? s[k] : null;
    // 打球傾向の見込み（能力から）
    const e = mixExpect([[paExpect(neutralBat(p), avgPit('R')), 0.72], [paExpect(neutralBat(p), avgPit('L')), 0.28]]);
    v.gbx = e.gb * 100; v.ldx = e.ld * 100; v.fbx = e.fb * 100; v.pux = e.pu * 100;
    const pl = (p.tr && p.tr.pl) || 0; v.pulx = 40 + 6 * pl; v.oppx = 26 - 4 * pl; v.cenx = 100 - v.pulx - v.oppx;
    v.lax = 12.5 + 4.2 * ((p.tr && p.tr.la) || 0) + 0.6 * ((p.tr && p.tr.sw) || 0);
  } else {
    const t = pitTrack(p); Object.assign(v, t);
    v.paa = t.aa; v.pwh = t.wh;
    const x = pitExpect(p); v.xera = xEraOf(x); v.xk = x.k * 100; v.xbb = x.bb * 100;
    const b = btStats(p);
    v.pev = b && b.n >= BT_MIN ? b.ev : null; v.phh = b && b.n >= BT_MIN ? b.hh : null; v.pbr = b && b.n >= BT_MIN ? b.br : null; v.pgb = b && b.n >= BT_MIN ? b.gb : null;
    v.btn = b ? b.n : 0;
    const s = p.st && p.st.bf >= SAB_MIN ? pitSaber(p) : null;
    v.fip = s ? s.fip : null; v.pkp = s ? s.kp : null; v.pbbp = s ? s.bbp : null; v.kbb = s ? s.kbb : null; v.pbab = s ? s.babip : null; v.hr9 = s ? s.hr9 : null;
  }
  p._mk = { key, v };
  return v;
}

/* ---------- リーグ内の順位（パーセンタイル） ---------- */
let DIST = { key: '', d: null };
function metDist() {
  const key = G.year + ':' + G.dayNo + ':' + curTurn() + ':' + G.teams.length;
  if (DIST.key === key && DIST.d) return DIST.d;
  const d = {};
  const push = (k, v) => { if (v == null || !isFinite(v)) return; (d[k] || (d[k] = [])).push(v); };
  for (const T of G.teams) for (const p of rosterLv(T.id, 1)) {
    const v = playerData(p);
    if (!isP(p)) {
      for (const k of MET_BAT_ABIL.concat(MET_BAT_BT, MET_BAT_SAB)) {
        if (k === 'arm') { push('arm:' + (p.pos === 'C' ? 'C' : p.pos === 'OF' ? 'OF' : 'IF'), v.arm); continue; }
        push(k, v[k]);
      }
    } else for (const k of MET_PIT_ABIL.concat(MET_PIT_BT, MET_PIT_SAB)) push(k, v[k]);
  }
  for (const k in d) d[k].sort((a, b) => a - b);
  DIST = { key, d };
  return d;
}
/* そのリーグで下から何%の位置か（よし悪しの向きをそろえる。0〜100） */
function metPct(k, v, p) {
  if (v == null || !isFinite(v)) return null;
  const D = metDist(); const key = k === 'arm' && p ? 'arm:' + (p.pos === 'C' ? 'C' : p.pos === 'OF' ? 'OF' : 'IF') : k;
  const arr = D[key]; if (!arr || arr.length < 5) return null;
  let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; }
  let lo2 = lo, hi2 = arr.length; while (lo2 < hi2) { const mid = (lo2 + hi2) >> 1; if (arr[mid] <= v) lo2 = mid + 1; else hi2 = mid; }
  const pct = clamp(Math.round(((lo + lo2) / 2) / arr.length * 100), 1, 99);
  return MET[k] && MET[k].g === -1 ? 100 - pct : pct;
}
/* 表示用の文字（メジャー版は速さにマイルを添える） */
function metFmt(k, v, short) {
  if (v == null || !isFinite(v)) return '―';
  const M = MET[k] || { f: 1, u: '' };
  let s = M.f === 'avg' ? fmtAvg(v) : v.toFixed(M.f);
  if (M.sign && v > 0) s = '+' + s;
  if (M.u && !short) s += M.u === '%' || M.u === '°' ? M.u : ' ' + M.u;
  return s;
}

/* ---------- タイプ（個性を短い言葉で） ---------- */
function styleTags(p) {
  ensureTraits(p);
  const T = p.tr; const out = [];
  const add = (n, d, c) => out.push({ n, d, c: c || '' });
  if (!isP(p)) {
    const m = batTrack(p);
    if (T.la >= 0.9) add('フライボール打者', '打球が上がりやすく、長打が出るがフライアウトも多い');
    else if (T.la <= -0.9) add('ゴロ打者', '低い打球が多く、本塁打は少ないが安打になりやすい');
    if (T.pl >= 0.9) add('引っ張り型', '引っ張った打球が多く、本塁打になりやすい');
    else if (T.pl <= -0.9) add('広角に打ち分ける', '逆方向にも打ち、安打になりやすい');
    if (T.ag >= 1.0) add('積極打法', '早いカウントから積極的に振る。四球は少ない');
    else if (T.ag <= -1.0) add('じっくり見る', '球をよく見て四球を選ぶ');
    if (T.fb >= 1.0) add('速球に強い', '速い球・速球の多い投手を得意にする');
    else if (T.fb <= -1.0) add('変化球に強い', '変化球の多い投手を得意にする');
    if (T.sw >= 1.0) add('フルスイング', '大きく振って長打を狙う。空振りも多い');
    else if (T.sw <= -1.0) add('コンパクトなスイング', '空振りが少なく、確実に当てる');
    if (m.spr >= 8.85) add('俊足', `スプリントスピード ${m.spr.toFixed(2)}m/秒`);
    if (m.arm >= (ARM_BASE[p.pos] || 135) + 10) add('強肩', `送球 ${Math.round(m.arm)}km/h`);
    if (p.pos === 'C' && m.frm >= 4) add('フレーミングの名手', '際どい球をストライクにしてもらうのがうまい');
  } else {
    const m = pitTrack(p); const sty = pitSty(p);
    if (m.mxv >= 155 + velOff() && m.pwh >= 27) add('パワーピッチャー', `最速${Math.round(m.mxv)}km/h`);
    if (T.gb >= 0.9) add('ゴロを打たせる', '低めの動く球でゴロを打たせ、本塁打を許さない');
    if (T.ri >= 0.9) add('浮き上がる直球', '回転の効いた直球で高めの空振りを取る');
    if (T.zn >= 1.0) add('ストライク先行', 'どんどんゾーンで勝負する。四球は少ないが打たれることも');
    else if (T.zn <= -1.0) add('コーナーを突く', 'ゾーンの外を使って打ち取る');
    if (T.aa < 3) add('アンダースロー', `腕の角度 ${T.aa}°`); else if (T.aa < 25) add('サイドスロー', `腕の角度 ${T.aa}°`);
    if (sty.plt >= 1.0) add(p.thr === 'L' ? '左打者キラー' : '右打者に強い', '同じ利き手の打者を特に得意にする');
    else if (sty.plt <= -0.9) add('左右を苦にしない', '逆の利き手の打者にも打たれにくい');
    const best = (T.ar || []).filter(x => PITCH[x.t] && PITCH[x.t].fam !== 'fb').sort((a, b) => b.q - a.q)[0];
    if (best && best.q >= 1.1) add(`決め球は${pitchName(best.t)}`, '空振りを奪える武器の球');
    const n = (T.ar || []).length;
    if (n >= 6) add('多彩な球種', `${n}球種を投げ分ける`); else if (n <= 2) add(`${n}球種で勝負`, '少ない球種を磨き上げている');
  }
  return out;
}

/* ---------- 1年ごとの変化（12月） ---------- */
function newPitchFor(p) {
  const have = new Set((p.tr.ar || []).map(x => x.t)); const mlb = !!LG.mlb;
  const c = [['SL', 0.5], ['ST', mlb ? 0.45 : 0.3], ['CU', 0.3], ['CH', mlb ? 0.4 : 0.25], ['FS', mlb ? 0.3 : 0.45], ['FC', 0.4], ['SI', 0.25]].filter(x => !have.has(x[0]));
  return c.length ? wpick(c, x => x[1])[0] : null;
}
function addPitch(p, t, q) {
  const ar = p.tr.ar || (p.tr.ar = []);
  if (ar.some(x => x.t === t) || !PITCH[t]) return false;
  ar.push({ t, u: 10, q: r2(q != null ? q : rn(0, 0.5)), s: r1(rn(0, 1)), e: r1(rn(0, 1)), v: r1(rn(0, 1.2)) });
  p.tr.ar = normUsage(ar); p._sty = null; p._mk = null;
  return true;
}
function traitYearly() {
  const learned = [];
  for (const T of G.teams) for (const p of roster(T.id)) {
    ensureTraits(p); const t = p.tr; const age = p.age;
    if (!isP(p)) {
      t.la = clT(t.la + (age <= 26 ? 0.03 : 0) + rn(0, 0.10));
      t.ag = clT(t.ag - (age >= 28 ? 0.03 : 0) + rn(0, 0.08));
      t.pl = clT(t.pl + rn(0, 0.06)); t.fb = clT(t.fb + rn(0, 0.08)); t.sw = clT(t.sw + rn(0, 0.07));
      if (t.fr != null) t.fr = clT(t.fr + (age <= 30 ? 0.04 : 0) + rn(0, 0.06));
      else if (p.pos === 'C') { t.fr = clT(rn(-0.5, 0.6)); t.pt = r2(rn(0, 1)); }
    } else {
      t.gb = clT(t.gb + rn(0, 0.06)); t.ri = clT(t.ri + rn(0, 0.06) - (age >= 33 ? 0.04 : 0)); t.zn = clT(t.zn + rn(0, 0.06));
      for (const x of t.ar) { if (age <= 28) x.q = r2(clamp(x.q + rf(0, 0.08), -2, 2.5)); if (age >= 33 && chance(0.4)) x.s = r1(x.s - 0.1); }
      const nonFb = t.ar.filter(x => PITCH[x.t] && PITCH[x.t].fam !== 'fb').length;
      const user = isUser(T.id);
      if (age <= 30 && nonFb < (p.pt === 'SP' ? 4 : 3) && chance((age <= 25 ? 0.12 : 0.06) * (user ? 0.8 + coach('pit') / 250 : 1))) {
        const k = newPitchFor(p); if (k && addPitch(p, k, rn(-0.2, 0.5)) && user) learned.push({ p, k });
      }
    }
    p._sty = null; p._mk = null;
  }
  for (const x of learned.slice(0, 6)) notify('dev', `${x.p.name}が新しい球種「${pitchName(x.k)}」を覚えました`, { pid: x.p.id, go: 'training' });
  if (learned.length > 6) notify('dev', `ほかに${learned.length - 6}人の投手が新しい球種を覚えました`, { go: 'training' });
}
