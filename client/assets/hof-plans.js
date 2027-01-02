/* DestekOfis — Taksitler (v2.0.4): Operasyon Merkezi'ndeki kalıcı modül.
 * Tek pencere, iki görünüm: LİSTE (süzgeçler: durum, grup › alt grup, arama; göstergeler; kartlar) ve KART (ad, telefon,
 * not, göstergeler; taksitler; hareketler). Kartın üstündeki düğmeler: + Tahsilat, − Ödeme/İade, + Taksit, Otomatik dağıt,
 * Ekstre PDF, WhatsApp, Düzenle, Sil. Kayıt açılırken taksit sorulmaz; istenirse sonra dağıtılır ya da elle girilir.
 * Excel'den ilk yükleme: dosya tarayıcıda okunur (hof-excel-worker.js), başlıklar rollerle eşlenir, kullanıcı düzeltir.
 * Tahsilatlar Kasa'ya düşer; geciken taksitler tahsilat takvimine ve bildirimlere girer (server/routes/plans.mjs). */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const money = value => HOF.formatMoney(value);
  const pad2 = value => String(value).padStart(2, "0");
  const todayIso = () => {
    const date = new Date();
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  };
  const AMOUNT_FORMAT = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const amountText = value => AMOUNT_FORMAT.format(Number(value) || 0);
  // Birim fiyat (fatura kalemiyle aynı kural): kayıtta dört hane durur (KDV dahil alıştan 83,3333; küçük parça 0,0745) — kutuya iki haneyle gelirse Kaydet fiyatı ve tutarı değiştirir.
  const PRICE_FORMAT = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const priceText = value => PRICE_FORMAT.format(Number(value) || 0);
  // 2.5.0 Ç5-B tur 2b-2 (ekran yürüyüşü 1 Y2): kartın gecikmiş taksitlendirilmemiş kalanı / Taksit İadesi (sunucu totals.overdueExtras) Geciken kutusunda taksit sayısından ayrı.
  const lateExtrasText = totals => (totals.overdueExtras || []).map(row => ` · ${String(row.label || "").toLocaleLowerCase("tr-TR")} ${money(row.amount)}`).join("");
  const STATUS_TABS = [
    { id: "active", label: "Devam Eden" },
    { id: "overdue", label: "Geciken" },
    { id: "done", label: "Biten" },
    { id: "closed", label: "Kapalı" },
    { id: "all", label: "Tümü" },
  ];
  const STATE = {
    overdue: ["Gecikti", "late"],
    active: ["Devam Ediyor", "info"],
    done: ["Tamamlandı", "done"],
    closed: ["Kapalı", "muted"],
  };
  // Faturasının tamamı iade edilmiş kart (tutarı ve taksitleri bitti).
  const planState = plan => (plan.returnedAll && plan.state === "done" ? ["İade Edildi", "muted"] : STATE[plan.state] || STATE.active);
  const ITEM_STATE = {
    paid: ["Ödendi", "done"],
    overdue: ["Gecikti", "late"],
    today: ["Bugün", "soon"],
    upcoming: ["Yaklaşıyor", "soon"],
    open: ["Bekliyor", "muted"],
    closed: ["Kapalı", "muted"],
  };
  const badge = (label, tone) => `<span class="hof-plan-badge is-${tone}">${esc(label)}</span>`;
  const itemBadge = item => {
    // 2.5.3 G1 — madde 4 (S-K4B3-1 = C): kilitli döneme ait faturaya kilitten sonra yazılan iadenin tamamını kapattığı taksit (para alınmadı).
    if (item.returnClosed) return badge("İade ile Kapandı", "done");
    const [label, tone] = ITEM_STATE[item.state] || ITEM_STATE.open;
    return badge(item.partial && item.state !== "paid" ? `Kısmen · ${label}` : label, tone);
  };
  const dayLabel = days => (days < 0 ? `${Math.abs(days)} gün gecikti` : days === 0 ? "Bugün" : days === 1 ? "Yarın" : `${days} gün kaldı`);
  const whereText = plan => [plan.groupName, plan.subgroupName].filter(Boolean).join(" › ");
  const canManage = () => HOF.can("plans.manage");
  // S-258-7 = A: taksit indirimi cariye Alacak Yaz satırı olarak yazılır; kartta kendi adıyla gösterilir, kalan Alacak Yaz ayrı.
  const noteLeft = sums => Math.round(((Number(sums.nettedNote) || 0) - (Number(sums.discount) || 0)) * 100) / 100;
  const canDiscount = plan => canManage() && HOF.can("accounts.manage") && plan.status === "active" && Boolean(plan.accountId) && plan.totals.remaining > 0.005;
  const canCollect = () => HOF.can("plans.collect");

  // Modülün görünen adı: Operasyon Merkezi'ndeki kalemle değişir ("Taksitler" → "Aidatlar", "Servis ücretleri"…).
  // İç anahtar (side.plans), yetkiler ve API adresleri değişmez; yalnızca kullanıcının gördüğü ad bu işlevden okunur.
  const moduleName = () => HOF.uiLabel?.("side.plans", "Taksitler") || "Taksitler";
  let modal = null;
  const SORT_KEY = "hof.plans.sort";
  const savedSort = () => {
    try {
      return localStorage.getItem(SORT_KEY) || "no";
    } catch {
      return "no";
    }
  };
  const view = { mode: "list", planId: "", q: "", group: "", subgroup: "", status: "active", sort: savedSort(), itemFilter: "all", entryFilter: "all", groups: [], list: null, plan: null };
  const lists = HOF.listGate();

  // ---------- Veri ----------
  const loadGroups = async () => {
    try {
      view.groups = await HOF.api("/api/workspace/plans/groups");
    } catch {
      view.groups = [];
    }
  };
  async function loadList({ quiet = false } = {}) {
    // Sıra kuralları HOF.listGate'te (v2.0.22); arka plan yenilemesi en çok 2 bağlantılık arka plan kuyruğundan gider.
    const load = lists.start({ quiet });
    if (!quiet && view.listError) {
      view.listError = "";
      if (!view.list && view.mode === "list") renderList();
    }
    try {
      const data = await HOF.api(`/api/workspace/plans?${listQuery()}`, quiet ? { background: true } : {});
      if (!load.current()) return;
      load.applied();
      view.listError = "";
      view.list = data;
      if (view.mode === "list") renderList();
    } catch (error) {
      if (quiet) throw error;
      if (!load.current()) return;
      view.list = null;
      view.listError = error.message;
      if (view.mode === "list") renderList();
    } finally {
      load.done();
    }
  }
  async function loadPlan(id, { quiet = false } = {}) {
    try {
      const plan = await HOF.api(`/api/workspace/plans/${encodeURIComponent(id)}`);
      // Arka plan yenilemesi gelene kadar kullanıcı listeye ya da başka karta geçtiyse eski kart geri gelmez.
      if (quiet && (view.mode !== "card" || view.planId !== id)) return;
      // Başka bir karta geçilince taksit/hareket süzgeçleri sıfırlanır.
      if (id !== view.planId) {
        view.itemFilter = "all";
        view.entryFilter = "all";
      }
      view.plan = plan;
      view.planId = id;
      view.mode = "card";
      renderCard();
    } catch (error) {
      if (quiet && (view.mode !== "card" || view.planId !== id)) return;
      if (quiet && !HOF.lostRecord(error)) throw error;
      HOF.toastError(error);
      view.mode = "list";
      renderList();
      loadList();
    }
  }
  const applyPlan = data => {
    view.plan = data;
    if (modal) {
      if (view.mode === "card" && view.planId === data.id) renderCard();
      loadList();
    }
    HOF.dues?.reloadSoon?.(300);
    HOF.emit("plans-changed", { planId: data.id, caseKey: data.caseKey || "" });
  };

  // ---------- Tablodaki kayıt (v2.0.6) ----------
  // Kart, açık veri oturumundaki bir kayda bağlanır: kişinin kartında taksitler ve tahsilat görünür; karttan girilen
  // tahsilat taksitten düşer. Kaydın kısa adı analizden (kimlik ve kişi kolonları), yoksa ilk iki dolu alandan.
  const primaryColumns = () => HOF.insight?.()?.primary || {};
  // Kişi kolonu: önce açık ad kolonu (ADI SOYADI, MÜVEKKİL, ÖĞRENCİ, HASTA…); veli/yetkili gibi ikinci kişi kolonları
  // sonra; en son analizin kişi kolonu. Sıra numarası kolonları (S.N, SIRA) kimlik etiketi sayılmaz.
  const NAME_COLUMN = /(^|[^a-zçğıöşü])(ad[ıi]?\s*soyad[ıi]?|adi\s*soyadi|isim|müvekkil|muvekkil|öğrenci|ogrenci|hasta|müşteri|musteri|borçlu|borclu|kiracı|kiraci|üye|uye|personel|çalışan|calisan|firma|kurum|unvan)([^a-zçğıöşü]|$)/i;
  const SECOND_PERSON = /veli|anne|baba|yetkili|avukat|vekil|kefil|sorumlu/i;
  const RUNNING_NO = /^(s\.?\s*n\.?|s[ıi]ra(\s*no)?|no|#|id)$/i;
  // v2.0.13: "Müşteri No", "Müşteri Telefonu", "Müşteri Kayıt Tarihi" ad kolonu değildir ("müşteri" sözcüğü geçse de);
  // önce açık ad kolonları (Ad Soyad, İsim, Unvan), sonra kişi sözcükleri. Simülasyonda cari adı "1153" olmuştu.
  const NOT_NAME = /(\bno\b|\bnum|numara|kod|kimlik|t\.?c\.?|tel|gsm|telefon|tarih|limit|tutar|bakiye|borcu|şekli|sekli|adres|mahalle|şube|sube|grup|e-?posta|mail)/i;
  const PLAIN_NAME = /(^|[^a-zçğıöşü])(ad[ıi]?\s*soyad[ıi]?|adi\s*soyadi|isim|unvan|ad[ıi]?)([^a-zçğıöşü]|$)/i;
  // v2.0.18 (müşteri, marka/patent tablosu: cari adı "Başvuru Sahibi" yerine "Marka / Buluş Adı" oluyordu; program geneli):
  // "Ürün Adı", "Marka / Buluş Adı", "Proje Adı" gibi EŞYA adları kişi değildir — "Firma Adı", "Müşteri Adı" gibi taraf
  // sözcüğü geçenler kişidir. Taraf sözcükleri analiz motorunun sözlüğüyle aynı (server/lib/insight/columns.mjs).
  const ITEM_WORD = /(ürün|urun|hizmet|proje|etkinlik|kurs|ders|paket|model|marka|buluş|bulus|patent|tasarım|tasarim|eğitim|egitim|oda|menü|menu|kalem|malzeme|parça|parca|ilaç|ilac|dosya|evrak|belge|program|kampanya|görev|gorev|sefer|güzergah|guzergah|cihaz|araç|arac|kitap|konu|eser|yazılım|yazilim|uygulama|site|domain|alan adı|alan adi)/i;
  const PARTY_WORD = /(müvekkil|muvekkil|borçlu|borclu|alacaklı|alacakli|hasta|müşteri|musteri|öğrenci|ogrenci|veli|kişi|kisi|kiracı|kiraci|malik|sürücü|surucu|üye|uye|aday|çalışan|calisan|personel|davacı|davaci|davalı|davali|sanık|sanik|tedarikçi|tedarikci|bayi|firma|şirket|sirket|unvan|kurum|cari|alıcı|alici|satıcı|satici|gönderen|gonderen|misafir|katılımcı|katilimci|sigortalı|sigortali|danışan|danisan|kursiyer|sporcu|abone|yolcu|ortak|bağışçı|bagisci|mükellef|mukellef|sahibi|sahip|başvuran|basvuran|taraf|vekil eden|yetkili)/i;
  const isItemName = key => ITEM_WORD.test(key) && !PARTY_WORD.test(key);
  // Sıra: (1) analiz motorunun kişi kolonu — 143 sektör için ortak sınıflandırıcı; detay kartı başlığı da onu kullanır,
  // (2) açık ad kolonu (Ad Soyad, İsim, Unvan) — eşya adı değilse, (3) kişi/taraf sözcüğü geçen kolon (Müşteri, Borçlu,
  // Başvuru Sahibi, Mükellef…), (4) analizin ad + soyad parçaları. Eskiden (2) öndeydi ve eşya adlarını elemiyordu:
  // "Marka / Buluş Adı" cari adı oluyordu.
  // Programın "Kayıt Adı" sütunu (2.5.4) kaydın adıdır, kişinin değil: cari adına geçmez. Excel'in başka yazılmış kendi sütunu (KAYIT ADI) kişi olabilir.
  const isRecordName = key => key === "Kayıt Adı";
  const nameColumn = row => {
    const all = Object.keys(row).filter(key => !key.startsWith("__") && !isRecordName(key));
    const primary = primaryColumns();
    if (primary.person && all.includes(primary.person) && !isItemName(primary.person)) return primary.person;
    const keys = all.filter(key => !NOT_NAME.test(key) && !isItemName(key));
    return (
      keys.find(key => PLAIN_NAME.test(key) && !SECOND_PERSON.test(key)) ||
      keys.find(key => (NAME_COLUMN.test(key) || PARTY_WORD.test(key)) && !SECOND_PERSON.test(key)) ||
      keys.find(key => NAME_COLUMN.test(key)) ||
      (primary.personParts?.[0] && all.includes(primary.personParts[0]) ? primary.personParts[0] : "") ||
      ""
    );
  };
  // v2.0.12: tablodaki kaydın kayıt tarihi ("Kayıt Tarihi", "Kayıt Günü", "Başlangıç Tarihi") → YYYY-AA-GG; yoksa "".
  const recordDay = row => {
    const key = Object.keys(row || {}).find(name => !name.startsWith("__") && /^(kay[ıi]t|başlangıç|baslangic)\s*(tarihi|günü|gunu)?$/i.test(name.trim()));
    const text = key ? String(row[key] || "").trim() : "";
    let m = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    m = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
  };
  const personOf = row => {
    const column = nameColumn(row);
    const value = column ? String(row[column] ?? "").trim() : "";
    // Ad ve soyad ayrı kolonlardaysa ("Adı" + "Soyadı") kişi adı ikisinden kurulur (v2.0.18).
    const parts = primaryColumns().personParts;
    if (parts?.length === 2 && column === parts[0] && row[parts[1]] !== undefined) {
      const last = String(row[parts[1]] ?? "").trim();
      if (last && !value.toLocaleLowerCase("tr-TR").endsWith(last.toLocaleLowerCase("tr-TR"))) return `${value} ${last}`.trim();
    }
    return value;
  };
  // labelParts: kaydın etiketi (kimlik, kişi). plainLabel cari adını doldurur; recordLabel listede görünür, kullanıcının yazdığı Kayıt Adı başta.
  const recordLabel = row => {
    const parts = labelParts(row);
    const own = HOF.recordName?.(row);
    return (own && !parts.some(part => part.replace(/\s+/g, " ") === own) ? [own, ...parts] : parts).join(" · ");
  };
  const plainLabel = row => labelParts(row).join(" · ");
  const labelParts = row => {
    const primary = primaryColumns();
    const idColumn = primary.id && !RUNNING_NO.test(String(primary.id).trim()) ? primary.id : "";
    // Kayıt başlığı: kimlik + kişi adı (Adı + Soyadı ayrıysa birleşik; personOf ile aynı kural).
    const parts = [idColumn ? String(row[idColumn] ?? "").trim() : "", personOf(row)].filter(Boolean);
    if (parts.length) return [...new Set(parts)];
    return Object.entries(row).filter(([key, value]) => !key.startsWith("__") && !isRecordName(key) && String(value ?? "").trim()).slice(0, 2).map(([, value]) => String(value).trim());
  };
  const phoneOf = row => {
    const column = Object.keys(row).find(key => !key.startsWith("__") && /(telefon|tel\b|gsm|cep)/i.test(key));
    return column ? String(row[column] ?? "").trim() : "";
  };
  const rowOfKey = key => (HOF.data?.rows || []).find(row => row.__hofKey === key) || null;
  // Bağ başka bir veri oturumunda kurulduysa bu oturumun tablosunda aranmaz (aynı anahtar başka kişiye ait olabilir).
  const foreignCase = plan => Boolean(plan?.caseKey && plan.caseSource && HOF.datasetKey && plan.caseSource !== HOF.datasetKey);
  // Bağlı kayıt açık tabloda artık yoksa (silinmiş ya da yeni dosyada kimliği değişmiş) "Kayda git" yerine uyarı.
  const orphanCase = plan => Boolean(plan?.caseKey && !foreignCase(plan) && (HOF.data?.rows || []).length && !rowOfKey(plan.caseKey));
  function wirePicker(picker) {
    const input = picker.querySelector('input[name="caseTitle"]');
    const key = picker.querySelector('input[name="caseKey"]');
    const source = picker.querySelector('input[name="caseSource"]');
    const list = picker.querySelector(".hof-case-picker-list");
    const clear = picker.querySelector("[data-unlink]");
    const texts = new WeakMap();
    const textOf = row => {
      let value = texts.get(row);
      if (value === undefined) {
        value = HOF.normalize(Object.entries(row).filter(([name]) => !name.startsWith("__")).map(([, cell]) => cell).join(" "));
        texts.set(row, value);
      }
      return value;
    };
    const state = () => {
      picker.classList.toggle("is-linked", Boolean(key.value));
      clear.hidden = !key.value;
    };
    const hide = () => {
      list.hidden = true;
      list.innerHTML = "";
    };
    const search = () => {
      const query = HOF.normalize(input.value);
      if (key.value || !query) return hide();
      const hits = [];
      for (const row of HOF.data?.rows || []) {
        if (!row.__hofKey) continue;
        if (textOf(row).includes(query)) {
          hits.push(row);
          if (hits.length >= 8) break;
        }
      }
      list.innerHTML = hits.length
        ? hits.map(row => `<li role="option" data-key="${esc(row.__hofKey)}"><b>${esc(recordLabel(row))}</b><small>${esc([String(row.__sheet || "").trim(), phoneOf(row)].filter(Boolean).join(" · "))}</small></li>`).join("")
        : '<li class="is-empty">Eşleşen kayıt yok</li>';
      list.hidden = false;
    };
    input.addEventListener("input", () => {
      if (key.value) {
        key.value = "";
        source.value = "";
        state();
      }
      search();
    });
    // 2.5.8: kutudan çıkıp hemen dönünce çıkışın bekleyen kapatması, yeniden açılan listeyi kapatmaz.
    let leaving = 0;
    input.addEventListener("focus", () => {
      clearTimeout(leaving);
      search();
    });
    input.addEventListener("blur", () => {
      leaving = setTimeout(hide, 160);
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") hide();
      if (event.key === "Enter" && !list.hidden) {
        event.preventDefault();
        list.querySelector("li[data-key]")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      }
    });
    list.addEventListener("mousedown", event => {
      const item = event.target.closest("li[data-key]");
      if (!item) return;
      event.preventDefault();
      const row = rowOfKey(item.dataset.key);
      key.value = item.dataset.key;
      source.value = "";
      input.value = row ? recordLabel(row) : item.textContent.trim();
      state();
      hide();
      // Ad ve telefon boşsa kayıttan gelir.
      const form = picker.closest("form");
      const name = form?.querySelector('input[name="name"]');
      if (name && !name.value.trim() && row) name.value = personOf(row) || plainLabel(row);
      const phone = form?.querySelector('input[name="phone"]');
      if (phone && !phone.value.trim() && row) phone.value = phoneOf(row);
    });
    clear.addEventListener("click", () => {
      key.value = "";
      source.value = "";
      input.value = "";
      state();
      input.focus();
    });
    state();
  }
  const pickerHtml = link => `<span>Tablodaki Kayıt</span>
      <div class="hof-case-picker-box"><input type="text" name="caseTitle" autocomplete="off" maxlength="200" placeholder="${(HOF.data?.rows || []).length ? "Ad, dosya no ya da telefon yazın…" : "Tabloda kayıt yok"}" value="${esc(link.caseTitle)}"><button type="button" class="hof-case-picker-clear" data-unlink title="Bağlantıyı kaldır" aria-label="Bağlantıyı kaldır">×</button></div>
      <input type="hidden" name="caseKey" value="${esc(link.caseKey)}"><input type="hidden" name="caseSource" value="${esc(link.caseSource)}">
      <ul class="hof-case-picker-list" role="listbox" hidden></ul>
      <small>Bağlı kaydın kartında taksitler, ödenen ve kalan görünür; oradan girilen tahsilat taksitten düşer ve Kasa'ya tek kayıt olarak iner.</small>`;

  // ---------- Pencere ----------
  const body = () => modal?.dialog.querySelector("[data-plans]");
  // fresh (2.5.6): ana ekranın kutusundan süzgeçsiz açılır; menüden açılışta son süzgeç durur.
  function open(planId = "", { fresh = false } = {}) {
    if (!HOF.can("plans.view")) return HOF.toast(`${moduleName()} için yetkiniz yok.`, { type: "error" });
    // v2.0.14: pencere DOM'dan kaldırıldıysa (kapanışı haber vermeden) referans bayattır; yeniden açılır.
    if (modal && !document.body.contains(modal.node)) modal = null;
    if (modal) {
      if (planId) loadPlan(planId);
      return;
    }
    if (fresh) Object.assign(view, { q: "", group: "", subgroup: "", status: "active", list: null });
    modal = HOF.modal({
      title: moduleName(),
      eyebrow: "OPERASYON",
      size: "wide",
      body: '<div class="hof-plans" data-plans><p class="hof-empty">Yükleniyor…</p></div>',
      onClose: () => {
        modal = null;
        view.mode = "list";
        view.planId = "";
      },
    });
    modal.dialog.classList.add("hof-plans-modal");
    modal.dialog.addEventListener("click", onClick);
    modal.dialog.addEventListener("change", onChange);
    modal.dialog.addEventListener("input", onInput);
    // Klavye: listede satır odaktayken Enter kartı açar.
    modal.dialog.addEventListener("keydown", event => {
      const row = event.target.closest?.("tr[data-plan]");
      if (row && event.key === "Enter" && view.mode === "list") loadPlan(row.dataset.plan);
    });
    loadGroups().then(() => {
      if (planId) loadPlan(planId);
      else {
        renderList();
        loadList();
      }
    });
  }

  // ---------- PDF ve yazdırma ----------
  // PDF sunucuda hazırlanır (Türkçe harfler gömülü yazı tipiyle). "PDF" yeni sekmede açar (oradan kaydedilir),
  // "Yazdır" aynı PDF'i gizli bir çerçevede açıp tarayıcının yazdırma penceresini çağırır.
  let printFrame = null;
  function printPdf(url) {
    printFrame?.remove();
    const frame = HOF.el("iframe", { class: "hof-print-frame", title: "Yazdırma", "aria-hidden": "true", tabindex: "-1" });
    printFrame = frame;
    document.body.appendChild(frame);
    HOF.toast("Yazdırma hazırlanıyor…");
    frame.addEventListener(
      "load",
      () => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {
          window.open(url, "_blank", "noopener"); // tarayıcı çerçeveden yazdırmaya izin vermezse PDF yeni sekmede açılır
        }
      },
      { once: true },
    );
    frame.src = HOF.apiUrl(url);
  }
  const listQuery = () => new URLSearchParams({ q: view.q, group: view.group, subgroup: view.subgroup, status: view.status, sort: view.sort });
  const listPdfUrl = () => `/api/workspace/plans/liste.pdf?${listQuery()}&title=${encodeURIComponent(moduleName())}`;
  const cardPdfUrl = plan => `/api/workspace/plans/${encodeURIComponent(plan.id)}/ekstre.pdf`;
  const PEOPLE_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  // v2.0.16 (müşteri): KART/BELGE düğmesi ne indirdiğini söyler ("Cari Ekstre - PDF", "Taksit Ekstresi - PDF" …; label ile).
  // 2.4.4 (UI11): LİSTE düğmesi tek ad "PDF" (label boş); ne indirdiği erişilebilir adda ve ipucunda (what: "Cari Listesi"). Görünüm ortak aile
  // (HOF.outputButton, .hof-rep-out); data-pdf / data-print ve .hof-plan-output kapsayıcısı kod ve testler tarafından okunur, korunur.
  const outputButtons = (pdfUrl, scope, label = "", what = "") =>
    `<span class="hof-plan-output" role="group" aria-label="Dışa aktar">${HOF.outputButton({ kind: "pdf", href: pdfUrl, what, label, attrs: `target="_blank" rel="noopener" data-pdf="${esc(scope)}"` })}${HOF.outputButton({ kind: "print", what: what || label.replace(/ - PDF$/, ""), attrs: `data-print="${esc(scope)}"` })}</span>`;

  // ---------- Liste ----------
  const SORT_OPTIONS = [
    ["no", "Sıra No"],
    ["name", "Ada Göre"],
    ["due", "Vadeye Göre (geciken önce)"],
    ["remaining", "Kalana Göre (çoktan aza)"],
    ["registered", "Kayıt Tarihine Göre (yeni önce)"],
  ];
  // Grup süzgeci (v2.0.11): gruplar cari ve taksit kartında ortaktır; seçenekte kart sayısının yanında gruptaki cari
  // sayısı da yazar ("42 C 0079 · 0 kart · 12 cari"). Hiç kartı ve carisi olmayan grup "boş" diye işaretlenir.
  const groupText = item => `${item.name} · ${item.count.toLocaleString("tr-TR")} kart${item.accounts ? ` · ${item.accounts.toLocaleString("tr-TR")} cari` : item.count ? "" : " · boş"}`;
  const groupOptions = () => {
    const group = view.groups.find(item => item.id === view.group);
    const subs = group ? group.subgroups : [];
    return `<select data-filter="group" aria-label="Grup"><option value="">Tüm Gruplar</option>${view.groups.map(item => `<option value="${esc(item.id)}" ${item.id === view.group ? "selected" : ""}>${esc(groupText(item))}</option>`).join("")}</select>
      <select data-filter="subgroup" aria-label="Alt grup" ${subs.length ? "" : "disabled"}><option value="">${subs.length ? "Tüm Alt Gruplar" : "Alt Grup"}</option>${subs.map(item => `<option value="${esc(item.id)}" ${item.id === view.subgroup ? "selected" : ""}>${esc(groupText(item))}</option>`).join("")}</select>`;
  };
  // Toplu taksitlendirme (v2.0.11): taksit yöneten ve carileri görebilen kullanıcıda.
  const canBulk = () => canManage() && HOF.can("accounts.view") && Boolean(HOF.accounts?.bulkPlanForm);
  const selectedGroup = () => {
    const group = view.groups.find(item => item.id === view.group) || null;
    const sub = group?.subgroups.find(item => item.id === view.subgroup) || null;
    return sub || group;
  };
  // Boş liste: seçili grupta cari varsa boş bir tablo yerine ne yapılacağı söylenir (v2.0.11). Önceden "42 C 0079"
  // gibi carisi olan ama kartı olmayan grup seçilince yalnız "Bu süzgeçte kart yok" yazıyordu.
  function emptyList(filtered, manage) {
    const group = selectedGroup();
    if (group && group.withoutPlan && !view.q && canBulk()) {
      return `<div class="hof-empty hof-plan-empty-group"><p><b>${esc(group.name)}</b> grubunda ${group.accounts.toLocaleString("tr-TR")} cari var; ${group.withoutPlan === group.accounts ? "hiçbirinin" : `${group.withoutPlan.toLocaleString("tr-TR")} carinin`} taksit kartı yok.</p><button type="button" class="hof-button hof-button-small" data-act="pick">Bu Gruba Toplu Taksitlendir</button></div>`;
    }
    if (group && !group.accounts && !group.count && !view.q) return `<p class="hof-empty"><b>${esc(group.name)}</b> grubu boş: ne carisi ne taksit kartı var. Cari ya da kart açarken bu grubu seçin; kullanılmayacaksa <b>Gruplar</b>’dan silebilirsiniz.</p>`;
    return `<p class="hof-empty">${filtered || view.status !== "all" ? "Bu süzgeçte kart yok." : "Henüz taksit kartı yok."}${manage && !filtered ? ` <b>+ Yeni Kart</b> ile tek kart açın${canBulk() ? ", <b>+ Toplu Taksitlendir</b> ile carilerinize birlikte plan kurun" : ""} ya da <b>Excel’den Yükle</b> ile listenizi bir kerede aktarın.` : ""}</p>`;
  }
  const progress = totals => {
    const share = totals.total > 0 ? Math.max(0, Math.min(100, Math.round((totals.paid / totals.total) * 100))) : 0;
    return `<span class="hof-plan-progress" title="%${share} ödendi" aria-label="Yüzde ${share} ödendi"><i style="width:${share}%"></i></span>`;
  };
  // Kartı olan grupta kartsız cari kalmışsa (ör. sonradan eklenen öğrenci) listenin üstünde kısa not ve kısayol.
  function groupHint(data) {
    const group = selectedGroup();
    if (!data?.plans.length || !group?.withoutPlan || !canBulk() || view.q) return "";
    return `<p class="hof-plan-group-hint">${esc(group.name)} grubunda taksit kartı olmayan <b>${group.withoutPlan.toLocaleString("tr-TR")} cari</b> var. <button type="button" class="hof-link" data-act="pick">Cari Seç ve Taksitlendir</button></p>`;
  }
  function renderList() {
    const root = body();
    if (!root) return;
    const data = view.list;
    const manage = canManage();
    const filtered = Boolean(view.q || view.group || view.subgroup);
    const row = plan => {
      const [label, tone] = planState(plan);
      const next = plan.next ? `${HOF.formatDate(plan.next.dueDate)}<small>${esc(plan.next.no)}. taksit · ${esc(dayLabel(plan.next.days))}</small>` : plan.itemCount || plan.returnedAll ? "<small>—</small>" : '<small class="is-warn">Taksit girilmemiş</small>';
      return `<tr data-plan="${esc(plan.id)}" class="is-${esc(plan.state)}" tabindex="0"><td class="hof-plan-no">${esc(plan.refNo || "")}</td><td><b>${esc(plan.name)}</b><small>${esc(whereText(plan) || "Grupsuz")}${plan.phone ? ` · ${esc(plan.phone)}` : ""}${plan.registeredOn ? ` · ${plan.coversBalance ? "kayıt" : "borç"} ${esc(HOF.formatDate(plan.registeredOn))}` : ""}</small>${plan.note ? `<small class="hof-plan-row-note" title="${esc(plan.note)}">${esc(plan.note)}</small>` : ""}</td><td class="num">${esc(money(plan.totals.total))}</td><td class="num hof-cash-in">${esc(money(plan.totals.paid))}${progress(plan.totals)}</td><td class="num${plan.totals.remaining > 0 ? " hof-cash-out" : ""}">${esc(money(plan.totals.remaining))}</td><td>${next}</td><td>${badge(label, tone)}${plan.totals.overdueCount || plan.totals.overdueRest ? `<small>${plan.totals.overdueCount ? `${plan.totals.overdueCount} taksit` : "taksitlendirilmemiş kalan"} · ${esc(money(plan.totals.overdue))}</small>` : ""}</td></tr>`;
    };
    HOF.swap(root, `<div class="hof-cash-bar"><div class="hof-tabs" role="group" aria-label="Durum">${STATUS_TABS.map(item => `<button type="button" data-status="${item.id}" aria-pressed="${String(item.id === view.status)}">${item.label}</button>`).join("")}</div>
      <div class="hof-cash-add">${manage ? `<button type="button" class="hof-button hof-button-small" data-act="new">+ Yeni Kart</button>${canBulk() ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="bulk" title="Carileri seçip her birine aynı planla taksit kartı açın">+ Toplu Taksitlendir</button>' : ""}<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="import" title="Excel dosyasından ya da Google Sheets’ten kartları ve grupları tek seferde oluştur">Excel / Sheets’ten Yükle</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="imports" title="Excel / Sheets’ten yüklenen ve önceki sürümlerde tablodan aktarılan kartlar; yanlışsa buradan geri alınır">Son Aktarımlar</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="groups">Gruplar</button>` : ""}</div></div>
      <div class="hof-plans-filters"><input type="search" data-filter="q" value="${esc(view.q)}" placeholder="Ad, telefon, sıra no, not ara…" aria-label="Ara">${groupOptions()}${canBulk() ? `<button type="button" class="hof-button hof-button-small hof-button-ghost hof-plan-pick" data-act="pick" title="Seçili gruptaki carileri listele, seçip toplu taksitlendir">${PEOPLE_ICON}Cari Seç</button>` : ""}<select data-filter="sort" aria-label="Sıralama">${SORT_OPTIONS.map(([id, label]) => `<option value="${id}" ${id === view.sort ? "selected" : ""}>${label}</option>`).join("")}</select>${outputButtons(listPdfUrl(), "list", "", "Taksit Listesi")}</div>
      <div class="hof-kpis hof-plans-kpis" data-kpis>${data ? `<div class="hof-cash-balance"><strong>${esc(money(data.totals.remaining))}</strong><span>Kalan Alacak · ${data.totals.count} kart</span></div><div class="${data.totals.overdueCount || data.totals.overdueRest ? "is-late" : ""}"><strong>${esc(money(data.totals.overdue))}</strong><span>Geciken · ${data.totals.overdueCount} taksit${data.totals.overdueRest ? ` + taksitlendirilmemiş kalan ${esc(money(data.totals.overdueRest))}` : ""}</span></div><div><strong>${esc(money(data.totals.month))}</strong><span>Bu Ay Beklenen</span></div><div><strong>${esc(money(data.totals.paid))}</strong><span>Tahsil Edilen</span></div>` : ""}</div>
      ${groupHint(data)}
      <div class="hof-cash-list hof-plans-list" data-list>${
        !data
          ? HOF.listPending(view.listError)
          : data.plans.length
            ? `<table class="hof-table hof-cash-table hof-plans-table"><thead><tr><th class="hof-plan-no">No</th><th>Kart</th><th class="num">Toplam</th><th class="num">Ödenen</th><th class="num">Kalan</th><th>Sıradaki Vade</th><th>Durum</th></tr></thead><tbody>${data.plans.map(row).join("")}</tbody></table>`
            : emptyList(filtered, manage)
      }</div>
      <p class="hof-edit-meta">Satıra tıklayınca kart açılır. PDF ve Yazdır ekrandaki süzgeç ve sıralamayla hazırlanır. Kartın üstüne girilen tahsilatlar Kasa’ya düşer; vadesi gelen taksit tahsilat takviminde ve bildirimlerde görünür.</p>
      <div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>`);
  }

  // ---------- Kart ----------
  // Düzen: üstte kişi (ad, sıra no, durum, grup › alt grup, telefon, açan, taksit planı) ve bilgi notu; ardından
  // göstergeler; altta süzgeçli taksit listesi ve hareketler (tahsilat, ödeme/iade). İşlem çubuğu kaydırırken üstte kalır.
  const ITEM_FILTERS = [
    ["all", "Tümü", () => true],
    ["open", "Açık", item => item.remaining > 0.005],
    ["overdue", "Geciken", item => item.state === "overdue"],
    ["paid", "Ödenen", item => item.state === "paid"],
  ];
  const ENTRY_FILTERS = [
    ["all", "Tümü", () => true],
    ["in", "Tahsilat", entry => entry.kind === "in"],
    ["out", "Ödeme / İade", entry => entry.kind === "out"],
  ];
  const chips = (list, rows, current, attr) =>
    `<span class="hof-plan-chips" role="group">${list.map(([id, label, test]) => `<button type="button" ${attr}="${id}" aria-pressed="${String(id === current)}">${label} <b>${rows.filter(test).length}</b></button>`).join("")}</span>`;
  function renderCard() {
    const root = body();
    const plan = view.plan;
    if (!root || !plan) return;
    const manage = plan.canManage;
    const collect = plan.canCollect;
    const active = plan.status === "active";
    const [label, tone] = planState(plan);
    const t = plan.totals;
    const phone = HOF.workspace?.extractPhones?.(plan.phone || "")[0] || "";
    const itemTest = (ITEM_FILTERS.find(([id]) => id === view.itemFilter) || ITEM_FILTERS[0])[2];
    const entryTest = (ENTRY_FILTERS.find(([id]) => id === view.entryFilter) || ENTRY_FILTERS[0])[2];
    const items = plan.items.filter(itemTest);
    // Yıl sonu devri, geçmişte tahsilatı olmayan karta da 0,00'lık açılış kaydı yazar: hareket değildir.
    const planEntries = plan.entries.filter(entry => !entry.opening || entry.amount > 0);
    const entries = planEntries.filter(entryTest);
    // 2.5.3 G1 — madde 4 (S-K4B3-1 = C): bu sınıftaki iadenin kapattığı taksitler Hareketler'de ayrı satır (para hareketi değildir: Tahsilat / Ödeme sütununa ve toplama girmez); süzgeç "Tümü"yken.
    const returnRows = view.entryFilter === "all" || !view.entryFilter ? plan.returnRows || [] : [];
    // 2.5.3 G1b — D1 (dk-g1): iade satırları Hareketler sayacında ve "Tümü" çipinde de sayılır (yalnız "Tümü"de göründükleri için Tahsilat / Ödeme süzgeçlerine girmezler).
    const entryRowsAll = (plan.returnRows || []).length ? [...planEntries, ...plan.returnRows.map(() => ({ kind: "return" }))] : planEntries;
    const itemRow = item => `<tr data-item="${esc(item.id)}" class="is-${esc(item.state)}"><td>${item.no}.</td><td>${esc(HOF.formatDate(item.dueDate))}${item.note ? `<small>${esc(item.note)}</small>` : ""}<small>${item.state === "paid" ? "" : esc(dayLabel(item.days))}</small></td><td class="num">${esc(money(item.amount))}</td><td class="num hof-cash-in">${item.paid ? esc(money(item.paid)) : ""}${item.returned > 0.005 ? `<small class="hof-muted" data-item-returned>iade / değersiz ${esc(money(item.returned))}</small>` : ""}${item.discount > 0.005 ? `<small class="hof-muted" data-item-discount>indirim ${esc(money(item.discount))}</small>` : ""}${noteLeft(item) > 0.005 ? `<small class="hof-muted" data-item-netted-note>Alacak Yaz ${esc(money(noteLeft(item)))}</small>` : ""}${item.nettedBuy > 0.005 ? `<small class="hof-muted" data-item-netted-buy>alış ${esc(money(item.nettedBuy))}</small>` : ""}</td><td class="num${item.remaining > 0 ? " hof-cash-out" : ""}">${esc(money(item.remaining))}</td><td>${itemBadge(item)}</td><td class="hof-cash-actions">${collect && (item.ownRemaining ?? item.remaining) > 0.005 && active ? `<button type="button" class="hof-mini hof-mini-pay" data-pay-item="${esc(item.id)}" title="Bu taksite tahsilat gir" aria-label="${item.no}. taksite tahsilat gir">₺</button>` : ""}${manage ? `<button type="button" class="hof-mini" data-edit-item="${esc(item.id)}" title="Taksiti düzelt" aria-label="${item.no}. taksiti düzelt">✎</button><button type="button" class="hof-mini hof-mini-danger" data-delete-item="${esc(item.id)}" title="Taksiti sil" aria-label="${item.no}. taksiti sil">×</button>` : ""}</td></tr>`;
    // Açılış (devir, v2.0.8): Excel'de programa girmeden önce ödenmiş kısım; taksiti kapatır, Kasa'da yoktur, makbuzu olmaz.
    const entryRow = entry => `<tr data-entry="${esc(entry.id)}" data-kind="${esc(entry.kind)}"${entry.opening ? ' data-opening=""' : ""}><td>${esc(HOF.formatDate(entry.date))}</td><td><b>${entry.opening ? 'Açılış (devir) <span class="hof-plan-badge is-muted" title="Programa girmeden önce ödenmiş; taksiti kapatır, Kasa’ya girmez">Kasa Dışı</span>' : entry.kind === "in" ? "Tahsilat" : "Ödeme / İade"}${entry.itemId ? ` · ${esc(plan.items.find(item => item.id === entry.itemId)?.no || "?")}. taksit` : ""}${entry.receiptNo ? ` <span class="hof-plan-receipt">Makbuz ${esc(entry.receiptNo)}</span>` : ""}${entry.chequeId ? ' <span class="hof-plan-badge is-info" title="Çek / senetle alındı; Kasa’ya evrak tahsil edilince girer">çek / senet</span>' : ""}</b><small>${esc(entry.note || "")}${entry.note ? " · " : ""}${esc(entry.actorName || "—")}${entry.updatedAt ? " · düzeltildi" : ""}</small></td><td class="num hof-cash-in">${entry.kind === "in" ? esc(money(entry.amount)) : ""}</td><td class="num hof-cash-out">${entry.kind === "out" ? esc(money(entry.amount)) : ""}</td><td class="hof-cash-actions">${entry.opening ? "" : `<a class="hof-mini hof-mini-text" href="/api/workspace/plans/${encodeURIComponent(plan.id)}/entries/${encodeURIComponent(entry.id)}/makbuz.pdf" target="_blank" rel="noopener" title="Makbuz (PDF)" aria-label="Makbuz">Makbuz</a>`}${entry.chequeId && HOF.can("cheques.view") ? `<button type="button" class="hof-mini" data-open-cheque="${esc(entry.chequeId)}" title="Çek / senet kartını aç (karşılıksız, geri al buradan)" aria-label="Çek / senet kartını aç">↗</button>` : ""}${entry.editable ? `<button type="button" class="hof-mini" data-edit-entry="${esc(entry.id)}" title="Düzelt" aria-label="Düzelt">✎</button><button type="button" class="hof-mini hof-mini-danger" data-delete-entry="${esc(entry.id)}" title="Sil" aria-label="Sil">×</button>` : ""}</td></tr>`;
    const returnRow = row => `<tr data-return-row="${esc(row.id)}"><td>${esc(HOF.formatDate(row.date))}</td><td><b>İade ile Kapandı${row.no ? ` · ${esc(row.no)}. taksit` : ""}</b>${row.number ? ` <span class="hof-plan-receipt">${esc(row.number)}</span>` : ""}<small class="hof-muted">İade ile kapanan ${esc(money(row.amount))} · tahsilat değildir, Kasa’ya girmez</small></td><td class="num"></td><td class="num"></td><td></td></tr>`;
    // 2.5.5 (S-254-KART-KALAN = B, S-255-9 = A): iade, Alacak Yaz ve alışla kapanan tutarların kutuları yalnız varsa; ızgara kutu sayısına göre.
    // pastBounced: geçen yıl karta sayılıp bu yıl dönen çek (devirli kart); devirsiz kartta iadenin içindedir.
    const paidBack = (t.paidOut || 0) + (t.pastBounced || 0);
    const extraBoxes = [t.returned, t.discount, noteLeft(t), t.nettedBuy].filter(value => value > 0.005).length;
    // 2.5.8: avansla (kapora) kapanan kısım taksitlere bölünmez; fark ondan geliyorsa uyarı değil, kısa bilgi yazılır.
    const splitTotal = t.total - (t.advance || 0);
    const splitGap = t.unplanned - (t.advance || 0);
    const advanceNote = t.advance > 0.005 ? `<p class="hof-edit-meta" data-plan-advance>Kartın ${esc(money(t.advance))} kısmı avansla ödendi; taksitler kalan ${esc(money(splitTotal))} içindir.</p>` : "";
    const planWarning = Math.abs(splitGap) > 0.005 && plan.items.length ? `<p class="hof-alert">Taksitlerin toplamı (${esc(money(t.planned))}) ${t.advance ? "taksitlere bölünecek tutardan" : "kartın toplam tutarından"} (${esc(money(splitTotal))}) ${splitGap > 0 ? "az" : "fazla"}: fark ${esc(money(Math.abs(splitGap)))}. Taksitleri düzeltin ya da toplam tutarı güncelleyin.</p>` : "";
    const noItems = plan.returnedAll ? '<p class="hof-empty">Faturanın tamamı iade edildi; bu kartta tahsil edilecek taksit yok.</p>' : !plan.items.length ? `<p class="hof-empty">Bu kartta taksit yok. ${manage ? "<b>Otomatik Dağıt</b> ile toplamı eşit taksitlere bölün ya da <b>+ Taksit</b> ile tek tek girin." : ""}${t.paid ? ` Girilen tahsilatlar kalan tutardan düşülür (kalan ${esc(money(t.remaining))}).` : ""}</p>` : '<p class="hof-empty">Bu süzgeçte taksit yok.</p>';
    const span = plan.items.length ? `${plan.items.length} taksit · ${HOF.formatDate(plan.items[0].dueDate)} – ${HOF.formatDate(plan.items.at(-1).dueDate)}` : "Taksit kurulmadı";
    const share = t.total > 0 ? Math.max(0, Math.min(100, Math.round((t.paid / t.total) * 100))) : 0;
    const sums = entries.reduce((sum, entry) => ({ in: sum.in + (entry.kind === "in" ? entry.amount : 0), out: sum.out + (entry.kind === "out" ? entry.amount : 0) }), { in: 0, out: 0 });
    // K8 (2.3.0, plan §3.10/3): ödenmiş kartta yeni tahsilat sunucuda 409 plan-paid. Yetkisizde "+ Tahsilat" pasif, nedeni görünür yazı
    // (pasif düğme kuralı); yönetici/uzman/muhasebe avans yazabilir (pencerede ve kaydederken "Fazlasını Avans Yaz" onayı sorulur).
    const paidOff = active && t.total > 0.005 && t.remaining <= 0.005;
    const payBlock = paidOff && !manage ? "Kart ödendi; yeni tahsilat yazılmaz. Fazla alınan para için yöneticinize başvurun (avans)." : "";
    const payButton = `<button type="button" class="hof-button hof-button-small" data-act="pay"${payBlock ? ` disabled title="${esc(payBlock)}"` : paidOff ? ` title="${(t.ownRemaining ?? 0) > 0.005 ? "Kart, carinin öbür kayıtlarıyla (tahsilat, iade, Alacak Yaz, alış) kapandı; girilen tutar carinin avansı olur" : "Kart ödendi; girilen tutar avans (fazla tahsilat) olur, kaydederken onay sorulur"}"` : ""}>+ Tahsilat</button>`;
    HOF.swap(root, `<div class="hof-plan-head">
        <div class="hof-plan-headline"><button type="button" class="hof-plan-back" data-act="back" title="Listeye dön">← Liste</button>
          <div class="hof-plan-title"><h3>${plan.refNo ? `<span class="hof-plan-refno" title="Sıra No">No ${esc(plan.refNo)}</span>` : ""}${esc(plan.name)} ${badge(label, tone)}</h3><small>${esc(whereText(plan) || "Grupsuz")}${plan.phone ? ` · ${esc(plan.phone)}` : ""}</small></div></div>
        <div class="hof-plan-actions" role="toolbar" aria-label="Kart işlemleri">
          <span class="hof-plan-toolgroup">${collect && active ? payButton : ""}${manage && active ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="refund" title="Müşteriye yapılan ödeme ya da iade">− Ödeme / İade</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="addItem">+ Taksit</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="distribute" title="Toplam tutarı eşit taksitlere böler">Otomatik Dağıt</button>' : ""}${canDiscount(plan) ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="discount" title="Müşteriye yapılan indirim; kalan taksitlerden ve müşterinin borcundan düşer">İndirim</button>' : ""}</span>
          <span class="hof-plan-toolgroup">${outputButtons(cardPdfUrl(plan), "card", "Taksit Ekstresi - PDF")}${phone ? `<button type="button" class="hof-button hof-button-small hof-button-ghost hof-whatsapp" data-act="whatsapp" data-wa="${esc(phone)}">WhatsApp</button>` : ""}</span>
          ${manage ? `<span class="hof-plan-toolgroup"><button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="edit">Düzenle</button>${active ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="close" title="Ödeme planı biter; kalan borç carinin borcunda kalır, kart listede Kapalı altında durur">Kartı Kapat</button>' : '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-act="reopen">Yeniden Aç</button>'}<button type="button" class="hof-button hof-button-small hof-button-ghost hof-button-danger-ghost" data-act="delete"${plan.deleteBlock ? ` disabled title="${esc(plan.deleteBlock)}"` : ""}>Sil</button></span>` : ""}
        </div></div>
      ${(manage && plan.deleteBlock) || (collect && payBlock) ? `<ul class="hof-inv-blocks" data-plan-blocks>${manage && plan.deleteBlock ? `<li><b>Sil Kapalı:</b> ${esc(plan.deleteBlock)}</li>` : ""}${collect && payBlock ? `<li><b>Tahsilat Kapalı:</b> ${esc(payBlock)}</li>` : ""}</ul>` : ""}
      <section class="hof-plan-profile" aria-label="Kişi bilgileri">
        <dl class="hof-plan-facts">
          <div><dt>Sıra No</dt><dd>${esc(plan.refNo || "—")}</dd></div>
          <div><dt>Cari</dt><dd>${plan.accountId && plan.accountName ? `<a href="#" data-act="account" title="Carinin kartını aç">${esc(plan.accountName)}</a>${plan.accountRef ? ` <small>· No ${esc(plan.accountRef)}</small>` : ""}` : '<span class="hof-muted">—</span>'}</dd></div>
          <div><dt>Grup</dt><dd>${esc(plan.groupName || "—")}</dd></div>
          <div><dt>Alt Grup</dt><dd>${esc(plan.subgroupName || "—")}</dd></div>
          <div><dt>Telefon</dt><dd>${plan.phone ? `${phone ? `<a href="tel:+${esc(phone)}">${esc(plan.phone)}</a>` : esc(plan.phone)}` : "—"}</dd></div>
          <div><dt>Taksit Planı</dt><dd>${esc(span)}</dd></div>
          <div><dt>${plan.coversBalance ? "Kayıt Tarihi" : "Borç Tarihi"}</dt><dd>${esc(plan.registeredOn ? HOF.formatDate(plan.registeredOn) : "—")}</dd></div>
          ${plan.invoiceId && HOF.can("invoices.view") ? `<div><dt>Fatura</dt><dd><a href="#" data-open-invoice="${esc(plan.invoiceId)}" title="Kart bu faturanın taksitlendirilen kalanıdır">${esc(plan.invoiceNumber || "Faturayı Aç")}</a></dd></div>` : ""}
          <div><dt>Tablodaki Kayıt</dt><dd>${plan.caseKey ? (foreignCase(plan) ? `${esc(plan.caseTitle || plan.caseKey)} <small class="hof-muted">· başka sayfada</small>` : orphanCase(plan) ? `${esc(plan.caseTitle || plan.caseKey)} <small class="hof-muted" title="Kayıt açık tabloda bulunamadı; silinmiş ya da yeni dosyada kimliği değişmiş olabilir.">· tabloda bulunamadı${manage ? " · Düzenle ile yeniden bağlayın" : ""}</small>` : `<a href="#" data-act="reveal" title="Kaydı tabloda aç">${esc(plan.caseTitle || plan.caseKey)} <small>· Kayda Git</small></a>`) : `<span class="hof-muted">Bağlı değil${manage ? " · Düzenle ile bağlayın" : ""}</span>`}</dd></div>
          <div><dt>Kartı Açan</dt><dd>${esc(plan.actorName || "—")} · ${esc(HOF.formatDate(plan.createdAt))}</dd></div>
        </dl>
        <div class="hof-plan-note"><h4>Bilgi Notu</h4>${plan.note ? `<p>${esc(plan.note)}</p>` : `<p class="hof-empty">Not yok.${manage ? " <b>Düzenle</b> ile adres, okul, sınıf gibi bilgileri ekleyin." : ""}</p>`}</div>
      </section>
      <div class="hof-kpis hof-plans-kpis${extraBoxes ? ` has-${4 + extraBoxes}` : ""}"><div><strong>${esc(money(t.total))}</strong><span>Toplam Tutar</span></div><div><strong class="hof-cash-in">${esc(money(t.paid))}</strong><span>Tahsil Edilen · %${share}${paidBack > 0.005 ? ` · iade ${esc(money(paidBack))}` : ""}</span></div>${t.returned > 0.005 ? `<div data-plan-returned><strong>${esc(money(t.returned))}</strong><span>İade ile Kapanan · iade / değersiz, tahsilat sayılmaz</span></div>` : ""}${t.discount > 0.005 ? `<div data-plan-discount><strong>${esc(money(t.discount))}</strong><span>İndirim</span></div>` : ""}${noteLeft(t) > 0.005 ? `<div data-plan-netted-note><strong>${esc(money(noteLeft(t)))}</strong><span>Alacak Yaz ile Kapanan · tahsilat sayılmaz</span></div>` : ""}${t.nettedBuy > 0.005 ? `<div data-plan-netted-buy><strong>${esc(money(t.nettedBuy))}</strong><span>Alış ile Kapanan · tahsilat sayılmaz</span></div>` : ""}<div class="hof-cash-balance"><strong>${esc(money(t.remaining))}</strong><span>Kalan${t.extra ? ` · fazla ${esc(money(t.extra))}` : ""}</span></div><div class="${t.overdueCount || t.overdueRest ? "is-late" : ""}" data-plan-late><strong>${esc(money(t.overdue))}</strong><span>Geciken · ${t.overdueCount} taksit${esc(lateExtrasText(t))}</span></div></div>
      <span class="hof-plan-progress hof-plan-progress-wide" aria-hidden="true"><i style="width:${share}%"></i></span>
      ${advanceNote}${planWarning}
      <div class="hof-plan-section"><h4>Taksitler <span>${plan.items.length}</span></h4>${plan.items.length ? chips(ITEM_FILTERS, plan.items, view.itemFilter, "data-item-filter") : ""}</div>
      <div class="hof-cash-list hof-plans-items">${items.length ? `<table class="hof-table hof-cash-table hof-plan-items"><thead><tr><th>No</th><th>Vade</th><th class="num">Tutar</th><th class="num">Ödenen</th><th class="num">Kalan</th><th>Durum</th><th></th></tr></thead><tbody>${items.map(itemRow).join("")}</tbody><tfoot><tr><td></td><td>Toplam</td><td class="num">${esc(money(items.reduce((sum, item) => sum + item.amount, 0)))}</td><td class="num hof-cash-in">${esc(money(items.reduce((sum, item) => sum + item.paid, 0)))}</td><td class="num hof-cash-out">${esc(money(items.reduce((sum, item) => sum + item.remaining, 0)))}</td><td colspan="2"></td></tr></tfoot></table>` : noItems}</div>
      <div class="hof-plan-section"><h4>Hareketler <span data-entry-count>${entryRowsAll.length}</span></h4>${planEntries.length ? chips(ENTRY_FILTERS, entryRowsAll, view.entryFilter, "data-entry-filter") : ""}</div>
      <div class="hof-cash-list hof-plans-entries">${entries.length || returnRows.length ? `<table class="hof-table hof-cash-table"><thead><tr><th>Tarih</th><th>İşlem</th><th class="num">Tahsilat</th><th class="num">Ödeme</th><th></th></tr></thead><tbody>${entries.map(entryRow).join("")}${returnRows.map(returnRow).join("")}</tbody><tfoot><tr><td></td><td>Toplam</td><td class="num hof-cash-in">${esc(money(sums.in))}</td><td class="num hof-cash-out">${esc(money(sums.out))}</td><td></td></tr></tfoot></table>` : planEntries.length ? '<p class="hof-empty">Bu süzgeçte hareket yok.</p>' : t.paid > 0.005 ? `<p class="hof-empty" data-plan-no-entries="account">Bu karta henüz hareket girilmedi. Tahsil Edilen ${esc(money(t.paid))}, carinin karta bağlanmadan girilen tahsilatlarından gelir; o hareketler cari kartında görünür.</p>` : '<p class="hof-empty">Henüz hareket yok. Tahsilat girildiğinde burada ve Kasa’da görünür; her tahsilatın makbuzu PDF olarak alınır.</p>'}</div>
      <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-act="back">Listeye Dön</button><button type="button" class="hof-button" data-close>Kapat</button></div>`);
  }

  // ---------- Formlar ----------
  // Grup alanları (taksit kartı ve cari aynı grupları kullanır; v2.0.6'da genelleşti).
  const groupFieldsFor = (groups, plan = {}) => {
    const subgroups = plan.groupId ? groups.find(item => item.id === plan.groupId)?.subgroups || [] : [];
    return [
      { name: "groupId", label: "Grup", type: "select", value: plan.groupId || "", options: [{ value: "", label: "— Grupsuz —" }, ...groups.map(item => ({ value: item.id, label: item.name })), { value: "\u0001yeni", label: "+ Yeni Grup Yaz…" }], help: "Ör. servis plakası, site adı, sınıf. Gruplar penceresinden de yönetilir." },
      { name: "groupName", label: "Yeni Grup Adı", placeholder: "Ör. 42 C 1070", maxlength: 80 },
      { name: "subgroupId", label: "Alt Grup", type: "select", value: plan.subgroupId || "", options: [{ value: "", label: "— Yok —" }, ...subgroups.map(item => ({ value: item.id, label: item.name })), { value: "\u0001yeni", label: "+ Yeni Alt Grup Yaz…" }], help: "Ör. güzergâh, blok, şube." },
      { name: "subgroupName", label: "Yeni Alt Grup Adı", placeholder: "Ör. 15 Temmuz", maxlength: 80 },
    ];
  };
  // Kaydın kendi grubu ve alt grubu listede yoksa (Taksitler yetkisi olmayan kullanıcı, okunamayan ya da eskimiş liste) seçenek olarak kalır; yoksa Kaydet grubu sessizce siliyordu.
  const withOwnGroup = (groups, owner) => {
    if (!owner?.groupId || !owner.groupName) return groups;
    const listed = groups.find(item => item.id === owner.groupId);
    const own = listed || { id: owner.groupId, name: owner.groupName, subgroups: [] };
    const missing = owner.subgroupId && owner.subgroupName && !own.subgroups.some(item => item.id === owner.subgroupId);
    if (listed && !missing) return groups;
    const full = missing ? { ...own, subgroups: [...own.subgroups, { id: owner.subgroupId, name: owner.subgroupName }] } : own;
    return listed ? groups.map(item => (item === listed ? full : item)) : [...groups, full];
  };
  // Grup seçimi değişince alt grup listesi yenilenir; "Yeni … yaz" seçilince ad kutusu görünür.
  const wireGroupFields = (dialog, groups) => {
    const groupSelect = dialog.querySelector('select[name="groupId"]');
    const subSelect = dialog.querySelector('select[name="subgroupId"]');
    const groupName = dialog.querySelector('input[name="groupName"]').closest(".hof-field");
    const subName = dialog.querySelector('input[name="subgroupName"]').closest(".hof-field");
    // Grup boşaltılıp ya da değiştirilip aynı grup yeniden seçilince alt grubu geri gelir (önceden boş kalıyor, Kaydet alt grubu siliyordu).
    const chosen = new Map();
    let shown = groupSelect.value;
    const sync = () => {
      if (shown) chosen.set(shown, subSelect.value);
      shown = groupSelect.value;
      groupName.hidden = groupSelect.value !== "\u0001yeni";
      const group = groups.find(item => item.id === groupSelect.value);
      const subs = group ? group.subgroups : [];
      const current = chosen.get(shown) ?? subSelect.value;
      subSelect.innerHTML = `<option value="">— Yok —</option>${subs.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join("")}<option value="\u0001yeni">+ Yeni Alt Grup Yaz…</option>`;
      subSelect.value = [...subSelect.options].some(option => option.value === current) ? current : "";
      subSelect.disabled = !groupSelect.value;
      subName.hidden = subSelect.value !== "\u0001yeni";
    };
    groupSelect.addEventListener("change", sync);
    subSelect.addEventListener("change", () => (subName.hidden = subSelect.value !== "\u0001yeni"));
    sync();
  };
  const groupBody = data => ({
    groupId: data.groupId === "\u0001yeni" ? "" : data.groupId,
    groupName: data.groupId === "\u0001yeni" ? data.groupName : "",
    subgroupId: data.subgroupId === "\u0001yeni" ? "" : data.subgroupId,
    subgroupName: data.subgroupId === "\u0001yeni" ? data.subgroupName : "",
  });

  // preset (v2.0.6): kişinin kartından "taksit planı oluştur" ile gelince kayıt bağı, ad ve telefon hazır gelir.
  function editPlan(plan, preset = null) {
    const link = { caseKey: plan?.caseKey || preset?.caseKey || "", caseSource: plan?.caseSource || preset?.caseSource || "", caseTitle: plan?.caseTitle || preset?.caseTitle || "" };
    const groups = withOwnGroup(view.groups, plan);
    // Cari (v2.0.6): kart bir cariye aittir. Seçilmezse kart açılırken bu ad ve telefonla yeni cari açılır.
    const owner = { id: plan?.accountId || preset?.accountId || "", name: plan?.accountName || preset?.accountName || "" };
    // Borcun kaynağı alanı yalnız borcu olan cari seçiliyken görünür; mevcut borç seçilince tutar borçla dolar.
    let lastAccount = null;
    let autoTotal = Number(preset?.balance) > 0.005 ? amountText(preset.balance) : ""; // kutuyu programın doldurduğu tutar: kullanıcı değiştirdiyse dokunulmaz
    // S-258-8 = A: Mevcut Borç kartının tarihi carinin kayıt tarihi (kişi bir kez kaydolur); Yeni Borç kartınınki borcun günü — bugün, ilk vade geçmişteyse o gün. Kullanıcının yazdığı tarihe dokunulmaz.
    const syncDay = () => {
      const form = document.querySelector(".hof-modal-backdrop.is-visible:last-of-type form") || document;
      const day = form.querySelector('input[name="registeredOn"]');
      if (plan || !day) return;
      const covers = form.querySelector('select[name="source"]')?.value === "balance";
      const first = form.querySelector('input[name="firstDue"]')?.value || "";
      if (!day.dataset.touched) day.value = covers ? lastAccount?.registeredOn || preset?.registeredOn || todayIso() : first >= "2000" && first < todayIso() ? first : todayIso();
      const field = day.closest(".hof-field");
      field.querySelector("span").firstChild.textContent = covers ? "Kayıt Tarihi " : "Borç Tarihi ";
      field.querySelector("small").textContent = covers ? "Kişinin kayıt tarihi (cari kartındakiyle aynı)." : "Borç carinin hesabına bu tarihte yazılır.";
    };
    const syncSource = (account, byUser = false) => {
      applySource(account, byUser);
      syncDay();
    };
    const applySource = (account, byUser) => {
      lastAccount = account;
      const form = document.querySelector(".hof-modal-backdrop.is-visible:last-of-type form") || document;
      const select = form.querySelector('select[name="source"]');
      if (!select) return;
      const field = select.closest(".hof-field");
      const balance = Number(account?.balance) || 0;
      field.hidden = !(balance > 0.005);
      if (!(balance > 0.005)) {
        select.value = "new";
        return;
      }
      if (!byUser) select.value = "balance";
      const help = field.querySelector("small") || field.appendChild(HOF.el("small", {}));
      const total = form.querySelector('input[name="total"]');
      const fill = (free, way = "") => {
        const covered = Math.round((balance - free) * 100) / 100;
        help.textContent =
          select.value !== "balance"
            ? "Kart tutarı carinin borcuna eklenir (bu kartla yapılan yeni satış ya da hizmet)."
            : free <= 0.005
              ? `Carinin borcu ${money(balance)}; tamamı zaten taksit kartlarında. Yeni satış ya da hizmet için “Yeni Borç” seçin.${way && ` ${way}`}`
              : covered > 0.005
                ? `Carinin borcu ${money(balance)}; ${money(covered)} kısmı zaten taksit kartlarında. Bu kart en çok ${money(free)} tutarı vadelere böler; carinin defterine ikinci kez borç yazılmaz.`
                : `Carinin borcu ${money(balance)}. Kart bu borcu vadelere böler; carinin defterine ikinci kez borç yazılmaz.`;
      };
      fill(balance);
      if (select.value !== "balance" || !total) return;
      if (byUser || !total.value.trim() || total.value === autoTotal) total.value = autoTotal = amountText(balance);
      if (!account.id) return;
      // Sınır kaydedince değil burada söylenir: tutar taksitlendirilebilecek borçla dolar (kullanıcı bu arada yazdıysa dokunulmaz). Okunamazsa bugünkü gibi — denetim sunucudadır.
      HOF.api(`/api/workspace/plans/taksitlendirilebilir?account=${encodeURIComponent(account.id)}`)
        .then(({ free, way }) => {
          if (lastAccount !== account || select.value !== "balance") return;
          fill(free, way);
          if (total.value === autoTotal) total.value = autoTotal = free > 0.005 ? amountText(free) : "";
        })
        .catch(() => {});
    };
    HOF.formModal({
      title: plan ? "Kartı Düzenle" : "Yeni Taksit Kartı",
      eyebrow: "TAKSİTLER",
      size: "wide",
      intro: plan ? "" : "Önce kişi ve toplam tutar kaydedilir. Taksitler istenirse sonra kartın üstünden dağıtılır ya da tek tek girilir.",
      fields: [
        { name: "name", label: "Ad Soyad / Kurum", required: true, maxlength: 160, value: plan?.name || preset?.name || "", autofocus: !preset },
        { name: "refNo", label: "Sıra No", maxlength: 30, value: plan?.refNo || "", placeholder: plan ? "" : "Boş bırakılırsa sıradaki numara", help: plan ? "" : "Listede ilk kolon ve varsayılan sıralama." },
        { name: "registeredOn", label: plan?.coversBalance ? "Kayıt Tarihi" : "Borç Tarihi", type: "date", required: true, max: "today", value: plan?.registeredOn || preset?.registeredOn || todayIso(), help: plan?.coversBalance ? "Kişinin kayıt tarihi (cari kartındakiyle aynı)." : "Borç carinin hesabına bu tarihte yazılır." },
        { name: "phone", label: "Telefon", type: "tel", inputmode: "tel", maxlength: 60, value: plan?.phone || preset?.phone || "", placeholder: "05xx xxx xx xx" },
        // v2.0.13: carinin borcu varsa kart ya o borcu taksitlendirir (ikinci kez borç yazmaz) ya da yeni borç açar.
        // Markette "veresiye sat → taksitlendir" akışı artık alacağı ikiye katlamaz.
        ...(plan
          ? []
          : [{ name: "source", label: "Borcun Kaynağı", type: "select", value: Number(preset?.balance) > 0.005 ? "balance" : "new", options: [{ value: "balance", label: "Carinin Mevcut Borcu (veresiye satış, açılış)" }, { value: "new", label: "Yeni Borç (bu kartla borçlanır)" }], help: "" }]),
        // v2.0.23: faturanın kartının tutarı faturadan gelir (sunucu da değiştirmez); fatura Düzenle ya da iadeyle değişir.
        { name: "total", label: "Toplam Tutar (₺)", required: true, inputmode: "decimal", value: plan ? amountText(plan.total) : Number(preset?.balance) > 0.005 ? amountText(preset.balance) : "", placeholder: "Örn. 12.000,00", autofocus: Boolean(preset), ...(plan?.invoiceId ? { readonly: true, help: `Tutar ${plan.invoiceNumber ? `${plan.invoiceNumber} faturasından` : "faturadan"} gelir; değiştirmek için faturada Düzenle'yi ya da iade faturasını kullanın.` } : {}) },
        // v2.0.12: taksit bilgileri tutarın hemen altında; Taksit Sayısı ile İlk Vade yan yana (müşteri: "ilk vade aşağıda kalıyor").
        ...(plan
          ? []
          : [
              { name: "items", label: "Taksitler", type: "select", value: "auto", options: [{ value: "auto", label: "Toplamı eşit taksitlere böl (sayı ve ilk vade)" }, { value: "manual", label: "Elle gireceğim (kart açılınca tek tek)" }, { value: "none", label: "Şimdilik yok" }], help: "Elle girişte her taksitin vadesi ve tutarı sizin yazdığınız gibi olur." },
              { name: "count", label: "Taksit Sayısı", inputmode: "numeric", value: "" },
              { name: "firstDue", label: "İlk Vade", type: "date", value: "" },
            ]),
        ...groupFieldsFor(groups, plan || { groupId: preset?.groupId || "", subgroupId: preset?.subgroupId || "" }),
        { name: "note", label: "Bilgi Notu", type: "textarea", rows: 3, maxlength: 1000, value: plan?.note || "", placeholder: "Adres, okul, sınıf, özel durum…" },
      ],
      submitLabel: plan ? "Kaydet" : "Kartı Aç",
      onOpen: dialog => {
        dialog.classList.add("hof-plan-form");
        const dayInput = dialog.querySelector('input[name="registeredOn"]');
        dayInput?.addEventListener("input", () => (dayInput.dataset.touched = "1"));
        const picker = HOF.el("div", { class: "hof-field hof-case-picker" }, pickerHtml(link));
        dialog.querySelector('input[name="name"]').closest(".hof-field").after(picker);
        wirePicker(picker);
        const accountField = HOF.accounts?.picker?.({
          value: owner,
          label: "Cari",
          help: owner.id ? "Kart bu cariye ait; taksitleri ve tahsilatları carinin defterinde görünür." : "Kişinin carisi varsa seçin. Seçmezseniz aynı ad ve telefonlu cari varsa o kullanılır, yoksa bu adla yeni cari açılır.",
          onPick: account => {
            const form = dialog.querySelector("form");
            const name = form.querySelector('input[name="name"]');
            const phone = form.querySelector('input[name="phone"]');
            if (account && !name.value.trim()) name.value = account.name;
            if (account && !phone.value.trim()) phone.value = account.phone || "";
            // Cari bir gruptaysa ve formda grup seçilmediyse kart carinin grubuna açılır.
            const group = form.querySelector('select[name="groupId"]');
            if (account?.groupId && group && !group.value && [...group.options].some(option => option.value === account.groupId)) {
              group.value = account.groupId;
              group.dispatchEvent(new Event("change", { bubbles: true }));
              const sub = form.querySelector('select[name="subgroupId"]');
              if (account.subgroupId && sub && [...sub.options].some(option => option.value === account.subgroupId)) sub.value = account.subgroupId;
            }
            // Cari kayda bağlıysa kart da o kayda bağlanır.
            if (account?.caseKey && !form.querySelector('input[name="caseKey"]').value) {
              form.querySelector('input[name="caseKey"]').value = account.caseKey;
              form.querySelector('input[name="caseSource"]').value = account.caseSource || "";
              form.querySelector('input[name="caseTitle"]').value = account.caseTitle || account.name;
              const box = form.querySelector(".hof-case-picker:not(.hof-acc-picker)");
              box?.classList.add("is-linked");
              const unlink = box?.querySelector("[data-unlink]");
              if (unlink) unlink.hidden = false;
            }
            suggestedAccount = "";
            syncSource(account);
          },
        });
        if (accountField) dialog.querySelector('input[name="name"]').closest(".hof-field").before(accountField);
        // v2.0.7: ad yazılınca aynı adlı tek cari varsa öneri olarak seçilir (× ile kaldırılır); iki aynı ad varsa seçilmez.
        let suggestedAccount = "";
        if (accountField && !owner.id) {
          const nameInput = dialog.querySelector('input[name="name"]');
          const hiddenId = accountField.querySelector('input[name="accountId"]');
          const note = accountField.querySelector("small");
          let timer = 0;
          const suggest = () => {
            clearTimeout(timer);
            if (hiddenId.value && hiddenId.value !== suggestedAccount) return;
            const wanted = HOF.normalize(nameInput.value);
            timer = setTimeout(async () => {
              let hits = [];
              try {
                hits = wanted ? (await HOF.api(`/api/workspace/accounts/search?q=${encodeURIComponent(nameInput.value.trim())}`)).filter(item => HOF.normalize(item.name) === wanted) : [];
              } catch {
                hits = [];
              }
              if (HOF.normalize(nameInput.value) !== wanted) return;
              if (hits.length === 1) {
                suggestedAccount = hits[0].id;
                accountField.setAccount(hits[0]);
                note.textContent = "Aynı adlı cari bulundu ve seçildi; kart bu cariye açılır. Başka kişiyse × ile kaldırın.";
              } else if (suggestedAccount) {
                suggestedAccount = "";
                accountField.setAccount(null);
                note.textContent = hits.length > 1 ? "Aynı adlı birden fazla cari var; doğru olanı seçin." : "Kişinin carisi varsa seçin. Seçmezseniz aynı ad ve telefonlu cari varsa o kullanılır, yoksa bu adla yeni cari açılır.";
              } else if (hits.length > 1) note.textContent = "Aynı adlı birden fazla cari var; doğru olanı seçin.";
            }, 220);
          };
          nameInput.addEventListener("input", suggest);
          if (nameInput.value.trim()) suggest();
        }
        wireGroupFields(dialog, groups);
        syncSource(owner.id ? { id: owner.id, balance: preset?.balance } : null);
        dialog.querySelector('select[name="source"]')?.addEventListener("change", () => syncSource(lastAccount, true));
        dialog.querySelector('input[name="firstDue"]')?.addEventListener("change", syncDay);
        const items = dialog.querySelector('select[name="items"]');
        if (items) {
          const count = dialog.querySelector('input[name="count"]').closest(".hof-field");
          const first = dialog.querySelector('input[name="firstDue"]').closest(".hof-field");
          const sync = () => {
            count.hidden = items.value !== "auto";
            first.hidden = items.value !== "auto";
          };
          items.addEventListener("change", sync);
          sync();
        }
      },
      onSubmit: async data => {
        const payload = { name: data.name, refNo: data.refNo, registeredOn: data.registeredOn, phone: data.phone, total: data.total, note: data.note, caseKey: data.caseKey || "", caseSource: data.caseSource || "", caseTitle: data.caseKey ? data.caseTitle : "", ...(data.accountId !== undefined ? { accountId: data.accountId } : {}), ...groupBody(data) };
        if (!plan && data.source === "balance") payload.coversBalance = true;
        if (!plan && data.items === "auto") {
          if (!(Number(data.count) > 0)) throw new Error("Eşit bölmek için taksit sayısını yazın.");
          if (!data.firstDue) throw new Error("Eşit bölmek için ilk vadeyi seçin.");
          Object.assign(payload, { mode: "auto", count: data.count, firstDue: data.firstDue });
        }
        // 2.5.0 BİRLEŞİK TUR 3 (3a; iyimser kilit, sunucu lib/row-version.mjs): düzenlemede formun AÇILDIĞI andaki kartın sürümü (updatedAt). Arada başka biri kartı
        // değiştirdiyse 409 plan-stale: formdaki eski tutar / ad öbür kişinin düzeltmesini sessizce ezmez. İleti formda kalır, kart yenilenir; form kendiliğinden
        // yeniden göndermez.
        if (plan) payload.updatedAt = plan.updatedAt || "";
        const lower = plan ? await askLower(plan, data.total) : null;
        if (lower?.discount) payload.total = amountText(plan.total);
        let result;
        try {
          result = plan ? await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}`, { method: "PUT", body: payload }) : await HOF.api("/api/workspace/plans", { method: "POST", body: payload });
        } catch (error) {
          if (plan && ((error?.status === 409 && error?.data?.code === "plan-stale") || error?.status === 404) && modal) loadPlan(plan.id, { quiet: true }).catch(() => null);
          throw error;
        }
        if (lower?.discount) result = await sendDiscount(plan, lower);
        // Kartları görmeyen (yalnız Taksit Yönetimi) açtığı kartın penceresini de görmez.
        if (!HOF.can("plans.view")) {
          HOF.emit("plans-changed", { planId: result.id, caseKey: "" });
          return HOF.toast("Taksit kartı açıldı.", { type: "success" });
        }
        await loadGroups();
        HOF.toast(plan ? "Kart güncellendi." : data.items === "manual" ? "Taksit kartı açıldı; şimdi taksitleri tek tek girin." : "Taksit kartı açıldı.", { type: "success" });
        view.planId = result.id;
        view.mode = "card";
        applyPlan(result);
        // Elle giriş: kart açılır açılmaz ilk taksit formu gelir; sonrakiler "+ Taksit" ile.
        if (!plan && data.items === "manual") setTimeout(() => editItem(result, null), 250);
      },
    });
  }

  function distributePlan(plan) {
    const hasEntries = plan.entries.length > 0;
    const advance = plan.totals.advance || 0;
    HOF.formModal({
      title: "Otomatik Dağıt",
      eyebrow: plan.name,
      intro: `${advance > 0.005 ? `Avansla ödenen ${esc(money(advance))} düşülür; kalan ${esc(money(plan.total - advance))}` : "Toplam tutar"} eşit taksitlere bölünür; her ay aynı gün, kuruş farkı son taksitte.${plan.items.length ? " <b>Mevcut taksitler silinir</b>; girilen tahsilatlar yeni taksitlere en eski vadeden başlayarak sayılır." : ""}`,
      fields: [
        { name: "total", label: "Toplam Tutar (₺)", required: true, inputmode: "decimal", value: amountText(plan.total), ...(plan.invoiceId ? { readonly: true, help: `Tutar ${plan.invoiceNumber ? `${plan.invoiceNumber} faturasından` : "faturadan"} gelir; burada taksit sayısı ve vadeler değişir.` } : {}) },
        { name: "count", label: "Taksit Sayısı", required: true, inputmode: "numeric", value: plan.items.length ? String(plan.items.length) : "", placeholder: "Örn. 9", autofocus: true },
        { name: "firstDue", label: "İlk Vade", type: "date", required: true, value: plan.items[0]?.dueDate || todayIso() },
        { name: "everyMonths", label: "Taksit Aralığı", type: "select", value: "1", options: [{ value: "1", label: "Her Ay" }, { value: "2", label: "2 Ayda Bir" }, { value: "3", label: "3 Ayda Bir" }, { value: "6", label: "6 Ayda Bir" }, { value: "12", label: "Yılda Bir" }] },
      ],
      submitLabel: plan.items.length ? "Taksitleri Yeniden Kur" : "Taksitleri Kur",
      onSubmit: async data => {
        const lower = await askLower(plan, data.total);
        let result = await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}/distribute`, { method: "POST", body: lower?.discount ? { ...data, total: amountText(plan.total) } : data });
        if (lower?.discount) result = await sendDiscount(plan, lower);
        HOF.toast(`${result.items.length} taksit kuruldu.${hasEntries ? " Tahsilatlar yeniden eşlendi." : ""}`, { type: "success" });
        applyPlan(result);
      },
    });
  }

  // ---------- İndirim (S-258-7 = A) ----------
  // Kartın Toplam'ı değişmez; indirim müşterinin borcundan ve kalan taksitlerden düşer. Düzenle'de ya da Otomatik Dağıt'ta Toplam düşürülünce aynı pencere nedenini sorarak açılır.
  const parseTl = value => Number(String(value || "").replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")) || 0;
  const centsOf = value => Math.round(value * 100);
  function discountPreview(plan, amount, spread) {
    const open = plan.items.filter(item => item.remaining > 0.005).map(item => centsOf(item.remaining));
    const sum = centsOf(plan.totals.remaining);
    const take = centsOf(amount);
    if (!(take > 0) || !open.length) return "";
    if (take > sum) return `İndirim kartın kalanından (${money(plan.totals.remaining)}) büyük olamaz.`;
    const after = `Kalan ${money((sum - take) / 100)} olur.`;
    if (spread === "last") return open.at(-1) >= take ? `Son taksit ${money((open.at(-1) - take) / 100)} olur. ${after}` : `Son taksitlerden sırayla düşer. ${after}`;
    const each = Math.floor(take / open.length);
    return open.every(left => left === open[0]) && take % open.length === 0 ? `${open.length} taksit, her biri ${money((open[0] - each) / 100)}. ${after}` : `${open.length} taksitin her birinden ${money(each / 100)} düşer, kuruş farkı son taksitte. ${after}`;
  }
  /** Dönüş: { amount, spread, requestId, discount: true } · { discount: false } (tutar yanlış yazılmış) · null (vazgeçildi). lower: düşürülen tutar (Düzenle, Otomatik Dağıt). */
  const askDiscount = (plan, { lower = 0, onSubmit = null } = {}) =>
    new Promise(resolve => {
      let answer = null;
      const requestId = HOF.requestId();
      HOF.formModal({
        title: "Taksit İndirimi",
        eyebrow: plan.name,
        intro: `Kartın kalanı ${esc(money(plan.totals.remaining))}. Kartın Toplam Tutar'ı değişmez; indirim müşterinin borcundan da düşer, ayrıca Alacak Yaz girmeyin.${plan.invoiceId ? " Faturanın tutarı ve KDV'si değişmez." : ""}`,
        fields: [
          ...(lower ? [{ name: "reason", label: "Tutar Neden Düşüyor?", type: "select", value: "discount", options: [{ value: "discount", label: "İndirim Yaptım" }, { value: "typo", label: "Tutarı Yanlış Yazmıştım" }], help: " " }] : []),
          { name: "amount", label: "İndirim Tutarı (₺)", required: true, inputmode: "decimal", value: lower ? amountText(lower) : "", autofocus: !lower, ...(lower ? { readonly: true } : {}) },
          { name: "spread", label: "Taksitlere Dağıtım", type: "select", value: "equal", options: [{ value: "equal", label: "Kalan Taksitlere Eşit Böl" }, { value: "last", label: "Son Taksitten Düş" }], help: " " },
        ],
        submitLabel: lower ? "Kaydet" : "İndirimi Kaydet",
        onOpen: dialog => {
          const field = name => dialog.querySelector(`[name="${name}"]`);
          const sync = () => {
            const typo = field("reason")?.value === "typo";
            for (const name of ["amount", "spread"]) field(name).closest(".hof-field").hidden = typo;
            field("spread").closest(".hof-field").querySelector("small").textContent = discountPreview(plan, parseTl(field("amount").value), field("spread").value);
            if (lower) field("reason").closest(".hof-field").querySelector("small").textContent = !typo ? "" : plan.coversBalance ? "Müşterinin borcu değişmez; kartın dışında kalan kısım borcunda durur. Borç yanlış yazıldıysa cari kartındaki borç satırını düzeltin, kart kendiliğinden küçülür." : "Kartın Toplam'ı ve müşterinin borcu yeni tutara iner; taksitleri sonra Otomatik Dağıt ile yeniden kurun.";
          };
          for (const node of dialog.querySelectorAll("input, select")) node.addEventListener("input", sync);
          sync();
        },
        onSubmit: async data => {
          const typo = data.reason === "typo";
          if (!typo && !(parseTl(data.amount) > 0)) throw new Error("İndirim tutarı sıfırdan büyük olmalı.");
          const chosen = typo ? { discount: false } : { discount: true, amount: data.amount, spread: data.spread, requestId };
          await onSubmit?.(chosen);
          answer = chosen;
        },
        onClose: () => resolve(answer),
      });
    });
  async function sendDiscount(plan, { amount, spread, requestId }) {
    const send = flags => HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}/discount`, { method: "POST", body: { amount, spread, remaining: plan.totals.remaining, ...flags }, requestId });
    let result;
    try {
      result = await send({});
    } catch (error) {
      if (error?.data?.code === "plan-stale" && modal) loadPlan(plan.id, { quiet: true }).catch(() => null);
      if (error?.data?.code !== "credit-over-write-off") throw error;
      const go = await HOF.confirm({ title: "Değersiz Alacak Var", message: error.message, confirmLabel: "Yine de Kaydet", cancelLabel: "Vazgeç" });
      if (!go) throw new HOF.ApiError("Kaydedilmedi.", 409, { code: "credit-over-write-off-cancelled" });
      result = await send({ writeOffOk: true });
    }
    HOF.toast(`${amountText(parseTl(amount))} TL indirim yazıldı. Kalan ${amountText(result.totals.remaining)} TL.`, { type: "success" });
    return result;
  }
  const discountPlan = plan => {
    if (plan.coversBalance && !plan.invoiceId && plan.totals.unplanned > 0.005) return HOF.toast(`Kartın ${money(plan.totals.unplanned)} tutarı daha taksitlere bölünmemiş. Önce Otomatik Dağıt ya da + Taksit ile bölün, sonra indirimi yazın.`, { type: "warning", timeout: 8000 });
    return askDiscount(plan, { onSubmit: async chosen => applyPlan(await sendDiscount(plan, chosen)) });
  };
  // Toplam düşürüldüyse nedeni sorulur; vazgeçilirse hiçbir şey kaydedilmez. İndirim yazılamayacak kartta (carisiz, kapalı, yetki yok) bugünkü gibi sorulmaz.
  async function askLower(plan, total) {
    const lower = Math.round((plan.total - parseTl(total)) * 100) / 100;
    if (!(lower > 0.005) || !(parseTl(total) > 0) || !canDiscount(plan)) return null;
    const answer = await askDiscount(plan, { lower });
    if (!answer) throw new HOF.ApiError("Kaydedilmedi.", 409, { code: "discount-cancelled" });
    return answer;
  }

  function editItem(plan, item) {
    HOF.formModal({
      title: item ? `${item.no}. taksiti düzelt` : "Taksit Ekle",
      eyebrow: plan.name,
      fields: [
        // Kapatılmış kartta (Borçta Kalsın) liste kapanış gününü gösterir (dueDate); düzeltilen, taksitin kendi vadesidir (planDueDate).
        { name: "dueDate", label: "Vade", type: "date", required: true, value: item?.planDueDate || item?.dueDate || (plan.items.length ? nextMonth(plan.items.at(-1).dueDate) : todayIso()) },
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", value: item ? amountText(item.amount) : "", autofocus: true },
        { name: "note", label: "Açıklama", maxlength: 200, value: item?.note || "", placeholder: "İsteğe bağlı (ör. servis farkı)" },
      ],
      submitLabel: item ? "Kaydet" : "Taksiti Ekle",
      onSubmit: async data => {
        const url = `/api/workspace/plans/${encodeURIComponent(plan.id)}/items${item ? `/${encodeURIComponent(item.id)}` : ""}`;
        // 2.5.0 BİRLEŞİK TUR 3 (YAN-B; iyimser kilit, sunucu lib/row-version.mjs): düzeltmede formun AÇILDIĞI andaki taksitin sürümü (updatedAt). Arada başka biri
        // taksiti düzelttiyse 409 plan-item-stale: formdaki eski tutar / vade öbür kişinin düzeltmesini sessizce ezmez. İleti formda kalır, kart yenilenir; form
        // kendiliğinden yeniden göndermez.
        let result;
        try {
          result = await HOF.api(url, { method: item ? "PUT" : "POST", body: item ? { ...data, updatedAt: item.updatedAt || "" } : data });
        } catch (error) {
          if (item && ((error?.status === 409 && error?.data?.code === "plan-item-stale") || error?.status === 404) && modal) loadPlan(plan.id, { quiet: true }).catch(() => null);
          throw error;
        }
        HOF.toast(item ? "Taksit düzeltildi." : "Taksit eklendi.", { type: "success" });
        applyPlan(result);
      },
    });
  }
  const nextMonth = iso => {
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(Date.UTC(y, m, 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(Math.min(d, last))}`;
  };

  // kind: "in" (tahsilat) | "out" (ödeme/iade). item: taksite bağlı tahsilat. entry: düzeltme.
  function editEntry(plan, { kind = "in", item = null, entry = null, amount = null } = {}) {
    const incoming = (entry?.kind || kind) === "in";
    // 2.5.0 Ç5-B kapanış düzeltmesi (S129 = A + dar kontrol DÜŞÜK-4): kart penceresinin göstergeleri ve satırın Ödenen / Kalan'ı Tek Yükümlülük Kuyruğu'ndan
    // (plan.totals.paid / remaining, item.paid / remaining); bu formun sınırı, sorusu, önerisi ve "Hangi Taksite" listesi kartın KENDİ hesabından (S118 = B — sunucunun
    // sınırıyla aynı sayı: plan.totals.ownRemaining, item.ownRemaining, plan.ownNext). Carinin avansıyla kapalı görünen ama kartın kendi hesabında açık taksit seçilebilir.
    // 2.5.3 G1b — açık nokta (a): sunucunun tahsilat sınırı (plan.collectLeft — routes/plans.mjs roomOf; yalnız sınırın kartın kendi hesabından ayrılabildiği kartlarda) varsa formun
    // sınırı, sorusu ve önerisi onu okur: içine aldığı faturaya kilit varken iadesi yazılmış Mevcut Borç kartında görünen Kalan (ör. 600; kartın kendi kalanı 900 önerilip sunucu
    // reddediyordu). Yoksa kartın kendi kalanı (S118 = B — önceki gibi). Önerilen tutar ve listedeki taksit kalanı sınırı aşmaz.
    const ownLeft = row => row.ownRemaining ?? row.remaining;
    const ownTotalLeft = plan.collectLeft ?? plan.totals.ownRemaining ?? plan.totals.remaining ?? 0;
    const capLeft = value => Math.round(Math.max(0, Math.min(Number(value) || 0, ownTotalLeft)) * 100) / 100;
    const capText = value => (capLeft(value) > 0.005 ? amountText(capLeft(value)) : "");
    const openItems = plan.items.filter(row => ownLeft(row) > 0.005 || row.id === entry?.itemId);
    // 2.5.0 Ç5-B tur 2b-2 (S118 = B, KULLANICI KARARI 11.11 06:14 AYNEN: "taksit tahsilatında 'Kalanı Aşan Tutar' / 'Kart Ödendi' sınırı, sorusu ve formda ÖNERİLEN tutar kartın
    // KENDİ kalanından gelir … taksit satırlarındaki kuyruk kalanı 'cari avansı düşülmüş' gösterimi olarak kalır; forma tek satırlık bilgi notu eklenir"): önerilen tutar ve
    // sıradaki taksit kartın kendi hesabından (ownNext / ownRemaining — sunucu sınırıyla aynı sayı); kuyruk kalanı küçükse aradaki fark bilgi notunda.
    const ownNext = plan.ownNext || plan.next;
    const suggested = entry ? amountText(entry.amount) : amount ? capText(amount) : item ? capText(item.ownRemaining ?? item.remaining) : ownNext ? capText(ownNext.remaining) : "";
    const covered = incoming && !entry && Number.isFinite(plan.totals?.queueRemaining) ? Math.round((ownTotalLeft - plan.totals.queueRemaining) * 100) / 100 : 0;
    // Formda yazan taksit kalanının kuyrukta (satırda) kapalı görünen kısmı ve NEDENİ — "40 gün gecikti" ↔ satırda "Ödendi" çelişmesin (DÜŞÜK-4; G1c). 2.5.4 d4: açıklama
    // cümlesi ile "Hangi Taksite" listesi aynı yardımcıdan; ölçü formda GÖRÜNEN sayıdır (tahsilat sınırıyla kesilmiş kalan satırdakine eşitse — tek taksit 900, iade 300: ikisi de
    // 600 — neden yazılmaz: "600 (300 kadarı kapalı)" 300 kaldı diye okunurdu). Fark önce carinin avansı (satırın kuyrukta tahsil edileni − kartın kendi tahsilatı; kartın toplam avans payını aşmaz —
    // iade kart tahsilatını başka taksite kaydırınca satırda fark görünür ama avans yoktur), sonra satırın iade / değersizi, artanı carinin alacağı (alış netleşmesi, Alacak Yaz).
    const cents = value => Math.round(Math.max(0, value) * 100) / 100;
    const advanceOf = own => cents((Number(own.paid) || 0) - (Number(own.ownPaid ?? own.paid) || 0));
    const cardAdvance = advanceOf(plan.totals);
    const rowState = row => {
      const gap = cents(capLeft(ownLeft(row)) - row.remaining);
      if (!(gap > 0.005)) return "";
      const advance = Math.min(gap, cardAdvance, advanceOf(row));
      const returned = Math.min(cents(gap - advance), Number(row.returned) || 0);
      const credit = cents(gap - advance - returned) > 0.005;
      const byAccount = advance > 0.005 ? (credit ? "carinin avansı ve alacağıyla" : "carinin avansıyla") : credit ? "carinin alacağıyla" : "";
      const by = returned > 0.005 ? (byAccount ? `iade / değersiz${advance > 0.005 && credit ? "," : " ve"} ${byAccount}` : "iade / değersiz ile") : byAccount;
      return `${row.remaining <= 0.005 ? "" : `${money(gap)} kadarı `}${by} kapalı görünüyor`;
    };
    const nextRow = ownNext ? plan.items.find(row => row.id === ownNext.id) : null;
    const nextState = !ownNext ? "" : (nextRow && rowState(nextRow)) || dayLabel(ownNext.days);
    const itemLabel = row => {
      const state = rowState(row);
      return `${row.no}. taksit · ${HOF.formatDate(row.dueDate)} · kalan ${money(capLeft(ownLeft(row)))}${state ? ` (${state})` : ""}`;
    };
    // Not YALNIZ avansı söyler (2.5.4 d4): iade / değersiz ve alış netleşmesi de sınır ile kuyruk kalanını ayırır ama avans değildir.
    const coverAdvance = Math.min(covered, cardAdvance);
    const coverNote = coverAdvance > 0.005 ? `<p class="hof-inline-note" data-cover-note>Carinin avansı bu kartın ${esc(amountText(coverAdvance))} TL'sini kapatıyor.</p>` : "";
    // 2.5.7 (S-256-6; S118 = B, S-255-17 = A): kutudaki tutar kartın kendi kalanından gelir; alış ve Alacak Yaz ile kapalı kısım altında tek satırda söylenir, gösterilen Kalan'la birlikte.
    const [noteShare, buyShare] = [noteLeft(plan.totals || {}), Number(plan.totals?.nettedBuy) || 0];
    const creditShare = incoming && !entry ? Math.min(cents(noteShare + buyShare), cents(ownTotalLeft - (Number(plan.totals?.remaining) || 0))) : 0;
    const creditName = [buyShare > 0.005 ? "alış" : "", noteShare > 0.005 ? "Alacak Yaz" : ""].filter(Boolean).join(" ve ");
    const creditNote = creditShare > 0.005 ? `<p class="hof-inline-note" data-credit-note>Kartın ${esc(amountText(creditShare))} TL'si ${creditName} ile kapalı, kalan ${esc(amountText(plan.totals.remaining))} TL.</p>` : "";
    // v2.1.0 Aşama 8: istek kimliği form açılışında (aynı gönderim ikinci kez yazılmaz); Havale / EFT seçilince Banka Hesabı (tek hesapta gizli).
    const requestId = HOF.requestId();
    // K8 (2.3.0, plan §3.10/3): ödenmiş kartta yeni tahsilat 409 plan-paid, kalanı aşan tutar 409 plan-overpay; yönetici/uzman/muhasebe
    // "Fazlasını Avans Yaz" ile aynı istek kimliğiyle overpay:true gönderir; yetkisizde sunucunun yol gösteren metni formda kalır.
    const paidOff = incoming && !entry && plan.totals.total > 0.005 && ownTotalLeft <= 0.005;
    HOF.formModal({
      title: entry ? (incoming ? "Tahsilatı Düzelt" : "Ödemeyi Düzelt") : incoming ? "Tahsilat Gir" : "Ödeme / İade Gir",
      eyebrow: plan.name,
      intro: paidOff
        ? canManage()
          ? "Bu kart ödendi (kalan 0,00 ₺). Girilen tutar fazla tahsilat (avans) olarak karta ve cariye alacak yazılır; kaydederken onay sorulur."
          : "Bu kart ödendi (kalan 0,00 ₺); yeni tahsilat yazılmaz. Fazla alınan para için yöneticinize başvurun."
        : incoming
          ? `${covered > 0.005 ? "Kartın kendi tahsilatlarına göre kalanı" : "Kalan"} ${money(ownTotalLeft)}${ownNext ? ` · sıradaki ${ownNext.no}. taksit ${money(capLeft(ownNext.remaining))} (${nextState})` : ""}. Tutar seçilen yola (nakit kasa, banka, kredi kartı) tahsilat olarak düşer; kalanı aşan tutar kaydedilmez (yönetici avans yazabilir); çekle/senetle ödemede Çek / Senet Al’da “Taksite Say”ı seçin. Makbuz PDF’i hareketler listesinden alınır.`
          : "Müşteriye geri verilen ya da onun adına yapılan ödeme. Kasa’dan düşer ve kartın ödenen tutarını azaltır.",
      fields: [
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", value: suggested, autofocus: true },
        { name: "date", label: "Tarih", type: "date", required: true, max: "today", value: entry?.date || todayIso() },
        // v2.0.13: tahsilat / ödeme yolu (Nakit, Havale / EFT, Kredi Kartı). Çekle/senetle ödeme Çek / Senet Al'dan "Taksite Say" ile.
        HOF.methodField(entry?.method || "cash", { incoming }),
        ...(incoming ? [{ name: "itemId", label: "Hangi Taksite", type: "select", value: entry?.itemId || item?.id || "", options: [{ value: "", label: "En Eski Açık Taksite (önerilen)" }, ...openItems.map(row => ({ value: row.id, label: itemLabel(row) }))] }] : []),
        { name: "note", label: "Açıklama", maxlength: 300, value: entry?.note || "", placeholder: incoming ? "Ör. Ekim taksidi" : "Ne için", list: incoming ? [] : ["İade", "Fazla Alınan", "İndirim"] },
      ],
      submitLabel: entry ? "Kaydet" : incoming ? "Tahsilatı Kaydet" : "Ödemeyi Kaydet",
      extraHtml: coverNote + creditNote,
      onOpen: dialog => {
        // 2.7: seçicide bakiye (tahsilat giriş, geri ödeme çıkış; düzeltmede eski tutar bakiyede).
        // 2.2.0 (İz 3.2): kart yolu tahsilatta POS (taksit sayısı, provizyon, önizleme), geri ödemede POS İadesi (asıl işlem bu kartın POS satışı).
        const pos = { value: entry?.method === "card" ? entry.finRef || "" : "", row: entry ? `plan_entries:${entry.id}` : "", refund: !incoming, origin: { planId: plan.id } };
        // Kapalı kutu uzun nedeni sığdıramayınca keser; seçilenin tamamı üstüne gelince okunur (2.5.8, T1-37).
        const itemSelect = dialog.querySelector('select[name="itemId"]');
        const fullText = () => (itemSelect.title = itemSelect.selectedOptions?.[0]?.textContent.trim() || "");
        if (itemSelect) fullText(), itemSelect.addEventListener("change", fullText);
        if (!entry?.opening && HOF.bank?.attachPicker) HOF.bank.attachPicker(dialog.querySelector("form"), { methodName: "method", value: entry?.finRef || "", keepLabel: entry && entry.method === "bank" && !entry.finRef ? "Atanmamış (Eski Hareket)" : "", pos, direction: incoming ? "in" : "out", original: entry?.method === "bank" && entry.finRef ? { ref: entry.finRef, amount: entry.amount, date: entry.date } : null });
      },
      onSubmit: async data => {
        const url = `/api/workspace/plans/${encodeURIComponent(plan.id)}/entries${entry ? `/${encodeURIComponent(entry.id)}` : ""}`;
        const body = { ...data, kind: entry?.kind || kind };
        if (HOF.bank?.accountBody) HOF.bank.accountBody(body, data.method);
        else if (data.method !== "bank") delete body.bankAccountId;
        // K8: 409 plan-paid / plan-overpay → yetkili "Fazlasını Avans Yaz" derse overpay:true ile (istek kimliği aynı; bayrak içerik sayılmaz) yeniden
        // gönderilir ve Benzer İşlem / eksi bakiye soruları (withConfirms) sürer. Vazgeç ya da yetkisiz: sunucunun metni formda kalır.
        let overpay = false;
        // 2.5.0 BİRLEŞİK TUR 2 (iyimser kilit; sunucu lib/row-version.mjs): düzeltmede formun AÇILDIĞI andaki hareketin sürümü (updatedAt; hiç düzeltilmemişse
        // ""). Arada başka biri aynı hareketi düzelttiyse 409 plan-entry-stale: formdaki eski tutar öbür kişinin düzeltmesini sessizce ezmez.
        const version = entry ? { updatedAt: entry.updatedAt || "" } : {};
        const send = async flags => {
          try {
            return await HOF.api(url, { method: entry ? "PUT" : "POST", body: { ...body, ...flags, ...(overpay ? { overpay: true } : {}), ...version }, requestId });
          } catch (error) {
            const code = error?.data?.code;
            if ((code === "plan-paid" || code === "plan-overpay") && !overpay && canManage()) {
              const go = await HOF.confirm({ title: code === "plan-paid" ? "Kart Ödendi" : "Kalanı Aşan Tutar", message: error.message, confirmLabel: "Fazlasını Avans Yaz", cancelLabel: "Vazgeç" });
              if (!go) throw new HOF.ApiError(`Kaydedilmedi: ${code === "plan-paid" ? "kart ödendi" : "tutar kartın kalanını aşıyor"}. Kalan kadar yazın ya da fazlasını avans olarak kaydedin.`, 409, { code: `${code}-cancelled`, field: "amount" });
              overpay = true;
              return send(flags);
            }
            throw error;
          }
        };
        let result;
        try {
          result = HOF.bank?.withConfirms ? await HOF.bank.withConfirms(send) : await send({});
        } catch (error) {
          // Hareket bu arada düzeltildi (409) ya da silindi (404): kart güncel hâle yenilenir, sunucunun iletisi ("… kaydedilmedi …") formda görünür; form
          // kendiliğinden yeniden göndermez.
          if (entry && ((error?.status === 409 && error?.data?.code === "plan-entry-stale") || error?.status === 404) && modal) loadPlan(plan.id, { quiet: true }).catch(() => null);
          throw error;
        }
        if (result.replayed) {
          applyPlan(result);
          HOF.toast("Bu işlem zaten kaydedildi; ikinci kez yazılmadı.", { type: "info" });
          return;
        }
        HOF.toast(entry ? "Hareket düzeltildi." : incoming ? `Tahsilat kaydedildi. Kalan ${money(result.totals.remaining)}.` : "Ödeme kaydedildi.", {
          type: "success",
          action: !entry && incoming && result.entryId ? { label: "Makbuz", onClick: () => window.open(`/api/workspace/plans/${encodeURIComponent(plan.id)}/entries/${encodeURIComponent(result.entryId)}/makbuz.pdf`, "_blank", "noopener") } : undefined,
        });
        applyPlan(result);
        HOF.emit("payment-saved", { planId: plan.id, caseKey: result.caseKey || plan.caseKey || "" });
      },
    });
  }

  async function deleteEntry(plan, entry) {
    const ok = await HOF.confirm({ title: "Hareketi Sil", message: `${money(entry.amount)} tutarındaki ${entry.kind === "in" ? "tahsilat" : "ödeme"} silinecek; Kasa ve kart yeniden hesaplanır. ${HOF.trashHint()}`, confirmLabel: "Sil", danger: true });
    if (!ok) return;
    try {
      // Banka hesabına bağlı tahsilat silinince hesabın bakiyesi düşer: eksi bakiye sorusu (K7) "Yine de Kaydet" ile adrese eklenir.
      const path = `/api/workspace/plans/${encodeURIComponent(plan.id)}/entries/${encodeURIComponent(entry.id)}`;
      const send = flags => HOF.api(flags.negativeOk ? `${path}?negativeOk=1` : path, { method: "DELETE" });
      applyPlan(HOF.bank?.withConfirms ? await HOF.bank.withConfirms(send) : await send({}));
      HOF.toast("Hareket silindi.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    }
  }
  async function deleteItem(plan, item) {
    const ok = await HOF.confirm({ title: "Taksiti Sil", message: `${item.no}. taksit (${money(item.amount)}, vade ${HOF.formatDate(item.dueDate)}) silinecek. Ona bağlı tahsilatlar en eski açık taksite sayılır. ${HOF.trashHint()}`, confirmLabel: "Sil", danger: true });
    if (!ok) return;
    try {
      applyPlan(await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}/items/${encodeURIComponent(item.id)}`, { method: "DELETE" }));
    } catch (error) {
      HOF.toastError(error);
    }
  }
  async function deletePlan(plan) {
    // Yargıç K1 (plan §3.8): banka bağlı tahsilatı olan kart silinmez; neden kartta yazılı, düğme pasif (sunucu da 409 plan-bank-linked).
    if (plan.deleteBlock) return HOF.toast(plan.deleteBlock, { type: "error", timeout: 8000 });
    const ok = await HOF.confirm({ title: "Kartı Sil", message: `“${plan.name}” kartı taksitleri ve hareketleriyle silinecek; hareketleri Kasa’dan düşer. ${HOF.trashHint()}`, confirmLabel: "Kartı Sil", danger: true });
    if (!ok) return;
    try {
      await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}`, { method: "DELETE" });
      HOF.toast("Kart silindi.", { type: "success" });
      view.mode = "list";
      view.planId = "";
      renderList();
      await loadGroups();
      loadList();
      HOF.dues?.reloadSoon?.(300);
    } catch (error) {
      HOF.toastError(error);
    }
  }
  // 2.4.3 (uzman UX8): kalanı olan kart tek tıkla kapanıyordu (uyarılar susar, kalan istenmez); düğme pencerenin "Kapat"ıyla da aynı addaydı.
  // Kalan varken açıkça sorulur; kalansız (ödenmiş) kart sorusuz kapanır.
  // 2.5.0 Ç7b (YB-1): onaylanan kalan sunucuya gider (closeRemaining); kalan bu arada değiştiyse (409 plan-close-stale) pencere GÜNCEL kalanla yeniden sorar — eski onay kullanılmaz.
  // 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın", S205 = A): Kartı Kapat yalnız ödeme planını bitirir; kalan carinin borcunda kalır ve yarından itibaren gecikmiş sayılır (hatırlatma
  // gider); vazgeçmek ayrı ve görünür işlemdir (cari kartında Alacak Yaz). Pencere sonucu söyler.
  // debt: carinin bugünkü borcu. Kartın Kalan'ı taksitlere bölünmemiş tutarı da taşır; borçtan fazlaysa (ya da borç yoksa) pencere olmayan borcu "kalır" diye yazmaz, Alacak Yaz önermez
  // (uyan kullanıcı olmayan borcu bir daha düşerdi). null: okunamadı, Kalan borç sayılır.
  function closeMessage(plan, left, debt) {
    const reopen = "Gerekirse kart “Yeniden Aç” ile açılır.";
    if (!plan.accountId) return `Kalan ${money(left)} açıkken “${plan.name}” kartı kapatılsın mı? Ödeme planı biter; kalan tutar kartta açık kalır. ${reopen}`;
    const owed = debt === null ? left : Math.min(left, Math.max(0, debt));
    if (owed <= 0.004) return `“${plan.name}” kartı kapatılsın mı? Kartta Kalan ${money(left)} görünüyor ama carinin borcu yok: ödeme planı biter, borç kalmaz. Alacak Yaz girmeyin. ${reopen}`;
    const stays = owed < left - 0.004 ? `carinin borcu ${money(owed)} olarak kalır` : "kalan borç carinin borcunda kalır";
    return `Kalan ${money(left)} açıkken “${plan.name}” kartı kapatılsın mı? Ödeme planı biter; ${stays}, yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın. ${reopen}`;
  }
  async function closePlan(plan, retry = 0) {
    const left = Number(plan.totals?.remaining) || 0;
    const debt = left > 0.004 && plan.accountId ? await HOF.api(`/api/workspace/accounts/${encodeURIComponent(plan.accountId)}`).then(account => Number(account.totals?.balance ?? account.balance) || 0, () => null) : null;
    if (left > 0.004) {
      const go = await HOF.confirm({
        title: "Kartı Kapat",
        message: closeMessage(plan, left, debt),
        confirmLabel: "Kartı Kapat",
        danger: true,
      });
      if (!go) return;
    }
    try {
      applyPlan(await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}`, { method: "PUT", body: { status: "closed", closeRemaining: Math.round(left * 100) / 100 } }));
      HOF.toast(left > 0.004 && plan.accountId && (debt === null || debt > 0.004) ? "Kart kapatıldı; kalan borç carinin borcunda kalır." : "Kart kapatıldı.", { type: "success" });
    } catch (error) {
      if (error?.status === 409 && error?.data?.code === "plan-close-stale" && retry < 2) {
        HOF.toast(error.message || "Kartın kalanı değişti.", { type: "warning" });
        return closePlan({ ...plan, totals: { ...(plan.totals || {}), remaining: Number(error.data.remaining) || 0 } }, retry + 1);
      }
      HOF.toastError(error);
    }
  }
  async function setStatus(plan, status) {
    try {
      applyPlan(await HOF.api(`/api/workspace/plans/${encodeURIComponent(plan.id)}`, { method: "PUT", body: { status } }));
      HOF.toast(status === "closed" ? "Kart kapatıldı." : "Kart yeniden açıldı.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    }
  }

  // ---------- Gruplar ----------
  function openGroups() {
    const groupsModal = HOF.modal({
      title: "Gruplar ve Alt Gruplar",
      eyebrow: "TAKSİTLER",
      body: '<p class="hof-modal-text">Grup: servis plakası, site, sınıf gibi ana başlık. Alt grup: güzergâh, blok, şube. Kartlar gruba ve alt gruba göre süzülür.</p><div class="hof-groups" data-groups></div><form class="hof-groups-add" data-add-group><input type="text" name="name" maxlength="80" placeholder="Yeni grup adı (ör. 42 C 1070)" aria-label="Yeni grup adı" required><button type="submit" class="hof-button hof-button-small">+ Grup Ekle</button></form><div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>',
    });
    const render = () => {
      const host = groupsModal.dialog.querySelector("[data-groups]");
      host.innerHTML = view.groups.length
        ? view.groups.map(group => `<section class="hof-group"><header><b>${esc(group.name)}</b><small>${group.count} kart</small><span><button type="button" class="hof-mini" data-rename="${esc(group.id)}" title="Adı değiştir" aria-label="Adı değiştir">✎</button><button type="button" class="hof-mini hof-mini-danger" data-remove="${esc(group.id)}" title="Sil" aria-label="Sil">×</button></span></header>
            <ul>${group.subgroups.map(sub => `<li><span>${esc(sub.name)}</span><small>${sub.count} kart</small><span><button type="button" class="hof-mini" data-rename="${esc(sub.id)}" title="Adı değiştir" aria-label="Adı değiştir">✎</button><button type="button" class="hof-mini hof-mini-danger" data-remove="${esc(sub.id)}" title="Sil" aria-label="Sil">×</button></span></li>`).join("")}</ul>
            <form class="hof-groups-add" data-add-sub="${esc(group.id)}"><input type="text" name="name" maxlength="80" placeholder="Alt grup (ör. 15 Temmuz)" aria-label="Yeni alt grup adı" required><button type="submit" class="hof-button hof-button-small hof-button-ghost">+ Alt Grup</button></form></section>`).join("")
        : '<p class="hof-empty">Henüz grup yok.</p>';
    };
    const findGroup = id => {
      for (const group of view.groups) {
        if (group.id === id) return { ...group, parent: null };
        const sub = group.subgroups.find(item => item.id === id);
        if (sub) return { ...sub, parent: group };
      }
      return null;
    };
    const refresh = async result => {
      view.groups = result?.groups || (await HOF.api("/api/workspace/plans/groups"));
      render();
      if (view.mode === "list") {
        renderList();
        loadList();
      }
    };
    groupsModal.dialog.addEventListener("submit", async event => {
      const form = event.target.closest("form[data-add-group], form[data-add-sub]");
      if (!form) return;
      event.preventDefault();
      const name = form.querySelector("input").value.trim();
      if (!name) return;
      try {
        await refresh(await HOF.api("/api/workspace/plans/groups", { method: "POST", body: { name, parentId: form.dataset.addSub || "" } }));
        form.reset();
      } catch (error) {
        HOF.toastError(error);
      }
    });
    groupsModal.dialog.addEventListener("click", async event => {
      const button = event.target.closest("[data-rename], [data-remove], [data-close]");
      if (!button) return;
      if ("close" in button.dataset) return groupsModal.close();
      const target = findGroup(button.dataset.rename || button.dataset.remove);
      if (!target) return;
      if (button.dataset.rename) {
        HOF.formModal({
          title: target.parent ? "Alt Grubun Adı" : "Grubun Adı",
          eyebrow: target.parent ? target.parent.name : "TAKSİTLER",
          fields: [{ name: "name", label: "Ad", required: true, maxlength: 80, value: target.name, autofocus: true }],
          onSubmit: async data => refresh(await HOF.api(`/api/workspace/plans/groups/${encodeURIComponent(target.id)}`, { method: "PUT", body: data })),
        });
        return;
      }
      const ok = await HOF.confirm({ title: target.parent ? "Alt Grubu Sil" : "Grubu Sil", message: `“${target.name}” silinecek. İçinde kart varsa silinemez; önce kartları taşıyın. ${HOF.trashHint()}`, confirmLabel: "Sil", danger: true });
      if (!ok) return;
      try {
        await refresh(await HOF.api(`/api/workspace/plans/groups/${encodeURIComponent(target.id)}`, { method: "DELETE" }));
      } catch (error) {
        HOF.toastError(error);
      }
    });
    render();
  }

  // ---------- Excel'den ilk yükleme ----------
  const parseInWorker = file =>
    new Promise((resolve, reject) => {
      let worker;
      try {
        worker = new Worker("/assets/hof-excel-worker.js", { type: "module" });
      } catch {
        reject(new Error("Tarayıcınız Excel okumayı desteklemiyor. Chrome veya Edge'in güncel sürümünü kullanın."));
        return;
      }
      const timer = setTimeout(() => {
        worker.terminate();
        reject(new Error("Excel dosyası 90 saniyede okunamadı."));
      }, 90_000);
      worker.onmessage = event => {
        clearTimeout(timer);
        worker.terminate();
        if (event.data.ok) resolve(event.data);
        else reject(new Error(`Excel dosyası okunamadı: ${event.data.error}`));
      };
      worker.onerror = event => {
        clearTimeout(timer);
        worker.terminate();
        reject(new Error(event.message || "Excel dosyası okunamadı. XLSX, XLS veya CSV dosyası seçin."));
      };
      file.arrayBuffer().then(buffer => worker.postMessage({ buffer, name: file.name }, [buffer]), reject);
    });

  // Toplu yükleme kaynağı (v2.0.6): Excel dosyası ya da Google Sheets bağlantısı. Sonuç tek sayfanın hücre matrisidir;
  // Cari, Stok ve Taksitler aynı eşleme ekranına geçer. Binlerce satır tek seferde gelir.
  const SHEET_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/></svg>';
  function chooseSheet({ title = "Toplu yükleme", eyebrow = "", hint = "" } = {}) {
    return new Promise(resolve => {
      let settled = false;
      const modal = HOF.modal({
        title,
        eyebrow: eyebrow || "TOPLU YÜKLEME",
        body: `${hint ? `<p class="hof-modal-text">${hint}</p>` : ""}
          <div class="hof-source-choice">
            <button type="button" class="hof-source-card" data-src="excel">${SHEET_ICON}<b>Excel Dosyası</b><small>.xlsx, .xls, .csv — bilgisayarınızdan seçin</small></button>
            <form class="hof-source-card hof-source-sheets" data-src-form><span>${SHEET_ICON}<b>Google Sheets</b></span><small>Sheet’in bağlantısını yapıştırın. Paylaş → “Bağlantıya sahip olan herkes: Görüntüleyen”.</small><input type="url" name="url" placeholder="https://docs.google.com/spreadsheets/d/…" aria-label="Google Sheets bağlantısı" autocomplete="off"><button type="submit" class="hof-button hof-button-small">Sheets’ten Oku</button></form>
          </div>
          <p class="hof-form-error" role="alert" data-src-error></p>
          <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-close>Vazgeç</button></div>`,
        onClose: () => {
          if (!settled) resolve(null);
        },
      });
      const error = modal.dialog.querySelector("[data-src-error]");
      const busy = on => modal.dialog.querySelectorAll("button, input").forEach(node => (node.disabled = on));
      const finish = async (fileName, sheets) => {
        const usable = sheets.filter(sheet => sheet.matrix.some(row => row.some(cell => String(cell ?? "").trim())));
        if (!usable.length) throw new Error("Dosyada dolu sayfa yok.");
        settled = true;
        modal.close();
        const sheet = usable.length === 1 ? usable[0] : await pickSheet(usable);
        resolve(sheet ? { fileName, sheetName: sheet.name, matrix: sheet.matrix } : null);
      };
      modal.dialog.addEventListener("click", event => {
        if (event.target.closest("[data-close]")) return modal.close();
        if (!event.target.closest('[data-src="excel"]')) return;
        const input = HOF.el("input", { type: "file", accept: ".xlsx,.xls,.xlsm,.csv", hidden: true });
        document.body.appendChild(input);
        input.addEventListener("change", async () => {
          const file = input.files?.[0];
          input.remove();
          if (!file) return;
          error.textContent = "";
          busy(true);
          try {
            HOF.toast(`${file.name} okunuyor…`);
            await finish(file.name, (await parseInWorker(file)).sheets);
          } catch (failure) {
            error.textContent = failure.message;
          } finally {
            busy(false);
          }
        });
        input.click();
      });
      modal.dialog.querySelector("[data-src-form]").addEventListener("submit", async event => {
        event.preventDefault();
        const url = event.target.url.value.trim();
        if (!url) {
          error.textContent = "Google Sheets bağlantısını yapıştırın.";
          return;
        }
        error.textContent = "";
        busy(true);
        try {
          const result = await HOF.api("/api/workspace/import/google-sheet", { method: "POST", body: { url } });
          await finish(result.title || "Google Sheets", result.sheets);
        } catch (failure) {
          error.textContent = failure.message;
        } finally {
          busy(false);
        }
      });
    });
  }
  const ROLE_OPTIONS = [["", "— Kullanma —"], ["seq", "Sıra No"], ["name", "Ad Soyad *"], ["registered", "Kayıt Tarihi"], ["group", "Grup (plaka, site…)"], ["subgroup", "Alt Grup (güzergâh, blok…)"], ["phone", "Telefon"], ["total", "Toplam Tutar *"], ["count", "Taksit Sayısı"], ["firstDue", "İlk Vade"], ["installment", "Taksit Tutarı"], ["paid", "Ödenen (açılış olarak düşülür)"], ["remaining", "Kalan Borç (ödenen = toplam − kalan)"], ["note", "Bilgi Notu"]];

  async function importFromExcel() {
    const source = await chooseSheet({ title: "Taksit Kartlarını Toplu Yükle", eyebrow: moduleName().toLocaleUpperCase("tr-TR"), hint: "Her satır bir taksit kartı olur. Kolonları bir sonraki adımda eşlersiniz." });
    if (!source) return;
    try {
      const preview = await HOF.api("/api/workspace/plans/import/preview", { method: "POST", body: { matrix: source.matrix } });
      mappingForm(source.fileName, { name: source.sheetName, matrix: source.matrix }, preview);
    } catch (error) {
      HOF.toastError(error);
    }
  }
  const pickSheet = sheets =>
    new Promise(resolve => {
      let picked = null;
      HOF.formModal({
        title: "Hangi sayfa?",
        eyebrow: "EXCEL’DEN YÜKLE",
        fields: [{ name: "sheet", label: "Sayfa", type: "select", value: sheets[0].name, options: sheets.map(sheet => ({ value: sheet.name, label: `${sheet.name} (${Math.max(0, sheet.matrix.filter(row => row.length).length - 1)} satır)` })) }],
        submitLabel: "Devam",
        onSubmit: data => {
          picked = sheets.find(sheet => sheet.name === data.sheet) || null;
        },
        onClose: () => resolve(picked),
      });
    });
  function mappingForm(fileName, sheet, preview) {
    const sample = sheet.matrix[preview.headerAt + 1] || [];
    // 2.4.8 I1: yüklemenin istek kimliği eşleme penceresi açılınca üretilir; yanıt kaybolup yeniden "Kartları Oluştur"a basılınca aynı kimlik gider, sunucu
    // kartları ikinci kez açmaz, ilk yüklemenin raporunu döndürür (replayed). Yeni pencere yeni kimliktir.
    const requestId = HOF.requestId();
    HOF.formModal({
      title: "Excel’den Yükle: Kolonları Eşle",
      eyebrow: fileName,
      size: "wide",
      // v2.0.8: ay kolonları ("Eylül", "Ekim taksiti"…) ve sıralı taksit kolonları ("1. Taksit Tarihi/Tutarı") gerçek vade ve
      // tutarlarıyla okunur; Ödenen / Kalan kolonu açılış (devir) olur; kartlar açık tablodaki aynı kişiye bağlanır.
      intro: `${preview.rows} satır bulundu. Her satır bir taksit kartı olur; Sıra No kolonu kartın numarası olur, Kayıt tarihi kolonu yoksa bugün yazılır, grup ve alt grup adları tanımlanır. ${
        preview.schedule
          ? `Taksitler ${preview.schedule.shape === "months" ? "ay kolonlarından" : "sıralı taksit kolonlarından"} (${preview.schedule.columns.slice(0, 6).join(", ")}${preview.schedule.columns.length > 6 ? "…" : ""}) gerçek vade ve tutarlarıyla okunur${preview.schedule.monthMode === "payment" ? "; ay hücresindeki tutar ödenmiş sayılır" : preview.schedule.monthMode === "plan" ? "; hücredeki tutar taksit tutarıdır, “ödendi” yazan ay kapanır" : ""}.`
          : "Toplam tutar taksit sayısına eşit bölünür (ilk vadeden başlayarak, her ay aynı gün)."
      } Ödenen ya da Kalan kolonu varsa ödenmiş kısım açılış (devir) olarak yazılır: taksiti kapatır, cariye sayılır, Kasa’ya girmez. Aynı ad ve grupla açık kart varsa satır atlanır. Program başlıkları tanıdı; yanlışsa değiştirin.`,
      fields: [
        ...preview.headers.map((header, index) => ({ name: `c${index}`, label: `${header || `${index + 1}. kolon`}${sample[index] !== undefined && String(sample[index]).trim() ? ` — ör. ${String(sample[index]).slice(0, 30)}` : ""}`, type: "select", value: preview.roles[index] || "", options: ROLE_OPTIONS.map(([value, label]) => ({ value, label })), ...(preview.schedule?.columns.includes(header) ? { help: preview.schedule.shape === "months" ? "Ay kolonu: taksit olarak okunur." : "Taksit kolonu: vade/tutar olarak okunur.", readonly: true } : {}) })),
        ...(preview.schedule?.shape === "months" ? [{ name: "dueDay", label: "Ay Kolonlarındaki Taksitlerin Vade Günü", type: "select", value: "1", options: Array.from({ length: 28 }, (_, index) => ({ value: String(index + 1), label: `Ayın ${index + 1}’i` })) }] : []),
        ...(preview.schedule ? [] : [
          { name: "defaultCount", label: "Taksit sayısı yazılmayan satırlar için", inputmode: "numeric", placeholder: "Örn. 9 (boş: taksit kurulmaz)" },
          { name: "defaultFirstDue", label: "İlk vade yazılmayan satırlar için", type: "date", value: todayIso() },
        ]),
        { name: "groupName", label: "Grup kolonu yoksa hepsi bu gruba", maxlength: 80, placeholder: "İsteğe bağlı" },
        ...(preview.hasTable ? [{ name: "linkRecords", label: "Ortadaki tabloda aynı adlı (ve telefonlu) tek kayıt varsa kartı ona bağla", type: "checkbox", value: true }] : []),
      ],
      submitLabel: "Kartları Oluştur",
      onOpen: dialog => dialog.classList.add("hof-import-form"),
      onSubmit: async data => {
        const roles = {};
        preview.headers.forEach((_, index) => {
          if (data[`c${index}`]) roles[index] = data[`c${index}`];
        });
        const result = await HOF.importApi("/api/workspace/plans/import", { method: "POST", body: { matrix: sheet.matrix, headerAt: preview.headerAt, roles, defaultCount: data.defaultCount, defaultFirstDue: data.defaultFirstDue, dueDay: data.dueDay, groupName: data.groupName, linkRecords: preview.hasTable ? Boolean(data.linkRecords) : false, fileName }, timeoutMs: 300_000, requestId });
        await loadGroups();
        view.status = "all";
        view.mode = "list";
        renderList();
        loadList();
        HOF.dues?.reloadSoon?.(300);
        const skipped = result.skipped.length ? ` ${result.skipped.length} satır atlandı (${[...new Set(result.skipped.map(item => item.reason))].join("; ")}).` : "";
        HOF.toast(`${result.replayed ? "Bu yükleme zaten kaydedildi; ikinci kez yazılmadı. İlk yükleme: " : ""}${result.created} kart oluşturuldu${result.groups ? `, ${result.groups} grup tanımlandı` : ""}${result.records ? `, ${result.records} kart tablodaki kaydına bağlandı` : ""}${result.opening ? `; Excel'de ödenmiş ${money(result.opening)} açılış olarak yazıldı (Kasa dışı)` : ""}.${skipped}${result.importId ? " Yanlışsa Son Aktarımlar’dan geri alınır." : ""}`, { type: result.replayed ? "info" : result.created ? "success" : "error", timeout: 12000 });
      },
    });
  }

  // ---------- Cari seç → toplu taksitlendir (v2.0.11) ----------
  // Taksitler'den çıkmadan: gruba/alt gruba ve aramaya göre carileri listeler; açık taksit kartı olan cari işaretli gelir
  // ve seçilemez (çift kart açılmaz). Seçilenler Cari ekranındaki aynı forma gider (HOF.accounts.bulkPlanForm).
  const PICK_PAGE = 500;
  function pickAccounts(preset = {}) {
    const state = { q: "", group: preset.group || "", subgroup: preset.subgroup || "", plan: "none", data: null, selected: new Set(), all: false, request: 0 };
    const picker = HOF.modal({
      title: "Cari Seç · Toplu Taksitlendir",
      eyebrow: moduleName().toLocaleUpperCase("tr-TR"),
      size: "wide",
      body: `<div class="hof-plans-filters hof-pick-filters"><input type="search" data-pick="q" placeholder="Ad, telefon, no ara…" aria-label="Cari ara"><select data-pick="group" aria-label="Grup"></select><select data-pick="subgroup" aria-label="Alt grup"></select><select data-pick="plan" aria-label="Taksit durumu"><option value="none">Kartı Olmayanlar</option><option value="">Tüm Cariler</option></select></div>
        <div class="hof-acc-selbar" data-pick-bar></div>
        <div class="hof-cash-list hof-pick-list" data-pick-list><p class="hof-empty">Yükleniyor…</p></div>
        <p class="hof-edit-meta">Açık taksit kartı olan cari seçilemez (çift kart açılmaz). Aradığınız kişi listede yoksa önce <b>Cari</b> ekranından açın ya da carilerinizi Excel’den yükleyin.</p>
        <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-pick-cancel>Vazgeç</button><button type="button" class="hof-button" data-pick-go disabled>Seçilenlere Taksit Planı</button></div>`,
    });
    const root = picker.dialog;
    const $ = selector => root.querySelector(selector);
    const groupSelect = $('[data-pick="group"]');
    const subSelect = $('[data-pick="subgroup"]');
    const peopleText = item => `${item.name} · ${item.accounts.toLocaleString("tr-TR")} cari`;
    const renderGroups = () => {
      groupSelect.innerHTML = `<option value="">Tüm Gruplar</option>${view.groups.map(item => `<option value="${esc(item.id)}" ${item.id === state.group ? "selected" : ""}>${esc(peopleText(item))}</option>`).join("")}`;
      const subs = view.groups.find(item => item.id === state.group)?.subgroups || [];
      subSelect.innerHTML = `<option value="">${subs.length ? "Tüm Alt Gruplar" : "Alt Grup"}</option>${subs.map(item => `<option value="${esc(item.id)}" ${item.id === state.subgroup ? "selected" : ""}>${esc(peopleText(item))}</option>`).join("")}`;
      subSelect.disabled = !subs.length;
    };
    const filters = () => ({ q: state.q, group: state.group, subgroup: state.subgroup, plan: state.plan, status: "active" });
    const selectable = item => !item.activePlans;
    // "Süzgeçteki hepsi": yalnız kartı olmayanlar sayılır (kartı olan zaten atlanır).
    const count = () => (state.all ? state.data?.total || 0 : state.selected.size);
    const renderBar = () => {
      const data = state.data;
      const n = count();
      const eligible = (data?.accounts || []).filter(selectable).length;
      const more = data && data.hasMore && state.plan === "none";
      $("[data-pick-bar]").classList.toggle("is-active", n > 0);
      $("[data-pick-bar]").innerHTML = !data
        ? ""
        : n
          ? `<span><b>${n.toLocaleString("tr-TR")}</b> cari seçildi${state.all ? " (süzgeçteki hepsi)" : ""}</span><button type="button" class="hof-button hof-button-small hof-button-ghost" data-pick-clear>Seçimi Temizle</button>`
          : `<span>${data.total ? `${data.total.toLocaleString("tr-TR")} cari listelendi${eligible ? "; kutularla seçin ya da başlıktaki kutuyla listedekilerin hepsini seçin." : "; hepsinin açık taksit kartı var."}` : "Bu süzgeçte cari yok."}</span>${more ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-pick-all>Süzgeçteki ${data.total.toLocaleString("tr-TR")} Carinin Hepsini Seç</button>` : ""}`;
      const go = $("[data-pick-go]");
      go.disabled = !n;
      go.textContent = n ? `Seçilenlere Taksit Planı (${n.toLocaleString("tr-TR")})` : "Seçilenlere Taksit Planı";
    };
    const renderRows = () => {
      const data = state.data;
      const list = $("[data-pick-list]");
      if (!data) return;
      if (!data.accounts.length) {
        list.innerHTML = `<p class="hof-empty">${state.plan === "none" ? "Bu süzgeçte taksit kartı olmayan cari yok. Kartı olanları görmek için “Tüm Cariler”i seçin." : "Bu süzgeçte cari yok."}</p>`;
        return renderBar();
      }
      const eligible = data.accounts.filter(selectable);
      const allOn = state.all || (eligible.length > 0 && eligible.every(item => state.selected.has(item.id)));
      const row = item => {
        const locked = !selectable(item);
        const on = !locked && (state.all || state.selected.has(item.id));
        return `<tr class="${locked ? "is-muted" : on ? "is-selected" : ""}" data-pick-row="${esc(item.id)}"><td class="hof-acc-check"><input type="checkbox" data-pick-id="${esc(item.id)}" ${on ? "checked" : ""} ${locked || state.all ? "disabled" : ""} aria-label="${esc(item.name)} seç"></td><td class="hof-plan-no">${esc(item.refNo || "")}</td><td><b>${esc(item.name)}</b>${item.phone ? `<small>${esc(item.phone)}</small>` : ""}</td><td>${esc([item.groupName, item.subgroupName].filter(Boolean).join(" › ") || "Grupsuz")}</td><td>${locked ? '<span class="hof-plan-badge is-info" title="Açık taksit kartı var; ikinci kart açılmaz">Kartı Var</span>' : '<span class="hof-plan-badge is-muted">Kartı Yok</span>'}</td></tr>`;
      };
      list.innerHTML = `<table class="hof-table hof-cash-table hof-pick-table"><thead><tr><th class="hof-acc-check"><input type="checkbox" data-pick-head ${allOn ? "checked" : ""} ${eligible.length && !state.all ? "" : "disabled"} aria-label="Listedeki hepsini seç"></th><th class="hof-plan-no">No</th><th>Cari</th><th>Grup</th><th>Taksit</th></tr></thead><tbody>${data.accounts.map(row).join("")}</tbody></table>${data.hasMore ? `<p class="hof-rep-note">İlk ${data.accounts.length.toLocaleString("tr-TR")} cari gösteriliyor; aramayla daraltın ya da “hepsini seç” düğmesini kullanın.</p>` : ""}`;
      renderBar();
    };
    async function load() {
      const ticket = ++state.request;
      state.data = null;
      $("[data-pick-list]").innerHTML = '<p class="hof-empty">Yükleniyor…</p>';
      renderBar();
      try {
        const query = new URLSearchParams({ ...filters(), sort: "name", limit: String(PICK_PAGE), offset: "0" });
        const data = await HOF.api(`/api/workspace/accounts?${query}`);
        if (ticket !== state.request) return;
        state.data = data;
        const visible = new Set(data.accounts.filter(selectable).map(item => item.id));
        for (const id of [...state.selected]) if (!visible.has(id)) state.selected.delete(id);
        renderRows();
      } catch (error) {
        if (ticket === state.request) $("[data-pick-list]").innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
      }
    }
    let typing = 0;
    root.addEventListener("input", event => {
      if (!event.target.matches('[data-pick="q"]')) return;
      clearTimeout(typing);
      typing = setTimeout(() => {
        state.q = event.target.value.trim();
        state.all = false;
        load();
      }, 250);
    });
    root.addEventListener("change", event => {
      const target = event.target;
      if (target.matches("select[data-pick]")) {
        state[target.dataset.pick] = target.value;
        if (target.dataset.pick === "group") {
          state.subgroup = "";
          renderGroups();
        }
        state.all = false;
        return load();
      }
      if (target.matches("[data-pick-head]")) {
        for (const item of state.data.accounts.filter(selectable)) {
          if (target.checked) state.selected.add(item.id);
          else state.selected.delete(item.id);
        }
        return renderRows();
      }
      if (target.matches("[data-pick-id]")) {
        if (target.checked) state.selected.add(target.dataset.pickId);
        else state.selected.delete(target.dataset.pickId);
        return renderRows();
      }
    });
    root.addEventListener("click", event => {
      const target = event.target;
      if (target.closest("[data-pick-cancel]")) return picker.close();
      if (target.closest("[data-pick-all]")) {
        state.all = true;
        return renderRows();
      }
      if (target.closest("[data-pick-clear]")) {
        state.all = false;
        state.selected.clear();
        return renderRows();
      }
      if (target.closest("[data-pick-go]")) {
        const n = count();
        if (!n) return;
        const chosen = state.data.accounts.filter(item => selectable(item) && (state.all || state.selected.has(item.id)));
        return HOF.accounts.bulkPlanForm({
          selection: state.all ? { all: true, ...filters(), plan: "none" } : { ids: [...state.selected] },
          count: n,
          names: chosen.map(item => item.name),
          fieldLabels: state.data.fieldLabels || [],
          onDone: async () => {
            picker.close();
            await loadGroups();
            if (modal && view.mode === "list") {
              renderList();
              loadList();
            }
          },
        });
      }
      // Satırın herhangi bir yerine tıklamak kutuyu değiştirir (kartı olan cari hariç).
      const tr = target.closest("tr[data-pick-row]");
      if (tr && !target.closest("input") && !state.all) {
        const box = tr.querySelector("input[data-pick-id]");
        if (box && !box.disabled) {
          box.checked = !box.checked;
          box.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    });
    renderGroups();
    load();
    setTimeout(() => $('[data-pick="q"]')?.focus(), 50);
  }

  // ---------- Olaylar ----------
  function onClick(event) {
    const row = event.target.closest("tr[data-plan]");
    if (row && view.mode === "list") return loadPlan(row.dataset.plan);
    const button = event.target.closest("button, a[data-act]");
    if (!button) return;
    if (button.dataset.openCheque) {
      modal?.close();
      return HOF.cheques?.open({ id: button.dataset.openCheque });
    }
    const plan = view.plan;
    if (button.dataset.status) {
      view.status = button.dataset.status;
      renderList();
      return loadList();
    }
    if (button.dataset.print) return printPdf(button.dataset.print === "list" ? listPdfUrl() : cardPdfUrl(plan));
    if (button.dataset.itemFilter) {
      view.itemFilter = button.dataset.itemFilter;
      return renderCard();
    }
    if (button.dataset.entryFilter) {
      view.entryFilter = button.dataset.entryFilter;
      return renderCard();
    }
    if ("close" in button.dataset) return modal.close();
    const act = button.dataset.act;
    if (act === "retryList") {
      view.listError = "";
      renderList();
      return loadList();
    }
    if (act === "back") {
      view.mode = "list";
      view.planId = "";
      renderList();
      return loadList();
    }
    if (act === "reveal") {
      event.preventDefault();
      if (!plan?.caseKey) return;
      if (foreignCase(plan)) return HOF.toast("Bu kart başka bir sayfadaki kayda bağlı; o sayfaya geçince açılır.", { type: "info" });
      modal.close();
      return HOF.revealRecord?.(plan.caseKey, { title: plan.caseTitle || "", names: [plan.accountName, plan.name] });
    }
    if (act === "account") {
      event.preventDefault();
      if (!plan?.accountId || !HOF.accounts) return;
      modal.close();
      return HOF.accounts.open(plan.accountId);
    }
    if (act === "new") return editPlan(null);
    if (act === "import") return importFromExcel();
    // 2.4.5 madde 2: "Tablodan Aktar" düğmesi kalktı (sunucu 410 "table-transfer-closed"); yerinde "Son Aktarımlar" — Excel / Sheets'ten yüklemelerin ve
    // eski tablodan aktarımların listesi ve Geri Al'ı (hof-plan-transfer.js openImports).
    if (act === "imports") return HOF.planTransfer?.openImports?.();
    if (act === "groups") return openGroups();
    if (act === "bulk") return pickAccounts({ group: view.group, subgroup: view.subgroup });
    if (act === "pick") return pickAccounts({ group: view.group, subgroup: view.subgroup });
    if (!plan) return;
    if (act === "pay") return editEntry(plan, { kind: "in" });
    if (act === "refund") return editEntry(plan, { kind: "out" });
    if (act === "addItem") return editItem(plan, null);
    if (act === "distribute") return distributePlan(plan);
    if (act === "discount") return discountPlan(plan);
    if (act === "edit") return editPlan(plan);
    if (act === "close") return closePlan(plan);
    if (act === "reopen") return setStatus(plan, "active");
    if (act === "delete") return deletePlan(plan);
    if (act === "whatsapp") return window.open(`https://wa.me/${button.dataset.wa}`, "_blank", "noopener");
    const itemOf = id => plan.items.find(item => item.id === id);
    const entryOf = id => plan.entries.find(entry => entry.id === id);
    if (button.dataset.payItem) return editEntry(plan, { kind: "in", item: itemOf(button.dataset.payItem) });
    if (button.dataset.editItem) return editItem(plan, itemOf(button.dataset.editItem));
    if (button.dataset.deleteItem) return deleteItem(plan, itemOf(button.dataset.deleteItem));
    if (button.dataset.editEntry) return editEntry(plan, { entry: entryOf(button.dataset.editEntry) });
    if (button.dataset.deleteEntry) return deleteEntry(plan, entryOf(button.dataset.deleteEntry));
  }
  function onChange(event) {
    const select = event.target.closest("select[data-filter]");
    if (!select) return;
    view[select.dataset.filter] = select.value;
    if (select.dataset.filter === "group") view.subgroup = "";
    if (select.dataset.filter === "sort") {
      try {
        localStorage.setItem(SORT_KEY, select.value);
      } catch {
        // tarayıcı saklamaya izin vermiyorsa sıralama yalnız bu pencerede geçerli
      }
    }
    renderList();
    loadList();
  }
  const onInput = (() => {
    let timer = 0;
    return event => {
      const input = event.target.closest('input[data-filter="q"]');
      if (!input) return;
      view.q = input.value;
      clearTimeout(timer);
      timer = setTimeout(loadList, 250);
    };
  })();

  // Bildirimden / şeritten: geciken taksite tahsilat (kart penceresi açılır, tahsilat formu hazır gelir).
  async function pay(item) {
    if (!item?.planId) return;
    if (!canCollect()) return open(item.planId);
    try {
      const plan = await HOF.api(`/api/workspace/plans/${encodeURIComponent(item.planId)}`);
      const target = plan.items.find(row => row.id === item.itemId) || null;
      editEntry(plan, { kind: "in", item: target, amount: item.amount });
    } catch (error) {
      HOF.toastError(error);
    }
  }

  // Ortak araçlar (v2.0.6): Cari ve Stok da aynı Excel okuyucuyu, yazdırmayı ve grup alanlarını kullanır.
  HOF.office = { parseExcel: parseInWorker, pickSheet, chooseSheet, printPdf, outputButtons, groupFields: groupFieldsFor, wireGroupFields, withOwnGroup, groupBody, amountText, priceText, todayIso };
  HOF.whenReady(() => {
    // v2.0.22: canlı olaylar ve defter değişiklikleri tek yenileme kapısından (HOF.refresher; açık pencere başına tek yükleme).
    const refreshOpen = HOF.refresher(async () => {
      if (!modal) return;
      await loadGroups();
      if (view.mode === "card" && view.planId) await loadPlan(view.planId, { quiet: true });
      else if (view.mode === "list") {
        renderList();
        await loadList({ quiet: true });
      }
    });
    HOF.on("live:workspace.changed", change => {
      if (!modal || !change || change.info) return;
      if (change.kind !== "plans" && change.kind !== "accounts") return;
      if (view.mode === "card" && view.planId && change.kind === "plans" && change.planId && change.planId !== view.planId) return;
      refreshOpen();
    });
    // v2.0.11: taksit kartına dokunan başka pencerelerdeki işlemler (Cari kartından toplu plan, Kasa'da taksit
    // tahsilatını silme, detay kartı) açık Taksitler penceresini de yeniler.
    HOF.onLedger(["plans", "accounts"], detail => {
      if (!modal || /^\/api\/workspace\/(plans|plan-transfer)\b/.test(detail.path || "")) return;
      if (detail.local) refreshOpen.now();
      else refreshOpen();
    }, 350);
  });
  // 2.3.0 İz 5.5 Hızlı Arama: Taksitler listesi, yeni kart, gruplar ve Excel'den yükleme (yetkiye göre).
  HOF.search?.register(() =>
    HOF.can("plans.view")
      ? [
          { group: "Sayfa", label: `${moduleName()} Listesi`, path: moduleName(), keywords: ["Taksit Kartları", "Ödeme Planı", "Aidat"], run: () => open() },
          ...(canManage()
            ? [
                { group: "İşlem", create: { order: 70, icon: "plans" }, label: "Yeni Taksit Kartı", path: moduleName(), keywords: ["Kart Aç", "Taksitlendir"], run: () => { open(); return editPlan(null, null); } },
                { group: "Ayar", label: "Taksit Grupları", path: moduleName(), keywords: ["Grup", "Alt Grup"], run: () => { open(); return openGroups(); } },
                { group: "İşlem", label: "Taksit Kartlarını Excel / Sheets'ten Yükle", path: moduleName(), keywords: ["Toplu Taksit", "İçe Aktar"], run: () => { open(); return importFromExcel(); } },
              ]
            : []),
        ]
      : [],
  );
  HOF.plans = {
    open,
    pay,
    refresh: () => (view.mode === "card" && view.planId ? loadPlan(view.planId) : loadList()),
    // v2.0.6: kişinin kartı için.
    forCase: key => HOF.api(`/api/workspace/cases/${encodeURIComponent(key)}/plans`),
    openNew: preset => {
      if (!HOF.can("plans.manage")) return HOF.toast("Taksit kartı açmak yönetici, uzman ve muhasebe yetkisidir.", { type: "error" });
      open();
      editPlan(null, preset || null);
    },
    collect: (plan, item = null) => editEntry(plan, { kind: "in", item }),
    casePicker: { html: pickerHtml, wire: wirePicker },
    recordLabel,
    recordDay,
    personOf,
    phoneOf,
  };
})();
