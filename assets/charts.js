const registry = new Map();

function getChart() {
  const Chart = globalThis.Chart;
  if (!Chart) throw new Error("Chart.js not loaded. Check the script tag in index.html.");
  return Chart;
}

export function destroyChart(key) {
  const existing = registry.get(key);
  if (existing) {
    existing.destroy();
    registry.delete(key);
  }
}

export function renderLineChart(key, canvas, { labels, datasets }, options = {}) {
  const Chart = getChart();
  destroyChart(key);

  const ctx = canvas.getContext("2d");
  const chart = new Chart(ctx, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: getComputedStyle(document.documentElement).getPropertyValue("--text") } },
        tooltip: { enabled: true },
      },
      scales: {
        x: {
          ticks: { color: getComputedStyle(document.documentElement).getPropertyValue("--muted") },
          grid: { color: "rgba(255,255,255,0.06)" },
        },
        y: {
          ticks: { color: getComputedStyle(document.documentElement).getPropertyValue("--muted") },
          grid: { color: "rgba(255,255,255,0.06)" },
        },
      },
      ...options,
    },
  });

  registry.set(key, chart);
  return chart;
}

export function renderDoughnutChart(key, canvas, { labels, data, colors }, options = {}) {
  const Chart = getChart();
  destroyChart(key);

  const ctx = canvas.getContext("2d");
  const chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderColor: "rgba(255,255,255,0.14)",
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
      },
      ...options,
    },
  });

  registry.set(key, chart);
  return chart;
}

export function renderBarChart(key, canvas, { labels, datasets }, options = {}) {
  const Chart = getChart();
  destroyChart(key);

  const ctx = canvas.getContext("2d");
  const chart = new Chart(ctx, {
    type: "bar",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: { ticks: { color: getComputedStyle(document.documentElement).getPropertyValue("--muted") } },
        y: { ticks: { color: getComputedStyle(document.documentElement).getPropertyValue("--muted") } },
      },
      ...options,
    },
  });

  registry.set(key, chart);
  return chart;
}

