// --- Constantes y estado ---
const display = document.getElementById("display");
const resultEl = document.getElementById("result");
const historyList = document.getElementById("history-list");
const suggestionsList = document.getElementById("suggestions-list");

const basicModeBtn = document.getElementById("basic-mode");
const sciModeBtn = document.getElementById("sci-mode");
const basicGrid = document.querySelector(".basic-grid");
const sciGrid = document.querySelector(".sci-grid");

const STORAGE_KEY = "smartCalcHistory_v1"; // uso tipo localStorage[web:5][web:13][web:16]

let history = loadHistory();
let currentExpression = "";

// --- Utilidades de almacenamiento ---
function loadHistory() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

// --- Renderizado de historial ---
function renderHistory() {
  historyList.innerHTML = "";
  const lastItems = [...history].slice(-30).reverse(); // últimos 30
  lastItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = `${item.expr} = ${item.result}`;
    li.title = "Click para reutilizar esta expresión";
    li.addEventListener("click", () => {
      currentExpression = item.expr;
      display.value = currentExpression;
      resultEl.textContent = item.result;
    });
    historyList.appendChild(li);
  });
}

// --- Evaluación segura ---
function evaluateExpression(expr) {
  // Reemplazos para funciones científicas y constantes
  let jsExpr = expr
    .replace(/π|pi/gi, "Math.PI")
    .replace(/e\b/gi, "Math.E")
    .replace(/sin\(/gi, "Math.sin(")
    .replace(/cos\(/gi, "Math.cos(")
    .replace(/tan\(/gi, "Math.tan(")
    .replace(/log\(/gi, "Math.log10(");

  // Control básico contra caracteres raros
  if (!/^[0-9+\-*/().^! MathPIsenolgtabE]*$/.test(jsExpr)) {
    throw new Error("Expresión no válida");
  }

  // Potencias con ^ -> Math.pow
  jsExpr = jsExpr.replace(
    /(\d+(\.\d+)?|\bMath\.(PI|E)\b|\([^()]+\))\s*\^\s*(\d+(\.\d+)?|\bMath\.(PI|E)\b|\([^()]+\))/g,
    "Math.pow($1,$4)"
  );

  // Factorial simple n!
  jsExpr = jsExpr.replace(
    /(\d+)!/g,
    (match, n) => factorial(parseInt(n, 10))
  );

  // Eval (en este contexto, sobre nuestra cadena filtrada)
  // Referencia de uso de eval en calculadoras JS[web:5]
  // eslint-disable-next-line no-eval
  const value = eval(jsExpr);
  if (!isFinite(value)) throw new Error("Resultado no finito");
  return value;
}

function factorial(n) {
  if (n < 0 || n > 170) throw new Error("Factorial fuera de rango");
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

// --- Manejo de botones básicos ---
basicGrid.addEventListener("click", (e) => {
  const btn = e.target;
  if (btn.tagName !== "BUTTON") return;

  const value = btn.getAttribute("data-value");
  const action = btn.getAttribute("data-action");

  if (action === "clear") {
    currentExpression = "";
    display.value = "";
    resultEl.textContent = "";
    return;
  }

  if (action === "del") {
    currentExpression = currentExpression.slice(0, -1);
    display.value = currentExpression;
    return;
  }

  if (action === "equals") {
    if (!currentExpression.trim()) return;
    try {
      const res = evaluateExpression(currentExpression);
      resultEl.textContent = "= " + res;
      history.push({
        expr: currentExpression,
        result: res,
        timestamp: Date.now()
      });
      saveHistory();
      renderHistory();
      generateSuggestions();
      currentExpression = String(res);
      display.value = currentExpression;
    } catch (err) {
      resultEl.textContent = "Error";
    }
    return;
  }

  if (value) {
    currentExpression += value;
    display.value = currentExpression;
  }
});

// --- Manejo de botones científicos ---
sciGrid.addEventListener("click", (e) => {
  const btn = e.target;
  if (btn.tagName !== "BUTTON") return;

  const fn = btn.getAttribute("data-fn");
  const value = btn.getAttribute("data-value");

  if (value === "pi") {
    currentExpression += "π";
    display.value = currentExpression;
    return;
  }

  if (value === "e") {
    currentExpression += "e";
    display.value = currentExpression;
    return;
  }

  if (fn) {
    handleSciFunction(fn);
  }
});

function handleSciFunction(fn) {
  const lastNumberMatch = currentExpression.match(/(\d+(\.\d+)?)$/);
  const lastNumber = lastNumberMatch ? lastNumberMatch[1] : null;

  switch (fn) {
    case "sin":
    case "cos":
    case "tan":
    case "log":
      currentExpression += fn + "(";
      break;
    case "sqrt":
      currentExpression += "sqrt(";
      break;
    case "pow2":
      if (lastNumber) {
        currentExpression = currentExpression.replace(/(\d+(\.\d+)?)$/, `(${lastNumber}^2)`);
      } else {
        currentExpression += "^2";
      }
      break;
    case "pow3":
      if (lastNumber) {
        currentExpression = currentExpression.replace(/(\d+(\.\d+)?)$/, `(${lastNumber}^3)`);
      } else {
        currentExpression += "^3";
      }
      break;
    case "fact":
      if (lastNumber) {
        currentExpression = currentExpression.replace(/(\d+(\.\d+)?)$/, `${lastNumber}!`);
      } else {
        currentExpression += "!";
      }
      break;
    case "inv":
      if (lastNumber) {
        currentExpression = currentExpression.replace(/(\d+(\.\d+)?)$/, `1/(${lastNumber})`);
      } else {
        currentExpression = `1/(${currentExpression})`;
      }
      break;
    case "sign":
      if (lastNumber) {
        currentExpression = currentExpression.replace(/(\d+(\.\d+)?)$/, `(-${lastNumber})`);
      } else if (currentExpression) {
        currentExpression = `(-${currentExpression})`;
      }
      break;
  }

  display.value = currentExpression;
}

// --- Cambio de modo ---
basicModeBtn.addEventListener("click", () => {
  basicModeBtn.classList.add("active");
  sciModeBtn.classList.remove("active");
  basicGrid.classList.remove("hidden");
  sciGrid.classList.add("hidden");
});

sciModeBtn.addEventListener("click", () => {
  sciModeBtn.classList.add("active");
  basicModeBtn.classList.remove("active");
  sciGrid.classList.remove("hidden");
  basicGrid.classList.add("hidden");
});

// --- “IA” de sugerencias basadas en historial ---
// Estrategia sencilla: analizar últimos registros, encontrar patrones por operador dominante y tamaño,
// y proponer operaciones más complejas relacionadas.
function generateSuggestions() {
  suggestionsList.innerHTML = "";
  if (history.length < 2) {
    const li = document.createElement("li");
    li.textContent = "Usa la calculadora y aquí verás sugerencias inteligentes.";
    suggestionsList.appendChild(li);
    return;
  }

  const lastItems = [...history].slice(-15); // últimos 15
  const operatorStats = { "+": 0, "-": 0, "*": 0, "/": 0, "^": 0 };
  const functionStats = { sin: 0, cos: 0, tan: 0, log: 0, sqrt: 0 };
  let avgLength = 0;

  lastItems.forEach((item) => {
    const expr = item.expr;
    avgLength += expr.length;
    Object.keys(operatorStats).forEach((op) => {
      const matches = expr.split(op).length - 1;
      operatorStats[op] += Math.max(0, matches);
    });
    Object.keys(functionStats).forEach((fn) => {
      const matches = (expr.match(new RegExp(fn + "\\(", "g")) || []).length;
      functionStats[fn] += matches;
    });
  });

  avgLength /= lastItems.length;

  function topKey(statsObj) {
    return Object.entries(statsObj).sort((a, b) => b[1] - a[1])[0];
  }

  const [topOp, topOpCount] = topKey(operatorStats);
  const [topFn, topFnCount] = topKey(functionStats);

  const suggestions = [];

  if (topOpCount > 0) {
    const last = lastItems[lastItems.length - 1];
    const baseNumbers = last.expr.split(/[^0-9.]+/).filter(Boolean);
    const a = baseNumbers[0] || "10";
    const b = baseNumbers[1] || "5";

    // Sugerencia 1: operación más larga con el operador dominante
    suggestions.push({
      label: "Operación extensa",
      expr: `${a} ${topOp} ${b} ${topOp} (${a} ${topOp} ${b})`
    });

    // Sugerencia 2: combinar con potencia si hay muchas operaciones
    if (avgLength > 6) {
      suggestions.push({
        label: "Potencia combinada",
        expr: `(${a} ${topOp} ${b})^2`
      });
    }
  }

  if (topFnCount > 0) {
    const lastRes = lastItems[lastItems.length - 1].result;
    const base = Number.isFinite(lastRes) ? lastRes : 1;

    suggestions.push({
      label: `Composición con ${topFn}`,
      expr: `${topFn}(${Math.round(base)})`
    });
  } else {
    // Usuario usando solo básica: sugerir salto a científica
    const last = lastItems[lastItems.length - 1];
    const nums = last.expr.split(/[^0-9.]+/).filter(Boolean);
    const base = nums[0] || "10";
    suggestions.push({
      label: "Raíz cuadrada sugerida",
      expr: `sqrt(${base})`
    });
    suggestions.push({
      label: "Logaritmo sugerido",
      expr: `log(${base})`
    });
  }

  // Evitar duplicados y limitar a 5
  const uniqueSuggestions = [];
  const seen = new Set();
  for (const s of suggestions) {
    if (!seen.has(s.expr)) {
      uniqueSuggestions.push(s);
      seen.add(s.expr);
    }
    if (uniqueSuggestions.length >= 5) break;
  }

  // Render
  uniqueSuggestions.forEach((s) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${s.label}:</strong> ${s.expr}`;
    li.title = "Click para aplicar esta sugerencia";
    li.addEventListener("click", () => {
      currentExpression = s.expr;
      display.value = currentExpression;
      resultEl.textContent = "";
    });
    suggestionsList.appendChild(li);
  });

  if (!uniqueSuggestions.length) {
    const li = document.createElement("li");
    li.textContent = "Sin sugerencias nuevas por ahora.";
    suggestionsList.appendChild(li);
  }
}

// --- Inicialización ---
renderHistory();
generateSuggestions();
