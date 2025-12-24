// Lista de reglas léxicas
const tokenRules = [
  // COMENTARIOS (Ignorados)
  {
    type: "Comentario Bloque",
    regex: /^\/\*[\s\S]*?\*\//,
    style: "hl-comment",
    pattern: "/* ... */",
    classCode: null,
  },
  {
    type: "Comentario Línea",
    regex: /^\/\/.*/,
    style: "hl-comment",
    pattern: "// ...",
    classCode: null,
  },

  // 1. PALABRA RESERVADA (Clase: 100)
  {
    type: "Palabra reservada",
    regex:
      /^(function|return|var|let|const|if|else|while|for|do|switch|case|default|break|continue|try|catch|finally|throw|new|this|class|extends|super|import|from|export|default|void|typeof|instanceof|in|of|async|await|true|false|null|undefined|NaN|console|alert|window|document|prompt)\b/,
    style: "hl-keyword",
    pattern: "Reservada",
    classCode: 100,
  },

  // 2. IDENTIFICADORES (Clase: 200)
  {
    type: "Identificador",
    regex: /^[a-zA-Z_$][a-zA-Z0-9_$]*/,
    style: "hl-func",
    pattern: "Identificador",
    classCode: 200,
  },

  // 3. PARENTESIS (Clase: 300 / 400)
  {
    type: "Pare_aper",
    regex: /^\(/,
    style: "hl-default",
    pattern: "(",
    classCode: 300,
  },
  {
    type: "Pare_cier",
    regex: /^\)/,
    style: "hl-default",
    pattern: ")",
    classCode: 400,
  },

  // CORCHETES (Clases: 450, 475)
  {
    type: "Corch_aper",
    regex: /^\[/,
    style: "hl-default",
    pattern: "[",
    classCode: 450,
  },
  {
    type: "Corch_cier",
    regex: /^\]/,
    style: "hl-default",
    pattern: "]",
    classCode: 475,
  },

  // 5. LLAVES (Clase: 500 / 800)
  {
    type: "Llav_aper",
    regex: /^\{/,
    style: "hl-default",
    pattern: "{",
    classCode: 500,
  },
  {
    type: "Llav_cier",
    regex: /^\}/,
    style: "hl-default",
    pattern: "}",
    classCode: 800,
  },

  // 6. LITERAL CADENA (Clase: 600)
  {
    type: "Literal",
    regex: /^"([^"]*)"|^'([^']*)'|^`([^`]*)`/,
    style: "hl-string",
    pattern: "Cadena",
    classCode: 600,
  },

  // 7. SIGNO PUNTUACION (Clase: 700)
  {
    type: "Signo puntuacion",
    regex: /^(;|,|:|\.)/,
    style: "hl-default",
    pattern: "Signo",
    classCode: 700,
  },

  // NÚMEROS (Clase: 900)
  {
    type: "Número",
    regex: /^\d+(\.\d+)?\b/,
    style: "hl-number",
    pattern: "Num",
    classCode: 900,
  },

  // OPERADORES (Clase: 950)
  {
    type: "Operador",
    regex:
      /^(===|==|!==|!=|>=|<=|\+\+|\-\-|\+=|\-=|&&|\|\||>|<|\+|\-|\*|\/|%|=)/,
    style: "hl-default",
    pattern: "Operador",
    classCode: 950,
  },
];

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// --- VISUAL (Highlighting) ---
function highlightCode(input) {
  let html = "";
  let cursor = 0;
  while (cursor < input.length) {
    let matchFound = false;
    let substring = input.slice(cursor);

    if (substring.startsWith("\n")) {
      html += "\n";
      cursor++;
      continue;
    }
    if (substring.startsWith(" ")) {
      html += " ";
      cursor++;
      continue;
    }

    for (const rule of tokenRules) {
      const match = substring.match(rule.regex);
      if (match) {
        html += `<span class="${rule.style}">${escapeHtml(match[0])}</span>`;
        cursor += match[0].length;
        matchFound = true;
        break;
      }
    }

    // --- CAMBIO: Si no hay match, es un ERROR visual ---
    if (!matchFound) {
      // Pintamos el caracter desconocido con la clase de error
      html += `<span class="hl-error">${escapeHtml(substring[0])}</span>`;
      cursor++;
    }
  }
  return html;
}

function updateEditor() {
  const input = document.getElementById("codeInput");
  const highlighting = document.getElementById("highlighting-content");
  const lineNumbers = document.getElementById("lineNumbers");

  let content = input.value;
  if (content[content.length - 1] === "\n") content += " ";

  highlighting.innerHTML = highlightCode(content);

  const lines = input.value.split("\n").length;
  lineNumbers.innerHTML = Array(lines)
    .fill(0)
    .map((_, i) => i + 1)
    .join("<br>");
}

function syncScroll(element) {
  const highlighting = document.getElementById("highlighting");
  highlighting.scrollTop = element.scrollTop;
  highlighting.scrollLeft = element.scrollLeft;
}

// --- ANALIZADOR + GENERADOR TS ---
function analizarCodigo() {
  const input = document.getElementById("codeInput").value;
  const tableBody = document.querySelector("#resultsTable tbody");
  const tsOutputDiv = document.getElementById("tsOutput");
  const statusMsg = document.getElementById("statusMsg");

  tableBody.innerHTML = "";
  tsOutputDiv.innerHTML = "";

  let cursor = 0;
  let tokensFound = 0;
  let errorsFound = 0; // Contador de errores
  let tsStringParts = [];

  let counters = {};
  let registry = {};
  let tableRegistry = {};

  while (cursor < input.length) {
    let matchFound = false;
    let substring = input.slice(cursor);

    const whitespace = substring.match(/^\s+/);
    if (whitespace) {
      cursor += whitespace[0].length;
      continue;
    }

    for (const rule of tokenRules) {
      const match = substring.match(rule.regex);
      if (match) {
        const lexema = match[0];
        const code = rule.classCode;

        if (code !== null) {
          const tableKey = `${code}|${lexema}`;
          if (!tableRegistry[tableKey]) {
            agregarFila(rule.type, lexema, rule.pattern);
            tableRegistry[tableKey] = true;
          }

          if (!counters[code]) counters[code] = 0;
          if (!registry[code]) registry[code] = {};

          let idAsignado;
          if (registry[code].hasOwnProperty(lexema)) {
            idAsignado = registry[code][lexema];
          } else {
            counters[code]++;
            idAsignado = counters[code];
            registry[code][lexema] = idAsignado;
          }

          tsStringParts.push(`Token(${code},${idAsignado})`);
          tokensFound++;
        }

        cursor += lexema.length;
        matchFound = true;
        break;
      }
    }

    // --- MANEJO DE ERRORES ---
    if (!matchFound) {
      const errorChar = substring[0];

      errorsFound++;
      cursor++;
    }
  }

  tsOutputDiv.textContent = tsStringParts.join("; ");

  // Mensaje de estado dinámico
  if (errorsFound > 0) {
    statusMsg.textContent = `Análisis finalizado con ${errorsFound} errores y ${tokensFound} tokens correctos.`;
    statusMsg.style.color = "#cc0000"; // Rojo
  } else {
    statusMsg.textContent = `Análisis completado correctamente. ${tokensFound} tokens detectados.`;
    statusMsg.style.color = "#333";
  }
}

// Función agregarFila modificada para aceptar un flag "isError"
function agregarFila(token, lexema, patron, isError = false) {
  const tbody = document.querySelector("#resultsTable tbody");
  const row = document.createElement("tr");

  // Si es error, agregamos la clase CSS especial
  if (isError) {
    row.classList.add("row-error");
  }

  let lexemaDisplay =
    lexema.length > 30 ? lexema.substring(0, 30) + "..." : lexema;

  row.innerHTML = `
    <td class="token-type">${token}</td>
    <td class="lexema">${escapeHtml(lexemaDisplay)}</td>
    <td class="patron">${patron}</td>
  `;
  tbody.appendChild(row);
}

// Lectura de Archivos
document.getElementById("fileInput").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;
  document.getElementById("fileNameDisplay").textContent = file.name;
  const reader = new FileReader();
  reader.onload = function (e) {
    const content = e.target.result;
    document.getElementById("codeInput").value = content;
    updateEditor();
    analizarCodigo();
  };
  reader.readAsText(file);
});

window.onload = updateEditor;
