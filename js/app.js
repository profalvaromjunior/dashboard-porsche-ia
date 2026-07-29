/**
 * app.js — Orchestrates the whole dashboard: loads data, wires filters,
 * renders KPIs / charts / table / insights, and handles header actions.
 */

let ALL_ROWS = [];

function formatCurrency(v) {
  return window.moneyFmt(v);
}

function showToast(message, variant = 'success') {
  const container = document.getElementById('toastContainer');
  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center border-0 text-bg-${variant}`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 3200 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

function updateClock() {
  const el = document.getElementById('liveClock');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('pt-BR', { hour12: false });
}

function setLastUpdated() {
  const el = document.getElementById('lastUpdated');
  const now = new Date();
  el.textContent = now.toLocaleString('pt-BR');
}

function computeKpis(rows, previousYearRows) {
  const totalQty = rows.reduce((a, r) => a + r.quantity, 0);
  const totalRevenue = rows.reduce((a, r) => a + r.revenue, 0);
  const avgTicket = totalQty ? totalRevenue / totalQty : 0;

  const byModel = Insights.groupSum(rows, 'model', 'quantity');
  const topModel = Insights.topEntry(byModel);

  const byCity = Insights.groupSum(rows, 'city', 'revenue');
  const topCity = Insights.topEntry(byCity);

  const byPayment = Insights.groupSum(rows, 'payment', 'quantity');
  const topPayment = Insights.topEntry(byPayment);

  const yoy = Insights.computeYoyGrowth(rows);

  return { totalQty, totalRevenue, avgTicket, topModel, topCity, topPayment, yoy };
}

function animateNumber(el, target, isCurrency) {
  const duration = 700;
  const start = performance.now();
  const from = 0;
  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = from + (target - from) * eased;
    el.textContent = isCurrency ? formatCurrency(val) : Math.round(val).toLocaleString('pt-BR');
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderKpis(rows) {
  const kpis = computeKpis(rows);

  animateNumber(document.getElementById('kpiTotalVehicles'), kpis.totalQty, false);
  animateNumber(document.getElementById('kpiTotalRevenue'), kpis.totalRevenue, true);
  animateNumber(document.getElementById('kpiAvgTicket'), Math.round(kpis.avgTicket), true);

  document.getElementById('kpiTopModel').textContent = kpis.topModel.key || '—';
  document.getElementById('kpiTopCity').textContent = kpis.topCity.key || '—';
  document.getElementById('kpiTopPayment').textContent = kpis.topPayment.key || '—';

  const growthEl = document.getElementById('kpiGrowth');
  const growthIcon = document.getElementById('kpiGrowthIcon');
  if (kpis.yoy) {
    const g = kpis.yoy.growth;
    growthEl.textContent = `${g >= 0 ? '+' : ''}${g.toFixed(1)}%`;
    growthEl.className = 'kpi-value ' + (g > 1 ? 'text-success' : g < -1 ? 'text-danger' : 'text-warning');
    growthIcon.className = 'fa-solid ' + (g > 1 ? 'fa-arrow-up text-success' : g < -1 ? 'fa-arrow-down text-danger' : 'fa-minus text-warning');
  } else {
    growthEl.textContent = '—';
    growthIcon.className = 'fa-solid fa-minus text-warning';
  }
}

const TABLE_PAGE_SIZE = 10;
let tableRowsCache = [];
let tableCurrentPage = 1;

function renderTablePage() {
  const tbody = document.querySelector('#salesTable tbody');
  const totalPages = Math.max(1, Math.ceil(tableRowsCache.length / TABLE_PAGE_SIZE));
  tableCurrentPage = Math.min(tableCurrentPage, totalPages);
  const start = (tableCurrentPage - 1) * TABLE_PAGE_SIZE;
  const pageRows = tableRowsCache.slice(start, start + TABLE_PAGE_SIZE);

  tbody.innerHTML = pageRows.length ? pageRows.map((r) => `
    <tr>
      <td>${r.model}</td>
      <td>${r.year}</td>
      <td>${r.city}</td>
      <td>${r.payment}</td>
      <td>${r.quantity}</td>
      <td>${formatCurrency(r.unitValue)}</td>
      <td>${formatCurrency(r.revenue)}</td>
    </tr>`).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">Nenhum registro encontrado para os filtros atuais.</td></tr>';

  document.getElementById('tablePageInfo').textContent = `Página ${tableCurrentPage} de ${totalPages} · ${tableRowsCache.length} registros`;
  document.getElementById('btnPrevPage').disabled = tableCurrentPage <= 1;
  document.getElementById('btnNextPage').disabled = tableCurrentPage >= totalPages;
}

function renderTable(rows) {
  tableRowsCache = rows;
  tableCurrentPage = 1;
  renderTablePage();
}

function wireTablePagination() {
  document.getElementById('btnPrevPage').addEventListener('click', () => {
    if (tableCurrentPage > 1) { tableCurrentPage--; renderTablePage(); }
  });
  document.getElementById('btnNextPage').addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(tableRowsCache.length / TABLE_PAGE_SIZE));
    if (tableCurrentPage < totalPages) { tableCurrentPage++; renderTablePage(); }
  });
  document.getElementById('tableSearch').addEventListener('input', (e) => {
    const val = e.target.value.toLowerCase().trim();
    const filters = Filters.FilterState.get();
    const baseRows = Filters.applyFilters(ALL_ROWS, filters);
    tableRowsCache = val
      ? baseRows.filter((r) => `${r.model} ${r.city} ${r.payment} ${r.year}`.toLowerCase().includes(val))
      : baseRows;
    tableCurrentPage = 1;
    renderTablePage();
  });
}

function renderInsights(rows) {
  const list = document.getElementById('insightsList');
  const insights = Insights.buildInsights(rows);
  list.innerHTML = insights.map((txt) => `<li><i class="fa-solid fa-circle-check me-2"></i>${txt}</li>`).join('');
}

function renderComparison(rows) {
  const yearASel = document.getElementById('compareYearA');
  const yearBSel = document.getElementById('compareYearB');
  const years = Array.from(new Set(ALL_ROWS.map((r) => r.year))).sort();

  if (!yearASel.options.length) {
    years.forEach((y) => {
      yearASel.add(new Option(y, y));
      yearBSel.add(new Option(y, y));
    });
    yearASel.value = years[years.length - 2] || years[0];
    yearBSel.value = years[years.length - 1];
  }

  const computeFor = (year) => {
    const subset = ALL_ROWS.filter((r) => String(r.year) === String(year));
    const revenue = subset.reduce((a, r) => a + r.revenue, 0);
    const qty = subset.reduce((a, r) => a + r.quantity, 0);
    return { revenue, qty };
  };

  const a = computeFor(yearASel.value);
  const b = computeFor(yearBSel.value);
  const diffRevenue = b.revenue - a.revenue;
  const diffQty = b.qty - a.qty;
  const growth = a.revenue ? (diffRevenue / a.revenue) * 100 : 0;

  document.getElementById('compareTable').innerHTML = `
    <tr><th>Indicador</th><th>${yearASel.value}</th><th>${yearBSel.value}</th><th>Diferença</th></tr>
    <tr><td>Receita</td><td>${formatCurrency(a.revenue)}</td><td>${formatCurrency(b.revenue)}</td><td class="${diffRevenue >= 0 ? 'text-success' : 'text-danger'}">${diffRevenue >= 0 ? '+' : ''}${formatCurrency(diffRevenue)}</td></tr>
    <tr><td>Quantidade</td><td>${a.qty}</td><td>${b.qty}</td><td class="${diffQty >= 0 ? 'text-success' : 'text-danger'}">${diffQty >= 0 ? '+' : ''}${diffQty}</td></tr>
    <tr><td>Crescimento</td><td colspan="3" class="${growth >= 0 ? 'text-success' : 'text-danger'}">${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%</td></tr>
  `;
}

function renderAll(rows) {
  renderKpis(rows);
  Charts.renderAllCharts(rows);
  renderTable(rows);
  renderInsights(rows);
  renderComparison(rows);
}

function refreshFromFilters() {
  const filters = Filters.FilterState.get();
  const filtered = Filters.applyFilters(ALL_ROWS, filters);
  renderAll(filtered);
}

async function handleManualUpload(file) {
  try {
    const rows = await DashboardData.parseWorkbookFile(file);
    if (!rows.length) {
      showToast('O arquivo não contém linhas reconhecíveis.', 'danger');
      return;
    }
    window.CURRENT_CURRENCY = 'USD';
    ALL_ROWS = rows;
    Filters.populateFilterOptions(ALL_ROWS);
    Filters.FilterState.reset();
    document.getElementById('filterModel').value = '';
    document.getElementById('filterYear').value = '';
    document.getElementById('filterCity').value = '';
    document.getElementById('filterPayment').value = '';
    document.getElementById('searchInput').value = '';

    const badge = document.getElementById('dataSourceBadge');
    badge.textContent = `Fonte: ${file.name} (carregado manualmente)`;
    badge.className = 'badge text-bg-success';

    setLastUpdated();
    refreshFromFilters();
    showToast('Planilha carregada com sucesso.', 'success');
  } catch (err) {
    showToast('Não foi possível ler a planilha selecionada.', 'danger');
  }
}

function wireHeaderActions() {
  document.getElementById('fileUploadInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleManualUpload(file);
  });

  document.getElementById('btnRefresh').addEventListener('click', async () => {
    showToast('Atualizando dashboard...', 'info');
    await initData();
    showToast('Dashboard atualizado com sucesso.', 'success');
  });

  document.getElementById('btnExportPdf').addEventListener('click', async () => {
    showToast('Gerando PDF...', 'info');
    await Exporters.exportToPDF();
    showToast('PDF exportado com sucesso.', 'success');
  });

  document.getElementById('btnExportExcel').addEventListener('click', () => {
    const filters = Filters.FilterState.get();
    const filtered = Filters.applyFilters(ALL_ROWS, filters);
    Exporters.exportToExcel(filtered);
    showToast('Excel exportado com sucesso.', 'success');
  });

  document.getElementById('btnPrint').addEventListener('click', () => Exporters.printDashboard());
  document.getElementById('btnCapturePng').addEventListener('click', async () => {
    await Exporters.captureToPNG();
    showToast('Captura em PNG salva.', 'success');
  });

  document.getElementById('btnFullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  });

  document.getElementById('btnGenerateInsights').addEventListener('click', () => {
    const filters = Filters.FilterState.get();
    const filtered = Filters.applyFilters(ALL_ROWS, filters);
    const summary = Insights.buildExecutiveSummary(filtered);
    document.getElementById('executiveSummary').textContent = summary;
    document.getElementById('executiveSummaryCard').classList.remove('d-none');
    showToast('Análise executiva gerada.', 'success');
  });

  document.getElementById('compareYearA').addEventListener('change', refreshFromFilters);
  document.getElementById('compareYearB').addEventListener('change', refreshFromFilters);
}

async function initData() {
  const loadingScreen = document.getElementById('loadingScreen');
  loadingScreen.classList.remove('d-none');

  try {
    const { rows, source } = await DashboardData.loadDataset();
    ALL_ROWS = rows;

    Filters.populateFilterOptions(ALL_ROWS);
    Filters.wireFilterControls(refreshFromFilters, refreshFromFilters, ALL_ROWS);

    const badge = document.getElementById('dataSourceBadge');
    if (source === 'file') {
      badge.textContent = 'Fonte: porsche_database_sanitized.xlsx';
      badge.className = 'badge text-bg-success';
    } else {
      badge.textContent = 'Fonte: dados de demonstração (adicione o .xlsx na pasta do projeto)';
      badge.className = 'badge text-bg-warning';
    }

    setLastUpdated();
    refreshFromFilters();
  } catch (err) {
    console.error('Erro ao inicializar o dashboard:', err);
    showToast('Ocorreu um erro ao carregar o dashboard. Veja o console para detalhes.', 'danger');
  } finally {
    setTimeout(() => loadingScreen.classList.add('d-none'), 350);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  wireHeaderActions();
  wireTablePagination();
  updateClock();
  setInterval(updateClock, 1000);
  await initData();
  if (window.AOS) AOS.init({ duration: 700, once: true });
});
