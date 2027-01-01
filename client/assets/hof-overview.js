/* DestekOfis — ANLIK DURUM kokpiti ve Rapor Al (v2.0.7).
 * Ana ekranın başlık satırında, işletmenin anlık nabzını gösteren kart: Kasa / Banka, Kritik stok, Toplam alacak,
 * Toplam borç. Rakamlar sunucuda ilgili ekranın kendi hesabından gelir (server/routes/overview.mjs); bir hareket
 * girildiğinde (bu bilgisayardan ya da başkasından) sunucu "overview.changed" olayı yayımlar, kart kendini yeniler.
 * Köşedeki simge kartı tek satırlık özet şeridine küçültür; "Rapor Al" iki halde de yerinde durur. Tercih kişiye özel
 * hatırlanır. Kart ve raporlar yalnız yöneticiye ve yöneticinin kişiye özel yetki verdiği kişilere açılır.
 * Raporlar penceresi (v2.0.9'dan beri tek pencere: ANLIK DURUM'daki "Rapor Al" ve sol menüdeki "Raporlar" aynı yeri
 * açar): Cari ekstre (mizan → carinin ekstresi), Vade takip (taksit, çek/senet, ileri tarihli Kasa, tablodaki ödeme
 * günleri), Nakit akış (grafikli projeksiyon), Çek / Senet portföyü, Tablo raporları (hof-reports.js); "Detaylı
 * raporlar" pili rapor merkezini açar (hof-report-center.js). Defter sekmeleri ANLIK DURUM yetkisiyle; Vade takip ve
 * Tablo raporları rapor yetkisiyle de (yönetici, uzman) açılır. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  let data = null;
  let request = 0;
  let loadedAt = 0;
  let live = true;

  // ---------- Biçim ----------
  const money = value => HOF.formatMoney(value);
  // Büyük rakamda kuruş küçük ve soluk yazılır (okunur ve şık): ₺184.250<small>,00</small>.
  const SHORT_MONEY = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
  const COMPACT_NUMBER = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 });
  // 2.4.3 (uzman UI9): kısaltılmış tutar da simge başta yazılır ("₺22,6 Mn"); Intl'in para biçimi simgeyi sona koyuyordu ("22,6 Mn ₺"), yanındaki
  // kartlar "₺5.183.913,09" idi.
  const compactMoney = value => {
    const number = Number(value) || 0;
    return `${number < 0 ? "-" : ""}₺${COMPACT_NUMBER.format(Math.abs(number))}`;
  };
  const moneyHtml = (value, { compact = false } = {}) => {
    const number = Number(value) || 0;
    if (compact && Math.abs(number) >= 10_000_000) {
      const text = compactMoney(number);
      return `<span class="hof-num">${esc(text)}</span>`;
    }
    const text = money(number);
    const cut = text.lastIndexOf(",");
    return cut > 0 ? `<span class="hof-num">${esc(text.slice(0, cut))}<small>${esc(text.slice(cut))}</small></span>` : `<span class="hof-num">${esc(text)}</span>`;
  };
  const shortMoney = value => SHORT_MONEY.format(Number(value) || 0);
  const todayIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  };
  const clock = iso => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "" : `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  };
  // v2.0.10: ANLIK DURUM kartı yalnız yönetici ekranında (overview.card). Finans raporları (overview.view) kişiye
  // verilebilir; yalnız Raporlar penceresini açar.
  const canCard = () => HOF.can("overview.card");
  const canSee = () => HOF.can("overview.view");
  // Raporlar penceresi: finans raporları yetkisi (tüm sekmeler) ya da rapor yetkisi (Vade takip ve Tablo raporları).
  const canReports = () => canSee() || HOF.can("reports.view");
  const collapsedKey = () => `hof.pulse.collapsed.${HOF.user?.id || ""}`;
  const isCollapsed = () => {
    try {
      return localStorage.getItem(collapsedKey()) === "1";
    } catch {
      return false;
    }
  };
  const setCollapsed = value => {
    try {
      localStorage.setItem(collapsedKey(), value ? "1" : "0");
    } catch {
      // tarayıcı depolamaya izin vermiyorsa tercih yalnız bu oturumda geçerli
    }
  };

  const ICONS = {
    cash: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/></svg>',
    stock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></svg>',
    in: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5"/><path d="M4.5 20h15"/></svg>',
    out: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M6.5 9.5 12 4l5.5 5.5"/><path d="M4.5 20h15"/></svg>',
    report: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    collapse: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
    expand: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/></svg>',
    // 2.5.6: üst satırdaki küçültme düğmesi (yeni ana ekran).
    up: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 14.5 5-5 5 5"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>',
  };

  // ---------- Sekiz kutu (2.5.6, yeni ana ekran) ----------
  // Fatura, Çek / Senet ve Taksitler kutuları yeni hesap yapmaz: menü rozetlerinin yanıtını (hof-workspace.js "badges" olayı) ve takvimi okur. Rozetlerde
  // olmayan tek sayı (bütün açık satış faturalarının kalanı) için bir istek vardır; kutulardan ve rozetlerden SONRA, arka planda gider. Kutudaki sayı,
  // tıklanınca açılan penceredeki sayıdır (overview.invoices.openSale taksitli faturayı saymaz, o yüzden okunmaz).
  // undefined: henüz gelmedi ("…"); null: alınamadı ("—"). Eldeki sayı başarısız yenilemede silinmez.
  const extra = { open: undefined, invoices: undefined, cheques: undefined, plans: undefined, stockAlerts: 0 };
  const TILE_ORDER = ["cash", "bank", "receivable", "payable", "invoices", "cheques", "plans", "stock"];
  const TILE_SHAPES = {
    cash: '<rect x="3" y="6.5" width="18" height="12" rx="2.2"/><circle cx="12" cy="12.5" r="2.7"/><path d="M6.5 10v.01M17.5 15v.01"/>',
    bank: '<path d="M4 9.3 12 4.5l8 4.8v1.3H4Z"/><path d="M6.3 10.6V17M10.1 10.6V17M13.9 10.6V17M17.7 10.6V17M4 19.6h16"/>',
    receivable: '<path d="M12 5v13M6.5 12.7 12 18.2l5.5-5.5"/>',
    payable: '<path d="M12 19V6M6.5 11.3 12 5.8l5.5 5.5"/>',
    invoices: '<path d="M6 3.8h12v16.6l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
    cheques: '<rect x="3" y="6.5" width="18" height="11.5" rx="2"/><path d="M6.2 10.3h6.6M6.2 14.3h3.6"/><path d="m13 14.9 1.5-2.5 1.5 1.7 1.9-1.9"/>',
    plans: '<rect x="3.8" y="5.2" width="16.4" height="15" rx="2.4"/><path d="M3.8 10h16.4M8.2 3.4v3.4M15.8 3.4v3.4"/><path d="M8 13.7h.01M12 13.7h.01M16 13.7h.01M8 16.9h.01M12 16.9h.01"/>',
    report: '<path d="M4 4.5v15h16"/><path d="M8.4 16v-4.5M12.4 16V8M16.4 16v-6.3"/>',
    stock: '<path d="M12 3.6 20 8v8.4l-8 4.4-8-4.4V8Z"/><path d="M4.2 8.1 12 12.4l7.8-4.3M12 12.4v8.2"/>',
  };
  const shape = (id, size, stroke) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TILE_SHAPES[id]}</svg>`;
  const count = value => Number(value || 0).toLocaleString("tr-TR");
  const flag = (text, late = false) => `<span class="hof-pulse-flag${late ? " is-late" : ""}">${ICONS.warn}${esc(text)}</span>`;
  // Sayı gelmeden 0 yazılmaz.
  const waiting = (id, label, value) => ({ id, label, value: `<span class="hof-num">${value === null ? "—" : "…"}</span>`, sub: value === null ? "Bilgi alınamadı" : "Yükleniyor", title: value === null ? `${label}: bilgi alınamadı; sonraki yenilemede yeniden denenir.` : label });
  // Vade günü yalnız bir hafta içindeyse gün adıyla ("Çarşamba"); daha uzaktaysa tarihle.
  const dueDayText = (iso, days) => (days === 0 ? "Bugün" : days === 1 ? "Yarın" : days > 1 && days < 7 ? new Date(`${iso}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "long" }) : HOF.formatDate(iso));
  function extraTiles() {
    const out = [];
    if (HOF.can("invoices.view")) {
      const label = HOF.uiLabel?.("side.invoices", "Fatura") || "Fatura";
      // Geçen yıldan devreden açık faturanın listede satırı yoktur (belge arşivde); sayısı ve tutarı ayrı gelir.
      const carried = extra.open?.carried || { count: 0, open: 0, overdue: 0 };
      const t = extra.open?.totals && { open: extra.open.totals.open + carried.open, overdue: extra.open.totals.overdue + carried.overdue, count: extra.open.total + carried.count };
      out.push(
        t
          ? {
              id: "invoices",
              label,
              badge: extra.invoices && extra.invoices.total + (extra.invoices.carried?.count || 0),
              value: moneyHtml(t.open, { compact: true }),
              sub: `${t.count ? "Açık satış faturası" : "Açık satış faturası yok"}${t.overdue > 0.005 ? `<br>${flag(`${shortMoney(t.overdue)} vadesi geçmiş`, true)}` : ""}`,
              title: `Ödenmemiş ${count(t.count)} satış faturasının kalanı ${money(t.open)}; vadesi geçmiş ${money(t.overdue)}. ${label} penceresindeki Açık Bakiye ve Vadesi Geçmiş ile aynıdır (taksitli${carried.count ? " ve geçen yıldan devreden" : ""} faturalar dahil).`,
            }
          : waiting("invoices", label, extra.open),
      );
    }
    if (HOF.can("cheques.view")) {
      const label = HOF.uiLabel?.("side.cheques", "Çek / Senet") || "Çek / Senet";
      const c = extra.cheques;
      const s = c?.summary;
      const late = s ? s.in.overdue.count + s.out.overdue.count : 0;
      const first = c?.cheques?.[0];
      out.push(
        s
          ? {
              id: "cheques",
              label,
              badge: late + s.in.today.count + s.out.today.count,
              value: `<span class="hof-num">${count(c.total)}</span><em>Adet</em>`,
              sub: c.total
                ? `Eldeki <b>${count(s.in.open.count)}</b> · Verilen <b>${count(s.out.open.count)}</b>${s.deposited?.count ? ` · Bankada <b>${count(s.deposited.count)}</b>` : ""}<br>${late ? flag(`${count(late)} evrakın vadesi geçti`, true) : first ? `İlk vade ${esc(dueDayText(first.dueDate, first.days))}` : ""}`
                : "Açık evrak yok",
              title: `Açık çek ve senet: eldeki ${count(s.in.open.count)} (${money(s.in.open.amount)}), bankada tahsilde ${count(s.deposited?.count)} (${money(s.deposited?.amount || 0)}), ödenecek ${count(s.out.open.count)} (${money(s.out.open.amount)}).${first ? ` İlk vade ${HOF.formatDate(first.dueDate)}.` : ""}`,
            }
          : waiting("cheques", label, c),
      );
    }
    if (HOF.can("plans.view")) {
      const label = HOF.uiLabel?.("side.plans", "Taksitler") || "Taksitler";
      const p = extra.plans;
      const t = p?.totals;
      // Takvim yalnız taksiti sayar; "Taksitlendirilmemiş Kalan" ve "Taksit İadesi" kalemlerinin kimliği sabittir (rest / back), taksit değildir.
      const dues = HOF.dues?.data?.();
      const today = dues?.today ? (dues.items || []).filter(item => item.source === "plan" && item.state === "today" && !["rest", "back"].includes(item.itemId)).length : null;
      const todayText = today === null ? "" : today ? `Bugün <b>${count(today)}</b> taksit` : "Bugün taksit yok";
      const rest = t?.overdueRest > 0.005 ? `taksitlendirilmemiş kalan ${shortMoney(t.overdueRest)}` : "";
      out.push(
        t
          ? {
              id: "plans",
              label,
              badge: p.total,
              value: moneyHtml(t.overdue, { compact: true }),
              sub: [p.total ? `Geciken · <b>${count(p.total)}</b> kartta ${t.overdueCount ? `<b>${count(t.overdueCount)}</b> taksit` : esc(rest)}` : "Geciken taksit yok", t.overdueCount && rest ? `<span class="hof-pulse-flag">+ ${esc(rest)}</span>` : "", todayText].filter(Boolean).join("<br>"),
              title: `Vadesi geçmiş taksitlerin kalanı ${money(t.overdue)} (${count(p.total)} kart, ${count(t.overdueCount)} taksit${rest ? ` + ${rest}` : ""}). ${label} penceresindeki Geciken ile aynıdır.`,
            }
          : waiting("plans", label, p),
      );
    }
    return out;
  }

  // ---------- Kart ----------
  function tiles() {
    const out = [];
    if (data.cash) {
      const t = data.cash.today;
      const moved = t.in || t.out;
      // v2.0.17 (müşteri): Kasa yalnız nakit; banka tarafı (havale/EFT + POS/kredi kartı) ayrı kart.
      out.push({
        id: "cash",
        icon: ICONS.cash,
        label: "Nakit Kasa",
        value: moneyHtml(data.cash.balance, { compact: true }),
        tone: data.cash.balance < 0 ? "is-bad" : "",
        sub: `${moved ? `Bugün <b class="hof-pulse-up">+${esc(shortMoney(t.in))}</b> · <b class="hof-pulse-down">−${esc(shortMoney(t.out))}</b>` : "Bugün hareket yok"}${data.cash.futureEntries ? `<br><span class="hof-pulse-flag">${ICONS.warn}${data.cash.futureEntries} ileri tarihli hareket hariç</span>` : ""}`,
        title: `Bugüne kadarki nakit kasa: ${money(data.cash.balance)}.${data.cash.futureEntries ? ` İleri tarihli ${data.cash.futureEntries} hareketle birlikte ${money(data.cash.allEntries)} (Kasa ekranındaki "tüm hareketler").` : ""} Bu ay giriş ${money(data.cash.month.in)}, çıkış ${money(data.cash.month.out)}.`,
      });
      if (data.cash.bank) {
        // v2.1.0 Aşama 14 (K10; plan §8.4, §8.9): ana değer Gerçek Banka (Banka penceresinin Genel Bakış'ıyla aynı ad ve tanım). Kart ve Kredi
        // Borcu ile Hesabı Atanmamış Eski Hareketler ayrı satır, hiçbir toplama girmez. Bugün Giriş / Çıkış dış harekettir; kendi hesaplarınız
        // arasındaki para (Kasa ile Banka Arası, Bankalar Arası Transfer) ayrı "Transfer" satırında.
        const b = data.cash.bank;
        const labels = b.labels || { realBank: "Gerçek Banka", debt: "Kart ve Kredi Borcu", unassigned: "Hesabı Atanmamış Eski Hareketler" };
        // Hesabı Atanmamış bugüne kadarki satırlardır; eski sürümden kalan ileri tarihli satırlar ayrı bilgi (2.1.0 temel sürüm).
        const futureNote = item => (item.unassigned?.future ? ` Tarihi gelmemiş ${item.unassigned.future.count} eski hareket (${money(item.unassigned.future.total)}, ilk ${HOF.formatDate(item.unassigned.future.firstDate)}) bu tutara girmez; tarihi gelince hesaba atanır.` : "");
        const bankMoved = b.today?.in || b.today?.out;
        const moved = b.transfer && (b.transfer.in || b.transfer.out);
        const defined = b.defined !== false;
        const lines = [
          defined ? (bankMoved ? `Bugün <b class="hof-pulse-up">+${esc(shortMoney(b.today.in))}</b> · <b class="hof-pulse-down">−${esc(shortMoney(b.today.out))}</b>` : "Bugün hareket yok") : "Banka Hesabı Tanımlanmadı",
          moved ? `<span data-pulse-bank="transfer">Transfer <span class="hof-pulse-tutar">+${esc(shortMoney(b.transfer.in))}</span> · <span class="hof-pulse-tutar">−${esc(shortMoney(b.transfer.out))}</span></span>` : "",
          b.debt?.shown ? `<span data-pulse-bank="debt">${esc(labels.debt)} ${esc(shortMoney(b.debt.total))}</span>` : "",
          b.unassigned && Math.abs(b.unassigned.total) > 0.005 ? `<span class="hof-pulse-flag" data-pulse-bank="unassigned">${ICONS.warn}${esc(labels.unassigned)} ${esc(shortMoney(b.unassigned.total))}</span>` : "",
        ].filter(Boolean);
        out.push({
          id: "bank",
          icon: ICONS.cash,
          label: labels.realBank,
          value: defined ? moneyHtml(b.balance, { compact: true }) : '<span class="hof-num">—</span>',
          tone: defined && b.balance < 0 ? "is-bad" : "",
          sub: lines.join("<br>"),
          title: defined
            ? `${labels.realBank}: banka hesaplarınızın (102) bakiyesi ${money(b.balance)}. Bugün giriş ${money(b.today?.in || 0)}, çıkış ${money(b.today?.out || 0)}; kendi hesaplarınız arasındaki para (Kasa ile Banka Arası, Bankalar Arası Transfer) giriş ve çıkışa sayılmaz.${b.debt?.shown ? ` ${labels.debt} ${money(b.debt.total)} ayrıdır.` : ""}${b.unassigned?.total ? ` ${labels.unassigned} ${money(b.unassigned.total)} hiçbir toplama girmez; Banka → Genel Bakış → ${labels.unassigned} → Şimdi Düzenle ile hesaba atayın.` : ""}${futureNote(b)}`
            : `Banka hesabı tanımlanmadı. Banka penceresinden hesaplarınızı ve açılış bakiyelerini girin.${b.unassigned?.total ? ` ${labels.unassigned} ${money(b.unassigned.total)} hiçbir toplama girmez.` : ""}${futureNote(b)}`,
        });
      }
    }
    if (data.stock) {
      const s = data.stock;
      out.push({
        id: "stock",
        icon: ICONS.stock,
        label: "Kritik Stok",
        value: `<span class="hof-num">${s.critical.toLocaleString("tr-TR")}</span><em>${s.critical === 1 ? "ürün" : "ürün"}</em>`,
        tone: s.critical ? "is-warn" : "",
        sub: s.products ? `${s.negative ? `<span class="hof-pulse-flag is-late">${ICONS.warn}Eksi stok: ${s.negative.toLocaleString("tr-TR")} ürün</span> · ` : ""}${s.out ? `<span class="hof-pulse-flag">${ICONS.warn}${s.out.toLocaleString("tr-TR")} tükendi</span> · ` : ""}${s.products.toLocaleString("tr-TR")} ürün takipte` : "Stok kartı yok",
        title: `Kritik seviyenin altındaki ürün sayısı (hizmet kalemleri hariç). Eksi stoktaki ürün: ${(s.negative || 0).toLocaleString("tr-TR")}. Stok değeri ${money(s.value)}.`,
      });
    }
    if (data.receivable) {
      const r = data.receivable;
      out.push({
        id: "receivable",
        icon: ICONS.in,
        label: "Toplam Alacak",
        value: moneyHtml(r.total, { compact: true }),
        // 2.3.0 İz 1.6 (plan §3.11b/5): alacak toplamının içindeki açık şüpheli alacak ayrı satır (toplam değişmez; 120 + 128 = kart).
        sub: `Cari <b>${esc(shortMoney(r.accounts))}</b> · Çek <b>${esc(shortMoney(r.cheques))}</b>${r.doubtful > 0.005 ? `<br><span class="hof-pulse-flag is-late" data-overview-doubtful title="Cari toplamının içinde; ${r.doubtfulCount} caride şüpheli alacağa alınmış, henüz tahsil edilmemiş tutar">${ICONS.warn}Şüpheli Alacak ${esc(shortMoney(r.doubtful))}</span>` : ""}${r.overdue > 0.005 ? `<br><span class="hof-pulse-flag is-late">${ICONS.warn}${esc(shortMoney(r.overdue))} gecikmiş borç</span>` : ""}`,
        title: `Carilerin bize borcu (${money(r.accounts)}) + portföydeki alınan çek/senet (${money(r.cheques)}).${r.doubtful > 0.005 ? ` Bunun ${money(r.doubtful)} kadarı şüpheli alacakta (${r.doubtfulCount} cari).` : ""}`,
      });
    }
    if (data.payable) {
      const p = data.payable;
      out.push({
        id: "payable",
        icon: ICONS.out,
        // 2.4.3 (keşif A13): "Toplam Borç / Ödemeler" 1280–1366 genişlikte kesiliyordu; "Toplam Alacak" ile eş kısa ad (ayrıntı title'da).
        label: "Toplam Borç",
        value: moneyHtml(p.total, { compact: true }),
        sub: `Cari <b>${esc(shortMoney(p.accounts))}</b> · Çek <b>${esc(shortMoney(p.cheques))}</b>${p.chequesDue > 0.005 ? `<br><span class="hof-pulse-flag">${ICONS.warn}${esc(shortMoney(p.chequesDue))} çek vadesi geçmiş ya da 7 gün içinde</span>` : ""}`,
        title: `Tedarikçilere borcumuz (${money(p.accounts)}) + ödenecek verilen çek/senet (${money(p.cheques)}).`,
      });
    }
    if (!HOF.home) return out;
    out.push(...extraTiles());
    const stock = out.find(tile => tile.id === "stock");
    if (stock) stock.badge = extra.stockAlerts;
    return out.sort((a, b) => TILE_ORDER.indexOf(a.id) - TILE_ORDER.indexOf(b.id));
  }
  // Büyük sayının yaklaşık eni (em): hof-home.css puntoyu kutunun enine göre bundan bulur; tutar hiçbir boyda kesilmez.
  const valueWidth = html => {
    const box = document.createElement("i");
    box.innerHTML = html;
    const units = text => [...text].reduce((sum, ch) => sum + (/[.,\s…]/.test(ch) ? 0.29 : 0.62), 0);
    const small = box.querySelector("small")?.textContent || "";
    return (units(box.textContent) - 0.36 * units(small) + (box.querySelector("em") ? 0.25 : 0)).toFixed(2);
  };
  // <s>: dar kutuda " · " yerine alt satıra geçilir (hof-home.css), geniş kutuda nokta görünür.
  const tileHtml = tile =>
    HOF.home
      ? `<button type="button" class="hof-pulse-tile ${tile.tone || ""}" data-pulse-go="${tile.id}" title="${esc(tile.title)}">
            <span class="hof-pulse-label"><i aria-hidden="true">${shape(tile.id, 19, 1.8)}</i><span>${esc(tile.label)}</span>${tile.badge ? `<b class="hof-pulse-count">${count(tile.badge)}</b>` : ""}</span>
            <strong class="hof-pulse-value" style="--w:${valueWidth(tile.value)}">${tile.value}</strong>
            <small class="hof-pulse-sub">${tile.sub.replaceAll(" · ", "<s> · </s>")}</small>
            <span class="hof-pulse-mark" aria-hidden="true">${shape(tile.id, 96, 1.4)}</span>
          </button>`
      : `<button type="button" class="hof-pulse-tile ${tile.tone || ""}" data-pulse-go="${tile.id}" title="${esc(tile.title)}">
            <span class="hof-pulse-label"><i aria-hidden="true">${tile.icon}</i><span>${esc(tile.label)}</span></span>
            <strong class="hof-pulse-value">${tile.value}</strong>
            <small class="hof-pulse-sub">${tile.sub}</small>
          </button>`;
  const miniLine = () =>
    [
      data.cash ? `<span>Kasa <b>${esc(shortMoney(data.cash.balance))}</b></span>` : "",
      data.receivable ? `<span>Alacak <b>${esc(shortMoney(data.receivable.total))}</b></span>` : "",
      data.payable ? `<span>Borç <b>${esc(shortMoney(data.payable.total))}</b></span>` : "",
      data.stock ? `<span class="${data.stock.critical ? "is-warn" : ""}">Kritik Stok <b>${data.stock.critical}</b></span>` : "",
    ]
      .filter(Boolean)
      .join('<i aria-hidden="true">·</i>');

  function cardNode() {
    let node = document.getElementById("hof-pulse");
    if (!node) {
      node = HOF.el("section", { id: "hof-pulse", class: "hof-pulse", "aria-label": "Anlık durum" });
      node.addEventListener("click", onCardClick);
    }
    return node;
  }
  function render() {
    const welcome = document.querySelector(".main-shell .content-wrap > .welcome-row");
    const existing = document.getElementById("hof-pulse");
    if (!welcome || !canCard() || !data) {
      existing?.remove();
      renderTop(null);
      return;
    }
    const node = cardNode();
    const collapsed = isCollapsed();
    node.classList.toggle("is-collapsed", collapsed);
    node.classList.toggle("is-offline", !live);
    const list = tiles();
    const actions = {
      report: `<button type="button" class="hof-pulse-report" data-pulse="report">${ICONS.report}<span>Rapor Al</span></button>`,
      toggle: `<button type="button" class="hof-pulse-toggle" data-pulse="toggle" aria-expanded="${collapsed ? "false" : "true"}" title="${collapsed ? "Kartı büyüt" : "Kartı küçült"}" aria-label="${collapsed ? "Anlık durum kartını büyüt" : "Anlık durum kartını küçült"}">${collapsed ? ICONS.expand : ICONS.collapse}</button>`,
      time: `<span class="hof-pulse-time" title="${live ? "Canlı: her giriş ve çıkışta kendiliğinden yenilenir" : "Sunucuya bağlanılamıyor; bağlantı gelince yenilenir"}">${live ? `canlı · ${esc(clock(data.at))}` : "bağlantı bekleniyor"}</span>`,
    };
    const onTop = renderTop(actions, collapsed);
    const columns = String(list.length || 1);
    if (node.style.getPropertyValue("--hof-pulse-count") !== columns) node.style.setProperty("--hof-pulse-count", columns);
    const html = `<header class="hof-pulse-head">
        <span class="hof-pulse-title"><i class="hof-pulse-dot" aria-hidden="true"></i>ANLIK DURUM</span>
        ${onTop ? "" : actions.time}
        <span class="hof-pulse-mini" aria-hidden="${collapsed ? "false" : "true"}">${miniLine()}</span>
        ${onTop ? "" : `${actions.report}${actions.toggle}`}
      </header>
      <div class="hof-pulse-body"><div class="hof-pulse-grid">${list.map(tileHtml).join("")}</div></div>`;
    // v2.0.14: canlı yenileme kartı yeniden kurarken odaklı kutu (klavyeyle gezen kullanıcı) korunur. İçerik aynıysa dokunulmaz (rozetler ve takvim de çizdirir).
    if (node.hofHtml !== html) {
      node.hofHtml = html;
      HOF.swap(node, html);
    }
    place(welcome, node);
  }
  // 2.5.6: "Rapor Al", küçültme düğmesi ve canlılık yazısı üst satırda (kutularla aynı koşul, aynı data-pulse). Kap yoksa (eski ekran) false: başlıkta çizilirler.
  function renderTop(actions, collapsed = false) {
    const report = HOF.home?.slot("top-report");
    const toggle = HOF.home?.slot("top-collapse");
    if (!report || !toggle) return false;
    const name = collapsed ? "Kutuları Göster" : "Kutuları Küçült";
    const toggleHtml = actions
      ? `<button type="button" class="hof-pulse-toggle" data-pulse="toggle" aria-expanded="${!collapsed}" aria-label="${name}" title="Anlık Durum: ${name}">${collapsed ? ICONS.down : ICONS.up}<span>${name}</span></button>${actions.time.replace('class="hof-pulse-time"', `class="hof-pulse-time${live ? "" : " is-offline"}"`)}`
      : "";
    const reportHtml = actions ? `<button type="button" class="hof-pulse-report" data-pulse="report">${shape("report", 18, 1.8)}<span>Rapor Al</span></button>` : "";
    for (const [slot, html] of [[report, reportHtml], [toggle, toggleHtml]]) {
      if (slot.hofHtml === html) continue;
      if (slot.hofHtml === undefined) slot.addEventListener("click", onCardClick);
      slot.hofHtml = html;
      HOF.swap(slot, html);
    }
    return true;
  }
  // Yer: başlık satırının sağı (başlık ile "Dışa aktar" arası). Dar ekranda satır kırılır, kart başlığın altına iner.
  function place(welcome, node) {
    const actions = [...welcome.children].filter(child => child !== node).at(-1);
    const first = welcome.firstElementChild === node ? node.nextElementSibling : welcome.firstElementChild;
    welcome.classList.add("hof-has-pulse");
    if (actions && actions !== first) {
      if (node.nextElementSibling !== actions || node.parentNode !== welcome) welcome.insertBefore(node, actions);
    } else if (node.parentNode !== welcome || welcome.lastElementChild !== node) welcome.appendChild(node);
  }
  function onCardClick(event) {
    const button = event.target.closest("[data-pulse], [data-pulse-go]");
    if (!button) return;
    if (button.dataset.pulse === "toggle") {
      setCollapsed(!isCollapsed());
      render();
      refreshExtra();
      document.querySelector("[data-pulse='toggle']")?.focus();
      return;
    }
    if (button.dataset.pulse === "report") return openReports();
    const go = button.dataset.pulseGo;
    // Yetkisi olmayan ekrana gitmez: Kasa yetkisi olmayan kişi Kasa yerine kasa raporunu görür.
    if (go === "cash") HOF.can("cash.view") ? document.querySelector('#hof-sidecard [data-action="cash"]')?.click() : HOF.reportCenter?.open("kasa-hareketleri");
    // v2.1.0 Aşama 14 (§8.9): Banka kutusu Banka penceresini açar; Banka yetkisi yoksa Banka Bakiye Raporu (ya da Banka ve POS Hareketleri).
    else if (go === "bank") HOF.can("bank.view") && HOF.bank?.open ? HOF.bank.open() : HOF.reportCenter?.open(HOF.can("bank.reports") ? "banka-bakiye" : "banka-pos-hareketleri");
    // 2.5.6: yeni ekranda kutu, pencereyi temiz süzgeçle açar — kutudaki sayı penceredeki sayıdır. Menüden açılışta son süzgeç hatırlanır.
    else if (go === "stock") HOF.stock?.open("", { fresh: Boolean(HOF.home) });
    else if (go === "invoices") HOF.invoices?.open({ fresh: true });
    else if (go === "plans") HOF.plans?.open("", { fresh: true });
    else if (go === "cheques") HOF.cheques?.open({ fresh: true });
    else if (go === "receivable") HOF.accounts?.open();
    else if (go === "payable") (HOF.cheques && HOF.can("cheques.view") ? HOF.cheques.open({ direction: "out" }) : HOF.accounts?.open());
  }

  // Yeni üç kutunun yenilenmesi. Kutular küçükken ya da üstünde pencere açıkken istek yapılmaz (yalnız "bayat" işaretlenir); ekrana gelince bir kez yenilenir.
  let stale = false;
  let badgesSeen = false;
  const boxesOnScreen = () => Boolean(HOF.home && data) && canCard() && !isCollapsed() && !document.querySelector(".hof-modal-backdrop");
  const openSoon = HOF.refresher(
    async () => {
      if (!boxesOnScreen() || !HOF.can("invoices.view")) return;
      try {
        extra.open = await HOF.api("/api/workspace/invoices?tab=sale&pay=open&limit=1", { background: true });
      } catch (error) {
        extra.open ??= null;
        if (error?.status !== 403) throw error; // HOF.refresher artan beklemeyle yeniden dener
      } finally {
        render();
      }
    },
    { delay: 100, gap: 3000 },
  );
  function refreshExtra() {
    if (!HOF.home || !canCard()) return;
    if (!boxesOnScreen()) {
      stale = true;
      return;
    }
    stale = false;
    HOF.workspace?.badgesSoon?.(); // yanıtı "badges" olayıyla gelir; tek ek istek ondan sonra
  }
  HOF.on("badges", result => {
    if (!HOF.home) return;
    badgesSeen = true;
    for (const name of ["invoices", "cheques", "plans"]) if (result?.[name] || extra[name] === undefined) extra[name] = result?.[name] || null;
    if (data) render();
    if (boxesOnScreen()) openSoon();
    else stale = true;
  });
  HOF.on("stock-alerts", total => {
    extra.stockAlerts = total;
    if (HOF.home && data) render();
  });
  HOF.on("dues", () => {
    if (HOF.home && data) render();
  });

  async function load() {
    if (!canCard()) {
      data = null;
      render();
      return;
    }
    const ticket = ++request;
    try {
      const result = await HOF.api("/api/workspace/overview", { background: true });
      if (ticket !== request) return;
      const first = !data;
      data = result;
      loadedAt = Date.now();
      render();
      HOF.emit("overview", data);
      if (first && badgesSeen && boxesOnScreen()) openSoon();
    } catch (error) {
      if (error?.status === 403) {
        data = null;
        render();
      }
    }
  }
  const reloadSoon = (() => {
    let timer = 0;
    return (delay = 250) => {
      clearTimeout(timer);
      timer = setTimeout(load, delay);
    };
  })();

  // ---------- Rapor Al ----------
  const PRESETS_PAST = [
    ["thisMonth", "Bu Ay"],
    ["lastMonth", "Geçen Ay"],
    ["last30", "Son 30 Gün"],
    ["thisYear", "Bu Yıl"],
    ["all", "Tüm Zamanlar"],
  ];
  // Vade takip: gecikmiş kalemler her aralıkta başta listelenir ("Gecikmişleri de göster" kapatılmadıkça).
  const PRESETS_DUE = [
    ["late", "Gecikmiş"],
    ["today", "Bugün"],
    ["next7", "7 Gün"],
    ["next30", "30 Gün"],
    ["next90", "90 Gün"],
    ["open", "Tüm Açık"],
  ];
  // m2 (10.10.2026; plan §8.9): "invoice" eksikti — vadeli fatura satırı ekranda ham "invoice", süzgeç seçeneği adsız çiziliyordu. Ad PDF/Excel ile
  // aynı (server/routes/overview.mjs SOURCE_TEXT); "Ödeme Sözü" ve "Son Tarih" yazım düzeninde (m3).
  // 2.3.0 İz 3.3 (plan §8.9; eşleme 301): planlı banka işlemleri "bank" (sunucu SOURCE_TEXT.bank ile aynı ad; yalnız banka rakamını görebilene).
  // 2.4.5 madde 6: "account" — carideki vadeli / sözlü borç kaydı (sunucu SOURCE_TEXT.account ile aynı ad). 2.4.5 madde 4: "table" / "promise" kaynak değil.
  const SOURCE_LABELS = { plan: "Taksit", cheque: "Çek", note: "Senet", invoice: "Fatura (vadeli)", account: "Cari (vadeli)", cash: "Kasa", bank: "Planlı Banka İşlemi", deadline: "Son Tarih" };
  // Satırın kaynak adı (süzgeç seçeneği değil): eski sürümden kalan, hesaba atanmamış ileri tarihli havale / POS (sunucu SOURCE_TEXT.legacy ile aynı
  // ad; PDF ve Excel de böyle yazar). Kasa süzgeciyle gelir; önceden "Kasa" yazıyordu (2.1.0 temel sürüm, küçük düzeltmeler).
  // MM5 (2.4.3): faturasız cari alacağı (carinin bakiyesinden açık taksit ve vadeli fatura düşülünce kalan) Nakit Akışı'nda gecikmiş giriştir.
  const ROW_LABELS = { ...SOURCE_LABELS, legacy: "Hesabı Atanmamış (ileri tarihli)", unbilled: "Faturasız Cari Alacağı", pos: "POS", posBlocked: "Blokeli POS", posFee: "Komisyon Tahsili" };
  const SOURCE_HINTS = {
    plan: "Taksit kartlarının kalan taksitleri",
    cheque: "Portföydeki alınan ve ödenecek verilen çekler",
    note: "Portföydeki alınan ve ödenecek verilen senetler",
    invoice: "Vadeli (açık hesap) satış ve alış faturalarının ödenmemiş kısmı",
    account: "Carideki Borç / Alacak kayıtlarının ve açılış bakiyesinin Vade Tarihi ya da Beklenen Ödeme Tarihi girilmiş, kapanmamış kısmı",
    cash: "Kasa'ya ileri tarihle girilen giriş ve çıkışlar (kira, maaş…)",
    bank: "Banka → Hareketler → Planlı İşlemler'deki gerçekleştirilmemiş planlı masraf, faiz, diğer işlem, kart borcu, kredi ve transferler",
    // 2.4.5 madde 4 (uyarı kapısı): tablonun ödeme günleri ve ödeme sözleri kaynak değildir (sunucu DUE_SOURCES); tablodan yalnız son tarihler.
    deadline: "Tablolardaki son tarihler (sözleşme, sigorta, belge bitişi…); tutarı yoktur",
  };
  const PRESETS_FUTURE = [
    ["next7", "7 Gün"],
    ["next30", "30 Gün"],
    ["next60", "60 Gün"],
    ["next90", "90 Gün"],
  ];
  // "Tüm zamanlar" aralığının başı (50 yıl önce) ekranda tarih olarak yazılmaz (sunucudaki isAllTimeStart ile aynı kural).
  const allTimeStart = from => Boolean(from) && from <= presetRange("all").from;
  const presetRange = (preset, today = todayIso()) => {
    const [y, m, d] = today.split("-").map(Number);
    const iso = (year, month, day) => new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
    const add = days => iso(y, m, d + days);
    return (
      {
        next7: { from: today, to: add(7) },
        next30: { from: today, to: add(30) },
        next60: { from: today, to: add(60) },
        next90: { from: today, to: add(90) },
        thisMonth: { from: iso(y, m, 1), to: iso(y, m + 1, 0) },
        lastMonth: { from: iso(y, m - 1, 1), to: iso(y, m, 0) },
        thisYear: { from: iso(y, 1, 1), to: iso(y, 12, 31) },
        last30: { from: add(-30), to: today },
        all: { from: iso(y - 50, 1, 1), to: today },
        late: { from: "", to: add(-1) },
        today: { from: today, to: today },
        open: { from: "", to: "" },
      }[preset] || null
    );
  };
  // Sekmeler ve görme koşulları (sunucudaki uç yetkisiyle aynı): defter raporları ANLIK DURUM yetkisiyle; Vade takip
  // ANLIK DURUM ya da rapor yetkisiyle; Çek / Senet portföyü ayrıca çek yetkisiyle; Tablo raporları rapor yetkisiyle.
  const TABS = [
    // 2.4.6 (2.4.5 gezinti B3): bu sekme mizandır, satıra tıklayınca ekstre; "Cari Ekstre" adı Tüm Raporlar → Cari Ekstre ile (Fatura Kalemlerini Göster
    // seçeneği orada) iki ayrı "Cari Ekstre" gösteriyordu.
    ["mizan", "Cari Mizanı ve Ekstresi", "Cari mizanı; satıra tıklayınca o carinin ekstresi (Cari kartındaki defterle aynı)", () => canSee()],
    ["vade", "Vade Takip", "Vadesi olan her açık kalem: taksit, çek/senet, vadeli fatura, ileri tarihli Kasa, tablodaki ödeme günleri", () => canReports()],
    ["flow", "Nakit Akış", "Bugünkü nakit ve bankadan başlayan tahmini bakiye: beklenen giriş ve çıkışlar", () => canSee()],
    ["cheques", "Çek / Senet", "Alınan ve verilen evrak portföyü", () => canSee() && HOF.can("cheques.view")],
    // İşlem geçmişi yetkisi olan (uzman) finans yetkisi olmasa da burada yalnız "İşlem geçmişi" raporunu görür (v2.0.10).
    // v2.1.0 Aşama 14: Banka Raporları yetkisi (bank.reports) olan da burada Banka grubunu görür.
    ["all", "Tüm Raporlar", "Kasa, Cari, Taksit, Çek/Senet, Stok, Banka ve kayıt raporları: ön izleme, PDF ve Excel", () => canSee() || HOF.can("audit.view") || HOF.can("bank.reports")],
    ["table", "Tablo Raporları", "Yalnız Excel/Sheets tablolarındaki tutar ve tarihlerden", () => HOF.can("reports.view")],
  ];
  const tabsFor = () => TABS.filter(([, , , visible]) => visible());
  // Kendi süzgeci ve dışa aktarması olan sekmeler: "Tüm raporlar" (hof-report-center.js), "Tablo raporları" (hof-reports.js).
  const PANE_TABS = new Set(["all", "table"]);
  let report = null; // açık Rapor Al penceresinin durumu

  const rangeBar = (state, presets) => `<div class="hof-rep-range" role="group" aria-label="Tarih aralığı">
      <div class="hof-rep-presets">${presets.map(([id, label]) => `<button type="button" class="hof-rep-chip ${state.preset === id ? "is-on" : ""}" data-preset="${id}">${esc(label)}</button>`).join("")}</div>
      <span data-rep-dates style="display: contents"><label class="hof-rep-date"><span>Başlangıç</span><input type="date" data-range="from" value="${esc(state.preset === "all" ? "" : state.from)}"${state.preset === "all" ? ' title="Tüm zamanlar: ilk hareketten bugüne"' : ""}></label>
      <label class="hof-rep-date"><span>Bitiş</span><input type="date" data-range="to" value="${esc(state.to)}"></label></span>
      <button type="button" class="hof-button hof-button-small" data-run>Raporu Getir</button>
    </div>`;
  // 2.4.4 (UI11): rapor düğmeleri tek ad "PDF" / "Excel" (ortak görünüm HOF.outputButton); ne indirdiği erişilebilir adda ve ipucunda (what).
  const exportButtons = (pdf, xlsx, what) => `<span class="hof-rep-export" role="group" aria-label="Dışa aktar">${HOF.outputButton({ kind: "pdf", href: pdf, what, attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: xlsx, what, attrs: "download" })}</span>`;
  const statTiles = items => `<div class="hof-rep-stats">${items
    .filter(Boolean)
    .map(item => `<div class="hof-rep-stat ${item.tone || ""}"><span>${esc(item.label)}</span><strong>${item.html || esc(item.value)}</strong>${item.help ? `<small>${item.help}</small>` : ""}</div>`)
    .join("")}</div>`;

  const MIZAN_RANGE_KEY = "hof.rep.mizan.range.v1";
  function rememberedMizanRange() {
    try {
      const saved = JSON.parse(localStorage.getItem(MIZAN_RANGE_KEY) || "null");
      if (saved?.preset && presetRange(saved.preset)) return { preset: saved.preset, ...presetRange(saved.preset) };
      if (saved?.from && saved?.to) return { preset: "", from: saved.from, to: saved.to };
    } catch {
      // depolama kapalı: varsayılan
    }
    return null;
  }
  function rememberMizanRange(s) {
    try {
      localStorage.setItem(MIZAN_RANGE_KEY, JSON.stringify(s.preset ? { preset: s.preset } : { from: s.from, to: s.to }));
    } catch {
      // depolama kapalı
    }
  }
  // options.report: "Tüm raporlar" sekmesinde açılacak rapor (ör. ANLIK DURUM'da Kasa kutusu → kasa hareketleri).
  function openReports(tab = "", options = {}) {
    if (!tabsFor().length) return HOF.toast("Raporlar yönetici ve uzman hesapları ile yöneticinin finans raporları yetkisi verdiği kişiler içindir.", { type: "error" });
    const allowed = tabsFor().map(([id]) => id);
    const wanted = allowed.includes(tab) ? tab : allowed[0];
    if (report?.modal) {
      report.tab = wanted;
      if (options.report) report.all.report = options.report;
      renderReport();
      if (!state().data && !PANE_TABS.has(wanted)) run();
      return report.modal;
    }
    const today = todayIso();
    // v2.0.20: Mizan "Bu Yıl" ile açılır (ayın başında "Bu Ay" eski hareketleri gizliyordu); son seçilen dönem hatırlanır.
    const mizanRange = rememberedMizanRange() || { preset: "thisYear", ...presetRange("thisYear", today) };
    report = {
      tab: wanted,
      mizan: { ...mizanRange, type: "", side: "", idle: false, q: "", account: null, data: null },
      vade: { preset: "next30", ...presetRange("next30", today), direction: "", sources: [], q: "", late: true, data: null },
      flow: { preset: "next30", ...presetRange("next30", today), overdue: false, group: "", data: null },
      cheques: { direction: "", status: "open", from: "", to: "", preset: "", data: null },
      table: { data: null },
      all: { report: options.report || "", data: null },
    };
    report.modal = HOF.modal({
      title: "Raporlar",
      eyebrow: canSee() ? "CARİ · VADE · NAKİT · ÇEK/SENET" : "VADE · TABLOLAR",
      size: "report",
      body: '<div class="hof-rep" data-rep></div>',
      onClose: () => {
        report = null;
      },
    });
    report.modal.dialog.addEventListener("click", onReportClick);
    report.modal.dialog.addEventListener("change", onReportChange);
    report.modal.dialog.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("[data-q]")) {
        event.preventDefault();
        state().q = event.target.value.trim();
        run();
      } else if (event.key === "Enter" && event.target.matches("[data-due-row], [data-dormant-row], [data-account-row], [data-cheque-row]")) {
        event.preventDefault();
        event.target.click();
      }
    });
    renderReport();
    if (!PANE_TABS.has(report.tab)) run();
    return report.modal;
  }
  const root = () => report?.modal?.dialog.querySelector("[data-rep]");
  const state = () => report[report.tab];
  const query = (params = {}) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== null && value !== undefined && value !== false))).toString();

  function renderReport({ background = false } = {}) {
    const node = root();
    if (!node) return;
    const s = state();
    const tabBar = `<div class="hof-rep-top"><div class="hof-rep-tabs" role="tablist">${tabsFor().map(([id, label, hint]) => `<button type="button" role="tab" class="hof-rep-tab ${report.tab === id ? "is-on" : ""} ${id === "all" ? "is-all" : ""}" aria-selected="${report.tab === id}" data-tab="${id}" title="${esc(hint)}">${id === "all" ? ICONS.spark : ""}${esc(label)}</button>`).join("")}</div></div>`;
    if (report.tab === "all") {
      // Rapor merkezi: modül modül hazır raporlar (Kasa, Cari, Taksit, Çek/Senet, Stok, kayıtlar), ön izleme, PDF ve Excel.
      node.innerHTML = `${tabBar}<div class="hof-rep-allpane" data-all-pane></div>`;
      const pane = node.querySelector("[data-all-pane]");
      if (HOF.reportCenter?.mount) HOF.reportCenter.mount(pane, report.all.report || "");
      else pane.innerHTML = '<p class="hof-empty">Rapor merkezi yüklenemedi; sayfayı yenileyin.</p>';
      report.all.report = "";
      return;
    }
    if (report.tab === "table") {
      // Tablo raporları kendi süzgeç ve dışa aktarmasıyla (hof-reports.js); sekme her açılışta yeniden kurulur.
      node.innerHTML = `${tabBar}<div class="hof-rep-tablepane" data-table-pane></div>`;
      if (HOF.tableReports?.mount) HOF.tableReports.mount(node.querySelector("[data-table-pane]"));
      else node.querySelector("[data-table-pane]").innerHTML = '<p class="hof-empty">Tablo raporları yüklenemedi; sayfayı yenileyin.</p>';
      return;
    }
    let content = "";
    if (report.tab === "mizan") content = mizanView(s);
    else if (report.tab === "vade") content = vadeView(s);
    else if (report.tab === "flow") content = flowView(s);
    else content = chequeView(s);
    // Birleşik tur 7 (DK-B6 DÜŞÜK-4 ailesi; süzgeç tarih kutuları taraması): canlı yenileme (başka oturumun kaydı → run({ quiet })) yazılmakta olan Başlangıç / Bitiş
    // kutularını yeniden kurmaz — kutu yeni düğüm olunca imleç ilk bölüme düşüyor, yazılan tarih "0026-07-20" oluyordu (Cari Mizanı, Vade Takip, Nakit Akış, Çek / Senet).
    // Kullanıcının kendi değişikliğinde yalnız odak kutulardayken korunur (HOF.swapKeeping; birleşik tur 6'nın POS kalıbı).
    HOF.swapKeeping(node, tabBar + content, "[data-rep-dates]", { pending: background });
    if (report.tab === "flow" && s.data) wireChart(node.querySelector("[data-chart]"), s.data);
    // 2.5.2 D5 TUR 1 (BM-D4A9-5): Cari Mizanı / Ekstre'nin dönemi devredilmiş yıla düşüyorsa 'bu dönem arşivde' notu (ortak yardımcı hof-devir.js; devirsiz dosyada hiçbir şey eklemez).
    if (report.tab === "mizan" && s.data) HOF.devirArsiv?.not(node.querySelector(".hof-rep-table"), { from: s.preset === "all" ? "" : s.from, to: s.to, rapor: { tur: "genel-bakis" } });
  }

  // --- Mizan ve ekstre ---
  function mizanView(s) {
    const params = { from: s.from, to: s.to, type: s.type, side: s.side, idle: s.idle ? "1" : "", q: s.q };
    const ekstre = s.account ? { account: s.account.id, from: s.from, to: s.to } : null;
    const pdf = ekstre ? `/api/workspace/overview/ekstre.pdf?${query(ekstre)}` : `/api/workspace/overview/mizan.pdf?${query(params)}`;
    const xlsx = ekstre ? `/api/workspace/overview/ekstre.xlsx?${query(ekstre)}` : `/api/workspace/overview/mizan.xlsx?${query(params)}`;
    const filters = `<div class="hof-rep-bar">${rangeBar(s, PRESETS_PAST)}${exportButtons(pdf, xlsx, ekstre ? "Cari Ekstre" : "Cari Mizanı")}</div>
      ${s.account ? "" : `<div class="hof-rep-filters"><input type="search" data-q value="${esc(s.q)}" placeholder="Cari adı, cari no ya da telefon ara…" aria-label="Cari ara"><select data-field="type" aria-label="Cari türü"><option value="">Tüm Cariler</option><option value="customer" ${s.type === "customer" ? "selected" : ""}>Müşteriler</option><option value="supplier" ${s.type === "supplier" ? "selected" : ""}>Tedarikçiler</option><option value="other" ${s.type === "other" ? "selected" : ""}>Diğer</option></select><select data-field="side" aria-label="Bakiye">${[["", "Tüm Bakiyeler"], ["debtor", "Borçlular"], ["creditor", "Alacaklılar"], ["nonzero", "Sadece Bakiyesi Olanlar"]].map(([value, label]) => `<option value="${value}" ${s.side === value ? "selected" : ""}>${label}</option>`).join("")}</select><label class="hof-rep-check"><input type="checkbox" data-field="idle" ${s.idle ? "checked" : ""}> Hareketsiz carileri de göster</label></div>`}`;
    if (!s.data) return `${filters}<p class="hof-empty">Rapor hazırlanıyor…</p>`;
    if (s.account && s.data.lines) {
      const d = s.data;
      const mark = value => `${esc(money(Math.abs(value)))}<small class="hof-rep-side">${value > 0.005 ? "B" : value < -0.005 ? "A" : ""}</small>`;
      return `${filters}<div class="hof-rep-crumb"><button type="button" class="hof-plan-back" data-back>← Mizan</button><h3>${esc(d.account.name)} <small>${d.account.refNo ? `Cari No ${esc(d.account.refNo)} · ` : ""}ekstre · ${allTimeStart(d.from) ? `tüm hareketler, ${esc(HOF.formatDate(d.to))} tarihine kadar` : `${esc(HOF.formatDate(d.from))} – ${esc(HOF.formatDate(d.to))}`}</small></h3><button type="button" class="hof-button hof-button-small hof-button-ghost" data-open-account="${esc(d.account.id)}" title="Cari kartını aç: hareket gir, taksit ve çek/senetlerini gör">Cari Kartını Aç</button>${canSee() && HOF.reportCenter ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-detail-statement="${esc(d.account.id)}" title="Fatura kalemleri, belge no ve ödeme yoluyla ekstre (Tüm Raporlar; ekranda, PDF ve Excel)">Ayrıntılı Ekstre</button>` : ""}</div>
        ${statTiles([{ label: "Devir", html: moneyHtml(d.opening) }, { label: "Dönem Borç", html: moneyHtml(d.debit) }, { label: "Dönem Alacak", html: moneyHtml(d.credit) }, { label: "Dönem Sonu", html: moneyHtml(Math.abs(d.closing)), help: d.closing > 0.005 ? "Borçlu" : d.closing < -0.005 ? "Alacaklı" : "Kapalı", tone: d.closing > 0.005 ? "is-receivable" : d.closing < -0.005 ? "is-payable" : "" }])}
        <div class="hof-rep-table"><table class="hof-table"><thead><tr><th>Tarih</th><th>İşlem</th><th>Açıklama</th><th class="num">Borç</th><th class="num">Alacak</th><th class="num">Bakiye</th></tr></thead><tbody>
        <tr class="is-opening"><td>${allTimeStart(d.from) ? "" : esc(HOF.formatDate(d.from))}</td><td><b>Devir</b></td><td>Dönem başı bakiye</td><td></td><td></td><td class="num">${mark(d.opening)}</td></tr>
        ${d.lines.map(line => `<tr><td>${esc(HOF.formatDate(line.date))}</td><td><b>${esc(line.label)}</b></td><td>${esc(line.note || "")}${line.receiptNo ? ` <span class="hof-plan-receipt">Makbuz ${esc(line.receiptNo)}</span>` : ""}</td><td class="num">${line.debit ? esc(money(line.debit)) : ""}</td><td class="num">${line.credit ? esc(money(line.credit)) : ""}</td><td class="num">${mark(line.balance)}</td></tr>`).join("") || '<tr><td colspan="6" class="hof-empty">Bu aralıkta hareket yok.</td></tr>'}
        </tbody><tfoot><tr class="hof-rep-total"><td>${esc(HOF.formatDate(d.to))}</td><td>TOPLAM</td><td>Dönem sonu</td><td class="num">${esc(money(d.debit))}</td><td class="num">${esc(money(d.credit))}</td><td class="num">${mark(d.closing)}</td></tr></tfoot></table></div><p class="hof-rep-note">B: borçlu · A: alacaklı. Satırlar Cari kartındaki defterle aynıdır.</p>`;
    }
    const d = s.data;
    const rows = d.rows.map(row => `<tr data-account-row="${esc(row.id)}" tabindex="0" title="Ekstreyi aç"><td class="hof-plan-no">${esc(row.refNo || "")}</td><td><b>${esc(row.name)}</b>${row.groupName ? `<small>${esc([row.groupName, row.subgroupName].filter(Boolean).join(" › "))}</small>` : ""}</td><td>${esc({ customer: "Müşteri", supplier: "Tedarikçi", other: "Diğer" }[row.type] || "")}</td><td class="num">${esc(money(row.opening))}</td><td class="num">${row.debit ? esc(money(row.debit)) : ""}</td><td class="num">${row.credit ? esc(money(row.credit)) : ""}</td><td class="num"><b class="hof-acc-balance is-${row.side === "debtor" ? "debtor" : row.side === "creditor" ? "creditor" : "zero"}">${esc(money(Math.abs(row.closing)))}</b></td><td><span class="hof-plan-badge ${row.side === "debtor" ? "is-done" : row.side === "creditor" ? "is-late" : "is-muted"}">${row.side === "debtor" ? "Borçlu" : row.side === "creditor" ? "Alacaklı" : "Kapalı"}</span></td></tr>`).join("");
    return `${filters}
      ${statTiles([{ label: "Cari", value: d.totals.count.toLocaleString("tr-TR") }, { label: "Dönem Borç", html: moneyHtml(d.totals.debit) }, { label: "Dönem Alacak", html: moneyHtml(d.totals.credit) }, { label: "Borçlular", html: moneyHtml(d.totals.closingDebtor), tone: "is-receivable" }, { label: "Alacaklılar", html: moneyHtml(d.totals.closingCreditor), tone: "is-payable" }])}
      <div class="hof-rep-table"><table class="hof-table hof-rep-mizan"><thead><tr><th>No</th><th>Cari</th><th>Tür</th><th class="num">Devir</th><th class="num">Borç</th><th class="num">Alacak</th><th class="num">Bakiye</th><th>Durum</th></tr></thead><tbody>${rows || `<tr><td colspan="8" class="hof-empty">${d.accountCount ? (s.q || s.type ? "Bu aramaya uyan, bu aralıkta hareketi olan cari yok." : "Bu aralıkta hareketi ya da devreden bakiyesi olan cari yok. “Hareketsiz carileri de göster” ile tümü listelenir; daha geniş aralık için “Tüm zamanlar”.") : "Henüz cari yok."}</td></tr>`}</tbody>${
        rows
          ? `<tfoot><tr class="hof-rep-total"><td></td><td>TOPLAM${d.hasMore ? ` <small>(${d.total.toLocaleString("tr-TR")} cari)</small>` : ""}</td><td></td><td class="num">${esc(money(d.totals.opening))}</td><td class="num">${esc(money(d.totals.debit))}</td><td class="num">${esc(money(d.totals.credit))}</td><td class="num">${esc(money(Math.abs(d.totals.closing)))}</td><td>${d.totals.closing > 0.005 ? "Borçlu" : d.totals.closing < -0.005 ? "Alacaklı" : "Kapalı"}</td></tr></tfoot>`
          : ""
      }</table></div>
      ${!rows && !d.accountCount ? emptyLedgerHelp() : ""}
      ${d.hasMore ? `<p class="hof-rep-note">Ekranda ilk ${d.rows.length.toLocaleString("tr-TR")} cari; tamamı (${d.total.toLocaleString("tr-TR")}) PDF ve Excel'de.</p>` : ""}
      <p class="hof-rep-note">Bir satıra tıklayın: o carinin aynı aralıktaki ekstresi açılır. Devir: başlangıç tarihinden önceki bakiye.</p>`;
  }

  // Cari defteri boşken: rapor Cari ekranındaki hareketlerden gelir; tek tıkla Cari ekranına gidilir.
  // 2.0.18: "Tablodaki kişileri cari yap" yolu kullanıcı kararıyla kalktı; cari + Yeni Cari ya da Excel'den açılır.
  function emptyLedgerHelp() {
    return `<div class="hof-rep-help"><b>Cari ekstre, Cari defterindeki hareketlerden hazırlanır.</b><span>Cari ekranında açılan her kişi ya da firmanın borç, tahsilat, taksit ve çek/senet hareketleri burada ekstre olarak görünür. Kişiler henüz cari değilse önce Cari ekranından açın: <b>+ Yeni Cari</b> ya da <b>Excel / Sheets’ten Yükle</b>.</span>
      <span class="hof-rep-help-actions">${HOF.accounts?.open ? '<button type="button" class="hof-button hof-button-small" data-go="accounts">Cari Ekranını Aç</button>' : ""}</span></div>`;
  }

  // --- Vade takip (v2.0.9) ---
  const dueDays = row => (row.state === "overdue" ? `${Math.abs(row.days)} gün geçti` : row.state === "today" ? "bugün" : row.state === "month" ? "bu ay" : `${row.days} gün`);
  function vadeView(s) {
    const allowed = s.data?.allowed || Object.keys(SOURCE_LABELS).filter(id => canSee() || !["cheque", "note", "cash", "invoice", "bank"].includes(id) || (id === "cash" ? HOF.can("cash.view") : id === "invoice" ? HOF.can("invoices.view") : id === "bank" ? HOF.can("bank.view") : HOF.can("cheques.view")));
    const chosen = new Set(s.sources.length ? s.sources : allowed);
    const params = { ...(s.preset ? { preset: s.preset } : { from: s.from, to: s.to }), direction: s.direction, sources: s.sources.join(","), q: s.q, late: s.late ? "" : "0" };
    const filters = `<div class="hof-rep-bar">${rangeBar(s, PRESETS_DUE)}${exportButtons(`/api/workspace/overview/vade-takip.pdf?${query(params)}`, `/api/workspace/overview/vade-takip.xlsx?${query(params)}`, "Vade Takip")}</div>
      <div class="hof-rep-filters"><input type="search" data-q value="${esc(s.q)}" placeholder="Kişi, telefon, cari, kart, çek no ara…" aria-label="Kişi ara">
        <select data-field="direction" aria-label="Yön"><option value="">Tahsil Edilecek ve Ödenecek</option><option value="in" ${s.direction === "in" ? "selected" : ""}>Yalnız Tahsil Edilecek</option><option value="out" ${s.direction === "out" ? "selected" : ""}>Yalnız Ödenecek</option><option value="avans" ${s.direction === "avans" ? "selected" : ""}>Verilen Avanslar</option></select>${HOF.can("accounts.manage") && HOF.accounts?.writeExpense && s.data?.rows.some(row => row.avans) ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-write-expense>Seçilenlerin Karşılığını Yaz</button>' : ""}
        <label class="hof-rep-check" title="Başlangıçtan önce vadesi geçmiş ve kapanmamış kalemler listenin başında"><input type="checkbox" data-field="late" ${s.late ? "checked" : ""}> Gecikmişleri de göster</label></div>
      <div class="hof-rep-sources" role="group" aria-label="Kaynaklar">${allowed.map(id => `<label class="hof-rep-srcpick ${chosen.has(id) ? "is-on" : ""}" title="${esc(SOURCE_HINTS[id] || "")}"><input type="checkbox" data-source="${id}" ${chosen.has(id) ? "checked" : ""}><span class="hof-rep-src is-${id}">${esc(SOURCE_LABELS[id])}</span></label>`).join("")}</div>`;
    if (!s.data) return `${filters}<p class="hof-empty">Vadeler hazırlanıyor…</p>`;
    const d = s.data;
    const t = d.totals;
    const rows = d.rows
      .map((row, index) => `<tr class="is-${row.state}" data-due-row="${index}" tabindex="0" title="${esc(row.ref?.type === "record" ? "Kaydı tabloda göster" : "Kaynağını aç")}"><td>${esc(HOF.formatDate(row.date))}<small class="hof-rep-days is-${row.state}">${esc(dueDays(row))}</small></td><td><b>${esc(row.party || "—")}</b></td><td><span class="hof-rep-src is-${esc(row.source)}">${esc(ROW_LABELS[row.source] || row.source)}</span></td><td>${esc(row.label || "")}${row.detail ? `<small>${esc(row.detail)}</small>` : ""}</td><td class="num hof-cash-in">${row.direction === "in" && row.amount !== null ? esc(money(row.amount)) : row.direction === "in" ? '<span class="hof-muted">tutar yok</span>' : ""}</td><td class="num hof-cash-out">${row.direction === "out" && row.amount !== null ? esc(money(row.amount)) : ""}</td></tr>`)
      .join("");
    const dormant = d.dormant?.length
      ? `<details class="hof-rep-overdue"><summary>${ICONS.warn} Tabloda ödemesi kesilmiş olabilecek ${d.dormant.length} kayıt (son yazılı aydan sonra üst üste boş aylar)</summary><div class="hof-rep-table"><table class="hof-table"><tbody>${d.dormant.map((item, index) => `<tr data-dormant-row="${index}" tabindex="0" title="Kaydı tabloda göster"><td><b>${esc(item.party || "—")}</b><small>${esc(item.detail || "")}</small></td><td>Son ödeme: ${esc(item.lastPaidText || "—")}</td><td class="num">${esc(String(item.emptyMonths))} boş ay</td></tr>`).join("")}</tbody></table></div></details>`
      : "";
    const tableNote = chosen.has("deadline") ? " Tablolardan yalnız tutarsız son tarihler gelir (sözleşme, sigorta, duruşma…); tahsilat ve ödeme kalemleri Taksit, Fatura, Cari (vadeli), Çek / Senet, Planlı Banka İşlemi ve Kasa'dan." : "";
    return `${filters}
      ${statTiles([
        { label: "Gecikmiş Tahsilat", html: moneyHtml(t.in.overdue.amount), help: `${t.in.overdue.count} kalem`, tone: t.in.overdue.count ? "is-bad" : "" },
        { label: "Tahsil Edilecek", html: moneyHtml(t.in.total.amount), help: `${t.in.total.count} kalem · bugün ${esc(money(t.in.today.amount))}`, tone: "is-in" },
        { label: "Ödenecek", html: moneyHtml(t.out.total.amount), help: `${t.out.total.count} kalem${t.out.overdue.count ? ` · ${t.out.overdue.count} gecikmiş` : ""}`, tone: "is-out" },
        { label: "Net (tahsil − ödeme)", html: moneyHtml(t.net), tone: t.net < 0 ? "is-bad" : "" },
        // 2.3.0 İz 1.6 (plan §3.11b/5): şüpheli alacak vade kalemlerinin dışında, ayrı kutu (vadesi yoktur; Tahsil Edilecek'e girmez).
        d.doubtful?.amount > 0.005 ? { label: "Şüpheli Alacak", html: moneyHtml(d.doubtful.amount), help: `${d.doubtful.accountCount} cari · vade takibinin dışında`, tone: "is-bad" } : null,
        t.noAmount ? { label: "Tutarsız Kalem", value: t.noAmount.toLocaleString("tr-TR"), help: "son tarih ya da tutarı yazılmamış ödeme günü" } : null,
      ])}
      <div class="hof-rep-table"><table class="hof-table hof-rep-vade"><thead><tr><th>Vade</th><th>Kimden / Kime</th><th>Kaynak</th><th>Açıklama</th><th class="num">Tahsil Edilecek</th><th class="num">Ödenecek</th></tr></thead><tbody>${rows || `<tr><td colspan="6" class="hof-empty">${d.totals.count === 0 && !s.q && !s.direction ? "Bu aralıkta vadesi gelen açık kalem yok. Taksit kartı, çek/senet, vadeli fatura ya da vadeli cari borcu eklendikçe burada listelenir." : "Bu süzgeçlere uyan açık kalem yok."}</td></tr>`}</tbody></table></div>
      ${d.rowTotal > d.rows.length ? `<p class="hof-rep-note">Ekranda ilk ${d.rows.length.toLocaleString("tr-TR")} kalem; tamamı (${d.rowTotal.toLocaleString("tr-TR")}) PDF ve Excel'de.</p>` : ""}
      ${dormant}
      <p class="hof-rep-note">Satıra tıklayın: kaynağı açılır (taksit kartı, çek/senet, cari ya da tablodaki kayıt). Tutarlar açık kalanlardır; kısmen ödenmiş taksitte kalan yazılır.${tableNote}</p>`;
  }

  // --- Nakit akışı ---
  function flowView(s) {
    const params = { from: s.from, to: s.to, overdue: s.overdue ? "1" : "", group: s.group };
    const filters = `<div class="hof-rep-bar">${rangeBar(s, PRESETS_FUTURE)}${exportButtons(`/api/workspace/overview/nakit-akisi.pdf?${query(params)}`, `/api/workspace/overview/nakit-akisi.xlsx?${query(params)}`, "Nakit Akış")}</div>
      <div class="hof-rep-filters"><select data-field="group" aria-label="Tablo görünümü"><option value="" ${!s.group ? "selected" : ""}>Tek Tek Hareketler</option><option value="day" ${s.group === "day" ? "selected" : ""}>Günlük Toplamlar</option><option value="week" ${s.group === "week" ? "selected" : ""}>Haftalık Toplamlar</option><option value="month" ${s.group === "month" ? "selected" : ""}>Aylık Toplamlar</option></select>
        <label class="hof-rep-check"><input type="checkbox" data-field="overdue" ${s.overdue ? "checked" : ""}> Vadesi geçmiş (kapanmamış) kalemleri başlangıca ekle</label><span class="hof-rep-hint">Kaynaklar: açık taksitler, vadeli faturalar, carideki vadeli borç ve alacaklar (Beklenen Ödeme Tarihi varsa o gün), faturasız cari alacağı, portföydeki ve ödenecek çek/senet, planlı banka işlemleri, Kasa'ya ileri tarihli girilen hareketler. Excel/Sheets tablolarındaki tutarlar projeksiyona girmez.</span></div>`;
    if (!s.data) return `${filters}<p class="hof-empty">Projeksiyon hazırlanıyor…</p>`;
    const d = s.data;
    const low = d.lowest;
    const rows = d.rows.map(row => `<tr class="is-${row.direction}"><td>${esc(HOF.formatDate(row.date))}</td><td><span class="hof-rep-src is-${esc(row.source)}">${esc(ROW_LABELS[row.source] || row.source)}</span></td><td><b>${esc(row.label)}</b>${row.party ? `<small>${esc(row.party)}</small>` : ""}</td><td class="num hof-cash-in">${row.direction === "in" ? esc(money(row.amount)) : ""}</td><td class="num hof-cash-out">${row.direction === "out" ? esc(money(row.amount)) : ""}</td><td class="num ${row.balance < 0 ? "hof-cash-out" : ""}"><b>${esc(money(row.balance))}</b></td></tr>`).join("");
    const overdue = d.overdue.length
      ? `<details class="hof-rep-overdue"><summary>${ICONS.warn} Vadesi geçmiş, kapanmamış: <b>${esc(money(d.overdueTotals.in))}</b> alacak · <b>${esc(money(d.overdueTotals.out))}</b> ödeme (${d.overdue.length} kalem) — ${d.includeOverdue ? "başlangıca eklendi" : "tahmine dahil değil"}</summary><div class="hof-rep-table"><table class="hof-table"><tbody>${d.overdue.map(row => `<tr><td>${esc(HOF.formatDate(row.date))}</td><td>${esc(ROW_LABELS[row.source] || row.source)}</td><td><b>${esc(row.label)}</b>${row.party ? `<small>${esc(row.party)}</small>` : ""}</td><td class="num hof-cash-in">${row.direction === "in" ? esc(money(row.amount)) : ""}</td><td class="num hof-cash-out">${row.direction === "out" ? esc(money(row.amount)) : ""}</td></tr>`).join("")}</tbody></table></div></details>`
      : "";
    return `${filters}
      ${statTiles([
        // K10 (plan §8.9): başlangıç = Nakit Kasa + Gerçek Banka; Hesabı Atanmamış Eski Hareketler ayrı, başlangıca girmez.
        { label: "Bugünkü Nakit ve Banka", html: moneyHtml(d.cashToday), help: d.start && d.start.realBank !== null && d.start.realBank !== undefined ? `Nakit Kasa ${esc(money(d.start.cash))} · ${esc(d.start.labels?.realBank || "Gerçek Banka")} ${d.start.defined ? esc(money(d.start.realBank)) : "—"}` : "" },
        // Hesabı Atanmamış: bugüne kadarki satırlar (Banka Genel Bakış ile aynı formül). Eski sürümden kalan ileri tarihli satır ayrı bilgi; akışta
        // kendi gününde beklenen hareket olarak, ayrı kaynak adıyla ("Hesabı Atanmamış (ileri tarihli)"; Kasa değil) yer alır.
        d.start && (Math.abs(d.start.unassigned || 0) > 0.005 || d.start.unassignedFuture) ? { label: d.start.labels?.unassigned || "Hesabı Atanmamış Eski Hareketler", html: moneyHtml(d.start.unassigned || 0), help: `Başlangıca girmez; Banka → Hesabı Atanmamış'tan hesaba bağlayın${d.start.unassignedFuture ? ` · tarihi gelmemiş ${d.start.unassignedFuture.count} eski hareket (${esc(money(d.start.unassignedFuture.total))}, ilk ${esc(HOF.formatDate(d.start.unassignedFuture.firstDate))}) bu tutara girmez; akışta kendi gününde “${esc(ROW_LABELS.legacy)}” satırıdır` : ""}` } : null,
        { label: "Beklenen Giriş", html: moneyHtml(d.totals.in), tone: "is-in" },
        { label: "Beklenen Çıkış", html: moneyHtml(d.totals.out), tone: "is-out" },
        // 2.1.0 temel sürüm (K10): projeksiyonun bakiyesi Nakit Kasa + Gerçek Banka'dır; adlar "kasa" demez (PDF ve Excel ile aynı).
        { label: `Tahmini Nakit ve Banka · ${HOF.formatDate(d.to)}`, html: moneyHtml(d.closing), tone: d.closing < 0 ? "is-bad" : "" },
        { label: "En Düşük Tahmini Nakit ve Banka", html: moneyHtml(low.balance), help: `${esc(HOF.formatDate(low.date))}${d.negative ? ` · <span class="hof-pulse-flag is-late">${ICONS.warn}nakit ve banka eksiye düşüyor</span>` : ""}`, tone: d.negative ? "is-bad" : "" },
      ])}
      <figure class="hof-rep-chart" data-chart aria-label="Tahmini nakit ve banka grafiği"></figure>
      ${overdue}
      ${d.periods ? periodTable(d) : `<div class="hof-rep-table"><table class="hof-table"><thead><tr><th>Vade</th><th>Kaynak</th><th>Açıklama</th><th class="num">Giriş</th><th class="num">Çıkış</th><th class="num">Beklenen Nakit ve Banka</th></tr></thead><tbody>
        <tr class="is-opening"><td>${esc(HOF.formatDate(d.from))}</td><td></td><td><b>Başlangıç</b><small>Bugünkü nakit ve banka${d.carried.in || d.carried.out ? " + başlangıca kadar beklenenler" : ""}${d.includeOverdue ? " + gecikmişler" : ""}</small></td><td></td><td></td><td class="num"><b>${esc(money(d.opening))}</b></td></tr>
        ${rows || '<tr><td colspan="6" class="hof-empty">Bu aralıkta beklenen tahsilat ya da ödeme yok.</td></tr>'}
      </tbody></table></div>`}
      ${d.rowTotal > d.rows.length ? `<p class="hof-rep-note">Ekranda ilk ${d.rows.length.toLocaleString("tr-TR")} satır; tamamı PDF ve Excel'de.</p>` : ""}
      <p class="hof-rep-note">Aynı gün önce ödemeler yazılır (en düşük bakiye ihtiyatlı hesaplanır). Tarihler takvim günüdür.</p>`;
  }
  // Dönem toplamları (gün / hafta / ay): giriş, çıkış, net ve dönem sonu tahmini nakit ve banka.
  function periodTable(d) {
    const head = { day: "Gün", week: "Hafta", month: "Ay" }[d.group] || "Dönem";
    const rows = d.periods.map(period => `<tr><td><b>${esc(period.label)}</b><small>${period.count} hareket</small></td><td class="num hof-cash-in">${period.in ? esc(money(period.in)) : ""}</td><td class="num hof-cash-out">${period.out ? esc(money(period.out)) : ""}</td><td class="num ${period.net < 0 ? "hof-cash-out" : ""}">${esc(money(period.net))}</td><td class="num ${period.closing < 0 ? "hof-cash-out" : ""}"><b>${esc(money(period.closing))}</b></td></tr>`).join("");
    return `<div class="hof-rep-table"><table class="hof-table"><thead><tr><th>${head}</th><th class="num">Giriş</th><th class="num">Çıkış</th><th class="num">Net</th><th class="num">Dönem Sonu Nakit ve Banka</th></tr></thead><tbody>
      <tr class="is-opening"><td><b>Başlangıç</b><small>${esc(HOF.formatDate(d.from))}</small></td><td></td><td></td><td></td><td class="num"><b>${esc(money(d.opening))}</b></td></tr>
      ${rows || '<tr><td colspan="5" class="hof-empty">Bu aralıkta beklenen tahsilat ya da ödeme yok.</td></tr>'}</tbody></table></div>`;
  }
  // Tahmini nakit ve banka: basamaklı çizgi (bakiye yalnız hareket günlerinde değişir), sıfır çizgisi, en düşük nokta; üzerine
  // gelince o günün girişi/çıkışı ve bakiyesi.
  function wireChart(figure, d) {
    if (!figure) return;
    const points = [{ date: d.from, balance: d.opening, in: 0, out: 0 }, ...d.days.map(day => ({ date: day.date, balance: day.balance, in: day.in, out: day.out }))];
    const end = d.to || points.at(-1).date;
    if (points.at(-1).date < end) points.push({ date: end, balance: points.at(-1).balance, in: 0, out: 0, tail: true });
    const W = 880;
    const H = 190;
    const pad = { l: 64, r: 16, t: 14, b: 26 };
    const t0 = Date.parse(`${points[0].date}T00:00:00Z`);
    const t1 = Math.max(t0 + 86_400_000, Date.parse(`${end}T00:00:00Z`));
    const values = points.map(point => point.balance);
    // Eksen: sıfırı içeren, yuvarlak adımlı (1 / 2 / 2,5 / 5 × 10ⁿ) 3–6 çizgi.
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const raw = Math.max(1, max - min) / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(factor => factor * power).find(candidate => candidate >= raw);
    const lo = Math.floor(min / step) * step;
    const hi = Math.max(lo + step, Math.ceil(max / step) * step);
    const x = date => pad.l + ((Date.parse(`${date}T00:00:00Z`) - t0) / (t1 - t0)) * (W - pad.l - pad.r);
    const y = value => pad.t + (1 - (value - lo) / (hi - lo)) * (H - pad.t - pad.b);
    let path = `M${x(points[0].date).toFixed(1)},${y(points[0].balance).toFixed(1)}`;
    for (let index = 1; index < points.length; index += 1) path += `H${x(points[index].date).toFixed(1)}V${y(points[index].balance).toFixed(1)}`;
    const base = y(Math.max(lo, Math.min(hi, 0)));
    const area = `${path}V${base.toFixed(1)}H${x(points[0].date).toFixed(1)}Z`;
    const ticks = [];
    for (let value = lo; value <= hi + step / 2; value += step) ticks.push(Math.round(value / step) * step);
    const mid = new Date((t0 + t1) / 2).toISOString().slice(0, 10);
    const low = d.lowest;
    figure.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tahmini nakit ve banka ${HOF.formatDate(d.from)} – ${HOF.formatDate(end)}; en düşük ${money(low.balance)} (${HOF.formatDate(low.date)})">
        ${ticks.map(value => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}" class="${value === 0 ? "hof-chart-zero" : "hof-chart-grid"}"/><text x="${pad.l - 8}" y="${(y(value) + 3.5).toFixed(1)}" class="hof-chart-tick" text-anchor="end">${value === 0 ? "₺0" : esc(compactMoney(value))}</text>`).join("")}
        <path d="${area}" class="hof-chart-area"/>
        <path d="${path}" class="hof-chart-line"/>
        <circle cx="${x(low.date).toFixed(1)}" cy="${y(low.balance).toFixed(1)}" r="4.5" class="hof-chart-low ${low.balance < 0 ? "is-bad" : ""}"/>
        ${[points[0].date, mid, end].map((date, index) => `<text x="${x(date).toFixed(1)}" y="${H - 7}" class="hof-chart-tick" text-anchor="${index === 0 ? "start" : index === 2 ? "end" : "middle"}">${esc(HOF.formatDate(date))}</text>`).join("")}
        <line class="hof-chart-cross" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
        <rect x="${pad.l}" y="${pad.t}" width="${W - pad.l - pad.r}" height="${H - pad.t - pad.b}" fill="transparent" data-hit/>
      </svg><div class="hof-chart-tip" hidden></div><figcaption>Tahmini Nakit ve Banka · ${esc(HOF.formatDate(d.from))} – ${esc(HOF.formatDate(end))}</figcaption>`;
    const svg = figure.querySelector("svg");
    const tip = figure.querySelector(".hof-chart-tip");
    const cross = figure.querySelector(".hof-chart-cross");
    const hit = figure.querySelector("[data-hit]");
    const show = event => {
      const box = svg.getBoundingClientRect();
      const px = ((event.clientX - box.left) / box.width) * W;
      const time = t0 + ((px - pad.l) / (W - pad.l - pad.r)) * (t1 - t0);
      let point = points[0];
      for (const item of points) if (Date.parse(`${item.date}T00:00:00Z`) <= time) point = item;
      const cx = x(point.date);
      cross.setAttribute("x1", cx);
      cross.setAttribute("x2", cx);
      cross.setAttribute("visibility", "visible");
      tip.hidden = false;
      tip.replaceChildren();
      const value = document.createElement("b");
      value.textContent = money(point.balance);
      const date = document.createElement("span");
      date.textContent = point.tail ? `${HOF.formatDate(point.date)} (dönem sonu)` : HOF.formatDate(point.date);
      tip.append(value, date);
      if (point.in || point.out) {
        const moves = document.createElement("small");
        moves.textContent = `giriş ${money(point.in)} · çıkış ${money(point.out)}`;
        tip.append(moves);
      }
      const left = (cx / W) * box.width;
      tip.style.left = `${Math.min(box.width - 150, Math.max(0, left - 70))}px`;
    };
    hit.addEventListener("pointermove", show);
    hit.addEventListener("pointerleave", () => {
      tip.hidden = true;
      cross.setAttribute("visibility", "hidden");
    });
  }

  // --- Çek / Senet ---
  function chequeView(s) {
    const params = { direction: s.direction, status: s.status, from: s.from, to: s.to };
    const filters = `<div class="hof-rep-bar"><div class="hof-rep-range"><div class="hof-rep-presets">${[
      ["", "Tümü"],
      ["in", "Alınan"],
      ["out", "Verilen"],
    ]
      .map(([id, label]) => `<button type="button" class="hof-rep-chip ${s.direction === id ? "is-on" : ""}" data-direction="${id}">${label}</button>`)
      .join("")}</div>
      <select data-field="status" aria-label="Durum"><option value="open" ${s.status === "open" ? "selected" : ""}>Açık (portföyde / ödenecek)</option><option value="overdue" ${s.status === "overdue" ? "selected" : ""}>Vadesi Geçmiş</option><option value="soon" ${s.status === "soon" ? "selected" : ""}>7 Gün İçinde</option><option value="" ${!s.status ? "selected" : ""}>Tüm Durumlar</option><option value="collected" ${s.status === "collected" ? "selected" : ""}>Tahsil Edildi</option><option value="endorsed" ${s.status === "endorsed" ? "selected" : ""}>Ciro Edildi</option><option value="paid" ${s.status === "paid" ? "selected" : ""}>Ödendi</option><option value="bounced" ${s.status === "bounced" ? "selected" : ""}>Karşılıksız / İade</option></select>
      <span data-rep-dates style="display: contents"><label class="hof-rep-date"><span>Vade Başı</span><input type="date" data-range="from" value="${esc(s.from)}"></label><label class="hof-rep-date"><span>Vade Sonu</span><input type="date" data-range="to" value="${esc(s.to)}"></label></span>
      <button type="button" class="hof-button hof-button-small" data-run>Raporu Getir</button></div>
      ${exportButtons(`/api/workspace/cheques/liste.pdf?${query(params)}`, `/api/workspace/cheques/export.xlsx?${query(params)}`, "Çek / Senet Raporu")}</div>`;
    if (!s.data) return `${filters}<p class="hof-empty">Portföy hazırlanıyor…</p>`;
    const d = s.data;
    const sum = d.summary;
    const rows = d.cheques
      .map(row => `<tr data-cheque-row="${esc(row.id)}" tabindex="0" class="is-${esc(row.dueStateKey)}"><td>${esc(HOF.formatDate(row.dueDate))}${row.open ? `<small class="hof-rep-days is-${esc(row.dueStateKey)}">${row.days < 0 ? `${Math.abs(row.days)} gün geçti` : row.days === 0 ? "bugün" : `${row.days} gün`}</small>` : ""}</td><td>${esc(row.directionLabel)} ${esc(row.instrumentLabel.toLocaleLowerCase("tr-TR"))}</td><td>${esc(row.serialNo || "—")}${row.bank ? `<small>${esc(row.bank)}</small>` : ""}</td><td><b>${esc(row.party)}</b>${row.status === "endorsed" && row.endorseAccountName ? `<small>→ ${esc(row.endorseAccountName)}</small>` : ""}</td><td><span class="hof-chq-status is-${esc(row.status)}">${esc(row.statusLabel)}</span></td><td class="num"><b>${esc(money(row.amount))}</b></td></tr>`)
      .join("");
    return `${filters}
      ${statTiles([
        { label: "Portföyde (alınan)", html: moneyHtml(sum.in.open.amount), help: `${sum.in.open.count} evrak`, tone: "is-in" },
        { label: "Ödenecek (verilen)", html: moneyHtml(sum.out.open.amount), help: `${sum.out.open.count} evrak`, tone: "is-out" },
        { label: "Vadesi Geçmiş", html: moneyHtml(sum.in.overdue.amount + sum.out.overdue.amount), help: `${sum.in.overdue.count + sum.out.overdue.count} evrak`, tone: sum.in.overdue.count + sum.out.overdue.count ? "is-bad" : "" },
        { label: "7 Gün İçinde", html: moneyHtml(sum.in.today.amount + sum.in.soon.amount + sum.out.today.amount + sum.out.soon.amount), help: "bugün dahil" },
        // Alınanla verilen birbirine eklenmez (S-258-16).
        d.listed.in && d.listed.out ? { label: "Listelenen", html: `${d.listed.count} evrak`, help: `alınan ${money(d.listed.in)} · verilen ${money(d.listed.out)}` } : { label: "Listelenen", html: moneyHtml(d.listed.amount), help: `${d.listed.count} evrak` },
      ])}
      <div class="hof-rep-table"><table class="hof-table"><thead><tr><th>Vade</th><th>Evrak</th><th>No / Banka</th><th>Kimden / Kime</th><th>Durum</th><th class="num">Tutar</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="hof-empty">Bu süzgeçte evrak yok.</td></tr>'}</tbody></table></div>
      ${d.hasMore ? `<p class="hof-rep-note">Ekranda ilk ${d.cheques.length.toLocaleString("tr-TR")} evrak; tamamı PDF ve Excel'de.</p>` : ""}`;
  }

  // quiet (v2.0.11, canlı yenileme): tablo "Yükleniyor"a düşmeden yerinde tazelenir.
  async function run({ quiet = false } = {}) {
    if (!report) return;
    const tab = report.tab;
    const s = state();
    if (!quiet || !s.data) {
      s.data = null;
      renderReport();
    }
    try {
      if (tab === "mizan") {
        s.data = s.account ? await HOF.api(`/api/workspace/overview/ekstre?${query({ account: s.account.id, from: s.from, to: s.to })}`) : await HOF.api(`/api/workspace/overview/mizan?${query({ from: s.from, to: s.to, type: s.type, side: s.side, idle: s.idle ? "1" : "", q: s.q, limit: 1000 })}`);
      } else if (tab === "vade") s.data = await HOF.api(`/api/workspace/overview/vade-takip?${query({ ...(s.preset ? { preset: s.preset } : { from: s.from, to: s.to }), direction: s.direction, sources: s.sources.join(","), q: s.q, late: s.late ? "" : "0" })}`);
      else if (tab === "flow") s.data = await HOF.api(`/api/workspace/overview/nakit-akisi?${query({ from: s.from, to: s.to, overdue: s.overdue ? "1" : "", group: s.group })}`);
      else s.data = await HOF.api(`/api/workspace/cheques?${query({ direction: s.direction, status: s.status, from: s.from, to: s.to, limit: 1000 })}`);
    } catch (error) {
      HOF.toastError(error);
      s.data = null;
      const node = root();
      if (node && report.tab === tab) node.querySelector(".hof-empty")?.replaceChildren(document.createTextNode(error.message));
      return;
    }
    if (report && report.tab === tab) renderReport({ background: quiet });
  }
  // Vade takip satırı: kaynağı açılır. Tablodaki kayıt açık veri oturumundaysa pencere kapanır ve kayıt tabloda seçilir.
  // 2.4.5 madde 6a: taksit, çek / senet, fatura, planlı banka ve cari satırları Tahsilat Takvimi pil kartı ve zille AYNI yardımcıdan açılır (hof-promises.js
  // HOF.dues.openRef: Taksit Kartı, Çek / Senet Kartı, Fatura Kartı, Banka → Planlı İşlemler, Cari). Önceden fatura ve planlı banka satırına tıklanınca hiçbir şey olmuyordu.
  function openRef(ref) {
    if (!ref) return;
    if (HOF.dues?.openRef?.(ref)) return;
    if (ref.type === "cash") return HOF.can("cash.view") ? document.querySelector('#hof-sidecard [data-action="cash"]')?.click() : null;
    if (ref.type === "record" && ref.key) {
      if (ref.current === false) return HOF.toast(`Bu kayıt “${ref.sessionName || "başka bir"}” sayfasında. ${HOF.home ? "Tablonun başındaki sayfa düğmesinden" : "Ortadaki sayfa şeridinden"} o sayfayı açıp bakın.`, { type: "info" });
      report?.modal?.close();
      return HOF.revealRecord?.(ref.key, { tab: ref.tab || "", names: [ref.person] });
    }
  }
  function onReportClick(event) {
    // v2.0.23 (Bulgu 3): "Tüm Raporlar" sekmesi (rapor merkezi) kendi tıklamalarını işler. Buradaki genel işleyici onun
    // dönem düğmelerini de yakalayıp sekmeyi baştan kuruyordu: seçili cari siliniyor, bir tıkta 6 istek gidiyordu.
    // Olayın yolu tıklama anında okunur: rapor merkezi düğmeyi işlerken ekranı yeniden çizdiği için düğme o an sayfadan
    // kopmuş olur ve closest() rapor merkezini bulamaz.
    if (event.composedPath().some(node => node instanceof Element && node.hasAttribute("data-rc"))) return;
    const target = event.target.closest("button, [data-account-row], [data-cheque-row], [data-due-row], [data-dormant-row]");
    if (!target || !report) return;
    const s = state();
    if (target.dataset.tab) {
      report.tab = target.dataset.tab;
      renderReport();
      if (!PANE_TABS.has(report.tab) && !state().data) run();
      return;
    }
    if (target.dataset.dueRow !== undefined) return openRef(s.data?.rows?.[Number(target.dataset.dueRow)]?.ref);
    if (target.dataset.dormantRow !== undefined) return openRef(s.data?.dormant?.[Number(target.dataset.dormantRow)]?.ref);
    if (target.dataset.openAccount) return HOF.accounts?.open(target.dataset.openAccount);
    // 2.5.5: karşılığı girilmemiş bütün ödemeler (listedeki arama ve süzgeçten bağımsız); kayıttan sonra liste yenilenir.
    if (target.dataset.writeExpense !== undefined) return HOF.accounts?.writeExpense({ onDone: () => report?.tab === "vade" && run({ quiet: true }) });
    // 2.4.5 K6d.1: Cari Ekstre'den Ayrıntılı Ekstre — cari kartındaki düğmeyle aynı yol (Tüm Raporlar → Cari Ekstre, bu cari, "Fatura Kalemlerini Göster" işaretli).
    if (target.dataset.detailStatement) return HOF.reportCenter?.open("cari-ekstre", { account: { id: target.dataset.detailStatement, name: s.data?.account?.name || "" }, params: { items: "1" } });
    if (target.dataset.go === "accounts") return HOF.accounts?.open();
    if (target.dataset.preset) {
      Object.assign(s, { preset: target.dataset.preset }, presetRange(target.dataset.preset));
      if (report.tab === "mizan") rememberMizanRange(s);
      return run();
    }
    if (target.dataset.direction !== undefined) {
      s.direction = target.dataset.direction;
      return run();
    }
    if (target.hasAttribute("data-run")) {
      // "Tüm zamanlar" seçiliyken başlangıç kutusu boş görünür (01.01.1976 yazmaz); boş bırakılırsa o aralık sürer.
      const from = root().querySelector('[data-range="from"]')?.value || (s.preset === "all" ? s.from : "");
      const to = root().querySelector('[data-range="to"]')?.value || "";
      if (report.tab !== "cheques" && report.tab !== "vade" && (!from || !to)) return HOF.toast("Başlangıç ve bitiş tarihini seçin.", { type: "error" });
      if (from && to && from > to) return HOF.toast("Başlangıç tarihi bitiş tarihinden sonra olamaz.", { type: "error" });
      Object.assign(s, { from, to, preset: "" });
      if (report.tab === "mizan") rememberMizanRange(s);
      const q = root().querySelector("[data-q]");
      if (q) s.q = q.value.trim();
      return run();
    }
    if (target.hasAttribute("data-back")) {
      s.account = null;
      return run();
    }
    if (target.dataset.accountRow) {
      const row = s.data?.rows?.find(item => item.id === target.dataset.accountRow);
      s.account = { id: target.dataset.accountRow, name: row?.name || "" };
      return run();
    }
    if (target.dataset.chequeRow && HOF.can("cheques.view")) return HOF.cheques?.open({ id: target.dataset.chequeRow });
  }
  function onReportChange(event) {
    if (!report) return;
    const s = state();
    if (event.target.dataset.source) {
      // Kaynak seçimi: hepsi seçiliyse süzgeç yok (yeni kaynak eklenince kendiliğinden görünür); en az bir kaynak kalır.
      const boxes = [...root().querySelectorAll("[data-source]")];
      const picked = boxes.filter(box => box.checked).map(box => box.dataset.source);
      if (!picked.length) {
        event.target.checked = true;
        return HOF.toast("En az bir kaynak seçili kalmalı.", { type: "info" });
      }
      s.sources = picked.length === boxes.length ? [] : picked;
      return run();
    }
    const field = event.target.dataset.field;
    if (!field) return;
    s[field] = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    run();
  }

  // ---------- Kurulum ----------
  HOF.overview = { reload: load, openReports, data: () => data };
  HOF.whenReady(() => {
    load();
    HOF.onDom(() => {
      if (!data || !canCard()) return;
      const welcome = document.querySelector(".main-shell .content-wrap > .welcome-row");
      const node = document.getElementById("hof-pulse");
      if (welcome && (!node || node.parentNode !== welcome)) render();
      if (stale && boxesOnScreen()) refreshExtra(); // pencere kapandı
    });
    // Canlı: para ya da stok değişince sunucu herkese (işlemi yapan dahil) tek olay yayımlar. v2.0.22: başka personel
    // sürekli kayıt girerken kart en sık 2 sn'de bir yenilenir (HOF.refresher; sürerken gelen olaylar tek yenilemede).
    const cardSoon = HOF.refresher(load, { delay: 200, gap: 2000 });
    HOF.on("live:overview.changed", () => {
      cardSoon();
      refreshExtra();
    });
    // Raporlar penceresi açıksa (Cari ekstre/mizan, Vade takip, Nakit akışı, Çek/Senet sekmeleri) gösterilen rapor da
    // yenilenir (v2.0.11); "Tüm raporlar" ve "Tablo raporları" sekmeleri kendi yenilemesini yapar.
    const reportSoon = HOF.refresher(() => (report?.modal && !PANE_TABS.has(report.tab) && state()?.data ? run({ quiet: true }) : null), { delay: 400, gap: 2000 });
    HOF.onLedger(["cash", "accounts", "plans", "stock", "cheques", "bank", "invoices"], detail => (detail?.local ? reportSoon.now() : reportSoon()), 400);
    HOF.on("live:resync", () => reloadSoon(200));
    // 2.5.2 BKT-2 F2: kaldığı yerden süren yeniden bağlanmada (resumed; kaçırılanlar zaten geldi) kart yeniden yüklenmez, yalnız "canlı" işareti çizilir.
    HOF.on("live:hello", data => {
      live = true;
      if (data?.resumed) render();
      else reloadSoon(300);
    });
    HOF.on("live:disconnected", () => {
      live = false;
      render();
    });
    // Yetki değişince (yönetici rolü ya da kişiye özel yetkiyi değiştirdi; hof-workspace.js /me'yi yeniden alır) kart
    // kendini açar ya da kaldırır.
    HOF.on("user-changed", () => load());
    // Gün dönümü ve uzun arka plan: vade durumları (gecikmiş/bugün) takvim gününe bağlıdır.
    let day = todayIso();
    setInterval(() => {
      if (todayIso() !== day) {
        day = todayIso();
        load();
        refreshExtra();
      }
    }, 60_000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || Date.now() - loadedAt <= 60_000) return;
      load();
      refreshExtra();
    });
  });
})();
