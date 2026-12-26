/* DestekOfis — yeni ana ekranın iskeleti (2.5.6). Görünüş: hof-home.css.
 *
 * SÖZLEŞME (docs/devir/ana-ekran-tasarim/YAPIM-TASARIMI.md)
 * 1. Bütün yeni görünüm <html class="hof-home"> sınıfına bağlıdır; sınıfı yalnız bu dosya, hof-home.css geldiyse koyar. Biri gelmezse
 *    HOF.home tanımsız kalır ve eski ekran bütün olarak çalışır: yerleştiriciler `HOF.home?.slot("ad") || <eski hedef>` yazar.
 * 2. React'in düğümleri (data-loc) taşınmaz, silinmez, className'lerine durum yazılmaz; yerlerini CSS verir. Bir hof düğümünü yalnız kendi
 *    betiği yerleştirir; ikinci bir betik taşırsa ikisi sonsuza dek birbirini geri alır.
 * 3. HOF.home.slot(ad) kabı verir (gerekiyorsa o anda kurar). Kaplar data-hof-ui taşır: içlerindeki değişiklik HOF.onDom'u UYANDIRMAZ;
 *    kabın içini çizen betik kendi olayını dinler.
 *      Üst satır, soldan sağa: top-company · top-date · top-collapse · (boşluk) · top-search · top-report · top-new · [React'in zili]
 *      strip: Tahsilat Takvimi · pages: sayfa seçici · foot: akıllı özet, sonra sayfalama · side-tabs / side-panels: sağ sütun
 *      empty-head / empty-ghost: Excel yokken tablonun başlığı ve gri izi (yalnız CSS ile görünür)
 * 4. Sağ sütunun sekmeleri: HOF.home.side.register({ id, label, order, render(panel), visible(), count() })
 *      order: küçük olan solda (Başlarken 10, Kart Özeti 20, Bugün 30, Görevler 40). render(panel): sekme her açıldığında ve
 *      side.refresh(id)'de, kalıcı <section> düğümüyle çağrılır. visible() / count(): side.refresh()'te yeniden sorulur; count 0 / "" ise sayı yok.
 *      side.select(id) kullanıcı seçimi gibi açar; side.current() açık sekme; side.isOpen(id).
 *    "Kart Özeti" (id: card) React'in .detail-panel'idir: yalnız CSS ile gizlenir, DOM'da kalır (seçim, belge, yarım not durur).
 *    Açık sekme <html data-hof-side="…"> özniteliğindedir. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const root = document.documentElement;
  // CSS'in geldiğinin işareti: hof-home.css :root { --hof-home-css: 1 }.
  if (!HOF || !getComputedStyle(root).getPropertyValue("--hof-home-css").trim()) return;
  root.classList.add("hof-home");

  // ---------- Kaplar ----------
  const div = (name, attrs = {}) => HOF.el("div", { class: `hof-home-${name}`, "data-home-slot": name, ...attrs });
  const TOP_ORDER = ["top-company", "top-date", "top-collapse", "top-space", "top-search", "top-report", "top-new"];
  const slots = {
    top: div("top"),
    ...Object.fromEntries(TOP_ORDER.map(name => [name, div(name)])),
    strip: div("strip"),
    pages: div("pages"),
    foot: div("foot"),
    "side-tabs": div("side-tabs", { role: "tablist", "aria-label": "Kayıt ve Günlük İşler" }),
    "side-panels": div("side-panels"),
    "empty-head": div("empty-head"),
    "empty-ghost": div("empty-ghost", { "aria-hidden": "true" }),
  };
  slots.top.append(...TOP_ORDER.map(name => slots[name]));
  slots["empty-head"].innerHTML = "<strong>Çalışma Tablosu</strong><span>Henüz Sayfa Yok</span>";

  // Kap yerindeyse DOM'a dokunulmaz. "Yerinde" = doğru ebeveynin çocuğu: kardeş sırası şart koşulmaz (React araya kendi düğümünü
  // ekleyebilir); sıra yalnız ilk konuşta verilir.
  const settle = (node, parent, before) => {
    if (parent && node.parentNode !== parent) parent.insertBefore(node, before && before.parentNode === parent ? before : null);
  };
  function build() {
    const wrap = document.querySelector(".main-shell .content-wrap");
    if (!wrap) return;
    const topbar = document.querySelector(".main-shell > .topbar");
    settle(slots.top, topbar, topbar?.querySelector(":scope > .top-actions"));
    const welcome = wrap.querySelector(":scope > .welcome-row");
    settle(slots.strip, wrap, welcome ? welcome.nextSibling : wrap.firstChild);
    settle(slots.pages, wrap, slots.strip.nextSibling);
    const grid = wrap.querySelector(":scope > .workspace-grid");
    const cases = grid?.querySelector(":scope > .cases-panel");
    settle(slots["empty-head"], cases, cases?.firstChild);
    settle(slots["empty-ghost"], cases, slots["empty-head"].nextSibling);
    settle(slots.foot, cases, cases?.querySelector(":scope > .panel-footer"));
    settle(slots["side-tabs"], grid, grid?.querySelector(":scope > .detail-panel"));
    settle(slots["side-panels"], grid, null);
  }
  const slot = name => {
    build();
    const node = slots[name];
    return node?.isConnected ? node : null;
  };

  // ---------- Sağ sütunun sekmeleri ----------
  const tabs = new Map();
  let chosen = ""; // kullanıcının (ya da kayda gitmenin) seçtiği sekme; boşsa ekranın hâline göre
  let shown = "";
  const ask = (fn, fallback) => {
    if (typeof fn !== "function") return fallback;
    try {
      return fn();
    } catch (error) {
      console.error("[DestekOfis]", error);
      return fallback;
    }
  };
  const ordered = () => [...tabs.values()].sort((a, b) => a.order - b.order);
  const isVisible = tab => Boolean(tab) && Boolean(ask(tab.visible, true));
  const automatic = () => (root.classList.contains("hof-no-data") && isVisible(tabs.get("start")) ? "start" : "card");
  const current = () => (isVisible(tabs.get(chosen)) ? chosen : automatic());

  function paintTab(tab) {
    if (!tab.button) {
      tab.button = HOF.el("button", { type: "button", role: "tab", id: `hof-home-tab-${tab.id}`, class: "hof-home-tab", "data-home-tab": tab.id }, "<span></span><b></b>");
      if (tab.render) {
        tab.panel = HOF.el("section", { role: "tabpanel", id: `hof-home-panel-${tab.id}`, class: "hof-home-panel", "data-home-panel": tab.id, "aria-labelledby": tab.button.id, hidden: true });
        tab.button.setAttribute("aria-controls", tab.panel.id);
        slots["side-panels"].append(tab.panel);
      }
    }
    const [label, badge] = tab.button.children;
    if (label.textContent !== tab.label) label.textContent = tab.label;
    const count = String(ask(tab.count, "") || "");
    if (badge.textContent !== count) badge.textContent = count;
    badge.hidden = !count;
    tab.button.hidden = !isVisible(tab);
  }
  function paint({ force = "" } = {}) {
    const list = ordered();
    list.forEach(paintTab);
    const buttons = list.map(tab => tab.button);
    if (buttons.some((button, index) => slots["side-tabs"].children[index] !== button)) slots["side-tabs"].replaceChildren(...buttons);
    const open = current();
    const changed = open !== shown;
    shown = open;
    if (root.getAttribute("data-hof-side") !== open) root.setAttribute("data-hof-side", open);
    for (const tab of list) {
      const on = tab.id === open;
      tab.button.setAttribute("aria-selected", String(on));
      tab.button.tabIndex = on ? 0 : -1;
      if (!tab.panel) continue;
      tab.panel.hidden = !on;
      // Görünmeyen sekmenin içeriği belgede kalmaz (gizlenen Başlarken listesi, kapatılan yetki).
      if (tab.button.hidden && tab.panel.firstChild) tab.panel.replaceChildren();
      if (on && (changed || force === tab.id || force === "*")) ask(() => tab.render(tab.panel));
    }
  }
  function select(id, { focus = false } = {}) {
    if (!isVisible(tabs.get(id))) return false;
    chosen = id;
    paint();
    if (focus) tabs.get(id).button.focus();
    return true;
  }
  slots["side-tabs"].addEventListener("click", event => {
    const button = event.target.closest("[data-home-tab]");
    if (button) select(button.dataset.homeTab);
  });
  // Şerit tek Tab durağıdır; sekmeler arasında ← → Home End ile gezilir.
  slots["side-tabs"].addEventListener("keydown", event => {
    const ids = ordered().filter(isVisible).map(tab => tab.id);
    const at = ids.indexOf(event.target.closest?.("[data-home-tab]")?.dataset.homeTab);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: ids.length - 1 }[event.key];
    if (at < 0 || next === undefined) return;
    event.preventDefault();
    select(ids[(next + ids.length) % ids.length], { focus: true });
  });
  const side = {
    register(tab) {
      if (!tab?.id || tabs.has(tab.id)) return;
      tabs.set(tab.id, { order: 100, ...tab });
      paint();
    },
    select,
    current: () => shown,
    isOpen: id => shown === id,
    // Görünürlük ve sayılar yeniden sorulur; id verilirse o panel (açıksa) yeniden çizilir, verilmezse yalnız şerit.
    refresh: id => paint({ force: id || "" }),
  };
  side.register({ id: "card", label: "Kart Özeti", order: 20 });
  // Satıra basınca kart öne gelir (serbest sayfanın arka planda seçtiği kayıt hariç, hof-free.js).
  document.addEventListener("click", event => {
    if (HOF.quietSelect || !event.target.closest?.(".dynamic-table tbody tr") || event.target.closest("[data-hof-ui]")) return;
    select("card");
  });

  // ---------- Alttaki lisans / veri düzeni şeridi ----------
  // Şerit altta, ortada sabittir (hof-license.js her tazelemede yeniden kurar); ekran onun yüksekliği kadar yukarıda biter.
  let bars = [];
  const measureBars = () => {
    const top = Math.min(window.innerHeight, ...bars.filter(bar => bar.isConnected).map(bar => bar.getBoundingClientRect()).filter(rect => rect.height).map(rect => rect.top));
    const value = `${Math.max(0, Math.ceil(window.innerHeight - top))}px`;
    if (root.style.getPropertyValue("--hof-alt-serit") !== value) root.style.setProperty("--hof-alt-serit", value);
  };
  const barSize = typeof ResizeObserver === "function" ? new ResizeObserver(measureBars) : null;
  function watchBars() {
    const now = [...document.querySelectorAll("body > .hof-license-bar, body > .hof-banner")];
    if (now.length === bars.length && now.every((bar, index) => bar === bars[index])) return;
    barSize?.disconnect();
    bars = now;
    bars.forEach(bar => barSize?.observe(bar));
    measureBars();
  }
  window.addEventListener("resize", measureBars);

  HOF.home = { slot, side };
  HOF.onDom(() => {
    build();
    watchBars();
  });
})();
