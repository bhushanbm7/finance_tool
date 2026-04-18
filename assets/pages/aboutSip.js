export function createAboutSipPage(el) {
  el.innerHTML = `
    <section class="card">
      <h2>About SIP</h2>
      <div class="muted tiny">A short, practical guide to Systematic Investment Plans.</div>
    </section>

    <section class="grid-2">
      <section class="card">
        <h2>What is a SIP?</h2>
        <p class="muted">
          A SIP (Systematic Investment Plan) is a way to invest a fixed amount at regular intervals (usually monthly).
          Instead of timing the market, you build wealth gradually through disciplined investing and compounding.
        </p>
        <div class="divider"></div>
        <div class="muted tiny">
          SIPs are commonly used for mutual funds, but the concept applies to any periodic investment.
        </div>
      </section>

      <section class="card">
        <h2>Why people use SIPs</h2>
        <ul class="muted">
          <li>Consistency: investing becomes a habit.</li>
          <li>Compounding: returns can snowball over time.</li>
          <li>Market smoothing: regular investing reduces “timing” stress.</li>
          <li>Flexibility: you can increase/decrease the amount as your income changes.</li>
        </ul>
      </section>
    </section>

    <section class="card">
      <h2>How this calculator estimates returns</h2>
      <div class="muted">
        <p>
          This app uses a simplified monthly compounding model:
        </p>
        <ul>
          <li>Monthly rate = annual_rate / 12</li>
          <li>Each month: add contribution, then grow by (1 + monthly_rate)</li>
        </ul>
        <p class="tiny muted">
          Real-world returns are not constant and funds may have fees/taxes. Use the calculator for learning and quick
          scenario planning, not as financial advice.
        </p>
      </div>
    </section>
  `;

  return { render() {}, destroy() {} };
}

