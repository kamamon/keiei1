/* =========================================================
   選手の編集（エディット）：一覧・編集画面・新しい選手の作成
   ========================================================= */
function editPool(who) {
  const ut = G.user.tid;
  if (who === 'mine') return roster(ut);
  if (who && who.startsWith('t:')) return roster(+who.slice(2));
  if (who === 'free') return G.fapool.map(P_).filter(Boolean);
  if (who === 'pros') return G.prospects.slice();
  if (who === 'frn') return G.foreign.slice();
  const out = []; for (const T of G.teams) out.push(...roster(T.id)); return out;
}
function whereLabel(p) {
  if (p.team >= 0) return `${tMark(p.team)} <span class="small muted">${p.lv === 3 ? lv3Name() : p.lv === 1 ? '1軍' : '2軍'}</span>`;
  return p.team === -2 ? '<span class="small">ドラフト候補</span>' : p.team === -3 ? '<span class="small">外国人候補</span>' : '<span class="small">自由契約</span>';
}
SCREENS.edit = () => {
  const f = UI.f.ed || (UI.f.ed = { who: 'mine', kind: 'all', q: '' });
  const nw = UI.f.nw || (UI.f.nw = { dest: 'u2', pos: 'OF', age: 22, cur: 55, pot: 68, name: '' });
  const list = editPool(f.who).filter(p => f.kind === 'all' || (f.kind === 'p' ? isP(p) : !isP(p)));
  const q = (f.q || '').trim();
  const cols = [
    { k: 'num', l: '背番', v: p => p.num, num: true, h: p => p.num >= 0 ? `<span class="num">${numStr(p)}</span>` : '' },
    { k: 'n', l: '名前', v: p => p.name, h: p => `${pLink(p)}${genTag(p, true)}${p.frn ? ' <span class="tag">外</span>' : ''}` },
    { k: 't', l: '所属', v: p => p.team * 10 + (p.lv || 0), h: whereLabel },
    { k: 'pos', l: '位置', v: p => p.pos, h: p => isP(p) ? ptMark(p) : POS_S[p.pos] + subTags(p) },
    { k: 'age', l: '年齢', v: p => p.age, num: true, h: p => p.age },
    { k: 'o', l: '総合', v: ovr, h: p => av(ovr(p)) },
    { k: 'pt', l: '伸びしろ', v: potv, h: p => gr(potv(p)) },
    { k: 'sk', l: '特殊能力', v: skScore, h: skMini },
    { k: 'a', l: '', h: p => `<button class="btn xs pri" data-a="peOpen" data-id="${p.id}">編集</button>` }
  ];
  const posOpts = [['P:SP', '投手（先発）'], ['P:RP', '投手（救援）'], ['C', '捕手'], ['1B', '一塁手'], ['2B', '二塁手'], ['3B', '三塁手'], ['SS', '遊撃手'], ['OF', '外野手']];
  const dests = [['u2', '自球団（支配下）'], ['u3', '自球団（育成）']].concat(G.teams.filter(t => !isUser(t.id)).map(t => ['t:' + t.id, tName(t.id)]), [['free', '自由契約（どこにも所属しない）']]);
  return `<h1 class="h1">選手の編集</h1><p class="lead">名前・背番号・年齢・投打・守備位置・サブポジション・能力と上限・特殊能力・成長タイプ・性格などを自由に変えられます。新しい選手を作ることもできます。</p>
  <div class="row" style="margin-bottom:12px">
    <select class="inp" data-c="edWho" aria-label="所属">${opt('mine', '自球団', f.who)}${G.teams.filter(t => !isUser(t.id)).map(t => opt('t:' + t.id, tName(t.id), f.who)).join('')}${opt('all', '12球団すべて', f.who)}${opt('free', '自由契約', f.who)}${opt('pros', 'ドラフト候補', f.who)}${opt('frn', '外国人候補', f.who)}</select>
    ${seg('edKind', [['all', 'すべて'], ['p', '投手'], ['b', '野手']], f.kind)}
    <input class="inp" type="search" placeholder="名前で探す" value="${esc(q)}" data-i="edQ" aria-label="名前で探す" style="width:180px">
    <span class="small muted" id="edCount">${list.length}人</span>
  </div>
  <div class="grid g-edit">
    ${panel('', table('ed-' + f.who, cols, list, { sort: { k: 'o', d: true }, compact: true, rowAttr: p => `data-q="${esc(p.name)}"${q && !p.name.includes(q) ? ' hidden' : ''}`, empty: 'この条件の選手はいません' }), { flush: true })}
    ${panel('新しい選手を作る', `<div class="stack">
      <label class="field"><span>入るところ</span><select class="inp" data-c="nwSel" data-k="dest">${dests.map(([v, l]) => opt(v, l, nw.dest)).join('')}</select></label>
      <label class="field"><span>守備位置</span><select class="inp" data-c="nwSel" data-k="pos">${posOpts.map(([v, l]) => opt(v, l, nw.pos)).join('')}</select></label>
      <div class="ed-grid">
        <label class="field"><span>年齢</span><input class="inp num" type="number" min="15" max="50" value="${nw.age}" data-i="nwNum" data-k="age"></label>
        <label class="field"><span>総合の目安</span><input class="inp num" type="number" min="15" max="95" value="${nw.cur}" data-i="nwNum" data-k="cur"></label>
        <label class="field"><span>伸びしろの目安</span><input class="inp num" type="number" min="15" max="99" value="${nw.pot}" data-i="nwNum" data-k="pot"></label>
      </div>
      <label class="field"><span>名前（空欄なら自動で決めます）</span><input class="inp" maxlength="16" value="${esc(nw.name)}" data-i="nwTxt" data-k="name"></label>
      <button class="btn pri" data-a="nwGo">作って編集する</button>
      <p class="small muted" style="margin:0">能力は目安から自動で作り、すぐに細かく編集できます。支配下は${LIM.shihai}人、育成は${LIM.ikusei}人までです。</p></div>`)}
  </div>`;
};
ACT.edWho = el => { UI.f.ed.who = el.value; render(); };
ACT.edKind = el => { UI.f.ed.kind = el.dataset.v; render(); };
ACT.edQ = el => {
  const q = el.value.trim(); UI.f.ed.q = q; let n = 0;
  document.querySelectorAll('tr[data-q]').forEach(tr => { const hit = !q || tr.dataset.q.includes(q); tr.hidden = !hit; if (hit) n++; });
  const c = $('#edCount'); if (c) c.textContent = n + '人';
};
ACT.nwSel = el => { UI.f.nw[el.dataset.k] = el.value; };
ACT.nwNum = el => { UI.f.nw[el.dataset.k] = +el.value; };
ACT.nwTxt = el => { UI.f.nw[el.dataset.k] = el.value; };
ACT.nwGo = () => {
  const o = UI.f.nw; const [pos, pt] = o.pos.split(':');
  const r = createPlayer({ dest: o.dest, pos, pt, age: o.age, cur: o.cur, pot: o.pot, name: o.name });
  if (!r.ok) { toast(r.why, 'bad'); return; }
  UI.f.nw.name = '';
  toast(`${r.p.name}を作りました`, 'good');
  UI.f.pe = editDraft(r.p); openModal('pedit', { id: r.p.id }); render();
};

/* ---------- 編集画面（モーダル） ---------- */
ACT.peOpen = el => {
  const p = findPlayer(+el.dataset.id); if (!p) return;
  UI.f.pe = editDraft(p);
  if (UI.modal) replaceModal('pedit', { id: p.id }); else openModal('pedit', { id: p.id });
  render();
};
function edFld(label, html, cls) { return `<label class="field ${cls || ''}"><span>${label}</span>${html}</label>`; }
function edNum(k, v, lo, hi, step) { return `<input class="inp num" type="number" min="${lo}" max="${hi}" step="${step || 1}" value="${Math.round(v)}" data-i="peNum" data-k="${k}">`; }
function edSel(k, opts, cur) { return `<select class="inp" data-c="peSel" data-k="${k}">${opts.map(([v, l]) => opt(v, l, cur)).join('')}</select>`; }
function injLabel(v) { const g = duraGrade({ inj: v }); return `ケガしにくさ ${gradeL(g)}（${v >= 65 ? '故障が多い' : v >= 40 ? 'ふつう' : '故障が少ない'}）`; }
MODALS.pedit = ({ id }) => {
  const p = findPlayer(id); const d = UI.f.pe; if (!p || !d || d.id !== id) return null;
  const P = d.pos === 'P'; const keys = editKeys(d); const onTeam = p.team >= 0;
  const posOpts = [['P', '投手'], ['C', '捕手'], ['1B', '一塁手'], ['2B', '二塁手'], ['3B', '三塁手'], ['SS', '遊撃手'], ['OF', '外野手']];
  const basic = `<div class="ed-grid">
      ${edFld('名前', `<input class="inp" maxlength="16" value="${esc(d.name)}" data-i="peTxt" data-k="name">`, 'w2')}
      ${onTeam ? edFld('背番号', edNum('num', d.num, p.lv === 3 ? 100 : 0, p.lv === 3 ? 199 : 99)) : ''}
      ${edFld('年齢', edNum('age', d.age, 15, 50))}
      ${edFld('投げる', edSel('thr', [['R', '右'], ['L', '左']], d.thr))}
      ${edFld('打つ', edSel('bats', [['R', '右'], ['L', '左'], ['S', '両']], d.bats))}
      ${edFld('守備位置', `<select class="inp" data-c="pePos">${posOpts.map(([v, l]) => opt(v, l, d.pos)).join('')}</select>`)}
      ${P ? edFld('投手の型', edSel('pt', [['SP', '先発'], ['RP', '救援']], d.pt)) : ''}
      ${p.pr ? edFld(p.team === -3 ? '前所属' : '学校・チーム', `<input class="inp" maxlength="20" value="${esc(d.school)}" data-i="peTxt" data-k="school">`, 'w2') : ''}
    </div>
    <div class="row" style="margin-top:10px"><label class="chk"><input type="checkbox" data-c="peChk" data-k="frn" ${d.frn ? 'checked' : ''}>外国人選手</label><label class="chk"><input type="checkbox" data-c="peChk" data-k="gen" ${d.gen ? 'checked' : ''}>10年に一度の逸材（成長が早く、覚醒しやすい）</label></div>
    ${d.wasP !== P && d.hasStats ? '<p class="small warn" style="margin:8px 0 0">投手と野手を入れ替えると、これまでの成績の記録は消えます。</p>' : ''}`;
  const attrs = `<table class="t compact ed-attr"><thead><tr><th>能力</th><th class="num">いま</th><th></th><th class="num">上限</th></tr></thead><tbody>${keys.map(k => {
    const [lo, hi] = attrRange(k);
    return `<tr><td>${ATTR_JP[k]}</td><td class="num"><input class="inp num" type="number" min="${lo}" max="${hi}" value="${Math.round(d.a[k])}" data-i="peAttr" data-w="a" data-k="${k}" aria-label="${ATTR_JP[k]}（いま）"></td><td>${k === 'vel' ? '<span class="small muted">km/h</span>' : `<span data-gr="${k}">${gr(d.a[k])}</span>`}</td><td class="num"><input class="inp num" type="number" min="${lo}" max="${k === 'vel' ? velCapMax() : 99}" value="${Math.round(Math.max(d.cap[k], d.a[k]))}" data-i="peAttr" data-w="cap" data-k="${k}" aria-label="${ATTR_JP[k]}（上限）"></td></tr>`;
  }).join('')}</tbody></table>
    <div class="row" style="margin-top:8px"><button class="btn xs" data-a="peAll" data-v="-5">全体 −5</button><button class="btn xs" data-a="peAll" data-v="5">全体 +5</button><button class="btn xs" data-a="peCap" data-v="0">上限をいまに合わせる</button><button class="btn xs" data-a="peCap" data-v="10">上限を+10</button></div>`;
  const subs = P ? '<p class="small muted" style="margin:0">投手にはサブポジションはありません。</p>' : `<div class="ed-grid">${SUB_KEYS.filter(k => k !== d.pos).map(k => edFld(POS_JP[k], `<select class="inp" data-c="peSub" data-k="${k}">${[0, 1, 2, 3].map(v => opt(v, v ? SUB_MARK[v] + ' ' + SUB_LVN[v] : '守れない', d.sub[k] || 0)).join('')}</select>`)).join('')}</div>`;
  const ref = { pos: d.pos, pt: d.pt };
  const ks = Object.keys(SKILLS).filter(k => skOk(ref, k));
  const grp = c => ks.filter(k => SKILLS[k].c === c);
  const lvSel = `<div class="ed-grid">${grp('lv').map(k => edFld(SKILLS[k].n, `<select class="inp" data-c="peSkL" data-k="${k}" title="${esc(SKILLS[k].d)}">${[3, 2, 1, 0, -1, -2, -3].map(v => opt(v, gradeL(v) + (v === 0 ? '（ふつう）' : ''), d.sk[k] || 0)).join('')}</select>`)).join('')}</div>`;
  const chk = (c, label) => `<div class="sk-pick"><span class="small muted">${label}</span>${grp(c).map(k => `<label class="chk sk-c ${c}" title="${esc(SKILLS[k].d)}"><input type="checkbox" data-c="peSk" data-k="${k}" ${d.sk[k] ? 'checked' : ''}>${esc(SKILLS[k].n)}</label>`).join('')}</div>`;
  const grow = `<div class="ed-grid">
      ${edFld('成長タイプ', edSel('gt', GT.map((g, i) => [i, `${g.n}（〜${g.g}歳まで伸びる）`]), d.gt), 'w2')}
      ${edFld('性格', edSel('per', Object.entries(PERS).map(([k, v]) => [k, v.n]), d.per))}
      ${edFld('人気', edNum('pop', d.pop, 0, 100))}${edFld('やる気', edNum('mor', d.mor, 0, 100))}
      ${edFld('故障のしやすさ', `<input type="range" min="5" max="95" value="${d.inj}" data-i="peRange" data-k="inj" aria-label="故障のしやすさ"><span class="small" id="peInj">${injLabel(d.inj)}</span>`, 'w2')}
    </div>`;
  const con = onTeam ? `<div class="ed-grid">${edFld(`年俸（${moneyUnit()}）`, edNum('sal', moneyShow(d.sal), 0, LG.mlb ? 99999 : 999999, LG.mlb ? 1 : 10))}${edFld('契約の残り年数', edNum('yrs', d.yrs, 1, 10))}${edFld('1軍在籍年数（FA権の計算）', edNum('svc', d.svc, 0, 30), 'w2')}</div>` : '';
  return { title: `選手を編集：${esc(p.name)}`, size: 'wide edit',
    body: `<div class="ed"><div class="ed-col">
      <section class="ed-sec"><h4>基本</h4>${basic}</section>
      <section class="ed-sec"><h4>能力 <span class="small muted">総合 <b id="peOvr">${draftOvr(d)}</b>　伸びしろ <b id="pePot">${draftPot(d)}</b></span></h4>${attrs}</section>
      <section class="ed-sec"><h4>データ <span class="small muted">計測値</span></h4>${edDataSec(d)}</section>
      <section class="ed-sec"><h4>サブポジション</h4>${subs}</section>
    </div><div class="ed-col">
      <section class="ed-sec"><h4>特殊能力</h4><div class="small muted" style="margin-bottom:6px">段階つき（A〜G。Dがふつう）</div>${lvSel}${chk('b', 'プラス')}${chk('r', 'マイナス')}${chk('au', '金（特別）')}</section>
      <section class="ed-sec"><h4>個性（打撃・投球のスタイル）</h4>${traitEditor(d)}</section>
      <section class="ed-sec"><h4>育成・性格</h4>${grow}</section>
      ${con ? `<section class="ed-sec"><h4>契約</h4>${con}</section>` : ''}
    </div></div>`,
    foot: `<button class="btn" data-a="peCancel" data-id="${id}">やめる</button><button class="btn pri" data-a="peSave" data-id="${id}">保存する</button>` };
};
function peLive() {
  const d = UI.f.pe; if (!d) return;
  const o = $('#peOvr'), t = $('#pePot'); if (o) o.textContent = draftOvr(d); if (t) t.textContent = draftPot(d);
  for (const k of editKeys(d)) { const el = document.querySelector(`[data-gr="${k}"]`); if (el) el.innerHTML = gr(d.a[k]); }
  peDataRefresh();
}
/* データを変えたあと：動いた能力・上限・個性のつまみを画面に写す */
function peSync() {
  const d = UI.f.pe; if (!d) return;
  for (const k of editKeys(d)) {
    const a = document.querySelector(`[data-i="peAttr"][data-w="a"][data-k="${k}"]`); if (a) a.value = Math.round(d.a[k]);
    const c = document.querySelector(`[data-i="peAttr"][data-w="cap"][data-k="${k}"]`); if (c) c.value = Math.round(Math.max(d.cap[k], d.a[k]));
  }
  document.querySelectorAll('[data-i="peTr"]').forEach(el => { const v = +d.tr[el.dataset.k] || 0; el.value = v.toFixed(1); const s = $('#peTrV_' + el.dataset.k); if (s) s.textContent = trAxisVal(v); });
  peLive();
}

/* ---------- データ（計測値）の編集 ----------
   数値を変えると、つながっている能力（緑）・個性（黄）が動く。届かない分と、連動を外したときは個人差（点線）で合わせる */
const ED_STY_N = { sw: ['コンパクト', 'フルスイング'], la: ['ゴロ', 'フライ'], ag: ['じっくり', '積極的'], fr: ['フレーミング下手', 'フレーミング上手'], zn: ['コーナー', 'ゾーン'] };
function edLinked() { return UI.f.peLink !== false; }
function edFmtV(k, v) { return v == null || !isFinite(v) ? '' : (+v).toFixed(edDec(k)); }
function edChip(s, linked) {
  const ln = () => { const [t, k] = s.link.split(':'); return t === 'a' ? [ATTR_JP[k], `能力「${ATTR_JP[k]}」と連動`, 'ab'] : [ED_STY_N[k][1], `個性「${ED_STY_N[k][0]}⇔${ED_STY_N[k][1]}」と連動`, 'st']; };
  if (linked && s.link) { const [n, t, c] = ln(); return `<span class="lk ${c}" title="${esc(t)}">${esc(n)}</span>`; }
  if (s.ind) return '<span class="lk ind" title="計測の個人差（試合の結果には影響しません）">個人差</span>';
  const [n] = ln(); return `<span class="lk off" title="連動させると変えられます">${esc(n)}</span>`;
}
function edRow(s, v, linked) {
  const mk = edMk(s.k), M = MET[mk]; const can = edCanEdit(s, linked); const f = edDec(s.k);
  return `<div class="edm-r${can ? '' : ' dis'}" title="${esc(M.h || '')}"><span class="edm-n">${esc(M.n)}${s.est ? '<small>見込み</small>' : ''}</span>`
    + `<input class="inp num" type="number" step="${Math.pow(10, -f)}" value="${edFmtV(s.k, v)}" data-c="peMet" data-k="${s.k}" aria-label="${esc(M.n)}"${can ? '' : ' disabled'}>`
    + `<span class="edm-m"><span class="edm-u">${esc(M.u)}<span class="mu" data-mph="${s.k}">${metSubTxt(mk, v)}</span></span>${edChip(s, linked)}</span></div>`;
}
function edSgn(v) { return (v >= 0 ? '+' : '') + v.toFixed(0); }
function edPitchTable(d, pr, linked) {
  const rows = pitchRows(pr); if (!rows.length) return '';
  const main = edMainFb(d);
  const inp = (r, k, v, st) => `<input class="inp num" type="number" step="${st}" value="${v}" data-c="pePm" data-t="${r.t}" data-k="${k}" aria-label="${esc(r.n)}の${k === 'velo' ? '球速' : k === 'spin' ? '回転数' : '回転効率'}">`;
  const body = rows.map(r => `<tr><td class="nowrap"><span class="pdot" style="background:${r.c}"></span>${esc(r.n)}${linked && r.t === main ? ' <span class="lk ab" title="能力「球速」と連動">球速</span>' : ''}</td>`
    + `<td class="num">${inp(r, 'velo', r.velo.toFixed(1), 0.1)}${LG.mlb ? `<span class="mu" data-pmv="${r.t}:mph">${(r.velo / 1.609344).toFixed(1)}</span>` : ''}</td>`
    + `<td class="num">${inp(r, 'spin', Math.round(r.spin / 10) * 10, 10)}</td><td class="num">${inp(r, 'eff', Math.round(r.eff), 1)}</td>`
    + `<td class="num" data-pmv="${r.t}:ivb">${edSgn(r.ivb)}</td><td class="num" data-pmv="${r.t}:hb">${edSgn(r.hb)}</td></tr>`).join('');
  return `<h5 class="edm-g">球種</h5><div class="tw"><table class="t compact pm-ed"><thead><tr><th>球種</th><th class="num">球速<small>km/h</small></th><th class="num">回転数<small>rpm</small></th><th class="num">回転効率<small>%</small></th><th class="num" title="ホップ成分（重力だけの軌道との差）">縦変化<small>cm</small></th><th class="num" title="腕の側が＋">横変化<small>cm</small></th></tr></thead><tbody>${body}</tbody></table></div>
  <p class="small faint" style="margin:6px 0 0">${linked && main ? `${esc(pitchName(main))}の球速は能力の「球速」と連動します。` : ''}能力の球速を変えると、すべての球種の球速が変わります。回転数・回転効率は球種ごとの個人差で、縦・横の変化量に表れます。球種の種類・割合・出来は「個性」で変えられます。</p>`;
}
function edDataSec(d) {
  const linked = edLinked(); const pr = edProbe(d); const P = d.pos === 'P';
  const t0 = P ? pitTrack(pr) : batTrack(pr);
  const val = k => k === 'evx' ? evMu(pr) : t0[k];
  let h = `<label class="chk edm-link"><input type="checkbox" data-c="peLink" ${linked ? 'checked' : ''}>能力と連動させる</label>
    <p class="small faint" style="margin:4px 0 8px">${linked
      ? 'データを変えると、つながっている<span class="lk ab">能力</span>や<span class="lk st">個性</span>も一緒に変わり、試合の結果に表れます。能力や個性を変えれば、データも変わります。'
      : '能力・個性はそのままで、計測の<span class="lk ind">個人差</span>だけを動かして数値を合わせます（試合の結果は変わりません）。能力や個性とだけつながっている項目は、連動させると変えられます。'}</p>`;
  for (const [g, list] of edSpecs(d)) if (list.length) h += `<h5 class="edm-g">${g}</h5><div class="edm">${list.map(s => edRow(s, val(s.k), linked)).join('')}</div>`;
  if (P) h += edPitchTable(d, pr, linked);
  return h;
}
/* 下書きからデータを計算し直して、入力欄と変化量の表示を書き換える */
function peDataRefresh() {
  const d = UI.f.pe; if (!d || !document.querySelector('[data-c="peMet"]')) return;
  const pr = edProbe(d); const P = d.pos === 'P';
  const t0 = P ? pitTrack(pr) : batTrack(pr);
  document.querySelectorAll('[data-c="peMet"]').forEach(el => {
    const k = el.dataset.k; const v = k === 'evx' ? evMu(pr) : t0[k];
    el.value = edFmtV(k, v);
    const m = document.querySelector(`[data-mph="${k}"]`); if (m) m.textContent = metSubTxt(edMk(k), v);
  });
  if (!P) return;
  for (const r of t0.rows || []) {
    const q = (k, v) => { const el = document.querySelector(`[data-c="pePm"][data-t="${r.t}"][data-k="${k}"]`); if (el) el.value = v; };
    q('velo', r.velo.toFixed(1)); q('spin', Math.round(r.spin / 10) * 10); q('eff', Math.round(r.eff));
    const c = (k, s) => { const el = document.querySelector(`[data-pmv="${r.t}:${k}"]`); if (el) el.textContent = s; };
    c('ivb', edSgn(r.ivb)); c('hb', edSgn(r.hb)); c('mph', (r.velo / 1.609344).toFixed(1));
  }
}
ACT.peLink = el => { UI.f.peLink = el.checked; renderModalRoot(); };
ACT.peMet = el => {
  const d = UI.f.pe; if (!d) return;
  const k = el.dataset.k; const v = parseFloat(el.value);
  if (!isFinite(v)) { peDataRefresh(); return; }
  const r = edSetMet(d, k, v, edLinked());
  if (r && !r.ok) toast(`${MET[edMk(k)].n}は ${metFmt(edMk(k), r.v)} までにしました`);
  peSync();
};
ACT.pePm = el => {
  const d = UI.f.pe; if (!d) return;
  const t = el.dataset.t, k = el.dataset.k; const v = parseFloat(el.value);
  if (!isFinite(v)) { peDataRefresh(); return; }
  const r = edSetPitch(d, t, k, v, edLinked());
  if (r && !r.ok) toast(`${pitchName(t)}の${k === 'velo' ? '球速' : k === 'spin' ? '回転数' : '回転効率'}は ${k === 'velo' ? r.v.toFixed(1) + ' km/h' : k === 'spin' ? Math.round(r.v / 10) * 10 + ' rpm' : Math.round(r.v) + '%'} までにしました`);
  peSync();
};
/* 個性の編集：スタイルの軸（−2.5〜+2.5）と、投手は球種（割合と出来） */
const TR_AXES_B = [['la', 'ゴロ', 'フライ'], ['pl', '広角', '引っ張り'], ['ag', 'じっくり', '積極的'], ['fb', '変化球', '速球'], ['sw', 'コンパクト', 'フルスイング']];
const TR_AXES_P = [['gb', 'フライ', 'ゴロ'], ['ri', '沈む直球', 'ホップする直球'], ['zn', 'コーナー', 'ゾーン']];
const Q_OPTS = [[-1, '並以下'], [0, '並'], [0.8, '良い'], [1.6, '一級品'], [2.3, '魔球']];
function trAxisVal(v) { return Math.abs(v) < 0.35 ? '平均的' : (v > 0 ? '+' : '') + v.toFixed(1); }
function traitEditor(d) {
  const t = d.tr || (d.tr = {}); const P = d.pos === 'P';
  const axis = ([k, lo, hi]) => `<div class="ax"><span class="axl">${lo}</span><input type="range" min="-2.5" max="2.5" step="0.1" value="${(+t[k] || 0).toFixed(1)}" data-i="peTr" data-k="${k}" aria-label="${lo}から${hi}"><span class="axr">${hi} <span class="small muted" id="peTrV_${k}">${trAxisVal(+t[k] || 0)}</span></span></div>`;
  let h = `<div class="tre">${(P ? TR_AXES_P : TR_AXES_B).map(axis).join('')}`;
  if (!P && d.pos === 'C') h += axis(['fr', 'フレーミング下手', 'フレーミング上手']);
  if (P) {
    const aa = t.aa != null ? +t.aa : 40;
    h += `<div class="ax"><span class="axl">腕の角度</span><input type="range" min="-20" max="70" step="1" value="${aa}" data-i="peTrAa" aria-label="腕の角度"><span class="axr small" id="peTrAa">${formOf(aa)} ${aa}°</span></div></div>`;
    const ar = t.ar || (t.ar = []);
    const qNear = q => Q_OPTS.reduce((b, o) => Math.abs(o[0] - q) < Math.abs(b[0] - q) ? o : b, Q_OPTS[1])[0];
    h += `<div class="small muted" style="margin-top:10px">球種（チェックで投げる・割合は合計100%になるよう自動で調整）</div><div class="ars-ed">${PITCH_ORDER.map(k => { const x = ar.find(y => y.t === k); return `<label><input type="checkbox" data-c="peArOn" data-k="${k}" ${x ? 'checked' : ''}><span${x ? '' : ' class="w"'} title="${esc(pitchName(k))}"><span class="pdot" style="background:${PITCH[k].c}"></span>${esc(pitchName(k))}</span>${x ? `<input class="inp num" type="number" min="1" max="100" value="${x.u}" data-c="peArU" data-k="${k}" aria-label="${esc(pitchName(k))}の割合"><select class="inp" data-c="peArQ" data-k="${k}" aria-label="${esc(pitchName(k))}の出来">${Q_OPTS.map(([v, l]) => opt(v, l, qNear(x.q))).join('')}</select>` : ''}</label>`; }).join('')}</div>`;
  } else h += '</div>';
  h += `<p class="small faint" style="margin:8px 0 0">${P ? 'ゴロ型は本塁打を許しにくく三振は少なめ、ホップする直球は三振が多くフライが増え、ゾーン型は四球が少ない代わりに打たれやすくなります。' : 'フライ・引っ張り・フルスイングは本塁打が増える代わりに三振や凡打も増え、積極的なほど四球が減ります。速球型は速い投手に、変化球型は変化球の多い投手に強くなります。'}</p>`;
  return h;
}
ACT.peTr = el => { const d = UI.f.pe; const v = +el.value; d.tr[el.dataset.k] = v; const s = $('#peTrV_' + el.dataset.k); if (s) s.textContent = trAxisVal(v); peDataRefresh(); };
ACT.peTrAa = el => { const d = UI.f.pe; d.tr.aa = +el.value; const s = $('#peTrAa'); if (s) s.textContent = formOf(+el.value) + ' ' + el.value + '°'; peDataRefresh(); };
ACT.peArOn = el => {
  const d = UI.f.pe; const ar = d.tr.ar || (d.tr.ar = []); const k = el.dataset.k;
  if (el.checked) { if (!ar.some(x => x.t === k)) ar.push({ t: k, u: 10, q: 0, s: 0, e: 0, v: 0 }); }
  else { const i = ar.findIndex(x => x.t === k); if (i >= 0 && ar.length > 1) ar.splice(i, 1); else el.checked = true; }
  renderModalRoot();
};
ACT.peArU = el => { const x = (UI.f.pe.tr.ar || []).find(y => y.t === el.dataset.k); if (x) x.u = clamp(+el.value || 1, 1, 100); };
ACT.peArQ = el => { const x = (UI.f.pe.tr.ar || []).find(y => y.t === el.dataset.k); if (x) x.q = +el.value; peDataRefresh(); };
ACT.peTxt = el => { UI.f.pe[el.dataset.k] = el.value; };
ACT.peNum = el => { UI.f.pe[el.dataset.k] = el.dataset.k === 'sal' ? moneyFrom(+el.value) : +el.value; };
ACT.peAttr = el => { const d = UI.f.pe; const [lo, hi] = attrRange(el.dataset.k); d[el.dataset.w][el.dataset.k] = clamp(+el.value || lo, lo, el.dataset.w === 'cap' && el.dataset.k === 'vel' ? velCapMax() : hi); peLive(); };
ACT.peRange = el => { UI.f.pe.inj = +el.value; const s = $('#peInj'); if (s) s.textContent = injLabel(+el.value); };
ACT.peSel = el => {
  const d = UI.f.pe; const k = el.dataset.k;
  d[k] = k === 'gt' ? +el.value : el.value;
  if (k === 'pt') for (const x of Object.keys(d.sk)) if (SKILLS[x] && SKILLS[x].sp && d.pt !== 'SP') delete d.sk[x];
  renderModalRoot();
};
ACT.pePos = el => {
  const d = UI.f.pe; const np = el.value; const old = d.pos;
  if ((old === 'P') !== (np === 'P')) draftSwitchType(d, np);
  else if (np !== 'P') { d.pos = np; delete d.sub[np]; d.sub[old] = Math.max(d.sub[old] || 0, 3); }
  for (const x of Object.keys(d.sk)) if (!skOk({ pos: d.pos, pt: d.pt }, x)) delete d.sk[x];
  renderModalRoot();
};
ACT.peChk = el => { UI.f.pe[el.dataset.k] = el.checked; };
ACT.peSub = el => { UI.f.pe.sub[el.dataset.k] = +el.value; };
ACT.peSkL = el => {
  const d = UI.f.pe; const k = el.dataset.k; const v = +el.value;
  if (v) d.sk[k] = v; else delete d.sk[k];
  if (v) for (const g in SKILLS) if (SKILLS[g].up === k) delete d.sk[g];
  renderModalRoot();
};
ACT.peSk = el => {
  const d = UI.f.pe; const k = el.dataset.k; const def = SKILLS[k];
  if (!el.checked) { delete d.sk[k]; renderModalRoot(); return; }
  d.sk[k] = 1;
  for (const x of def.x || []) delete d.sk[x];
  if (def.up) delete d.sk[def.up];
  for (const g in SKILLS) if (SKILLS[g].up === k) delete d.sk[g];
  renderModalRoot();
};
ACT.peAll = el => {
  const d = UI.f.pe; const v = +el.dataset.v;
  for (const k of editKeys(d)) { const [lo, hi] = attrRange(k); d.a[k] = clamp(d.a[k] + (k === 'vel' ? v * 0.6 : v), lo, hi); d.cap[k] = Math.max(d.cap[k], d.a[k]); }
  renderModalRoot();
};
ACT.peCap = el => {
  const d = UI.f.pe; const v = +el.dataset.v;
  for (const k of editKeys(d)) d.cap[k] = v ? clamp(Math.max(d.cap[k], d.a[k]) + (k === 'vel' ? v * 0.4 : v), d.a[k], k === 'vel' ? velCapMax() : 99) : d.a[k];
  renderModalRoot();
};
ACT.peCancel = el => { const id = +el.dataset.id; UI.f.pe = null; replaceModal('player', { id }); render(); };
ACT.peSave = el => {
  const id = +el.dataset.id; const p = findPlayer(id); const d = UI.f.pe; if (!p || !d) return;
  const r = applyEdit(p, d);
  if (!r.ok) { toast(r.why, 'bad'); return; }
  UI.f.pe = null;
  toast(`${p.name}を保存しました${r.msgs.length ? '。' + r.msgs.join('。') : ''}`, 'good');
  replaceModal('player', { id });
  render();
};
