/* =========================================================
   チーム運営：運営プラン／機器／球団行事／個別ケア／効果のまとめ
   ========================================================= */
/* 効果の見せ方（t: mul＝倍率、kx＝能力ごとの伸び、pct＝割合、pp＝確率の上乗せ、add＝足し算。g: 1＝大きいほど良い、-1＝小さいほど良い） */
const FX_ROWS = [
  { k: 'grow', l: '成長（全体）', s: '成長', t: 'mul', g: 1 },
  { k: 'kxBat', l: '打撃の伸び', t: 'kx', g: 1, keys: ['con', 'pow', 'eye'] },
  { k: 'kxPit', l: '投球の伸び', t: 'kx', g: 1, keys: ['vel', 'ctl', 'brk'] },
  { k: 'kxBody', l: '走力・肩・スタミナの伸び', t: 'kx', g: 1, keys: ['spd', 'arm', 'sta'] },
  { k: 'farm', l: '2軍の成長', t: 'mul', g: 1 },
  { k: 'f3', l: '育成選手の成長', t: 'mul', g: 1 },
  { k: 'y23', l: '23歳以下の成長', t: 'mul', g: 1 },
  { k: 'camp', l: 'キャンプでの成長', t: 'mul', g: 1 },
  { k: 'y20', l: '20歳以下の成長', t: 'mul', g: 1 },
  { k: 'decl', l: 'ベテランの衰え', s: '衰え', t: 'mul', g: -1 },
  { k: 'inj', l: '故障のしやすさ', s: '故障', t: 'mul', g: -1 },
  { k: 'injP', l: '投手の故障', t: 'mul', g: -1 },
  { k: 'injF', l: '2軍の故障', t: 'mul', g: -1 },
  { k: 'campInj', l: 'キャンプでの故障', t: 'mul', g: -1 },
  { k: 'rec', l: '故障の治る速さ', s: '治る速さ', t: 'pct', g: 1 },
  { k: 'fat', l: '野手の疲れの抜け（週）', s: '疲れの抜け', t: 'add', g: 1 },
  { k: 'formUp', l: '調子の上向きやすさ', s: '調子の上向き', t: 'pp', g: 1 },
  { k: 'slump', l: '不調からの立ち直り', s: '不調からの回復', t: 'pp', g: 1 },
  { k: 'vol', l: '調子の波', t: 'mul', g: -1 },
  { k: 'mor', l: 'やる気', t: 'add', g: 1 },
  { k: 'morF', l: '2軍のやる気', t: 'add', g: 1 },
  { k: 'morY', l: '若手（23歳以下）のやる気', s: '若手のやる気', t: 'add', g: 1 },
  { k: 'adapt', l: '海外選手のなじみ', s: '海外選手のなじみ', t: 'mul', g: 1 },
  { k: 'tac', l: '采配（試合での能力の上乗せ）', s: '采配', t: 'add', g: 1 },
  { k: 'road', l: '遠征の疲れ', t: 'mul', g: -1 }
];
const KX_ORDER = ['con', 'pow', 'eye', 'vel', 'ctl', 'brk', 'spd', 'arm', 'fld', 'sta'];
function fxDelta(r, f) {
  let v;
  if (r.t === 'kx') { v = avg(r.keys, k => f.kx[k] || 1) - 1; }
  else if (r.t === 'mul') v = (f[r.k] == null ? 1 : f[r.k]) - 1;
  else v = f[r.k] || 0;
  return Math.abs(v) < 1e-4 ? 0 : v;
}
function fxNum(r, d) {
  const sg = d > 0 ? '+' : '−'; const a = Math.abs(d);
  if (r.t === 'mul' || r.t === 'kx' || r.t === 'pct') { const p = a * 100; return sg + (p < 10 ? trimNum(p.toFixed(1)) : Math.round(p)) + '%'; }
  if (r.t === 'pp') return sg + trimNum((a * 100).toFixed(1)) + '%';
  return sg + trimNum(a.toFixed(2));
}
function fxCell(r, d) { if (!d) return '<span class="faint">―</span>'; return `<span class="${d * r.g > 0 ? 'pos' : 'neg'}">${fxNum(r, d)}</span>`; }
/* 効果の短い説明（運営プランの段階・機器のカード用） */
function fxShort(def, html) {
  if (!def) return [];
  const out = []; const kx = Object.assign({}, def.kx || {}, def.kxA || {});
  const byV = {};
  for (const k of KX_ORDER) if (kx[k] && Math.abs(kx[k] - 1) > 1e-4) { const key = kx[k].toFixed(4); (byV[key] = byV[key] || []).push(k); }
  const kr = { t: 'mul', g: 1 };
  for (const v of Object.keys(byV).sort((a, b) => Math.abs(b - 1) - Math.abs(a - 1))) {
    const ks = byV[v]; const d = +v - 1; const nm = ks.length >= 5 ? '体の能力' : ks.map(k => ATTR_JP[k]).join('・');
    out.push(html ? `${nm}の伸び<b class="${d > 0 ? 'pos' : 'neg'}">${fxNum(kr, d)}</b>` : `${nm}の伸び${fxNum(kr, d)}`);
  }
  const f = fxAdd(fxBlank(), Object.assign({}, def, { kx: null, kxA: null }));
  for (const r of FX_ROWS) {
    if (r.t === 'kx') continue; const d = fxDelta(r, f); if (!d) continue;
    out.push(html ? `${r.s || r.l}<b class="${d * r.g > 0 ? 'pos' : 'neg'}">${fxNum(r, d)}</b>` : `${r.s || r.l}${fxNum(r, d)}`);
  }
  return out;
}
/* 既存のチーム施設の効果（表示用。計算式は育成・故障の処理と同じ） */
function facFxAll() {
  const g = k => facMult('team', k);
  const f = fxBlank();
  const ind = 1 + g('indoor') * 0.04, pen = 1 + g('bullpen') * 0.05;
  fxAdd(f, { grow: (1 + g('gym') * 0.04 + g('analytics') * 0.02), inj: 1 - g('medical') * 0.05 - g('gym') * 0.03 - facMult('stad', 'turf') * 0.03, rec: g('medical') * 0.08, tac: G.tfac.analytics.lv * 0.25,
    farm: 1 + g('farm') * 0.05, kx: { con: ind, pow: ind, eye: ind, vel: pen, ctl: pen, brk: pen, sta: pen } });
  f.y23 = 1 + g('dorm') * 0.05;
  fxAdd(f, newFacFx());
  return f;
}
function tripStr(tr) { return tr ? `移動${tr.legs.length}回・計${comma(tr.km)}km${LG.mlb ? `（${comma(tr.km * 0.621)}マイル）` : ''}・最長${comma(tr.max)}km${LG.mlb ? `・時差2時間以上の移動${tr.tz}回` : ''}` : '日程がまだありません'; }
function pctTxt(r, invert) { const d = r - 1; if (Math.abs(d) < 0.005) return '標準と同じ'; return (d > 0 ? '+' : '−') + Math.round(Math.abs(d) * 100) + '%'; }
/* 費用の差（増えるのは赤、減るのは緑） */
function costDiff(d) { return `<span class="num ${d > 0.5 ? 'neg' : d < -0.5 ? 'pos' : ''}">${Math.abs(d) < 0.5 ? '±0' : fmtSigned(d)}</span>`; }
function turnLabel(t) { return `${Math.floor(t / 4) + 1}月`; }
function evWhen(k) {
  const e = TEAM_EVENTS[k]; if (e.asg) return 'オールスター休み';
  const w = e.w; if (w[0] === 0 && w[1] === 47) return '通年';
  const a = Math.floor(w[0] / 4) + 1, b = Math.floor(w[1] / 4) + 1;
  return a === b ? `${a}月` : `${a}〜${b}月`;
}

SCREENS.ops = () => {
  opsEnsure();
  const tab = getTab('ops', 'plan');
  const yc = opsYearCost(), ys = opsYearStd();
  const tot = yc.plan + yc.equip + yc.care + yc.travel, std = ys.plan + ys.travel;
  const rr = seasonRoadRatio();
  const nEq = Object.keys(G.ops.eq).length;
  const head = `<h1 class="h1">チーム運営</h1><p class="lead">選手が力を出せる環境にお金をかけます。遠征の手配、医療・体づくり・食事、暮らしの支え、2軍と分析部門、施設の設備、球団の行事。標準より手厚くすれば成長・調子・故障に効き、削れば費用は浮きますが選手に響きます。</p>
  <div class="panel" style="margin-bottom:16px">${tiles([['運営費（年間の見込み）', fmtOku(tot), '遠征費・設備の保守・個別ケアを含む'], ['標準との差', costDiff(tot - std), `標準なら${fmtOku(std)}`], ['遠征の疲れ', pctTxt(rr), '標準の手配と比べた今季の見込み'], ['設備', nEq + '種類', nEq ? `保守費 年${fmtOku(yc.equip)}` : 'まだありません'], ['個別ケア', G.ops.care.length + '人', `最大${CARE_MAX}人`]])}</div>
  ${tabs('ops', [['plan', '運営プラン'], ['equip', '設備', nEq || null], ['event', '球団行事'], ['care', '個別ケア', G.ops.care.length || null], ['fx', '効果のまとめ']], tab)}`;
  let body;
  if (tab === 'equip') body = opsEquipView();
  else if (tab === 'event') body = opsEventView();
  else if (tab === 'care') body = opsCareView();
  else if (tab === 'fx') body = opsFxView();
  else body = opsPlanView();
  return head + body;
};

/* ---------- 運営プラン ---------- */
function opsOptCard(k, lv) {
  const d = OPS[k]; const t = d.lv[lv]; const P = opsPlan(); const on = P[k] === lv;
  let cost, dc, fx;
  if (d.trip) {
    const c = seasonTravelCost({ [k]: lv }), c1 = seasonTravelCost({ [k]: OPS_STD });
    cost = `今季 ${fmtOku(c)}`; dc = c - c1;
    const r = seasonRoadRatio({ [k]: lv }) / Math.max(0.01, seasonRoadRatio({ [k]: OPS_STD }));
    const fl = [];
    if (Math.abs(r - 1) >= 0.005) fl.push(`遠征の疲れ<b class="${r < 1 ? 'pos' : 'neg'}">${r < 1 ? '−' : '+'}${Math.round(Math.abs(r - 1) * 100)}%</b>`);
    if (k === 'ht' && HT_MOR[lv]) fl.push(`遠征中のやる気<b class="${HT_MOR[lv] > 0 ? 'pos' : 'neg'}">${HT_MOR[lv] > 0 ? '+' : '−'}${Math.abs(HT_MOR[lv])}</b>`);
    fx = fl;
  } else {
    const c = opsTierCost(k, lv); cost = `年 ${fmtOku(c)}`; dc = c - opsTierCost(k, OPS_STD);
    fx = fxShort(t.fx, true);
  }
  const std = lv === OPS_STD;
  return `<button class="opsopt ${on ? 'on' : ''}" data-a="opsSet" data-k="${k}" data-v="${lv}" aria-pressed="${on}">
    <span class="nm">${esc(lgPick(t.n))}${std ? ' <span class="tag">標準</span>' : ''}</span>
    <span class="c">${cost}</span>
    <span class="dc ${std ? 'faint' : dc > 0 ? 'neg' : 'pos'}">${std ? '効果と費用の基準' : '標準より' + fmtSigned(dc)}</span>
    ${fx.length ? `<span class="fx">${fx.join('・')}</span>` : ''}
    <span class="d">${esc(lgPick(t.d))}</span></button>`;
}
function opsRow(k) {
  const d = OPS[k]; const P = opsPlan(); const cur = d.lv[P[k]];
  const c = d.trip ? null : opsTierCost(k, P[k]);
  return `<div class="opsrow"><div class="opsrow-h"><b>${d.n}</b><span class="small muted">いま：${esc(lgPick(cur.n))}${c != null ? `（年${fmtOku(c)}）` : ''}</span></div>
    <div class="opsopts n${d.lv.length}">${d.lv.map((x, i) => opsOptCard(k, i)).join('')}</div></div>`;
}
function travelBox() {
  const tr = seasonTrips(G.user.tid); const R = G.ops.road; const Y = R.y;
  const insea = inSeason();
  const est = seasonTravelCost(), est1 = seasonTravelCost({ tr: 1, ht: 1, sc: 1 });
  const gauge = insea ? `<div class="roadg"><div class="small muted">いまの遠征の疲れ</div><div class="roadbar"><i class="cur" style="width:${clamp(R.cur, 0, 100)}%"></i><b style="left:${clamp(R.std, 0, 100)}%" title="標準の手配なら"></b></div><div class="small"><span class="num">${Math.round(R.cur)}</span> <span class="faint">／ 標準の手配なら ${Math.round(R.std)}</span></div></div>` : '';
  return `<div class="tripbox"><div><div class="small muted">${curTurn() > MAKEUP_TURN ? '今季の遠征（来季もおよそ同じになります）' : '今季の遠征（日程から）'}</div><div>${tripStr(tr)}${tr ? `・遠征${tr.away}試合` : ''}</div>
    <div class="small muted" style="margin-top:4px">遠征費：今季の見込み ${fmtOku(est)}（標準の手配なら ${fmtOku(est1)}）${Y.legs ? `・ここまで ${fmtOku(Y.cost)}（${comma(Y.km)}km・${Y.nights}泊）` : ''}</div></div>${gauge}</div>`;
}
function opsPlanView() {
  return OPS_GROUPS.map(g => {
    const keys = Object.keys(OPS).filter(k => OPS[k].g === g.k);
    return panel(g.n, `<p class="small muted opsgd">${g.d}</p>${g.k === 'travel' ? travelBox() : ''}${keys.map(opsRow).join('')}`, { flush: true, cls: 'opsgrp' });
  }).join('') + '<p class="small muted">運営プランの費用は毎週に分けて支払います（遠征費は移動と宿泊のたび）。設定はいつでも変えられ、すぐに効きます。チーム施設（トレーニング施設やクラブハウスなど）の効果は別に加わります。</p>';
}
ACT.opsSet = el => { const k = el.dataset.k, v = +el.dataset.v; if (G.ops.plan[k] === v) return; opsSet(k, v); toast(`${OPS[k].n}を「${lgPick(OPS[k].lv[v].n)}」にしました`, 'good'); render(); };

/* ---------- 施設の設備（機器） ---------- */
/* 球場・観客への効果の見せ方 */
const SX_ROWS = [
  { k: 'sat', l: '観戦満足度', t: 'add', g: 1 }, { k: 'att', l: '観客の集まり', t: 'pct', g: 1 }, { k: 'food', l: '飲食の客単価', t: 'pct', g: 1 },
  { k: 'goods', l: 'グッズの客単価', t: 'pct', g: 1 }, { k: 'pre', l: 'プレミアム席の単価', t: 'pct', g: 1 }, { k: 'promo', l: '球場イベントの集客', t: 'pct', g: 1 },
  { k: 'rain', l: '雨天中止', t: 'pct', g: -1, neg: true }, { k: 'farmRev', l: '2軍戦の収入', t: 'pct', g: 1 }
];
function sxShort(sx, html) {
  if (!sx) return [];
  return SX_ROWS.filter(r => sx[r.k]).map(r => { const d = r.neg ? -sx[r.k] : sx[r.k]; return html ? `${r.l}<b class="${d * r.g > 0 ? 'pos' : 'neg'}">${fxNum(r, d)}</b>` : `${r.l}${fxNum(r, d)}`; });
}
/* 面数・台数を増やした設備の、いまの合計の効果 */
function scaleDef(def, sc) {
  if (!def || sc === 1) return def; const o = {};
  for (const k in def) {
    const v = def[k];
    if (k === 'kx' || k === 'kxA') { o[k] = {}; for (const a in v) o[k][a] = 1 + (v[a] - 1) * sc; }
    else if (FX_MUL.includes(k)) o[k] = 1 + (v - 1) * sc; else o[k] = v * sc;
  }
  return o;
}
function eqRow(k) {
  const d = EQUIP[k]; const e = G.ops.eq[k]; const n = eqUnits(k);
  const sc = d.max && n > 1 ? UNIT_SCALE[Math.min(n, UNIT_SCALE.length) - 1] : 1;
  const fx = fxShort(scaleDef(d.fx, sc), true).concat(sxShort(scaleDef(d.sx, sc), true)); if (d.road) fx.push(d.road);
  if (sc > 1) fx.unshift(`<span class="faint">${n}${d.unit}の合計</span>`);
  let st;
  if (e) {
    const yrs = Math.floor(eqAgeY(e)) + 1; const ef = eqEff(k);
    st = `<span class="tag b">導入済み${d.max ? `・${n}${d.unit}` : ''}・${yrs}年目</span>${e.farm ? ' <span class="tag">2軍にも設置</span>' : ''}${ef < 1 ? ` <span class="tag o">効き目${Math.round(ef * 100)}%</span>` : ''}`;
  } else st = eqFacOk(k) ? '<span class="tag">未導入</span>' : `<span class="tag s">施設Lv${d.req}から</span>`;
  const btn = (mode, label, cls) => { const c = eqCan(k, mode); return `<button class="btn sm ${cls || ''}" data-a="eqBuy" data-k="${k}" data-m="${mode}" ${c.ok ? '' : `disabled title="${esc(c.why)}"`}>${label} ${fmtOku(c.cost != null ? c.cost : 0)}</button>`; };
  let acts = '';
  if (!e) {
    const lock = !eqFacOk(k);
    acts += btn('new', d.farm ? '1軍に導入' : '導入する', 'pri');
    if (d.farm) acts += btn('newfarm', '1軍と2軍に導入');
    if (lock) acts += `<div class="small warn" style="width:100%;text-align:right">${esc(eqFacName(k))}をLv${d.req}にすると置けます</div>`;
  } else {
    if (d.farm && !e.farm) acts += btn('farm', '2軍にも置く');
    if (d.max && n < d.max) acts += btn('unit', `もう1${d.unit}増やす`);
    if (eqAgeY(e) >= 2) acts += `<button class="btn sm" data-a="eqRenew" data-k="${k}" ${G.fin.cash >= eqRenewCost(k) ? '' : 'disabled'}>新しくする ${fmtOku(eqRenewCost(k))}</button>`;
    acts += `<button class="btn sm danger" data-a="eqSellAsk" data-k="${k}">手放す</button>`;
  }
  const unitNote = d.max ? `・${d.max}${d.unit}まで（増やすたびに値段が25%上がり、効き目は少しずつ小さくなる）` : '';
  return `<div class="eqrow${e ? ' own' : ''}"><div class="eqmain"><div><b>${d.n}</b> ${st}${d.farm && !(e && e.farm) ? ' <span class="tag">2軍にも置ける</span>' : ''}</div><div class="small muted">${esc(d.d)}</div>
    ${fx.length ? `<div class="eqfx small">${fx.join('・')}</div>` : ''}
    <div class="eqmeta"><span>価格 ${fmtOku(eqBase(k))}${d.max ? '（1つめ）' : ''}</span><span>保守 年${fmtOku(eqUpkeep(k, e && e.farm, Math.max(1, n)))}</span><span>耐用 ${d.life}年</span>${unitNote ? `<span class="faint">${unitNote.slice(1)}</span>` : ''}</div></div>
    <div class="eqacts">${acts}</div></div>`;
}
/* ひとつの施設の設備一覧 */
function facEqPanel(kind, key) {
  const ks = facEqKeys(kind, key); if (!ks.length) return '';
  const d = facDef(kind, key); const f = facObj(kind, key);
  const own = ks.filter(k => G.ops.eq[k]).length;
  const nx = ks.filter(k => !G.ops.eq[k] && !eqFacOk(k)).map(k => EQUIP[k].req);
  const hint = nx.length ? `<p class="small muted eqhint">施設をLv${Math.min(...nx)}以上にすると、置ける設備が増えます。</p>` : '';
  return panel(`${esc(d.n)}の設備 <span class="small faint">${own}/${ks.length}</span>`, hint + ks.map(eqRow).join(''), { flush: true, act: `<span class="small muted">施設 Lv${f.lv}${f.lv ? `・状態${Math.round(f.cond)}%` : '（未整備）'}</span>` });
}
/* 施設の一覧から設備を見る施設を選ぶ */
function facSelKey(kind) {
  const list = Object.keys(kind === 'stad' ? STAD_FAC : TEAM_FAC).filter(k => facEqKeys(kind, k).length);
  const cur = (UI.sel.fac || {})[kind];
  return list.includes(cur) ? cur : list[0];
}
function facEqCell(kind, key) {
  const ks = facEqKeys(kind, key); if (!ks.length) return '<td></td>';
  const own = ks.filter(k => G.ops.eq[k]).length; const on = facSelKey(kind) === key;
  return `<td><button class="btn xs ${on ? 'on' : ''}" data-a="facSel" data-k="${kind}" data-key="${key}" aria-pressed="${on}">設備 ${own}/${ks.length}</button></td>`;
}
ACT.facSel = el => { UI.sel.fac = UI.sel.fac || {}; UI.sel.fac[el.dataset.k] = el.dataset.key; render(); const p = document.getElementById('faceq'); if (p && p.scrollIntoView && window.innerWidth < 860) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
/* 球場の設備による効果のまとめ */
function stadFxPanel() {
  const sx = stadFx(); const rows = SX_ROWS.filter(r => sx[r.k]).map(r => { const d = r.neg ? -sx[r.k] : sx[r.k]; return `<tr><td>${r.l}</td><td class="num">${fxCell(r, d)}</td></tr>`; }).join('');
  return panel('設備による球場の効果', rows ? `<table class="t compact"><tbody>${rows}</tbody></table>` : '<div class="empty">まだ設備を置いていません。施設を選んで設備を導入すると、満足度や売上が伸びます。</div>', { flush: !!rows });
}
function opsEquipView() {
  const facs = Object.keys(TEAM_FAC).filter(k => facEqKeys('team', k).length);
  const mv = eqList().filter(k => EQUIP[k].f === 'move');
  let sel = UI.sel.opsFac; if (sel !== 'move' && !facs.includes(sel)) sel = facs[0];
  const cnt = ks => { const o = ks.filter(x => G.ops.eq[x]).length; return o ? ` <span class="cnt">${o}</span>` : ''; };
  const chips = facs.map(k => [k, TEAM_FAC[k].n + cnt(facEqKeys('team', k))]).concat(mv.length ? [['move', '移動' + cnt(mv)]] : []);
  const body = sel === 'move' ? panel('移動の設備', mv.map(eqRow).join(''), { flush: true }) : facEqPanel('team', sel);
  return `<p class="small muted" style="margin:0 0 10px">設備は施設ごとに置きます。施設のレベルが上がるほど置ける設備が増えます。練習の機器は、1軍に置くと1軍の選手が伸び、2軍にも置けば2軍の選手も伸びます。代金は設備投資として払い、保守費は毎週に分けて払います。耐用年数を過ぎると効き目が1年ごとに2割ずつ落ちるので、新しくする（購入時の7割の費用）か手放しましょう。球場の設備（観客向け）は「球場・設備」から置けます。</p>
    <div class="facchips">${seg('opsFac', chips, sel)}</div><div id="faceq">${body}</div>`;
}
ACT.opsFac = el => { UI.sel.opsFac = el.dataset.v; render(); };
ACT.eqBuy = el => { const r = eqBuy(el.dataset.k, el.dataset.m || 'new'); if (r.ok) toast(r.msg, 'good'); else toast(r.why, 'bad'); render(); };
ACT.eqRenew = el => { if (eqRenew(el.dataset.k)) toast(`${EQUIP[el.dataset.k].n}を新しくしました`, 'good'); else toast('資金が足りません', 'bad'); render(); };
ACT.eqSellAsk = el => openModal('eqSell', { k: el.dataset.k });
ACT.eqSell = el => { const k = el.dataset.k; eqSell(k); UI.modal = null; toast(`${EQUIP[k].n}を手放しました`); render(); };
MODALS.eqSell = ({ k }) => ({ title: `${EQUIP[k].n}を手放しますか`, size: 'narrow', body: `<p>保守費（年${fmtOku(eqUpkeep(k, G.ops.eq[k] && G.ops.eq[k].farm, Math.max(1, eqUnits(k))))}）はかからなくなりますが、代金は戻りません。もう一度使うには買い直しが必要です。</p>`,
  foot: `<button class="btn" data-a="closeModal">やめる</button><button class="btn danger" data-a="eqSell" data-k="${k}">手放す</button>` });

/* ---------- 球団行事 ---------- */
function opsEventView() {
  const ks = Object.keys(TEAM_EVENTS).sort((a, b) => teamEvWindow(a)[0] - teamEvWindow(b)[0]);
  const cards = ks.map(k => {
    const e = TEAM_EVENTS[k]; const st = teamEvStatus(k);
    return `<div class="tev${st.ok ? ' now' : st.done ? ' done' : ''}"><div class="tev-h"><b>${esc(lgPick(e.n))}</b>${st.ok ? '<span class="tag b">いま開けます</span>' : st.done ? '<span class="tag">今年は実施済み</span>' : ''}</div>
      <div class="small muted">${esc(lgPick(e.d))}</div>
      <div class="small"><span class="faint">時期</span> ${evWhen(k)}　<span class="faint">費用</span> ${fmtOku(teamEvCost(k))}</div>
      <div class="small pos">${esc(e.fxs)}</div>
      <div class="tev-f">${st.ok ? `<button class="btn sm pri" data-a="teamEv" data-k="${k}">開く</button>` : st.done ? '' : `<span class="small faint">${esc(st.why)}</span>`}</div></div>`;
  }).join('');
  const log = G.ops.ev.log;
  return panel('行事の一覧', `<div class="tevs">${cards}</div>`) + '<div style="height:16px"></div>' +
    panel('これまでの行事', log.length ? `<div class="tw"><table class="t compact"><tbody>${log.slice(0, 16).map(l => `<tr><td class="small">${l.y}年${turnLabel(l.t)}</td><td>${esc(lgPick(TEAM_EVENTS[l.k].n))}</td><td class="small muted">${esc(TEAM_EVENTS[l.k].fxs)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">まだ開いていません</div>', { flush: !!log.length }) +
    '<p class="small muted">やる気は少しずつ元の水準へ戻っていきます。大事な時期の前に開くと効果的です。球場で開くファン向けのイベントは「ファン・広報」の球場イベントから予約できます。</p>';
}
ACT.teamEv = el => { const r = runTeamEvent(el.dataset.k); if (r.ok) toast(`${lgPick(TEAM_EVENTS[el.dataset.k].n)}を開きました`, 'good'); else toast(r.why, 'bad'); render(); };

/* ---------- 個別ケア ---------- */
function opsCareView() {
  const cur = careList();
  const ids = new Set(G.ops.care);
  const cand = roster(G.user.tid).filter(p => !ids.has(p.id)).sort((a, b) => b.sal - a.sal);
  const fx = fxShort(CARE_FX, true);
  const rows = cur.length ? `<div class="tw"><table class="t compact"><thead><tr><th>選手</th><th>守備</th><th class="num">年齢</th><th class="num">総合</th><th class="num">年俸</th><th>状態</th><th></th></tr></thead><tbody>${cur.map(p => `<tr><td>${pLink(p)}</td><td>${POS_JP[p.pos]}</td><td class="num">${p.age}</td><td class="num">${ovr(p)}</td><td class="num">${fmtSal(p.sal)}</td><td>${statusTag(p) || '<span class="faint small">―</span>'}</td><td><button class="btn xs" data-a="careDel" data-id="${p.id}">外す</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">まだ誰にもついていません</div>';
  return `<div class="grid g2">${panel('個別ケアの選手', `<p class="small muted" style="margin-top:0">専属のトレーナーと料理人が、その選手だけの体づくりと食事を受け持ちます。1人あたり年${fmtOku(careCost())}。</p><p class="small">${fx.join('・')}</p>${rows}`)}
    ${panel('担当をつける', cur.length >= CARE_MAX ? `<p class="small muted">${CARE_MAX}人までです。外してから選び直してください。</p>` : `<div class="row"><select class="inp" id="careSel" style="flex:1;min-width:0;width:100%">${cand.map(p => opt(p.id, `${p.name}（${POS_JP[p.pos]}・${p.age}歳・総合${ovr(p)}・${fmtSal(p.sal)}）`, '')).join('')}</select><button class="btn pri" data-a="careAdd">担当をつける</button></div>
      <p class="small muted">故障が多い主力や、衰えが気になるベテランに向いています。チームを離れた選手からは自動で外れます。</p>`)}</div>`;
}
ACT.careAdd = () => { const s = $('#careSel'); if (!s) return; const r = careAdd(+s.value); if (r.ok) toast('個別ケアの担当をつけました', 'good'); else toast(r.why, 'bad'); render(); };
ACT.careDel = el => { careDel(+el.dataset.id); toast('個別ケアの担当を外しました'); render(); };

/* ---------- 効果のまとめ ---------- */
function opsFxView() {
  const cols = [['運営プラン', fxPlan(fxBlank())], ['設備', fxEquip(fxBlank())], ['施設', facFxAll()], ['行事', fxBuff(fxBlank())]];
  const total = fxBlank(); for (const [, f] of cols) { fxAdd(total, f); }
  const rows = FX_ROWS.filter(r => r.k !== 'road').map(r => {
    const ds = cols.map(([, f]) => fxDelta(r, f)); const td = fxDelta(r, total);
    if (!td && !ds.some(x => x)) return '';
    return `<tr><td>${r.l}</td>${ds.map(d => `<td class="num">${fxCell(r, d)}</td>`).join('')}<td class="num"><b>${fxCell(r, td)}</b></td></tr>`;
  }).join('');
  const yc = opsYearCost(), ys = opsYearStd();
  const cr = [['運営プラン（遠征を除く）', yc.plan, ys.plan], ['遠征費（今季の見込み）', yc.travel, ys.travel], ['設備の保守', yc.equip, 0], ['個別ケア', yc.care, 0]];
  const rr = seasonRoadRatio();
  return `<div class="grid g2">${panel('いまの効果', rows ? `<div class="tw"><table class="t compact fxm"><thead><tr><th></th>${cols.map(c => `<th class="num">${c[0]}</th>`).join('')}<th class="num">合計</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty">すべて標準です</div>', { flush: true })}
    <div class="stack">${panel('遠征', `<dl class="kv"><dt>遠征の疲れ（今季の見込み）</dt><dd>${pctTxt(rr)}</dd><dt>今季の遠征</dt><dd class="small">${tripStr(seasonTrips(G.user.tid))}</dd></dl><p class="small muted" style="margin-bottom:0">疲れが標準より少ないと、シーズン中の1軍の故障が減り、調子とやる気が上向きます。多いとその逆です。遠い街への遠征が多い球団ほど、手配の差が大きく出ます。</p>`)}
    ${panel('費用', `<div class="tw"><table class="t compact"><thead><tr><th></th><th class="num">いま</th><th class="num">標準</th><th class="num">差</th></tr></thead><tbody>${cr.map(([l, a, b]) => `<tr><td>${l}</td><td class="num">${fmtOku(a)}</td><td class="num">${fmtOku(b)}</td><td class="num">${costDiff(a - b)}</td></tr>`).join('')}</tbody></table></div>`, { flush: true })}</div></div>
    <p class="small muted">「施設」はチーム施設（トレーニング施設・メディカルセンター・クラブハウスなど）のレベルと状態による効果です。運営プランと行事は標準と比べた差、設備と施設は持っていない場合と比べた差です。個別ケアの効果は担当の選手だけにかかります。</p>`;
}
