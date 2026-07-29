/**
 * export.js — Handles Export to Excel, Export to PDF, PNG capture, and print.
 */

function exportToExcel(rows, filename = 'porsche-dashboard-dados.xlsx') {
  const data = rows.map((r) => ({
    Modelo: r.model,
    Ano: r.year,
    Cidade: r.city,
    'Forma de Pagamento': r.payment,
    Quantidade: r.quantity,
    'Valor Unitário': r.unitValue,
    Receita: r.revenue
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vendas');
  XLSX.writeFile(wb, filename);
}

async function exportToPDF(elementId = 'dashboardCapture', filename = 'porsche-dashboard.pdf') {
  const el = document.getElementById(elementId);
  const canvas = await html2canvas(el, { backgroundColor: '#0A0A0B', scale: 2, useCORS: true });
  const imgData = canvas.toDataURL('image/png');
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  pdf.save(filename);
}

async function captureToPNG(elementId = 'dashboardCapture', filename = 'porsche-dashboard.png') {
  const el = document.getElementById(elementId);
  const canvas = await html2canvas(el, { backgroundColor: '#0A0A0B', scale: 2, useCORS: true });
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function printDashboard() {
  window.print();
}

window.Exporters = { exportToExcel, exportToPDF, captureToPNG, printDashboard };
