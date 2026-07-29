/**
 * charts.js — Owns every Chart.js instance on the dashboard and knows how
 * to (re)render them from a filtered row set.
 */

const ChartRegistry = {};

const PALETTE = {
  red: '#D5001C',
  redSoft: 'rgba(213,0,28,0.55)',
  gold: '#C9A365',
  goldSoft: 'rgba(201,163,101,0.55)',
  grayLine: 'rgba(255,255,255,0.08)',
  text: '#E8E6E3',
  textMuted: '#9A9A9A'
};

Chart.defaults.color = PALETTE.textMuted;
Chart.defaults.font.family = "'Barlow', 'Segoe UI', sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;

function baseGridOptions() {
  return {
    grid: { color: PALETTE.grayLine, drawBorder: false },
    ticks: { color: PALETTE.textMuted }
  };
}

function destroyIfExists(key) {
  if (ChartRegistry[key]) {
    ChartRegistry[key].destroy();
    delete ChartRegistry[key];
  }
}

function sortedEntries(map, limit) {
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  return limit ? entries.slice(0, limit) : entries;
}

function renderSalesByModel(rows) {
  const map = Insights.groupSum(rows, 'model', 'quantity');
  const entries = sortedEntries(map);
  destroyIfExists('salesByModel');
  ChartRegistry.salesByModel = new Chart(document.getElementById('chartSalesByModel'), {
    type: 'bar',
    data: {
      labels: entries.map((e) => e[0]),
      datasets: [{ label: 'Unidades', data: entries.map((e) => e[1]), backgroundColor: PALETTE.redSoft, borderColor: PALETTE.red, borderWidth: 1.5, borderRadius: 6 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderRevenueByModel(rows) {
  const map = Insights.groupSum(rows, 'model', 'revenue');
  const entries = sortedEntries(map);
  destroyIfExists('revenueByModel');
  ChartRegistry.revenueByModel = new Chart(document.getElementById('chartRevenueByModel'), {
    type: 'bar',
    data: {
      labels: entries.map((e) => e[0]),
      datasets: [{ label: 'Receita (R$)', data: entries.map((e) => e[1]), backgroundColor: PALETTE.goldSoft, borderColor: PALETTE.gold, borderWidth: 1.5, borderRadius: 6 }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderTopN(rows, key, valueKey, canvasId, registryKey, color) {
  const map = Insights.groupSum(rows, key, valueKey);
  const entries = sortedEntries(map, 10).reverse();
  destroyIfExists(registryKey);
  ChartRegistry[registryKey] = new Chart(document.getElementById(canvasId), {
    type: 'bar',
    data: {
      labels: entries.map((e) => e[0]),
      datasets: [{ data: entries.map((e) => e[1]), backgroundColor: color, borderRadius: 6 }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderMonthlyEvolution(rows) {
  // no month field in schema — approximate "evolution" across years as a proxy timeline
  const byYear = Insights.groupSum(rows, 'year', 'quantity');
  const years = Object.keys(byYear).sort();
  destroyIfExists('evolution');
  ChartRegistry.evolution = new Chart(document.getElementById('chartEvolution'), {
    type: 'line',
    data: {
      labels: years,
      datasets: [{
        label: 'Unidades vendidas', data: years.map((y) => byYear[y]),
        borderColor: PALETTE.red, backgroundColor: PALETTE.redSoft,
        tension: 0.35, fill: true, pointRadius: 4, pointBackgroundColor: PALETTE.red
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderPaymentDonut(rows) {
  const map = Insights.groupSum(rows, 'payment', 'quantity');
  const entries = sortedEntries(map);
  destroyIfExists('paymentDonut');
  ChartRegistry.paymentDonut = new Chart(document.getElementById('chartPaymentDonut'), {
    type: 'doughnut',
    data: {
      labels: entries.map((e) => e[0]),
      datasets: [{
        data: entries.map((e) => e[1]),
        backgroundColor: [PALETTE.red, PALETTE.gold, '#5B5B5B', '#8C8C8C'],
        borderColor: '#111213', borderWidth: 3
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderYearComparison(rows) {
  const models = Array.from(new Set(rows.map((r) => r.model)));
  const years = Array.from(new Set(rows.map((r) => r.year))).sort();
  const colors = [PALETTE.red, PALETTE.gold, '#6C6C6C', '#3F3F3F'];
  destroyIfExists('yearComparison');
  ChartRegistry.yearComparison = new Chart(document.getElementById('chartYearComparison'), {
    type: 'bar',
    data: {
      labels: models,
      datasets: years.map((y, i) => ({
        label: String(y),
        data: models.map((m) => rows.filter((r) => r.model === m && r.year === y).reduce((a, r) => a + r.quantity, 0)),
        backgroundColor: colors[i % colors.length],
        borderRadius: 4
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderRevenueByYearArea(rows) {
  const byYear = Insights.groupSum(rows, 'year', 'revenue');
  const years = Object.keys(byYear).sort();
  destroyIfExists('revenueByYear');
  ChartRegistry.revenueByYear = new Chart(document.getElementById('chartRevenueByYear'), {
    type: 'line',
    data: {
      labels: years,
      datasets: [{
        label: 'Receita', data: years.map((y) => byYear[y]),
        borderColor: PALETTE.gold, backgroundColor: 'rgba(201,163,101,0.25)',
        fill: true, tension: 0.3, pointBackgroundColor: PALETTE.gold
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: baseGridOptions(), y: baseGridOptions() }
    }
  });
}

function renderHeatmapTable(rows) {
  const container = document.getElementById('heatmapContainer');
  const cities = Array.from(new Set(rows.map((r) => r.city)));
  const models = Array.from(new Set(rows.map((r) => r.model)));
  const matrix = {};
  let max = 0;
  cities.forEach((c) => {
    matrix[c] = {};
    models.forEach((m) => {
      const val = rows.filter((r) => r.city === c && r.model === m).reduce((a, r) => a + r.quantity, 0);
      matrix[c][m] = val;
      if (val > max) max = val;
    });
  });

  let html = '<table class="heatmap-table"><thead><tr><th>Cidade</th>' +
    models.map((m) => `<th>${m}</th>`).join('') + '</tr></thead><tbody>';
  cities.forEach((c) => {
    html += `<tr><th>${c}</th>`;
    models.forEach((m) => {
      const val = matrix[c][m];
      const intensity = max ? val / max : 0;
      html += `<td style="background: rgba(213,0,28,${(intensity * 0.85).toFixed(2)})" title="${val} unidades">${val || ''}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  container.innerHTML = html;
}

function renderGauge(rows, goal) {
  const totalQty = rows.reduce((a, r) => a + r.quantity, 0);
  const pctVal = Math.min(100, (totalQty / goal) * 100);
  destroyIfExists('gauge');
  ChartRegistry.gauge = new Chart(document.getElementById('chartGauge'), {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [pctVal, 100 - pctVal],
        backgroundColor: [PALETTE.red, 'rgba(255,255,255,0.08)'],
        borderWidth: 0
      }]
    },
    options: {
      circumference: 180, rotation: 270, cutout: '75%',
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
  });
  document.getElementById('gaugeLabel').textContent = `${pctVal.toFixed(0)}%`;
  document.getElementById('gaugeSubLabel').textContent = `${totalQty} / ${goal} veículos (meta)`;
}

function renderAllCharts(rows) {
  renderSalesByModel(rows);
  renderRevenueByModel(rows);
  renderTopN(rows, 'model', 'quantity', 'chartTopModels', 'topModels', PALETTE.red);
  renderTopN(rows, 'city', 'revenue', 'chartTopCities', 'topCities', PALETTE.gold);
  renderMonthlyEvolution(rows);
  renderPaymentDonut(rows);
  renderYearComparison(rows);
  renderRevenueByYearArea(rows);
  renderHeatmapTable(rows);
  renderGauge(rows, 400);
}

window.Charts = { renderAllCharts, PALETTE };
