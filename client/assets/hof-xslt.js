/* DestekOfis — e-Belge görünümü önizlemesinin çizicisi (2.5.5). Tarayıcılar XSLT işlemcisini (XSLTProcessor) kaldırdığı için Entegratör Ayarları → Görünüm →
 * Önizle, programın kendi görünüm şablonunu (server/lib/einvoice/gorunum.mjs) burada yorumlar. Genel bir XSLT işlemcisi DEĞİLDİR: yalnız o şablonun kullandığı
 * öğeleri bilir; tanımadığı öğe, öznitelik, işlev ya da sayı kalıbında sessizce atlamaz, hata verir (test/hof-xslt-255.test.mjs listeyi şablonla karşılaştırır). */
(() => {
  "use strict";
  const HOF = (window.HOF = window.HOF || {});

  const XSL = "http://www.w3.org/1999/XSL/Transform";
  // Desteklenen xsl: öğeleri ve öznitelikleri.
  const ELEMENTS = {
    stylesheet: ["version", "exclude-result-prefixes"], output: ["method", "encoding", "indent"], "decimal-format": ["name", "decimal-separator", "grouping-separator"],
    template: ["name", "match"], param: ["name"], "call-template": ["name"], "with-param": ["name", "select"],
    choose: [], when: ["test"], otherwise: [], if: ["test"], "for-each": ["select"], "value-of": ["select"],
  };
  // Desteklenen XPath işlevleri; format-number ve position() burada (köşeli ayraç içinde position() yok), öbürleri tarayıcının document.evaluate'inde hesaplanır.
  const FUNCTIONS = ["concat", "substring", "string-length", "number", "position", "true", "format-number"];
  // Sayı kalıbı: "." binlik, "," ondalık ayırıcı; virgülden sonraki 0'lar en az, 0 + # en çok haneyi verir.
  const PATTERN = /^(###\.##0|##0),(?=[0#])(0*)(#*)$/;
  // Değişken · metin · sayı · işaret · for-each sırası · ad (önekli olabilir). Eksen (a::b), "|", "+", "-", "<" yoktur.
  const TOKEN = /\s*(?:(\$[\w-]+)|('[^']*'|"[^"]*")|(\d+)|(\.\.|!=|>=|[./@[\](),=>*])|(position\(\))|([\p{L}_][\p{L}\w.-]*(?::[\p{L}_][\p{L}\w.-]*)?))/uy;

  const POSITION = "position()"; // for-each'in sırası; çizici sayıyı yazar
  const unsupported = (kind, name) => new Error(`Görünüm şablonunda desteklenmeyen ${kind}: ${name}`);
  const isBlank = text => !/[^ \t\r\n]/.test(text); // &#160; boşluk sayılmaz

  function parse(text, what) {
    const doc = new DOMParser().parseFromString(String(text ?? ""), "application/xml");
    if (doc.querySelector("parsererror")) throw new Error(`${what} okunamadı (XML hatalı).`);
    return doc;
  }

  // İfadeyi parçalarına ayırır ve çizicinin sınırları içinde olduğunu denetler: { tokens, variable, pattern }.
  function analyse(text) {
    const tokens = [];
    TOKEN.lastIndex = 0;
    const source = String(text ?? "").trimEnd();
    while (TOKEN.lastIndex < source.length) {
      const match = TOKEN.exec(source);
      if (!match) throw unsupported("ifade", source);
      tokens.push(match[0].trim());
    }
    if (!tokens.length) throw unsupported("ifade", "(boş)");
    let pattern = "";
    if (tokens[0] === "format-number") {
      // format-number(<sayı>, 'kalıp', 'tr') yalnız ifadenin tamamı olabilir.
      const tail = tokens.splice(-5);
      if (tail[0] !== "," || tail[2] !== "," || tail[3] !== "'tr'" || tail[4] !== ")") throw unsupported("ifade", source);
      pattern = tail[1].slice(1, -1);
      if (!PATTERN.test(pattern)) throw unsupported("sayı kalıbı", pattern);
      tokens.splice(0, 2);
    }
    const variables = new Set();
    let relative = false;
    let depth = 0; // köşeli ayraç
    let operand = false; // önceki parça bir değerin sonu mu ("*", "and", "or" ancak o zaman işleçtir)
    tokens.forEach((token, index) => {
      const step = !depth && !["/", "@"].includes(tokens[index - 1]); // bağlama göre adresin ilk adımı olabilir
      const wasOperand = operand;
      operand = true;
      if (token[0] === "$" || token === POSITION) {
        if (depth) throw unsupported("ifade", source);
        if (token !== POSITION) variables.add(token);
      } else if (/^[\p{L}_]/u.test(token)) {
        if (wasOperand) {
          if (token !== "and" && token !== "or") throw unsupported("ifade", source);
          operand = false;
        } else if (tokens[index + 1] === "(") {
          if (!FUNCTIONS.includes(token) || token === "format-number") throw unsupported("işlev", `${token}()`);
          if (token === "position" || (tokens[index + 2] === ")") !== (token === "true")) throw unsupported("ifade", source);
        } else if (step) relative = true;
      } else if (token === "." || token === "..") relative ||= step;
      else if (token === "@") [relative, operand] = [relative || step, false];
      else if (token === "*") [relative, operand] = [relative || (step && !wasOperand), !wasOperand];
      else if (token === "[" || token === "]") [depth, operand] = [depth + (token === "[" ? 1 : -1), token === "]"];
      else if (!/^['"\d)]/.test(token)) operand = false;
    });
    // Değişken düğümse ifade o düğümün bağlamında okunur; ikinci bir bağlam (başka değişken ya da bağlama göre adres) aynı ifadede olamaz.
    if (variables.size > 1 || (variables.size && relative)) throw unsupported("ifade", source);
    return { source, tokens, variable: [...variables][0]?.slice(1) || "", pattern };
  }

  // Yuvarlama yarım yukarı, sayının en kısa ondalık yazımı üzerinden (toFixed ikili değere bakar: 0,50 × 41,05 = 20,525 → 20,52 yazardı).
  function formatNumber(value, pattern) {
    if (!Number.isFinite(value)) return String(value);
    const [, whole, min, extra] = PATTERN.exec(pattern);
    const max = min.length + extra.length;
    const [mantissa, exponent] = String(Math.abs(value)).split("e");
    const [head, tail = ""] = mantissa.split(".");
    let point = head.length + Number(exponent || 0);
    let digits = head + tail;
    if (point < 0) [digits, point] = ["0".repeat(-point) + digits, 0];
    digits = digits.padEnd(point + max + 1, "0");
    const rounded = String(BigInt(digits.slice(0, point + max)) + (digits[point + max] >= "5" ? 1n : 0n)).padStart(max + 1, "0");
    let fraction = rounded.slice(-max);
    while (fraction.length > min.length && fraction.endsWith("0")) fraction = fraction.slice(0, -1);
    const integer = whole.includes(".") ? rounded.slice(0, -max).replace(/\B(?=(\d{3})+$)/g, ".") : rounded.slice(0, -max);
    return `${value < 0 ? "-" : ""}${integer}${fraction && `,${fraction}`}`;
  }

  /** Faturanın XML'ini görünüm şablonuyla çizer; sayfanın tam metnini döner. Çıktı ağacı ayrı bir belgede kurulur: canlı sayfaya öğe eklenmez, betik çalışmaz. */
  function render(xml, xslt) {
    const source = parse(xml, "Belge");
    const sheet = parse(xslt, "Görünüm şablonu");
    const page = document.implementation.createHTMLDocument("");
    const root = sheet.documentElement;
    const templates = new Map();
    const parsed = new Map();
    const expression = text => parsed.get(text) || parsed.set(text, analyse(text)).get(text);

    // Önce şablonun tamamı denetlenir: desteklenmeyen öğe, çalışmayan bir dalda da olsa hatadır.
    if (root.namespaceURI !== XSL || root.localName !== "stylesheet") throw unsupported("kök öğe", root.nodeName);
    for (const node of [root, ...root.getElementsByTagName("*")]) {
      const name = node.localName;
      const xsl = node.namespaceURI === XSL;
      if (xsl ? !Object.hasOwn(ELEMENTS, name) : node.namespaceURI) throw unsupported("öğe", node.nodeName);
      for (const { name: key, value } of node.attributes) {
        if (/^xmlns(:|$)/.test(key)) continue;
        if (xsl ? !ELEMENTS[name].includes(key) : key.includes(":") || /[{}]/.test(value)) throw unsupported("öznitelik", `${node.nodeName}/@${key}`);
        if (xsl && (key === "select" || key === "test")) expression(value);
      }
      if (!xsl) continue;
      if (["param", "with-param", "value-of"].includes(name) && !(isBlank(node.textContent) && !node.children.length)) throw unsupported("içerik", node.nodeName);
      if (name === "decimal-format" && ["name", "decimal-separator", "grouping-separator"].map(key => node.getAttribute(key)).join(" ") !== "tr , .") throw unsupported("sayı düzeni", node.getAttribute("name"));
      if (name === "template") {
        if (node.hasAttribute("match") && node.getAttribute("match") !== "/") throw unsupported("eşleşme", node.getAttribute("match"));
        templates.set(node.getAttribute("match") || node.getAttribute("name"), node);
      }
    }

    // İfadeyi bağlamında (state: { node, position, params }) hesaplar; type: XPathResult türü.
    function evaluate(text, state, type) {
      const { tokens, variable, source: written } = expression(text);
      let context = state.node;
      let replacement = "";
      if (variable) {
        const value = state.params[variable];
        if (value === undefined) throw new Error(`Görünüm şablonunda tanımsız değişken: $${variable}`);
        if (Array.isArray(value)) [context, replacement] = value.length ? [value[0], "."] : [context, "(/..)"];
        else replacement = value.includes("'") ? `concat('${value.replaceAll("'", `',"'",'`)}','')` : `'${value}'`;
      }
      const path = tokens.map(token => (token[0] === "$" ? replacement : token === POSITION ? String(state.position) : token)).join(" ");
      try {
        return source.evaluate(path, context, prefix => root.lookupNamespaceURI(prefix), type, null);
      } catch (error) {
        throw new Error(`Görünüm şablonundaki ifade okunamadı: ${written}`, { cause: error });
      }
    }
    const isTrue = (node, state) => evaluate(node.getAttribute("test"), state, XPathResult.BOOLEAN_TYPE).booleanValue;
    const nodes = (text, state) => {
      const result = evaluate(text, state, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE);
      return Array.from({ length: result.snapshotLength }, (_, index) => result.snapshotItem(index));
    };
    function valueOf(text, state) {
      const { pattern } = expression(text);
      return pattern ? formatNumber(evaluate(text, state, XPathResult.NUMBER_TYPE).numberValue, pattern) : evaluate(text, state, XPathResult.STRING_TYPE).stringValue;
    }
    // with-param değeri: düğüm kümesi dizi olarak (belge sırasında), öbürleri metin olarak taşınır.
    function argument(text, state) {
      if (expression(text).pattern) return valueOf(text, state);
      return evaluate(text, state, XPathResult.ANY_TYPE).resultType === XPathResult.UNORDERED_NODE_ITERATOR_TYPE ? nodes(text, state) : valueOf(text, state);
    }
    // Şablonu yürütür; şablon yalnız verilen parametreleri görür, verilmeyen boş metindir.
    function call(name, given, target, state) {
      const template = templates.get(name);
      if (!template) throw new Error(`Görünüm şablonunda bulunamadı: ${name}`);
      const isParam = child => child.namespaceURI === XSL && child.localName === "param";
      const names = [...template.children].filter(isParam).map(child => child.getAttribute("name"));
      run([...template.childNodes].filter(child => !isParam(child)), target, { ...state, params: Object.fromEntries(names.map(key => [key, given[key] ?? ""])) });
    }

    function run(list, target, state) {
      for (const node of list) {
        if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
          if (!isBlank(node.data)) target.append(node.data);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.namespaceURI !== XSL) {
            const copy = page.createElement(node.localName);
            for (const { name, value } of node.attributes) if (!/^xmlns(:|$)/.test(name)) copy.setAttribute(name, value);
            target.append(copy);
            run(node.childNodes, copy, state);
          } else runXsl(node, target, state);
        }
      }
    }
    function runXsl(node, target, state) {
      switch (node.localName) {
        case "value-of":
          target.append(valueOf(node.getAttribute("select"), state)); // metin düğümü: belgedeki "<" yazı kalır
          break;
        case "if":
          if (isTrue(node, state)) run(node.childNodes, target, state);
          break;
        case "choose": {
          const branch = [...node.children].find(child => child.localName === "otherwise" || isTrue(child, state));
          if (branch) run(branch.childNodes, target, state);
          break;
        }
        case "for-each":
          nodes(node.getAttribute("select"), state).forEach((item, index) => run(node.childNodes, target, { ...state, node: item, position: index + 1 }));
          break;
        case "call-template": {
          const given = {};
          for (const child of node.children) given[child.getAttribute("name")] = argument(child.getAttribute("select"), state);
          call(node.getAttribute("name"), given, target, state);
          break;
        }
        default:
          throw unsupported("öğe", `${node.nodeName} (yeri)`);
      }
    }

    const output = page.createDocumentFragment();
    call("/", {}, output, { node: source, position: 1 });
    const html = output.firstElementChild;
    if (html?.localName !== "html") throw new Error("Görünüm şablonu sayfa üretmedi.");
    return `<!doctype html>${html.outerHTML}`;
  }

  HOF.xslt = { render };
})();
