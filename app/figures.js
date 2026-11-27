// 家計コンパス — figures.js
//
// The site's numbers, all of them from public official sources, each
// labelled with where it came from. Nothing is fetched at run time and
// nothing here is invented: the site works fully offline, and every
// figure below can be checked against the source named next to it.
//
// Main source — Statistics Bureau of Japan, "Summary Results of the
// 2025 Family Income and Expenditure Survey", released 6 February
// 2026. Figures are monthly averages for 2025 unless a note says
// otherwise. Other official sources are named where they are used.

const SURVEY = {
  year: 2025,
  released: '2026-02-06',
  bureau: '総務省統計局',
  title: '家計調査報告（家計収支編）2025年（令和7年）平均結果の概要',
};

// Two-or-more-person households, monthly average, 2025.
// Household size 2.87, head of household 60.7 years old on average,
// 87.3% own their home. The ten lines below add up exactly to
// monthlySpending — the build checks that.
const HOUSEHOLD_AVG = {
  kind: '二人以上の世帯 平均',
  kindEn: 'Two-or-more-person households, average',
  size: 2.87,
  headAge: 60.7,
  ownHomePct: 87.3,
  monthlySpending: 314001,
  engelPublished: 28.6,
  lines: [
    { key: 'food', ja: '食料', en: 'Food', yen: 94895, yoy: 5.5, detail: 'うち外食 14,446円、調理食品 13,238円' },
    { key: 'housing', ja: '住居', en: 'Housing', yen: 18678, yoy: 3.3, detail: '持ち家率 87.3% の平均のため小さめ' },
    { key: 'utilities', ja: '光熱・水道', en: 'Fuel, light & water', yen: 24547, yoy: 6.2, detail: '電気代 13,219円、ガス代 4,882円' },
    { key: 'furniture', ja: '家具・家事用品', en: 'Furniture & household goods', yen: 13068, yoy: 2.2, detail: '家電や日用品など' },
    { key: 'clothing', ja: '被服及び履物', en: 'Clothing & footwear', yen: 10063, yoy: 0.8, detail: '衣類や履物' },
    { key: 'medical', ja: '保健医療', en: 'Medical care', yen: 15863, yoy: 3.4, detail: '医薬品や診療代など' },
    { key: 'transport', ja: '交通・通信', en: 'Transport & communication', yen: 45730, yoy: 9.6, detail: '通信費 11,672円を含む' },
    { key: 'education', ja: '教育', en: 'Education', yen: 11939, yoy: 2.0, detail: '授業料や教材、習い事など' },
    { key: 'recreation', ja: '教養娯楽', en: 'Culture & recreation', yen: 32125, yoy: 6.2, detail: '旅行や書籍、娯楽など' },
    { key: 'other', ja: 'その他の消費支出', en: 'Other consumption', yen: 47093, yoy: -0.5, detail: '交際費や仕送り、雑費など' },
  ],
  spendingYoy: 4.6,
};

// Workers' households (two-or-more-person), monthly average, 2025.
// The published disposable income is income minus non-consumption
// spending: 653,901 − 121,493 = 532,408. The published surplus is
// disposable income minus spending: 532,408 − 346,297 = 186,111.
// The build self-checks both subtractions.
const WORKER_HOME = {
  kind: '勤労者世帯（二人以上）',
  kindEn: "Workers' households, two or more persons",
  size: 3.2,
  headAge: 51.0,
  income: 653901,
  nonConsumption: 121493,
  disposable: 532408,
  spending: 346297,
  surplus: 186111,
  propensity: 65.0,
  incomeYoy: 2.8,
  incomeYoyReal: -0.9,
  spendingYoy: 6.5,
  spendingYoyReal: 2.7,
};

// One-person households, monthly average consumption, 2025.
const SINGLE_HOME = {
  kind: '単身世帯',
  kindEn: 'One-person households',
  monthlySpending: 173042,
};

// Spending by age of the head of household (two-or-more-person, 2025).
// The survey publishes totals by age, not a category breakdown, so
// these rows are shown as totals only.
const SPENDING_BY_AGE = [
  { band: '40歳未満', size: 3.5, headAge: 34.4, ownHomePct: 65.4, monthlySpending: 299100 },
  { band: '40〜49歳', size: 3.73, headAge: 44.7, ownHomePct: 78.9, monthlySpending: 348607 },
  { band: '50〜59歳', size: 3.12, headAge: 54.2, ownHomePct: 87.4, monthlySpending: 367643 },
  { band: '二人以上 平均', size: 2.87, headAge: 60.7, ownHomePct: 87.3, monthlySpending: 314001 },
];

// Workers' households by head age: income, disposable income, spending,
// surplus and propensity to consume (2025, monthly average).
const WORKER_BY_AGE = [
  { band: '40歳未満', size: 3.49, income: 645562, nonConsumption: 104025, disposable: 541537, spending: 301216, surplus: 240321, propensity: 55.6 },
  { band: '40〜49歳', size: 3.74, income: 713746, nonConsumption: 135013, disposable: 578733, spending: 353622, surplus: 225111, propensity: 61.1 },
];

// Seasonality of monthly spending (two-or-more-person, 2025). Only the
// months the annual report calls out are listed; the yearly average
// sits beside them for scale.
const SEASON = {
  average: 314001,
  months: [
    { month: '2月', yen: 290511, why: '一年で最も少ない月' },
    { month: '3月', yen: 339232, why: '年度末と新生活の準備で増える' },
    { month: '4月', yen: 325717, why: '年平均より約 11,716円多い' },
    { month: '5月', yen: 316085, why: '年平均より約 2,084円多い' },
    { month: '12月', yen: 351522, why: '一年で最も多い月（年末と帰省）' },
  ],
  decMinusFeb: 61011,
  decOverAverage: 37521,
};

// Fixed-cost reference figures inside the 2025 survey (monthly average,
// two-or-more-person households).
const FIXED_REFS = {
  electricity: 13219,
  gas: 4882,
  communication: 11672,
  onlineShopping: 26928,
};

// New NISA (Financial Services Agency): annual limits and lifetime cap.
const NISA_RULES = {
  tsumitatePerYear: 1200000,
  growthPerYear: 2400000,
  combinedPerYear: 3600000,
  lifetimeLimit: 18000000,
};

// Furusato nozei (Ministry of Internal Affairs and Communications):
// inside the deduction ceiling the out-of-pocket cost is 2,000 yen;
// the one-stop exception is for salaried workers donating to at most
// five bodies.
const FURUSATO_RULES = { outOfPocket: 2000, oneStopBodies: 5 };

// Example savings goals. The amounts are the site's own examples, not
// survey figures — except the emergency-fund target, which is computed
// from the survey average (six months of 314,001 yen) so the number
// stays traceable to a published figure.
const GOAL_EXAMPLES = [
  { id: 'emergency', ja: '緊急資金（生活費6か月分）', target: 314001 * 6, saved: 620000, monthly: 30000 },
  { id: 'education', ja: '子どもの教育資金', target: 1000000, saved: 240000, monthly: 20000 },
  { id: 'travel', ja: '家族旅行', target: 300000, saved: 85000, monthly: 10000 },
];

// Sample ledger rows for November 2026. The site labels them as a
// sample; the user can edit or delete every one, and the ledger lives
// only in this browser's local storage.
const LEDGER_SAMPLE = [
  { id: 'x1', date: '2026-11-01', key: 'food', memo: '週の買い出し（スーパー）', amount: 11820, kind: 'out' },
  { id: 'x2', date: '2026-11-04', key: 'transport', memo: 'ICカード チャージ', amount: 5000, kind: 'out' },
  { id: 'x3', date: '2026-11-06', key: 'food', memo: '外食（家族4人）', amount: 7150, kind: 'out' },
  { id: 'x4', date: '2026-11-08', key: 'utilities', memo: '電気代 10月分', amount: 12130, kind: 'out' },
  { id: 'x5', date: '2026-11-11', key: 'recreation', memo: '映画（家族）', amount: 5600, kind: 'out' },
  { id: 'x6', date: '2026-11-13', key: 'food', memo: '週の買い出し（スーパー）', amount: 10480, kind: 'out' },
  { id: 'x7', date: '2026-11-16', key: 'other', memo: 'サブスク（動画・音楽 3件）', amount: 2970, kind: 'out' },
  { id: 'x8', date: '2026-11-21', key: 'medical', memo: '歯科 定期検診', amount: 3400, kind: 'out' },
  { id: 'x9', date: '2026-11-25', key: 'income', memo: '給与（11月分・手取り）', amount: 512000, kind: 'in' },
];

// Fixed-cost review checklist: habits to work through, not price
// promises. The checked state is saved in local storage.
const REVIEW_STEPS = [
  { id: 'r1', ja: '通帳とカード明細を2〜3か月分並べ、毎月自動で引かれるものを書き出す', hint: '見直しの第一歩' },
  { id: 'r2', ja: '使っていないサブスクリプションがないか確認する', hint: '解約忘れが最も多いムダ' },
  { id: 'r3', ja: 'スマホのデータ使用量と契約プランの容量を比べる', hint: '通信費 11,672円/月が目安' },
  { id: 'r4', ja: '電気・ガスの明細を12か月分並べ、季節の使用量を確認する', hint: '電気代 13,219円/月が目安' },
  { id: 'r5', ja: '保険の「保障内容・保険料・期間」を一覧にする', hint: '公的保障で足りる部分を先に知る' },
  { id: 'r6', ja: '見直しで生まれた差額を、貯蓄口座へ自動で移す', hint: '手動だと続かない' },
];

// Subscription audit starter rows (the site's own examples, editable).
const SUB_SAMPLE = [
  { id: 'a1', name: '動画配信 A', yen: 1490 },
  { id: 'a2', name: '音楽配信', yen: 1080 },
  { id: 'a3', name: 'クラウド保存', yen: 400 },
];

// Where every figure above came from.
const SOURCE_LIST = [
  { name: '総務省統計局「家計調査報告（家計収支編）2025年（令和7年）平均結果の概要」', date: '2026-02-06', covers: '消費支出 314,001円、10大費目、勤労者世帯の収入・黒字、単身世帯、年齢別支出、月別支出' },
  { name: '総務省統計局「Summary Results of the 2025 Family Income and Expenditure Survey」', date: '2026-02-06', covers: '同調査の英語版概要（平均消費性向 65.0%、黒字 186,111円）' },
  { name: '金融庁「NISA特設サイト」', date: '2024年制度〜', covers: 'つみたて投資枠 年間120万円、成長投資枠 年間240万円、非課税保有限度額 1,800万円' },
  { name: '総務省「ふるさと納税のしくみ」', date: '—', covers: '自己負担 2,000円、ワンストップ特例は寄附先5団体以内' },
];

// Help lines for households in difficulty (public numbers).
const HELP_LINES = [
  { name: '法テラス・サポートダイヤル', what: '借金や法律のトラブルの窓口案内', tel: '0570-078374' },
  { name: '消費者ホットライン', what: '契約や悪質な勧誘などの消費者トラブル', tel: '188（局番なし）' },
  { name: 'よりそいホットライン', what: '生活の悩み全般（24時間・無料）', tel: '0120-279-338' },
];
