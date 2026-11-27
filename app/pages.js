// 家計コンパス — pages.js
//
// Routing, rendering and every control. One page, eight hash routes,
// each reachable from the side navigation. All figures come from
// figures.js, all maths from calc.js, all charts from draw.js, all
// saved records from store.js. No network request is made anywhere.
//
// Classic scripts, loaded in order by index.html (figures.js,
// draw.js, store.js, calc.js, then this file), so the names they
// define are already in scope here. No modules, no imports: the site
// opens straight from its own files (file://) in a desktop browser.

const MOUNT = document.getElementById('view');
const SIDE_NAV = document.getElementById('side-nav');

// --- page state (kept in memory; records persist via store.js) --------
let ledgerRows = fetchLedger();
let planBudgets = startingBudgets();
let planIncome = WORKER_HOME.disposable;
let planRule = '50-30-20';
let catOrder = 'amount';
let ledgerFilter = 'all';
let goals = GOAL_EXAMPLES.map((g) => ({ ...g }));
let subs = fetchSubs();
let doneSteps = fetchDoneSteps();

// --- small builders ------------------------------------------------------
function statCard(label, value, sub) {
  return `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></div>`;
}

function pageHead(no, ja, en, intro) {
  return `<header class="page-head"><div class="page-no">${no}</div><div><h2>${ja} <span class="en">${en}</span></h2><p>${intro}</p></div></header>`;
}

// --- 01 Overview ---------------------------------------------------------
function viewOverview() {
  const w = WORKER_HOME;
  const donutRows = HOUSEHOLD_AVG.lines.map((l) => ({ label: l.ja, yen: l.yen }));
  return `${pageHead('01', '月度收支の全体像', 'Overview', '勤労者世帯（2人以上）の2025年月平均。収入から税・社会保険料を引いた可処分所得のうち、消費に回った割合が平均消費性向です。')}
  <div class="stat-grid">
    ${statCard('実収入（月平均）', fmtYen(w.income), '前年比 名目 +2.8%・実質 −0.9%')}
    ${statCard('可処分所得', fmtYen(w.disposable), '実収入 − 税・社会保険料など')}
    ${statCard('消費支出', fmtYen(w.spending), '前年比 名目 +6.5%・実質 +2.7%')}
    ${statCard('黒字（貯蓄に回せる額）', fmtYen(w.surplus), '可処分所得の 35.0%・平均消費性向 65.0%')}
  </div>
  <div class="cols-2">
    <div class="panel">
      <h3>支出の割合 — 二人以上の世帯 平均 ${fmtYen(HOUSEHOLD_AVG.monthlySpending)} / 月</h3>
      ${pieChart(donutRows, HOUSEHOLD_AVG.monthlySpending, '消費支出 / 月')}
      <p class="note">食料 ${fmtYen(94895)} は 10 大費目の合計 ${fmtYen(HOUSEHOLD_AVG.monthlySpending)} の ${fmtPct(94895, HOUSEHOLD_AVG.monthlySpending)}（直接割った値）です。公表のエンゲル係数 ${HOUSEHOLD_AVG.engelPublished}% は、贈与金などを除いた口径で計算されたものです。住居が少ないのは持ち家率 ${HOUSEHOLD_AVG.ownHomePct}% の平均だからです。</p>
    </div>
    <div class="panel">
      <h3>わが家と比べる</h3>
      <p>あなたの世帯の 1 か月の消費支出を入れて、全国平均と比べてみましょう。</p>
      <label class="field">わが家の消費支出（月） <span class="unit">円</span>
        <input id="cmp-input" type="number" min="0" step="1000" value="314001" inputmode="numeric">
      </label>
      <div id="cmp-out" class="answer"></div>
      <p class="note">平均は世帯人員 ${HOUSEHOLD_AVG.size}人・世帯主 ${HOUSEHOLD_AVG.headAge}歳の世帯のものです。人数や持ち家・賃貸で大きく変わるため、多い・少ないだけで判断しないでください。大切なのは毎月の黒字が確保できているかです。</p>
      <p><a class="btn" href="#/planner">予算プランを作る →</a> <a class="btn ghost" href="#/ledger">家計簿をつける →</a></p>
    </div>
  </div>
  <div class="panel">
    <h3>今月の家計簿サマリー（サンプル）</h3>
    <div id="ov-ledger"></div>
    <p class="note">家計簿のサンプル行から集計しています。自分の記録に置き換えると、ここも連動します。 <a href="#/ledger">家計簿を開く →</a></p>
  </div>`;
}

function bindOverview() {
  const input = document.getElementById('cmp-input');
  const out = document.getElementById('cmp-out');
  const show = () => {
    const v = Number(input.value) || 0;
    const avg = HOUSEHOLD_AVG.monthlySpending;
    const diff = v - avg;
    const verdict = diff > 0
      ? `全国平均より <strong>${fmtYen(diff)}</strong> 多いです。`
      : diff < 0
        ? `全国平均より <strong>${fmtYen(-diff)}</strong> 少ないです。`
        : '全国平均とちょうど同じです。';
    const share = v > 0 ? `収入 ${fmtYen(WORKER_HOME.income)} に対する割合は ${fmtPct(v, WORKER_HOME.income)} です。` : '';
    out.innerHTML = `<p class="big">${verdict}</p><p>${share} 平均の内訳は <a href="#/categories">支出の内訳</a> で確認できます。</p>`;
  };
  input.addEventListener('input', show);
  show();
  const t = summariseLedger(ledgerRows);
  document.getElementById('ov-ledger').innerHTML =
    `<p class="big">収入 ${fmtYen(t.income)} − 支出 ${fmtYen(t.spending)} ＝ 残り <strong>${fmtYen(t.balance)}</strong>（${ledgerRows.length}件の記録）</p>`;
}

// --- 02 Planner ----------------------------------------------------------
function viewPlanner() {
  const rule = PLAN_RULES[planRule];
  const rows = HOUSEHOLD_AVG.lines.map((l) => {
    const b = Number(planBudgets[l.key]) || 0;
    const diff = b - l.yen;
    const tag = diff > 0 ? `平均より +${fmtYen(diff)}` : diff < 0 ? `平均より −${fmtYen(-diff)}` : '平均と同じ';
    return `<tr>
      <td>${l.ja} <span class="en">${l.en}</span></td>
      <td class="num">${fmtYen(l.yen)}</td>
      <td><input type="number" min="0" step="100" value="${b}" data-budget="${l.key}" inputmode="numeric" aria-label="${l.ja}の予算"></td>
      <td class="num ${diff > 0 ? 'over' : ''}">${tag}</td>
    </tr>`;
  }).join('');
  return `${pageHead('02', '予算プランを作る', 'Budget planner', '全国平均を出発点に、わが家の月予算を決めます。収入を入れると、貯蓄率と 50・30・20 ルールの目安がすぐ出ます。')}
  <div class="cols-2">
    <div class="panel">
      <label class="field">月の手取り収入（可処分所得の目安） <span class="unit">円</span>
        <input id="plan-income" type="number" min="0" step="1000" value="${planIncome}" inputmode="numeric">
      </label>
      <p class="note">初期値は勤労者世帯の平均・可処分所得 ${fmtYen(WORKER_HOME.disposable)}（実収入 ${fmtYen(WORKER_HOME.income)} から税・社会保険料を引いた額）です。ご自分の手取り額が分かれば、そちらを入れてください。</p>
      <label class="field">目安のルール
        <select id="plan-rule">
          ${Object.entries(PLAN_RULES).map(([k, r]) => `<option value="${k}" ${k === planRule ? 'selected' : ''}>${r.name}</option>`).join('')}
        </select>
      </label>
      <p class="note" id="rule-note">${rule.note}</p>
      <div id="plan-summary"></div>
      <p><button class="btn ghost" id="plan-reset" type="button">予算を全国平均に戻す</button></p>
    </div>
    <div class="panel">
      <h3>ルールの目安（収入 ${fmtYen(planIncome)} の場合）</h3>
      <div id="rule-targets"></div>
      <p class="note">「生活必需」には食料・住居・光熱水道・家具家事・被服・保健医療・交通通信・教育を、「楽しみ」には教養娯楽を数えています。「その他」は半分ずつ分けています。</p>
    </div>
  </div>
  <div class="panel">
    <h3>費目ごとの月予算</h3>
    <table class="tbl">
      <thead><tr><th>費目</th><th>全国平均 / 月</th><th>わが家の予算 / 月</th><th>平均との差</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="note">予算の合計が収入を超えると、赤字として警告が出ます。まずは全国平均から始め、1〜2か月実績を見て調整するのが無理のない進め方です。</p>
  </div>`;
}

function paintPlanSummary() {
  const s = summarisePlan(planIncome, planBudgets);
  const rule = PLAN_RULES[planRule];
  const el = document.getElementById('plan-summary');
  if (!el) return;
  el.innerHTML = `<div class="stat-grid two">
    ${statCard('予算の合計', fmtYen(s.total), `全国平均 ${fmtYen(s.nationalSpending)} との差 ${s.total >= s.nationalSpending ? '+' : '−'}${fmtYen(Math.abs(s.total - s.nationalSpending))}`)}
    ${statCard('残り（貯蓄に回せる額）', fmtYen(s.savings), `貯蓄率 ${(s.savingsRate * 100).toFixed(1)}%`)}
    ${statCard('生活必需', fmtYen(s.needs), `収入の ${(s.needsShare * 100).toFixed(1)}%`)}
    ${statCard('楽しみ', fmtYen(s.wants), `収入の ${(s.wantsShare * 100).toFixed(1)}%`)}
  </div>
  ${s.over ? '<p class="alert">予算の合計が収入を超えています。費目を見直すか、収入の数字を確認してください。</p>' : `<p class="ok">この予算なら毎月 ${fmtYen(s.savings)} を貯蓄に回せます。勤労者世帯の平均黒字は ${fmtYen(s.nationalSurplus)} です。</p>`}
  <div class="meter"><div class="meter-needs" style="width:${Math.min(100, s.needsShare * 100)}%"></div><div class="meter-wants" style="width:${Math.min(100 - s.needsShare * 100, s.wantsShare * 100)}%"></div></div>
  <p class="note meter-legend"><i class="sw needs"></i>生活必需 ${(s.needsShare * 100).toFixed(1)}%　<i class="sw wants"></i>楽しみ ${(s.wantsShare * 100).toFixed(1)}%　<i class="sw save"></i>貯蓄 ${(s.savingsRate * 100).toFixed(1)}%</p>`;
  const targets = document.getElementById('rule-targets');
  if (targets) {
    const parts = rule.name.replace(' ルール', '').split('・');
    targets.innerHTML = `<table class="tbl"><tbody>
      <tr><td>生活必需 ${parts[0]}%</td><td class="num">${fmtYen(planIncome * rule.needs)}</td><td class="num">いま ${fmtYen(s.needs)}</td></tr>
      <tr><td>楽しみ ${parts[1]}%</td><td class="num">${fmtYen(planIncome * rule.wants)}</td><td class="num">いま ${fmtYen(s.wants)}</td></tr>
      <tr><td>貯蓄 ${parts[2]}%</td><td class="num">${fmtYen(planIncome * rule.saving)}</td><td class="num">いま ${fmtYen(s.savings)}</td></tr>
    </tbody></table>`;
  }
}

function bindPlanner() {
  document.getElementById('plan-income').addEventListener('input', (e) => {
    planIncome = Number(e.target.value) || 0;
    paintPlanSummary();
  });
  document.getElementById('plan-rule').addEventListener('change', (e) => {
    planRule = e.target.value;
    document.getElementById('rule-note').textContent = PLAN_RULES[planRule].note;
    paintPlanSummary();
  });
  document.querySelectorAll('[data-budget]').forEach((input) => {
    input.addEventListener('input', () => {
      planBudgets[input.dataset.budget] = Number(input.value) || 0;
      paintPlanSummary();
    });
  });
  document.getElementById('plan-reset').addEventListener('click', () => {
    planBudgets = startingBudgets();
    go();
  });
  paintPlanSummary();
}

// --- 03 Categories -------------------------------------------------------
function viewCategories() {
  const sorted = [...HOUSEHOLD_AVG.lines].sort((a, b) => {
    if (catOrder === 'name') return a.ja.localeCompare(b.ja, 'ja');
    return b.yen - a.yen;
  });
  const rows = sorted.map((l) => `<tr>
    <td>${l.ja} <span class="en">${l.en}</span><div class="cell-note">${l.detail}</div></td>
    <td class="num">${fmtYen(l.yen)}</td>
    <td class="num">${fmtPct(l.yen, HOUSEHOLD_AVG.monthlySpending)}</td>
    <td class="num">${fmtYen(l.yen * 12)}</td>
    <td class="num">${l.yoy > 0 ? '+' : ''}${l.yoy}%</td>
  </tr>`).join('');
  const ageRows = SPENDING_BY_AGE.map((r) => `<tr>
    <td>${r.band}</td><td class="num">${r.size}人</td><td class="num">${r.headAge}歳</td>
    <td class="num">${r.ownHomePct}%</td><td class="num">${fmtYen(r.monthlySpending)}</td>
  </tr>`).join('');
  const workerRows = WORKER_BY_AGE.map((r) => `<tr>
    <td>${r.band}</td><td class="num">${fmtYen(r.income)}</td><td class="num">${fmtYen(r.disposable)}</td>
    <td class="num">${fmtYen(r.spending)}</td><td class="num">${fmtYen(r.surplus)}</td><td class="num">${r.propensity}%</td>
  </tr>`).join('');
  return `${pageHead('03', '支出の内訳', 'Spending breakdown', '二人以上の世帯、2025年月平均。10大費目の合計は消費支出 314,001円とちょうど一致します。')}
  <div class="panel">
    <h3>10大費目 — 月平均</h3>
    ${barList(HOUSEHOLD_AVG.lines.map((l) => ({ label: l.ja, yen: l.yen })), '月平均・円')}
    <p>
      <label class="field inline">並べ替え
        <select id="cat-order">
          <option value="amount" ${catOrder === 'amount' ? 'selected' : ''}>金額の多い順</option>
          <option value="name" ${catOrder === 'name' ? 'selected' : ''}>費目名（あいうえお順）</option>
        </select>
      </label>
    </p>
    <table class="tbl">
      <thead><tr><th>費目</th><th>月平均</th><th>割合</th><th>年換算（月×12）</th><th>前年比（名目）</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td>消費支出 合計</td><td class="num">${fmtYen(HOUSEHOLD_AVG.monthlySpending)}</td><td class="num">100.0%</td><td class="num">${fmtYen(HOUSEHOLD_AVG.monthlySpending * 12)}</td><td class="num">+${HOUSEHOLD_AVG.spendingYoy}%</td></tr></tfoot>
    </table>
    <p class="note">「住居」18,678円が少ないのは、持ち家率 87.3% の平均だからです。賃貸の家庭にはそのまま当てはまりません。住宅ローンの返済は、家計調査では消費支出ではなく黒字の内訳として整理されています。</p>
  </div>
  <div class="cols-2">
    <div class="panel">
      <h3>世帯主の年齢で比べる</h3>
      <table class="tbl"><thead><tr><th>年齢</th><th>世帯人員</th><th>世帯主</th><th>持ち家率</th><th>消費支出 / 月</th></tr></thead><tbody>${ageRows}</tbody></table>
      <p class="note">子育て世代は人数が多く、支出も多くなります。40〜49歳は 348,607円、50〜59歳は 367,643円です。</p>
    </div>
    <div class="panel">
      <h3>勤労者世帯の収支（子育て世代）</h3>
      <table class="tbl"><thead><tr><th>年齢</th><th>実収入</th><th>可処分所得</th><th>消費支出</th><th>黒字</th><th>消費性向</th></tr></thead><tbody>${workerRows}</tbody></table>
      <p class="note">共働きを含む平均で、世帯主一人の収入ではありません。40歳未満の黒字は月 240,321円、40〜49歳は 225,111円です。</p>
    </div>
  </div>
  <div class="panel">
    <h3>単身世帯の目安</h3>
    <p class="big">単身世帯の消費支出は月平均 <strong>${fmtYen(SINGLE_HOME.monthlySpending)}</strong>（2025年）。二人以上の世帯の ${fmtPct(SINGLE_HOME.monthlySpending, HOUSEHOLD_AVG.monthlySpending)} にあたります。</p>
  </div>`;
}

function bindCategories() {
  document.getElementById('cat-order').addEventListener('change', (e) => {
    catOrder = e.target.value;
    go();
  });
}

// --- 04 Ledger -----------------------------------------------------------
function viewLedger() {
  const t = summariseLedger(ledgerRows);
  const lines = HOUSEHOLD_AVG.lines;
  const shown = ledgerFilter === 'all'
    ? ledgerRows
    : ledgerRows.filter((r) => r.key === ledgerFilter || (ledgerFilter === 'in' && r.kind === 'in'));
  const rows = [...shown].sort((a, b) => b.date.localeCompare(a.date)).map((r) => {
    const name = r.kind === 'in' ? '収入' : (lines.find((l) => l.key === r.key)?.ja || r.key);
    return `<tr>
      <td>${esc(r.date)}</td><td>${esc(name)}</td><td>${esc(r.memo)}</td>
      <td class="num ${r.kind === 'in' ? 'income' : 'expense'}">${r.kind === 'in' ? '+' : '−'}${fmtYen(r.amount)}</td>
      <td><button class="mini" data-del="${r.id}" type="button">削除</button></td>
    </tr>`;
  }).join('');
  const options = ['all', ...lines.map((l) => l.key), 'in'].map((id) => {
    const label = id === 'all' ? 'すべて' : id === 'in' ? '収入のみ' : lines.find((l) => l.key === id).ja;
    return `<option value="${id}" ${ledgerFilter === id ? 'selected' : ''}>${label}</option>`;
  }).join('');
  return `${pageHead('04', '家計簿', 'Ledger', '記録はこのブラウザの中だけに保存されます。サンプル行から始め、自分の支出に置き換えてください。')}
  <div class="stat-grid">
    ${statCard('収入（記録の合計）', fmtYen(t.income), `${ledgerRows.filter((r) => r.kind === 'in').length}件`)}
    ${statCard('支出（記録の合計）', fmtYen(t.spending), `${ledgerRows.filter((r) => r.kind !== 'in').length}件`)}
    ${statCard('残り', fmtYen(t.balance), t.balance >= 0 ? '黒字です' : '赤字です — 費目を見直しましょう')}
    ${statCard('全国平均との差（支出）', `${t.spending >= HOUSEHOLD_AVG.monthlySpending ? '+' : '−'}${fmtYen(Math.abs(t.spending - HOUSEHOLD_AVG.monthlySpending))}`, `全国平均 ${fmtYen(HOUSEHOLD_AVG.monthlySpending)} / 月`)}
  </div>
  <div class="cols-2">
    <div class="panel">
      <h3>記録を追加する</h3>
      <form id="ledger-form">
        <label class="field">日付 <input name="date" type="date" value="2026-11-26" required></label>
        <label class="field">種類
          <select name="kind"><option value="out">支出</option><option value="in">収入</option></select>
        </label>
        <label class="field">費目
          <select name="key">${lines.map((l) => `<option value="${l.key}">${l.ja}</option>`).join('')}<option value="income">収入</option></select>
        </label>
        <label class="field">内容 <input name="memo" type="text" maxlength="60" placeholder="例：週のまとめ買い" required></label>
        <label class="field">金額（円） <input name="amount" type="number" min="1" step="1" placeholder="10000" required></label>
        <button class="btn" type="submit">追加する</button>
      </form>
      <p class="note">追加した記録はすぐ下の表と、トップのサマリーに反映されます。</p>
    </div>
    <div class="panel">
      <h3>費目ごとの支出（記録から）</h3>
      ${barList(lines.map((l) => ({ label: l.ja, yen: t.byKey[l.key] || 0 })), '記録の合計・円')}
      <p class="note">記録が少ない費目は棒が短くなります。1か月分そろうと、全国平均との比較が意味を持ちます。</p>
    </div>
  </div>
  <div class="panel">
    <h3>記録の一覧</h3>
    <p><label class="field inline">費目で絞る <select id="ledger-filter">${options}</select></label>
    <button class="btn ghost" id="ledger-back" type="button">サンプルに戻す</button></p>
    <table class="tbl"><thead><tr><th>日付</th><th>費目</th><th>内容</th><th>金額</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5">この費目の記録はまだありません。</td></tr>'}</tbody></table>
    <p class="note">サンプル行はすべて削除・書き換えできます。ブラウザのデータを消すとサンプルに戻ります。</p>
  </div>`;
}

function bindLedger() {
  document.getElementById('ledger-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const kind = String(f.get('kind'));
    ledgerRows = addRow(ledgerRows, {
      date: String(f.get('date')),
      key: kind === 'in' ? 'income' : String(f.get('key')),
      memo: String(f.get('memo')),
      amount: Number(f.get('amount')) || 0,
      kind,
    });
    keepLedger(ledgerRows);
    go();
  });
  document.getElementById('ledger-filter').addEventListener('change', (e) => {
    ledgerFilter = e.target.value;
    go();
  });
  document.getElementById('ledger-back').addEventListener('click', () => {
    ledgerRows = dropLedger();
    go();
  });
  document.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ledgerRows = removeRow(ledgerRows, btn.dataset.del);
      keepLedger(ledgerRows);
      go();
    });
  });
}

// --- 05 Savings ----------------------------------------------------------
function viewSavings() {
  const cards = goals.map((g, i) => {
    const frac = goalFraction(g.saved, g.target);
    const months = monthsLeft(g.target, g.saved, g.monthly);
    const monthsText = months === Infinity
      ? '毎月の積立額を入れると、達成までの月数が出ます'
      : months === 0 ? 'すでに達成しています' : `あと ${months} か月で達成（月 ${fmtYen(g.monthly)} の場合）`;
    return `<div class="panel goal">
      <h3>${esc(g.ja)}</h3>
      <div class="meter big"><div class="meter-save" style="width:${(frac * 100).toFixed(1)}%"></div></div>
      <p class="big">${fmtYen(g.saved)} / ${fmtYen(g.target)}（${(frac * 100).toFixed(1)}%）</p>
      <label class="field">いま貯まっている額（円） <input type="number" min="0" step="1000" value="${g.saved}" data-goal="${i}" data-field="saved"></label>
      <label class="field">毎月の積立額（円） <input type="number" min="0" step="1000" value="${g.monthly}" data-goal="${i}" data-field="monthly"></label>
      <p class="note">${monthsText}</p>
    </div>`;
  }).join('');
  return `${pageHead('05', '貯蓄の目標', 'Savings goals', '目標を金額で決め、毎月の積立額から達成までの月数を出します。まず急な出費に備える資金を確保してから、余裕資金の範囲で投資を検討するのが一般的な順番です。')}
  <div class="goal-grid">${cards}</div>
  <div class="cols-2">
    <div class="panel">
      <h3>積立の計算機</h3>
      <p>毎月いくら積み立てると、1年でいくら貯まるか。</p>
      <label class="field">毎月の積立額（円） <input id="save-monthly" type="number" min="0" step="1000" value="30000"></label>
      <div id="save-out" class="answer"></div>
      <p class="note">勤労者世帯の平均黒字は月 ${fmtYen(WORKER_HOME.surplus)} です。そのうち ${fmtYen(30000)} を積み立てると、1年で ${fmtYen(360000)} になります。</p>
    </div>
    <div class="panel">
      <h3>新NISAの枠（金融庁）</h3>
      <table class="tbl"><tbody>
        <tr><td>つみたて投資枠</td><td class="num">年間 ${fmtYen(NISA_RULES.tsumitatePerYear)}</td></tr>
        <tr><td>成長投資枠</td><td class="num">年間 ${fmtYen(NISA_RULES.growthPerYear)}</td></tr>
        <tr><td>併用した場合</td><td class="num">年間最大 ${fmtYen(NISA_RULES.combinedPerYear)}</td></tr>
        <tr><td>非課税保有限度額（生涯）</td><td class="num">最大 ${fmtYen(NISA_RULES.lifetimeLimit)}</td></tr>
      </tbody></table>
      <p class="note">投資には元本を割り込むリスクがあります。生活費の見直しで生まれた黒字は、まず急な出費に備える貯蓄を確保してから、余裕資金の範囲で検討する方法があります。商品の選び方や金額は、金融機関の窓口や専門家に相談してください。</p>
      <h3>ふるさと納税のしくみ（総務省）</h3>
      <p>控除の上限額の範囲内で寄附をした場合、自己負担は <strong>${fmtYen(FURUSATO_RULES.outOfPocket)}</strong> です。給与所得者で寄附先が ${FURUSATO_RULES.oneStopBodies} 団体以内のときは、ワンストップ特例制度を使えます。上限額は収入や家族構成で変わります。</p>
    </div>
  </div>`;
}

function bindSavings() {
  // Update the goal card in place so the input keeps focus.
  document.querySelectorAll('[data-goal]').forEach((input) => {
    input.addEventListener('input', () => {
      const i = Number(input.dataset.goal);
      goals[i][input.dataset.field] = Number(input.value) || 0;
      const g = goals[i];
      const card = input.closest('.goal');
      const frac = goalFraction(g.saved, g.target);
      const months = monthsLeft(g.target, g.saved, g.monthly);
      card.querySelector('.meter-save').style.width = `${(frac * 100).toFixed(1)}%`;
      card.querySelector('.big').innerHTML = `${fmtYen(g.saved)} / ${fmtYen(g.target)}（${(frac * 100).toFixed(1)}%）`;
      card.querySelector('.note').textContent = months === Infinity
        ? '毎月の積立額を入れると、達成までの月数が出ます'
        : months === 0 ? 'すでに達成しています' : `あと ${months} か月で達成（月 ${fmtYen(g.monthly)} の場合）`;
    });
  });
  const monthly = document.getElementById('save-monthly');
  const out = document.getElementById('save-out');
  const show = () => {
    const m = Number(monthly.value) || 0;
    out.innerHTML = `<p class="big">1年で <strong>${fmtYen(m * 12)}</strong>、5年で <strong>${fmtYen(m * 60)}</strong>、10年で <strong>${fmtYen(m * 120)}</strong></p><p>毎月 ${fmtYen(5000)} の見直しだけでも、1年で ${fmtYen(60000)} になります。</p>`;
  };
  monthly.addEventListener('input', show);
  show();
}

// --- 06 Seasons ----------------------------------------------------------
function viewSeasons() {
  const colRows = SEASON.months.map((m) => ({ month: m.month, yen: m.yen }));
  return `${pageHead('06', '一年の波', 'Through the year', '家計調査の2025年平均では、12月が最も多く、2月が最も少なくなっています。年末の出費に備えて、月々の積み立てを。')}
  <div class="panel">
    <h3>月別 消費支出（2025年・抜粋）</h3>
    ${columnChart(colRows, SEASON.average, '年平均')}
    <table class="tbl"><thead><tr><th>月</th><th>消費支出</th><th>年平均との差</th><th>備考</th></tr></thead><tbody>
      ${SEASON.months.map((m) => `<tr><td>${m.month}</td><td class="num">${fmtYen(m.yen)}</td><td class="num">${m.yen >= SEASON.average ? '+' : '−'}${fmtYen(Math.abs(m.yen - SEASON.average))}</td><td>${m.why}</td></tr>`).join('')}
    </tbody></table>
    <p class="note">12月（${fmtYen(351522)}）と2月（${fmtYen(290511)}）の差は約 ${fmtYen(SEASON.decMinusFeb)} です。12月は年平均より約 ${fmtYen(SEASON.decOverAverage)} 多く、帰省や年末の出費が重なります。月によって出費にこれだけの波があるため、特別費は月々少しずつ積み立てておくと、12月に貯金が消えるのを防げます。</p>
  </div>
  <div class="panel">
    <h3>特別費の積み立て目安</h3>
    <p>12月の上振れ分 ${fmtYen(SEASON.decOverAverage)} を12か月で割ると、月あたり約 <strong>${fmtYen(Math.round(SEASON.decOverAverage / 12))}</strong> です。この分を毎月よけておくと、年末の出費に慌てにくくなります。3月も年平均より約 ${fmtYen(339232 - 314001)} 多い月です。</p>
    <p><a class="btn" href="#/savings">貯蓄の目標で積立額を決める →</a></p>
  </div>`;
}

// --- 07 Tips -------------------------------------------------------------
function viewTips() {
  const items = REVIEW_STEPS.map((s) => `<li>
    <label><input type="checkbox" data-step="${s.id}" ${doneSteps.includes(s.id) ? 'checked' : ''}> <strong>${s.ja}</strong><span class="cell-note">${s.hint}</span></label>
  </li>`).join('');
  const subRows = subs.map((s) => `<tr><td>${esc(s.name)}</td><td class="num">${fmtYen(s.yen)} / 月</td><td><button class="mini" data-sub-del="${s.id}" type="button">削除</button></td></tr>`).join('');
  const subMonthly = subs.reduce((a, s) => a + (Number(s.yen) || 0), 0);
  const helpRows = HELP_LINES.map((h) => `<tr><td>${h.name}</td><td>${h.what}</td><td class="num">${h.tel}</td></tr>`).join('');
  return `${pageHead('07', '見直しのコツ', 'Save smarter', '固定費は一度見直せば効果が毎月続きます。変動費より先に、固定費から整えるのが長続きのコツです。')}
  <div class="cols-2">
    <div class="panel">
      <h3>固定費の見直しチェック（${doneSteps.length} / ${REVIEW_STEPS.length} 完了）</h3>
      <ul class="checklist">${items}</ul>
      <p class="note">チェックはこのブラウザに保存されます。まずは明細を並べるところから。</p>
      <h3>固定費の目安（2025年・二人以上の世帯）</h3>
      <table class="tbl"><tbody>
        <tr><td>電気代</td><td class="num">${fmtYen(FIXED_REFS.electricity)} / 月</td></tr>
        <tr><td>ガス代</td><td class="num">${fmtYen(FIXED_REFS.gas)} / 月</td></tr>
        <tr><td>通信費</td><td class="num">${fmtYen(FIXED_REFS.communication)} / 月</td></tr>
        <tr><td>電気・ガス・通信の合計</td><td class="num">${fmtYen(FIXED_REFS.electricity + FIXED_REFS.gas + FIXED_REFS.communication)} / 月</td></tr>
      </tbody></table>
      <p class="note">電気代は前年より名目で1割増えています。料金プランは頻繁に変わるため、比べるときは月額だけでなく手数料や契約期間の条件も含めて、申し込む前に公式ページで確認してください。</p>
    </div>
    <div class="panel">
      <h3>サブスクリプション棚卸し</h3>
      <p>使っていないもの、家族で重なっているものがないか、書き出してみましょう。</p>
      <form id="sub-form">
        <label class="field">サービス名 <input name="name" type="text" maxlength="40" placeholder="例：動画配信 B" required></label>
        <label class="field">月額（円） <input name="yen" type="number" min="0" step="1" placeholder="1000" required></label>
        <button class="btn" type="submit">追加する</button>
      </form>
      <table class="tbl"><thead><tr><th>サービス</th><th>月額</th><th></th></tr></thead><tbody>${subRows || '<tr><td colspan="3">まだありません。</td></tr>'}</tbody>
      <tfoot><tr><td>合計</td><td class="num">${fmtYen(subMonthly)} / 月</td><td class="num">年 ${fmtYen(subMonthly * 12)}</td></tr></tfoot></table>
      <p class="note">月 ${fmtYen(subMonthly)} のサブスクは、1年で ${fmtYen(subMonthly * 12)} です。1件やめるだけで、その分が貯蓄に回ります。</p>
    </div>
  </div>
  <div class="panel">
    <h3>家計に困ったときの相談先</h3>
    <table class="tbl"><tbody>${helpRows}</tbody></table>
    <p class="note">支出を見直しても生活が苦しいときや、借金の返済が難しいときは、早めに相談してください。受付時間は公式サイトで確認してください。</p>
  </div>`;
}

function bindTips() {
  document.querySelectorAll('[data-step]').forEach((box) => {
    box.addEventListener('change', () => {
      doneSteps = box.checked
        ? [...new Set([...doneSteps, box.dataset.step])]
        : doneSteps.filter((id) => id !== box.dataset.step);
      keepDoneSteps(doneSteps);
      go();
    });
  });
  document.getElementById('sub-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    subs = [...subs, { id: freshId('sub'), name: String(f.get('name')), yen: Number(f.get('yen')) || 0 }];
    keepSubs(subs);
    go();
  });
  document.querySelectorAll('[data-sub-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subs = subs.filter((s) => s.id !== btn.dataset.subDel);
      keepSubs(subs);
      go();
    });
  });
}

// --- 08 Sources ----------------------------------------------------------
function viewSources() {
  const rows = SOURCE_LIST.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.date)}</td><td>${esc(s.covers)}</td></tr>`).join('');
  return `${pageHead('08', '出典と方法', 'Sources & methods', 'このサイトの数字はすべて公的統計と公式の制度説明から転記したものです。計算値は「当サイトの計算」と明記しています。')}
  <div class="panel">
    <h3>出典一覧</h3>
    <table class="tbl"><thead><tr><th>出典</th><th>公表日</th><th>使った数字</th></tr></thead><tbody>${rows}</tbody></table>
  </div>
  <div class="panel">
    <h3>方法と注意点</h3>
    <ul class="notes">
      <li>消費支出と10大費目は、総務省統計局「家計調査報告（家計収支編）2025年平均結果の概要」（2026年2月6日公表）の、二人以上の世帯の月平均です。10費目の合計は消費支出 314,001円とちょうど一致することを確認しています。</li>
      <li>勤労者世帯の可処分所得 532,408円は公表値です：実収入 653,901円から非消費支出 121,493円を引いた値で、公表の黒字 186,111円（532,408円 − 346,297円）と一致します。</li>
      <li>年換算は月平均 × 12 の当サイトの計算です。月別の支出は、年報で示された月の値を抜粋しています。</li>
      <li>「住居」が少ないのは持ち家率 87.3% の平均だからです。住宅ローンの返済は、家計調査では消費支出ではなく黒字の内訳として整理されています。</li>
      <li>平均はあくまで平均です。世帯人員、年齢、持ち家か賃貸か、住む地域、収入によって大きく変わります。比べるときは、平均より多いか少ないかよりも、毎月の黒字が確保できているかを見てください。</li>
      <li>このサイトは一般的な情報提供であり、個別の家計への助言ではありません。制度の金額や条件は変わるため、申し込む前に各機関の公式ページで確認してください。</li>
    </ul>
  </div>
  <div class="panel">
    <h3>このサイトについて</h3>
    <p>家計コンパス（Household Compass）は、make.fun の懸賞「Make the best household budget site」のために作られた、オフラインで動く家計サイトです。データはすべてこのサイトのファイルの中にあり、ネットワークへの通信は一切ありません。記録はお使いのブラウザの中だけに保存されます。</p>
  </div>`;
}

// --- Router ---------------------------------------------------------------
const PAGES = {
  overview: ['01', '月度收支', 'Overview', viewOverview, bindOverview],
  planner: ['02', '予算プラン', 'Budget planner', viewPlanner, bindPlanner],
  categories: ['03', '支出の内訳', 'Spending breakdown', viewCategories, bindCategories],
  ledger: ['04', '家計簿', 'Ledger', viewLedger, bindLedger],
  savings: ['05', '貯蓄の目標', 'Savings goals', viewSavings, bindSavings],
  seasons: ['06', '一年の波', 'Through the year', viewSeasons, null],
  tips: ['07', '見直しのコツ', 'Save smarter', viewTips, bindTips],
  sources: ['08', '出典と方法', 'Sources & methods', viewSources, null],
};

function currentPage() {
  const hash = location.hash.replace(/^#\/?/, '');
  return PAGES[hash] ? hash : 'overview';
}

function go() {
  const id = currentPage();
  const [, , , render, bind] = PAGES[id];
  SIDE_NAV.querySelectorAll('a').forEach((a) => {
    a.classList.toggle('active', a.dataset.page === id);
  });
  MOUNT.innerHTML = render();
  if (bind) bind();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', go);
go();
