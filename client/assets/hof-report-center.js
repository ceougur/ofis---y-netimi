/* DestekOfis — Rapor merkezi (v2.0.7; v2.0.9'dan beri Raporlar penceresinin "Tüm raporlar" sekmesi).
 * Programa girilen her bilginin hazır raporu: Kasa, Cari, Taksit, Çek/Senet, Stok, kayıtlar (tahsilat, not, görev,
 * belge, tablo verisi) ve işlem geçmişi. Solda gruplar ve arama; sağda seçilen raporun süzgeçleri, ekranda ön izleme
 * (ilk 200 satır) ve tek tıkla PDF / Excel. Rapor tanımları sunucudadır (server/routes/report-center.mjs); ekran
 * süzgeçleri raporun bildirdiği parametrelerden kurulur, yeni rapor eklemek için istemci değişmez. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  let center = null;
  let lastId = ""; // sekmeye dönülünce son bakılan rapor açılır

  const GROUP_ICONS = {
    Kasa: "₺",
    Cari: "☰",
    Taksit: "▤",
    "Çek / Senet": "✎",
    Stok: "▦",
    Kayıtlar: "≡",
    Ofis: "◷",
    Banka: "▣",
  };
  const PRESETS = [
    ["thisMonth", "Bu Ay"],
    ["lastMonth", "Geçen Ay"],
    ["last30", "Son 30 Gün"],
    ["thisYear", "Bu Yıl"],
    ["all", "Tüm Zamanlar"],
  ];
  // 2.4.3 (C15): ileriye dönük rapor (sunucu presets: "future"; Banka Nakit Akış Raporu) geçmiş dönem sunmaz. "Bu Ay" ileriye dönük raporda
  // bugünden ay sonuna kadardır (sunucu başlangıcı bugünle kırpar); "Tüm Beklenenler" sınırsız (preset=all).
  const FUTURE_PRESETS = [
    ["next7", "Önümüzdeki 7 Gün"],
    ["next30", "Önümüzdeki 30 Gün"],
    ["next90", "Önümüzdeki 90 Gün"],
    ["thisMonth", "Bu Ay"],
    ["all", "Tüm Beklenenler"],
  ];
  // 2.5.2 Mİ-2 (d): tahsilat raporları (Grup Bazında Tahsilat ve Gecikme, Cari Bazında Tahsilat, Taksit Tahsilatları; sunucu presets: "collection") — müşterinin ilk
  // sorusu "bugün ne kadar ödeme alındı": Bugün / Dün / Bu Hafta (pazartesi–pazar; Cari ekranının dönem seçicisiyle aynı) + öbür düğmeler (üst küme; hatırlanan dönem geçerli).
  const COLLECTION_PRESETS = [["today", "Bugün"], ["yesterday", "Dün"], ["thisWeek", "Bu Hafta"], ...PRESETS];
  // 2.5.5: Gelir Tablosu tek mali yıl içindedir (sunucu presets: "fiscal"); Bilanço tek tarihlidir ("asOf": bir "Tarih" kutusu). İkisinde "Tüm Zamanlar" yok.
  const FISCAL_PRESETS = [
    ["thisMonth", "Bu Ay"],
    ["lastMonth", "Geçen Ay"],
    ["thisQuarter", "Bu Çeyrek"],
    ["lastQuarter", "Geçen Çeyrek"],
    ["thisYear", "Bu Yıl"],
    ["lastYear", "Geçen Yıl"],
  ];
  const AS_OF_PRESETS = [
    ["today", "Bugün"],
    ["lastMonthEnd", "Geçen Ay Sonu"],
    ["lastYearEnd", "Geçen Yıl Sonu"],
  ];
  const PRESET_SETS = { future: FUTURE_PRESETS, collection: COLLECTION_PRESETS, fiscal: FISCAL_PRESETS, asOf: AS_OF_PRESETS };
  const presetsOf = report => PRESET_SETS[report?.presets] || PRESETS;
  const isAsOf = report => report?.presets === "asOf";
  const isFiscal = report => report?.presets === "fiscal";
  // Mali tablo satır türleri (sunucu rowMarks): ara toplam, kalem, hesap, alt hesap. Böyle tablo sık düzene geçmez; girinti "Kalem" kolonunda (hof-ui.css).
  const STATEMENT_MARKS = new Set(["ara", "kalem", "hesap", "alt"]);
  // 2.4.3 (C9): ekranda para biçimi programın öbür pencereleriyle aynı ("₺1.234,56"; HOF.formatMoney). Sunucunun rapor metni ("1.234,56 TL")
  // yalnız ekranda, para kolonlarında, TOPLAM'da ve özet kartlarında çevrilir; PDF ve Excel "TL" kalır (belge biçimi).
  const SCREEN_TL = /([-−]?)(\d{1,3}(?:\.\d{3})*,\d{2}) TL\b/g;
  const screenMoney = value => String(value ?? "").replace(SCREEN_TL, "$1₺$2");
  const todayIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  };
  const presetRange = preset => {
    const today = todayIso();
    const [y, m, d] = today.split("-").map(Number);
    const iso = (year, month, day) => new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
    const quarter = Math.floor((m - 1) / 3) * 3 + 1; // çeyreğin ilk ayı
    const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // pazartesi 0
    return (
      {
        today: { from: today, to: today },
        yesterday: { from: iso(y, m, d - 1), to: iso(y, m, d - 1) },
        thisWeek: { from: iso(y, m, d - weekday), to: iso(y, m, d - weekday + 6) },
        thisMonth: { from: iso(y, m, 1), to: iso(y, m + 1, 0) },
        lastMonth: { from: iso(y, m - 1, 1), to: iso(y, m, 0) },
        last30: { from: iso(y, m, d - 30), to: today },
        thisYear: { from: iso(y, 1, 1), to: iso(y, 12, 31) },
        thisQuarter: { from: iso(y, quarter, 1), to: iso(y, quarter + 3, 0) },
        lastQuarter: { from: iso(y, quarter - 3, 1), to: iso(y, quarter, 0) },
        lastYear: { from: iso(y - 1, 1, 1), to: iso(y - 1, 12, 31) },
        lastMonthEnd: { from: iso(y, m, 0), to: iso(y, m, 0) },
        lastYearEnd: { from: iso(y - 1, 12, 31), to: iso(y - 1, 12, 31) },
        next7: { from: today, to: iso(y, m, d + 7) },
        next30: { from: today, to: iso(y, m, d + 30) },
        next90: { from: today, to: iso(y, m, d + 90) },
        // "Tüm zamanlar": açık tarih gönderilir (sunucu boş aralığı "bu ay" sayardı; kullanıcı yanlış dönem görürdü).
        all: { from: iso(y - 50, 1, 1), to: today },
      }[preset] || { from: "", to: "" }
    );
  };
  const SELECTS = {
    type: { label: "Cari Türü", options: [["", "Tüm Cariler"], ["customer", "Müşteriler"], ["supplier", "Tedarikçiler"], ["other", "Diğer"]] },
    side: { label: "Bakiye", options: [["", "Tümü"], ["debtor", "Borçlular"], ["creditor", "Alacaklılar"], ["nonzero", "Sadece Bakiyesi Olanlar"], ["zero", "Kapalı (bakiyesi sıfır)"], ["overdue", "Gecikmiş Borcu Olanlar"]] },
    direction: { label: "Yön", options: [["", "Alınan ve Verilen"], ["in", "Alınan"], ["out", "Verilen"]] },
    status: { label: "Durum", options: [["", "Tüm Durumlar"], ["open", "Açık (portföyde / ödenecek)"], ["overdue", "Vadesi Geçmiş"], ["soon", "7 Gün İçinde"], ["collected", "Tahsil Edildi"], ["endorsed", "Ciro Edildi"], ["paid", "Ödendi"], ["bounced", "Karşılıksız / İade"]] },
    state: { label: "Kalem", options: [["", "Tüm Kalemler"], ["low", "Kritik Seviyedekiler"], ["out", "Tükenenler"], ["negative", "Eksi Stoktakiler"], ["product", "Ürünler"], ["service", "Hizmetler"]] },
    planStatus: { label: "Kartlar", options: [["active", "Açık Kartlar"], ["closed", "Kapatılanlar"], ["all", "Tümü"]] },
    taskStatus: { label: "Görevler", options: [["all", "Tümü"], ["open", "Açık"], ["done", "Tamamlanan"]] },
    // 2.3.0 İz 3.3 (plan §8.10 kuralı; görünen metinde "Kurumsal" yok): Kredi Kartı (309) ve Kredi (300) yolları; Hesap süzgeci sunucudan (anyAccount).
    payMethod: { label: "Yol", options: [["noncash", "Banka ve POS (Tümü)"], ["bank", "Banka (Havale / EFT)"], ["card", "POS / Kredi Kartı"], ["ccard", "Kredi Kartı"], ["loan", "Kredi"]] },
    // v2.1.0 Aşama 14 (Banka grubu): hareket türü ve hesap grubu. Hesap seçenekleri (bankAccount, feeAccount) sunucunun katalog yanıtından.
    bankMove: { label: "Hareket", options: [["", "Tüm Hareketler"], ["external", "Dış Hareketler"], ["internal", "Transfer (İç Hareketler)"]] },
    bankGroup: { label: "Hesap Grubu", options: [["real", "Gerçek Banka"], ["debt", "Kart ve Kredi Borcu"], ["unassigned", "Hesabı Atanmamış Eski Hareketler"], ["all", "Tümü"]] },
    // 2.2.0 (İz 3.5): POS Ödeme Takvimi'nin kalem türü (POS seçenekleri sunucunun katalog yanıtından: posTerminal).
    posKind: { label: "Tür", options: [["", "Tümü"], ["pos", "POS"], ["blocked", "Blokeli POS"], ["fee", "Komisyon Tahsili"]] },
    // 2.3.0 İz 5.3: POS Satış / POS Komisyon raporlarının tür ve dönem süzgeçleri.
    posSale: { label: "Tür", options: [["", "Tümü"], ["sale", "POS Satışı"], ["refund", "POS İadesi"], ["cancel", "POS İptal İadesi"]] },
    posPeriod: { label: "Dönem", options: [["month", "Aylık"], ["year", "Yıllık"], ["range", "Dönem Toplamı"]] },
    // 2.3.0 (İz 1.7): Şüpheli Alacaklar raporunun Durum ve Neden süzgeçleri (sunucu lib/doubtful-gl.mjs DOUBTFUL_REASONS ile aynı anahtarlar).
    doubtfulStatus: { label: "Durum", options: [["open", "Açık"], ["closed", "Kapanan"], ["all", "Tümü"]] },
    doubtfulReason: { label: "Neden", options: [["", "Tüm Nedenler"], ["cheque", "Karşılıksız Çek"], ["note", "Protestolu Senet"], ["lawsuit", "Dava"], ["enforcement", "İcra"], ["other", "Diğer"]] },
  };
  const DYNAMIC = { bankAccount: "Banka Hesabı", feeAccount: "Banka Hesabı", posTerminal: "POS", anyAccount: "Hesap", glAccount: "Hesap" };
  // 2.5.5: hesap planı seçicisi (Yevmiye Defteri, Büyük Defter). Büyük Defter tek hesabındır: boş seçenek yok, son seçilen hesap hatırlanır (ilk açılışta 100 Kasa). Yevmiye her açılışta
  // "Tüm Hesaplar" ile gelir. Rapordan gelen kod listede yoksa (yetkisizde adsız hesap, kapanmış hesap) kendi koduyla görünür.
  const GL_KEY = "hof.rc.gl.v1";
  const LEDGER_REPORT = "buyuk-defter";
  const glChoices = () => center?.choices?.glAccount || [];
  const choicesOf = (report, name, value) => {
    if (name !== "glAccount") return center.choices?.[name] || [["", "Tümü"]];
    const list = report.id === LEDGER_REPORT ? glChoices() : [["", "Tüm Hesaplar"], ...glChoices()];
    return value && !list.some(([code]) => code === value) ? [...list, [value, value]] : list;
  };
  const rememberedAccount = () => {
    let saved = "";
    try {
      saved = localStorage.getItem(GL_KEY) || "";
    } catch {
      // gizli pencere / kapalı depolama: hafıza olmadan çalışır
    }
    return glChoices().some(([code]) => code === saved) ? saved : "100";
  };
  const rememberAccount = code => {
    try {
      localStorage.setItem(GL_KEY, code);
    } catch {
      // gizli pencere / kapalı depolama
    }
  };
  // 2.4.5 madde 6d (müşteri isteği M2): açılıp kapanan seçenekler (işaretliyse "1" gider). Cari Ekstre → Fatura Kalemlerini Göster (Ayrıntılı Cari Ekstre).
  const CHECKS = { items: "Fatura Kalemlerini Göster" };
  // 2.5.2 Mİ-2 (d): Grup / Alt Grup süzgeci (Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları) — carinin bugünkü grubu; seçenekler sunucunun katalog
  // yanıtından (groups: cari grupları, Cari ekranıyla aynı sıra). "Grupsuz" = görünen grubu olmayan cari (Cari ekranının Grup Özeti'ndeki satır); Alt Grup seçicisi
  // seçilen grubun alt gruplarını gösterir (grubu daraltır). Son seçim rapor başına hatırlanır (dönem hafızası gibi); silinmiş grup hatırlanmışsa Tüm Gruplar.
  const NO_GROUP = "__none";
  const subgroupsOf = group => (group && group !== NO_GROUP ? center?.groups?.find(item => item.id === group)?.subgroups || [] : []);
  const optionsHtml = (list, value) => list.map(([key, label]) => `<option value="${esc(key)}" ${String(value || "") === key ? "selected" : ""}>${esc(label)}</option>`).join("");
  const groupOptions = value => optionsHtml([["", "Tüm Gruplar"], ...(center?.groups || []).map(item => [item.id, item.name]), [NO_GROUP, "Grupsuz"]], value);
  // 2.5.2 BKT-2 (M33): alt grup seçicisi pasifken nedeni seçicinin kendisinde görünür — grup seçilmemişse "Önce Grup Seçin", grubun (ya da Grupsuz'un) alt grubu
  // yoksa "Alt Grubu Yok" (üzerine gelince cümlesi); önceden pasif seçicide yalnız "Tüm Alt Gruplar" yazıyordu, neden pasif olduğu görünmüyordu.
  const subgroupWhy = group => (subgroupsOf(group).length ? "" : group ? "Seçilen grubun alt grubu yok." : "Alt grup seçmek için önce grubu seçin.");
  const subgroupOptions = (group, value) => {
    const subs = subgroupsOf(group);
    if (!subs.length) return optionsHtml([["", group ? "Alt Grubu Yok" : "Önce Grup Seçin"]], "");
    return optionsHtml([["", "Tüm Alt Gruplar"], ...subs.map(item => [item.id, item.name]), [NO_GROUP, "Alt Grupsuz"]], value);
  };
  const GROUP_KEY = "hof.rc.group.v1";
  const rememberedGroups = () => {
    try {
      return JSON.parse(localStorage.getItem(GROUP_KEY) || "{}") || {};
    } catch {
      return {};
    }
  };
  const rememberGroup = (id, { group = "", subgroup = "" }) => {
    try {
      const all = rememberedGroups();
      all[id] = { group, subgroup };
      localStorage.setItem(GROUP_KEY, JSON.stringify(all));
    } catch {
      // gizli pencere / kapalı depolama: hafıza olmadan çalışır
    }
  };
  const initialGroup = report => {
    const saved = rememberedGroups()[report.id] || {};
    const group = saved.group === NO_GROUP || (center?.groups || []).some(item => item.id === saved.group) ? saved.group : "";
    const subs = subgroupsOf(group);
    const subgroup = subs.length && (saved.subgroup === NO_GROUP || subs.some(item => item.id === saved.subgroup)) ? saved.subgroup : "";
    return { group: group || "", subgroup };
  };
  // Başka ekrandan belirli cari ve seçenekle açılış (cari kartı → Ayrıntılı Ekstre): select() bir kez okur.
  let pending = null;

  // Raporlar penceresindeki "Tüm raporlar" sekmesine kurulur (hof-overview.js). Sekme her açılışta yeni düğüm verir.
  async function mount(host, reportId = "") {
    if (!HOF.can("overview.view") && !HOF.can("audit.view") && !HOF.can("bank.reports")) {
      host.innerHTML = '<p class="hof-empty">Bu raporlar yönetici ve yöneticinin finans raporları yetkisi verdiği kişiler içindir.</p>';
      return;
    }
    const wanted = reportId || lastId;
    const state = { host, reports: [], id: wanted, q: "", params: {}, preview: null, busy: false };
    center = state;
    host.innerHTML = '<div class="hof-rc hof-rc-embedded" data-rc><p class="hof-empty">Raporlar yükleniyor…</p></div>';
    host.addEventListener("click", onClick);
    host.addEventListener("input", event => {
      if (event.target.matches("[data-rc-search]") && center === state) {
        center.q = event.target.value;
        renderNav();
      }
    });
    host.addEventListener("change", onChange);
    // Sütunlar seçici yenilenen ön izlemede açık kalsın (kullanıcı art arda birkaç kolon kaldırır).
    host.addEventListener("toggle", event => {
      if (event.target.matches?.("[data-rc-cols]") && center === state) center.colsOpen = event.target.open;
    }, true);
    try {
      const catalog = await HOF.api("/api/workspace/report-center");
      if (center !== state) return;
      center.reports = catalog.reports;
      center.choices = catalog.choices || {};
      center.groups = catalog.groups || [];
      renderShell();
      select(catalog.reports.some(report => report.id === wanted) ? wanted : catalog.reports[0]?.id);
    } catch (error) {
      if (center !== state) return;
      HOF.toastError(error);
      host.innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
    }
  }
  // Eski giriş noktası (ANLIK DURUM kutucukları, kısayollar): Raporlar penceresi "Tüm raporlar" sekmesinde açılır.
  function open(reportId = "", preset = null) {
    // Banka grubu (bank.reports; 2.2.0 ve 2.3.0 İz 3.3 raporları dahil) Finans Raporları olmadan da açılır.
    if (!HOF.can("overview.view") && !(HOF.can("bank.reports") && /^(banka-|alt-hesap-mizani$|tahsildeki-cekler$|pos-odeme-takvimi$|faturasi-beklenen-komisyonlar$|para-birimi-bazinda-bakiye$|bankalar-arasi-transfer$|kasa-banka-transfer$|cari-banka-hareketleri$|fatura-banka-hareketleri$|taksit-banka-hareketleri$)/.test(reportId))) return HOF.toast("Raporlar yalnız yönetici ve yönetici yetki verdiği kişilere açıktır.", { type: "error" });
    pending = preset && reportId ? { id: reportId, account: preset.account?.id ? { id: preset.account.id, name: preset.account.name || "" } : null, params: { ...(preset.params || {}) } } : null;
    return HOF.overview?.openReports ? HOF.overview.openReports("all", { report: reportId }) : null;
  }
  const root = () => center?.host?.querySelector("[data-rc]");
  const current = () => center.reports.find(report => report.id === center.id);

  function renderShell() {
    const node = root();
    if (!node) return;
    const groups = new Set(center.reports.map(report => report.group));
    node.innerHTML = `<aside class="hof-rc-nav">
        <div class="hof-rc-hero"><b>${center.reports.length}</b> hazır rapor<small>${groups.size} bölüm · her biri PDF ve Excel</small></div>
        <input type="search" data-rc-search placeholder="Rapor ara… (ör. kasa, çek, stok)" aria-label="Rapor ara" value="${esc(center.q)}">
        <nav data-rc-list aria-label="Raporlar"></nav>
      </aside>
      <section class="hof-rc-main" data-rc-main aria-live="polite"></section>`;
    renderNav();
  }
  function renderNav() {
    const list = root()?.querySelector("[data-rc-list]");
    if (!list) return;
    const needle = center.q.toLocaleLowerCase("tr-TR").trim();
    const hits = center.reports.filter(report => !needle || `${report.title} ${report.group} ${report.description}`.toLocaleLowerCase("tr-TR").includes(needle));
    const groups = [];
    for (const report of hits) {
      let group = groups.find(item => item.name === report.group);
      if (!group) groups.push((group = { name: report.group, items: [] }));
      group.items.push(report);
    }
    list.innerHTML = groups.length
      ? groups
          .map(
            group => `<div class="hof-rc-group"><p><span aria-hidden="true">${esc(GROUP_ICONS[group.name] || "•")}</span>${esc(group.name)}</p>${group.items
              .map(report => `<button type="button" class="hof-rc-item ${report.id === center.id ? "is-on" : ""}" data-report="${esc(report.id)}" aria-current="${report.id === center.id}">${esc(report.title)}</button>`)
              .join("")}</div>`,
          )
          .join("")
      : '<p class="hof-muted">Aranan rapor yok.</p>';
  }

  // Dönem hafızası (v2.0.20, kullanıcı: "Bu Ay"da eski kayıtlar görünmüyordu): her rapor en son seçilen dönemle açılır;
  // ilk açılışta raporun varsayılanı (çoğu raporda Bu Yıl). Tarayıcıda kişiye özel tutulur; okunamazsa varsayılan kullanılır.
  const RANGE_KEY = "hof.rc.range.v1";
  const rememberedRanges = () => {
    try {
      return JSON.parse(localStorage.getItem(RANGE_KEY) || "{}") || {};
    } catch {
      return {};
    }
  };
  const rememberRange = (id, { preset = "", from = "", to = "" }) => {
    try {
      const all = rememberedRanges();
      all[id] = preset ? { preset } : { from, to };
      localStorage.setItem(RANGE_KEY, JSON.stringify(all));
    } catch {
      // gizli pencere / kapalı depolama: hafıza olmadan çalışır
    }
  };
  const initialRange = report => {
    const saved = rememberedRanges()[report.id];
    if (saved?.preset && presetsOf(report).some(([id]) => id === saved.preset)) return { preset: saved.preset, ...presetRange(saved.preset) };
    // İleriye dönük raporda hatırlanan geçmiş aralık (2.4.3'ten önceki "Geçen Ay") kullanılmaz.
    if (report.presets === "future" && saved && !saved.preset && saved.to && saved.to < todayIso()) return { preset: "all", ...presetRange("all") };
    if (saved && (saved.from || saved.to)) return { preset: "", from: saved.from || "", to: saved.to || "" };
    return { preset: report.preset || "all", ...presetRange(report.preset || "all") };
  };

  function select(id) {
    if (!center) return;
    const report = center.reports.find(item => item.id === id);
    if (!report) return;
    center.id = id;
    lastId = id;
    const params = {};
    if (report.params.includes("range")) Object.assign(params, initialRange(report));
    if (report.params.includes("planStatus")) params.planStatus = "active";
    if (report.params.includes("taskStatus")) params.taskStatus = "all";
    if (report.params.includes("payMethod")) params.payMethod = "noncash";
    if (report.params.includes("bankGroup")) params.bankGroup = "real";
    if (report.params.includes("doubtfulStatus")) params.doubtfulStatus = "open";
    if (report.params.includes("group")) Object.assign(params, initialGroup(report));
    if (report.params.includes("glAccount")) params.glAccount = report.id === LEDGER_REPORT ? rememberedAccount() : "";
    if (report.id === "cek-portfoy") params.status = "open";
    center.account = null;
    if (pending && pending.id === id) {
      Object.assign(params, pending.params);
      center.account = pending.account;
    }
    pending = null;
    center.params = params;
    center.rangeNote = "";
    center.changed = false;
    // 2.4.3 (C4): yer tutucu önceki sonucun yüksekliğinde (rapor değişince pencere çöküp açılmaz).
    center.holdHeight = root()?.querySelector("[data-rc-result]")?.offsetHeight || 0;
    center.preview = null;
    renderNav();
    renderMain();
    if (!needsAccount(report)) run();
  }
  // v2.0.16 (müşteri): yalnız Cari Ekstre cari ister; fatura ve öbür raporlarda cari isteğe bağlı süzgeçtir ("Tüm Cariler").
  /** Raporun cari süzgeci seçili hesapta geçerli mi (Büyük Defter: yalnız cari hesapları; liste sunucunun rapor tanımından). */
  const accountApplies = report => !report.cariHesaplari || report.cariHesaplari.includes(String(center.params.glAccount || "").split(".")[0]);
  const needsAccount = report => report.accountRequired === true && !center.account;
  const queryString = () =>
    new URLSearchParams(
      Object.fromEntries(
        Object.entries({ ...center.params, account: accountApplies(current()) ? center.account?.id || "" : "" })
          // Dönem düğmeleri açık tarih gönderir; yalnız "Tüm Zamanlar" ayrıca preset=all gider: vade raporları (POS Ödeme Takvimi, Çek /
          // Senet Portföyü, Taksit Vade Listesi) onunla sınırsızdır (sunucu dueRangeOf; ileri valör/vade bugünle kesilmez). Öbür raporlarda
          // açık tarih önceliklidir, sonuç değişmez.
          .filter(([key, value]) => (key !== "preset" || value === "all") && value !== "" && value !== undefined && value !== null),
      ),
    ).toString();
  function paramsHtml(report) {
    const p = center.params;
    const parts = [];
    if (report.params.includes("account") && accountApplies(report)) parts.push('<div class="hof-rc-param hof-rc-account" data-account-slot></div>');
    if (report.params.includes("range")) {
      parts.push(`<div class="hof-rc-param hof-rc-range"><div class="hof-rep-presets">${presetsOf(report).map(([id, label]) => `<button type="button" class="hof-rep-chip ${p.preset === id ? "is-on" : ""}" data-preset="${id}">${esc(label)}</button>`).join("")}</div>
        ${isAsOf(report) ? "" : `<label class="hof-rep-date"><span>Başlangıç</span><input type="date" data-param="from" value="${esc(p.preset === "all" ? "" : p.from || "")}"></label>
        `}<label class="hof-rep-date"><span>${isAsOf(report) ? "Tarih" : "Bitiş"}</span><input type="date" data-param="to" value="${esc(p.to || "")}"></label>${center.rangeNote ? `<small class="hof-muted hof-rc-range-note" data-rc-range-note role="status">${esc(center.rangeNote)}</small>` : ""}</div>`);
    }
    for (const name of report.params) {
      if (DYNAMIC[name]) {
        const options = choicesOf(report, name, p[name] || "");
        parts.push(`<label class="hof-rc-param"><span>${esc(DYNAMIC[name])}</span><select data-param="${name}">${options.map(([value, label]) => `<option value="${esc(value)}" ${String(p[name] || "") === value ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label>`);
      } else if (SELECTS[name]) {
        const spec = SELECTS[name];
        parts.push(`<label class="hof-rc-param"><span>${esc(spec.label)}</span><select data-param="${name}">${spec.options.map(([value, label]) => `<option value="${esc(value)}" ${String(p[name] || "") === value ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label>`);
      } else if (CHECKS[name]) parts.push(`<label class="hof-rc-param hof-rc-check"><span class="hof-rc-check-row"><input type="checkbox" data-param="${name}" ${p[name] === "1" ? "checked" : ""}> ${esc(CHECKS[name])}</span></label>`);
      else if (name === "group") parts.push(`<label class="hof-rc-param"><span>Grup</span><select data-param="group">${groupOptions(p.group)}</select></label>`);
      else if (name === "subgroup") parts.push(`<label class="hof-rc-param"><span>Alt Grup</span><select data-param="subgroup"${subgroupsOf(p.group).length ? "" : ` disabled title="${esc(subgroupWhy(p.group))}"`}>${subgroupOptions(p.group, p.subgroup)}</select></label>`);
      else if (name === "category") parts.push(`<label class="hof-rc-param"><span>Kategori</span><input type="text" data-param="category" value="${esc(p.category || "")}" placeholder="Tümü" maxlength="80"></label>`);
      else if (name === "tab") {
        const tabs = center.preview?.tabs || [];
        parts.push(`<label class="hof-rc-param"><span>Sekme</span><select data-param="tab"><option value="">Tüm Sekmeler</option>${tabs.map(tab => `<option value="${esc(tab)}" ${p.tab === tab ? "selected" : ""}>${esc(tab)}</option>`).join("")}</select></label>`);
      }
    }
    return parts.join("");
  }
  // Ad kolonları (v2.0.20): çok kolonlu raporlarda kişi/ürün adı "Müşteri / 01" diye ikiye kırılmasın.
  const NAME_HEADERS = new Set(["Cari", "Ad", "Kart", "Kalem", "Ürün", "Ürün / Hizmet", "Cari / Kişi", "Kimden / Kime", "Kayıt", "İlgili Cari", "Hesap Adı"]);
  // Telefon numarası da "0532 100 00 / 01" diye ikiye kırılmasın.
  const NOWRAP_HEADERS = new Set(["Telefon"]);
  // 2.4.3 (C6): banka raporlarının "Hesap" kolonu (Ziraat Bankası · Ana TL Hesabı) en çok iki satır.
  const ACCOUNT_HEADERS = new Set(["Hesap", "Banka Hesabı"]);
  const cellClass = (preview, index) =>
    preview.types[index] === "money" || preview.types[index] === "number"
      ? "num"
      : NAME_HEADERS.has(preview.headers[index])
        ? "is-name"
        : NOWRAP_HEADERS.has(preview.headers[index])
          ? "is-nowrap"
          : ACCOUNT_HEADERS.has(preview.headers[index])
            ? "is-account"
            : "";
  // TOPLAM satırı ilk bakışta görünsün (v2.0.20): tablo kutusu pencerenin görünen alanına sığacak yüksekliği alır; uzun tablo
  // kendi kutusunda kayar, TOPLAM kutunun altında sabit kalır. Sabit 50vh, süzgeç alanı uzun raporlarda (Cari Bazında Tahsilat)
  // TOPLAM'ı pencerenin altına itiyordu. Pencere içeriği zaten sığıyorsa kutu olduğu gibi kalır. Alçak ekranda (dizüstü) tabloya
  // 160 px'ten az yer kalırsa kutu küçültülmez (50vh kalır): pencere bir kez kaydırılınca tablo TOPLAM'ıyla birlikte görünür.
  // 2.4.3 (C5): eşik 280 → 160 px (başlık, süzgeç ve özet sıkılaştı): 1366×768'de kutu başlık + birkaç satır + TOPLAM'la ilk bakışta görünür.
  function fitTable() {
    const box = root()?.querySelector("[data-rc-main] .hof-rc-table");
    const frame = box?.closest(".hof-modal");
    if (!box || !frame || !frame.getClientRects().length) return;
    const note = box.nextElementSibling;
    const bottom = Math.min(frame.getBoundingClientRect().bottom, window.innerHeight) - (parseFloat(getComputedStyle(frame).paddingBottom) || 0);
    const top = box.getBoundingClientRect().top + frame.scrollTop;
    const room = bottom - top - (note ? note.offsetHeight + 12 : 0);
    box.style.maxHeight = room >= 160 ? `${Math.floor(room)}px` : "";
    // 2.5.1 M1 küçük tur (KDV Özeti; baş mimarın ekran yürüyüşü): çok satırlı tablo altı bir bütün olarak altta sabit (satırlar üst üste binmez). Kutuda başlık ve en az iki
    // belge satırına yer kalmıyorsa (çok alçak pencere) sabitlenmez — tablonun sonunda durur, belge satırlarını örtmez.
    // Mali tabloların ve Büyük Defter'in alt satırları telefonda bir bütündür (tablo tek satıra iniyordu); geniş ekranda toplam her zaman altta görünür.
    if (box.matches(".is-mali") && window.innerWidth > 720) box.classList.remove("is-foot-free");
    else if (box.matches(".is-kdv, .is-toplamli, .is-mali")) {
      const foot = box.querySelector("tfoot");
      box.classList.toggle("is-foot-free", Boolean(foot) && foot.offsetHeight > box.clientHeight - 96);
    }
  }
  let fitQueued = false;
  window.addEventListener("resize", () => {
    if (fitQueued || !center) return;
    fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      if (center) fitTable();
    });
  });
  // Boş sonuç (v2.0.20): dönemli raporda "Tüm Zamanlar" seçili değilse ipucu ve tek tıkla Tüm Zamanlar.
  // 2.3.0 İz 5.2: raporun kendi ipucu (sunucu emptyHint; ör. POS Ödeme Takvimi → Banka → Hareketler bağı) varsa o.
  const emptyText = report =>
    report.emptyHint
      ? `${esc(report.emptyHint.text)} ${report.emptyHint.bankTab ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-bank-tab="${esc(report.emptyHint.bankTab)}">${esc(report.emptyHint.label || "Banka")}</button>` : ""}`
      : isFiscal(report)
      ? "Bu dönemde deftere geçen kayıt yok. Başka bir dönem seçin."
      : isAsOf(report)
      ? "Bu tarihte deftere geçen kayıt yok. Başka bir tarih seçin."
      : report.params.includes("range") && center.params.preset !== "all"
      ? `Bu dönemde kayıt yok. <button type="button" class="hof-button hof-button-small hof-button-ghost" data-preset="all">Tüm Zamanları Göster</button>`
      : "Bu süzgeçte kayıt yok.";
  // 2.4.7 (müşteri isteği 6a): Sütunlar seçici — yalnız sunucunun kolon listesi verdiği raporda (Ayrıntılı Cari Ekstre). İşaret kaldırılan kolon ekranda,
  // PDF'te ve Excel'de görünmez; seçim sunucuda kişi başına saklanır (başka bilgisayarda ve öbür şirkette de aynı). En az bir kolon işaretli kalır.
  const columnsHtml = preview => {
    const spec = preview?.columns;
    if (!spec || !Array.isArray(spec.all) || !spec.all.length) return "";
    const hidden = new Set(spec.hidden || []);
    // Bu dönemde boş kolon (açıklamalı kalem yok): rapora girmez; işareti kişinin seçimidir, dolu dönemde görünür.
    const empty = new Set(spec.empty || []);
    const visible = spec.all.length - hidden.size;
    return `<details class="hof-rc-cols" data-rc-cols${center.colsOpen ? " open" : ""}><summary class="hof-button hof-button-small hof-button-ghost" title="Raporda görünecek sütunları seçin (ekran, PDF ve Excel; sizin için hatırlanır)">Sütunlar${hidden.size ? ` (${visible}/${spec.all.length})` : ""}</summary>
      <div class="hof-rc-cols-list" role="group" aria-label="Görünecek Sütunlar">${spec.all.map(name => `<label class="hof-rc-check-row"><input type="checkbox" data-col="${esc(name)}" ${hidden.has(name) ? "" : "checked"}> ${esc(name)}${empty.has(name) ? ' <small class="hof-muted">(bu dönemde boş)</small>' : ""}</label>`).join("")}</div></details>`;
  };
  async function saveColumns(box) {
    const report = current();
    const inputs = [...box.querySelectorAll("input[data-col]")];
    if (!inputs.some(input => input.checked)) {
      HOF.toast("En az bir sütun görünür kalmalı.", { type: "error" });
      inputs.forEach(input => (input.checked = !(center.preview?.columns?.hidden || []).includes(input.dataset.col)));
      return;
    }
    const hidden = inputs.filter(input => !input.checked).map(input => input.dataset.col);
    inputs.forEach(input => (input.disabled = true));
    try {
      await HOF.api(`/api/workspace/report-center/${encodeURIComponent(report.id)}/columns`, { method: "PUT", body: { hidden } });
    } catch (error) {
      HOF.toastError(error);
      inputs.forEach(input => (input.disabled = false));
      return;
    }
    takeTypedRange();
    return run();
  }
  // background (birleşik tur 6; banka-210 incelemesinin ek bulgusu): canlı yenilemenin çizimi kullanıcının çalıştığı parametre çubuğunu (tarih, kategori, seçimler —
  // "Ön İzle"ye basılmadan yazılmış olabilir) yeniden kurmaz (HOF.swapKeeping); önceden main.innerHTML ile her şey yeniden kuruluyor, odak ve yazılan tarih kayboluyordu.
  function renderMain({ background = false } = {}) {
    const main = root()?.querySelector("[data-rc-main]");
    const report = current();
    if (!main || !report) return;
    const ready = !needsAccount(report);
    const qs = queryString();
    const preview = center.preview;
    const isNum = index => preview.types[index] === "money" || preview.types[index] === "number";
    const shown = (cell, index) => (preview.types[index] === "money" ? screenMoney(cell) : cell);
    // Ayrıntılı Cari Ekstre: kalem satırında girintili kolon (kolon gizlenince sırası değişir; ada göre bulunur).
    const indentAt = preview ? preview.headers.indexOf("Açıklama / Ürün - Hizmet") : -1;
    const noteAt = preview ? preview.headers.indexOf("Kalem Açıklaması") : -1;
    // 2.4.7 gezinti D1: Ayrıntılı Cari Ekstre 1366 px'te 16 kolonla 3–9 px taşıyordu — bölünemeyen "FIS2026000000001" Belge No kolonunu ~105 px'e
    // sabitliyordu. Yalnız ekranda belge numarasının seri / yıl / sıra arasına bölme fırsatı (<wbr>) konur (Belge No ve açıklamadaki "Satış FIS…"):
    // metin (kopyala, PDF, Excel) aynı kalır, sığarsa tek satır.
    const docAt = preview?.rowMarks ? preview.headers.indexOf("Belge No") : -1;
    const DOC_NO = /(^|\s)([A-Za-zÇĞİÖŞÜçğıöşü]{1,8})(\d{4})(\d{4,})(?=$|\s)/g;
    const cellHtml = (cell, index) => {
      const html = esc(shown(cell, index));
      // 2.5.2 Mİ-2 (d): Grup Bazında Tahsilat ve Gecikme'nin alt grup satırı ("   › 1. Sınıf"; PDF / Excel'de boşlukla girintili) ekranda da girintili.
      if (index === 0 && /^ {3}› /.test(String(cell ?? ""))) return `<span class="hof-rc-sub">${html.trim()}</span>`;
      return index === docAt || (preview?.rowMarks && index === indentAt) ? html.replace(DOC_NO, "$1$2<wbr>$3<wbr>$4") : html;
    };
    // 2.4.3 UX24: TOPLAM satırları (yönü karışık raporda "TOPLAM Satış", "TOPLAM Alış", "Net"); eski yanıtta tek footer.
    const totals = preview ? (Array.isArray(preview.footers) && preview.footers.length ? preview.footers : preview.footer ? [preview.footer] : []) : [];
    // 2.4.3 (C4): yer tutucu (rapor değişti) önceki sonucun yüksekliğini korur — pencere çöküp açılmaz (düzen kayması yok).
    const hold = !preview && ready && center.holdHeight ? ` style="min-height:${Math.round(center.holdHeight)}px"` : "";
    // 2.5.1 M1 küçük tur (KDV Özeti): tutar olmayan özet satırları (notlar: "KDV Mahsup Fişi", "Mahsup Edilmemiş Ay", "Zincirle Uyuşmayan Mahsup Fişi" …) tutar kartlarının
    // altında ayrı bir blokta, alt alta, tam genişlikte ve normal yazıyla; tutar kartları eskisi gibi (alçak ekranda tek satır).
    const kdv = report.id === "kdv-ozeti";
    const noteCard = ([, value]) => kdv && !/\d,\d{2} TL$/.test(String(value ?? "").trim());
    const card = (item, note) => `<span${note ? ' class="is-note"' : ""}><small>${esc(item[0])}</small><b>${esc(screenMoney(item[1]))}</b></span>`;
    // 2.5.4 D1: raporun kendi not cümleleri (preview.notes) aynı blokta; PDF ve Excel'de de aynı cümle.
    const notes = preview ? [...(preview.summary || []).filter(noteCard).map(item => card(item, true)), ...(preview.notes || []).map(text => `<span class="is-note"><b>${esc(text)}</b></span>`)] : [];
    // 2.5.5 (mali tablolar, Büyük Defter): satır türleri, satırın kaynağı (rowLinks), kırmızı uyarı ve dipnotlar — yalnız veren raporda.
    const statement = Boolean(preview?.rowMarks?.some(mark => STATEMENT_MARKS.has(mark)));
    const dense = Boolean(preview?.rowMarks) && !statement;
    // Birden çok TOPLAM satırı bir bütün olarak altta durur (tek tek yapışınca üst üste biner); KDV Özeti'nin ve mali tabloların kendi biçimi var.
    const footBlock = totals.length > 1 && !kdv && !statement;
    const kalemAt = statement ? preview.headers.indexOf("Kalem") : -1;
    const links = Array.isArray(preview?.rowLinks) ? preview.rowLinks : null;
    const linkCell = rowIndex => (links ? `<td class="hof-rc-link">${links[rowIndex] ? `<button type="button" class="hof-mini hof-mini-text" data-rc-link="${rowIndex}">${links[rowIndex].tur === LEDGER_REPORT ? "Büyük Defter" : "Kayda Git"}</button>` : ""}</td>` : "");
    const warning = preview?.uyari ? `<p class="hof-rc-uyari" role="alert">${esc(preview.uyari)}</p>` : "";
    const footnotes = preview?.dipnotlar?.length ? `<section class="hof-rc-dipnot"><h4>Dipnotlar</h4><ul>${preview.dipnotlar.map(text => `<li>${esc(text)}</li>`).join("")}</ul></section>` : "";
    const table = preview
      ? `<div class="hof-rc-summary">${(preview.summary || []).filter(item => !noteCard(item)).map(item => card(item, false)).join("")}</div>${warning}${notes.length ? `<div class="hof-rc-summary is-kdv-notes">${notes.join("")}</div>` : ""}
        <div class="hof-rep-table hof-rc-table${kdv ? " is-kdv" : ""}${statement ? " is-mali" : ""}${footBlock ? " is-toplamli" : ""}${report.id === LEDGER_REPORT ? " is-defter" : ""}"><table class="hof-table${dense ? " is-dense" : ""}${dense && preview.headers.length >= 16 ? " is-wide" : ""}"><thead><tr>${preview.headers.map((header, index) => `<th class="${isNum(index) ? "num" : ""}">${esc(header)}</th>`).join("")}${links ? '<th class="hof-rc-link" aria-label="Kaynak"></th>' : ""}</tr></thead><tbody>${
          preview.rows.length
            ? preview.rows.map((row, rowIndex) => `<tr${preview.rowMarks?.[rowIndex] ? ` class="is-${esc(preview.rowMarks[rowIndex])}"` : ""}>${row.map((cell, index) => `<td class="${cellClass(preview, index)}${index === indentAt ? " is-indent" : ""}${index === noteAt ? " is-note" : ""}${index === kalemAt ? " is-kalem-ad" : ""}">${cellHtml(cell, index)}</td>`).join("")}${linkCell(rowIndex)}</tr>`).join("")
            : `<tr><td colspan="${preview.headers.length + (links ? 1 : 0)}" class="hof-empty">${emptyText(report)}</td></tr>`
        }</tbody>${
          totals.length && preview.rows.length
            ? `<tfoot>${totals.map(line => `<tr class="hof-rc-total">${line.map((cell, index) => `<td class="${isNum(index) ? "num" : ""}">${esc(shown(cell, index))}</td>`).join("")}${links ? '<td class="hof-rc-link"></td>' : ""}</tr>`).join("")}</tfoot>`
            : ""
        }</table></div>
        <p class="hof-rep-note">${preview.total > preview.rows.length ? `Ekranda ilk ${preview.rows.length.toLocaleString("tr-TR")} satır; tamamı (${preview.total.toLocaleString("tr-TR")} satır) PDF ve Excel'de.${totals.length ? " TOPLAM satırı bütün satırları kapsar." : ""}` : `${preview.total.toLocaleString("tr-TR")} satır.`} PDF en çok 20.000 satır yazar; Excel sınırsızdır.</p>${footnotes}`
      : `<p class="hof-empty"${hold}>${ready ? "Rapor hazırlanıyor…" : "Önce cariyi seçin."}</p>`;
    // 2.4.3 (C5): açıklama ilk bakışta en çok iki satır (uzun açıklama 1366×768'de tabloyu ekranın altına itiyordu); tam metin üzerine gelince
    // (ipucu) ve açıklamaya tıklayınca açılır.
    const html = `<header class="hof-rc-head"><div><p class="hof-eyebrow">${esc(report.group)}</p><h3>${esc(preview?.title || report.title)}</h3><p class="hof-rc-desc" title="${esc(report.description)}" data-rc-desc>${esc(report.description)}</p>${preview?.subtitle ? `<small class="hof-rc-scope">${esc(preview.subtitle)}</small>` : ""}</div>
        <span class="hof-rep-export ${ready ? "" : "is-disabled"}" role="group" aria-label="Dışa aktar">
          ${HOF.outputButton({ kind: "pdf", href: ready ? `/api/workspace/report-center/${encodeURIComponent(report.id)}/pdf?${qs}` : "#", what: preview?.title || report.title, attrs: `target="_blank" rel="noopener"${ready ? "" : ' aria-disabled="true" tabindex="-1"'}` })}
          ${HOF.outputButton({ kind: "xlsx", href: ready ? `/api/workspace/report-center/${encodeURIComponent(report.id)}/xlsx?${qs}` : "#", what: preview?.title || report.title, attrs: `download${ready ? "" : ' aria-disabled="true" tabindex="-1"'}` })}
          ${(report.actions || []).map(action => `<button type="button" class="hof-button hof-button-small" data-rc-action="${esc(action.id)}">${esc(action.label)}</button>`).join("")}
        </span></header>
      ${report.params.length ? `<div class="hof-rc-params">${paramsHtml(report)}${columnsHtml(preview)}<button type="button" class="hof-button hof-button-small" data-rc-run>Ön İzle</button><span class="hof-rc-busy" data-rc-busy role="status" hidden>Güncelleniyor…</span></div>` : ""}${center.changed ? CHANGED_HTML : ""}
      <div class="hof-rc-result" data-rc-result>${table}</div>`;
    if (background) HOF.swapKeeping(main, html, ".hof-rc-params");
    else main.innerHTML = html;
    // 2.5.2 D5 TUR 1 (BM-D4A9-5): dönemi devredilmiş yıla düşen raporda 'bu dönem arşivde' notu (ortak yardımcı hof-devir.js; devirsiz dosyada hiçbir şey eklemez). KDV Özeti de (D5 TUR 2).
    // Mali tablolarda not YOK: sütunlar gerektiğinde arşivin kendisinden okunur (rapor hangi arşivden okuduğunu kendi yazar).
    if (report.params.includes("range") && !isFiscal(report) && !isAsOf(report)) HOF.devirArsiv?.not(main.querySelector("[data-rc-result]"), { from: center.params.preset === "all" ? "" : center.params.from || "", to: center.params.to || "", rapor: { tur: "rapor-merkezi", id: report.id, params: { ...center.params }, account: center.account } });
    // Sonuç gelene kadar meşgul (aria-busy): ekran okuyucu ve testler eski sonucu yeni sanmaz.
    setBusy(Boolean(ready && !preview));
    const slot = main.querySelector("[data-account-slot]");
    // Korunan çubukta cari seçici zaten kurulu (yeniden eklenmez).
    if (slot && !slot.firstElementChild && HOF.accounts?.picker) {
      const field = HOF.accounts.picker({ value: center.account || {}, label: report.accountRequired ? "Cari" : "Cari (Boş Bırakılırsa Tüm Cariler)", onPick: account => {
        center.account = account && account.id ? { id: account.id, name: account.name } : null;
        takeTypedRange();
        // 2.4.3 (C4): cari süzgeci değişince de eski sonuç yeni gelene kadar yerinde (soluk) kalır.
        if (!needsAccount(report)) run();
        else {
          center.preview = null;
          renderMain();
        }
      } });
      if (field) slot.appendChild(field);
    }
    fitTable();
  }

  /** Meşgul işareti (2.4.3 C4): [data-rc-main] aria-busy + hafif "Güncelleniyor…" yazısı; eski tablo yerinde soluk durur. */
  function setBusy(on) {
    const main = root()?.querySelector("[data-rc-main]");
    if (!main) return;
    main.setAttribute("aria-busy", on ? "true" : "false");
    main.classList.toggle("is-loading", on);
    const badge = main.querySelector("[data-rc-busy]");
    if (badge) badge.hidden = !on;
  }
  // 2.5.2 BKT-2 F1 (2.5.1'den gelen ORTA bulgu): tarih kutusuna yazılıp "Ön İzle"ye basılmadan BAŞKA süzgeç (grup, seçim kutusu, cari, sütun) değişince yazılan
  // aralık kayboluyor, rapor eski dönemle (ör. Bu Yıl 01.01–31.12) hazırlanıyor ve kutular eski döneme dönüyordu — kullanıcı yazdığı dönemi gördüğünü sanıyordu.
  // Şimdi: kutudaki aralık GEÇERLİYSE Ön İzle'deki kuralla alınır (dönem düğmesi söner, hatırlanır); GEÇERSİZSE (yarım / makul olmayan tarih, başlangıç > bitiş)
  // rapor önceki dönemle hazırlanır ve nedeni kutunun yanında yazılır. Kutular değişmemişse hiçbir şey değişmez.
  const dmy = value => (value ? String(value).split("-").reverse().join(".") : "—");
  const periodText = () => {
    const p = center.params;
    const label = presetsOf(current()).find(([id]) => id === p.preset)?.[1];
    if (p.preset === "all") return label || "Tüm Zamanlar";
    if (isAsOf(current())) return `${label ? `${label}: ` : ""}${dmy(p.to)}`;
    return `${label ? `${label}: ` : ""}${dmy(p.from)} – ${dmy(p.to)}`;
  };
  function typedRange() {
    const main = root()?.querySelector("[data-rc-main]");
    const fromEl = main?.querySelector('[data-param="from"]');
    const toEl = main?.querySelector('[data-param="to"]');
    const report = center ? current() : null;
    if (!center || !toEl || (!fromEl && !isAsOf(report))) return { state: "none" };
    const bad = input => Boolean(input.validity?.badInput) || (input.value !== "" && !HOF.fullDate(input.value));
    // Tek tarihli rapor (Bilanço): başlangıç = bitiş = kutudaki gün.
    if (isAsOf(report)) {
      if (bad(toEl)) return { state: "invalid", why: "Tarih eksik ya da hatalı yazıldı" };
      if (!toEl.value) return { state: "invalid", why: "Tarihi yazın" };
      return { state: toEl.value === (center.params.to || "") ? "same" : "ok", from: toEl.value, to: toEl.value };
    }
    if (bad(fromEl) || bad(toEl)) return { state: "invalid", why: "Tarih eksik ya da hatalı yazıldı" };
    const from = fromEl.value;
    const to = toEl.value;
    if (from && to && from > to) return { state: "invalid", why: "Başlangıç tarihi bitiş tarihinden sonra olamaz" };
    if (isFiscal(report)) {
      if (!from || !to) return { state: "invalid", why: "Başlangıç ve bitiş tarihini yazın" };
      if (from.slice(0, 4) !== to.slice(0, 4)) return { state: "invalid", why: "Gelir Tablosu tek mali yıl içinde hazırlanır; başlangıç ve bitişi aynı yıldan seçin" };
    }
    const p = center.params;
    return { state: from === (p.preset === "all" ? "" : p.from || "") && to === (p.to || "") ? "same" : "ok", from, to };
  }
  // Ön İzle'nin kuralı: Tüm Zamanlar seçiliyken Başlangıç boş kalır (2.3.0 İz 5.2: "1976" görünmez); boş bırakılırsa aralık yine Tüm Zamanlar.
  function applyRange({ from, to }) {
    if (!from && center.params.preset === "all") Object.assign(center.params, { to: to || presetRange("all").to });
    else Object.assign(center.params, { from: from || "", to: to || "", preset: "" });
    rememberRange(center.id, center.params);
  }
  function setRangeNote(text) {
    center.rangeNote = text;
    const range = root()?.querySelector("[data-rc-main] .hof-rc-range");
    if (!range) return;
    let note = range.querySelector("[data-rc-range-note]");
    if (!text) return note?.remove();
    if (!note) {
      note = document.createElement("small");
      note.className = "hof-muted hof-rc-range-note";
      note.dataset.rcRangeNote = "";
      note.setAttribute("role", "status");
      range.append(note);
    }
    note.textContent = text;
  }
  /** Başka süzgeç değişmeden hemen önce: yazılıp uygulanmamış tarih aralığını Ön İzle gibi al (geçersizse önceki dönem + not). */
  function takeTypedRange() {
    const range = typedRange();
    if (range.state === "none") return;
    if (range.state === "ok") applyRange(range);
    setRangeNote(range.state === "invalid" ? `${range.why}; rapor önceki dönemle (${periodText()}) gösteriliyor.` : "");
  }
  /** Süzgeç değişince sonuç gelmeden önce: dönem düğmeleri, tarih alanları ve dışa aktarma bağları yeni süzgeci gösterir (tablo yerinde). */
  function syncControls(report) {
    const main = root()?.querySelector("[data-rc-main]");
    if (!main) return;
    const p = center.params;
    main.querySelectorAll(".hof-rc-range [data-preset]").forEach(chip => chip.classList.toggle("is-on", chip.dataset.preset === p.preset));
    const from = main.querySelector('[data-param="from"]');
    const to = main.querySelector('[data-param="to"]');
    if (from) from.value = p.preset === "all" ? "" : p.from || "";
    if (to) to.value = p.to || "";
    const qs = queryString();
    for (const [kind, ext] of [["is-pdf", "pdf"], ["is-xlsx", "xlsx"]]) {
      const link = main.querySelector(`.hof-rep-out.${kind}`);
      if (link && !link.hasAttribute("aria-disabled")) link.setAttribute("href", `/api/workspace/report-center/${encodeURIComponent(report.id)}/${ext}?${qs}`);
    }
  }
  // quiet (v2.0.11, canlı yenileme): ön izleme "Yükleniyor"a düşmeden yerinde tazelenir.
  // 2.4.3 (C4): süzgeç / dönem değişiminde de tablo kaldırılmaz (yanıp sönme ve düzen kayması yoktu): eski sonuç soluk durur, "Güncelleniyor…"
  // görünür, yeni sonuç gelince yerine yazılır. Rapor değişince (select) önceki rapor gösterilmez; yer tutucu önceki yüksekliği korur. Geç gelen
  // eski yanıt (ticket) yeni sonucu ezmez.
  // 2.5.5: hesabı ağır raporda (sunucu agir: true) istek süresi 2 dakika; açık ekran her kayıtta yeniden hesaplanmaz, "Kayıtlar değişti" satırı yazılır.
  const HEAVY_TIMEOUT_MS = 120000;
  const CHANGED_HTML = '<p class="hof-rc-degisti" data-rc-changed role="status">Kayıtlar değişti; yeni sayılar için Ön İzle\'ye basın.</p>';
  // Son değişikliğin anı ile ekrandaki sonucun İSTENDİĞİ an karşılaştırılır (performance.now: sistem saatinden bağımsız): istek sürerken gelen değişiklik unutulmaz, istekten önceki
  // değişikliğin geç gelen olayı satır doğurmaz. Sunucu "overview.changed" olayını değişiklikten 250 ms sonra yayımlar (routes/overview.mjs).
  const OVERVIEW_DELAY_MS = 250;
  const REPORT_KINDS = ["cash", "accounts", "plans", "stock", "cheques", "bank", "invoices", "ledger"];
  const noteChange = delay => detail => {
    if (center && (!detail?.kinds?.length || detail.kinds.some(kind => REPORT_KINDS.includes(kind)))) center.changedAt = performance.now() - delay;
  };
  const staleNow = () => (center.changedAt || 0) > (center.previewAt || 0);
  function showChanged() {
    if (!center?.preview || center.changed || !staleNow()) return;
    center.changed = true;
    const main = root()?.querySelector("[data-rc-main]");
    if (!main || main.querySelector("[data-rc-changed]")) return;
    main.querySelector(".hof-rc-params")?.insertAdjacentHTML("afterend", CHANGED_HTML);
  }
  /** Satırın kaynağını açar: kayıt kendi penceresinde, hesap Büyük Defter'de (hatırlanan dönemi ve hesabı değiştirmez; dönem düğmesi yanık kalmaz). */
  function openSource(link) {
    if (!link) return null;
    if (link.tur === LEDGER_REPORT) {
      const all = center?.params.preset === "all"; // Tüm Zamanlar'dan açılan da Tüm Zamanlar'dır: Başlangıç boş kalır (applyRange)
      return open(LEDGER_REPORT, { params: { preset: all ? "all" : "", from: link.from, to: link.to, glAccount: link.hesap } });
    }
    const openers = {
      fatura: () => HOF.invoices?.openDoc(link.id),
      taksit: () => HOF.plans?.open(link.id),
      cari: () => HOF.accounts?.open(link.id),
      cek: () => HOF.cheques?.open({ id: link.id }),
      stok: () => HOF.stock?.open(link.id),
      banka: () => HOF.bank?.openEvent(link.id),
      kasa: () => HOF.workspace?.openCash(link.gun ? { from: link.gun, to: link.gun } : null),
    };
    return openers[link.tur]?.() ?? null;
  }
  // Defter Türü sorusu (çekirdek planı §5: sessiz çıkarım yok): Seçilmedi iken ilk Gelir Tablosu / Bilanço açılışında, yalnız Fatura Ayarları yetkilisine (sunucu defterTuru.sor). Vazgeçilirse
  // bu tarayıcıda bu şirket için yeniden sorulmaz.
  const BOOK_TYPE_KEY = "hof.rc.booktype.v1";
  const skippedBookType = () => {
    try {
      return JSON.parse(localStorage.getItem(BOOK_TYPE_KEY) || "{}") || {};
    } catch {
      return {};
    }
  };
  let askingBookType = false;
  function askBookType(preview) {
    if (preview.defterTuru?.sor !== true || HOF.archiveYear || askingBookType || skippedBookType()[HOF.companyId || ""]) return;
    askingBookType = true;
    HOF.formModal({
      title: "Defter Türü",
      intro: "Gelir Tablosu ve Bilanço'nun biçimi defter türüne göre değişir. Mali müşavirinizin tuttuğu defter türünü seçin. Emin değilseniz Vazgeç'e basın; sonra Fatura Ayarları › Firma Bilgisi'nden seçebilirsiniz.",
      fields: [{ name: "bookType", label: "Defter Türü", type: "select", value: "", options: [{ value: "", label: "Seçin" }, { value: "balance", label: "Bilanço Esası" }, { value: "operating", label: "İşletme Hesabı Esası" }, { value: "professional", label: "Serbest Meslek Kazanç Defteri" }] }],
      onSubmit: async data => {
        if (!data.bookType) throw new Error("Defter türünü seçin.");
        await HOF.api("/api/workspace/invoices/settings", { method: "PUT", body: { bookType: data.bookType } });
        if (center) center.ownSettingsAt = Date.now();
        run();
      },
      onClose: saved => {
        askingBookType = false;
        if (saved === true) return;
        try {
          localStorage.setItem(BOOK_TYPE_KEY, JSON.stringify({ ...skippedBookType(), [HOF.companyId || ""]: 1 }));
        } catch {
          // gizli pencere / kapalı depolama: soru bir sonraki açılışta yeniden gelir
        }
      },
    });
  }
  async function run({ quiet = false } = {}) {
    if (!center) return;
    const report = current();
    if (!report || needsAccount(report)) return renderMain();
    const ticket = (center.ticket = (center.ticket || 0) + 1);
    const startedAt = performance.now();
    const stale = Boolean(center.preview && center.preview.id === report.id);
    if (!quiet && stale) {
      syncControls(report);
      setBusy(true);
    } else if (!quiet || !center.preview) {
      center.preview = null;
      renderMain();
    }
    try {
      const preview = await HOF.api(`/api/workspace/report-center/${encodeURIComponent(report.id)}?${queryString()}`, report.agir ? { timeoutMs: HEAVY_TIMEOUT_MS } : {});
      if (!center || ticket !== center.ticket) return;
      center.preview = preview;
      center.previewAt = startedAt;
      center.holdHeight = 0;
      center.changed = false;
      renderMain({ background: quiet });
      // Defter Türü'nü bu pencereden kaydetmenin olayı raporu kendiliğinden yeniler (aşağıda); satır yazılmaz.
      if (report.agir && Date.now() - (center.ownSettingsAt || 0) >= 3000) showChanged();
      // İlk sonuç beklenirken gelen kayıt canlı yenilemeyi tetiklemez (ekranda yenilenecek sonuç yoktu): sonuç eskiyse bir kez daha okunur.
      else if (!report.agir && !stale && staleNow()) run({ quiet: true });
      askBookType(preview);
    } catch (error) {
      if (!center || ticket !== center.ticket) return;
      if (report.agir && error.data?.code === "client-timeout") error.message = "Rapor 2 dakikada hazırlanamadı; hesap sürüyor. Biraz sonra Ön İzle'ye yeniden basın.";
      HOF.toastError(error);
      // Eski sonuç yeni süzgecin sonucu sanılmasın: yer tutucuda hata yazılır.
      center.preview = null;
      center.holdHeight = 0;
      renderMain();
      setBusy(false);
      const main = root()?.querySelector("[data-rc-main] .hof-empty");
      if (main) main.textContent = error.message;
    }
  }
  function onClick(event) {
    const desc = event.target.closest?.("[data-rc-desc]");
    if (desc) return desc.classList.toggle("is-open");
    const target = event.target.closest("button, a");
    if (!target || !center) return;
    if (target.matches(".hof-rep-out[aria-disabled]")) {
      event.preventDefault();
      return HOF.toast("Önce cariyi seçin.", { type: "error" });
    }
    if (target.dataset.report) return select(target.dataset.report);
    // 2.4.3 MM3: raporun iş düğmesi (sunucu katalogda yalnız yetkiliye verir) — KDV Özeti → KDV Mahsup Fişi Oluştur; pencere kapanınca rapor yenilenir.
    if (target.dataset.rcAction === "vat-offset") return HOF.vatOffset?.({ onDone: () => run() });
    if (target.dataset.rcLink !== undefined) return openSource(center.preview?.rowLinks?.[Number(target.dataset.rcLink)]);
    if (target.dataset.bankTab) return HOF.bank?.open ? HOF.bank.open({ tab: target.dataset.bankTab }) : null;
    if (target.dataset.preset) {
      Object.assign(center.params, { preset: target.dataset.preset }, presetRange(target.dataset.preset));
      rememberRange(center.id, center.params);
      setRangeNote("");
      return run();
    }
    if (target.hasAttribute("data-rc-run")) {
      const main = root().querySelector("[data-rc-main]");
      const range = typedRange();
      // 2.5.2 BKT-2 F1: geçersiz aralıkta istek gitmez; neden hem bildirimde hem kutunun yanında (yarım tarih önceden boş tarih sayılıp gönderiliyordu).
      if (range.state === "invalid") {
        setRangeNote(`${range.why}; rapor önceki dönemle (${periodText()}) gösteriliyor.`);
        return HOF.toast(`${range.why}.`, { type: "error" });
      }
      // Değişmemiş tarihle Ön İzle (yalnız yeni sayılar için) dönem düğmesini söndürmez, "Bu Yıl" hatırlanır.
      if (range.state === "ok") applyRange(range);
      if (range.state !== "none") setRangeNote("");
      const category = main.querySelector('[data-param="category"]');
      if (category) center.params.category = category.value.trim();
      return run();
    }
  }
  function onChange(event) {
    const box = event.target.closest?.("[data-rc-cols]");
    if (box && event.target.matches("input[data-col]") && center) return saveColumns(box);
    const name = event.target.dataset.param;
    if (!name || !center) return;
    if (name === "from" || name === "to") return; // tarih "Ön izle" ile uygulanır (yazarken rapor tekrar tekrar hazırlanmasın)
    if (name === "category") return;
    takeTypedRange();
    center.params[name] = event.target.type === "checkbox" ? (event.target.checked ? "1" : "") : event.target.value;
    if (name === "glAccount" && center.id === LEDGER_REPORT) rememberAccount(center.params.glAccount);
    if (name === "glAccount" && !accountApplies(current())) center.account = null;
    // 2.5.2 Mİ-2 (d): grup değişince alt grup sıfırlanır ve seçicisi yeni grubun alt gruplarıyla kurulur (tablo yerinde kalır); seçim rapor başına hatırlanır.
    if (name === "group" || name === "subgroup") {
      if (name === "group") {
        center.params.subgroup = "";
        const sub = event.target.closest("[data-rc-main]")?.querySelector('select[data-param="subgroup"]');
        if (sub) {
          sub.innerHTML = subgroupOptions(center.params.group, "");
          sub.disabled = !subgroupsOf(center.params.group).length;
          if (subgroupWhy(center.params.group)) sub.title = subgroupWhy(center.params.group);
          else sub.removeAttribute("title");
        }
      }
      rememberGroup(center.id, center.params);
    }
    run();
  }

  // Para/stok/cari/taksit/çek değişince açık ön izleme yenilenir (işlem bu ekranda ya da başka bilgisayarda).
  // v2.0.22: başka bilgisayardaki değişikliklerde birleştirilerek (en sık 2 sn'de bir; HOF.refresher).
  HOF.whenReady(() => {
    const previewSoon = HOF.refresher(() => (center?.host?.isConnected && center.preview ? run({ quiet: true }) : null), { delay: 400, gap: 2000 });
    HOF.on("ledger:changed", noteChange(0));
    HOF.on("live:overview.changed", noteChange(OVERVIEW_DELAY_MS));
    HOF.on("live:resync", () => noteChange(0)());
    // Başka kullanıcının yalnız defteri değiştiren yazımı (KDV mahsubu, düzeltme / açılış fişi, ters kayıt): sunucu "ledger" türüyle bildirir, ANLIK DURUM olayı doğurmaz.
    HOF.on("live:workspace.changed", change => {
      if (change?.kind === "ledger") HOF.emit("ledger:changed", { kinds: ["ledger"] });
    });
    HOF.onLedger(REPORT_KINDS, detail => {
      if (center && current()?.agir) {
        // Defter Türü'nü bu pencereden kaydetmek de "kayıt değişti" olayı doğurur: rapor zaten yenileniyor (sayaç değişmediyse önbellekten).
        if (Date.now() - (center.ownSettingsAt || 0) < 3000) return run({ quiet: true });
        return showChanged();
      }
      return detail?.local ? previewSoon.now() : previewSoon();
    }, 400);
  });
  HOF.reportCenter = { open, mount };
})();
