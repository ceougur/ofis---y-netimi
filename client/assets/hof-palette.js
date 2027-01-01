/* DestekOfis — Hızlı Arama (2.3.0 İz 5.5; müşteri talebi 5): sol menünün üstünde "Ara" kutusu + Ctrl+K.
 * Dizin istemcideki tanımlardan türetilir (elle liste yok): Operasyon Merkezi düğmeleri (hof-workspace.js SIDE_ITEMS), modüllerin
 * sekmeleri ve işlemleri (her modül HOF.search.register ile kendi tanımından ekler) ve Rapor Merkezi'nin listesi (sunucudan; yetkiye
 * göre süzülmüş gelir). Eşleşme: her sözcük bir sözcük BAŞINA eşleşir ("alış f" → Alış Faturaları, Yeni Alış Faturası…), Türkçe harf
 * duyarsız (ı/i, İ/I, ş/s, ğ/g, ü/u, ö/o, ç/c). Yalnız yetkisi olan sonuçlar (HOF.can). Gruplu liste: Sayfa / İşlem / Rapor / Ayar.
 * Ok tuşları + Enter açar, Esc kapatır. 2.5.8 (T4-31): kişi adı da bulunur, hep en altta: açık tablodaki kayıtlar (ekrandaki satırlar) ve cariler (Cari Görüntüleme
 * yetkisiyle, Cari seçicisinin aramasından). Hücre araması tablonun kendi kutusundadır (Ctrl+Shift+F). */
(() => {
  "use strict";
  const HOF = window.HOF;
  const esc = HOF.esc;
  const GROUPS = ["Sayfa", "İşlem", "Rapor", "Ayar", "Kişi"];
  const PEOPLE_MAX = 8; // kaynak başına
  const PEOPLE_WAIT_MS = 200; // cari araması sunucuya gider: yazarken her harfte istek atılmaz
  const providers = [];
  let reportCache = { at: 0, promise: null };
  let box = null;
  let input = null;
  let panel = null;
  let results = [];
  let active = -1;
  let lastQuery = "";

  // Türkçe harf duyarsız katlama: "Alış" → "alis", "İŞLEM" → "islem".
  const FOLD = { ı: "i", i: "i", İ: "i", I: "i", ş: "s", Ş: "s", ğ: "g", Ğ: "g", ü: "u", Ü: "u", ö: "o", Ö: "o", ç: "c", Ç: "c", â: "a", î: "i", û: "u" };
  const fold = value =>
    String(value ?? "")
      .replace(/[ıiİIşŞğĞüÜöÖçÇâîû]/g, char => FOLD[char] || char)
      .toLowerCase()
      .replace(/[^a-z0-9+%₺/]+/g, " ")
      .trim();
  const words = value => fold(value).split(" ").filter(Boolean);

  /** Bir sorgu sözcüğü metnin herhangi bir sözcüğünün başına uyuyor mu. */
  const hits = (tokens, text) => {
    const list = words(text);
    return tokens.every(token => list.some(word => word.startsWith(token)));
  };

  /** Sağlayıcılardan girdileri toplar; her girdi { group, label, path, keywords, requires, run }. */
  function collect() {
    const items = [];
    for (const provider of providers) {
      try {
        for (const item of provider() || []) {
          if (!item || !item.label || typeof item.run !== "function") continue;
          if (item.requires && !HOF.can(item.requires)) continue;
          items.push({ group: GROUPS.includes(item.group) ? item.group : "Sayfa", label: String(item.label), path: String(item.path || ""), keywords: [].concat(item.keywords || []).map(String), run: item.run, create: item.create || null });
        }
      } catch {
        // bir sağlayıcı hata verirse öbürleri listelenir
      }
    }
    return items;
  }

  /** Rapor Merkezi listesi (yetkiye göre sunucudan süzülmüş); 60 sn önbellek. Yetkisi olmayanda istek atılmaz. */
  function reports() {
    if (!HOF.can("overview.view") && !HOF.can("bank.reports")) return Promise.resolve([]);
    if (reportCache.promise && Date.now() - reportCache.at < 60_000) return reportCache.promise;
    reportCache = {
      at: Date.now(),
      promise: HOF.api("/api/workspace/report-center", { background: true })
        // Açıklama dizine GİRMEZ (her açıklamada "cari", "hareket" geçer; "cari h" bütün raporları listelerdi) — yalnız ad ve grup.
        .then(catalog => (catalog.reports || []).map(report => ({ group: "Rapor", label: report.title, path: report.group, keywords: [`${report.group} Raporu`], run: () => HOF.reportCenter?.open(report.id) })))
        .catch(() => {
          reportCache.at = 0;
          return [];
        }),
    };
    return reportCache.promise;
  }

  // Açık tablodaki kayıtlar: ekrana gelmiş satırların adı (sunucu gizli sekmeyi ve silinen kaydı göndermez). Serbest sayfanın satırı kişi değildir.
  let records = { at: -1, list: [] };
  function recordHits(tokens) {
    if (records.at !== HOF.data.at) {
      const seen = new Set();
      records = { at: HOF.data.at, list: [] };
      for (const row of HOF.data.rows) {
        const tab = String(row.__sheet || "").trim();
        const label = row.__hofKey && !HOF.data.freeTabs?.has(tab) ? HOF.plans?.recordLabel?.(row) : "";
        const key = `${row.__hofKey}|${tab}|${label}`;
        if (!label || seen.has(key)) continue;
        seen.add(key);
        records.list.push({ label, tab, key: row.__hofKey, words: words(label) });
      }
    }
    const out = [];
    for (const item of records.list) {
      if (!tokens.every(token => item.words.some(word => word.startsWith(token)))) continue;
      out.push({ group: "Kişi", label: item.label, path: item.tab || "Tablo", run: () => HOF.revealRecord?.(item.key, { tab: item.tab, names: [item.label] }) });
      if (out.length === PEOPLE_MAX) break;
    }
    return out;
  }
  async function accountHits(query) {
    if (!HOF.can("accounts.view")) return [];
    const found = await HOF.api(`/api/workspace/accounts/search?q=${encodeURIComponent(query.trim())}`, { background: true }).catch(() => []);
    return found.slice(0, PEOPLE_MAX).map(item => ({ group: "Kişi", label: item.name, path: [HOF.uiLabel?.("side.accounts", "Cari") || "Cari", item.refNo ? `No ${item.refNo}` : ""].filter(Boolean).join(" · "), run: () => HOF.accounts?.open(item.id) }));
  }
  const personQuery = query => fold(query).replace(/[^a-z0-9]/g, "").length >= 2; // tek harf yarım ofisi listelerdi

  function score(item, tokens) {
    let total = 0;
    const labelWords = words(item.label);
    const first = tokens[0];
    if (labelWords[0]?.startsWith(first)) total += 6;
    for (const token of tokens) {
      if (labelWords.some(word => word.startsWith(token))) total += 3;
      else if (words(item.path).some(word => word.startsWith(token))) total += 2;
      else total += 1;
    }
    return total;
  }

  async function search(query) {
    const tokens = words(query);
    if (!tokens.length) return [];
    const items = [...collect(), ...(await reports())];
    const matched = items.filter(item => hits(tokens, `${item.label} ${item.path} ${item.keywords.join(" ")}`));
    const seen = new Set();
    return matched
      .filter(item => {
        const key = `${item.group}|${fold(item.label)}|${fold(item.path)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(item => ({ ...item, score: score(item, tokens) }))
      .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || b.score - a.score || a.label.localeCompare(b.label, "tr"))
      .slice(0, 60)
      .concat(personQuery(query) ? recordHits(tokens) : []);
  }

  /** Eşleşen sözcük başlarını vurgular (katlanmış karşılaştırma, özgün metin). */
  function highlight(text, tokens) {
    const parts = String(text).split(/(\s+)/);
    return parts
      .map(part => {
        if (!part.trim()) return esc(part);
        const folded = fold(part);
        const token = tokens.find(item => folded.startsWith(item));
        if (!token) return esc(part);
        // Katlama noktalama/parantez silebilir ("(Alınan)" → "alinan"): vurgu sınırı özgün dizgede, katlanmış karakter sayarak bulunur.
        let cut = 0;
        for (let seen = 0; cut < part.length && seen < token.length; cut += 1) if (fold(part[cut]).length) seen += 1;
        return `<mark>${esc(part.slice(0, cut))}</mark>${esc(part.slice(cut))}`;
      })
      .join("");
  }

  function place() {
    if (!panel || !input) return;
    const rect = input.closest(".hof-search-field").getBoundingClientRect();
    // 2.5.6: üst satırda dar kutu; panel ondan geniş olabilir ama ekrandan taşmaz.
    const width = HOF.home ? Math.min(380, window.innerWidth - 16) : Math.min(380, Math.max(260, window.innerWidth - rect.left - 16));
    panel.style.left = `${Math.round(HOF.home ? Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) : rect.left)}px`;
    panel.style.top = `${Math.round(rect.bottom + 6)}px`;
    panel.style.width = `${width}px`;
    panel.style.maxHeight = `${Math.max(160, window.innerHeight - rect.bottom - 24)}px`;
  }

  function render(query) {
    if (!panel) return;
    const tokens = words(query);
    if (!tokens.length) {
      panel.hidden = true;
      panel.innerHTML = "";
      return;
    }
    if (!results.length) {
      panel.innerHTML = `<p class="hof-search-empty">“${esc(query)}” için sonuç yok. Sayfa, işlem, rapor ya da kişi adı yazın (ör. “alış f”, “cari h”, “çek”).</p>`;
    } else {
      let index = -1;
      const groups = GROUPS.filter(group => results.some(item => item.group === group));
      panel.innerHTML = groups
        .map(
          group =>
            `<div class="hof-search-group">${esc(group)}</div><ol>${results
              .filter(item => item.group === group)
              .map(item => {
                index += 1;
                // Etiket tek bir span'dır: düğme flex olduğu için <mark> parçaları ayrı flex öğesi olup aralık (gap) almasın.
                return `<li><button type="button" class="hof-search-item${index === active ? " is-active" : ""}" data-index="${index}" role="option" aria-selected="${index === active}"><span class="hof-search-label">${highlight(item.label, tokens)}</span>${item.path ? `<span class="hof-search-path">${highlight(item.path, tokens)}</span>` : ""}</button></li>`;
              })
              .join("")}</ol>`,
        )
        .join("");
    }
    panel.hidden = false;
    place();
    panel.querySelector(".hof-search-item.is-active")?.scrollIntoView({ block: "nearest" });
  }

  let pending = 0;
  async function update() {
    const query = input.value;
    lastQuery = query;
    const request = ++pending;
    results = await search(query);
    if (request !== pending || lastQuery !== query) return;
    active = results.length ? 0 : -1;
    render(query);
    if (!personQuery(query)) return;
    await new Promise(resolve => setTimeout(resolve, PEOPLE_WAIT_MS));
    const people = request === pending ? await accountHits(query) : [];
    if (request !== pending || !people.length) return;
    results = [...results, ...people]; // en alta eklenir: seçili satır yerinde kalır
    if (active < 0) active = 0;
    render(query);
  }

  function close({ clear = false } = {}) {
    pending += 1; // yoldaki arama kapanan listeyi yeniden açmasın
    if (panel) {
      panel.hidden = true;
      panel.innerHTML = "";
    }
    results = [];
    active = -1;
    if (clear && input) input.value = "";
  }

  function run(index) {
    const item = results[index];
    if (!item) return;
    close({ clear: true });
    input?.blur();
    execute(item);
  }
  function execute(item) {
    try {
      const outcome = item.run();
      if (outcome && typeof outcome.catch === "function") outcome.catch(error => HOF.toastError(error));
    } catch (error) {
      HOF.toastError(error);
    }
  }

  const ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

  /** Arama kutusunu Operasyon Merkezi kartının üstüne kurar (hof-workspace.js installSidebar çağırır; kart varsa yüklemede de). */
  function mount(card = document.getElementById("hof-sidecard")) {
    if (!card || !HOF.user || document.getElementById("hof-search")) return;
    box = HOF.el("div", { id: "hof-search", class: "hof-search", role: "search" }, `<label class="hof-search-field"><span class="hof-search-icon" aria-hidden="true">${ICON}</span><input type="text" name="hofSearch" placeholder="${HOF.home ? "Sayfa, işlem, rapor ara…" : "Ara…"}" aria-label="Hızlı Arama: sayfa, işlem ya da rapor" autocomplete="off" spellcheck="false" aria-haspopup="listbox"><span class="hof-search-key" aria-hidden="true">Ctrl+K</span></label>`);
    input = box.querySelector("input");
    panel = HOF.el("div", { id: "hof-search-panel", class: "hof-search-panel", role: "listbox", "aria-label": "Hızlı Arama sonuçları", hidden: "" });
    const slot = HOF.home?.slot("top-search");
    if (slot) box.querySelector(".hof-search-field").title = "Hızlı Arama (Ctrl+K)";
    if (slot) slot.append(box);
    else card.parentNode.insertBefore(box, card);
    document.body.appendChild(panel);
    input.addEventListener("input", update);
    input.addEventListener("focus", () => {
      if (input.value.trim()) update();
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        close({ clear: true });
        input.blur();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!results.length) return;
        event.preventDefault();
        active = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
        render(input.value);
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (active >= 0) run(active);
      } else if (event.key === "Tab") close();
    });
    panel.addEventListener("mousedown", event => event.preventDefault());
    panel.addEventListener("click", event => {
      const button = event.target.closest("[data-index]");
      if (button) run(Number(button.dataset.index));
    });
    document.addEventListener("pointerdown", event => {
      if (!panel.hidden && !event.target.closest("#hof-search, #hof-search-panel")) close();
    });
    window.addEventListener("resize", () => !panel.hidden && place());
    window.addEventListener("scroll", () => !panel.hidden && place(), true);
  }

  // Ctrl+K (Cmd+K): kutuya odaklanır; pencere açıkken de çalışır (sayfanın tablo araması Ctrl+Shift+F'tedir, hof-search.js).
  document.addEventListener("keydown", event => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== "k") return;
    if (!input) mount();
    if (!input) return;
    event.preventDefault();
    event.stopPropagation();
    input.focus();
    input.select();
    if (input.value.trim()) update();
  }, true);

  HOF.search = {
    register: provider => {
      if (typeof provider === "function") providers.push(provider);
    },
    mount,
    close,
    fold,
    creates: () => creates().map(item => ({ label: item.label, path: item.path })),
    // Testler ve ekran dışı kullanım: sorguya göre sonuç listesi (etiket, grup, yol).
    query: async query => [...(await search(query)), ...(personQuery(query) ? await accountHits(query) : [])].map(item => ({ group: item.group, label: item.label, path: item.path })),
    open: () => {
      if (!input) mount();
      input?.focus();
    },
  };
  // ---------- Açılır menü (2.5.6; kullanıcı menüsü, + Yeni) ----------
  /** root: açık sınıfını (is-open) taşıyan kalıcı kap; düğmesi [data-menu-toggle], kalemleri `items`. İçi yeniden yazılabilir.
   * Açılınca ilk kaleme, kapanınca (Esc, Tab, kalem seçimi) düğmeye odaklanır; ↑ ↓ Home End gezer; dışarı basınca kapanır.
   * place verilirse kutu ekrana sabittir: açılışta ve boy değişince çağrılır, arkadaki sayfa kayınca menü kapanır. */
  HOF.popupMenu = (root, { items, place: position, onOpen }) => {
    const toggle = () => root.querySelector("[data-menu-toggle]");
    const entries = () => [...root.querySelectorAll(items)].filter(node => !node.disabled && node.getClientRects().length);
    const isOpen = () => root.classList.contains("is-open");
    const mark = open => {
      root.classList.toggle("is-open", open);
      toggle()?.setAttribute("aria-expanded", String(open));
    };
    const open = ({ last = false } = {}) => {
      onOpen?.();
      mark(true);
      position ? position() : root.scrollIntoView({ block: "nearest" }); // çekmecede kalemler düğmenin altına açılır
      entries().at(last ? -1 : 0)?.focus();
    };
    const shut = ({ focus = false } = {}) => {
      if (!isOpen()) return;
      if (focus) toggle()?.focus();
      mark(false);
    };
    root.addEventListener("click", event => {
      if (event.target.closest("[data-menu-toggle]")) isOpen() ? shut({ focus: true }) : open();
      // Kalemin işi bu dinleyiciden SONRA çalışır (kabın üstündeki dinleyici): açtığı pencere kapanınca odak düğmeye döner.
      else if (event.target.closest(items)) shut({ focus: true });
    });
    root.addEventListener("keydown", event => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!isOpen()) {
        if (!step || !event.target.closest("[data-menu-toggle]")) return;
        event.preventDefault();
        return open({ last: step < 0 });
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        return shut({ focus: true });
      }
      if (event.key === "Tab") return shut({ focus: true }); // düğmeden sıradakine geçilir
      const list = entries();
      const at = list.indexOf(event.target.closest(items));
      const next = step ? (at < 0 && step < 0 ? list.length - 1 : at + step) : { Home: 0, End: list.length - 1 }[event.key];
      if (next === undefined || !list.length) return;
      event.preventDefault();
      list[(next + list.length) % list.length].focus();
    });
    document.addEventListener("pointerdown", event => isOpen() && !root.contains(event.target) && shut());
    if (position) {
      window.addEventListener("resize", () => isOpen() && position());
      document.addEventListener("scroll", event => isOpen() && !root.contains(event.target) && event.target.contains(root) && shut(), true);
    }
    return { open, close: shut, isOpen };
  };

  // ---------- + Yeni (2.5.6; üst satır) ----------
  // Liste kaynağı yukarıdaki kayıtlardır: yalnız `create: { order, icon }` taşıyan işler, aynı run ve aynı yetkiyle. Hiç iş yoksa düğme yok.
  const creates = () => collect().filter(item => item.create).sort((a, b) => a.create.order - b.create.order);
  let newBox = null;
  let newItems = [];
  let newKey = "";
  function placeNew() {
    const menu = newBox.querySelector(".hof-new-menu");
    const rect = newBox.querySelector("[data-menu-toggle]").getBoundingClientRect();
    const top = Math.round(rect.bottom + 6);
    menu.style.top = `${top}px`;
    menu.style.left = `${Math.round(Math.max(8, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8)))}px`;
    menu.style.maxHeight = `${Math.max(160, window.innerHeight - top - 12)}px`;
  }
  function fillNew() {
    newItems = creates();
    newBox.querySelector(".hof-new-menu").innerHTML = newItems.map((item, index) => `<button type="button" role="menuitem" data-new="${index}"><span class="hof-new-icon" data-module="${esc(item.create.icon)}" aria-hidden="true">${HOF.sideIcon?.(item.create.icon) || ""}</span><span>${esc(item.label)}</span></button>`).join("");
  }
  function mountNew({ force = false } = {}) {
    const slot = HOF.user && HOF.home?.slot("top-new");
    if (!slot) return;
    // Yetki ya da tablo (Yeni Kayıt düğmesi) değişmedikçe kayıtlar yeniden sorulmaz.
    const key = `${HOF.user.id}|${Boolean(document.getElementById("hof-toolbar-new"))}`;
    if (!force && key === newKey) return;
    newKey = key;
    if (!creates().length) {
      newBox?.remove();
      return;
    }
    if (!newBox) {
      newBox = HOF.el("div", { class: "hof-new" }, '<button type="button" class="hof-new-toggle" data-menu-toggle aria-haspopup="menu" aria-expanded="false" aria-controls="hof-new-menu" title="Yeni"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg><span>Yeni</span></button><div class="hof-new-menu" id="hof-new-menu" role="menu" aria-label="Yeni"></div>');
      HOF.popupMenu(newBox, { items: ".hof-new-menu > *", onOpen: fillNew, place: placeNew });
      newBox.addEventListener("click", event => {
        const item = newItems[event.target.closest("[data-new]")?.dataset.new];
        if (item) execute(item);
      });
    }
    if (newBox.parentNode !== slot) slot.append(newBox);
  }
  HOF.on?.("user-changed", () => mountNew({ force: true }));
  HOF.on?.("profile", () => mountNew({ force: true }));

  HOF.whenReady?.(() =>
    HOF.onDom?.(() => {
      mount();
      mountNew();
    }),
  );
})();
