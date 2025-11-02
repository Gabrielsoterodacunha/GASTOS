// script.js atualizado: calcula, salva, limpa, exporta CSV e 'novo mês'

// Seleciona elementos
const campos = Array.from({ length: 10 }, (_, i) => document.getElementById(`c${i + 1}`));
const calcularBtn = document.getElementById("calcular");
const salvarLocalBtn = document.getElementById("salvarLocal");
const limparBtn = document.getElementById("limpar");
const limparTudoBtn = document.getElementById("limparTudo");
const exportCsvBtn = document.getElementById("exportCsv");
const novoMesBtn = document.getElementById("novoMes");
const totalEl = document.getElementById("total");
const diaSelect = document.getElementById("dia");
const diaEscolhidoEl = document.getElementById("diaEscolhido");
let grafico;

// Helpers de formatação / parsing
function parseValor(valor) {
  if (!valor) return 0;
  const s = String(valor).trim();
  if (s === "") return 0;
  const normalized = s.replace(/\s+/g, "").replace(",", ".");
  const n = parseFloat(normalized);
  return isNaN(n) ? 0 : n;
}
function formatBRL(num) {
  return `R$ ${num.toFixed(2).replace(".", ",")}`;
}
function storageKeyForDay(day) {
  return `cartoes_day_${day}`;
}

// Load / Save / Clear por dia
function loadValuesForDay(day) {
  const key = storageKeyForDay(day);
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 10) {
        arr.forEach((v, i) => campos[i].value = (v === 0 ? "" : String(v).replace(".", ",")));
        return;
      }
    } catch (e) {
      console.warn("Erro parse localStorage:", e);
    }
  }
  campos.forEach(c => c.value = "");
}
function saveValuesForDay(day) {
  const key = storageKeyForDay(day);
  const arr = campos.map(c => parseValor(c.value));
  localStorage.setItem(key, JSON.stringify(arr));
}
function clearValuesForDay(day) {
  localStorage.removeItem(storageKeyForDay(day));
  campos.forEach(c => c.value = "");
  updateTotal(0);
  gerarGrafico(Array(10).fill(0));
}

// Calcular + atualizar
function calcularTotal() {
  const valores = campos.map(c => parseValor(c.value));
  const total = valores.reduce((a, b) => a + b, 0);
  return { total, valores };
}
function updateTotal(total) {
  totalEl.textContent = formatBRL(total);
}

// Eventos básicos
calcularBtn.addEventListener("click", () => {
  const { total, valores } = calcularTotal();
  updateTotal(total);
  gerarGrafico(valores);
});

salvarLocalBtn.addEventListener("click", () => {
  const day = diaSelect.value;
  saveValuesForDay(day);
  alert(`✅ Valores salvos localmente para o dia ${day}`);
});

limparBtn.addEventListener("click", () => {
  const day = diaSelect.value;
  if (!confirm(`Tem certeza que deseja apagar os valores do dia ${day}?`)) return;
  clearValuesForDay(day);
  alert(`✅ Valores do dia ${day} limpos.`);
});

if (limparTudoBtn) {
  limparTudoBtn.addEventListener("click", () => {
    if (!confirm("Deseja realmente apagar TUDO (todos os dias)?")) return;
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith("cartoes_day_")) localStorage.removeItem(key);
    });
    campos.forEach(c => c.value = "");
    updateTotal(0);
    gerarGrafico(Array(10).fill(0));
    alert("🧹 Todos os dias e valores apagados.");
  });
}

// Exportar CSV (dia selecionado)
function exportDayToCSV(day) {
  const key = storageKeyForDay(day);
  const raw = localStorage.getItem(key);
  const now = new Date();
  const dateLabel = now.toISOString().slice(0,10);
  let arr = Array(10).fill(0);
  if (raw) {
    try { const parsed = JSON.parse(raw); if (Array.isArray(parsed) && parsed.length===10) arr = parsed.map(v => Number(v)); } catch {}
  } else {
    // se não tiver salvo, pega do input atual (útil se você calculou mas não salvou)
    arr = campos.map(c => parseValor(c.value));
  }
  const total = arr.reduce((a,b)=>a+b,0);

  // Monta CSV: cabeçalho, os 10 valores, total
  let csv = "Cartão;Valor\n";
  arr.forEach((v, i) => { csv += `Cartão ${i+1};${v.toFixed(2)}\n`; });
  csv += `Total;${total.toFixed(2)}\n`;
  csv += `Dia;${day}\n`;
  csv += `Exportado em;${dateLabel}\n`;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const filename = `cartoes_day_${day}_${dateLabel}.csv`;
  if (navigator.msSaveBlob) { // IE10+
    navigator.msSaveBlob(blob, filename);
  } else {
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

// Botão Export CSV
if (exportCsvBtn) {
  exportCsvBtn.addEventListener("click", () => {
    const day = diaSelect.value;
    exportDayToCSV(day);
  });
}

// Botão Novo Mês: exporta (opcional) e limpa tudo
if (novoMesBtn) {
  novoMesBtn.addEventListener("click", () => {
    if (!confirm("Novo mês: você quer exportar o dia atual antes de apagar tudo? (OK = exportar e apagar / Cancel = só apagar)")) {
      // usuário cancelou -> perguntamos se quer apenas apagar sem exportar
      if (!confirm("Apagar tudo agora sem exportar?")) return;
      // apagar sem exportar
      Object.keys(localStorage).forEach(key => { if (key.startsWith("cartoes_day_")) localStorage.removeItem(key); });
      campos.forEach(c => c.value = "");
      updateTotal(0);
      gerarGrafico(Array(10).fill(0));
      alert("🧹 Todos os dados apagados. Pronto para novo mês.");
      return;
    }

    // Se chegou aqui, usuário quer exportar e apagar
    const day = diaSelect.value;
    exportDayToCSV(day);
    // aguardar 300ms pra garantir download iniciado (não garantido em todos navegadores, mas ajuda)
    setTimeout(() => {
      Object.keys(localStorage).forEach(key => { if (key.startsWith("cartoes_day_")) localStorage.removeItem(key); });
      campos.forEach(c => c.value = "");
      updateTotal(0);
      gerarGrafico(Array(10).fill(0));
      alert("✅ Exportado e apagado. Pronto para o novo mês.");
    }, 300);
  });
}

// Quando troca o dia, carrega valores desse dia
diaSelect.addEventListener("change", () => {
  const day = diaSelect.value;
  diaEscolhidoEl.textContent = day;
  loadValuesForDay(day);
  const { total, valores } = calcularTotal();
  updateTotal(total);
  gerarGrafico(valores);
});

// Gráfico
function gerarGrafico(valores) {
  const ctx = document.getElementById("grafico").getContext("2d");
  if (grafico) grafico.destroy();
  grafico = new Chart(ctx, {
    type: "bar",
    data: {
      labels: valores.map((_, i) => `Cartão ${i + 1}`),
      datasets: [{ label: "Valor (R$)", data: valores, borderWidth: 1 }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true } },
      plugins: { legend: { display: false } }
    }
  });
}

// Init
(function init() {
  const day = diaSelect.value;
  diaEscolhidoEl.textContent = day;
  loadValuesForDay(day);
  const { total, valores } = calcularTotal();
  updateTotal(total);
  gerarGrafico(valores);
})();
