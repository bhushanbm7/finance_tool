import { emiSchedule } from "../calc.js";
import { formatCurrency } from "../transactions.js";
import { renderDoughnutChart } from "../charts.js";
import { throttle } from "../ui.js";

export function createEmiPage(el) {
  el.innerHTML = `
    <section class="card">
      <h2>EMI Calculator</h2>
      <div class="muted tiny">Compute your EMI, total interest, and a month-by-month amortization schedule.</div>
    </section>

    <section class="grid-2">
      <section class="card">
        <h2>Inputs</h2>
        <form class="grid" id="emiForm">
          <label class="field">
            <span>Loan amount</span>
            <input id="emiPrincipal" type="number" min="0" step="1000" inputmode="numeric" value="500000" />
          </label>
          <label class="field">
            <span>Interest rate (annual %)</span>
            <input id="emiRate" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="9" />
          </label>
          <label class="field">
            <span>Tenure (years)</span>
            <input id="emiYears" type="number" min="0" max="40" step="0.5" inputmode="decimal" value="10" />
          </label>
        </form>
      </section>

      <section class="card">
        <h2>Results</h2>
        <div class="totals" id="emiTotals"></div>
        <div class="muted tiny">Numbers update in real time as you type.</div>
      </section>
    </section>

    <section class="grid-2">
      <section class="card chart-card">
        <div class="row row-space">
          <h2>Breakdown</h2>
          <span class="pill tiny">Principal vs Interest</span>
        </div>
        <div class="chart-wrap"><canvas id="emiBreakdown"></canvas></div>
      </section>

      <section class="card">
        <div class="row row-space">
          <div>
            <h2>Amortization</h2>
            <div class="muted tiny">Showing first 120 rows (for performance).</div>
          </div>
        </div>
        <div style="overflow:auto">
          <table class="table" id="emiTable"></table>
        </div>
      </section>
    </section>

    <section class="card">
      <h2>Formula & FAQ</h2>
      <div class="grid">
        <div>
          <div class="label">Formula used</div>
          <div class="muted">
            EMI is calculated with the standard reducing-balance formula:
            <ul>
              <li>Monthly rate: r = (annual_rate / 100) / 12</li>
              <li>Number of months: n = years × 12</li>
              <li>EMI: EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)</li>
            </ul>
            If r = 0, then EMI = P / n.
          </div>
        </div>
        <div class="divider"></div>
        <div>
          <div class="label">FAQ</div>
          <div class="muted">
            <div><strong>Why does interest start high?</strong> Interest is calculated on the outstanding balance, which is highest at the start.</div>
            <div style="margin-top:8px">
              <strong>Why do totals differ slightly from a bank?</strong> Banks may round EMI/interest differently and may include fees or insurance.
            </div>
            <div style="margin-top:8px">
              <strong>What does the amortization table show?</strong> Month-by-month split of EMI into principal + interest, and the remaining balance.
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  const emiPrincipal = el.querySelector("#emiPrincipal");
  const emiRate = el.querySelector("#emiRate");
  const emiYears = el.querySelector("#emiYears");
  const emiTotals = el.querySelector("#emiTotals");
  const emiBreakdown = el.querySelector("#emiBreakdown");
  const emiTable = el.querySelector("#emiTable");

  function render() {
    const principal = Number(emiPrincipal.value) || 0;
    const rate = Number(emiRate.value) || 0;
    const years = Number(emiYears.value) || 0;

    const res = emiSchedule({ principal, annualRatePct: rate, years });

    emiTotals.innerHTML = `
      <div class="total">
        <div class="label">EMI</div>
        <div class="value value-expense">${formatCurrency(res.emi)}</div>
      </div>
      <div class="total">
        <div class="label">Total payment</div>
        <div class="value">${formatCurrency(res.totalPayment)}</div>
      </div>
      <div class="total">
        <div class="label">Total interest</div>
        <div class="value value-expense">${formatCurrency(res.totalInterest)}</div>
      </div>
    `;

    renderDoughnutChart("emiBreakdown", emiBreakdown, {
      labels: ["Principal", "Interest"],
      data: [principal, res.totalInterest],
      colors: ["rgba(34, 197, 94, 0.7)", "rgba(251, 113, 133, 0.75)"],
    });

    const rows = res.rows.slice(0, 120);
    emiTable.innerHTML = `
      <thead>
        <tr>
          <th>Month</th>
          <th>EMI</th>
          <th>Principal</th>
          <th>Interest</th>
          <th>Balance</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r) => `
            <tr>
              <td>${r.month}</td>
              <td>${formatCurrency(r.emi)}</td>
              <td>${formatCurrency(r.principal)}</td>
              <td>${formatCurrency(r.interest)}</td>
              <td>${formatCurrency(r.balance)}</td>
            </tr>
          `,
          )
          .join("")}
      </tbody>
    `;
  }

  const onInput = throttle(render, 60);
  emiPrincipal.addEventListener("input", onInput);
  emiRate.addEventListener("input", onInput);
  emiYears.addEventListener("input", onInput);

  render();

  return { render, destroy() {} };
}

