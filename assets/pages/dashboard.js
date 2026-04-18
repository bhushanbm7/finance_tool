import { formatCurrency, formatTimestamp, computeTotals } from "../transactions.js";
import { monthKeyFromISO, monthLabelFromKey, safeText } from "../ui.js";
import { destroyChart, renderDoughnutChart, renderLineChart } from "../charts.js";

function pickPalette(n) {
  const base = [
    "rgba(124, 58, 237, 0.85)",
    "rgba(34, 197, 94, 0.75)",
    "rgba(251, 113, 133, 0.75)",
    "rgba(59, 130, 246, 0.75)",
    "rgba(245, 158, 11, 0.75)",
    "rgba(14, 165, 233, 0.75)",
    "rgba(168, 85, 247, 0.75)",
    "rgba(236, 72, 153, 0.75)",
  ];
  const out = [];
  for (let i = 0; i < n; i++) out.push(base[i % base.length]);
  return out;
}

function groupByMonth(transactions) {
  const map = new Map();
  for (const tx of transactions) {
    const key = monthKeyFromISO(tx.created_at);
    if (!key) continue;
    const cur = map.get(key) || { income: 0, expense: 0 };
    const amt = Number(tx.amount) || 0;
    if (tx.type === "income") cur.income += amt;
    else cur.expense += amt;
    map.set(key, cur);
  }
  const keys = Array.from(map.keys()).sort();
  return keys.map((k) => ({ key: k, ...map.get(k) }));
}

function categoryBreakdownForMonth(transactions, monthKey) {
  const map = new Map();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = monthKeyFromISO(tx.created_at);
    if (key !== monthKey) continue;
    const cat = String(tx.category || "Uncategorized").trim() || "Uncategorized";
    map.set(cat, (map.get(cat) || 0) + (Number(tx.amount) || 0));
  }
  const entries = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  return entries;
}

export function createDashboardPage(el, app) {
  el.innerHTML = `
    <section class="card">
      <div class="row row-space">
        <div>
          <h2>Dashboard</h2>
          <div class="muted tiny">Monthly overview, category insights, and recent activity.</div>
        </div>
        <button class="btn btn-ghost" id="dashRefreshBtn" type="button">Refresh</button>
      </div>
    </section>

    <section class="grid-2">
      <section class="card">
        <h2>Summary</h2>
        <div class="totals" id="dashTotals"></div>
        <div class="muted tiny" id="dashMonthHint"></div>
      </section>

      <section class="card chart-card">
        <div class="row row-space">
          <h2>Income vs Expense</h2>
          <span class="pill tiny" id="trendRange">Last 6 months</span>
        </div>
        <div class="chart-wrap"><canvas id="trendChart"></canvas></div>
      </section>
    </section>

    <section class="grid-2">
      <section class="card chart-card">
        <div class="row row-space">
          <h2>Top Categories</h2>
          <span class="pill tiny" id="catMonthLabel"></span>
        </div>
        <div class="chart-wrap"><canvas id="categoryChart"></canvas></div>
        <div class="muted tiny" id="catEmptyHint" hidden>No expense categories yet for this month.</div>
      </section>

      <section class="card">
        <div class="row row-space">
          <div>
            <h2>Recent activity</h2>
            <div class="muted tiny">Latest 8 transactions</div>
          </div>
          <a class="btn btn-ghost" href="#/expenses">Go to Expenses</a>
        </div>
        <div class="list" id="recentList"></div>
        <div class="empty" id="recentEmpty" hidden>No transactions yet.</div>
      </section>
    </section>
  `;

  const dashRefreshBtn = el.querySelector("#dashRefreshBtn");
  const dashTotals = el.querySelector("#dashTotals");
  const dashMonthHint = el.querySelector("#dashMonthHint");
  const trendChart = el.querySelector("#trendChart");
  const categoryChart = el.querySelector("#categoryChart");
  const catMonthLabel = el.querySelector("#catMonthLabel");
  const catEmptyHint = el.querySelector("#catEmptyHint");
  const recentList = el.querySelector("#recentList");
  const recentEmpty = el.querySelector("#recentEmpty");

  dashRefreshBtn.addEventListener("click", () => app.refreshTransactions?.());

  function render() {
    const txs = app.getTransactions?.() || [];
    const { income, expense, balance } = computeTotals(txs);

    const nowKey = monthKeyFromISO(new Date().toISOString());
    const monthTxs = txs.filter((t) => monthKeyFromISO(t.created_at) === nowKey);
    const monthTotals = computeTotals(monthTxs);

    dashTotals.innerHTML = `
      <div class="total">
        <div class="label">Balance</div>
        <div class="value ${balance >= 0 ? "value-income" : "value-expense"}">${formatCurrency(balance)}</div>
      </div>
      <div class="total">
        <div class="label">Total Income</div>
        <div class="value value-income">${formatCurrency(income)}</div>
      </div>
      <div class="total">
        <div class="label">Total Expense</div>
        <div class="value value-expense">${formatCurrency(expense)}</div>
      </div>
    `;
    dashMonthHint.textContent = `This month: +${formatCurrency(monthTotals.income)} / -${formatCurrency(
      monthTotals.expense,
    )}`;

    const byMonth = groupByMonth(txs);
    const last6 = byMonth.slice(Math.max(0, byMonth.length - 6));
    renderLineChart(
      "trend",
      trendChart,
      {
        labels: last6.map((m) => monthLabelFromKey(m.key)),
        datasets: [
          {
            label: "Income",
            data: last6.map((m) => m.income),
            borderColor: "rgba(34, 197, 94, 0.95)",
            backgroundColor: "rgba(34, 197, 94, 0.18)",
            tension: 0.25,
            fill: true,
          },
          {
            label: "Expense",
            data: last6.map((m) => m.expense),
            borderColor: "rgba(251, 113, 133, 0.95)",
            backgroundColor: "rgba(251, 113, 133, 0.18)",
            tension: 0.25,
            fill: true,
          },
        ],
      },
      { plugins: { legend: { position: "bottom" } } },
    );

    const cats = categoryBreakdownForMonth(txs, nowKey);
    catMonthLabel.textContent = monthLabelFromKey(nowKey);
    catEmptyHint.hidden = cats.length !== 0;

    if (cats.length) {
      renderDoughnutChart("cats", categoryChart, {
        labels: cats.slice(0, 7).map(([k]) => k),
        data: cats.slice(0, 7).map(([, v]) => v),
        colors: pickPalette(Math.min(7, cats.length)),
      });
    } else {
      destroyChart("cats");
    }

    const recent = txs.slice(0, 8);
    recentList.innerHTML = "";
    recentEmpty.hidden = recent.length !== 0;
    for (const tx of recent) {
      const row = document.createElement("div");
      row.className = "tx";
      const amt = Number(tx.amount) || 0;
      const sign = tx.type === "expense" ? "-" : "+";
      const badgeClass = tx.type === "income" ? "badge-income" : "badge-expense";
      const badgeText = tx.type === "income" ? "INCOME" : "EXPENSE";
      const cat = String(tx.category || "Uncategorized").trim() || "Uncategorized";

      row.innerHTML = `
        <div class="tx-main">
          <div class="tx-top">
            <span class="badge ${badgeClass}">${badgeText}</span>
            <div class="tx-desc">${safeText(tx.description?.trim() ? tx.description.trim() : "(No description)")}</div>
            <span class="pill tiny">${safeText(cat)}</span>
            <div class="tx-amt">${sign}${formatCurrency(amt)}</div>
          </div>
          <div class="tx-meta">${safeText(formatTimestamp(tx.created_at))}</div>
        </div>
      `;
      recentList.append(row);
    }
  }

  const off = app.on?.("transactions:changed", render);
  const off2 = app.on?.("session:changed", render);

  render();

  return {
    render,
    destroy() {
      off?.();
      off2?.();
    },
  };
}

