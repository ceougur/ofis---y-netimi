/* DestekOfis — Teklif ve Sipariş (2.5.8; plan docs/devir/2.5.8-TEKLIF-PLANI.md, uçlar /api/workspace/offers).
 * Sol menüdeki Teklif'ten ve Fatura penceresinin üstündeki Faturalar · Teklifler · Siparişler seçiminden açılır (S-258-47 = C): liste, form, belge görünümü ve kabul penceresi.
 * Teklif ve sipariş para, stok, defter yazmaz. Toplamlar sunucunun hesabından gelir (faturayla aynı hesap); kalan miktarlar da sunucudan okunur. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const API = "/api/workspace/offers";
  let modal = null;
  let meta = null;
  let metaLocal = "";
  let listDates = null;
  const lists = HOF.listGate();
  const newView = () => ({ mode: "list", kind: "offer", state: "", q: "", from: "", to: "", preset: "", sort: "date", list: null, listError: "", id: "", doc: null, form: null });
  const view = newView();

  // Sol menüdeki ad (Banka'nın hemen altındaki kalem); yönetici kalemle değiştirebilir.
  const moduleName = () => HOF.uiLabel?.("side.offers", "Teklif") || "Teklif";
  const canView = () => HOF.can("offers.view");
  // Arşiv yılında ve Devri Yenile oturumunda yazma yetkisi listeden düşer (HOF.archivePermissions): düğmelerin tamamı buna bağlıdır.
  const canManage = () => canView() && HOF.can("offers.manage");
  const canDo = (doc, action) => canManage() && doc?.can?.[action] === true;
  const body = () => modal?.dialog.querySelector("[data-offers]");
  const NAMES = {
    offer: { one: "Teklif", many: "Teklifler", add: "+ Yeni Teklif", date: "Teklif Tarihi", list: "Teklif Listesi" },
    order: { one: "Sipariş", many: "Siparişler", add: "+ Yeni Sipariş", date: "Sipariş Tarihi", list: "Sipariş Listesi" },
  };
  const names = (kind = view.kind) => NAMES[kind] || NAMES.offer;

  // ---------- Yazım ----------
  const TWO = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const PRICE = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const QTY = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
  const curMoney = (value, currency = "TRY") => (currency === "TRY" ? HOF.formatMoney(value) : `${TWO.format(Number(value) || 0)} ${currency}`);
  const curPrice = (value, currency = "TRY") => (currency === "TRY" ? `₺${PRICE.format(Number(value) || 0)}` : `${PRICE.format(Number(value) || 0)} ${currency}`);
  const qtyText = value => QTY.format(Number(value) || 0);
  // Kutudaki sayı: binlik ayraç yok, ondalık virgül ("1,5"); sunucu aynı yazımı okur.
  const inputNum = value => (value === "" || value === null || value === undefined ? "" : String(value).replace(".", ","));
  const priceInput = value => (value === "" || value === null || value === undefined ? "" : PRICE.format(Number(value) || 0));
  const dayText = value => (value ? HOF.formatDate(value) : "");
  const shiftDay = (iso, days) => {
    const [y, m, d] = String(iso).split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  };
  // Pencere gece yarısını geçince sunucunun bugünü aynı gün farkıyla ilerler (fatura penceresindeki kural).
  const todayIso = () => {
    const local = HOF.localToday();
    if (!meta?.today) return local;
    if (!metaLocal || metaLocal === local) return meta.today;
    return shiftDay(meta.today, Math.round((Date.parse(`${local}T00:00:00Z`) - Date.parse(`${metaLocal}T00:00:00Z`)) / 86400000));
  };
  // "Elde 10 · Siparişte 8 · Kalır 2" (S-258-46): Siparişte sunucudan gelir; alan yoksa hiçbir şey yazılmaz, okunamadıysa sayı uydurulmaz.
  function orderedText({ available, ordered, unit = "" } = {}) {
    if (ordered === undefined) return "";
    const tail = unit ? ` ${unit}` : "";
    if (ordered === null) return `${available === null || available === undefined ? "" : `Elde ${qtyText(available)}${tail} · `}Siparişte: Hesaplanamıyor`;
    if (available === null || available === undefined) return `Siparişte ${qtyText(ordered)}${tail}`;
    return `Elde ${qtyText(available)} · Siparişte ${qtyText(ordered)} · Kalır ${qtyText(Math.round((Number(available) - Number(ordered)) * 1000) / 1000)}${tail}`;
  }

  // ---------- Pencere ----------
  async function loadMeta() {
    meta = await HOF.api(`${API}/meta`);
    metaLocal = HOF.localToday();
    return meta;
  }
  let formScope = 0;
  function setMode(mode) {
    view.mode = mode;
    const root = body();
    if (!root) return;
    if (mode === "form") root.setAttribute("data-hof-form", `offer-${++formScope}`);
    else root.removeAttribute("data-hof-form");
  }
  async function open({ kind = "", id = "", create = false, account = null, fresh = false } = {}) {
    if (!canView()) return HOF.toast("Teklif ekranı, Teklifleri Görme yetkisi olan hesaplara açıktır.", { type: "error" });
    // Dolu form açıkken Hızlı Arama'dan gelinirse önce sorulur.
    if (modal && view.mode === "form" && modal.isDirty() && !(await HOF.closeQuestion())) return;
    if (fresh) Object.assign(view, newView());
    if (!modal) {
      modal = HOF.modal({
        title: moduleName(),
        eyebrow: "OPERASYON",
        size: "wide",
        body: '<div class="hof-plans hof-invoices hof-offers" data-offers><p class="hof-empty">Yükleniyor…</p></div>',
        onClose: () => {
          modal = null;
          clearTimeout(calcTimer);
          Object.assign(view, { mode: "list", id: "", doc: null, form: null });
        },
      });
      modal.dialog.classList.add("hof-offers-modal");
      modal.dialog.addEventListener("click", onClick);
      modal.dialog.addEventListener("change", onChange);
      modal.dialog.addEventListener("input", onInput);
      modal.dialog.addEventListener("keydown", onKey);
      listDates = HOF.dateEntry(modal.dialog, "[data-list-dates] input[data-filter]", input => {
        if (view.mode !== "list") return;
        view[input.dataset.filter] = input.value;
        view.preset = "custom";
        loadList();
      });
      modal.dialog.addEventListener("mousedown", event => {
        if (event.target.closest(".hof-inv-item-hits")) event.preventDefault();
      });
      modal.dialog.addEventListener("focusout", event => {
        if (!event.target.matches?.(HIT_INPUTS)) return;
        setTimeout(() => {
          if (!document.activeElement?.matches?.(HIT_INPUTS)) hideHits();
        }, 0);
      });
      modal.dialog.addEventListener("scroll", placeOpenHits, true);
    }
    try {
      await loadMeta();
    } catch (error) {
      if (body()) body().innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
      return;
    }
    if (!modal) return;
    if (id) return loadDoc(id);
    if (kind && kind !== view.kind) Object.assign(view, { kind, state: "", list: null, sort: "date" });
    if (create) return startForm({ kind: view.kind, account });
    showList();
  }
  const switchHtml = active =>
    canView()
      ? `<div class="hof-tabs hof-offer-switch" role="group" aria-label="Belge Listesi">${[["invoice", "Faturalar"], ["offer", "Teklifler"], ["order", "Siparişler"]]
          .filter(([id]) => id !== "invoice" || HOF.can("invoices.view"))
          .map(([id, label]) => `<button type="button" data-offer-tab="${id}" aria-pressed="${String(id === active)}">${label}</button>`)
          .join("")}</div>`
      : "";

  // ---------- Liste ----------
  const PRESETS = [
    ["month", "Bu Ay"],
    ["last", "Geçen Ay"],
    ["year", "Bu Yıl"],
    ["", "Tüm Zamanlar"],
  ];
  const presetRange = preset => {
    const [y, m] = todayIso().split("-").map(Number);
    const month = (yy, mm) => [`${yy}-${String(mm).padStart(2, "0")}-01`, new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10)];
    if (preset === "month") return month(y, m);
    if (preset === "last") return m === 1 ? month(y - 1, 12) : month(y, m - 1);
    if (preset === "year") return [`${y}-01-01`, `${y}-12-31`];
    return ["", ""];
  };
  const SORTS = [
    ["date", "Tarihe Göre (yeni önce)"],
    ["number", "Numaraya Göre"],
    ["party", "Müşteriye Göre"],
    ["amount", "Tutara Göre"],
    ["valid", "Geçerlilik Tarihine Göre"],
  ];
  const listParams = (extra = {}) => new URLSearchParams(Object.entries({ kind: view.kind, state: view.state, q: view.q, from: view.from, to: view.to, sort: view.sort, ...extra }).filter(([, value]) => value !== "" && value !== undefined && value !== null)).toString();
  function showList() {
    setMode("list");
    Object.assign(view, { id: "", doc: null, form: null });
    renderList();
    loadList();
  }
  const loadList = (more = false, options = {}) => HOF.listRetry(() => loadListOnce(more, options));
  async function loadListOnce(more, { quiet = false } = {}) {
    const load = lists.start({ quiet, more });
    if (!load) return false;
    if (!quiet && !more && view.listError) {
      view.listError = "";
      if (!view.list && view.mode === "list") renderList();
    }
    try {
      const have = view.list?.items.length || 0;
      const data = await HOF.api(`${API}?${listParams({ offset: more ? have : 0, limit: quiet && view.list ? Math.min(5000, Math.max(200, have)) : 200 })}`, quiet ? { background: true } : {});
      if (!load.current()) return load.retry();
      load.applied();
      view.listError = "";
      view.list = more && view.list ? { ...data, items: [...view.list.items, ...data.items] } : data;
      if (view.mode === "list") renderList({ background: quiet });
    } catch (error) {
      if (quiet) throw error;
      if (!load.current()) return;
      if (more && view.list) return HOF.toastError(error);
      view.list = null;
      view.listError = error.message;
      if (view.mode === "list") renderList();
    } finally {
      load.done();
    }
  }
  const pill = (state, label) => `<span class="hof-inv-pill is-offer-${esc(state)}">${esc(label)}</span>`;
  const statesOf = kind => (Array.isArray(meta?.states?.[kind]) ? meta.states[kind] : []);
  function renderList({ background = false } = {}) {
    const root = body();
    if (!root) return;
    const data = view.list?.kind === view.kind ? view.list : null;
    const counts = data?.counts || {};
    const offer = view.kind === "offer";
    const name = names();
    const count = id => (counts[id] ? ` <b>${Number(counts[id]).toLocaleString("tr-TR")}</b>` : "");
    // Seyrek durumlar (siparişi silinmiş teklif, kalanı hesaplanamayan sipariş) yalnız varsa ya da seçiliyse görünür.
    const chips = [{ id: "", label: "Tümü" }, ...statesOf(view.kind).filter(item => !["orphan", "unknown"].includes(item.id) || counts[item.id] || view.state === item.id)];
    const rows = (data?.items || [])
      .map(item => {
        const link = offer ? item.order : item.source;
        return `<tr data-offer="${esc(item.id)}" tabindex="0" class="is-${esc(item.state)}">
          <td class="hof-offer-c-date">${esc(dayText(item.issueDate))}</td>
          <td class="hof-offer-c-no"><b>${esc(item.number)}</b>${link ? `<small>${offer ? "Sipariş" : "Teklif"}: ${esc(link.number)}</small>` : ""}</td>
          <td class="hof-offer-c-party"><b>${esc(item.partyName || "—")}</b>${item.phone ? `<small>${esc(item.phone)}</small>` : ""}</td>
          <td class="hof-offer-extra">${esc(dayText(offer ? item.validUntil : item.deliveryDate) || "—")}</td>
          <td class="hof-offer-c-state">${pill(item.state, item.stateLabel)}</td>
          <td class="num hof-offer-extra">${esc(curMoney(item.net, item.currency))}</td>
          <td class="num hof-offer-extra">${esc(curMoney(item.vat, item.currency))}</td>
          <td class="num hof-offer-c-total"><b>${esc(curMoney(item.payable, item.currency))}</b></td></tr>`;
      })
      .join("");
    // Para birimleri birbirine eklenmez: her biri ayrı TOPLAM satırı; süzülen bütün belgelerin toplamıdır.
    const totals = (data?.totals?.byCurrency || [])
      .map(item => `<tr data-total="${esc(item.currency)}"><td colspan="2" class="hof-offer-c-no"><b>TOPLAM${data.totals.byCurrency.length > 1 ? ` (${esc(item.currency)})` : ""}</b></td><td class="hof-offer-c-party">${Number(item.count).toLocaleString("tr-TR")} belge</td><td class="hof-offer-extra"></td><td class="hof-offer-extra"></td><td class="num hof-offer-extra">${esc(curMoney(item.net, item.currency))}</td><td class="num hof-offer-extra">${esc(curMoney(item.vat, item.currency))}</td><td class="num hof-offer-c-total"><b>${esc(curMoney(item.payable, item.currency))}</b></td></tr>`)
      .join("");
    HOF.swapKeeping(
      root,
      `${switchHtml(view.kind)}
      <div class="hof-plan-head">
        <div class="hof-plan-title"><small>${offer ? "Teklif borç yazmaz, stok düşmez; kabul edilince sipariş olur." : "Sipariş borç yazmaz, stok düşmez; faturaya dönüşünce işlenir."}</small></div>
        <div class="hof-plan-actions" role="toolbar" aria-label="${esc(name.one)} İşlemleri">
          ${canManage() ? `<button type="button" class="hof-button hof-button-small" data-act="new">${name.add}</button>${offer ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="settings">Teklif Ayarları</button>' : ""}` : ""}
          <span class="hof-rep-export" role="group" aria-label="Dışa aktar">${HOF.outputButton({ kind: "pdf", href: `${API}/liste.pdf?${listParams()}`, what: name.list, attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: `${API}/liste.xlsx?${listParams()}`, what: name.list, attrs: "download" })}</span>
        </div></div>
      <div class="hof-inv-tabs" role="group" aria-label="Durum">${chips.map(item => `<button type="button" class="hof-rep-chip ${view.state === item.id ? "is-on" : ""}" aria-pressed="${String(view.state === item.id)}" data-state="${esc(item.id)}">${esc(item.label)}${count(item.id || "all")}</button>`).join("")}</div>
      ${data?.remainingError ? `<p class="hof-inv-banner is-warn" role="status"><span>${esc(data.remainingError)}</span></p>` : ""}
      <div class="hof-plans-filters hof-chq-filters hof-inv-filters">
        <div class="hof-rep-presets" role="group" aria-label="Tarih">${PRESETS.map(([id, label]) => `<button type="button" class="hof-rep-chip ${view.preset === id && (id || (!view.from && !view.to)) ? "is-on" : ""}" data-preset="${id}">${label}</button>`).join("")}</div>
        <span data-list-dates style="display: contents"><label class="hof-rep-date"><span>Başlangıç</span><input type="date" data-filter="from" value="${esc(view.from)}"></label>
        <label class="hof-rep-date"><span>Bitiş</span><input type="date" data-filter="to" value="${esc(view.to)}"></label></span>
        <select data-filter="sort" aria-label="Sıralama">${SORTS.filter(([id]) => offer || id !== "valid").map(([id, label]) => `<option value="${id}" ${id === view.sort ? "selected" : ""}>${label}</option>`).join("")}</select>
        <input type="search" data-filter="q" value="${esc(view.q)}" placeholder="No, müşteri, telefon, ürün, not ara…" aria-label="Ara">
      </div>
      ${
        data
          ? `<div class="hof-rep-table"><table class="hof-table hof-chq-table hof-inv-table hof-offer-table"><thead><tr><th>Tarih</th><th>No</th><th>Müşteri</th><th class="hof-offer-extra">${offer ? "Geçerlilik" : "Teslim Tarihi"}</th><th>Durum</th><th class="num hof-offer-extra">KDV Hariç</th><th class="num hof-offer-extra">KDV</th><th class="num">Genel Toplam</th></tr></thead><tbody>${rows || `<tr><td colspan="8" class="hof-empty">${emptyText()}</td></tr>`}</tbody>${rows ? `<tfoot>${totals}</tfoot>` : ""}</table></div>
        <p class="hof-rep-note">${Number(data.total).toLocaleString("tr-TR")} belge${data.hasMore ? ' · <button type="button" class="hof-link-button" data-act="more">Daha Fazla Göster</button>' : ""}</p>`
          : HOF.listPending(view.listError)
      }`,
      "[data-list-dates]",
      { pending: background },
    );
  }
  const emptyText = () => {
    if (view.q || view.from || view.to || view.state) return `Bu süzgeçte ${names().one.toLocaleLowerCase("tr-TR")} yok.`;
    return view.kind === "offer" ? `Henüz teklif yok.${canManage() ? " “+ Yeni Teklif” ile başlayın." : ""}` : `Henüz sipariş yok.${canManage() ? " Teklif kabul edilince burada görünür; teklifsiz sipariş için “+ Yeni Sipariş”." : ""}`;
  };
  // Hazır geçerlilik süresi (gün).
  function settingsForm() {
    const now = String(meta.defaults.validDays ?? 15);
    HOF.formModal({
      title: "Teklif Ayarları",
      eyebrow: "TEKLİF",
      fields: [{ name: "validDays", label: "Hazır Geçerlilik Süresi (Gün)", required: true, inputmode: "numeric", maxlength: 3, value: now, autofocus: true, help: "Yeni teklifin Geçerlilik Tarihi bu kadar gün sonrasıyla dolu gelir. 0 yazılırsa boş gelir. Yazılmış teklifler değişmez." }],
      onSubmit: async data => {
        if (data.validDays.trim() === now) return;
        const saved = await HOF.api(`${API}/settings`, { method: "PUT", body: { validDays: data.validDays.trim() } });
        meta.defaults.validDays = saved.validDays;
        HOF.toast("Teklif ayarları kaydedildi.", { type: "success" });
      },
    });
  }

  // ---------- Form ----------
  const HIT_INPUTS = '[data-f="name"][data-l], [data-f="code"][data-l]';
  const PARTY = [
    ["name", "Firma / Ad Soyad", 160],
    ["contact", "Yetkili", 120],
    ["phone", "Telefon", 60],
    ["email", "E-Posta", 160],
    ["taxOffice", "Vergi Dairesi", 120],
    ["taxNo", "Vergi No / TC Kimlik No", 11],
    ["address", "Adres", 300],
    ["district", "İlçe", 80],
    ["city", "İl", 80],
  ];
  const emptyParty = () => Object.fromEntries(PARTY.map(([key]) => [key, ""]));
  const partyKept = (form, keys) => keys.every(key => form.party[key].trim() === String(form.firstParty[key] ?? "").trim());
  function partyBody(form) {
    if (form.byAccount) return { accountId: form.account?.id || "", party: { contact: form.party.contact } };
    // Carisi silinmiş teklifte alıcıya dokunulmadıysa cari bağı ve bilgiler belgede olduğu gibi kalır (gövdede yok = değişmedi).
    if (form.deletedAccount && partyKept(form, PARTY.map(([key]) => key).filter(key => key !== "contact"))) return { party: { contact: form.party.contact } };
    // Posta kodu ve ülkenin formda kutusu yok: adres değişmedikçe belgedeki kalır.
    const { postalCode = "", country = "" } = partyKept(form, ["address", "district", "city"]) ? form.firstParty : {};
    return { accountId: "", party: { ...form.party, postalCode, country } };
  }
  const newKey = () => Math.random().toString(36).slice(2, 10);
  const blankLine = vat => ({ key: newKey(), id: "", itemId: "", itemName: "", code: "", name: "", description: "", unit: "Adet", qty: "1", unitPrice: "", discountRate: "", vatRate: String(vat ?? meta?.defaults?.vatRate ?? 20), handVat: false, more: false, net: null, stock: null, autoPrice: "", codeMiss: false });
  const formVat = form => String(form?.allVat || (meta?.defaults?.vatRate ?? 20));
  /** Stok kartının satış fiyatı, formun fiyat kutusuna yazılacağı biçimde; dövizli belgede ve kartta fiyat yoksa "". */
  const cardPriceText = (price, vatRate, { currency, included }) => (currency === "TRY" && price > 0 ? priceInput(included ? Math.round(price * (100 + Number(vatRate || 0))) / 100 : price) : "");
  /** included: belgenin fiyatları KDV dahil mi. autoPrice: fiyat bugün de stok kartının fiyatıysa kendiliğinden gelmiş sayılır, ürün değişince yeni ürününki gelir; elle yazılmışsa kalır (S-258-67 = A).
   *  handVat: oran bugün de ürünün kartındaki (kartta yoksa formun) oranı değilse elle seçilmiştir, ürün değişince kalır (S-258-83). */
  const lineFrom = (line, { currency = "TRY", included = false } = {}) => ({
    ...blankLine(line.vatRate),
    id: line.id || "",
    itemId: line.itemId || "",
    itemName: line.itemId ? line.name : "",
    itemCode: line.itemId ? line.code || "" : "",
    autoPrice: line.itemId && cardPriceText(line.cardPrice, line.vatRate, { currency, included }) === priceInput(line.unitPrice) ? priceInput(line.unitPrice) : "",
    handVat: !line.itemId || Number(line.vatRate ?? 20) !== Number(line.cardVat ?? formVat()),
    code: line.code || "",
    name: line.name || "",
    description: line.description || "",
    unit: line.unit || "Adet",
    qty: inputNum(line.qty),
    unitPrice: priceInput(line.unitPrice),
    discountRate: Number(line.discountRate) ? inputNum(line.discountRate) : "",
    more: Boolean(line.description),
  });
  /** source: düzenlenen belge ya da Kopyala gövdesi; edit: düzenleme (kimlik ve sürüm taşınır). */
  function startForm({ kind = "offer", account = null, source = null, edit = false }) {
    if (!canManage()) return HOF.toast(`${names(kind).one} yazmak için Teklif Yönetimi yetkisi gerekir.`, { type: "error" });
    const today = todayIso();
    const days = Number(meta.defaults.validDays) || 0;
    const base = source || {};
    const party = { ...emptyParty(), ...Object.fromEntries(PARTY.map(([key]) => [key, String(base.party?.[key] ?? "")])) };
    const accountId = base.accountId && !base.accountDeleted ? base.accountId : account?.id || "";
    view.kind = kind;
    view.form = {
      kind,
      id: edit ? base.id : "",
      number: edit ? base.number : "",
      updatedAt: edit ? base.updatedAt : "",
      requestId: HOF.requestId(),
      account: accountId ? { id: accountId, name: base.accountId === accountId ? party.name : account?.name || "" } : null,
      // Sipariş her zaman caridendir; teklif elle yazılan firmaya da verilir.
      byAccount: kind === "order" || Boolean(accountId),
      party,
      firstParty: { ...base.party },
      deletedAccount: edit && Boolean(base.accountDeleted),
      issueDate: base.issueDate || today,
      validUntil: source ? base.validUntil || "" : days && kind === "offer" ? shiftDay(today, days) : "",
      validAuto: !source && days > 0,
      deliveryDate: base.deliveryDate || "",
      paymentTerms: base.paymentTerms || "",
      deliveryTerms: base.deliveryTerms || "",
      note: base.note || "",
      currency: base.currency || "TRY",
      rate: base.currency && base.currency !== "TRY" && Number(base.rate) > 0 ? inputNum(base.rate) : "",
      pricesIncludeVat: source ? Boolean(base.pricesIncludeVat) : Boolean(meta.defaults.pricesIncludeVat),
      discountRate: Number(base.discountRate) ? inputNum(base.discountRate) : "",
      lines: source?.lines?.length ? source.lines.map(line => lineFrom(line, { currency: source.currency || "TRY", included: Boolean(source.pricesIncludeVat) })) : [blankLine()],
      allVat: "",
      calc: null,
      calcError: "",
      pick: null,
      busy: false,
    };
    setMode("form");
    renderForm();
    focusStart();
  }
  const vatOptions = value => {
    const rates = (meta.vatRates || [0, 1, 10, 20]).map(Number);
    if (value !== null && !rates.includes(Number(value))) rates.push(Number(value));
    return rates.map(rate => `<option value="${rate}" ${value !== null && Number(value) === rate ? "selected" : ""}>%${esc(inputNum(rate))}</option>`).join("");
  };
  function renderForm() {
    const root = body();
    const form = view.form;
    if (!root || !form) return;
    const order = form.kind === "order";
    const name = names(form.kind);
    const currencies = (meta.currencies || []).map(item => `<option value="${esc(item.id)}" ${item.id === form.currency ? "selected" : ""}>${esc(item.id)} · ${esc(item.label)}</option>`).join("");
    const title = form.id ? `${name.one} Düzenle: ${form.number}` : `Yeni ${name.one}`;
    HOF.swap(
      root,
      `<div class="hof-plan-head">
        <div class="hof-plan-headline"><button type="button" class="hof-plan-back" data-act="cancel-form" title="Formu kapat">← Vazgeç</button>
          <div class="hof-plan-title"><h3>${esc(title)}</h3><small>${order ? "Sipariş kaydedilince Açık olur; borç ve stok, faturaya dönüşünce işlenir." : "Teklif borç yazmaz, stok düşmez."}</small></div></div>
      </div>
      <section class="hof-offer-party" data-party></section>
      <section class="hof-inv-head hof-offer-head">
        <label class="hof-field"><span>${name.date} <i aria-hidden="true">*</i></span><input type="date" data-f="issueDate" value="${esc(form.issueDate)}"></label>
        ${order ? "" : `<label class="hof-field"><span>Geçerlilik Tarihi</span><input type="date" data-f="validUntil" value="${esc(form.validUntil)}" title="Boş bırakılırsa teklifin süresi dolmaz"></label>`}
        <label class="hof-field"><span>Teslim Tarihi</span><input type="date" data-f="deliveryDate" value="${esc(form.deliveryDate)}"></label>
        <label class="hof-field"><span>Para Birimi</span><select data-f="currency">${currencies}</select></label>
        <label class="hof-field" data-rate-field ${form.currency === "TRY" ? "hidden" : ""}><span data-rate-label>Kur (1 ${esc(form.currency)} = ? TL)</span><input data-f="rate" inputmode="decimal" value="${esc(form.rate)}" placeholder="İsteğe bağlı"></label>
      </section>
      <section class="hof-inv-lines-wrap">
        <div class="hof-plan-section"><h4>Kalemler</h4>
          <span class="hof-inv-line-tools">
            <label class="hof-rep-check"><input type="checkbox" data-f="pricesIncludeVat" ${form.pricesIncludeVat ? "checked" : ""}> Fiyatlar KDV Dahil</label>
            <label class="hof-inv-mini"><span>Genel İskonto %</span><input data-f="discountRate" inputmode="decimal" value="${esc(form.discountRate)}" placeholder="0"></label>
            <label class="hof-inv-mini" title="Seçilen oran bütün kalemlere yazılır; yeni eklenen kalem de bu oranı alır."><span>Tüm Kalemlere KDV</span><select data-f="allVat" aria-label="Tüm kalemlere KDV oranı"><option value="">Seçin</option>${vatOptions(null)}</select></label>
          </span></div>
        <div class="hof-rep-table hof-inv-lines-scroll"><table class="hof-table hof-offer-lines"><thead><tr><th class="hof-offer-no">#</th><th class="hof-offer-code">Stok Kodu</th><th class="hof-offer-name">Ürün / Hizmet</th><th class="hof-offer-qty num">Miktar</th><th class="hof-offer-unit">Birim</th><th class="hof-offer-price num">Birim Fiyat</th><th class="hof-offer-disc num">İsk. %</th><th class="hof-offer-vat">KDV</th><th class="hof-offer-net num">Tutar</th><th class="hof-offer-act"></th></tr></thead><tbody data-lines></tbody></table></div>
        <div class="hof-inv-add"><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="add-line">+ Kalem Ekle</button><small>Stok Kodu (barkod) ya da ürün adı yazın; stoktaki ürünler listelenir. Stokta olmayan iş (özel ölçü, montaj) serbest yazılır.</small></div>
        <datalist id="hof-offer-units">${(meta.units || []).map(unit => `<option value="${esc(unit)}"></option>`).join("")}</datalist>
      </section>
      <div class="hof-inv-bottom">
        <section class="hof-inv-pay hof-offer-terms"><h4>Koşullar</h4>
          <label class="hof-field"><span>Ödeme Koşulu</span><input data-f="paymentTerms" maxlength="300" value="${esc(form.paymentTerms)}" placeholder="ör. Siparişte %30, teslimde kalan"></label>
          <label class="hof-field"><span>Teslim</span><input data-f="deliveryTerms" maxlength="300" value="${esc(form.deliveryTerms)}" placeholder="ör. Siparişten 20 gün sonra, montaj dahil"></label>
          <label class="hof-field"><span>Not (Belgenin Altına Basılır)</span><textarea data-f="note" rows="2" maxlength="2000">${esc(form.note)}</textarea></label>
        </section>
        <section class="hof-inv-sum" data-totals></section>
      </div>
      <p class="hof-form-error" role="alert" data-form-error></p>
      <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-act="cancel-form">Vazgeç</button><button type="button" class="hof-button" data-act="save">Kaydet</button></div>`,
    );
    renderParty();
    renderLines();
    renderTotals();
    scheduleCalc(0);
  }
  function renderParty() {
    const form = view.form;
    const slot = body()?.querySelector("[data-party]");
    if (!slot || !form) return;
    const order = form.kind === "order";
    const mayPick = HOF.can("accounts.view") && Boolean(HOF.accounts?.picker);
    const field = ([key, label, max]) => `<label class="hof-field${key === "address" ? " hof-offer-wide" : ""}"><span>${label}${key === "name" ? ' <i aria-hidden="true">*</i>' : ""}</span><input data-p="${key}" maxlength="${max}" value="${esc(form.party[key])}" ${key === "taxNo" ? 'inputmode="numeric"' : key === "phone" ? 'inputmode="tel"' : ""}></label>`;
    slot.innerHTML = `${
      order
        ? ""
        : `<div class="hof-plan-section"><h4>Alıcı</h4>${mayPick ? `<div class="hof-tabs hof-offer-by" role="group" aria-label="Alıcı">${[["0", "Elle Yaz"], ["1", "Cariden Seç"]].map(([id, label]) => `<button type="button" data-act="party-by" data-by="${id}" aria-pressed="${String(form.byAccount === (id === "1"))}">${label}</button>`).join("")}</div>` : ""}</div>`
    }<div class="hof-inv-head hof-offer-party-fields">${form.byAccount ? `<div class="hof-inv-account" data-account-slot></div>${field(PARTY[1])}` : PARTY.map(field).join("")}</div>${form.byAccount || order ? "" : '<small class="hof-muted">Cari açılmaz; teklif kabul edilince bu bilgilerle açılır ya da var olan cari seçilir.</small>'}`;
    if (!form.byAccount) return;
    const target = slot.querySelector("[data-account-slot]");
    if (!mayPick) {
      target.innerHTML = `<div class="hof-field"><span>Müşteri (Cari)</span><div class="hof-inv-fixed">${form.account ? esc(form.account.name) : "Cari seçmek için Carileri Görme yetkisi gerekir."}</div></div>`;
      return;
    }
    const picker = HOF.accounts.picker({
      value: form.account || {},
      label: "Müşteri (Cari)",
      required: true,
      allowNew: { type: "customer" },
      help: "Adres ve vergi bilgisi cari kartından gelir.",
      onPick: account => {
        form.account = account?.id ? { id: account.id, name: account.name } : null;
        clearError();
        if (account?.id) setTimeout(() => view.form === form && focusNode(lineInput(firstEmpty(form), "name")), 0);
      },
    });
    target.replaceChildren(picker);
  }
  const lineInput = (index, field) => body()?.querySelector(`[data-l="${index}"][data-f="${field}"]`);
  const firstEmpty = form => Math.max(0, form.lines.findIndex(line => !line.itemId && !line.name.trim()));
  const focusNode = node => {
    if (!node || node.disabled || !node.getClientRects().length) return false;
    node.focus({ preventScroll: true });
    return document.activeElement === node;
  };
  const focusParty = () => {
    const picker = body()?.querySelector("[data-account-slot] .hof-acc-picker");
    return picker?.focusQuiet ? picker.focusQuiet() : focusNode(body()?.querySelector('[data-p="name"]'));
  };
  function focusStart() {
    const form = view.form;
    if (form.byAccount ? !form.account : !form.party.name) return focusParty();
    return focusNode(lineInput(firstEmpty(form), "name"));
  }
  const lineNote = line => {
    if (line.codeMiss) return '<span class="hof-inv-warn">Bu kodla ürün yok; adı yazın ya da kodu düzeltin.</span>';
    if (!line.itemId) return line.name.trim() ? "Serbest satır: stokta kartı yok" : "";
    const stock = line.stock;
    if (!stock) return "Stok Kartı";
    if (stock.kind === "service") return "Hizmet Kartı";
    const text = orderedText({ ...stock, unit: line.unit }) || (stock.available === null || stock.available === undefined ? "Stok Kartı" : `Stokta ${qtyText(stock.available)} ${line.unit}`);
    const price = view.form.currency !== "TRY" && stock.salePrice > 0 ? ` · Satış Fiyatı ${curPrice(stock.salePrice)}; fiyatı ${view.form.currency} olarak yazın` : "";
    return esc(text + price);
  };
  function renderLines() {
    const form = view.form;
    const tbody = body()?.querySelector("[data-lines]");
    if (!tbody || !form) return;
    const cell = (index, field, extra) => `data-l="${index}" data-f="${field}" ${extra}`;
    HOF.swap(
      tbody,
      form.lines
        .map((line, index) => {
          const no = index + 1;
          return `<tr data-line="${index}">
          <td class="hof-offer-no">${no}</td>
          <td class="hof-offer-code" data-label="Stok Kodu"><input ${cell(index, "code", `value="${esc(line.code)}" maxlength="60" autocomplete="off" placeholder="Kod / Barkod" aria-label="${no}. kalem Stok Kodu"`)}></td>
          <td class="hof-offer-name" data-label="Ürün / Hizmet"><div class="hof-inv-item"><input ${cell(index, "name", `value="${esc(line.name)}" title="${esc(line.name)}" maxlength="200" autocomplete="off" placeholder="Ürün ya da hizmet adı…" aria-label="${no}. kalem adı"`)}><ul class="hof-inv-item-hits" data-hits="${index}" hidden></ul></div><small data-line-note="${index}">${lineNote(line)}</small>
            <label class="hof-offer-desc" ${line.more ? "" : "hidden"}><span>Açıklama</span><input ${cell(index, "description", `maxlength="300" value="${esc(line.description)}" placeholder="ör. 240 × 90 cm, meşe"`)}></label></td>
          <td class="hof-offer-qty" data-label="Miktar"><input class="num" ${cell(index, "qty", `inputmode="decimal" value="${esc(line.qty)}" aria-label="Miktar"`)}></td>
          <td class="hof-offer-unit" data-label="Birim"><input ${cell(index, "unit", `value="${esc(line.unit)}" list="hof-offer-units" maxlength="20" ${line.itemId ? "readonly" : ""} aria-label="Birim"`)}></td>
          <td class="hof-offer-price" data-label="Birim Fiyat"><input class="num" ${cell(index, "unitPrice", `inputmode="decimal" value="${esc(line.unitPrice)}" placeholder="0,00" aria-label="Birim fiyat"`)}></td>
          <td class="hof-offer-disc" data-label="İsk. %"><input class="num" ${cell(index, "discountRate", `inputmode="decimal" value="${esc(line.discountRate)}" placeholder="0" aria-label="İskonto yüzdesi"`)}></td>
          <td class="hof-offer-vat" data-label="KDV"><select ${cell(index, "vatRate", 'aria-label="KDV oranı"')}>${vatOptions(line.vatRate)}</select></td>
          <td class="hof-offer-net num" data-label="Tutar"><span data-line-net="${index}">${line.net === null ? "—" : esc(curMoney(line.net, form.currency))}</span></td>
          <td class="hof-offer-act"><button type="button" class="hof-mini" data-act="line-more" data-l="${index}" title="Açıklama" aria-label="${no}. kalem açıklaması">⋯</button><button type="button" class="hof-mini hof-mini-danger" data-act="line-remove" data-l="${index}" title="Kalemi sil" aria-label="${no}. kalemi sil">×</button></td></tr>`;
        })
        .join(""),
    );
  }
  function syncNote(index) {
    const slot = body()?.querySelector(`[data-line-note="${index}"]`);
    if (slot && view.form?.lines[index]) slot.innerHTML = lineNote(view.form.lines[index]);
  }

  // ---------- Ürün önerisi ----------
  let itemTimer = 0;
  let itemTicket = 0;
  function placeHits(list) {
    const anchor = lineInput(list.dataset.hits, list.dataset.anchor || "name");
    if (!anchor || list.hidden) return;
    const box = anchor.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return void (list.hidden = true);
    const width = Math.min(Math.max(box.width, 320), window.innerWidth - 16);
    const below = window.innerHeight - box.bottom - 10;
    const above = box.top - 10;
    const up = below < 200 && above > below;
    Object.assign(list.style, { left: `${Math.max(8, Math.min(box.left, window.innerWidth - width - 8))}px`, width: `${width}px`, maxHeight: `${Math.max(120, Math.min(300, up ? above : below))}px`, top: up ? "auto" : `${box.bottom + 2}px`, bottom: up ? `${window.innerHeight - box.top + 2}px` : "" });
    list.classList.toggle("is-up", up);
  }
  const placeOpenHits = () => body()?.querySelectorAll(".hof-inv-item-hits:not([hidden])").forEach(placeHits);
  const hideHits = () => body()?.querySelectorAll(".hof-inv-item-hits:not([hidden])").forEach(list => (list.hidden = true));
  const askItems = async q => (await HOF.api(`${API}/items?q=${encodeURIComponent(q)}`)).items;
  const unlink = line => Object.assign(line, { itemId: "", stock: null, codeMiss: false });
  let searchDue = -1; // yazılan adı / kodu aranan, listesi daha gelmemiş satır
  function dropSearch() {
    clearTimeout(itemTimer);
    itemTicket += 1;
    searchDue = -1;
  }
  // Miktar'a geçilince kutudaki "1" seçilidir (Tab'daki gibi): yazılan miktar onun yerine geçer, önüne eklenmez.
  function focusQty(index) {
    const box = lineInput(index, "qty");
    box?.focus();
    box?.select();
  }
  /** Enter'da imleç yanıt beklenmeden Miktar'a geçmişti; ürün bulunamadı ve henüz miktar yazılmadıysa yazılan kutuya döner. */
  function backFromQty(index, field) {
    const [qty, box] = [lineInput(index, "qty"), lineInput(index, field)];
    if (!box || document.activeElement !== qty || qty.selectionStart !== 0 || qty.selectionEnd !== qty.value.length) return false;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
    return true;
  }
  function searchItems(index, q, anchor) {
    clearTimeout(itemTimer);
    searchDue = index;
    itemTimer = setTimeout(async () => {
      const own = ++itemTicket;
      const items = await askItems(q).catch(() => []);
      if (own === itemTicket) searchDue = -1;
      const list = body()?.querySelector(`[data-hits="${index}"]`);
      if (own !== itemTicket || !list || document.activeElement !== lineInput(index, anchor)) return;
      list.innerHTML =
        items
          .map(item => {
            const stock = item.kind === "service" ? "Hizmet" : orderedText(item) || (item.available === null || item.available === undefined ? item.unit : `Stokta ${qtyText(item.available)} ${item.unit}`);
            return `<li data-item="${esc(item.id)}" data-l="${index}" class="${item.exact ? "is-exact" : ""}"><b>${item.code ? `<span class="hof-inv-hit-code">${esc(item.code)}</span> ` : ""}${esc(item.name)}</b><small>${esc(stock)} · Satış ${esc(curPrice(item.salePrice))}</small></li>`;
          })
          .join("") || `<li class="is-empty">${!q ? "Stok kartı yok." : anchor === "code" ? "Bu Stok Kodu ile ürün yok." : "Stokta bu adla ürün yok; yazdığınız ad serbest satır olur."}</li>`;
      list.dataset.items = JSON.stringify(items);
      list.dataset.anchor = anchor;
      list.dataset.q = q;
      list.hidden = false;
      placeHits(list);
    }, 180);
  }
  // Stok fiyatı TL ve KDV hariçtir: yalnız TL belgede kendiliğinden yazılır (dövizde TL tutar döviz sanılmasın).
  const stockPrice = (form, line) => cardPriceText(Number(line.stock?.salePrice) || 0, line.vatRate, { currency: form.currency, included: form.pricesIncludeVat });
  // Programın yazdığı ve kullanıcının değiştirmediği fiyat, para birimi / KDV Dahil / KDV oranı değişince yeniden yazılır; elle yazılana dokunulmaz.
  function syncAutoPrice(form, line) {
    if (!line.stock || line.unitPrice !== line.autoPrice) return;
    line.autoPrice = stockPrice(form, line);
    line.unitPrice = line.autoPrice;
  }
  function pickItem(index, item, { focus = true } = {}) {
    const form = view.form;
    const line = form?.lines[index];
    if (!item || !line) return;
    dropSearch();
    if (focus) document.activeElement?.blur?.();
    Object.assign(line, { itemId: item.id, itemName: item.name, itemCode: item.code || "", name: item.name, code: item.code || "", unit: item.unit || "Adet", codeMiss: false, stock: { kind: item.kind, available: item.available, ordered: item.ordered, salePrice: item.salePrice } });
    // Stok kartında oran yoksa formunki gelir: önceki ürünün kartından gelmiş oran kalmaz, elle seçilen kalır (S-258-83).
    if (!form.allVat && item.vatRate !== null && item.vatRate !== undefined && item.vatRate !== "") Object.assign(line, { vatRate: String(item.vatRate), handVat: false });
    else if (!line.handVat) line.vatRate = formVat(form);
    if (!line.unitPrice || line.unitPrice === line.autoPrice) {
      line.unitPrice = "";
      line.autoPrice = "";
      syncAutoPrice(form, line);
    }
    hideHits();
    renderLines();
    scheduleCalc(0);
    if (focus) focusQty(index);
  }
  // Yazılan kod / ad tek bir ürüne tam uyuyorsa o ürün seçilir (barkod + Enter, Tab ile çıkış). Enter'da imleç yanıt beklenmeden Miktar'a geçer (yazılan miktar koda / ada eklenmesin); kutudan
  // çıkıldıysa odak kullanıcının gittiği yerde kalır.
  let typedPick = "";
  async function pickTyped(index, field, typed, { leave = false } = {}) {
    const form = view.form;
    const line = form?.lines[index];
    const key = `${index}|${field}|${typed}`;
    if (!line || !typed || (leave && typedPick === key)) return; // Enter'la başlayan aynı arama sürüyor
    dropSearch();
    if (!leave) {
      typedPick = key;
      focusQty(index);
    }
    let items;
    try {
      items = await askItems(typed);
    } catch (error) {
      if (view.form === form) line.lookupFailed = true;
      return;
    } finally {
      if (!leave && typedPick === key) typedPick = "";
    }
    if (view.form !== form || form.lines.indexOf(line) < 0 || line.itemId || String(line[field] || "").trim() !== typed || (field === "code" && leave && !nameFree(line))) return;
    line.lookupFailed = false;
    const plain = value => String(value || "").trim().toLocaleLowerCase("tr-TR");
    const same = field === "code" ? items.filter(item => item.exact) : items.filter(item => plain(item.name) === plain(typed));
    const at = form.lines.indexOf(line);
    if (same.length === 1) {
      // Yanıt gelene kadar kullanıcı başka kutuya geçtiyse (Miktar'ı yazıyor) odak ve imleç yerinde kalır.
      const active = document.activeElement;
      return pickItem(at, same[0], { focus: !active || active === document.body || active === lineInput(at, "name") || (!leave && active === lineInput(at, "code")) });
    }
    if (!leave && backFromQty(at, field)) return searchItems(at, typed, field);
    if (field !== "code") return;
    line.codeMiss = !same.length;
    syncNote(at);
  }
  // Adı boş ya da önceki seçimden kalmış satırda yazılan kod ürünü belirler; kullanıcının yazdığı ad ezilmez.
  const nameFree = line => !line.name.trim() || line.name === line.itemName;
  // Kod boşsa ya da ad elle değiştirilmeden önce seçilen ürünün koduysa yazılan ad ürünü belirler; kullanıcının yazdığı kod ezilmez.
  const codeFree = line => !line.code.trim() || line.code.trim() === line.itemCode;
  const rememberPick = (form, promise) => {
    const all = Promise.all([form.pick, promise]).finally(() => {
      if (form.pick === all) form.pick = null;
    });
    form.pick = all;
  };

  // ---------- Hesap ----------
  let calcTimer = 0;
  let calcTicket = 0;
  const usedLines = form => form.lines.filter(line => line.itemId || line.name.trim());
  const formBody = form => ({
    kind: form.kind,
    ...partyBody(form),
    issueDate: form.issueDate,
    ...(form.kind === "offer" ? { validUntil: form.validUntil } : {}),
    deliveryDate: form.deliveryDate,
    paymentTerms: form.paymentTerms,
    deliveryTerms: form.deliveryTerms,
    note: form.note,
    currency: form.currency,
    rate: form.currency === "TRY" ? "" : form.rate,
    pricesIncludeVat: form.pricesIncludeVat,
    discountRate: form.discountRate || 0,
    lines: usedLines(form).map(line => ({ id: line.id, itemId: line.itemId, code: line.code.trim(), name: line.name.trim(), description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice || 0, discountRate: line.discountRate || 0, vatRate: line.vatRate })),
  });
  function scheduleCalc(delay = 300) {
    clearTimeout(calcTimer);
    calcTimer = setTimeout(calc, delay);
  }
  async function calc() {
    const form = view.form;
    if (!form) return;
    const used = usedLines(form);
    const own = ++calcTicket;
    let result = null;
    let failure = "";
    if (used.length) {
      try {
        result = await HOF.api(`${API}/calc`, { method: "POST", body: formBody(form) });
      } catch (error) {
        failure = error.message;
      }
      if (own !== calcTicket || view.form !== form) return;
    }
    form.calc = result;
    form.calcError = failure;
    form.lines.forEach(line => (line.net = null));
    used.forEach((line, index) => (line.net = result?.lines?.[index]?.net ?? null));
    form.lines.forEach((line, index) => {
      const slot = body()?.querySelector(`[data-line-net="${index}"]`);
      if (slot) slot.textContent = line.net === null ? "—" : curMoney(line.net, form.currency);
    });
    renderTotals();
  }
  // Faturanın Toplamlar düzeni: iskonto varsa Toplam ve İskonto KDV hariçtir (Toplam − İskonto = Ara Toplam).
  function totalRows(totals, includeVat) {
    const rows = totals.discountNet > 0 ? [["Toplam", totals.baseNet], ["İskonto", -totals.discountNet], ["Ara Toplam", totals.net]] : [["Toplam", includeVat ? totals.base : totals.baseNet], ["Ara Toplam", totals.net]];
    return [...rows, ...(totals.byRate || []).map(item => [`KDV %${inputNum(item.rate)}`, item.vat]), ["Genel Toplam", totals.payable]];
  }
  const totalsHtml = (totals, includeVat, currency, words) => {
    const rows = totalRows(totals, includeVat);
    return `<h4>Toplamlar</h4><dl class="hof-inv-totals">${rows.map(([label, value], index) => `<div class="${index === rows.length - 1 ? "is-total" : ""}"><dt>${esc(label)}</dt><dd>${esc(curMoney(value, currency))}</dd></div>`).join("")}</dl><p class="hof-inv-words">${esc(words || "")}</p>`;
  };
  function renderTotals() {
    const form = view.form;
    const slot = body()?.querySelector("[data-totals]");
    if (!slot || !form) return;
    slot.innerHTML = form.calc ? totalsHtml(form.calc.totals, form.pricesIncludeVat, form.currency, form.calc.amountInWords) : `<h4>Toplamlar</h4><p class="hof-muted">${esc(form.calcError || "Kalem yazılınca toplamlar hesaplanır.")}</p>`;
  }

  // ---------- Form olayları ----------
  const clearError = () => {
    const slot = body()?.querySelector("[data-form-error]");
    if (slot?.textContent) slot.textContent = "";
  };
  function showError(message, { reload = false } = {}) {
    const slot = body()?.querySelector("[data-form-error]");
    if (!slot) return;
    slot.innerHTML = `${esc(message)}${reload ? ' <button type="button" class="hof-link-button" data-act="reload-form">Güncel Hâlini Aç</button>' : ""}`;
    slot.scrollIntoView({ block: "nearest" });
  }
  // Takvimde olmayan (31.11.2026) ya da yarım yazılan gün: kutu yazılanı gösterir, değeri boştur; boş tarih sayılıp kaydedilmez.
  const NUMERIC = new Set(["qty", "unitPrice", "discountRate", "rate"]);
  const HEAD = new Set(["issueDate", "validUntil", "deliveryDate", "paymentTerms", "deliveryTerms", "note", "rate", "discountRate"]);
  function cleanNumber(input) {
    const clean = input.value.replace(/[^\d.,]/g, "");
    if (clean === input.value) return;
    const caret = Math.max(0, (input.selectionStart ?? clean.length) - (input.value.length - clean.length));
    input.value = clean;
    input.setSelectionRange?.(caret, caret);
  }
  function formInput(event) {
    const form = view.form;
    const target = event.target;
    if (!form) return;
    clearError();
    if (target.dataset.p) {
      form.party[target.dataset.p] = target.value;
      return;
    }
    const field = target.dataset.f;
    if (!field) return;
    if (NUMERIC.has(field)) cleanNumber(target);
    if (target.dataset.l !== undefined) {
      const index = Number(target.dataset.l);
      const line = form.lines[index];
      if (!line) return;
      line[field] = target.value;
      if (field === "name" || field === "code") {
        // Seçilen ürünün adı ya da kodu değiştirildi: satır artık serbesttir.
        if (line.itemId || line.codeMiss) {
          unlink(line);
          const unit = lineInput(index, "unit");
          if (unit) unit.readOnly = false;
        }
        syncNote(index);
        if (field === "code" && !target.value.trim()) return hideHits();
        searchItems(index, target.value.trim(), field);
      }
      if (field !== "vatRate") scheduleCalc();
      return;
    }
    if (!HEAD.has(field)) return;
    form[field] = target.value;
    if (field === "discountRate") scheduleCalc();
  }
  function formChange(event) {
    const form = view.form;
    const target = event.target;
    const field = target.dataset.f;
    if (!form || !field) return;
    clearError();
    if (target.dataset.l !== undefined) {
      const index = Number(target.dataset.l);
      const line = form.lines[index];
      if (!line) return;
      line[field] = target.value;
      const typed = target.value.trim();
      if (field === "code" && typed && !line.itemId && nameFree(line)) rememberPick(form, pickTyped(index, "code", typed, { leave: true }));
      if (field === "name" && typed && !line.itemId && codeFree(line)) rememberPick(form, pickTyped(index, "name", typed, { leave: true }));
      if (field === "vatRate") {
        line.handVat = true;
        syncAutoPrice(form, line);
        renderLines();
      }
      return scheduleCalc(0);
    }
    if (field === "allVat") {
      if (target.value === "") return;
      form.allVat = target.value;
      for (const line of form.lines) {
        Object.assign(line, { vatRate: target.value, handVat: true });
        syncAutoPrice(form, line);
      }
      renderLines();
      return scheduleCalc(0);
    }
    if (field === "pricesIncludeVat") {
      form.pricesIncludeVat = target.checked;
      form.lines.forEach(line => syncAutoPrice(form, line));
      renderLines();
      return scheduleCalc(0);
    }
    if (field === "currency") {
      form.currency = target.value;
      form.rate = "";
      const rate = body().querySelector("[data-rate-field]");
      rate.hidden = form.currency === "TRY";
      rate.querySelector("[data-rate-label]").textContent = `Kur (1 ${form.currency} = ? TL)`;
      rate.querySelector("input").value = "";
      form.lines.forEach(line => syncAutoPrice(form, line));
      renderLines();
      return scheduleCalc(0);
    }
    if (!HEAD.has(field)) return;
    form[field] = target.value;
    if (field === "validUntil") form.validAuto = false;
    // Kullanıcı elle değiştirmediyse geçerlilik, teklif tarihiyle birlikte ilerler.
    if (field === "issueDate" && form.kind === "offer" && form.validAuto && HOF.fullDate(target.value)) {
      form.validUntil = shiftDay(target.value, Number(meta.defaults.validDays) || 0);
      const node = body().querySelector('[data-f="validUntil"]');
      if (node) node.value = form.validUntil;
    }
  }
  function formKey(event) {
    const target = event.target;
    const field = target.dataset?.f;
    if (target.dataset?.l === undefined || !field) return;
    const index = Number(target.dataset.l);
    if (field === "name" || field === "code") {
      const list = body()?.querySelector(`[data-hits="${index}"]`);
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (field === "code" && target.value.trim()) return void rememberPick(view.form, pickTyped(index, "code", target.value.trim()));
      const waiting = searchDue === index && Boolean(target.value.trim());
      if (!list || (list.hidden && !waiting)) return;
      // Liste daha gelmediyse ya da hâlâ önceki harflerinse ilk satırı yazılan ürün değildir: tam uyan ad bağlanır, yoksa yeni liste açılır.
      if (waiting || list.dataset.q !== target.value.trim()) return void rememberPick(view.form, pickTyped(index, "name", target.value.trim()));
      const item = list.querySelector("li.is-exact[data-item]") || list.querySelector("li[data-item]");
      if (item) return pickFromList(item);
      list.hidden = true;
      return;
    }
    if (event.key === "Enter" && ["unitPrice", "discountRate"].includes(field)) {
      event.preventDefault();
      if (index === view.form.lines.length - 1) addLine();
      else lineInput(index + 1, "name")?.focus();
    }
  }
  function pickFromList(node) {
    const list = node.closest("[data-hits]");
    pickItem(Number(list.dataset.hits), JSON.parse(list.dataset.items || "[]").find(item => item.id === node.dataset.item));
  }
  function addLine() {
    const form = view.form;
    const last = form.lines[form.lines.length - 1];
    // Yeni kalem, son kalemde elle seçilen oranı sürdürür; son ürünün kartından gelen oranı almaz (S-258-83).
    const vat = form.allVat || (last?.handVat ? last.vatRate : "");
    form.lines.push({ ...blankLine(vat || undefined), handVat: Boolean(vat) });
    renderLines();
    lineInput(form.lines.length - 1, "name")?.focus();
  }
  async function formAction(act, target) {
    const form = view.form;
    if (!form) return;
    if (act === "add-line") return addLine();
    if (act === "line-more") {
      const line = form.lines[Number(target.dataset.l)];
      line.more = !line.more;
      renderLines();
      if (line.more) lineInput(target.dataset.l, "description")?.focus();
      return;
    }
    if (act === "line-remove") {
      const at = Number(target.dataset.l);
      form.lines.splice(at, 1);
      if (!form.lines.length) form.lines.push(blankLine(form.allVat || undefined));
      body()?.querySelector("[data-lines]")?.replaceChildren(); // kutular formun durumundan çizilir: silinen kaleme yazılan, sırası kayan kalemin kutusunda görünmez
      renderLines();
      lineInput(Math.min(at, form.lines.length - 1), "code")?.focus({ preventScroll: true });
      return scheduleCalc(0);
    }
    if (act === "party-by") {
      const byAccount = target.dataset.by === "1";
      if (byAccount === form.byAccount) return;
      // Cari kutusuna yazılıp seçilmeyen ad kaybolmaz: elle yazımda Firma / Ad Soyad olur.
      const typed = body()?.querySelector("[data-acc-query]")?.value.trim();
      if (!byAccount && typed && !form.party.name) form.party.name = typed;
      form.byAccount = byAccount;
      renderParty();
      return focusParty();
    }
    if (act === "cancel-form") {
      if (modal.isDirty() && !(await HOF.closeQuestion())) return;
      return form.id ? loadDoc(form.id) : showList();
    }
    if (act === "reload-form") return loadDoc(form.id);
    if (act === "save") return save();
  }
  function focusFailure(form, data) {
    const field = String(data?.field || "");
    if (!field) return;
    if (field === "accountId") return focusParty();
    if (field.startsWith("party.")) return focusNode(body()?.querySelector(`[data-p="${field.slice(6)}"]`));
    if (Number.isInteger(data.line)) {
      const index = form.lines.indexOf(usedLines(form)[data.line]);
      return focusNode(lineInput(index, field)) || focusNode(lineInput(index, "name"));
    }
    if (field === "lines") return focusNode(lineInput(firstEmpty(form), "name"));
    return focusNode(body()?.querySelector(`[data-f="${field}"]:not([data-l])`));
  }
  async function save() {
    const form = view.form;
    if (!form || form.busy) return;
    clearError();
    const refuse = (message, focus) => {
      showError(message);
      focus();
    };
    const wrong = HOF.dateProblem(body());
    if (wrong) return refuse(wrong.message, () => focusNode(wrong.input));
    if (!form.issueDate) return refuse(`${names(form.kind).date}'ni yazın.`, () => focusNode(body()?.querySelector('[data-f="issueDate"]')));
    if (form.kind === "offer" && form.byAccount && !form.account) return refuse("Müşteriyi listeden seçin; cari açmadan teklif verecekseniz “Elle Yaz”a geçin.", focusParty);
    form.busy = true;
    const button = body()?.querySelector('[data-act="save"]');
    if (button) button.disabled = true;
    try {
      await form.pick;
      // Ürün araması yanıtsız kaldıysa bir kez daha aranır; yine olmazsa stoklu mal sessizce serbest satır olarak yazılmaz.
      for (const line of form.lines.filter(item => item.lookupFailed && !item.itemId)) {
        const index = form.lines.indexOf(line);
        const field = line.name.trim() ? "name" : "code";
        await pickTyped(index, field, line[field].trim(), { leave: true });
        if (line.lookupFailed) throw new Error(`${index + 1}. kalemin stok kartı aranamadı (bağlantı kurulamadı). Bağlantıyı denetleyip yeniden Kaydet'e basın.`);
      }
      if (view.form !== form) return;
      // Kodu ya da fiyatı yazılmış, adı boş satır sessizce atılmaz.
      const nameless = form.lines.findIndex(line => !line.itemId && !line.name.trim() && (line.code.trim() || line.unitPrice || line.description.trim()));
      if (nameless >= 0) {
        showError(`${nameless + 1}. kalemin adı boş; ürün ya da hizmet adını yazın veya satırı silin.`);
        return void focusNode(lineInput(nameless, "name"));
      }
      const payload = formBody(form);
      const saved = form.id
        ? await HOF.api(`${API}/${encodeURIComponent(form.id)}`, { method: "PUT", body: { ...payload, updatedAt: form.updatedAt } })
        : await HOF.api(API, { method: "POST", body: { ...payload, requestId: form.requestId } });
      if (view.form !== form) return;
      HOF.toast(form.id ? `${saved.number} kaydedildi.` : `${saved.number} numaralı ${names(form.kind).one.toLocaleLowerCase("tr-TR")} kaydedildi.`, { type: "success" });
      showDoc(saved);
    } catch (error) {
      if (view.form !== form) return;
      showError(error.message, { reload: Boolean(form.id) && error.data?.code === "offer-stale" });
      focusFailure(form, error.data);
    } finally {
      form.busy = false;
      if (button) button.disabled = false;
    }
  }

  // ---------- Belge ----------
  async function loadDoc(id, { quiet = false } = {}) {
    try {
      const doc = await HOF.api(`${API}/${encodeURIComponent(id)}`, quiet ? { background: true } : {});
      if (!modal || (quiet && (view.mode !== "card" || view.id !== id))) return;
      showDoc(doc);
    } catch (error) {
      if (quiet && !HOF.lostRecord(error)) throw error;
      if (quiet && (view.mode !== "card" || view.id !== id)) return;
      HOF.toastError(error);
      if (!quiet || HOF.lostRecord(error)) showList();
    }
  }
  function showDoc(doc) {
    Object.assign(view, { kind: doc.kind, id: doc.id, doc, form: null });
    if (view.list && view.list.kind !== doc.kind) Object.assign(view, { list: null, state: "" });
    setMode("card");
    renderCard();
  }
  // S-258-72: hiç faturası olmayan siparişte düğme "Siparişi İptal Et"; adı sunucu verir (durum adının kuralı), işleyiş aynıdır.
  const cancels = doc => doc.closeLabel === "Siparişi İptal Et";
  const pdfUrl = doc => `${API}/${encodeURIComponent(doc.id)}/belge.pdf`;
  // Faturaya dönüştürme fatura ekranının işidir (HOF.invoices.fromOrder); yetkisi olmayanda düğme pasif kalır ve nedeni yazar.
  const NO_INVOICE = "fatura kaydetme yetkiniz yok; yöneticinizden isteyin.";
  const invoiceWhy = doc => (canDo(doc, "invoice") ? "" : doc.blocks?.invoice || (canManage() && !HOF.can("invoices.manage") ? `Faturaya Dönüştür: ${NO_INVOICE}` : ""));
  function renderCard() {
    const root = body();
    const doc = view.doc;
    if (!root || !doc) return;
    const order = doc.kind === "order";
    const cur = doc.currency;
    const party = doc.party || {};
    const name = names(doc.kind);
    const fact = (label, value) => (value ? `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>` : "");
    const manage = canManage();
    const phone = HOF.workspace?.extractPhones?.(party.phone || "")[0] || "";
    const mail = String(party.email || "").trim();
    const small = "hof-button hof-button-small";
    const button = (act, label, { ghost = true, danger = false, off = false, tip = "" } = {}) => `<button type="button" class="${small}${danger ? " hof-button-danger-ghost" : ghost ? " hof-button-ghost" : ""}" data-act="${act}" ${off ? "disabled" : ""} ${tip ? `title="${esc(tip)}"` : ""}>${label}</button>`;
    const blocks = doc.blocks || {};
    const steps = [];
    if (manage && !order) {
      if (["waiting", "expired", "orphan"].includes(doc.state)) steps.push(button("accept", "Kabul Edildi", { ghost: false, off: !canDo(doc, "accept"), tip: blocks.accept || "Teklif siparişe dönüşür" }));
      if (canDo(doc, "reject")) steps.push(button("reject", "Reddedildi"));
      if (canDo(doc, "reopen")) steps.push(button("reopen", "Reddi Geri Al"));
    }
    if (order) {
      const why = invoiceWhy(doc);
      if (manage && ["open", "partial", "unknown"].includes(doc.state)) steps.push(button("invoice", "Faturaya Dönüştür", { ghost: false, off: Boolean(why) || !canDo(doc, "invoice"), tip: why }));
      if (manage && HOF.can("accounts.collect") && doc.accountId && !doc.accountDeleted) steps.push(button("collect", "+ Tahsilat", { tip: "Kapora ya da ödeme cariye yazılır" }));
      if (canDo(doc, "close")) steps.push(button("close", esc(doc.closeLabel), { tip: cancels(doc) ? "Sipariş iptal edilir; Yeniden Aç ile geri alınır" : "Gitmeyecek miktar için sipariş kapatılır" }));
      if (canDo(doc, "open")) steps.push(button("open", "Yeniden Aç"));
    }
    const edits = manage ? [button("edit", "Düzenle", { off: !canDo(doc, "edit"), tip: blocks.edit }), button("copy", "Kopyala", { tip: `Aynı kalemlerle yeni ${name.one.toLocaleLowerCase("tr-TR")}` }), button("delete", "Sil", { danger: true, off: !canDo(doc, "delete"), tip: blocks.delete })] : [];
    const why = manage ? [["Düzenle", blocks.edit], ["Sil", blocks.delete], ["Kabul Edildi", ["waiting", "expired", "orphan"].includes(doc.state) ? blocks.accept : ""], ["", order && ["open", "partial", "unknown"].includes(doc.state) ? invoiceWhy(doc) : ""]].filter(([, text]) => text && text !== doc.remainingError) : []; // kalan hesaplanamıyorsa nedeni aşağıda bir kez yazar
    const left = value => (value === null || value === undefined ? '<span class="hof-muted">Hesaplanamıyor</span>' : esc(qtyText(value)));
    const lines = doc.lines
      .map((line, index) => `<tr><td>${index + 1}</td><td><b>${esc(line.name)}</b>${line.code ? `<small>${esc(line.code)}</small>` : ""}${line.description ? `<small>${esc(line.description)}</small>` : ""}${line.itemDeleted ? '<small class="hof-inv-warn">Stok kartı silinmiş</small>' : ""}</td>
        <td class="num" data-label="${order ? "Sipariş" : "Miktar"}">${esc(qtyText(line.qty))} ${esc(line.unit)}</td>
        ${order ? `<td class="num" data-label="Faturalanan">${left(line.invoiced)}${line.draft > 0 ? `<small>Taslakta ${esc(qtyText(line.draft))}</small>` : ""}</td><td class="num" data-label="Kalan"><b>${left(line.remaining)}</b>${line.over > 0 ? `<small class="hof-inv-warn">${esc(qtyText(line.over))} fazla faturalandı</small>` : ""}</td>` : ""}
        <td class="num" data-label="Birim Fiyat">${esc(curPrice(line.unitPrice, cur))}</td><td class="num" data-label="İsk.">${Number(line.discountRate) ? `%${esc(inputNum(line.discountRate))}` : "—"}</td><td class="num" data-label="KDV">%${esc(inputNum(line.vatRate))}</td><td class="num" data-label="Tutar">${esc(curMoney(line.net, cur))}</td></tr>`)
      .join("");
    const invoices = (doc.invoices || [])
      .map(item => {
        const label = esc(item.number || "Taslak");
        const link = item.archivedYear ? `<b>${label}</b> · ${esc(item.archivedYear)} Arşivi` : HOF.can("invoices.view") ? `<a href="#" data-open-invoice="${esc(item.id)}">${label}</a>` : `<b>${label}</b>`;
        return `<li>${link} · ${esc(dayText(item.issueDate))} · ${esc(curMoney(item.payable, item.currency))} · ${esc(item.statusLabel)}</li>`;
      })
      .join("");
    // Okunamayan arşiv "fatura yok" demek değildir.
    const noInvoices = doc.remainingError ? "Arşivi açılamayan yılda kesilen faturalar burada görünmez." : invoices ? "" : "Bu siparişten fatura kesilmedi.";
    const linked = order ? doc.source : doc.order;
    // Elle yazılan teklif cariye bağlı değildir; kabul edilince siparişinin carisi gösterilir.
    const owner = doc.accountId ? { id: doc.accountId, name: party.name, deleted: doc.accountDeleted } : doc.order?.accountId ? { id: doc.order.accountId, name: doc.order.accountName, deleted: doc.order.accountDeleted } : null;
    HOF.swap(
      root,
      `<div class="hof-plan-head">
        <div class="hof-plan-headline"><button type="button" class="hof-plan-back" data-act="back" title="Listeye dön">← Liste</button>
          <div class="hof-plan-title"><h3>${esc(name.one)} ${esc(doc.number)} ${pill(doc.state, doc.stateLabel)}</h3><small>${esc(party.name || "")} · ${esc(dayText(doc.issueDate))}</small></div></div>
        <div class="hof-chq-amount"><strong>${esc(curMoney(doc.totals.payable, cur))}</strong><span>Genel Toplam</span></div>
      </div>
      ${steps.length || edits.length ? `<div class="hof-chq-actions" role="toolbar" aria-label="${esc(name.one)} İşlemleri">${steps.length ? `<span class="hof-plan-toolgroup">${steps.join("")}</span>` : ""}<span class="hof-plan-toolgroup">${edits.join("")}</span></div>` : ""}
      <div class="hof-chq-actions" role="toolbar" aria-label="Çıktı ve Paylaşma"><span class="hof-plan-toolgroup">${HOF.office?.outputButtons ? HOF.office.outputButtons(pdfUrl(doc), "card", "", name.one) : HOF.outputButton({ kind: "pdf", href: pdfUrl(doc), what: name.one, attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: `${API}/${encodeURIComponent(doc.id)}/belge.xlsx`, what: name.one, attrs: "download" })}${phone ? `<button type="button" class="${small} hof-button-ghost hof-whatsapp" data-act="whatsapp" data-wa="${esc(phone)}">WhatsApp</button>` : ""}<button type="button" class="${small} hof-button-ghost" data-act="email" title="${mail ? `${esc(mail)} adresine e-posta penceresi açılır; PDF indirilir` : "Alıcının e-posta adresi yazılmamış"}">E-Posta</button></span></div>
      ${why.length ? `<ul class="hof-inv-blocks">${why.map(([label, text]) => `<li>${label ? `<b>${label}:</b> ` : ""}${esc(text)}</li>`).join("")}</ul>` : ""}
      ${doc.remainingError ? `<p class="hof-inv-banner is-warn" role="status"><span>${esc(doc.remainingError)}</span></p>` : ""}
      ${(doc.notices || []).map(text => `<p class="hof-inv-banner">${esc(text)}</p>`).join("")}
      ${doc.closedAt ? `<p class="hof-inv-banner">${esc(HOF.formatDateTime(doc.closedAt))} tarihinde kapatıldı${doc.closedBy ? ` (${esc(doc.closedBy)})` : ""}. Kalan miktar faturalanmayacak.</p>` : ""}
      <dl class="hof-chq-facts">
        ${fact("Cari", !owner ? "Bağlı cari yok" : owner.deleted || !HOF.can("accounts.view") ? `${esc(owner.name)}${owner.deleted ? " (silinmiş)" : ""}` : `<a href="#" data-open-account="${esc(owner.id)}">${esc(owner.name)}</a>`)}
        ${fact("Yetkili", esc(party.contact || ""))}
        ${fact("Telefon", esc(party.phone || ""))}
        ${fact("E-Posta", esc(mail))}
        ${fact(String(party.taxNo || "").length === 11 ? "TC Kimlik No" : "Vergi No", esc([party.taxNo, party.taxOffice].filter(Boolean).join(" · ")))}
        ${fact("Adres", esc([party.address, party.district, party.city].filter(Boolean).join(", ")))}
        ${order ? "" : fact("Geçerlilik Tarihi", esc(dayText(doc.validUntil) || "Süresiz"))}
        ${fact("Teslim Tarihi", esc(dayText(doc.deliveryDate)))}
        ${fact("Teslim", esc(doc.deliveryTerms || ""))}
        ${fact("Ödeme Koşulu", esc(doc.paymentTerms || ""))}
        ${fact("Para Birimi", cur === "TRY" ? "" : `${esc(cur)}${Number(doc.rate) > 0 ? ` · kur ${esc(inputNum(doc.rate))}` : ""}`)}
        ${linked ? fact(order ? "Teklif" : "Sipariş", linked.deleted ? `${esc(linked.number)} (silinmiş)` : `<a href="#" data-open-offer="${esc(linked.id)}">${esc(linked.number)}</a>${linked.stateLabel ? ` · ${esc(linked.stateLabel)}` : ""}`) : ""}
        ${fact("Kaydeden", esc(doc.actorName || ""))}
      </dl>
      <div class="hof-rep-table"><table class="hof-table hof-inv-doc-lines hof-offer-doc-lines"><thead><tr><th>#</th><th>Ürün / Hizmet</th><th class="num">${order ? "Sipariş" : "Miktar"}</th>${order ? '<th class="num">Faturalanan</th><th class="num">Kalan</th>' : ""}<th class="num">Birim Fiyat</th><th class="num">İsk.</th><th class="num">KDV</th><th class="num">Tutar</th></tr></thead><tbody>${lines}</tbody></table></div>
      <div class="hof-inv-bottom">
        <section class="hof-inv-pay">${order ? `<h4>Faturalar</h4>${invoices ? `<ul class="hof-inv-paylist">${invoices}</ul>` : ""}${noInvoices ? `<p class="hof-muted">${noInvoices}</p>` : ""}` : ""}<h4>Not</h4><p class="${doc.note ? "hof-offer-note" : "hof-muted"}">${esc(doc.note || "Not yok.")}</p></section>
        <section class="hof-inv-sum">${totalsHtml(doc.totals, doc.pricesIncludeVat, cur, doc.amountInWords)}</section>
      </div>`,
    );
  }
  async function post(doc, action, done) {
    try {
      const saved = await HOF.api(`${API}/${encodeURIComponent(doc.id)}/${action}`, { method: "POST", body: { updatedAt: doc.updatedAt } });
      HOF.toast(done, { type: "success" });
      if (view.doc?.id === saved.id) showDoc(saved);
    } catch (error) {
      HOF.toastError(error);
      // Belge biz bakarken değişti: güncel hâli gösterilir, kullanıcı yeniden karar verir.
      if (error.status === 409 && view.doc?.id === doc.id) await loadDoc(doc.id);
    }
  }
  async function cardAction(act, target) {
    const doc = view.doc;
    if (!doc) return;
    const number = doc.number;
    if (act === "edit") return startForm({ kind: doc.kind, source: doc, edit: true });
    if (act === "copy") {
      try {
        const copy = await HOF.api(`${API}/${encodeURIComponent(doc.id)}/copy`);
        startForm({ kind: doc.kind, source: copy });
        if (copy.notices?.length) HOF.toast(copy.notices.join(" "), { type: "info", timeout: 7000 });
      } catch (error) {
        HOF.toastError(error);
      }
      return;
    }
    if (act === "delete") {
      if (!(await HOF.confirm({ title: `${names(doc.kind).one} Silinsin mi?`, message: `${number} silinecek. ${HOF.trashHint()}`, confirmLabel: "Sil", danger: true }))) return;
      try {
        const result = await HOF.api(`${API}/${encodeURIComponent(doc.id)}?updatedAt=${encodeURIComponent(doc.updatedAt)}`, { method: "DELETE" });
        HOF.toast(`${number} silindi.${result.offer ? ` ${result.offer.number} yeniden kabul edilebilir.` : ""}`, { type: "success" });
        showList();
      } catch (error) {
        HOF.toastError(error);
        if (error.status === 409) await loadDoc(doc.id);
      }
      return;
    }
    if (act === "accept") return acceptForm(doc);
    if (act === "reject") return post(doc, "reject", `${number} reddedildi olarak işaretlendi.`);
    if (act === "reopen") return post(doc, "reopen", `${number} için ret geri alındı.`);
    if (act === "close") {
      const what = cancels(doc) ? `${number} siparişi iptal edilecek` : `${number} siparişinin faturalanmamış miktarı kapatılacak`;
      if (!(await HOF.confirm({ title: doc.closeLabel, message: `${what}; Yeniden Aç ile geri alınır. Alınan kapora müşterinin alacağı olarak durur.`, confirmLabel: doc.closeLabel, safeFocus: true }))) return;
      return post(doc, "close", cancels(doc) ? `${number} iptal edildi.` : `${number} kapatıldı.`);
    }
    if (act === "open") return post(doc, "open", `${number} yeniden açıldı.`);
    if (act === "collect") return HOF.accounts?.collect(doc.accountId, { note: `${number} siparişi için kapora`, deposit: true });
    if (act === "invoice") return toInvoice(doc.id);
    if (act === "whatsapp") return shareWhatsapp(doc, target.dataset.wa);
    if (act === "email") return shareEmail(doc);
  }
  function toInvoice(id) {
    modal?.close();
    return HOF.invoices.fromOrder(id);
  }

  // ---------- Paylaşma (fatura penceresindeki yol: PDF iner, hazır metinli sohbet / posta açılır) ----------
  function shareText(doc, separator = " ") {
    const word = doc.kind === "order" ? "siparişiniz" : "teklifimiz";
    // Süresi dolmuş, kabul ya da reddedilmiş teklifte "geçerlidir" yazılmaz.
    const valid = doc.kind === "offer" && doc.state === "waiting" && doc.validUntil ? ` ${dayText(doc.validUntil)} tarihine kadar geçerlidir.` : "";
    const seller = String(meta?.sellerName || "").trim();
    return `Sayın ${doc.party?.name || ""},${separator}${dayText(doc.issueDate)} tarihli ${doc.number} numaralı ${word}: ${curMoney(doc.totals.payable, doc.currency)}.${valid} PDF ektedir.${seller ? `${separator}${seller}` : ""}`;
  }
  function downloadPdf(doc) {
    const link = document.createElement("a");
    link.href = `${pdfUrl(doc)}?download=1`;
    link.download = `${doc.number}.pdf`;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  function shareWhatsapp(doc, wa) {
    if (!wa) return;
    downloadPdf(doc);
    const text = shareText(doc);
    window.open(HOF.whatsapp?.waUrl ? HOF.whatsapp.waUrl(wa, text) : `https://wa.me/${wa}?text=${encodeURIComponent(text)}`, "hof-whatsapp");
    HOF.toast("PDF indirildi; WhatsApp'ta sohbete ekleyip gönderin.", { type: "info", timeout: 6000 });
  }
  function shareEmail(doc) {
    const mail = String(doc.party?.email || "").trim();
    if (!mail) return HOF.toast(doc.accountId ? "Alıcının e-posta adresi yok; cari kartına yazıp belgeyi Düzenle ile yeniden kaydedin." : "Alıcının e-posta adresi yok; Düzenle ile yazın.", { type: "error" });
    return HOF.sendMail({ to: mail, subject: `${names(doc.kind).one} ${doc.number}`, body: shareText(doc, "\n\n"), download: () => downloadPdf(doc) });
  }

  // ---------- Kabul ----------
  const REASONS = { taxNo: "vergi no aynı", phone: "telefon aynı", name: "ad aynı" };
  function acceptForm(doc) {
    const linked = Boolean(doc.accountId && !doc.accountDeleted);
    const state = { requestId: HOF.requestId(), candidates: [], canCreate: true, asked: "", choice: "", expiredOk: false, busy: false, account: null };
    const why = HOF.can("invoices.manage") ? "" : `Kaydet ve Hemen Faturala: ${NO_INVOICE}`;
    const box = HOF.modal({
      title: "Teklif Kabul Edildi",
      eyebrow: doc.number,
      size: "wide",
      body: `<form class="hof-form hof-offer-accept" novalidate>
        <p class="hof-modal-text">${esc(doc.party?.name || "")} için sipariş açılır. Müşteri azını istediyse miktarı düşürün; 0 yazılan kalem siparişe girmez. Teklifin aslı değişmez.</p>
        ${linked ? "" : '<section class="hof-offer-candidates" data-candidates></section><div data-accept-account></div>'}
        <div class="hof-inv-head"><label class="hof-field"><span>Sipariş Tarihi</span><input type="date" name="orderDate" value="${esc(todayIso())}"></label><label class="hof-field"><span>Teslim Tarihi</span><input type="date" name="deliveryDate" value="${esc(doc.deliveryDate || "")}"></label></div>
        <div class="hof-rep-table"><table class="hof-table hof-offer-accept-lines"><thead><tr><th>Ürün / Hizmet</th><th class="num">Teklif</th><th class="num">Kabul Edilen</th></tr></thead><tbody>${doc.lines.map((line, index) => `<tr><td><b>${esc(line.name)}</b>${line.description ? `<small>${esc(line.description)}</small>` : ""}</td><td class="num">${esc(qtyText(line.qty))} ${esc(line.unit)}</td><td class="num"><input class="num" name="qty-${index}" data-qty="${index}" inputmode="decimal" value="${esc(inputNum(line.qty))}" aria-label="${esc(line.name)} kabul edilen miktar"></td></tr>`).join("")}</tbody></table></div>
        ${why ? `<ul class="hof-inv-blocks"><li>${esc(why)}</li></ul>` : ""}
        <p class="hof-form-error" role="alert" data-accept-error></p>
        <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-cancel>Vazgeç</button><button type="button" class="hof-button hof-button-ghost" data-invoice ${why ? "disabled" : ""}>Kaydet ve Hemen Faturala</button><button type="submit" class="hof-button">Kaydet</button></div></form>`,
    });
    const form = box.dialog.querySelector("form");
    const error = form.querySelector("[data-accept-error]");
    box.dialog.classList.add("hof-offers-accept-modal");
    let picker = null;
    if (!linked && HOF.can("accounts.view") && HOF.accounts?.picker) {
      picker = HOF.accounts.picker({
        label: "Cari",
        help: "Boş bırakırsanız program var olan cariyi vergi no, telefon ve adla arar; yoksa teklifteki bilgilerle yeni cari açar.",
        onPick: account => {
          state.account = account?.id ? account : null;
          if (state.account) state.choice = "";
          renderCandidates();
        },
      });
      form.querySelector("[data-accept-account]").replaceChildren(picker);
    }
    function renderCandidates() {
      const slot = form.querySelector("[data-candidates]");
      if (!slot || !state.candidates.length) return;
      const option = (value, title, note) => `<label class="hof-offer-candidate"><input type="radio" name="candidate" value="${esc(value)}" ${state.choice === value ? "checked" : ""}><span><b>${esc(title)}</b><small>${esc(note)}</small></span></label>`;
      slot.innerHTML = `<h4>Bu Müşteri Kayıtlı Olabilir</h4><p>${esc(state.asked)}</p>${state.candidates
        .map(item => option(item.id, `${item.name}${item.refNo ? ` · No ${item.refNo}` : ""}`, [item.phone, item.taxNo ? `Vergi No ${item.taxNo}` : "", item.typeLabel, (item.reasons || []).map(reason => REASONS[reason]).filter(Boolean).join(", ")].filter(Boolean).join(" · ")))
        .join("")}${state.canCreate ? option("new", "Yeni Cari Aç", "Teklifteki bilgilerle ayrı bir cari açılır") : '<small class="hof-muted">Yeni cari açmak için Cari Yönetimi yetkisi gerekir; listeden ya da aşağıdaki kutudan bir cari seçin.</small>'}`;
    }
    const typedAccount = () => (state.account ? "" : form.querySelector("[data-acc-query]")?.value.trim() || "");
    form.querySelector("[data-cancel]").onclick = () => box.close();
    form.addEventListener("input", event => {
      error.textContent = "";
      if (event.target.dataset.qty !== undefined) cleanNumber(event.target);
    });
    form.addEventListener("change", event => {
      if (event.target.name !== "candidate") return;
      state.choice = event.target.value;
      if (state.account || typedAccount()) {
        const wanted = state.choice;
        picker?.setAccount(null);
        state.choice = wanted;
        renderCandidates();
      }
    });
    const payload = () => ({
      requestId: state.requestId,
      updatedAt: doc.updatedAt,
      orderDate: form.elements.orderDate.value,
      deliveryDate: form.elements.deliveryDate.value,
      lines: doc.lines.map((line, index) => ({ id: line.id, qty: form.querySelector(`[data-qty="${index}"]`).value.trim() })),
      ...(linked ? {} : state.account ? { accountId: state.account.id } : state.choice === "new" ? { newAccount: true, seen: state.candidates.map(item => item.id) } : state.choice ? { accountId: state.choice } : {}),
      ...(state.expiredOk ? { expiredOk: true } : {}),
    });
    async function submit(invoice) {
      if (state.busy) return;
      const refuse = (message, node) => {
        error.textContent = message;
        focusNode(node);
      };
      const wrong = HOF.dateProblem(form);
      if (wrong) return refuse(wrong.message, wrong.input);
      if (!form.elements.orderDate.value) return refuse("Sipariş Tarihi'ni yazın.", form.elements.orderDate);
      const blank = [...form.querySelectorAll("[data-qty]")].find(input => !input.value.trim());
      if (blank) return refuse(`“${doc.lines[Number(blank.dataset.qty)].name}” için kabul edilen miktarı yazın; siparişe girmeyecekse 0 yazın.`, blank);
      if (typedAccount()) return refuse(`“${typedAccount()}” listeden seçilmedi. Cariyi listeden seçin; ${state.choice ? "yukarıdaki işaretli seçenek geçerliyse" : "yeni cari açılacaksa"} kutuyu boşaltın.`, form.querySelector("[data-acc-query]"));
      error.textContent = "";
      if (state.candidates.length && !state.choice && !state.account) {
        error.textContent = state.canCreate ? "Listeden müşteriyi seçin ya da Yeni Cari Aç'ı işaretleyin." : "Listeden müşteriyi seçin.";
        return form.querySelector('[name="candidate"]')?.focus();
      }
      state.busy = true;
      const buttons = [...form.querySelectorAll(".hof-actions button")].filter(item => !item.disabled);
      buttons.forEach(item => (item.disabled = true));
      let again = false;
      try {
        const result = await HOF.api(`${API}/${encodeURIComponent(doc.id)}/accept`, { method: "POST", body: payload() });
        box.close();
        HOF.toast(`${result.order.number} siparişi açıldı.${result.account?.created ? ` “${result.account.name}” carisi açıldı.` : ""}${(result.notices || []).map(text => ` ${text}`).join("")}`, { type: "success", timeout: 6000 });
        if (invoice) return toInvoice(result.order.id);
        if (modal) showDoc(result.order);
      } catch (failure) {
        const data = failure.data || {};
        if (data.code === "offer-expired") again = await HOF.confirm({ title: "Teklifin Süresi Doldu", message: failure.message, confirmLabel: "Yine de Kabul Et", safeFocus: true });
        else if (data.code === "account-candidates") {
          Object.assign(state, { candidates: data.candidates || [], canCreate: data.canCreate !== false, choice: "", asked: failure.message });
          renderCandidates();
          form.querySelector('[name="candidate"]')?.focus();
          form.querySelector("[data-candidates]").scrollIntoView({ block: "nearest" });
        } else if (["offer-accepted", "offer-stale", "offer-rejected", "offer-missing"].includes(data.code)) {
          box.close();
          HOF.toastError(failure);
          await loadDoc(doc.id);
        } else {
          error.textContent = failure.message;
          if (Number.isInteger(data.line)) form.querySelector(`[data-qty="${data.line}"]`)?.focus();
        }
      } finally {
        state.busy = false;
        buttons.forEach(item => (item.disabled = false));
      }
      if (again) {
        state.expiredOk = true;
        return submit(invoice);
      }
    }
    form.addEventListener("submit", event => {
      event.preventDefault();
      submit(false);
    });
    form.querySelector("[data-invoice]").onclick = () => submit(true);
  }

  // ---------- Olaylar ----------
  function onClick(event) {
    const target = event.target.closest("button, a, tr[data-offer], li[data-item]");
    if (!target) return;
    if (target.matches("li[data-item]")) return pickFromList(target);
    if (target.matches("tr[data-offer]")) return loadDoc(target.dataset.offer);
    if (target.dataset.offerTab) return switchTab(target.dataset.offerTab);
    if (target.dataset.openOffer) {
      event.preventDefault();
      return loadDoc(target.dataset.openOffer);
    }
    if (target.dataset.openAccount) {
      event.preventDefault();
      modal?.close();
      return HOF.accounts?.open(target.dataset.openAccount);
    }
    if (target.dataset.print) {
      const link = target.closest(".hof-plan-output")?.querySelector("a[data-pdf]");
      if (link) HOF.office?.printPdf?.(link.getAttribute("href"));
      return;
    }
    if (target.dataset.state !== undefined) {
      view.state = target.dataset.state;
      return loadList();
    }
    if (target.dataset.preset !== undefined) {
      view.preset = target.dataset.preset;
      [view.from, view.to] = presetRange(view.preset);
      return loadList();
    }
    const act = target.dataset.act;
    if (!act) return;
    if (view.mode === "form") return formAction(act, target);
    if (act === "new") return startForm({ kind: view.kind });
    if (act === "settings") return settingsForm();
    if (act === "more") return loadList(true);
    if (act === "retryList") return loadList();
    if (act === "back") return showList();
    if (view.mode === "card") return cardAction(act, target);
  }
  function switchTab(id) {
    if (id === "invoice") {
      modal?.close();
      return HOF.invoices?.open();
    }
    if (id === view.kind && view.mode === "list") return;
    Object.assign(view, { kind: id, state: "", list: null, listError: "", sort: "date" });
    showList();
    body()?.querySelector(`[data-offer-tab="${id}"]`)?.focus({ preventScroll: true });
  }
  function onChange(event) {
    if (view.mode === "form") return formChange(event);
    if (listDates?.owns(event.target) || event.target.dataset.filter !== "sort") return;
    view.sort = event.target.value;
    loadList();
  }
  function onInput(event) {
    if (view.mode === "form") formInput(event);
  }
  function onKey(event) {
    if (view.mode === "form") return formKey(event);
    if (event.key !== "Enter") return;
    if (event.target.matches("[data-filter='q']")) {
      event.preventDefault();
      view.q = event.target.value.trim();
      return loadList();
    }
    const row = event.target.closest("tr[data-offer]");
    if (row) loadDoc(row.dataset.offer);
  }

  HOF.offers = { open, switchHtml, orderedText, canView };
  HOF.search?.register(() => {
    if (!canView()) return [];
    const path = moduleName();
    return [
      { group: "Sayfa", label: "Siparişler", path, keywords: ["Sipariş", "Açık Sipariş"], run: () => open({ kind: "order" }) },
      ...(canManage() ? [{ group: "İşlem", create: { order: 45, icon: "offers" }, label: "Yeni Teklif", path, keywords: ["Fiyat Teklifi", "Teklif Ver"], run: () => open({ kind: "offer", create: true }) }] : []),
    ];
  });
  window.addEventListener("resize", () => placeOpenHits());
  HOF.whenReady(() => {
    const refresh = HOF.refresher(() => {
      if (!modal) return null;
      if (view.mode === "list") return loadList(false, { quiet: true });
      if (view.mode === "card" && view.id) return loadDoc(view.id, { quiet: true });
      return null;
    });
    HOF.on("live:workspace.changed", change => {
      // Fatura kesilince, iptal edilince ya da silinince siparişin kalanı değişir.
      if (!modal || !["offers", "invoices"].includes(change?.kind)) return;
      if (change.kind === "offers" && view.mode === "card" && change.offerId && ![view.id, view.doc?.source?.id, view.doc?.order?.id].includes(change.offerId)) return;
      refresh();
    });
    HOF.onLedger(["offers", "invoices"], detail => {
      if (!modal || detail.path?.startsWith(API)) return;
      if (detail.local) refresh.now();
      else refresh();
    }, 400);
  });
})();
