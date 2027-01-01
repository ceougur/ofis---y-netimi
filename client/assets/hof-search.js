/* DestekOfis — akıllı arama: Türkçe karakter duyarsız eşleşme, Enter ile ilk sonuca gitme (gerekirse sonucun sekmesine
 * geçerek), Ctrl+Shift+F kısayolu (Ctrl+K 2.3.0'dan beri menü üstündeki Hızlı Arama'nındır; hof-palette.js). */
(() => {
  "use strict";
  const HOF = window.HOF;

  // İpucu verideki gerçek kolon adlarından gelir ("Hasta no, ad soyad veya telefon ara…"; hof-insight.js).
  const placeholder = () => (HOF.searchPlaceholder ? HOF.searchPlaceholder() : "Tabloda ara…");
  // 2.5.6 (S-256-F2e): üst satırda yer azsa yarım kalan yazı yerine kısa ipucu; uzunu kutunun üstünde durunca okunur.
  const SHORT_HINT = "Tabloda ara…";
  let hint = "";
  let brush = null;
  function fitHint(input) {
    let short = false;
    if (HOF.home && input.clientWidth) {
      const style = getComputedStyle(input);
      brush ||= document.createElement("canvas").getContext("2d");
      brush.font = style.font;
      short = brush.measureText(hint).width > input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    }
    input.placeholder = short ? SHORT_HINT : hint;
    // Kutudaki kısayol yazısı yeni ekranda yer kaplamasın diye gizlidir; bilgisi burada durur.
    input.title = HOF.home ? `${short ? `${hint}\n` : ""}Enter: ilk sonuca git · Ctrl+Shift+F: aramaya geç` : "";
  }
  function install() {
    const input = document.querySelector(".search-field input");
    if (!input) return;
    const text = placeholder();
    if (hint !== text || (input.placeholder !== text && input.placeholder !== SHORT_HINT)) {
      hint = text;
      input.setAttribute("aria-label", text.replace(/…$/, ""));
      fitHint(input);
    }
    if (input.dataset.hofSearch) return;
    input.dataset.hofSearch = "1";
    if (HOF.home && typeof ResizeObserver === "function") new ResizeObserver(() => fitHint(input)).observe(input);
    const field = input.closest(".search-field");
    if (field && !field.querySelector(".smart-search-hint")) field.appendChild(HOF.el("span", { class: "smart-search-hint", text: "Enter · ilk sonuca git  ·  Ctrl+Shift+F" }));
    // Enter: açık sekmedeki ilk sonuca, açık sekmede sonuç yoksa sonucu olan ilk sekmedeki ilk kayda gider (v1.7.0: "Tümü"
    // sekmesi olmadığından arama her sekmeyi tarar; sekme düğmeleri eşleşme sayısını gösterir).
    input.addEventListener("keydown", async event => {
      if (event.key !== "Enter") return;
      const query = HOF.normalize(input.value);
      if (!query) return;
      const rows = [...document.querySelectorAll(".dynamic-table tbody tr")];
      // 2.4.3 (keşif A18): tutar hücresi biçimli gösterilir (25.000,00); ham değer hücrenin title'ında — ikisinde de aranır.
      const rowText = row => `${row.textContent} ${[...row.cells].map(cell => cell.getAttribute("title") || "").join(" ")}`;
      const match = rows.find(row => HOF.normalize(rowText(row)).includes(query));
      if (match) {
        HOF.table?.revealRow(match);
        if (!match.classList.contains("selected")) match.click();
        HOF.flashRow(match);
        return;
      }
      // Paketin arama kuralıyla aynı: küçük harfe çevrilmiş değerlerde geçiyor mu (sekmeye geçince tabloda görünsün).
      const exact = input.value.trim().toLocaleLowerCase("tr-TR");
      const order = HOF.tabLabels ? HOF.tabLabels() : [];
      const rank = row => {
        const index = order.indexOf(String(row.__sheet || "").trim());
        return index < 0 ? order.length : index;
      };
      const hits = (HOF.data?.rows || []).filter(row => row.__hofKey && Object.values(row).join(" ").toLocaleLowerCase("tr-TR").includes(exact));
      if (!hits.length) return HOF.toast("Eşleşen kayıt bulunamadı.");
      hits.sort((a, b) => rank(a) - rank(b));
      await HOF.revealRecord?.(hits[0].__hofKey, { keepSearch: true, tab: String(hits[0].__sheet || "").trim(), names: [HOF.plans?.recordLabel?.(hits[0])] });
    });
  }

  // v2.0.11: arama kutusunun her noktası (büyüteç, ipucu satırı, iç boşluklar, ⌘K) yazmayı başlatır. Önceden yalnız
  // ortadaki ince yazı şeridi tıklanabiliyordu; kutunun alt yarısına basınca odak gelmiyordu.
  const SEARCH_BOXES = ".search-field, .hof-picker-search, .hof-chat-search";
  document.addEventListener("mousedown", event => {
    if (event.button !== 0) return;
    const box = event.target.closest?.(SEARCH_BOXES);
    if (!box || event.target.closest("input, button, select, textarea, a")) return;
    const input = box.querySelector("input");
    if (!input || input.disabled) return;
    event.preventDefault();
    input.focus();
    const end = input.value.length;
    try { input.setSelectionRange(end, end); } catch { /* type=search bazı tarayıcılarda seçim desteklemez */ }
  }, true);

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "f") {
      const input = document.querySelector(".search-field input");
      if (!input) return;
      event.preventDefault();
      input.focus();
      input.select();
    }
  });
  HOF.on("insight", install);
  HOF.whenReady(() => HOF.onDom(install));
})();
