// 家計コンパス — calc.js
//
// The maths behind the planner, the ledger and the savings pages.
// Pure functions over the figures in figures.js: no DOM, no storage,
// so every result here can be checked by hand against the survey.

const PLAN_RULES = {
  '50-30-20': {
    name: '50・30・20 ルール',
    needs: 0.5,
    wants: 0.3,
    saving: 0.2,
    note: '生活必需 50%、楽しみ 30%、貯蓄 20% が目安。食費や住居費の高い世帯では、まず生活必需の内訳から見直します。',
  },
  '60-20-20': {
    name: '60・20・20 ルール',
    needs: 0.6,
    wants: 0.2,
    saving: 0.2,
    note: '生活必需 60%、楽しみ 20%、貯蓄 20%。家賃や教育費が重い世帯の出発点として使いやすい配分です。',
  },
  '70-10-20': {
    name: '70・10・20 ルール',
    needs: 0.7,
    wants: 0.1,
    saving: 0.2,
    note: '生活必需 70%、楽しみ 10%、貯蓄 20%。収入に対して支出が大きいときの、立て直しの配分です。',
  },
};

// Which lines count as "needs" and which as "wants". The "other"
// line is split half and half, because it mixes both.
const NEEDS_KEYS = ['food', 'housing', 'utilities', 'furniture', 'clothing', 'medical', 'transport', 'education'];
const WANTS_KEYS = ['recreation'];

function startingBudgets() {
  const out = {};
  for (const line of HOUSEHOLD_AVG.lines) out[line.key] = line.yen;
  return out;
}

// Summarise a plan: income, per-line budgets, rule shares, savings.
function summarisePlan(income, budgets) {
  let total = 0;
  let needs = 0;
  let wants = 0;
  for (const line of HOUSEHOLD_AVG.lines) {
    const b = Math.max(Number(budgets[line.key]) || 0, 0);
    total += b;
    if (NEEDS_KEYS.includes(line.key)) needs += b;
    else if (WANTS_KEYS.includes(line.key)) wants += b;
    else if (line.key === 'other') { needs += b / 2; wants += b / 2; }
  }
  const savings = income - total;
  return {
    total,
    needs: Math.round(needs),
    wants: Math.round(wants),
    savings,
    savingsRate: income > 0 ? savings / income : 0,
    needsShare: income > 0 ? needs / income : 0,
    wantsShare: income > 0 ? wants / income : 0,
    over: total > income,
    nationalSpending: HOUSEHOLD_AVG.monthlySpending,
    nationalSurplus: WORKER_HOME.surplus,
  };
}

// Totals for a set of ledger rows: income in, spending out, balance,
// and spending broken down by category key.
function summariseLedger(rows) {
  let income = 0;
  let spending = 0;
  const byKey = {};
  for (const row of rows) {
    const amount = Math.max(Number(row.amount) || 0, 0);
    if (row.kind === 'in') {
      income += amount;
    } else {
      spending += amount;
      byKey[row.key] = (byKey[row.key] || 0) + amount;
    }
  }
  return { income, spending, balance: income - spending, byKey };
}

function addRow(rows, row) {
  return [...rows, { ...row, id: freshId('row') }];
}

function removeRow(rows, id) {
  return rows.filter((r) => r.id !== id);
}

// Savings goal: fraction reached (capped at 1), and whole months left
// at the current monthly contribution. Infinity means "never at this
// rate" — the page says so in words instead of showing a number.
function goalFraction(saved, target) {
  if (!target || target <= 0) return 0;
  return Math.min(Math.max(saved / target, 0), 1);
}

function monthsLeft(target, saved, monthly) {
  const rest = target - saved;
  if (rest <= 0) return 0;
  if (!monthly || monthly <= 0) return Infinity;
  return Math.ceil(rest / monthly);
}
