/* =========================================================
   チーム運営：遠征の手配・医療・体づくり・食事・生活支援・分析
   機器の購入・球団行事・選手ごとの個別ケア
   ・すべて「標準」なら、これまでと同じ費用・同じ効果になる
     （その他の経費から標準の運営費を差し引き、効果は標準との差だけを加える）
   ・効果は自球団だけにかかる（他球団は標準の扱い）
   G.ops = { plan: {項目: 段階}, eq: {機器: {age, farm, old}}, care: [選手ID],
             ev: { last: {行事: 通算週}, log: [] }, buff: [{k, wk, fx}],
             road: { cur, std, loc, costW, y: { km, legs, nights, cost, tz, max } }, ver }
   ========================================================= */

/* ---------- 本拠地の位置（緯度・経度・UTCとの時差） ---------- */
const CITY_GEO = {
  '東京': [35.68, 139.77, 9], '大阪': [34.69, 135.50, 9], '名古屋': [35.18, 136.91, 9], '横浜': [35.44, 139.64, 9],
  '新潟': [37.92, 139.04, 9], '静岡': [34.98, 138.38, 9], '札幌': [43.06, 141.35, 9], '仙台': [38.27, 140.87, 9],
  '福岡': [33.59, 130.40, 9], '京都': [35.01, 135.77, 9], '金沢': [36.56, 136.66, 9], '沖縄': [26.21, 127.68, 9],
  'ニューヨーク': [40.71, -74.01, -5], 'ボストン': [42.36, -71.06, -5], 'トロント': [43.65, -79.38, -5], 'ボルチモア': [39.29, -76.61, -5],
  'タンパ': [27.95, -82.46, -5], 'シカゴ': [41.88, -87.63, -6], 'クリーブランド': [41.50, -81.69, -5], 'デトロイト': [42.33, -83.05, -5],
  'カンザスシティ': [39.10, -94.58, -6], 'ミネアポリス': [44.98, -93.27, -6], 'ヒューストン': [29.76, -95.37, -6], 'シアトル': [47.61, -122.33, -8],
  'アナハイム': [33.84, -117.91, -8], 'ラスベガス': [36.17, -115.14, -8], 'ダラス': [32.78, -96.80, -6], 'フィラデルフィア': [39.95, -75.17, -5],
  'アトランタ': [33.75, -84.39, -5], 'マイアミ': [25.76, -80.19, -5], 'ワシントン': [38.91, -77.04, -5], 'ミルウォーキー': [43.04, -87.91, -6],
  'セントルイス': [38.63, -90.20, -6], 'シンシナティ': [39.10, -84.51, -5], 'ピッツバーグ': [40.44, -79.99, -5], 'ロサンゼルス': [34.05, -118.24, -8],
  'サンフランシスコ': [37.77, -122.42, -8], 'サンディエゴ': [32.72, -117.16, -8], 'フェニックス': [33.45, -112.07, -7], 'デンバー': [39.74, -104.99, -7]
};
const REGION_GEO_NPB = [[40.5, 141.0, 9], [35.8, 139.7, 9], [36.2, 137.5, 9], [34.7, 135.5, 9], [34.2, 133.0, 9], [32.5, 130.6, 9]];
const REGION_GEO_MLB = [[41.0, -75.0, -5], [31.0, -83.0, -5], [42.0, -89.0, -6], [31.0, -96.0, -6], [37.0, -117.0, -8], [19.0, -70.0, -5]];
function teamGeo(tid) {
  const T = G.teams[tid]; const d = TEAM_DEFS[tid];
  if (T && CITY_GEO[T.city]) return CITY_GEO[T.city];
  if (d && CITY_GEO[d.city] && (!T || T.region == null || T.region === d.region)) return CITY_GEO[d.city];
  const R = LG.mlb ? REGION_GEO_MLB : REGION_GEO_NPB;
  return R[T ? T.region : 0] || R[0];
}
function geoDist(a, b) {
  const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const s = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/* 移動1回ぶん（道のりは直線距離の1.15倍とみなす） */
function legOf(from, to) {
  const a = teamGeo(from), b = teamGeo(to);
  return { f: from, t: to, km: Math.round(geoDist(a, b) * 1.15), tz: Math.abs(a[2] - b[2]) };
}

/* ---------- 運営プラン ---------- */
const OPS_GROUPS = [
  { k: 'travel', n: '遠征の手配', d: '移動・宿泊・日程を決めます。費用は移動の距離と宿泊の数で決まり、遠征の疲れを通して調子・やる気・故障に効きます。' },
  { k: 'body', n: '医療・体づくり・食事', d: '故障の予防と回復、成長、ベテランの衰えに効きます。' },
  { k: 'life', n: '生活とメンタル', d: 'やる気と調子の波、海外から来た選手のなじみ方に効きます。' },
  { k: 'org', n: '2軍と分析', d: '2軍の育成環境と、データ分析の部門です。' }
];
/* c: [日本版, メジャー版] の年間費用（段階ごと）。fx: 標準と比べた効果 */
const OPS = {
  tr: { g: 'travel', n: '移動手段', trip: true, lv: [
    { n: ['エコノミー移動', '格安チャーター'], d: ['新幹線の普通車と飛行機のエコノミー席。安いが疲れがたまる', '深夜・早朝の便が中心の安いチャーター機。疲れがたまる'] },
    { n: ['グリーン車・上位席', 'チャーター機'], d: ['新幹線はグリーン車、飛行機は上位の席', '試合後すぐに飛べるチャーター機'] },
    { n: ['長距離は貸切機', 'フルフラット機'], d: ['500km以上の移動は貸切機。遠い遠征ほど楽になる', '全席を横になれる座席にした大型機。機内でよく眠れる'] },
    { n: ['すべて貸切', '専用機のリース'], d: ['近い遠征も貸切のバスや車両で移動する', '同じ機体と乗員を1年間確保し、出発の時刻も自由に決める'] }
  ] },
  ht: { g: 'travel', n: '宿泊', trip: true, lv: [
    { n: 'ビジネスホテル', d: ['若手は相部屋。食事は各自でとる', '郊外の中級ホテル。食事は各自でとる'] },
    { n: ['シティホテル', '一流ホテル'], d: ['全員が個室の定宿。食事会場つき', '全員が個室。決まった額の食事手当（ミールマネー）を出す'] },
    { n: '高級ホテル', d: ['リカバリールームとトレーナー室を用意する', 'リカバリールームとトレーナー室を用意し、食事手当も上乗せする'] },
    { n: '最高級ホテル', d: 'フロアを貸し切り、専用の食事と治療室を用意する' }
  ] },
  sc: { g: 'travel', n: '移動の日程', trip: true, lv: [
    { n: '試合後すぐ移動', d: '遠征の最終戦のあと、その夜のうちに帰って宿泊費を浮かせる。深夜の移動で疲れやすい' },
    { n: '翌朝に移動', d: '試合の翌朝に出発する' },
    { n: '前日入り', d: '移動日のうちに次の街へ入り、体を整える。宿泊が増える' }
  ] },
  md: { g: 'body', n: 'メディカル体制', cat: 'medical', c: [[3000, 6000, 9500, 15000], [4500, 9000, 18000, 31000]], lv: [
    { n: '最小限', d: 'トレーナー中心。専門医には必要なときだけ診てもらう', fx: { inj: 1.10, rec: -0.06 } },
    { n: '標準', d: 'トレーナーと理学療法士、提携病院のチームドクター' },
    { n: '充実', d: 'チームドクターが常駐し、理学療法士とマッサージ師を増やす', fx: { inj: 0.94, rec: 0.07 } },
    { n: '最高峰', d: '各分野の専門医と組み、24時間の治療体制をつくる', fx: { inj: 0.90, rec: 0.12 } }
  ] },
  cd: { g: 'body', n: '体づくり・負荷管理', cat: 'medical', c: [[2000, 4000, 7000, 11000], [3000, 6000, 13000, 22000]], lv: [
    { n: '最小限', d: '筋力トレーニングは各自に任せる', fx: { inj: 1.05, decl: 1.06, fat: -0.3, kxA: { pow: 0.97, spd: 0.97, arm: 0.97, vel: 0.97, sta: 0.97 } } },
    { n: '標準', d: '筋力・体力の専門コーチが全体の練習を見る' },
    { n: '充実', d: '専門コーチを増やし、選手ごとに練習の量を管理する', fx: { inj: 0.95, decl: 0.93, fat: 0.3, kxA: { pow: 1.03, spd: 1.03, arm: 1.03, vel: 1.03, sta: 1.04 } } },
    { n: '最高峰', d: 'スポーツ科学の部門を置き、全選手の負荷を毎日数値で管理する', fx: { inj: 0.92, decl: 0.87, fat: 0.6, kxA: { pow: 1.05, spd: 1.05, arm: 1.05, vel: 1.05, sta: 1.07 } } }
  ] },
  nu: { g: 'body', n: '食事・栄養', cat: 'meal', c: [[1200, 3000, 5000, 8000], [1500, 4000, 9000, 15000]], lv: [
    { n: '各自に任せる', d: '球場で出るのは弁当くらい', fx: { grow: 0.98, inj: 1.04, formUp: -0.006, road: 1.06 } },
    { n: '標準', d: '球場とキャンプで食事を出す' },
    { n: '専属シェフ', d: ['1軍・2軍・寮に専属のシェフと管理栄養士を置く', 'メジャーとマイナーの全階層に専属のシェフと栄養士を置く'], fx: { grow: 1.02, inj: 0.97, formUp: 0.004, decl: 0.97, road: 0.95 } },
    { n: '個別の栄養プラン', d: '血液検査をもとに一人ずつ献立を作り、遠征にもシェフが同行する', fx: { grow: 1.035, inj: 0.95, formUp: 0.008, decl: 0.94, road: 0.9 } }
  ] },
  mn: { g: 'life', n: 'メンタルサポート', cat: 'support', c: [[0, 1000, 2000, 3500], [0, 1500, 4000, 7000]], lv: [
    { n: 'なし', d: '心のケアは各自に任せる', fx: { formUp: -0.006, slump: -0.03, mor: -0.8 } },
    { n: '相談窓口', d: '外部のカウンセラーと契約し、希望する選手が相談できる' },
    { n: 'メンタルコーチ', d: 'メンタルコーチが常駐し、不振の選手に付き添う', fx: { formUp: 0.006, slump: 0.04, vol: 0.96, mor: 0.5 } },
    { n: 'スポーツ心理チーム', d: '心理の専門家が選手ごとにプログラムを作る', fx: { formUp: 0.01, slump: 0.06, vol: 0.93, mor: 1 } }
  ] },
  lf: { g: 'life', n: '生活・家族の支援', cat: 'support', c: [[1000, 2000, 3500, 6000], [1500, 3000, 6500, 11000]], lv: [
    { n: '最小限', d: '通訳と住まい探しは最低限', fx: { adapt: 0.8, mor: -0.8 } },
    { n: '標準', d: '通訳と住まいの手配、家族席の用意' },
    { n: '充実', d: '専任の通訳、家族ラウンジと託児室、引っ越しの手配', fx: { adapt: 1.3, mor: 0.6 } },
    { n: '最高峰', d: '暮らし全般の担当者を付け、家族の遠征同行も手配する', fx: { adapt: 1.6, mor: 1.2, road: 0.96 } }
  ] },
  fm: { g: 'org', n: '2軍の育成環境', cat: 'farmops', c: [[4800, 8000, 12000, 17000], [12000, 20000, 34000, 52000]], lv: [
    { n: '最小限', d: ['2軍の試合と寮の運営だけ', '規定どおりの住まいと食事、試合の運営だけ'], fx: { farm: 0.94, injF: 1.08, morF: -2 } },
    { n: '標準', d: ['2軍の試合・練習と寮の運営', 'マイナー各階層の運営と、住まい・食事の提供'] },
    { n: '充実', d: ['3軍をつくり、2軍・3軍のコーチと栄養士を増やす', '全階層に栄養士と筋力コーチ、打撃・投球の解析機器を置く'], fx: { farm: 1.06, injF: 0.94, morF: 1.5 } },
    { n: '最高峰', d: ['育成の専任スタッフが一人ずつ練習計画を作る', '全階層に専任のコーディネーターを置き、一人ずつ育成計画を作る'], fx: { farm: 1.11, injF: 0.9, morF: 3 } }
  ] },
  an: { g: 'org', n: '分析・研究部門', cat: 'analysis', c: [[2000, 4000, 7000, 11000], [4000, 8000, 17000, 28000]], lv: [
    { n: '最小限', d: 'スコアラーの映像と記録だけ', fx: { tac: -0.12, grow: 0.99 } },
    { n: '標準', d: 'アナリストが相手の傾向と自軍のデータをまとめる' },
    { n: '充実', d: 'データサイエンティストを増やし、起用と練習の提案まで行う', fx: { tac: 0.12, grow: 1.015 } },
    { n: '最高峰', d: '研究部門を置き、独自の解析システムで起用と育成を支える', fx: { tac: 0.22, grow: 1.03 } }
  ] }
};
const OPS_STD = 1;
function lgPick(x) { return Array.isArray(x) ? x[LG.mlb ? 1 : 0] : x; }
function opsTierCost(k, lv) { const d = OPS[k]; return d.c ? d.c[LG.mlb ? 1 : 0][lv] : 0; }
function opsPlan() { return G.ops ? G.ops.plan : {}; }
/* 標準の運営費（その他の経費から差し引く分） */
function opsStdYear() { let s = 0; for (const k in OPS) if (OPS[k].c) s += opsTierCost(k, OPS_STD); return s; }
function opsPlanYear() { const P = opsPlan(); let s = 0; for (const k in OPS) if (OPS[k].c) s += opsTierCost(k, P[k] != null ? P[k] : OPS_STD); return s; }

/* ---------- 遠征：費用と疲れ ---------- */
const TRAVEL = {
  npb: { leg: [55, 0.13], night: 110, k: 1.48 },
  mlb: { leg: [83, 0.04], night: 67, k: 2.0 }
};
const HT_COST_L = { npb: [0.65, 1, 1.35, 1.8], mlb: [0.6, 1, 1.5, 2.2] }, HT_FAT = [1.25, 1, 0.85, 0.75], HT_MOR = [-0.8, 0, 0.4, 0.8];
const SC_FAT = [1.2, 1, 0.8];
/* 遠征の疲れ：遠征先で1日ごとに day ずつたまり、移動でもたまる。本拠地の試合の日は home 倍、休みの日は off（遠征先では offAway）倍に減る */
const ROAD = { day: 1.0, home: 0.86, off: 0.75, offAway: 0.88 };
/* 標準と比べた遠征の疲れ1あたりの効果（故障・調子・やる気） */
const ROAD_FX = { inj: 0.004, form: 0.0006, mor: 0.025 };
function travelK() { return TRAVEL[LG.mlb ? 'mlb' : 'npb']; }
function eqOwned(k) { return !!(G.ops && G.ops.eq[k]); }
/* 移動手段ごとの費用の倍率（日本版の「長距離は貸切機」は500km以上だけ貸切） */
function trCostMul(tier, km) { if (LG.mlb) return [0.8, 1, 1.35, 1.8][tier]; return [0.75, 1, km >= 500 ? 1.8 : 1, km >= 500 ? 1.8 : 1.4][tier]; }
function trFatMul(tier, km) { if (LG.mlb) return [1.2, 1, 0.82, 0.7][tier]; return [1.25, 1, km >= 500 ? 0.72 : 1, km >= 500 ? 0.72 : 0.8][tier]; }
function legBase(L) { const c = travelK(); return (c.leg[0] + c.leg[1] * L.km) * c.k; }
function legFatBase(L) { return 2 + L.km / (LG.mlb ? 800 : 450) + L.tz * 1.2; }
/* 移動1回の費用と疲れ（P＝運営プラン。専用バス・専用機を持っていれば使う） */
function legCost(L, P) {
  let c = legBase(L) * trCostMul(P.tr, L.km);
  if (eqOwned('plane')) c = Math.min(c, legBase(L) * 0.4);
  else if (eqOwned('bus') && L.km < 500) c *= 0.8;
  return c;
}
function legFat(L, P) {
  let m = trFatMul(P.tr, L.km) * SC_FAT[P.sc];
  if (eqOwned('plane')) m = Math.min(m, 0.62 * SC_FAT[P.sc]);
  else if (eqOwned('bus') && L.km < 500) m = Math.min(m, 0.85 * SC_FAT[P.sc]);
  return legFatBase(L) * m;
}
function nightCost(P) { const c = travelK(); return c.night * c.k * HT_COST_L[LG.mlb ? 'mlb' : 'npb'][P.ht]; }
/* 日程の設定で増減する宿泊（すぐ移動＝帰りの移動で1泊減、前日入り＝遠征先へ向かう移動で0.6泊増） */
function legNights(L, P, home) { if (P.sc === 0 && L.t === home && L.f !== home) return -1; if (P.sc === 2 && L.t !== home) return 0.6; return 0; }

/* 今季の日程から、遠征の移動（区間）と宿泊を割り出す */
function seasonTrips(tid) {
  const S = G.sched; if (!S || !S.days || !S.days.length) return null;
  const key = tid + ':' + G.year + ':' + S.days.length;
  if (S._trips && S._trips.key === key) return S._trips;
  let loc = tid; const legs = []; let away = 0, home = 0, off = 0;
  for (const day of S.days) {
    const g = day.find(x => x.h === tid || x.a === tid);
    if (!g) { off++; continue; }
    if (g.h !== loc) { legs.push(legOf(loc, g.h)); loc = g.h; }
    if (g.h === tid) home++; else away++;
  }
  if (loc !== tid) legs.push(legOf(loc, tid));
  const r = { key, legs, away, home, off, km: sum(legs, l => l.km), tz: legs.filter(l => l.tz >= 2).length, max: legs.reduce((m, l) => Math.max(m, l.km), 0) };
  S._trips = r; return r;
}
/* 1シーズンの遠征費の見込み（P＝運営プラン。省略時はいまの設定） */
function seasonTravelCost(P, tid) {
  tid = tid == null ? G.user.tid : tid; P = Object.assign({}, opsPlan(), P || {});
  const tr = seasonTrips(tid); if (!tr) return 0;
  let nights = tr.away; let c = 0;
  for (const L of tr.legs) { c += legCost(L, P); nights += legNights(L, P, tid); }
  return c + Math.max(0, nights) * nightCost(P);
}
/* 1シーズンの遠征の疲れ（標準＝1） */
function seasonRoadRatio(P) {
  P = Object.assign({}, opsPlan(), P || {}); const tr = seasonTrips(G.user.tid); if (!tr) return 1;
  const fx = opsFx();
  let a = tr.away * ROAD.day * HT_FAT[P.ht], b = tr.away * ROAD.day;
  for (const L of tr.legs) { a += legFat(L, P); b += legFatBase(L); }
  return a * fx.road / Math.max(1, b);
}
function inSeason() { const t = curTurn(); return t >= SEASON_START && t <= MAKEUP_TURN; }
/* 標準の手配と比べた遠征の疲れ（マイナスなら標準より楽）。シーズン中だけ */
function roadDelta() { const O = G.ops; if (!O || !inSeason()) return 0; return clamp(O.road.cur - O.road.std, -40, 40); }
/* 1日ぶんの遠征（その日の試合の前に呼ぶ。試合がなければ休養日） */
function opsDay(dayGames) {
  const O = G.ops; if (!O) return;
  const uid = G.user.tid; const R = O.road; const P = O.plan; const Y = R.y;
  if (R.loc == null) R.loc = uid;
  const g = dayGames && dayGames.find(x => x.h === uid || x.a === uid);
  if (!g) { const r = R.loc === uid ? ROAD.off : ROAD.offAway; R.cur *= r; R.std *= r; return; }
  const fx = opsFx();
  if (g.h !== R.loc) {
    const L = legOf(R.loc, g.h);
    const c = legCost(L, P) + legNights(L, P, uid) * nightCost(P);
    R.costW += c; Y.cost += c; Y.km += L.km; Y.legs++; if (L.tz >= 2) Y.tz++; Y.max = Math.max(Y.max, L.km);
    R.cur += legFat(L, P) * fx.road; R.std += legFatBase(L);
    R.loc = g.h;
  }
  if (g.h === uid) { R.cur *= ROAD.home; R.std *= ROAD.home; }
  else { const c = nightCost(P); R.costW += c; Y.cost += c; Y.nights++; R.cur += ROAD.day * HT_FAT[P.ht] * fx.road; R.std += ROAD.day; }
  R.cur = Math.min(100, R.cur); R.std = Math.min(100, R.std);
}

/* ---------- 機器 ---------- */
const EQUIP_GROUPS = [['bat', '打撃'], ['pit', '投球'], ['body', '体づくり・回復'], ['life', '生活・移動']];
/* p: 購入価格 [日本版, メジャー版]、up: 年間の保守費、life: 耐用年数、farm: 2軍にも置ける */
const EQUIP = {
  radar: { g: 'bat', n: '弾道測定器', d: '投球の回転と、打球の速さ・角度をレーダーで測る', p: [2500, 1200], up: [250, 120], life: 6, farm: true, fx: { kx: { con: 1.015, pow: 1.03, vel: 1.02, brk: 1.025 } } },
  pmach: { g: 'bat', n: '変化球マシン', d: '相手投手の球筋をそのまま再現するピッチングマシン', p: [5000, 2500], up: [600, 300], life: 5, farm: true, fx: { kx: { con: 1.05, eye: 1.04 } } },
  vr: { g: 'bat', n: 'VR打撃練習', d: 'ゴーグルの中で相手投手の球を何百球も見ておく', p: [600, 300], up: [150, 80], life: 4, farm: true, fx: { kx: { eye: 1.05, con: 1.01 } } },
  swing: { g: 'bat', n: 'スイング解析センサー', d: 'バットに付けたセンサーでスイングの速さと軌道を測る', p: [250, 120], up: [50, 25], life: 3, farm: true, fx: { kx: { pow: 1.02, con: 1.02 } } },
  hscam: { g: 'pit', n: '高速度カメラ', d: '1秒に数千コマで指先とボールの回転を撮り、変化球を磨く', p: [1200, 600], up: [100, 50], life: 5, farm: true, fx: { kx: { brk: 1.05, ctl: 1.03 } } },
  mocap: { g: 'pit', n: '動作解析システム', d: '球場のカメラで全投手のフォームを毎試合解析し、肩・ひじの異変を早く見つける', p: [8000, 3500], up: [800, 350], life: 7, fx: { injP: 0.9, kx: { vel: 1.02, ctl: 1.02 } } },
  force: { g: 'pit', n: '床反力計', d: '踏み込む力を測り、球速とパワーにつなげる', p: [1500, 700], up: [100, 50], life: 8, farm: true, fx: { kx: { vel: 1.03, pow: 1.03, spd: 1.02 } } },
  hypox: { g: 'body', n: '低酸素トレーニング室', d: '高地と同じ空気の部屋で心肺を鍛える', p: [3000, 1300], up: [200, 90], life: 10, fx: { kx: { sta: 1.07, spd: 1.01 }, fat: 0.1 } },
  wear: { g: 'body', n: 'ウェアラブル端末', d: '練習と試合の負荷、心拍、睡眠を全員分記録して無理を防ぐ', p: [1500, 800], up: [500, 250], life: 4, fx: { inj: 0.96, fat: 0.2 } },
  cryo: { g: 'body', n: '冷却療法室', d: '零下100度の部屋で炎症を抑え、疲れを早く抜く', p: [2500, 1000], up: [250, 100], life: 8, fx: { fat: 0.4, rec: 0.02 } },
  hyper: { g: 'body', n: '高気圧酸素カプセル', d: 'たくさんの酸素を体に取り込み、けがの治りを早める', p: [1500, 600], up: [150, 60], life: 8, fx: { rec: 0.04 } },
  pool: { g: 'body', n: 'リハビリプール', d: '水中トレッドミルつき。けが人も体を動かしながら戻れる', p: [6000, 2500], up: [400, 150], life: 12, fx: { rec: 0.06, decl: 0.97 } },
  sleep: { g: 'life', n: '睡眠ルーム', d: '球場に仮眠カプセルを置き、デーゲームの前や遠征明けに休む', p: [1000, 400], up: [100, 40], life: 6, fx: { formUp: 0.004, fat: 0.2, road: 0.95 } },
  lounge: { g: 'life', n: '選手ラウンジ', d: 'ゲームや映画を楽しめる、選手だけのくつろぎの場所', p: [1500, 800], up: [150, 80], life: 8, fx: { mor: 0.6 } },
  family: { g: 'life', n: '家族ラウンジ・託児室', d: '試合中に家族が過ごせる部屋と、子どもを預かる部屋', p: [1200, 600], up: [100, 50], life: 10, fx: { mor: 0.4, adapt: 1.1 } },
  bus: { g: 'life', n: 'チーム専用バス', lg: 'npb', d: '500km未満の遠征は、座席を広くとった専用バスで移動する', p: [6000, 0], up: [600, 0], life: 10, fx: {}, road: '近い遠征の疲れ−15%・移動費−20%' },
  plane: { g: 'life', n: 'チーム専用機', lg: 'mlb', d: '自前の機体ですべての遠征を移動する。チャーター代がいらなくなる', p: [0, 200000], up: [0, 18000], life: 20, fx: {}, road: '移動の疲れ−38%・移動費−60%' }
};
function eqList() { return Object.keys(EQUIP).filter(k => !EQUIP[k].lg || EQUIP[k].lg === LG.mode); }
function eqPrice(k, farm) { const d = EQUIP[k]; const p = lgPick(d.p); return Math.round(farm ? p * 0.6 : p); }
function eqUpkeep(k, farm) { const d = EQUIP[k]; const u = lgPick(d.up); return Math.round(u * (farm ? 1.6 : 1)); }
function eqAgeY(e) { return (e.age || 0) / 48; }
/* 耐用年数を過ぎると、1年ごとに効き目が2割ずつ落ちる（最低4割） */
function eqEff(k) { const e = G.ops.eq[k]; if (!e) return 0; const over = eqAgeY(e) - EQUIP[k].life; return over <= 0 ? 1 : Math.max(0.4, 1 - Math.ceil(over) * 0.2); }
function eqUpkeepYear() { let s = 0; for (const k in G.ops.eq) if (EQUIP[k]) s += eqUpkeep(k, G.ops.eq[k].farm); return s; }
function eqCan(k, farm) {
  const d = EQUIP[k]; if (!d || (d.lg && d.lg !== LG.mode)) return { ok: false, why: 'この機器は使えません' };
  const e = G.ops.eq[k];
  if (farm && !d.farm) return { ok: false, why: '2軍には置けません' };
  if (e && !farm) return { ok: false, why: '導入済みです' };
  if (e && farm && e.farm) return { ok: false, why: '2軍にも導入済みです' };
  const c = eqPrice(k, farm && !!e ? true : false) + (!e && farm ? eqPrice(k, true) : 0);
  if (G.fin.cash < c) return { ok: false, why: '資金が足りません', cost: c };
  return { ok: true, cost: c };
}
/* 導入する（farm=true なら2軍にも置く。導入済みなら2軍への追加） */
function eqBuy(k, farm) {
  const c = eqCan(k, farm); if (!c.ok) return c;
  const d = EQUIP[k]; const e = G.ops.eq[k];
  book('exp', 'capex', c.cost); G.fin.capexY = (G.fin.capexY || 0) + c.cost;
  if (e) e.farm = true; else G.ops.eq[k] = { age: 0, farm: !!farm, y: G.year };
  opsTouch();
  addNews('biz', e ? `${d.n}を2軍にも導入しました（${fmtOku(c.cost)}）` : `${d.n}を導入しました（${fmtOku(c.cost)}${farm ? '・2軍にも設置' : ''}）`, { tid: G.user.tid });
  return { ok: true, cost: c.cost };
}
function eqRenewCost(k) { const e = G.ops.eq[k]; if (!e) return 0; return Math.round((eqPrice(k) + (e.farm ? eqPrice(k, true) : 0)) * 0.7); }
function eqRenew(k) {
  const e = G.ops.eq[k]; if (!e) return false; const c = eqRenewCost(k);
  if (G.fin.cash < c) return false;
  book('exp', 'capex', c); G.fin.capexY = (G.fin.capexY || 0) + c;
  e.age = 0; e.old = false; opsTouch();
  addNews('biz', `${EQUIP[k].n}を新しくしました（${fmtOku(c)}）`, { tid: G.user.tid });
  return true;
}
function eqSell(k) { if (!G.ops.eq[k]) return; delete G.ops.eq[k]; opsTouch(); addNews('biz', `${EQUIP[k].n}を手放しました`, { tid: G.user.tid }); }

/* ---------- 選手ごとの個別ケア ---------- */
const CARE_MAX = 5;
function careCost() { return LG.mlb ? 900 : 1500; }
function careHas(pid) { return !!(G.ops && G.ops.care.includes(pid)); }
function careList() { return G.ops ? G.ops.care.map(id => P_(id)).filter(p => p && p.team === G.user.tid) : []; }
function careCostYear() { return G.ops ? G.ops.care.length * careCost() : 0; }
function careAdd(pid) {
  const O = G.ops; const p = P_(pid);
  if (!p || p.team !== G.user.tid) return { ok: false, why: '自球団の選手ではありません' };
  if (O.care.includes(pid)) return { ok: false, why: 'すでに担当がついています' };
  if (O.care.length >= CARE_MAX) return { ok: false, why: `個別ケアは${CARE_MAX}人までです` };
  O.care.push(pid); opsTouch(); return { ok: true };
}
function careDel(pid) { const O = G.ops; O.care = O.care.filter(x => x !== pid); opsTouch(); }
const CARE_FX = { inj: 0.8, decl: 0.85, rec: 0.12, mor: 2 };

/* ---------- 球団行事 ---------- */
/* w: 実施できる時期（週の番号。0＝1月第1週）、once: 年1回、cool: 次に実施できるまでの週数 */
const TEAM_EVENTS = {
  jishu: { n: '自主トレの費用補助', d: '1月の自主トレに球団のトレーナーと施設を貸し出す。1月の4週間、成長が上がる', c: [3000, 4000], w: [0, 1], once: true, buff: { wk: 4, fx: { grow: 1.15 } }, fxs: '1月の成長+15%' },
  caravan: { n: ['ファン感謝の集い', 'ファンフェスト'], d: '選手がファンの前でトークショーやサイン会を開き、新しいシーズンを盛り上げる', c: [1500, 3000], w: [0, 7], once: true, fans: 2, goods: [3, 0.15], pop: 0.3, fxs: 'ファン+2万人・グッズ売上3週間+15%' },
  rally: { n: '開幕前の決起集会', d: 'オーナーや後援会も招き、開幕へ向けて気持ちを一つにする', c: [600, 1200], w: [8, 10], once: true, mor: 6, pop: 0.3, fxs: 'やる気+6・人気+0.3' },
  family: { n: 'ファミリーデー', d: '選手の家族を球場に招き、試合前のグラウンドで交流する', c: [400, 600], w: [12, 34], cool: 8, mor: 4, fans: 0.3, fxs: 'やる気+4（8週ごとに開ける）' },
  famtrip: { n: ['家族同行の遠征', 'ファミリートリップ'], d: '選手の家族の旅費を球団が持ち、遠征に同行してもらう', c: [2500, 5000], w: [12, 34], once: true, mor: 7, fxs: 'やる気+7' },
  refresh: { n: 'オールスター休みのリフレッシュ', d: '休み中に温泉地やリゾートで体を休め、後半戦に備える', c: [1500, 3000], asg: true, once: true, road: true, fat: 25, buff: { wk: 3, fx: { formUp: 0.03 } }, fxs: '遠征の疲れが抜ける・3週間調子が上向きやすい' },
  charity: { n: '地域貢献活動', d: '病院への訪問や野球教室、チャリティーに選手が参加する', c: [400, 600], w: [0, 47], cool: 4, attach: 1.5, pop: 0.1, mor: 1, fxs: '地域の愛着+1.5・人気+0.1・やる気+1（4週ごと）' },
  party: { n: '納会・慰労会', d: 'シーズンの労をねぎらい、裏方も含めて一年を振り返る', c: [500, 800], w: [36, 41], once: true, mor: 4, fxs: 'やる気+4' },
  fanfest: { n: 'ファン感謝デー', d: '本拠地にファンを招き、選手との交流や紅白戦を行う', c: [2000, 3000], w: [40, 44], once: true, pop: 1, fans: 3, attach: 2, fxs: '人気+1・ファン+3万人・地域の愛着+2' },
  bonding: { n: 'チームづくりの合宿', d: '外部の講師を招き、コーチと主力選手が来季のチームづくりを話し合う', c: [1200, 2500], w: [41, 47], once: true, mor: 3, buff: { wk: 14, fx: { vol: 0.92 } }, fxs: 'やる気+3・14週間調子の波が小さい' },
  vtrip: { n: ['優勝旅行', '優勝リングと祝賀会'], d: ['選手と家族を南の島へ招待し、1年の労をねぎらう', '記念の優勝リングを作り、選手と家族、裏方を招いて祝う'], c: [15000, 12000], w: [38, 47], once: true, champ: true, mor: 10, pop: 0.8, fxs: 'やる気+10・人気+0.8' }
};
function absTurn() { return G.year * 48 + curTurn(); }
function teamEvWindow(k) { const e = TEAM_EVENTS[k]; return e.asg ? [LG.asgT - 1, LG.asgT] : e.w; }
function teamEvCost(k) { return lgPick(TEAM_EVENTS[k].c); }
function userChampThisYear() { const P = G.post; const u = G.user.tid; return !!(P && (P.champ === u || (P.lgChamp || []).includes(u))); }
function teamEvStatus(k) {
  const e = TEAM_EVENTS[k]; const O = G.ops; const t = curTurn(); const w = teamEvWindow(k);
  const last = O.ev.last[k];
  if (e.once && last != null && Math.floor(last / 48) === G.year) return { ok: false, why: '今年は実施済み', done: true };
  if (e.cool && last != null && absTurn() - last < e.cool) return { ok: false, why: `あと${e.cool - (absTurn() - last)}週で開けます` };
  if (e.champ && !(t >= SEASON_END && userChampThisYear())) return { ok: false, why: '優勝した年だけ開けます' };
  if (t < w[0]) return { ok: false, why: `${Math.floor(w[0] / 4) + 1}月${w[0] % 4 + 1}週から`, later: true };
  if (t > w[1]) return { ok: false, why: '今年の時期は過ぎました' };
  const c = teamEvCost(k); if (G.fin.cash < c) return { ok: false, why: '資金が足りません' };
  return { ok: true, cost: c };
}
function runTeamEvent(k) {
  const st = teamEvStatus(k); if (!st.ok) return st;
  const e = TEAM_EVENTS[k]; const O = G.ops; const T = uT();
  book('exp', 'teamev', st.cost);
  O.ev.last[k] = absTurn();
  O.ev.log.unshift({ y: G.year, t: curTurn(), k }); if (O.ev.log.length > 24) O.ev.log.length = 24;
  if (e.mor) for (const p of roster(T.id)) p.mor = clamp(p.mor + e.mor * (p.lv === 1 ? 1 : 0.5), 0, 100);
  if (e.pop) T.pop = clamp(T.pop + e.pop, 0, 99);
  if (e.fans) T.fans += e.fans;
  if (e.attach) G.town.attach = clamp(G.town.attach + e.attach, 0, 100);
  if (e.goods) goodsBuzz(e.goods[0], e.goods[1]);
  if (e.road) O.road.cur = Math.min(O.road.cur, O.road.std * 0.3);
  if (e.fat) for (const p of roster(T.id)) if (!isP(p)) p.fat = Math.max(0, (p.fat || 0) - e.fat);
  if (e.buff) { O.buff = O.buff.filter(b => b.k !== k); O.buff.push({ k, wk: e.buff.wk, fx: e.buff.fx }); }
  opsTouch();
  addNews('biz', `${lgPick(e.n)}を開きました（${fmtOku(st.cost)}）`, { tid: T.id });
  return { ok: true, cost: st.cost };
}

/* ---------- 効果のまとめ ---------- */
const FX_MUL = ['grow', 'farm', 'f3', 'y20', 'y23', 'decl', 'inj', 'injP', 'injF', 'vol', 'adapt', 'road'];
const FX_ADD = ['rec', 'fat', 'formUp', 'slump', 'mor', 'morF', 'tac'];
function fxBlank() { const f = { kx: {}, kxF: {} }; for (const k of FX_MUL) f[k] = 1; for (const k of FX_ADD) f[k] = 0; return f; }
function fxAdd(f, s, sc, farm) {
  if (!s) return f; sc = sc == null ? 1 : sc;
  for (const k of FX_MUL) if (s[k] != null) f[k] *= 1 + (s[k] - 1) * sc;
  for (const k of FX_ADD) if (s[k] != null) f[k] += s[k] * sc;
  if (s.kx) for (const a in s.kx) { const m = 1 + (s.kx[a] - 1) * sc; f.kx[a] = (f.kx[a] || 1) * m; if (farm) f.kxF[a] = (f.kxF[a] || 1) * m; }
  if (s.kxA) for (const a in s.kxA) { const m = 1 + (s.kxA[a] - 1) * sc; f.kx[a] = (f.kx[a] || 1) * m; f.kxF[a] = (f.kxF[a] || 1) * m; }
  return f;
}
/* 新しいチーム施設（クラブハウス・リカバリーセンター・育成アカデミー）の効果 */
function newFacFx() {
  const club = facMult('team', 'club'), rc = facMult('team', 'recov'), ac = facMult('team', 'acad');
  return { mor: club * 0.4, vol: 1 - club * 0.015, fat: rc * 0.2, rec: rc * 0.015, inj: 1 - rc * 0.012, f3: 1 + ac * 0.05, y20: 1 + ac * 0.02 };
}
function fxPlan(f) { const P = opsPlan(); for (const k in OPS) { const t = OPS[k].lv[P[k] != null ? P[k] : OPS_STD]; if (t && t.fx) fxAdd(f, t.fx); } return f; }
function fxEquip(f) { for (const k in G.ops.eq) if (EQUIP[k]) fxAdd(f, EQUIP[k].fx, eqEff(k), G.ops.eq[k].farm); return f; }
function fxBuff(f) { for (const b of G.ops.buff || []) fxAdd(f, b.fx); return f; }
/* 自球団にかかる効果の合計（週ごとにまとめて計算する） */
function opsFx() {
  const O = G.ops; if (!O) return fxBlank();
  const key = G.year * 100 + curTurn() + ':' + (O.ver || 0);
  if (O._fx && O._fxK === key) return O._fx;
  const f = fxBlank(); fxPlan(f); fxEquip(f); fxAdd(f, newFacFx()); fxBuff(f);
  O._fx = f; O._fxK = key; return f;
}
function opsTouch() { if (G.ops) { G.ops.ver = (G.ops.ver || 0) + 1; G.ops._fx = null; } }

/* ---------- 毎週・毎年の処理 ---------- */
function opsInit() {
  const plan = {}; for (const k in OPS) plan[k] = OPS_STD;
  return { plan, eq: {}, care: [], ev: { last: {}, log: [] }, buff: [], road: { cur: 0, std: 0, loc: null, costW: 0, y: opsYearBlank() }, ver: 0 };
}
function opsYearBlank() { return { km: 0, legs: 0, nights: 0, cost: 0, tz: 0, max: 0 }; }
function opsEnsure() {
  const fresh = !G.ops;
  if (fresh) G.ops = opsInit();
  const O = G.ops;
  for (const k in OPS) if (O.plan[k] == null || !OPS[k].lv[O.plan[k]]) O.plan[k] = OPS_STD;
  O.eq = O.eq || {}; O.care = O.care || []; O.ev = O.ev || { last: {}, log: [] }; O.ev.last = O.ev.last || {}; O.ev.log = O.ev.log || []; O.buff = O.buff || [];
  O.road = O.road || { cur: 0, std: 0, loc: null, costW: 0 }; O.road.y = O.road.y || opsYearBlank();
  for (const k in O.eq) if (!EQUIP[k]) delete O.eq[k];
  for (const k in TEAM_FAC) if (!G.tfac[k]) G.tfac[k] = { lv: 0, cond: 100 };
  // これまでのセーブを読み込んだとき：新しい画面の案内
  if (fresh && G.user) notify('biz', '「チーム運営」が加わりました。遠征の手配・医療・食事・2軍の環境などにかけるお金を決められます（いまはすべて標準です）', { go: 'ops' });
}
function opsSet(k, lv) { if (!OPS[k] || !OPS[k].lv[lv]) return; G.ops.plan[k] = lv; opsTouch(); }
/* 毎週の支払い（weeklyFinanceから） */
function opsWeeklyFinance() {
  const O = G.ops; if (!O) return;
  for (const k in OPS) { const d = OPS[k]; if (d.cat) book('exp', d.cat, opsTierCost(k, O.plan[k]) / 48); }
  book('exp', 'equip', eqUpkeepYear() / 48);
  book('exp', 'medical', careCostYear() / 48);
  if (O.road.costW) { book('exp', 'travel', O.road.costW); O.road.costW = 0; }
}
function opsWeekly() {
  const O = G.ops; if (!O) return;
  for (const k in O.eq) {
    const e = O.eq[k]; e.age = (e.age || 0) + 1;
    if (!e.old && eqAgeY(e) > EQUIP[k].life) { e.old = true; opsTouch(); notify('biz', `${EQUIP[k].n}が耐用年数を過ぎ、効き目が落ちはじめました。チーム運営の「機器」から新しくできます`, { go: 'ops' }); }
  }
  if (O.buff.length) { for (const b of O.buff) b.wk--; const n = O.buff.length; O.buff = O.buff.filter(b => b.wk > 0); if (O.buff.length !== n) opsTouch(); }
  const n0 = O.care.length; O.care = O.care.filter(id => { const p = P_(id); return p && p.team === G.user.tid; }); if (O.care.length !== n0) opsTouch();
  if (curTurn() === 38 && Math.floor((O.ev.last.vtrip == null ? -48 : O.ev.last.vtrip) / 48) !== G.year && userChampThisYear()) notify('biz', `優勝おめでとうございます。チーム運営の「球団行事」から${lgPick(TEAM_EVENTS.vtrip.n)}を開けます`, { go: 'ops' });
}
function opsSeasonStart() { const O = G.ops; if (!O) return; O.road.cur = 0; O.road.std = 0; O.road.loc = G.user.tid; }
function opsNewYear() { const O = G.ops; if (!O) return; O.road.y = opsYearBlank(); O.road.cur = 0; O.road.std = 0; O.road.loc = G.user.tid; }

/* ---------- まとめ ---------- */
/* 1年の運営費（遠征費は日程からの見込み） */
function opsYearCost() { return { plan: opsPlanYear(), equip: eqUpkeepYear(), care: careCostYear(), travel: seasonTravelCost() }; }
function opsYearStd() { return { plan: opsStdYear(), travel: seasonTravelCost({ tr: 1, ht: 1, sc: 1 }) }; }
/* テスト・調整用：運営プランをまとめて切り替える */
function opsPreset(kind) {
  opsEnsure(); const lv = kind === 'min' ? 0 : kind === 'max' || kind === 'plan' ? 3 : OPS_STD;
  if (kind === 'travel') { G.ops.plan.tr = 3; G.ops.plan.ht = 3; G.ops.plan.sc = 2; opsTouch(); return; }
  if (kind.startsWith('eq:')) { const g = kind.slice(3); for (const k of eqList()) if (EQUIP[k].g === g || k === g) G.ops.eq[k] = { age: 0, farm: !!EQUIP[k].farm, y: G.year }; opsTouch(); return; }
  if (kind.startsWith('pl:')) { const k = kind.slice(3); G.ops.plan[k] = OPS[k].lv.length - 1; opsTouch(); return; }
  for (const k in OPS) G.ops.plan[k] = Math.min(lv, OPS[k].lv.length - 1);
  if (kind === 'max' || kind === 'eq') for (const k of eqList()) { G.ops.eq[k] = { age: 0, farm: !!EQUIP[k].farm, y: G.year }; }
  opsTouch();
}
