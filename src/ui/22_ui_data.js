/* =========================================================
   選手のデータ（トラッキング・セイバー指標）の画面部品
   選手詳細の「データ」タブ、選手一覧のデータ表示、成績のデータランキング、スカウトの計測値
   ========================================================= */
/* リーグ内の位置を示すバー（右ほどよい。傾向の項目は色をつけない） */
function pctBar(pct, good) {
  if (pct == null) return '<span class="pb none"></span>';
  const c = !good ? 'pn' : pct >= 80 ? 'p5' : pct >= 60 ? 'p4' : pct >= 40 ? 'p3' : pct >= 20 ? 'p2' : 'p1';
  return `<span class="pb ${c}" title="リーグの中で上から${100 - pct}%あたり"><i style="width:${pct}%"></i><b style="left:${pct}%">${pct}</b></span>`;
}
/* メジャー版は速さにマイル、走る速さにフィート毎秒、長さにフィートを添える */
function metSubTxt(k, v) {
  if (!LG.mlb || v == null || !isFinite(v)) return '';
  const M = MET[k] || {};
  if (M.sp) return `${(v / 1.609344).toFixed(k === 'mxv' ? 0 : 1)}mph`;
  if (k === 'spr') return `${(v * 3.28084).toFixed(1)}ft/s`;
  if (k === 'ext' || k === 'rh') return `${(v * 3.28084).toFixed(1)}ft`;
  return '';
}
function metSub(k, v) { const s = metSubTxt(k, v); return s ? `<span class="mu">${s}</span>` : ''; }
function metRow(p, k, v, o) {
  o = o || {};
  const M = MET[k]; if (!M) return '';
  const pct = o.noPct ? null : metPct(k, v, p);
  return `<div class="mrow${o.est ? ' est' : ''}" title="${esc(M.h || '')}"><span class="mn">${esc(o.n || M.n)}${o.est ? '<small>見込み</small>' : ''}</span><span class="mv">${metFmt(k, v)}${metSub(k, v)}</span>${pctBar(pct, M.g !== 0)}</div>`;
}
function metSec(title, rows, note) { return `<section class="dsec"><h4>${title}</h4>${rows}${note ? `<p class="small faint" style="margin:6px 0 0">${note}</p>` : ''}</section>`; }
/* 個性の軸（左右に言葉、真ん中が平均） */
function axisRow(lo, hi, v) {
  const x = clamp((v + 2.5) / 5 * 100, 0, 100);
  const w = Math.abs(v) >= 1.6 ? 'とても' : Math.abs(v) >= 0.9 ? 'やや' : '';
  const lbl = Math.abs(v) < 0.35 ? '平均的' : `${w}${v > 0 ? hi : lo}寄り`;
  return `<div class="ax"><span class="axl">${lo}</span><span class="axt"><i style="left:${x}%"></i></span><span class="axr">${hi}</span><span class="axv small muted">${lbl}</span></div>`;
}
function tagChips(p) {
  const tags = styleTags(p);
  if (!tags.length) return '<span class="small faint">目立ったクセのない平均的なタイプ</span>';
  return tags.map(t => `<span class="stag" title="${esc(t.d || '')}">${esc(t.n)}</span>`).join('');
}

/* ---------- 図 ---------- */
/* 変化量チャート：横がグラブ側⇔腕の側、縦が落ちる⇔ホップ。円の大きさは投げる割合 */
function moveChart(rows) {
  const W = 320, H = 280, cx = 160, cy = 140, sc = 2;
  let g = `<line x1="${cx - 135}" y1="${cy}" x2="${cx + 135}" y2="${cy}" class="ax0"/><line x1="${cx}" y1="6" x2="${cx}" y2="${H - 6}" class="ax0"/>`;
  for (const r of [20, 40, 60]) g += `<circle cx="${cx}" cy="${cy}" r="${r * sc}" class="ring"/>`;
  g += `<text x="${W - 2}" y="${cy - 6}" text-anchor="end">腕の側→</text><text x="2" y="${cy - 6}">←グラブ側</text><text x="${cx + 5}" y="14">ホップ</text><text x="${cx + 5}" y="${H - 6}">落ちる</text>`;
  for (const r of rows.slice().sort((a, b) => b.u - a.u)) {
    const x = cx + clamp(r.hb, -64, 64) * sc, y = cy - clamp(r.ivb, -64, 64) * sc, rad = 5 + Math.sqrt(r.u) * 1.3;
    const right = x > cx + 30;
    g += `<g class="pt"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="${r.c}"><title>${esc(r.n)}：縦${r.ivb.toFixed(0)}cm・横${r.hb.toFixed(0)}cm（${r.u}%）</title></circle><text x="${(right ? x - rad - 3 : x + rad + 3).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'end' : 'start'}">${esc(r.n)}</text></g>`;
  }
  return `<svg class="mvchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="球種ごとの変化量">${g}</svg>`;
}
/* 打球方向：引っ張り・センター・逆方向（右打者は左方向が引っ張り） */
function sprayChart(pul, cen, opp, left) {
  const W = 320, H = 176, cx = 160, cy = 170, R = 164;
  const wedge = (a0, a1, share, lbl) => {
    const p = a => [cx + R * Math.cos(a * Math.PI / 180), cy - R * Math.sin(a * Math.PI / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1); const [tx, ty] = [cx + R * 0.68 * Math.cos((a0 + a1) / 2 * Math.PI / 180), cy - R * 0.68 * Math.sin((a0 + a1) / 2 * Math.PI / 180)];
    return `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0,0 ${x1.toFixed(1)},${y1.toFixed(1)} Z" style="fill-opacity:${(0.12 + share / 100 * 1.4).toFixed(2)}" class="wd"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle">${lbl}</text><text x="${tx.toFixed(1)}" y="${(ty + 15).toFixed(1)}" text-anchor="middle" class="pc">${Math.round(share)}%</text>`;
  };
  const L = left ? [opp, '逆方向'] : [pul, '引っ張り'], Rr = left ? [pul, '引っ張り'] : [opp, '逆方向'];
  return `<svg class="spray" viewBox="0 0 ${W} ${H}" role="img" aria-label="打球方向">${wedge(105, 135, L[0], L[1])}${wedge(75, 105, cen, 'センター')}${wedge(45, 75, Rr[0], Rr[1])}</svg>`;
}
/* ゴロ・ライナー・フライ・内野フライの帯 */
function bbBar(gb, ld, fb, pu) {
  const seg = (v, c, n) => v > 0 ? `<i class="${c}" style="width:${v}%" title="${n} ${v.toFixed(1)}%">${v >= 9 ? n + ' ' + Math.round(v) + '%' : ''}</i>` : '';
  return `<div class="bbbar">${seg(gb, 'g', 'ゴロ')}${seg(ld, 'l', 'ライナー')}${seg(fb, 'f', 'フライ')}${seg(pu, 'u', '内野フライ')}</div>`;
}

/* ---------- 球種の表 ---------- */
function pitchTable(rows) {
  if (!rows.length) return '<div class="empty">球種のデータがありません</div>';
  return `<div class="tw"><table class="t compact ptab"><thead><tr><th>球種</th><th class="num">割合</th><th class="num">球速</th><th class="num">回転数</th><th class="num" title="回転のうち変化に使われる割合">回転効率</th><th class="num" title="ホップ成分（重力だけの軌道との差）">縦変化</th><th class="num" title="腕の側が＋">横変化</th><th class="num">空振り率</th><th class="num" title="球速・回転・変化量から見た球の威力。平均100">球質</th></tr></thead><tbody>${rows.map(r => `<tr><td><span class="pdot" style="background:${r.c}"></span>${esc(r.n)}</td><td class="num">${r.u}%</td><td class="num">${r.velo.toFixed(1)}${LG.mlb ? `<span class="mu">${(r.velo / 1.609344).toFixed(1)}</span>` : ''}</td><td class="num">${Math.round(r.spin / 10) * 10}</td><td class="num">${Math.round(r.eff)}%</td><td class="num">${r.ivb >= 0 ? '+' : ''}${r.ivb.toFixed(0)}</td><td class="num">${r.hb >= 0 ? '+' : ''}${r.hb.toFixed(0)}</td><td class="num">${r.wh.toFixed(1)}%</td><td class="num"><span class="${r.stuff >= 110 ? 'pos' : r.stuff <= 90 ? 'neg' : ''}">${Math.round(r.stuff)}</span></td></tr>`).join('')}</tbody></table></div>
  <p class="small faint" style="margin:4px 0 0">${LG.mlb ? '球速はkm/h（右に小さくmph）。' : '球速はkm/h。'}変化量はcm（縦は＋が浮き上がる方向、横は＋が腕の側）。</p>`;
}

/* ---------- 選手詳細の「データ」タブ ---------- */
function playerDataHtml(p) {
  const v = playerData(p); const T = p.tr || {};
  const note = `<p class="small faint" style="margin:12px 0 0">バーはリーグの${LG.mlb ? 'メジャー登録' : '1軍'}選手の中での位置（右ほどよい・数字は100人中の順位の目安）。黄色の印の項目はよし悪しではなくタイプを表します。「見込み」は能力から計算した値、「今季」は実際の試合の記録です。</p>`;
  if (!isP(p)) {
    const left = p.bats === 'L';
    const style = metSec('打撃のスタイル', axisRow('ゴロ', 'フライ', T.la || 0) + axisRow('広角', '引っ張り', T.pl || 0) + axisRow('じっくり', '積極的', T.ag || 0) + axisRow('変化球', '速球', T.fb || 0) + axisRow('コンパクト', 'フルスイング', T.sw || 0));
    const swing = metSec('スイング', ['bs', 'sl', 'aa', 'rt'].map(k => metRow(p, k, v[k])).join(''));
    const disc = metSec('選球・ミート', ['swg', 'zsw', 'ch', 'ct', 'zct', 'wh', 'rvf', 'rvb'].map(k => metRow(p, k, v[k])).join(''));
    const fld = metSec('走塁・守備', ['spr', 'h1', 'arm', 'jp', 'oaa'].map(k => metRow(p, k, v[k])).join('') + (p.pos === 'C' ? metRow(p, 'pop', v.pop) + metRow(p, 'frm', v.frm) : ''),
      p.pos === 'C' ? '' : '送球の速さは同じ守備位置（捕手・内野・外野）の中で比べます。');
    const has = v.btn >= BT_MIN;
    const bt = has
      ? ['ev', 'mx', 'la', 'hh', 'br', 'ss'].map(k => metRow(p, k, v[k])).join('') + bbBar(v.gb, v.ld, v.fb, v.pu) + sprayChart(v.pul, v.cen, v.opp, left)
      : metRow(p, 'ev', v.evx, { est: true, n: '平均打球速度' }) + metRow(p, 'la', v.lax, { est: true, noPct: true }) + bbBar(v.gbx, v.ldx, v.fbx, v.pux) + sprayChart(v.pulx, v.cenx, v.oppx, left);
    const btSec = metSec(has ? `今季の打球 <span class="small muted">${v.btn}球</span>` : '打球の傾向 <span class="small muted">見込み</span>', bt, has ? '' : `今季の打球が${BT_MIN}球を超えると、実際の記録で表示します。`);
    const sab = p.st && p.st.pa >= SAB_MIN;
    const s = p.st || {};
    const exp = `<div class="xcmp"><div><span class="small muted">打率</span><b>${fmtAvg(bAvg(s))}</b><span class="small faint">期待 ${fmtAvg(v.xba)}</span></div><div><span class="small muted">長打率</span><b>${fmtAvg(bSlg(s))}</b><span class="small faint">期待 ${fmtAvg(v.xslg)}</span></div><div><span class="small muted">wOBA</span><b>${sab ? fmtAvg(v.woba) : '―'}</b><span class="small faint">期待 ${fmtAvg(v.xwoba)}</span></div></div>`;
    const luck = sab ? (v.woba - v.xwoba >= 0.025 ? '<p class="small pos" style="margin:6px 0 0">期待値を大きく上回っています（打球が安打になる運にも恵まれています）。</p>' : v.woba - v.xwoba <= -0.025 ? '<p class="small neg" style="margin:6px 0 0">期待値を下回っています。いい当たりが正面を突くなど、運に恵まれていない面もあります。</p>' : '') : '';
    const sabSec = metSec('打撃指標 <span class="small muted">今季</span>', (sab ? MET_BAT_SAB.map(k => metRow(p, k, v[k])).join('') : `<p class="small faint" style="margin:0">${SAB_MIN}打席を超えると表示します。</p>`) + exp + luck + ['xba', 'xslg', 'xwoba'].map(k => metRow(p, k, v[k])).join(''));
    return `<div class="dtags">${tagChips(p)}</div><div class="grid g2 dgrid"><div class="stack">${style}${swing}${disc}${fld}</div><div class="stack">${btSec}${sabSec}</div></div>${note}`;
  }
  const rows = v.rows || [];
  const style = metSec('投球のスタイル', axisRow('フライ', 'ゴロ', T.gb || 0) + axisRow('沈む直球', 'ホップする直球', T.ri || 0) + axisRow('コーナー', 'ゾーン', T.zn || 0)
    + `<div class="ax"><span class="axl">フォーム</span><span class="small">${formOf(T.aa != null ? T.aa : 40)}（腕の角度 ${T.aa != null ? T.aa : 40}°）</span></div>`);
  const ars = metSec(`球種 <span class="small muted">${rows.length}球種</span>`, `<div class="arsgrid"><div>${pitchTable(rows)}</div><div class="mvwrap">${moveChart(rows)}</div></div>`);
  const form = metSec('球威・フォーム', ['mxv', 'ffv', 'ffs', 'ffi', 'ext', 'paa', 'rh', 'vaa'].map(k => metRow(p, k, v[k])).join(''));
  const ev = metSec('評価', ['stf', 'loc', 'ptg', 'xera'].map(k => metRow(p, k, v[k])).join(''));
  const ctl = metSec('制球・空振り', ['zone', 'fst', 'chs', 'pwh', 'csw'].map(k => metRow(p, k, v[k])).join(''));
  const has = v.btn >= BT_MIN;
  const bt = metSec(`今季の被打球 ${has ? `<span class="small muted">${v.btn}球</span>` : ''}`, has ? ['pev', 'phh', 'pbr', 'pgb'].map(k => metRow(p, k, v[k])).join('') : `<p class="small faint" style="margin:0">打たれた打球が${BT_MIN}球を超えると表示します。</p>`);
  const sab = p.st && p.st.bf >= SAB_MIN;
  const sb = metSec('投球指標 <span class="small muted">今季</span>', sab ? MET_PIT_SAB.map(k => metRow(p, k, v[k])).join('') + `<div class="xcmp"><div><span class="small muted">防御率</span><b>${fmtEra(pEra(p.st))}</b><span class="small faint">FIP ${metFmt('fip', v.fip)}</span></div><div><span class="small muted">期待防御率</span><b>${metFmt('xera', v.xera)}</b><span class="small faint">能力から</span></div></div>` : `<p class="small faint" style="margin:0">対戦打者が${SAB_MIN}人を超えると表示します。</p>`);
  return `<div class="dtags">${tagChips(p)}</div><div class="dgrid">${ars}</div><div class="grid g2 dgrid"><div class="stack">${style}${form}${ev}</div><div class="stack">${ctl}${bt}${sb}</div></div>${note}`;
}

/* ---------- スカウトの計測値（調査が進むほど正確） ---------- */
function scoutMeasure(p, sc, noise) {
  if (sc < 30) return `<div class="small faint">計測データは調査30%以上で判明</div>`;
  ensureTraits(p);
  const err = (1 - sc / 100);
  const nz = (k, s) => (hash2(p.id, k) - 0.5) * 2 * s * err + (noise || 0) * s * err * 0.5;
  const sp = v => LG.mlb ? ` <span class="mu">${(v / 1.609344).toFixed(0)}mph</span>` : '';
  const rows = [];
  if (!isP(p)) {
    const m = batTrack(p);
    const mx = evMu(p) + 35 + nz(11, 6), bs = m.bs + nz(12, 5), spr = m.spr + nz(13, 0.3), arm = m.arm + nz(14, 6);
    rows.push(['最高打球速度', `${Math.round(mx)} km/h${sp(mx)}`], ['スイングスピード', `${Math.round(bs)} km/h${sp(bs)}`], ['スプリントスピード', `${spr.toFixed(1)} m/秒`], ['送球の速さ', `${Math.round(arm)} km/h${sp(arm)}`]);
    if (sc >= 60) { const t = styleTags(p).slice(0, 2).map(x => x.n).join('・'); if (t) rows.push(['タイプ', t]); }
  } else {
    const m = pitTrack(p);
    const mx = m.mxv + nz(21, 3), ffs = (m.ffs || 0) + nz(22, 140);
    rows.push(['最速', `${Math.round(mx)} km/h${sp(mx)}`]);
    if (m.ffs) rows.push(['直球の回転数', `${Math.round(ffs / 10) * 10} rpm`]);
    rows.push(['球種', (p.tr.ar || []).map(x => pitchName(x.t)).join('・')]);
    if (sc >= 60 && m.out) rows.push(['決め球', pitchName(m.out)]);
    if (sc >= 60) rows.push(['フォーム', formOf(p.tr.aa)]);
  }
  return `<dl class="kv">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="small faint" style="margin:4px 0 0">${sc >= 80 ? '数値はほぼ正確です。' : 'スカウトの計測による推定値です（調査が進むほど正確になります）。'}</p>`;
}

/* ---------- 選手一覧のデータ表示 ---------- */
function dataCols(pre) {
  const d = p => playerData(p);
  const num = (k, f) => ({ k, l: MET[k].n.replace('（Stuff+）', ''), v: p => { const x = f ? f(p) : d(p)[k]; return x == null ? -1e9 : x; }, num: true, h: p => { const x = f ? f(p) : d(p)[k]; const pc = metPct(k, x, p); return x == null ? '<span class="faint">―</span>' : `<span class="${pc != null && MET[k].g ? (pc >= 80 ? 'pos' : pc <= 20 ? 'neg' : '') : ''}">${metFmt(k, x, true)}</span>`; }, title: MET[k].h });
  const tags = { k: 'tag', l: 'タイプ', h: p => `<span class="small">${styleTags(p).slice(0, 2).map(t => esc(t.n)).join('・') || '<span class="faint">平均的</span>'}</span>` };
  if (pre === 'p') return [
    num('mxv'), num('ffv'), num('ffs'), num('ffi'),
    { k: 'ars', l: '球種', h: p => `<span class="small">${(p.tr && p.tr.ar || []).map(x => `<span class="pdot" style="background:${PITCH[x.t].c}" title="${esc(pitchName(x.t))} ${x.u}%"></span>`).join('')} ${(p.tr && p.tr.ar || []).length}</span>`, v: p => (p.tr && p.tr.ar || []).length },
    num('pwh'), num('stf'), num('pgb'), tags
  ];
  return [
    num('ev', p => { const v = d(p); return v.ev != null ? v.ev : v.evx; }), num('br'), num('hh'), num('bs'), num('ch'), num('ct'), num('spr'), num('arm'), tags
  ];
}

/* ---------- 成績画面：データのランキング ---------- */
const RANK_B = ['ev', 'mx', 'br', 'hh', 'ss', 'bs', 'ct', 'ch', 'spr', 'h1', 'arm', 'oaa', 'xwoba', 'woba', 'wrc', 'iso', 'babip'];
const RANK_P = ['mxv', 'ffv', 'ffs', 'ffi', 'ext', 'vaa', 'stf', 'loc', 'pwh', 'chs', 'csw', 'xera', 'pev', 'pbr', 'pgb', 'fip', 'kbb', 'pkp'];
function dataRanking() {
  const kind = getTab('drK', 'b'); const keys = kind === 'p' ? RANK_P : RANK_B;
  let key = getTab('drM' + kind, keys[0]); if (!keys.includes(key)) key = keys[0];
  const lg = getTab('drLg', 'all');
  const M = MET[key];
  const rows = [];
  for (const T of G.teams) {
    if (lg !== 'all' && T.league !== +lg) continue;
    for (const p of rosterLv(T.id, 1)) {
      if (isP(p) !== (kind === 'p')) continue;
      const v = playerData(p)[key]; if (v == null || !isFinite(v)) continue;
      rows.push({ p, v });
    }
  }
  rows.sort((a, b) => M.g === -1 ? a.v - b.v : b.v - a.v);
  const top = rows.slice(0, 20);
  const mine = rows.findIndex(x => x.p.team === G.user.tid);
  const req = M.s === 'bt' ? `今季の打球${BT_MIN}球以上` : M.s === 'sab' ? (kind === 'p' ? `対戦打者${SAB_MIN}人以上` : `${SAB_MIN}打席以上`) : '能力からの計測値';
  const sel = `<select class="inp" data-c="drMsel" data-k="${kind}" aria-label="項目">${keys.map(k => opt(k, MET[k].n, key)).join('')}</select>`;
  return `<div class="row" style="margin-bottom:12px">${seg('drK', [['b', '打者'], ['p', '投手']], kind)}${sel}${LG.mlb ? '' : seg('drLg', [['all', '両リーグ'], ['0', LEAGUES[0]], ['1', LEAGUES[1]]], lg)}</div>
  ${panel(`${esc(M.n)}の上位 <span class="small muted">${req}・${rows.length}人</span>`, top.length ? `<table class="t compact"><tbody>${top.map((x, i) => `<tr class="${x.p.team === G.user.tid ? 'me' : ''}"><td class="num">${i + 1}</td><td>${pLink(x.p)}</td><td class="small">${tMark(x.p.team)}</td><td class="small muted">${isP(x.p) ? roleOf(x.p) : POS_S[x.p.pos]}</td><td class="num">${metFmt(key, x.v)}${metSub(key, x.v)}</td><td style="width:38%">${pctBar(metPct(key, x.v, x.p), M.g !== 0)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">まだ対象の選手がいません</div>', { flush: true })}
  ${M.h ? `<p class="small muted" style="margin:10px 0 0">${esc(M.n)}：${esc(M.h)}</p>` : ''}${mine >= 20 ? `<p class="small muted">自球団の最上位：${pLink(rows[mine].p)}（${mine + 1}位・${metFmt(key, rows[mine].v)}）</p>` : ''}`;
}
ACT.drK = el => { UI.tab.drK = el.dataset.v; render(); };
ACT.drLg = el => { UI.tab.drLg = el.dataset.v; render(); };
ACT.drMsel = el => { UI.tab['drM' + el.dataset.k] = el.value; render(); };
