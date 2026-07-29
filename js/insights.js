/**
 * insights.js — Rule-based "AI insights" generator.
 * Produces short executive-style Portuguese sentences describing the
 * currently filtered dataset. Recalculates whenever filters change.
 */

function pct(part, whole) {
  if (!whole) return 0;
  return (part / whole) * 100;
}

function groupSum(rows, key, valueKey) {
  const map = {};
  rows.forEach((r) => {
    map[r[key]] = (map[r[key]] || 0) + r[valueKey];
  });
  return map;
}

function topEntry(map) {
  let bestKey = null;
  let bestVal = -Infinity;
  Object.entries(map).forEach(([k, v]) => {
    if (v > bestVal) {
      bestVal = v;
      bestKey = k;
    }
  });
  return { key: bestKey, value: bestVal };
}

function formatCurrency(v) {
  return window.moneyFmt(v);
}

function computeYoyGrowth(rows) {
  const byYear = groupSum(rows, 'year', 'revenue');
  const years = Object.keys(byYear).map(Number).sort((a, b) => a - b);
  if (years.length < 2) return null;
  const last = years[years.length - 1];
  const prev = years[years.length - 2];
  const growth = ((byYear[last] - byYear[prev]) / byYear[prev]) * 100;
  return { last, prev, growth };
}

function buildInsights(rows) {
  if (!rows.length) {
    return ['Nenhum dado disponível para os filtros selecionados.'];
  }

  const totalRevenue = rows.reduce((a, r) => a + r.revenue, 0);
  const totalQty = rows.reduce((a, r) => a + r.quantity, 0);

  const byModelQty = groupSum(rows, 'model', 'quantity');
  const byCityRevenue = groupSum(rows, 'city', 'revenue');
  const byPaymentQty = groupSum(rows, 'payment', 'quantity');

  const topModel = topEntry(byModelQty);
  const topCity = topEntry(byCityRevenue);
  const topPayment = topEntry(byPaymentQty);

  const insights = [];

  insights.push(
    `O ${topModel.key} foi o modelo mais vendido, representando ${pct(topModel.value, totalQty).toFixed(1)}% das unidades comercializadas.`
  );
  insights.push(
    `A cidade de ${topCity.key} concentrou aproximadamente ${pct(topCity.value, totalRevenue).toFixed(1)}% da receita analisada.`
  );
  insights.push(
    `O método de pagamento predominante foi ${topPayment.key}, respondendo por ${pct(topPayment.value, totalQty).toFixed(1)}% das vendas.`
  );

  const yoy = computeYoyGrowth(rows);
  if (yoy) {
    const direction = yoy.growth >= 0 ? 'crescimento' : 'retração';
    insights.push(
      `O ${direction} de vendas de ${yoy.prev} para ${yoy.last} foi de ${Math.abs(yoy.growth).toFixed(1)}%.`
    );
  }

  // model with the highest growth between the first and last year present
  const years = Array.from(new Set(rows.map((r) => r.year))).sort((a, b) => a - b);
  if (years.length >= 2) {
    const firstYear = years[0];
    const lastYear = years[years.length - 1];
    let bestModel = null;
    let bestGrowth = -Infinity;
    Object.keys(byModelQty).forEach((model) => {
      const firstQty = rows.filter((r) => r.model === model && r.year === firstYear).reduce((a, r) => a + r.quantity, 0);
      const lastQty = rows.filter((r) => r.model === model && r.year === lastYear).reduce((a, r) => a + r.quantity, 0);
      if (firstQty > 0) {
        const g = ((lastQty - firstQty) / firstQty) * 100;
        if (g > bestGrowth) {
          bestGrowth = g;
          bestModel = model;
        }
      }
    });
    if (bestModel && isFinite(bestGrowth)) {
      insights.push(
        `O ${bestModel} apresentou o maior crescimento no período, com variação de ${bestGrowth.toFixed(1)}% entre ${firstYear} e ${lastYear}.`
      );
    }
  }

  insights.push(`Receita total no período filtrado: ${formatCurrency(totalRevenue)}, em ${totalQty} veículos.`);

  return insights;
}

function buildExecutiveSummary(rows) {
  if (!rows.length) {
    return 'Não há dados suficientes para gerar uma análise executiva com os filtros atuais.';
  }
  const totalRevenue = rows.reduce((a, r) => a + r.revenue, 0);
  const totalQty = rows.reduce((a, r) => a + r.quantity, 0);
  const byModelQty = groupSum(rows, 'model', 'quantity');
  const byCityRevenue = groupSum(rows, 'city', 'revenue');
  const byPaymentQty = groupSum(rows, 'payment', 'quantity');

  const sortedModels = Object.entries(byModelQty).sort((a, b) => b[1] - a[1]);
  const topModels = sortedModels.slice(0, 2).map((m) => m[0]).join(' e ');

  const sortedCities = Object.entries(byCityRevenue).sort((a, b) => b[1] - a[1]);
  const topCities = sortedCities.slice(0, 2).map((c) => c[0]);
  const topCitiesShare = pct(sortedCities.slice(0, 2).reduce((a, c) => a + c[1], 0), totalRevenue);

  const topPayment = topEntry(byPaymentQty);

  const yoy = computeYoyGrowth(rows);
  const growthSentence = yoy
    ? `As vendas ${yoy.growth >= 0 ? 'cresceram' : 'recuaram'} ${Math.abs(yoy.growth).toFixed(1)}% de ${yoy.prev} para ${yoy.last}, `
    : 'No período analisado, ';

  return `${growthSentence}impulsionadas principalmente pelos modelos ${topModels}. ` +
    `${topCities.join(' e ')} concentram cerca de ${topCitiesShare.toFixed(0)}% da receita analisada. ` +
    `${topPayment.key} permanece como a forma de pagamento predominante, respondendo por ${pct(topPayment.value, totalQty).toFixed(0)}% das operações. ` +
    `Recomenda-se intensificar ações comerciais nas cidades com maior potencial de crescimento e reforçar campanhas para os modelos com melhor desempenho.`;
}

window.Insights = { buildInsights, buildExecutiveSummary, formatCurrency, groupSum, topEntry, computeYoyGrowth };
