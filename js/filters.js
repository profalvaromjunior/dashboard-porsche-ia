/**
 * filters.js — Manages filter state (model, year, city, payment) and search.
 * Exposes a small pub/sub so app.js can react whenever filters change.
 */

const FilterState = (function () {
  let state = { model: '', year: '', city: '', payment: '', search: '' };
  const listeners = [];

  function set(partial) {
    state = { ...state, ...partial };
    listeners.forEach((fn) => fn(state));
  }

  function reset() {
    state = { model: '', year: '', city: '', payment: '', search: '' };
    listeners.forEach((fn) => fn(state));
  }

  function get() {
    return { ...state };
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  return { set, reset, get, onChange };
})();

function applyFilters(rows, filters) {
  const search = (filters.search || '').toLowerCase().trim();
  return rows.filter((r) => {
    if (filters.model && r.model !== filters.model) return false;
    if (filters.year && String(r.year) !== String(filters.year)) return false;
    if (filters.city && r.city !== filters.city) return false;
    if (filters.payment && r.payment !== filters.payment) return false;
    if (search) {
      const haystack = `${r.model} ${r.city} ${r.year} ${r.payment}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

function buildAutocompleteIndex(rows) {
  const set = new Set();
  rows.forEach((r) => {
    set.add(r.model);
    set.add(r.city);
    set.add(String(r.year));
    set.add(r.payment);
  });
  return Array.from(set).sort();
}

function populateFilterOptions(rows) {
  const modelSel = document.getElementById('filterModel');
  const yearSel = document.getElementById('filterYear');
  const citySel = document.getElementById('filterCity');
  const paymentSel = document.getElementById('filterPayment');

  const uniques = (key) => Array.from(new Set(rows.map((r) => r[key]))).sort();

  const fill = (select, values, placeholder) => {
    select.innerHTML = `<option value="">${placeholder}</option>` +
      values.map((v) => `<option value="${v}">${v}</option>`).join('');
  };

  fill(modelSel, uniques('model'), 'Todos os modelos');
  fill(yearSel, uniques('year').sort((a, b) => a - b), 'Todos os anos');
  fill(citySel, uniques('city'), 'Todas as cidades');
  fill(paymentSel, uniques('payment'), 'Todas as formas');
}

function wireFilterControls(onApply, onClear, allRows) {
  const modelSel = document.getElementById('filterModel');
  const yearSel = document.getElementById('filterYear');
  const citySel = document.getElementById('filterCity');
  const paymentSel = document.getElementById('filterPayment');
  const searchInput = document.getElementById('searchInput');
  const applyBtn = document.getElementById('btnApplyFilters');
  const clearBtn = document.getElementById('btnClearFilters');
  const suggestionsBox = document.getElementById('searchSuggestions');

  const index = buildAutocompleteIndex(allRows);

  searchInput.addEventListener('input', () => {
    const val = searchInput.value.toLowerCase().trim();
    if (!val) {
      suggestionsBox.innerHTML = '';
      suggestionsBox.classList.add('d-none');
      return;
    }
    const matches = index.filter((v) => v.toLowerCase().includes(val)).slice(0, 8);
    if (!matches.length) {
      suggestionsBox.classList.add('d-none');
      return;
    }
    suggestionsBox.innerHTML = matches
      .map((m) => `<button type="button" class="suggestion-item">${m}</button>`)
      .join('');
    suggestionsBox.classList.remove('d-none');
  });

  suggestionsBox.addEventListener('click', (e) => {
    if (e.target.matches('.suggestion-item')) {
      searchInput.value = e.target.textContent;
      suggestionsBox.classList.add('d-none');
      FilterState.set({ search: searchInput.value });
      onApply();
    }
  });

  document.addEventListener('click', (e) => {
    if (!suggestionsBox.contains(e.target) && e.target !== searchInput) {
      suggestionsBox.classList.add('d-none');
    }
  });

  applyBtn.addEventListener('click', () => {
    FilterState.set({
      model: modelSel.value,
      year: yearSel.value,
      city: citySel.value,
      payment: paymentSel.value,
      search: searchInput.value
    });
    onApply();
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      FilterState.set({ search: searchInput.value });
      onApply();
    }
  });

  clearBtn.addEventListener('click', () => {
    modelSel.value = '';
    yearSel.value = '';
    citySel.value = '';
    paymentSel.value = '';
    searchInput.value = '';
    FilterState.reset();
    onClear();
  });
}

window.Filters = {
  FilterState,
  applyFilters,
  populateFilterOptions,
  wireFilterControls
};
