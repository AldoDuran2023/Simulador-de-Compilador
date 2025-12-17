// Definición de reglas con sus CÓDIGOS DE CLASE
/*
  Cada objeto define una regla del analizador léxico.
  El analizador siempre intenta reconocer un token
  desde la posición actual del cursor.

  Campos:

  type: nombre del token (solo descriptivo)
  regex: expresión regular que DEBE coincidir al inicio (^)
  style: clase CSS para el resaltado
  pattern: descripción teórica del patrón
  classCode: código de clase para la tabla de símbolos (TS)
*/

// Lista de reglas léxicas
const tokenRules = [
  // COMENTARIOS (Ignorados)
  {
    type: "Comentario Bloque",
    // ^\/\*    -> debe empezar con /*
    // [\s\S]*? -> cualquier carácter (incluye saltos de línea)
    // *   -> cero o más veces (de forma no codiciosa)
    // ?  -> hace que el * sea no codicioso es decir que tome el mínimo necesario
    // \*\/     -> y terminar con */
    regex: /^\/\*[\s\S]*?\*\//,
    style: "hl-comment",
    pattern: "/* ... */",
    classCode: null, // no entra a la tabla de símbolos
  },
  {
    type: "Comentario Línea",
    /*
      ^\/\/   -> empieza con //
      .      -> excepto el salto de linea
      *      -> cualquier carácter hasta el fin de la línea
    */
    regex: /^\/\/.*/,
    style: "hl-comment",
    pattern: "// ...",
    classCode: null, // no entra a la tabla de símbolos
  },

  // 1. PALABRA RESERVADA (Clase: 100)
  {
    type: "Palabra reservada",
    // if palabra in lista reservadas
    /*
      ^(a|b|c)  -> debe coincidir exactamente con una de estas palabras
      \b        -> límite de palabra (evita functionX)
    */
    regex:
      /^(function|return|var|let|const|if|else|while|for|alert|console|rounded|import|from)\b/,
    style: "hl-keyword",
    pattern: "[Function, if, else, var...]",
    classCode: 100,
  },

  // 2. IDENTIFICADORES (Clase: 200)
  {
    type: "Identificador",
    /*
      ^[a-zA-Z_$]        -> primera letra válida
      [a-zA-Z0-9_$]*    -> letras o números posteriores cero o más veces
    */
    regex: /^[a-zA-Z_$][a-zA-Z0-9_$]*/,
    style: "hl-func",
    pattern: "Identificador",
    classCode: 200,
  },

  // 3. PARENTESIS APERTURA (Clase: 300)
  {
    type: "Pare_aper",
    regex: /^\(/, // carácter literal (
    style: "hl-default",
    pattern: "(",
    classCode: 300,
  },

  // 4. PARENTESIS CIERRE (Clase: 400)
  {
    type: "Pare_cier",
    regex: /^\)/,
    style: "hl-default",
    pattern: ")",
    classCode: 400,
  },

  // CORCHETES DE APERTURA Y CIERRE (Clases: 450, 475)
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

  // 5. LLAVE APERTURA (Clase: 500)
  {
    type: "Llav_aper",
    regex: /^\{/,
    style: "hl-default",
    pattern: "{",
    classCode: 500,
  },

  // 6. LITERAL CADENA (Clase: 600)
  {
    type: "Literal",
    /*
      ^"([^"]*)"  -> cadena entre comillas dobles
      [^"]        -> cualquier carácter excepto comilla doble
      |           -> o
      ^'([^']*)'  -> cadena entre comillas simples
      *           -> cualquier carácter excepto la comilla correspondiente 
    */
    regex: /^"([^"]*)"|^'([^']*)'/,
    style: "hl-string",
    pattern: "Cadena",
    classCode: 600,
  },

  // 7. SIGNO PUNTUACION (Clase: 700)
  {
    type: "Signo puntuacion",
    // \. -> punto literal except el salto de línea
    regex: /^(;|,|:|\.)/,
    style: "hl-default",
    pattern: "Signo",
    classCode: 700,
  },

  // 8. LLAVE CIERRE (Clase: 800)
  {
    type: "Llav_cier",
    regex: /^\}/,
    style: "hl-default",
    pattern: "}",
    classCode: 800,
  },

  // NÚMEROS (Clase: 900)
  {
    type: "Número",
    /*
      ^\d+        -> uno o más dígitos
      (\.\d+)?    -> parte decimal opcional y solo una vez   
      \b          -> límite de palabra
    */
    regex: /^\d+(\.\d+)?\b/,
    style: "hl-number",
    pattern: "Num",
    classCode: 900,
  },

  // OPERADORES (Clase: 950)
  {
    type: "Operador",
    /*
      Se ordenan de mayor a menor longitud
      para evitar conflictos (== antes que =)
    */
    regex: /^(===|==|=|>=|<=|>|<|\+|\-|\*|\/|%)/,
    style: "hl-default",
    pattern: "Operador",
    classCode: 950,
  },
];

function escapeHtml(text) {
  /*
    Evita que el código fuente rompa el HTML
    al mostrar símbolos como < > & etc.
  */
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// --- VISUAL (Highlighting) ---
/*
  Esta función solo pinta el código.
  Usa las mismas reglas léxicas,
  pero NO genera tokens ni TS.
*/
function highlightCode(input) {
  let html = "";
  let cursor = 0;
  while (cursor < input.length) {
    // Probar reglas léxicas
    let matchFound = false;
    // Texto restante desde el cursor
    let substring = input.slice(cursor);

    // manejo manual de espacios y saltos de línea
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

    // probar reglas léxicas
    for (const rule of tokenRules) {
      const match = substring.match(rule.regex);
      if (match) {
        html += `<span class="${rule.style}">${escapeHtml(match[0])}</span>`;
        cursor += match[0].length;
        matchFound = true;
        break;
      }
    }
    // carácter desconocido
    if (!matchFound) {
      html += escapeHtml(substring[0]);
      cursor++;
    }
  }
  return html;
}

function updateEditor() {
  // extraer el codigo fuente escrito en el text area
  const input = document.getElementById("codeInput");

  // 'highlighting': El elemento <code> donde inyectaremos el HTML con colores.
  const highlighting = document.getElementById("highlighting-content");

  // 'lineNumbers': El contenedor vertical a la izquierda para los números (1, 2, 3...).
  const lineNumbers = document.getElementById("lineNumbers");

  let content = input.value;

  // Si el usuario presiona "Enter" al final del archivo, el textarea crea una nueva línea,
  // pero el bloque <pre> de fondo a veces no la muestra hasta que escribes un caracter.
  // Para arreglarlo, si el último caracter es un salto de línea (\n), agregamos un espacio vacío extra.
  if (content[content.length - 1] === "\n") {
    content += " ";
  }

  // Llamamos a la función que usa Regex para envolver palabras en <span> y generar colores.
  // Luego, insertamos ese HTML generado en la capa de fondo.
  highlighting.innerHTML = highlightCode(content);

  // Calculamos cuántas líneas hay dividiendo el texto por los saltos de línea (\n).
  const lines = input.value.split("\n").length;

  // Generamos la lista de números:
  // Array(lines).fill(0) -> Crea un arreglo vacío del tamaño de las líneas.
  // .map((_, i) => i + 1) -> Rellena el arreglo con 1, 2, 3, etc.
  // .join("<br>") -> Une los números con saltos de línea HTML para que queden uno debajo del otro.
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
/*
  Función principal del compilador:
  - Recorre el código fuente
  - Genera tokens
  - Construye una tabla de símbolos sin duplicados
  - Asigna IDs únicos por clase
*/
function analizarCodigo() {
  const input = document.getElementById("codeInput").value; // código fuente
  const tableBody = document.querySelector("#resultsTable tbody"); // cuerpo de la tabla de resultados
  const tsOutputDiv = document.getElementById("tsOutput"); // div para la representación TS
  const statusMsg = document.getElementById("statusMsg"); // mensaje de estado

  // Limpiar resultados previos
  tableBody.innerHTML = "";
  tsOutputDiv.innerHTML = "";

  // inicializacion de variables
  let cursor = 0; // posición actual en el código fuente
  let tokensFound = 0; // contador de tokens válidos encontrados
  let tsStringParts = []; // partes de la representación TS

  // --- MEMORIA DEL COMPILADOR ---
  // counters[clase] = último ID usado
  let counters = {}; // contadores por clase

  // registry[clase][lexema] = ID asignado
  let registry = {}; // tabla de símbolos

  // Se crea un diccionario para evitar duplicados
  let tableRegistry = {}; // para evitar filas duplicadas en la tabla

  while (cursor < input.length) {
    // recorrer todo el código fuente
    // Probar reglas léxicas
    let matchFound = false; // si se encontró un token válido
    // Texto restante desde el cursor
    let substring = input.slice(cursor); // desde el cursor hasta el final

    // ignorar espacios
    const whitespace = substring.match(/^\s+/); // espacios al inicio
    // ignorar comentarios
    if (whitespace) {
      cursor += whitespace[0].length; // avanzar el cursor
      continue;
    }

    // probar cada regla léxica
    for (const rule of tokenRules) {
      // intentar hacer match con la regla actual
      const match = substring.match(rule.regex);
      if (match) {
        // Se encontró un token válido
        const lexema = match[0];
        // Código de clase del token
        const code = rule.classCode;

        // Ignorar comentarios
        if (code !== null) {
          // TABLA DE SÍMBOLOS SIN DUPLICADOS
          // Clave única: "código|lexema"
          const tableKey = `${code}|${lexema}`;
          // Agregar fila solo si no existe
          if (!tableRegistry[tableKey]) {
            agregarFila(rule.type, lexema, rule.pattern);
            // Marcar como agregado
            tableRegistry[tableKey] = true;
          }

          // ----- LÓGICA TS -----
          // Inicializar estructuras si es la primera vez
          if (!counters[code]) counters[code] = 0;
          if (!registry[code]) registry[code] = {};

          // Asignar ID único al lexema
          let idAsignado;

          // Si el lexema ya está registrado, reutilizamos su ID.
          if (registry[code].hasOwnProperty(lexema)) {
            // Reutilizar ID existente
            idAsignado = registry[code][lexema];
          } else {
            // Nuevo lexema: incrementar contador y asignar nuevo ID
            counters[code]++;
            idAsignado = counters[code];
            registry[code][lexema] = idAsignado;
          }

          // Construcción de la representación TS
          tsStringParts.push(`Token(${code},${idAsignado})`);
          tokensFound++;
        }

        cursor += lexema.length;
        matchFound = true;
        break;
      }
    }

    // carácter desconocido
    if (!matchFound) cursor++;
  }

  // Mostrar la representación de la tabla de símbolos
  tsOutputDiv.textContent = tsStringParts.join("; ");
  statusMsg.textContent = `Análisis completado. ${tokensFound} tokens procesados.`;
}

// Agrega una fila a la tabla de resultados
function agregarFila(token, lexema, patron) {
  const tbody = document.querySelector("#resultsTable tbody");
  const row = document.createElement("tr");
  let lexemaDisplay =
    lexema.length > 30 ? lexema.substring(0, 30) + "..." : lexema;
  row.innerHTML = `<td class="token-type">${token}</td><td class="lexema">${escapeHtml(
    lexemaDisplay
  )}</td><td class="patron">${patron}</td>`;
  tbody.appendChild(row);
}

// Escuchar cambios en el input de archivo
document.getElementById("fileInput").addEventListener("change", function (e) {
  const file = e.target.files[0];

  if (!file) {
    return;
  }

  // Mostrar el nombre del archivo
  document.getElementById("fileNameDisplay").textContent = file.name;

  const reader = new FileReader();

  // Cuando el archivo se termine de leer...
  reader.onload = function (e) {
    const content = e.target.result;

    // 1. Poner el contenido en el textarea
    const textarea = document.getElementById("codeInput");
    textarea.value = content;

    // 2. Actualizar visualmente el editor (colores y líneas)
    updateEditor();

    // 3. Ejecutar el análisis automáticamente (Opcional, pero recomendado)
    analizarCodigo();
  };

  // Leer el archivo como texto plano
  reader.readAsText(file);
});

window.onload = updateEditor;
