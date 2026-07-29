# Porsche AI Analytics — Dashboard de Vendas

Dashboard executivo, 100% client-side (HTML + CSS + JavaScript), inspirado na
identidade visual da Porsche: tema escuro, glassmorphism, tipografia
condensada e acento vermelho/dourado.

## Estrutura do projeto

```
porsche-dashboard/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js        → orquestração geral, KPIs, tabela, clock, comparação
│   ├── charts.js      → todos os gráficos (Chart.js)
│   ├── filters.js     → filtros e pesquisa com autocomplete
│   ├── insights.js    → geração de insights e resumo executivo
│   ├── export.js      → exportação PDF / Excel / PNG / impressão
│   └── data.js        → leitura da planilha (SheetJS) e dados de demonstração
├── vendor/            → Bootstrap, Chart.js, SheetJS, jsPDF e html2canvas
│                          (incluídos localmente — o dashboard funciona mesmo
│                          sem internet ou em redes que bloqueiam CDNs;
│                          só os ícones Font Awesome e as fontes do Google
│                          exigem conexão, e são puramente cosméticos)
├── data/
│   └── porsche_database_sanitized.xlsx   → sua planilha de vendas
└── README.md
```

## Como usar

1. Abra `index.html` num navegador **ou**, preferencialmente, sirva a pasta
   com um servidor local (necessário para o carregamento automático da
   planilha funcionar em alguns navegadores, que bloqueiam `fetch()` de
   arquivos abertos via `file://`):

   ```bash
   cd porsche-dashboard
   python3 -m http.server 8000
   # depois acesse http://localhost:8000
   ```

2. Coloque (ou substitua) o arquivo `porsche_database_sanitized.xlsx` dentro
   da pasta `data/`. O dashboard tentará carregá-lo automaticamente ao abrir
   ou ao clicar em **Atualizar**.

3. Caso o carregamento automático não funcione (por exemplo, ao abrir o
   `index.html` diretamente com duplo clique), use o botão
   **Carregar Planilha** no cabeçalho para selecionar o arquivo manualmente
   — nenhum código precisa ser alterado.

4. Se nenhuma planilha for encontrada, o dashboard exibe automaticamente um
   conjunto de dados de demonstração, para que a interface fique sempre
   funcional.

## Formato esperado da planilha

O leitor (`js/data.js`) reconhece tanto o schema já "sanitizado" (colunas
como `PorscheModelSanitized`, `ModelYearSanitized`, `SalesPriceSanitized`,
`PayMethodSanitized`, `CitySanitized`) quanto nomes de coluna genéricos em
português (`Modelo`, `Ano`, `Cidade`, `Forma de Pagamento`, `Quantidade`,
`Valor`, `Receita`). Cada linha da planilha é tratada como a venda de um
veículo; se houver uma coluna `Quantidade`, ela é respeitada.

A moeda exibida (R$ ou US$) é detectada automaticamente: dados vindos da
planilha real usam dólar (schema de origem americana); os dados de
demonstração usam real brasileiro.

## Funcionalidades incluídas

- Cabeçalho com relógio em tempo real, data da última atualização, botões de
  Atualizar, Exportar PDF, Exportar Excel, Capturar PNG, Imprimir e Tela Cheia
- Upload manual de planilha (fallback para quando o navegador bloqueia
  leitura automática de arquivos locais)
- Pesquisa inteligente com autocomplete (modelo, cidade, ano, pagamento)
- Filtros sincronizados (modelo, ano, cidade, forma de pagamento) com Aplicar/Limpar
- KPIs animados: total de veículos, receita total, ticket médio, crescimento
  (com indicador colorido e seta), modelo mais vendido, cidade líder, forma
  de pagamento predominante
- Gráficos: vendas por modelo, receita por modelo, Top 10 modelos, Top 10
  cidades, evolução por ano, participação de pagamentos (donut), comparação
  entre anos (grouped bar), receita por ano (area), heatmap cidade × modelo
- Velocímetro (gauge) de meta de vendas
- Comparação inteligente entre dois anos (receita, quantidade, diferença, crescimento)
- Insights automáticos em texto, recalculados a cada mudança de filtro
- Botão "Gerar Insights" com análise executiva em linguagem natural
- Tabela dinâmica paginada com busca em tempo real
- Tema escuro Porsche com cards em glassmorphism, animações de entrada (AOS),
  notificações toast e layout responsivo

## Tecnologias

HTML5 · CSS3 · JavaScript (ES6+) · Bootstrap 5 · Chart.js · SheetJS (XLSX) ·
jsPDF + html2canvas · Font Awesome · AOS

## Observação sobre os dados de exemplo

O arquivo incluído em `data/porsche_database_sanitized.xlsx` é um conjunto de
vendas já tratado (nomes de cidade e forma de pagamento padronizados, datas e
anos corrigidos). Ele reflete o mercado americano (cidades e valores em USD);
substitua por sua própria planilha a qualquer momento — o dashboard não
precisa de nenhuma alteração de código para reconhecer os novos dados, desde
que as colunas sigam um dos formatos descritos acima.
