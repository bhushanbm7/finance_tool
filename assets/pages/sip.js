import { sipProjection } from "../calc.js";
import { formatCurrency } from "../transactions.js";
import { renderLineChart } from "../charts.js";
import { throttle } from "../ui.js";

export function createSipPage(el) {
  el.innerHTML = `
    <section class="card">
      <h2>SIP Calculator</h2>
      <div class="muted tiny">Estimate future value for monthly investments with compounded returns.</div>
    </section>

    <section class="grid-2">
      <section class="card">
        <h2>Inputs</h2>
        <form class="grid" id="sipForm">
          <label class="field">
            <span>Monthly investment</span>
            <input id="sipMonthly" type="number" min="0" step="1" inputmode="numeric" value="5000" />
          </label>
          <label class="field">
            <span>Expected annual return (%)</span>
            <input id="sipRate" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="12" />
          </label>
          <label class="field">
            <span>Duration (years)</span>
            <input id="sipYears" type="number" min="0" max="60" step="0.5" inputmode="decimal" value="10" />
          </label>
        </form>
      </section>

      <section class="card">
        <h2>Results</h2>
        <div class="totals" id="sipTotals"></div>
        <div class="muted tiny">Numbers update in real time as you type.</div>
      </section>
    </section>

    <section class="card chart-card">
      <div class="row row-space">
        <h2>Growth chart</h2>
        <span class="pill tiny">Value vs Invested</span>
      </div>
      <div class="chart-wrap"><canvas id="sipChart"></canvas></div>
    </section>

    <section class="card">
      <h2>Formula & FAQ</h2>
      <div class="grid">
        <div>
          <div class="label">Formula used</div>
          <div class="muted">
            This calculator uses a simple monthly compounding model:
            <ul>
              <li>Monthly rate: r = (annual_rate / 100) / 12</li>
              <li>Each month: value = (value + monthly_investment) × (1 + r)</li>
            </ul>
          </div>
        </div>
        <div class="divider"></div>
        <div>
          <div class="label">FAQ</div>
          <div class="muted">
            <div><strong>Is this exact?</strong> No—returns aren’t constant in real markets. This is for estimation.</div>
            <div style="margin-top:8px">
              <strong>When is the investment added?</strong> We add the monthly investment, then apply one month of growth.
            </div>
            <div style="margin-top:8px">
              <strong>Do you include taxes/fees?</strong> No. If you want, we can add an expense ratio/tax assumption later.
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  const sipMonthly = el.querySelector("#sipMonthly");
  const sipRate = el.querySelector("#sipRate");
  const sipYears = el.querySelector("#sipYears");
  const sipTotals = el.querySelector("#sipTotals");
  const sipChart = el.querySelector("#sipChart");

  function render() {
    const monthly = Number(sipMonthly.value) || 0;
    const rate = Number(sipRate.value) || 0;
    const years = Number(sipYears.value) || 0;

    const res = sipProjection({ monthlyInvestment: monthly, annualRatePct: rate, years });

    sipTotals.innerHTML = `
      <div class="total">
        <div class="label">Invested</div>
        <div class="value">${formatCurrency(res.invested)}</div>
      </div>
      <div class="total">
        <div class="label">Estimated value</div>
        <div class="value value-income">${formatCurrency(res.finalValue)}</div>
      </div>
      <div class="total">
        <div class="label">Returns</div>
        <div class="value value-income">${formatCurrency(res.returns)}</div>
      </div>
    `;

    const labels = res.points.map((p) => String(p.month));
    renderLineChart(
      "sip",
      sipChart,
      {
        labels,
        datasets: [
          {
            label: "Invested",
            data: res.points.map((p) => p.invested),
            borderColor: "rgba(148, 163, 184, 0.9)",
            backgroundColor: "rgba(148, 163, 184, 0.12)",
            tension: 0.2,
            fill: true,
          },
          {
            label: "Value",
            data: res.points.map((p) => p.value),
            borderColor: "rgba(124, 58, 237, 0.95)",
            backgroundColor: "rgba(124, 58, 237, 0.18)",
            tension: 0.2,
            fill: true,
          },
        ],
      },
      {
        plugins: { legend: { position: "bottom" } },
        scales: { x: { ticks: { maxTicksLimit: 10 } } },
      },
    );
  }

  const onInput = throttle(render, 60);
  sipMonthly.addEventListener("input", onInput);
  sipRate.addEventListener("input", onInput);
  sipYears.addEventListener("input", onInput);

  render();

  return { render, destroy() {} };
}

