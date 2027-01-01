/* DestekOfis — durum/kategori renkleri ve satır sıklığı (v2.0.2).
 * Airtable, monday.com ve Notion'da "tek seçimli" alanlar renkli görünür; kullanıcı "Aktif / Pasif / Bekliyor"u okumadan
 * tanır. Burada analizin durum ya da kategori dediği kolonların hücreleri renkli bir noktayla işaretlenir:
 *   olumlu (ödendi, aktif, tamamlandı) yeşil · olumsuz (iptal, pasif, gecikmiş) kırmızı · bekleyen (bekliyor, kısmen) sarı ·
 *   diğer değerler (ilçe, sınıf, marka) kendi sabit rengini alır — aynı değer her yerde aynı renktir.
 * React'in yazdığı metin düğümlerine dokunulmaz (sarmalanmaz, silinmez); yalnızca hücreye data-tone yazılır, rengi CSS
 * verir. Böylece React sonraki güncellemede hücreyi güvenle yeniler.
 * Satır sıklığı: Excel/Sheets/Airtable'daki gibi "Rahat / Sık" görünüm; tercih bu tarayıcıda hatırlanır. */
(() => {
  const HOF = window.HOF;
  if (!HOF) return;
  const GOOD = /\b(aktif|odendi|odenmis|odenmistir|tamamlandi|tamamlanmis|kapandi|kapatildi|onaylandi|onayli|geldi|evet|teslim edildi|yenilendi|tahsil edildi|sonuclandi|satildi|kabul|olumlu|basarili|bitti|tamam|gerceklestirildi|infaz|acildi)\b/;
  const BAD = /\b(pasif|iptal\w*|gecikmis|gecikti|gecikme|ayrildi|reddedildi|red|hayir|odenmedi|odenmemis|basarisiz|olumsuz|borclu|bloke|engelli|kayip|feragat|dusuruldu|vazgecti|hatali|ret)\b/;
  const WARN = /\b(bekliyor|beklemede|bekleyen|devam\w*|kismen|kismi|eksik|inceleme\w*|askida|ertelendi|acik|planlandi|yeni|surecte|islemde|taslak|onay bekliyor|hazirlaniyor|yolda|kargoda)\b/;
  const COLORED_ROLES = new Set(["status", "category"]);
  const HUES = 8;
  // Sekiz renk metinden seçilir; aynı iş listesinde yan yana duran iki durum aynı renge düşüyordu ("Montajda" ile "Ölçü Alındı").
  const OWN_HUE = { "olcu alindi": "h3" };
  const fold = value => HOF.fold ? HOF.fold(value) : String(value || "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ç/g, "c").replace(/ö/g, "o").replace(/ü/g, "u").replace(/[^a-z0-9]+/g, " ").trim();
  // person: kişi adı durum değildir ("Red Kit", "Ayşe Açık"); yalnız kendi sabit rengini alır.
  const toneOf = (value, person = false) => {
    const text = fold(value);
    if (!text || text === "—" || text === "-") return "";
    if (!person && GOOD.test(text)) return "good";
    if (!person && BAD.test(text)) return "bad";
    if (!person && WARN.test(text)) return "warn";
    if (Object.hasOwn(OWN_HUE, text)) return OWN_HUE[text];
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
    return `h${hash % HUES}`;
  };

  // Analizin verdiği roller: kolon adı → rol. Analiz henüz gelmediyse boş; gelince yeniden çizilir.
  let roles = new Map();
  // Veri sağlığı bulguları: kayıt anahtarı → (kolon → neden). Yalnız kolonu belli olan biçim bulguları (listelenen kayıtlar).
  let issuesByKey = new Map();
  // Sorumlu kolonu: analiz bunu role, kind ya da kategori kanıtıyla söyler (yeni ana ekranda baş harf dairesi).
  const isPerson = item => item.role === "responsible" || item.kind === "responsible" || (item.role === "category" && /^başlık kelimesi:.*sorumlu/.test(item.evidence?.[0] || ""));
  let people = new Set();
  const readRoles = analysis => {
    roles = new Map();
    for (const item of analysis?.columns || []) if (COLORED_ROLES.has(item.role) || (HOF.home && item.role === "responsible")) roles.set(item.column, item.role);
    people = new Set(HOF.home ? (analysis?.columns || []).filter(isPerson).map(item => item.column) : []);
    decorCache = { key: "" };
    issuesByKey = new Map();
    for (const issue of analysis?.quality?.issues || []) {
      if (!issue.column || !/^(invalid-|scientific|shifted)/.test(issue.id || "")) continue;
      for (const item of issue.items || []) {
        if (!item.key) continue;
        if (!issuesByKey.has(item.key)) issuesByKey.set(item.key, new Map());
        issuesByKey.get(item.key).set(issue.column, issue.title.replace(/^[^·]*· /, ""));
      }
    }
  };
  // Satırın kayıt anahtarı: React satırı data-key taşımaz; HOF.data satır sırası tabloyla aynı değildir. Bu yüzden ilk
  // hücrenin metniyle kayıt bulunur (kimlik ya da ad); eşleşme yoksa işaret konmaz.
  function rowKeys(rows) {
    const data = HOF.data?.rows || [];
    if (!data.length || !issuesByKey.size) return [];
    const wanted = new Map();
    for (const row of data) if (row.__hofKey && issuesByKey.has(row.__hofKey)) wanted.set(row.__hofKey, row);
    if (!wanted.size) return [];
    const heads = [...(rows[0]?.closest("table")?.querySelectorAll("thead th") || [])].map(th => HOF.columnOf(th));
    return [...rows].map(tr => {
      const cells = tr.children;
      for (const [key, row] of wanted) {
        let match = 0;
        for (let index = 0; index < Math.min(3, cells.length, heads.length); index += 1) {
          // 2.4.3: hücrenin ham değeri title'da (tutar kolonu ekranda biçimli gösterilir).
          if (String(row[heads[index]] ?? "").trim() === (cells[index].getAttribute("title") ?? cells[index].textContent).trim()) match += 1;
        }
        if (match >= Math.min(2, cells.length)) return key;
      }
      return "";
    });
  }
  HOF.on("insight", analysis => {
    readRoles(analysis);
    paint();
    if (HOF.home) HOF.grid?.update?.(); // süsün yeri kolon genişliğine girer
  });

  // ---------- Yeni ana ekranın süsleri (2.5.6) ----------
  // Hücrenin ve başlığın metnine, title'ına dokunulmaz: yalnız öznitelik ve stil değişkeni yazılır, çizimi CSS yapar.
  //   data-decor: pill (durum) · dot (kategori) · person (sorumlu; data-initials) · num (tutar, sağa yaslı) · paid (Ödenen çubuğu, --hof-pay) · rest (Kalan)
  //   data-late: geçmiş son tarih (durumu olumlu olmayan satırda)
  // Anlam yalnız analizin KESİN dediğinden alınır: Ödenen / Kalan, "Kalan = Toplam − Ödenen" bağıntısı o sekmede tuttuysa ve satırın kendi sayıları da tutuyorsa.
  const PAID = /(^| )(odenen|odenmis|odendi|tahsil edilen|tahsilat|yatan|yatirilan|alinan)( |$)/;
  const REST = /(^| )(kalan|bakiye)( |$)/;
  let decorCache = { key: "" };
  const byTab = list => {
    const tab = (HOF.activeTab && HOF.activeTab()) || "";
    return Object.hasOwn(list, tab) ? list[tab] : Object.keys(list).length === 1 ? Object.values(list)[0] : null;
  };
  function decorOf() {
    const analysis = HOF.insight?.();
    const tab = (HOF.activeTab && HOF.activeTab()) || "";
    const key = analysis ? `${analysis.generatedAt}|${tab}` : "";
    if (!key || !HOF.home) return { key: "", columns: new Map() };
    if (decorCache.key === key) return decorCache;
    const columns = new Map();
    const certain = new Set();
    for (const item of analysis.columns || []) {
      if (item.certainty === "kesin") certain.add(item.column);
      const kind = isPerson(item) ? "person" : item.role === "status" ? "pill" : item.role === "category" ? "dot" : item.role === "money" ? "num" : "";
      if (kind) columns.set(item.column, kind);
    }
    let split = null;
    const tabs = new Set((analysis.reasoning?.relations || []).map(item => item.tab));
    for (const item of analysis.reasoning?.relations || []) {
      if (item.tab !== tab && !(tabs.size === 1 && !tab)) continue;
      if (item.kind !== "difference" || item.parts?.length !== 1 || item.support < 0.95) continue;
      const pair = [item.target, item.parts[0]];
      const paid = pair.find(name => PAID.test(fold(name)) && !/(tarih|gun|no)/.test(fold(name)));
      const rest = pair.find(name => REST.test(fold(name)));
      if (paid && rest && paid !== rest && [item.base, paid, rest].every(name => columns.get(name) === "num" && certain.has(name))) split = { total: item.base, paid, rest };
    }
    const scope = byTab(analysis.kpis?.scopes || {});
    const card = scope?.cards?.find(item => item.id === "deadline" && item.meaning === "schedule");
    const status = scope?.primary?.status;
    const late = card && status && certain.has(card.column) && certain.has(status) ? { date: card.column, status } : null;
    decorCache = { key, columns, split, late };
    return decorCache;
  }
  // "₺12.449.450,75", "25000,00", "-5.000", "0" → sayı; emin olunamayan yazı null.
  const amount = text => {
    const bare = String(text).replace(/[₺\s]|TL/gi, "").replace("−", "-");
    if (!/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(bare)) return null;
    return Number(bare.replace(/\./g, "").replace(",", "."));
  };
  const raw = cell => cell.getAttribute("title") ?? cell.textContent;
  const mark = (node, name, value) => {
    if (value === null) {
      if (node.hasAttribute(name)) node.removeAttribute(name);
    } else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  };
  const vary = (node, name, value) => {
    if (node.style.getPropertyValue(name) !== value) value ? node.style.setProperty(name, value) : node.style.removeProperty(name);
  };
  const initials = text => text.split(/\s+/).filter(word => /^\p{L}/u.test(word)).map(word => word[0].toLocaleUpperCase("tr-TR")).slice(0, 2).join("") || /\p{N}/u.exec(text)?.[0] || ""; // harfi olmayan ad ("7"): dairede ilk rakamı
  const pen = document.createElement("canvas").getContext("2d");
  let penFont = "";
  const lengths = new Map();
  const lengthOf = text => {
    if (!lengths.has(text)) {
      if (lengths.size > 2000) lengths.clear();
      pen.font = penFont;
      lengths.set(text, Math.ceil(pen.measureText(text).width));
    }
    return lengths.get(text);
  };
  document.fonts?.ready?.then(() => {
    lengths.clear();
    if (HOF.home) paint();
  });
  function decorate(heads, names, rows) {
    const decor = decorOf();
    const kinds = names.map(name => decor.columns.get(name) || null);
    const at = name => (name ? names.indexOf(name) : -1);
    const split = decor.split && { total: at(decor.split.total), paid: at(decor.split.paid), rest: at(decor.split.rest) };
    const late = decor.late && { date: at(decor.late.date), status: at(decor.late.status) };
    heads.forEach((th, index) => mark(th, "data-decor", kinds[index]));
    const pill = kinds.indexOf("pill");
    if (pill >= 0 && rows[0]?.children[pill]) {
      const style = getComputedStyle(rows[0].children[pill]);
      const font = `600 ${style.fontSize} ${style.fontFamily}`;
      if (font !== penFont) lengths.clear();
      penFont = font;
    }
    const now = new Date();
    const today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    for (const row of rows) {
      const cells = row.children;
      for (let index = 0; index < cells.length; index += 1) {
        const cell = cells[index];
        const text = cell.textContent.trim();
        const filled = Boolean(text) && text !== "—" && text !== "-";
        const kind = kinds[index] && (filled || kinds[index] === "num") ? kinds[index] : null;
        mark(cell, "data-decor", kind);
        mark(cell, "data-initials", kind === "person" ? initials(text) || null : null);
        vary(cell, "--hof-pill", kind === "pill" ? `${lengthOf(text) + 18}px` : "");
        if (!split || split.total < 0 || split.paid < 0 || split.rest < 0 || (index !== split.paid && index !== split.rest)) vary(cell, "--hof-pay", "");
      }
      if (split && split.total >= 0 && split.paid >= 0 && split.rest >= 0 && cells[split.rest]) {
        const [total, paid, rest] = [split.total, split.paid, split.rest].map(index => amount(raw(cells[index]).trim()));
        const sure = total > 0 && paid !== null && rest !== null && Math.abs(total - paid - rest) < 0.02;
        if (sure) mark(cells[split.paid], "data-decor", "paid");
        vary(cells[split.paid], "--hof-pay", sure ? `${Math.max(0, Math.min(100, (100 * paid) / total)).toFixed(1)}%` : "");
        if (rest !== null) mark(cells[split.rest], "data-decor", rest === 0 ? "rest-none" : "rest");
      }
      const date = late && late.date >= 0 ? cells[late.date] : null;
      const day = date && /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(raw(date).trim());
      const past = day && Number(day[3]) * 10000 + Number(day[2]) * 100 + Number(day[1]) < today && late.status >= 0 && toneOf(cells[late.status].textContent) !== "good";
      for (const cell of cells) mark(cell, "data-late", past && cell === date ? "" : null);
    }
  }
  const DECOR_WIDTH = { pill: 18, dot: 15, person: 29 };

  function paint() {
    const analysis = HOF.insight?.();
    if (analysis && !roles.size) readRoles(analysis);
    const table = document.querySelector(".cases-panel .dynamic-table") || document.querySelector(".dynamic-table");
    if (table && !document.body.classList.contains("hof-free-mode")) {
      const heads = [...table.querySelectorAll("thead th")];
      const names = heads.map(th => HOF.columnOf(th));
      const colored = names.map(name => roles.has(name) || people.has(name));
      const rows = table.querySelectorAll("tbody tr");
      const keys = rowKeys(rows);
      if (HOF.home) decorate(heads, names, rows);
      for (let r = 0; r < rows.length; r += 1) {
        const cells = rows[r].children;
        const bad = keys[r] ? issuesByKey.get(keys[r]) : null;
        for (let index = 0; index < cells.length; index += 1) {
          const cell = cells[index];
          const tone = colored[index] ? toneOf(cell.textContent, people.has(names[index])) : "";
          if (tone) {
            if (cell.dataset.tone !== tone) cell.dataset.tone = tone;
          } else if (cell.dataset.tone) delete cell.dataset.tone;
          // Veri Sağlık Kontrolü (v2.0.2): biçimi bozuk hücre kırmızı işaretlenir, üzerine gelince neden yazar.
          const problem = bad?.get(names[index]);
          if (problem) {
            if (cell.dataset.bad !== problem) {
              cell.dataset.bad = problem;
              cell.title = problem;
            }
          } else if (cell.dataset.bad) {
            delete cell.dataset.bad;
            cell.removeAttribute("title");
          }
        }
      }
    }
    const selected = HOF.selectedCase?.();
    if (selected?.panel) flagBox(selected);
    if (selected?.panel) {
      for (const cell of selected.panel.querySelectorAll(".dynamic-detail-grid > div")) {
        const value = cell.querySelector(".detail-value");
        if (!value) continue;
        const column = HOF.columnOf(cell.querySelector(".detail-label"));
        const tone = roles.has(column) ? toneOf(value.textContent, people.has(column)) : "";
        if (tone) {
          if (value.dataset.tone !== tone) value.dataset.tone = tone;
        } else if (value.dataset.tone) delete value.dataset.tone;
      }
    }
    densityButton();
  }

  // ---------- İşaretlenen hata kaydı (v2.0.2) ----------
  // İçeri almada bozuk bulunan kayıt detay kartının üstünde sarı kutuyla görünür: neden ve "Sorun yok" (işareti kaldırır).
  function flagBox(selected) {
    const panel = selected.panel;
    const row = (HOF.data?.rows || []).find(item => item.__hofKey === selected.key);
    let box = panel.querySelector(":scope .hof-flag-box");
    if (!row?.__hofFlag) {
      box?.remove();
      return;
    }
    // 2.5.8 (T3-50): satırsız sayfadan dönünce React başlığı ve alanları panelin sonuna ekler; kutu başlığın üstünde kaldıysa yeniden yerine konur.
    const aboveHeader = box && box.compareDocumentPosition(panel.querySelector(".detail-header")) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (box && box.dataset.key === selected.key && !aboveHeader) return;
    box?.remove();
    box = HOF.el("div", { class: "hof-flag-box", "data-hof-ui": "", "data-key": selected.key });
    box.innerHTML = `<b>⚠ Bu kayıt içeri alınırken işaretlendi:</b> <span>${HOF.esc(row.__hofFlag)}</span><small>Kayıt takvime, son tarih uyarılarına ve göstergelere girmez. Değerleri düzeltin; doğruysa <b>Sorun Yok</b> deyin.</small>${HOF.can("records.edit") ? '<button type="button" class="hof-button hof-button-small" data-unflag>Sorun Yok</button>' : ""}`;
    box.querySelector("[data-unflag]")?.addEventListener("click", async () => {
      try {
        await HOF.api(`/api/workspace/records/${encodeURIComponent(selected.key)}/unflag`, { method: "POST", body: {} });
        HOF.toast("İşaret kaldırıldı; kayıt olağan akışa girdi.", { type: "success" });
        HOF.refreshData();
        HOF.refreshInsight?.();
      } catch (error) {
        HOF.toastError(error);
      }
    });
    const grid = panel.querySelector(".dynamic-detail-grid");
    if (grid) grid.before(box);
    else panel.appendChild(box);
  }

  // ---------- Satır sıklığı ----------
  const KEY = "hof.density";
  const read = () => {
    try {
      return localStorage.getItem(KEY) === "dense";
    } catch {
      return false;
    }
  };
  const apply = dense => {
    document.body.classList.toggle("hof-dense", dense);
    try {
      localStorage.setItem(KEY, dense ? "dense" : "comfortable");
    } catch {
      // gizli pencere: tercih bu oturumla sınırlı kalır
    }
    HOF.grid?.update?.();
  };
  function densityButton() {
    const heading = document.querySelector(".cases-panel > .panel-heading");
    if (!heading || document.body.classList.contains("hof-free-mode")) return;
    let button = heading.querySelector(":scope > .hof-density");
    if (!button) {
      button = HOF.el("button", { type: "button", class: "hof-density", "data-hof-ui": "" });
      button.addEventListener("click", () => {
        apply(!document.body.classList.contains("hof-dense"));
        densityButton();
      });
      heading.appendChild(button);
    }
    const dense = document.body.classList.contains("hof-dense");
    const label = dense ? "Rahat Görünüm" : "Sık Görünüm";
    if (button.getAttribute("aria-label") !== label) {
      button.setAttribute("aria-label", label);
      button.title = `${label} (satır yüksekliği)`;
      button.setAttribute("aria-pressed", String(dense));
      button.innerHTML = dense
        ? '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2 2.5h12M2 5.5h12M2 8h12M2 10.5h12M2 13.5h12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    }
  }
  if (read()) document.body.classList.add("hof-dense");

  HOF.onDom(paint);
  // width: süsün kolonda istediği ek yer (hof-grid.js otomatik genişliğe katar); key: genişliğin yeniden hesaplanma işareti.
  HOF.chips = { tone: toneOf, initials, paint, width: column => DECOR_WIDTH[decorOf().columns.get(column)] || 0, bold: column => decorOf().split?.rest === column, key: () => decorOf().key };
})();
