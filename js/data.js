/**
 * data.js — Data acquisition layer.
 * Tries to load porsche_database_sanitized.xlsx from the project folder using SheetJS.
 * If the file isn't present (or fails to parse), falls back to a generated
 * dataset so the dashboard is always fully demonstrable.
 *
 * Expected columns (case-insensitive, flexible order):
 *   Modelo | Ano | Cidade | Forma de Pagamento | Quantidade | Valor Unitario | Receita
 */

const DATA_FILE_NAME = 'porsche_database_sanitized.xlsx';

const MODELS = ['911', 'Cayenne', 'Macan', 'Panamera', 'Taycan', '718 Cayman', '718 Boxster'];
const CITIES = [
  'São Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Curitiba', 'Porto Alegre',
  'Brasília', 'Campinas', 'Salvador', 'Florianópolis', 'Recife'
];
const PAYMENTS = ['Financiamento', 'À Vista', 'Consórcio', 'Leasing'];
const YEARS = [2021, 2022, 2023, 2024];

const BASE_PRICE = {
  '911': 950000,
  'Cayenne': 720000,
  'Macan': 560000,
  'Panamera': 980000,
  'Taycan': 890000,
  '718 Cayman': 640000,
  '718 Boxster': 660000
};

function seededRandom(seed) {
  let s = seed;
  return function () {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateMockData() {
  const rand = seededRandom(42);
  const rows = [];
  let id = 1;
  YEARS.forEach((year, yIdx) => {
    // gentle year-over-year growth trend
    const yearFactor = 1 + yIdx * 0.14;
    MODELS.forEach((model) => {
      CITIES.forEach((city) => {
        // not every model/city/year combo needs a row — keeps data realistic/sparse
        if (rand() < 0.55) return;
        const paymentWeights = [0.42, 0.28, 0.18, 0.12];
        const payment = weightedPick(PAYMENTS, paymentWeights, rand);
        const quantity = Math.max(1, Math.round(rand() * 6 * yearFactor));
        const priceVariance = 0.9 + rand() * 0.25;
        const unitValue = Math.round(BASE_PRICE[model] * priceVariance);
        const revenue = quantity * unitValue;
        rows.push({
          id: id++,
          model,
          year,
          city,
          payment,
          quantity,
          unitValue,
          revenue
        });
      });
    });
  });
  return rows;
}

function weightedPick(items, weights, rand) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Maps one worksheet row to our internal record shape.
 * Prioritizes the *Sanitized columns (produced by an upstream cleaning step)
 * over their raw counterparts, and falls back to generic Portuguese/English
 * header names so custom spreadsheets still work.
 */
function mapRowFromSheet(row) {
  const map = {};
  Object.keys(row).forEach((key) => {
    map[normalizeHeader(key)] = row[key];
  });

  const get = (...keys) => {
    for (const k of keys) {
      if (map[k] !== undefined && map[k] !== '' && map[k] !== 'INVALID') return map[k];
    }
    return undefined;
  };

  const model = String(get('porschemodelsanitized', 'porsche_model', 'modelo', 'model') || 'N/D');
  const year = Number(get('modelyearsanitized', 'model_year', 'ano', 'year')) || new Date().getFullYear();
  const city = String(get('citysanitized', 'city', 'cidade') || 'N/D');
  const state = String(get('statesanitized', 'state', 'estado') || '');
  const payment = String(get('paymethodsanitized', 'payment_method', 'forma de pagamento', 'pagamento', 'payment') || 'N/D');

  const rawPrice = get('salespricesanitized', 'sale_price', 'valor', 'receita', 'revenue');
  const unitValue = Math.round(Number(rawPrice) || 0);

  // each spreadsheet row represents a single vehicle sale
  const quantity = Number(get('quantidade', 'quantity')) || 1;
  const revenue = Math.round(unitValue * quantity);

  return { model, year, city, state, payment, quantity, unitValue, revenue };
}

async function tryLoadWorkbook() {
  const candidates = [DATA_FILE_NAME, `data/${DATA_FILE_NAME}`, `./data/${DATA_FILE_NAME}`, `./${DATA_FILE_NAME}`];
  for (const path of candidates) {
    try {
      const res = await fetch(path);
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (json.length) {
        return json.map(mapRowFromSheet).map((r, i) => ({ id: i + 1, ...r }));
      }
    } catch (e) {
      // try next candidate — most browsers block fetch() of local files
      // opened via file://, which is expected; the manual upload button
      // (see parseWorkbookFile below) covers that case.
    }
  }
  return null;
}

/**
 * Parses a File object (from an <input type="file"> picked by the user)
 * into our internal row shape. Used as a fallback when automatic fetch()
 * of the .xlsx can't happen because the page was opened via file://.
 */
function parseWorkbookFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        resolve(json.map(mapRowFromSheet).map((r, i) => ({ id: i + 1, ...r })));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Public entry point. Returns { rows, source: 'file' | 'mock' }
 */
async function loadDataset() {
  const fromFile = await tryLoadWorkbook();
  if (fromFile && fromFile.length) {
    window.CURRENT_CURRENCY = 'USD';
    return { rows: fromFile, source: 'file' };
  }
  window.CURRENT_CURRENCY = 'BRL';
  return { rows: generateMockData(), source: 'mock' };
}

window.CURRENT_CURRENCY = 'BRL';
window.moneyFmt = function (v) {
  const currency = window.CURRENT_CURRENCY || 'BRL';
  const locale = currency === 'USD' ? 'en-US' : 'pt-BR';
  return Number(v || 0).toLocaleString(locale, { style: 'currency', currency, maximumFractionDigits: 0 });
};

window.DashboardData = { loadDataset, parseWorkbookFile, MODELS, CITIES, PAYMENTS, YEARS };
