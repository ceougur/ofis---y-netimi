/* DestekOfis — sayfalar (v2.0.17; eski adıyla "veri oturumları", v2.0.1).
 * Şirketin tabloları ortadaki SAYFA şeridinde durur: her sayfa ayrı bir veri kümesidir (kendi Excel / Google Sheets
 * kaynağı, kolon rolleri, tarih anlamı, düzeltmeleri ve yeni kayıtları); ikinci Excel ikinci sayfa olur, veriler
 * birbirine karışmaz. Sayfalar şirkete aittir (şirket değişince şirketin sayfaları gelir). "+ Sayfa": Excel'den /
 * Google Sheets'ten aktar (ilk yüklemedeki ön izleme + kolon eşleme ekranıyla, VERİ sayfası) ya da Boş Sayfa (elle
 * doldurulan serbest ızgara). Hangi sayfada çalışıldığı kişiye özeldir ve sunucuda saklanır. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const FIRST_KEY = "dataset://ofis";
  const number = value => new Intl.NumberFormat("tr-TR").format(Number(value) || 0);
  const PENCIL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>';
  // Başka sayfadaki kayda git (2.0.25, müşteri: "Kayda Git yalnız ikinci sayfayı açıyor, o kayda gitmiyor"): sayfa
  // değişince ekran yeniden yüklenir; gidilecek kayıt sekme oturumuna yazılır, tablo gelince açılır.
  const REVEAL = "hof-reveal";
  const CHEVRON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';

  let state = null; // { current, sessions: [...], canManage }
  let pending = null;
  let removing = null; // bu pencerenin silmekte olduğu sayfa: kendi silme olayı "başkası sildi" sayılmaz
  let editing = ""; // adı düzenlenen sayfanın anahtarı (şeritte)
  let boxOpen = false; // yeni ana ekran: sayfa kutusu açık mı

  const canManage = () => Boolean(state?.canManage);
  const currentPage = () => state?.sessions.find(item => item.current) || null;
  const nameOf = item => item?.name || "Sayfa";
  const where = () => (HOF.home ? "Tablonun başındaki sayfa düğmesinden" : "Ortadaki sayfa şeridinden");
  // Tablodaki sayı: dosyadan gelen satırlar + programda eklenenler (rowCount yalnız dosyadakiler).
  const meta = item =>
    [`${number((item.rowCount || 0) + (item.recordCount || 0))} kayıt${item.recordCount ? ` (${number(item.recordCount)} yeni)` : ""}`, item.linked ? "Sheets'e bağlı" : ""].filter(Boolean).join(" · ");

  async function load() {
    if (!HOF.user) return null;
    if (!pending) {
      pending = HOF.api("/api/workspace/sessions")
        .then(data => {
          state = data;
          HOF.sessionCount = data.sessions.length;
          render();
          return data;
        })
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  }

  // ---------- Sayfaya geçiş ----------
  const placeOf = ({ tab = "", title = "", names = [], from = "" }) => ({ tab, title, names, from }); // HOF.revealRecord'un seçenekleri
  async function select(key, { reveal = null } = {}) {
    const target = state?.sessions.find(item => item.key === key);
    if (reveal?.caseKey && !target) {
      // Uyarının sayfası silinmiş (başka bir yönetici, başka bilgisayar): kayıt açık sayfada aranmaz, takvim yenilenir.
      HOF.toast(reveal.gone || "Bu uyarının sayfası silinmiş; uyarı listeden kaldırılıyor.", { type: "warn" });
      HOF.emit("dues:refresh");
      load().catch(() => {});
      return;
    }
    if (reveal?.caseKey && target.current) return HOF.revealRecord?.(reveal.caseKey, placeOf(reveal));
    if (!target || target.current) return;
    const pill = document.querySelector(`#hof-pages [data-pick="${CSS.escape(key)}"]`);
    pill?.classList.add("is-busy");
    document.querySelectorAll("#hof-pages button").forEach(button => (button.disabled = true));
    try {
      const result = await HOF.api("/api/workspace/sessions/select", { method: "POST", body: { key } });
      if (result.state) HOF.applyClientState(result.state);
      if (reveal?.caseKey) {
        try {
          sessionStorage.setItem(REVEAL, JSON.stringify({ key, caseKey: reveal.caseKey, ...placeOf(reveal), at: Date.now() }));
        } catch {
          // depolama kapalıysa yalnız sayfaya geçilir
        }
      }
      sessionStorage.setItem("hof-flash", `“${nameOf(target)}” sayfasına geçtiniz. Bu seçim yalnızca sizin ekranınızı değiştirir.`);
      location.reload();
    } catch (error) {
      document.querySelectorAll("#hof-pages button").forEach(button => (button.disabled = false));
      pill?.classList.remove("is-busy");
      HOF.toastError(error);
    }
  }

  // Hata olursa fırlatır (pencere içinde gösterilir); rename() aynı işi bildirimle yapar.
  async function renameStrict(key, value) {
    const name = String(value || "").replace(/\s+/g, " ").trim();
    const target = state?.sessions.find(item => item.key === key);
    if (!target) throw new Error("Sayfa bulunamadı; listeyi yenileyin.");
    if (!name) throw new Error("Sayfa adı boş olamaz.");
    if (name === target.name) return name;
    await HOF.api("/api/workspace/sessions/rename", { method: "POST", body: { key, name } });
    target.name = name;
    HOF.toast(`Sayfanın yeni adı: “${name}”. Tüm bilgisayarlarda görünür.`, { type: "success" });
    render();
    load().catch(() => {});
    return name;
  }
  async function rename(key, value) {
    try {
      await renameStrict(key, value);
      return true;
    } catch (error) {
      HOF.toastError(error);
      return false;
    }
  }

  async function remove(key) {
    const target = state?.sessions.find(item => item.key === key);
    if (!target || key === FIRST_KEY) return false;
    const ok = await HOF.confirm({
      title: "Sayfayı Sil",
      message: `“${nameOf(target)}” sayfası ve içindeki ${number(target.totalRowCount ?? target.rowCount)} kayıt, düzeltmeler ve uygulamada eklenen kayıtlar kalıcı olarak silinir. Cari, Kasa, stok, taksit, fatura, kullanıcılar, notlar ve görevler silinmez. Silmeden önce veritabanının tam yedeği alınır; bu sayfada çalışan kişiler başka bir sayfaya geçer.`,
      confirmLabel: "Sayfayı Sil",
      danger: true,
    });
    if (!ok) return false;
    removing = key;
    try {
      // 31e tur 7 N5: sayfadaki kayıtlara bağlı veri (tahsilat, not …) varsa sunucu adlarıyla söyler (409 bonds-unmatched); onaylanırsa onayla yinelenir.
      const send = confirm => HOF.api("/api/workspace/sessions/delete", { method: "POST", body: { key, ...(confirm ? { confirm: true } : {}) } });
      let result;
      try {
        result = await send(false);
      } catch (error) {
        if (error?.status !== 409 || error.data?.code !== "bonds-unmatched") throw error;
        const again = await HOF.confirm({ title: "Sayfayı Sil", message: `${String(error.message || "").replace(/\s*Onaylayarak yeniden deneyin\.$/, "")} Devam edilsin mi?`, confirmLabel: "Sayfayı Sil", danger: true });
        if (!again) {
          removing = null;
          return false;
        }
        result = await send(true);
      }
      const message = `“${nameOf(target)}” sayfası silindi (${number(result.removed)} kayıt). Yedek: ${result.backupName || "—"}`;
      if (target.current) {
        const data = await load().catch(() => null);
        const next = data?.sessions.find(item => item.key === data.current);
        sessionStorage.setItem("hof-flash", next ? `${message}. Açılan sayfa: “${nameOf(next)}”.` : message);
        location.reload();
        return true;
      }
      HOF.toast(message, { type: "success", timeout: 6000 });
      await load();
      removing = null;
      return true;
    } catch (error) {
      removing = null;
      HOF.toastError(error);
      return false;
    }
  }

  // ---------- + Sayfa: Excel'den / Google Sheets'ten (veri sayfası) / Boş Sayfa (serbest ızgara) ----------
  function openNew(source = "excel") {
    const picker = HOF.sources?.picker;
    closeAdd();
    if (source === "blank") {
      HOF.free?.open?.({ blankOnly: true });
      return;
    }
    if (!picker || !canManage()) return HOF.toast("Sayfa eklemek veri yönetimi yetkisi ister.", { type: "error" });
    const excel = source !== "sheets";
    const modal = HOF.modal({
      title: excel ? "Excel'den Yeni Sayfa" : "Google Sheets'ten Yeni Sayfa",
      eyebrow: "+ SAYFA",
      body: `<p class="hof-modal-text">${excel ? "Excel dosyası" : "Google Sheets tablosu"} <b>yeni bir sayfa</b> olarak açılır: ilk yüklemedeki gibi ön izleme ve kolon eşleme ekranından geçer (tarih kolonları tanınır; takvim, uyarılar, detay kartı ve raporlar bu sayfayı da kapsar). Şu anki sayfa verisiyle, düzeltmeleri ve kayıtlarıyla olduğu gibi kalır.</p>
        <div class="hof-data-import">${excel ? picker.dropHtml(true) : picker.linkHtml}</div>
        <p class="hof-modal-text hof-muted">${excel ? "Dosya" : "Tablo"} okunduktan sonra sayfaya ad verirsiniz; adı sonradan da değiştirebilirsiniz.</p>`,
    });
    if (excel) {
      const zone = modal.dialog.querySelector(".hof-drop");
      picker.wireDrop(zone, { session: true });
      zone.querySelector("input").addEventListener("change", () => modal.close(), { once: true });
      zone.addEventListener("drop", () => modal.close(), { once: true });
    } else {
      const form = modal.dialog.querySelector(".hof-link-form");
      form.addEventListener("submit", () => picker.sheetPattern.test(form.elements.url.value.trim()) && modal.close());
      picker.wireLink(form, { session: true });
      form.elements.url?.focus();
    }
  }

  // ---------- Orta alandaki sayfa şeridi ----------
  function pillsHtml() {
    return state.sessions
      .map(item => {
        if (editing === item.key) {
          return `<li class="hof-page is-editing">
            <form class="hof-page-edit" data-edit="${esc(item.key)}">
              <input type="text" name="name" value="${esc(item.name)}" maxlength="80" aria-label="Sayfanın yeni adı" autocomplete="off">
              <button type="submit" class="hof-button hof-button-small">Kaydet</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-edit-cancel>Vazgeç</button>
            </form>
          </li>`;
        }
        return `<li class="hof-page${item.current ? " is-current" : ""}">
          <button type="button" class="hof-page-pick" role="tab" aria-selected="${item.current}" data-pick="${esc(item.key)}" title="${esc(meta(item))}">
            <b>${esc(item.name)}</b><small>${esc(meta(item))}</small>
          </button>
          ${canManage() && (item.current || HOF.home) ? `<button type="button" class="hof-page-rename" data-rename="${esc(item.key)}" title="Sayfanın adını değiştir" aria-label="“${esc(item.name)}” sayfasının adını değiştir">${PENCIL}</button>` : ""}
          ${canManage() && (item.current || HOF.home) && item.key !== FIRST_KEY ? `<button type="button" class="hof-page-rename hof-page-delete" data-remove-page="${esc(item.key)}" title="Sayfayı Sil" aria-label="“${esc(item.name)}” sayfasını sil">${TRASH}</button>` : ""}
        </li>`;
      })
      .join("");
  }

  let node = null;
  // 2.4.3 (keşif A14): şerit sayfa listesi gelince çizilir; geç gelirse tabloyu ve detay kartını aşağı itiyordu (düzen kayması). Bu
  // kullanıcıya son açılışta şerit göründüyse liste gelene kadar aynı yükseklikte boş bir yer tutucu durur (is-pending); liste gelince
  // içi dolar. Hatırlanan bilgi yalnız bu tarayıcıda, kullanıcı başına (okunamazsa yer tutucu yok — eski davranış).
  const seenKey = () => `hof-pages-seen:${HOF.user?.id || "?"}`;
  const rememberSeen = shown => {
    try {
      if (shown) localStorage.setItem(seenKey(), "1");
      else localStorage.removeItem(seenKey());
    } catch {
      // depolama kapalı: yer tutucu kullanılmaz
    }
  };
  const seenBefore = () => {
    try {
      return localStorage.getItem(seenKey()) === "1";
    } catch {
      return false;
    }
  };
  let placeholder = false;
  const visible = () => {
    if (!state) return placeholder;
    const current = currentPage();
    return Boolean(state && current && (state.sessions.length > 1 || current.rowCount || current.recordCount || HOF.data?.freeTabs?.size));
  };
  function holdPlace() {
    if (state || node || !HOF.user || !seenBefore()) return;
    placeholder = true;
    node = HOF.el("section", { id: "hof-pages", class: "hof-pages is-pending", "aria-label": "Sayfalar", "aria-busy": "true" }, HOF.home ? openerHtml() : '<div class="hof-pages-head"><span>Sayfalar</span></div>');
    node.addEventListener("click", onClick);
    node.addEventListener("submit", onSubmit);
    node.addEventListener("keydown", onKey);
    place();
  }
  // İçerik alanının en üstüne (sekme şeridinin üstüne) yerleşir; paket alanı yeniden çizerse DOM izleyicisi düğümü
  // yeniden yerleştirir; içerik yalnızca render() ile değişir.
  function place() {
    const wrap = document.querySelector(".main-shell .content-wrap");
    if (!wrap || !node || !visible()) {
      if (node?.isConnected && !visible()) node.remove();
      return;
    }
    // 2.5.6: tablo kartının başlık satırındaki kap (serbest sayfada gizlenen .panel-heading'in dışında).
    const slot = HOF.home?.slot("pages");
    if (slot) {
      if (node.parentNode !== slot) slot.append(node);
      syncPicker();
      return;
    }
    // Sıra: başlık satırı → akıllı özet (#hof-summary) → tahsilat takvimi şeridi → sayfalar. Özet ve takvim kendilerini
    // başlığın hemen altına koyar; sayfa şeridi onların altına yerleşir (aynı yeri isteyen iki şerit DOM izleyicisiyle
    // birbirini sonsuz döngüde taşıyordu — v2.0.17 UI/UX denetimi bulgusu).
    const welcome = wrap.querySelector(":scope > .welcome-row");
    const prev = wrap.querySelector(":scope > .hof-payment-promises") || wrap.querySelector(":scope > #hof-summary") || welcome;
    const anchor = prev ? prev.nextElementSibling : wrap.firstElementChild;
    if (node === anchor) return;
    if (anchor) wrap.insertBefore(node, anchor);
    else wrap.appendChild(node);
  }

  function render() {
    placeholder = false;
    node?.classList.remove("is-pending");
    node?.removeAttribute("aria-busy");
    rememberSeen(visible());
    if (!visible()) {
      node?.remove();
      return;
    }
    if (!node) {
      node = HOF.el("section", { id: "hof-pages", class: "hof-pages", "aria-label": "Sayfalar" });
      node.addEventListener("click", onClick);
      node.addEventListener("submit", onSubmit);
      node.addEventListener("keydown", onKey);
    }
    const open = node.classList.contains("is-add-open");
    const typed = node.querySelector(".hof-page-edit")?.dataset.edit === editing ? node.querySelector(".hof-page-edit input").value : null;
    const keep = HOF.home ? focusMark() : null;
    // 2.5.2 D5 TUR 2: arşiv penceresinde ve devir düzeltme oturumunda '+ Sayfa' yok (yeni sayfa yazma isteğidir; arşiv yalnız görüntülenir). Arşivsiz pencerede birebir aynı.
    const html = `<div class="hof-pages-head"><span>Sayfalar</span><strong>${number(state.sessions.length)}</strong></div>
      <ul class="hof-pages-list" role="tablist">${pillsHtml()}</ul>
      ${HOF.archiveYear ? "" : `<div class="hof-pages-add">
        <button type="button" class="hof-pages-add-button" data-add aria-haspopup="menu" aria-expanded="${open}" aria-controls="hof-pages-menu" title="Yeni sayfa: Excel'den, Google Sheets'ten ya da boş"><span aria-hidden="true">+</span> Sayfa ${CHEVRON}</button>
        <div class="hof-pages-menu" id="hof-pages-menu" role="menu" ${open ? "" : "hidden"}>
          ${canManage() ? `<button type="button" role="menuitem" data-add-source="excel"><b>Excel'den Aktar</b><small>Veri sayfası: ön izleme, kolon rolleri, tarih uyarıları</small></button>
          <button type="button" role="menuitem" data-add-source="sheets"><b>Google Sheets'ten Aktar</b><small>Bağlı tablo; aralıklarla eşitlenir</small></button>` : ""}
          <button type="button" role="menuitem" data-add-source="blank"><b>Boş Sayfa</b><small>Excel gibi elle doldurulan serbest sayfa</small></button>
        </div>
      </div>`}`;
    const scroll = node.querySelector(".hof-pages-list")?.scrollTop || 0;
    drawing = true;
    node.innerHTML = HOF.home ? pickerHtml(html) : html;
    drawing = false;
    place();
    if (scroll) node.querySelector(".hof-pages-list").scrollTop = scroll;
    if (HOF.home && boxOpen) placeBox();
    if (editing) {
      const input = node.querySelector(".hof-page-edit input");
      if (input && document.activeElement !== input) {
        input.focus();
        if (typed === null) input.select();
        else input.value = typed; // liste arkada yenilendi: yazılan ad silinmez
      }
    } else if (keep) node.querySelector(keep)?.focus();
  }

  // ---------- Yeni ana ekran: tablonun başındaki sayfa düğmesi ve açılan kutusu ----------
  // Düğmenin yazısı Sayfa Başlığı'dır: ofis başlığı değiştirmişse o, değiştirmemişse sayfanın adı (dosya uzantısı yazılmaz).
  // Kutuda aynı liste ve "+ Sayfa" düğmeleri, tablonun kaynak bilgisi (arayüz paketinin gizli durum kartından) ve başlıklar durur.
  const PAGE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.500 14.500h17M9 9.500v10"/></svg>';
  const TITLES = [
    ["page.title", "Sayfa Başlığı"],
    ["categories.title", "Sekmeler Başlığı"],
    ["table.title", "Tablo Başlığı"],
    ["table.subtitle", "Tablo Açıklaması"],
  ];
  let drawing = false; // kutu yeniden yazılırken odağın kaybolması "dışarı çıkıldı" sayılmaz
  const bare = name => String(name || "").replace(/\.(xlsx?|xlsm|csv)$/i, "");
  const pickerTitle = () => HOF.labels?.manual?.("page.title") || bare(currentPage()?.name) || document.querySelector(".topbar .page-title")?.textContent.trim() || "Sayfa";
  function openerHtml() {
    const title = pickerTitle();
    return `<button type="button" class="hof-pages-open" data-pages-open aria-haspopup="dialog" aria-expanded="${boxOpen}" aria-controls="hof-pages-box" aria-label="${esc(`Sayfa: ${title}`)}" title="${esc(title)}">${PAGE_ICON}<span class="hof-pages-open-name">${esc(title)}</span>${CHEVRON}</button>`;
  }
  const pickerHtml = body => `${openerHtml()}
      <div class="hof-pages-box" id="hof-pages-box" role="dialog" aria-label="Sayfalar" ${boxOpen ? "" : "hidden"}>
        ${body}
        <div class="hof-pages-source" data-tone="${sourceOf().tone}"><i aria-hidden="true"></i><div><b>${esc(sourceOf().status)}</b><span>${esc(sourceOf().name)}</span></div><small>${esc(sourceOf().size)}</small></div>
        ${titlesHtml()}
      </div>`;
  // Durum kartı: "Senkron aktif" · kaynağın adı · "44 kayıt · 12 kolon".
  function sourceOf() {
    const card = document.querySelector(".sidebar .sync-card");
    const status = card?.querySelector(".sync-dot + span")?.textContent.trim() || "";
    const line = card?.querySelector("p[data-loc]");
    const size = line?.querySelector("strong")?.textContent.trim() || "";
    return { status, name: line ? line.textContent.replace(size, "").trim() : "", size, tone: /aktif/i.test(status) ? "good" : "wait" };
  }
  function titlesHtml() {
    if (!HOF.can("profile.manage") || !HOF.labels?.slot) return "";
    const items = TITLES.map(([key, name]) => [key, name, HOF.labels.slot(key)]).filter(([, , slot]) => slot);
    return `<div class="hof-pages-titles"><b>Başlıkları Düzenle</b>${items
      .map(([key, name, slot]) => `<button type="button" data-title-slot="${key}" ${slot.locked ? "disabled" : ""}><span>${name}</span><small>${esc(slot.locked || slot.manual || "Değiştirilmedi")}</small>${PENCIL}</button>`)
      .join("")}</div>`;
  }
  // Düğmenin yazısı ve kaynak bilgisi başka betiklerin yazdığı metinleri izler; değişmedikçe DOM'a dokunulmaz.
  function syncPicker() {
    const opener = node?.querySelector("[data-pages-open]");
    if (!opener) return;
    const title = pickerTitle();
    if (opener.title !== title) {
      opener.title = title;
      opener.setAttribute("aria-label", `Sayfa: ${title}`);
      opener.querySelector(".hof-pages-open-name").textContent = title;
      HOF.emit("page-title", title);
    }
    const line = node.querySelector(".hof-pages-source");
    if (!line) return;
    const source = sourceOf();
    if (line.dataset.tone !== source.tone) line.dataset.tone = source.tone;
    for (const [selector, text] of [["b", source.status], ["span", source.name], ["small", source.size]]) {
      const target = line.querySelector(selector);
      if (target.textContent !== text) target.textContent = text;
    }
    const titles = titlesHtml();
    const old = node.querySelector(".hof-pages-titles");
    if (boxOpen && (old?.dataset.html ?? "") !== titles) {
      const wrap = document.createElement("template");
      wrap.innerHTML = titles;
      const fresh = wrap.content.firstElementChild;
      if (fresh) fresh.dataset.html = titles;
      if (old && fresh) old.replaceWith(fresh);
      else if (fresh) node.querySelector(".hof-pages-box").append(fresh);
      else old?.remove();
    }
  }
  // Kutu düğmenin altında açılır; altta yer azsa yukarı kayar, hiçbir boyda ekrandan taşmaz.
  function placeBox() {
    const box = node?.querySelector(".hof-pages-box");
    if (!box || box.hidden) return;
    const from = node.querySelector("[data-pages-open]").getBoundingClientRect();
    const bottom = window.innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hof-alt-serit")) || 0) - 8;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hof-arsiv-serit")) || 0;
    box.style.maxHeight = `${Math.max(120, bottom - top - 8)}px`;
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    // Altına sığmıyorsa yanına açılır: düğme görünür kalır, ikinci tıkla kapanır.
    const beside = from.bottom + 6 + height > bottom && from.right + 6 + width <= window.innerWidth - 8;
    box.style.left = `${Math.max(8, Math.min(beside ? from.right + 6 : from.left, window.innerWidth - width - 8))}px`;
    box.style.top = `${Math.max(top + 8, Math.min(from.bottom + 6, bottom - height))}px`;
  }
  function openBox() {
    if (!node || boxOpen || !state) return;
    boxOpen = true;
    node.classList.add("is-open");
    node.querySelector(".hof-pages-box").hidden = false;
    node.querySelector("[data-pages-open]").setAttribute("aria-expanded", "true");
    syncPicker();
    placeBox();
    const current = node.querySelector(".hof-page.is-current .hof-page-pick");
    current?.scrollIntoView({ block: "nearest" });
    current?.focus();
  }
  function closeBox({ focus = false } = {}) {
    if (!node || !boxOpen) return;
    closeAdd();
    boxOpen = false;
    node.classList.remove("is-open");
    node.querySelector(".hof-pages-box").hidden = true;
    node.querySelector("[data-pages-open]").setAttribute("aria-expanded", "false");
    if (editing) {
      editing = "";
      render();
    }
    if (focus) node.querySelector("[data-pages-open]").focus();
  }
  // Kutu yeniden yazılınca odak aynı düğmede kalır.
  function focusMark() {
    const active = document.activeElement;
    if (!active || !node.contains(active)) return "";
    for (const name of ["pagesOpen", "pick", "rename", "removePage", "add", "addSource", "titleSlot"]) {
      if (!(name in active.dataset)) continue;
      const attribute = `data-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
      return active.dataset[name] ? `[${attribute}="${CSS.escape(active.dataset[name])}"]` : `[${attribute}]`;
    }
    return "";
  }
  const focusPage = key => document.querySelector(`#hof-pages [data-pick="${CSS.escape(key)}"]`)?.focus();

  function openAdd() {
    if (!node) return;
    node.classList.add("is-add-open");
    node.querySelector("[data-add]").setAttribute("aria-expanded", "true");
    node.querySelector(".hof-pages-menu").hidden = false;
    if (boxOpen) placeBox();
    node.querySelector(".hof-pages-menu [role=menuitem]")?.focus();
  }
  function closeAdd({ focus = false } = {}) {
    if (!node || !node.classList.contains("is-add-open")) return;
    node.classList.remove("is-add-open");
    node.querySelector("[data-add]")?.setAttribute("aria-expanded", "false");
    const menu = node.querySelector(".hof-pages-menu");
    if (menu) menu.hidden = true;
    if (boxOpen) placeBox();
    if (focus) node.querySelector("[data-add]")?.focus();
  }

  function onClick(event) {
    const target = event.target.closest("button");
    if (!target || target.disabled) return;
    if (target.hasAttribute("data-pages-open")) {
      if (boxOpen) closeBox();
      else openBox();
    } else if (target.dataset.titleSlot) {
      const anchor = node.querySelector("[data-pages-open]");
      closeBox({ focus: true });
      HOF.labels.edit(target.dataset.titleSlot, anchor);
    } else if (target.hasAttribute("data-add")) {
      if (node.classList.contains("is-add-open")) closeAdd();
      else openAdd();
    } else if (target.dataset.addSource) {
      closeBox({ focus: true });
      openNew(target.dataset.addSource);
    } else if (target.dataset.pick) {
      if (target.dataset.pick === currentPage()?.key) closeBox({ focus: true });
      else select(target.dataset.pick);
    } else if (target.dataset.removePage) {
      closeBox({ focus: true });
      remove(target.dataset.removePage);
    } else if (target.dataset.rename) {
      editing = target.dataset.rename;
      render();
    } else if (target.hasAttribute("data-edit-cancel")) stopEditing();
  }

  function stopEditing() {
    const key = editing;
    editing = "";
    render();
    focusPage(key);
  }

  async function onSubmit(event) {
    const form = event.target.closest("[data-edit]");
    if (!form) return;
    event.preventDefault();
    form.querySelectorAll("button, input").forEach(item => (item.disabled = true));
    const done = await rename(form.dataset.edit, form.elements.name.value);
    if (done) {
      editing = form.dataset.edit;
      stopEditing();
    } else form.querySelectorAll("button, input").forEach(item => (item.disabled = false));
  }

  function onKey(event) {
    if (boxOpen && !editing && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      const items = [...node.querySelectorAll(".hof-pages-box button:not(:disabled):not(.hof-page-rename)")].filter(item => item.getClientRects().length);
      const at = items.indexOf(document.activeElement);
      const next = at < 0 ? 0 : (at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      event.preventDefault();
      items[next]?.focus();
      return;
    }
    if (event.key !== "Escape") return;
    event.stopPropagation();
    if (editing) stopEditing();
    else if (node.classList.contains("is-add-open")) closeAdd({ focus: true });
    else closeBox({ focus: true });
  }

  document.addEventListener("mousedown", event => {
    if (node?.classList.contains("is-add-open") && !node.querySelector(".hof-pages-add").contains(event.target)) closeAdd();
    if (boxOpen && !node.contains(event.target)) closeBox();
  });
  // Tab ile kutunun dışına çıkılınca kutu kapanır.
  document.addEventListener("focusin", event => {
    if (boxOpen && !drawing && !node.contains(event.target)) closeBox();
  });
  window.addEventListener("resize", () => boxOpen && placeBox());
  window.addEventListener("scroll", event => boxOpen && !node.contains(event.target) && placeBox(), true);

  // ---------- Ayarlar → Veri → Sayfalar ----------
  async function section() {
    const data = await load().catch(() => null);
    if (!data || !canManage()) return null;
    const list = data.sessions;
    const html = `<section class="hof-data-section hof-session-section" id="hof-session-section">
        <h3>Sayfalar</h3>
        <p class="hof-modal-text hof-muted">Her sayfa ayrı bir veri kümesidir; tabloları, kaynağı, düzeltmeleri ve yeni kayıtları birbirine karışmaz. Sayfalar ${HOF.home ? "tablonun başındaki sayfa düğmesinden" : "ortadaki şeritten"} seçilir; yeni eklenen kullanıcılar en son açılan sayfayla başlar.</p>
        <p class="hof-session-shared"><b>Tüm Sayfalarda Ortak (şirkete ait):</b> cari, Kasa, stok, taksit, çek/senet, fatura, görevler, mesajlar, notlar ve ofis ayarları. Sayfa değiştirmek ya da silmek bunları etkilemez.</p>
        <ul class="hof-session-admin">${list
          .map(item => `<li data-session="${esc(item.key)}">
            <div class="hof-session-admin-info"><b>${esc(item.name)}</b>${item.current ? '<span class="hof-chip">Şu An Açık</span>' : ""}<small>${esc(meta(item))}${item.createdAt ? ` · açıldı ${esc(HOF.formatDateTime(item.createdAt))}` : ""}</small></div>
            <div class="hof-session-admin-actions">
              ${item.current ? "" : '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-s-open>Bu Sayfaya Geç</button>'}
              <button type="button" class="hof-button hof-button-small hof-button-ghost" data-s-rename>Adını Değiştir</button>
              ${item.key === FIRST_KEY ? "" : '<button type="button" class="hof-button hof-button-small hof-button-danger" data-s-delete>Sil</button>'}
            </div>
          </li>`)
          .join("")}</ul>
        <button type="button" class="hof-button hof-button-small" data-s-new>+ Excel'den Yeni Sayfa</button>
      </section>`;
    const wire = modal => {
      const root = modal.dialog.querySelector("#hof-session-section");
      root?.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;
        const key = button.closest("[data-session]")?.dataset.session;
        const item = state?.sessions.find(entry => entry.key === key);
        if (button.hasAttribute("data-s-new")) {
          modal.close();
          openNew("excel");
        } else if (button.hasAttribute("data-s-open") && item) {
          modal.close();
          select(key);
        } else if (button.hasAttribute("data-s-rename") && item) {
          HOF.formModal({
            title: "Sayfanın Adı",
            eyebrow: "SAYFA",
            intro: "Sayfanın adı sayfa listesinde görünür; tüm bilgisayarlarda aynıdır.",
            fields: [{ name: "name", label: "Sayfanın Adı", value: item.name, maxlength: 80, required: true, autofocus: true }],
            submitLabel: "Adı Kaydet",
            onSubmit: async values => {
              const name = await renameStrict(key, values.name);
              const title = root.querySelector(`[data-session="${CSS.escape(key)}"] .hof-session-admin-info b`);
              if (title) title.textContent = name;
            },
          });
        } else if (button.hasAttribute("data-s-delete") && item) {
          if (await remove(key)) root.querySelector(`[data-session="${CSS.escape(key)}"]`)?.remove();
        }
      });
    };
    return { html, wire };
  }

  // ---------- Canlı değişiklikler ----------
  // Başka bilgisayardaki veri değişikliği (yükleme, eşitleme, sekme) şeritteki kayıt sayısını değiştirebilir.
  const countsSoon = HOF.refresher(() => load(), { delay: 800, gap: 4000 });
  HOF.on("live:workspace.changed", change => {
    if (change?.kind === "source" || change?.kind === "records") return countsSoon();
    if (change?.kind !== "sessions") return;
    if (removing) return; // bu pencerenin kendi silmesi: remove() bildirir ve yeniden açar
    load().then(data => {
      // Çalışılan sayfa başka bir bilgisayarda silindiyse ekran sunucunun açtığı sayfayla yeniden açılır. 2.2.0 İz 1.2: liste isteği bu
      // pencerenin sayfasını taşır (?hofPage=); sayfa duruyorsa current odur — aynı hesabın öbür penceresinde yeni sayfa açılması ya da
      // seçilmesi "silindi" sayılmaz, yeni sayfa yalnız şeride eklenir. Silindi yalnız sayfa listeden kalktığında.
      const gone = data && HOF.datasetKey && !data.sessions.some(item => item.key === HOF.datasetKey);
      if (gone && data.current !== HOF.datasetKey && !removing) {
        const next = data.sessions.find(item => item.key === data.current);
        sessionStorage.setItem("hof-flash", `Çalıştığınız sayfa veri yöneticisi tarafından silindi; ${next ? `“${nameOf(next)}” sayfasına` : "başka bir sayfaya"} geçildi.`);
        location.reload();
      } else if (change.created && change.actorId !== HOF.user?.id) {
        HOF.toast(`${change.actorName || "Bir kullanıcı"} yeni bir sayfa açtı: “${change.created}”. ${where()} geçebilirsiniz.`, { timeout: 7000 });
      }
    }, () => {});
  });
  // Başka sayfadaki veri değişikliği (hof-live.js) o sayfanın şeritteki sayısını değiştirir.
  HOF.on("live:page.changed", change => {
    if (change?.kind === "source" || change?.kind === "records") countsSoon();
  });
  HOF.on("live:resync", () => load().catch(() => {}));
  // Canlı olay işlemi yapana gelmez: bu pencerede eklenen / silinen kayıt, tablo yenilenince sayıya yansır (2.5.8 T1-66).
  let tableRows = -1;
  HOF.on("rows", data => {
    const rows = data?.rows?.length || 0;
    if (tableRows >= 0 && rows !== tableRows) countsSoon();
    tableRows = rows;
  });

  // Yeniden yüklemeden sonra: bekleyen kayıt bu sayfanın tablosu gelince seçilir, görünür yere kaydırılır, detay kartı açılır.
  function revealPending() {
    let wish = null;
    try {
      wish = JSON.parse(sessionStorage.getItem(REVEAL) || "null");
      sessionStorage.removeItem(REVEAL);
    } catch {
      return;
    }
    if (!wish?.caseKey || Date.now() - Number(wish.at || 0) > 120_000) return;
    if (HOF.datasetKey && wish.key && HOF.datasetKey !== wish.key) return;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      stop();
      setTimeout(() => HOF.revealRecord?.(wish.caseKey, placeOf(wish)), 150);
    };
    const has = data => (data?.rows || []).some(row => row.__hofKey === wish.caseKey);
    const stop = HOF.on("rows", data => has(data) && go());
    if (has(HOF.data)) go();
    setTimeout(() => {
      if (done) return;
      stop();
      done = true;
      HOF.revealRecord?.(wish.caseKey, placeOf(wish));
    }, 20_000);
  }

  HOF.whenReady(() => {
    holdPlace();
    load().catch(() => {
      // Liste okunamadıysa yer tutucu boş bant olarak kalmaz.
      if (state || !placeholder) return;
      placeholder = false;
      node?.remove();
      node = null;
    });
    HOF.onDom(place);
    HOF.on("profile", syncPicker);
    revealPending();
  });
  HOF.sessions = { load, select, rename, remove, openNew, section, pages: () => state?.sessions || [] };
})();
