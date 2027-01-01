// ANA EKRAN SAYIMI — tarayıcıda çalışan okuyucu (ana-ekran-sayim.mjs'in yardımcısı). Düzenden bağımsızdır: denetimi YERİYLE değil KİMLİĞİYLE tanır (id, data-*, sınıf, erişilebilir ad);
// bilgiyi bugünkü adıyla (kutu, rozet, özet, kolon, kart alanı…) toplar ve ayrıca ekranda görünen bütün yazıları tek listede verir (yeni düzende kabı değişen bilgi oradan bulunur).
/* global window, document, getComputedStyle, innerWidth, innerHeight */
export function sayfaKitapligi() {
  if (window.__sayim) return;
  const KIMLIKLI = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  // Rastgele kimlikler ve kayıt anları (gerçek saatle damgalananlar var: belge, yedek, oturum) her koşuda değişir; sabit yazıya çevrilir.
  const duz = s => String(s ?? "").replace(KIMLIKLI, "<kimlik>").replace(/\b(oturum|serbest|ofis)-[0-9a-f]{8,}\b/g, "$1-<kimlik>").replace(/\b\d{2}\.\d{2}\.\d{4}[ ,·]+\d{2}:\d{2}(:\d{2})?/g, "<an>").replace(/\b(\d+ (sn|saniye|dk|dakika|saat|gün) önce|az önce|dün|şimdi)(?![\p{L}])/gu, "<ne kadar> önce").replace(/[^\s"“”]*ana-ekran-sayim-[A-Za-z0-9]{6}[^\s"“”]*/g, "<klasör>").replace(/\s+/g, " ").trim();
  const DENETIM = "button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=menuitem],[role=menuitemradio],[role=option],[role=scrollbar],summary,[contenteditable=true],th";
  // Kimlik sayılmayan nitelikler: React'in yeri, geçici imza, ton, görünürlük durumu.
  const SAYILMAZ = new Set(["data-loc", "data-hof-ui", "data-signature", "data-tone", "data-hof-show", "data-hof-ready", "data-sayim", "data-shown", "data-hof-search", "data-stamp", "data-title", "data-tip", "data-hof-title"]);
  const DURUM_SINIFI = /^(is-|has-|hof-has-|active$|selected$|compact$|small$|open$|disabled$)/;
  const gorunur = (n, saydam = false) => {
    const r = n.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    return n.checkVisibility({ visibilityProperty: true, opacityProperty: !saydam, contentVisibilityAuto: true });
  };
  const siniflar = n => String(n.className?.baseVal ?? n.className ?? "").split(/\s+/).filter(c => c && !DURUM_SINIFI.test(c) && !/[[\]:/]/.test(c));
  /** Denetimin kimliği: id → data-* → adlandırılmış sınıf → (React'in sınıfsız düğmesi) kabının sınıfı. */
  function kimlik(n) {
    if (n.tagName === "TH") return "kolon";
    const tur = n.getAttribute("role") || n.tagName.toLowerCase();
    // Form alanı, pencere başlığı ve öneri listesinin kimliğinde rastgele kuyruk var (hof-f-<alan>-x7k2p); alan adı kalır, kuyruk atılır.
    const kok = /^(hof-f-.+|hof-modal-title|hof-sector-list)-[a-z0-9]{1,6}$/.exec(n.id || "");
    if (kok) return `#${kok[1]}`;
    if (n.id && !/\d{3,}|[0-9a-f]{8}/.test(n.id)) return `#${n.id}`;
    const veri = [...n.attributes].filter(a => a.name.startsWith("data-") && !SAYILMAZ.has(a.name)).map(a => `${a.name.slice(5)}${a.value ? `=${duz(a.value).slice(0, 80)}` : ""}`);
    if (veri.length) return `[${veri.sort().join(" ")}]`;
    if (n.name) return `${tur}@${n.name}`;
    const c = siniflar(n);
    if (c.length) return `${tur}.${c[0]}`;
    let k = n.parentElement;
    while (k && !siniflar(k).length && !k.id) k = k.parentElement;
    return `${k ? (k.id ? `#${k.id}` : `.${siniflar(k)[0]}`) : ""}>${tur}`;
  }
  /** Kabın yazısı, metin düğümü metin düğümü (stille büyütülmüş harf ve kapalı menü yazısı da aynı çıkar). hepsi: gizli parçalar dahil. */
  const parcalar = (kok, hepsi = false) => {
    const out = [];
    const gez = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT);
    while (gez.nextNode()) {
      const p = gez.currentNode.parentElement;
      if (!p || p.closest("script,style,noscript,option,svg")) continue;
      if (gez.currentNode.nodeValue.trim() && (hepsi || gorunur(p, true))) out.push(gez.currentNode.nodeValue);
    }
    return out;
  };
  const topla = (kok, hepsi) => duz(parcalar(kok, hepsi).join(" "));
  const yazi = n => {
    if (n.matches("input,textarea")) return duz(n.placeholder || "");
    if (n.matches("select")) return "";
    return topla(n, true);
  };
  const ipucu = n => duz(n.getAttribute("aria-label") || n.getAttribute("title") || "");
  const pencereler = () => [...document.querySelectorAll(".hof-modal-backdrop,[role=dialog]")].filter(n => gorunur(n) && !n.parentElement?.closest(".hof-modal-backdrop,[role=dialog]"));
  const sohbet = () => [...document.querySelectorAll("#hof-chat")].filter(n => gorunur(n));
  const ustPencere = () => pencereler().at(-1) || sohbet()[0] || null;
  /** Görünen yazılar: her metin düğümü bir kez, sıra önemsiz. Birden çok yinelenen (kayan şerit) tek sayılır. */
  function yazilar(kok) {
    const out = new Set();
    const gez = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT);
    const bak = new Map();
    while (gez.nextNode()) {
      const p = gez.currentNode.parentElement;
      const t = duz(gez.currentNode.nodeValue);
      if (!t || !p || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(p.tagName)) continue;
      if (!bak.has(p)) bak.set(p, gorunur(p));
      if (bak.get(p)) out.add(t);
    }
    return [...out].sort();
  }
  function denetimler(kok) {
    const list = [];
    const say = new Map();
    for (const n of kok.querySelectorAll(DENETIM)) {
      if (n.closest("svg,noscript")) continue;
      if (n.tagName === "TH" && !n.closest(".dynamic-table,.hof-free,[class*=hof-free]")) continue;
      if (window.__sayimSakin && n.closest("#hof-notices,#hof-toasts,.hof-toast,#hof-license-bar")) continue;
      const satirda = Boolean(n.closest("tbody tr"));
      const k = kimlik(n);
      const ad = yazi(n).slice(0, 160);
      const erisim = ipucu(n).slice(0, 160);
      const anahtar = `${k}|${ad}|${erisim}`;
      const kez = (say.get(anahtar) || 0) + 1;
      say.set(anahtar, kez);
      if (kez > 1 && n.closest(".hof-payment-promises")) continue; // kayan şerit her hapı iki kez basar
      const g = gorunur(n) ? "açık" : gorunur(n, true) ? "üstüne gelince" : "kapalı";
      list.push({ n, kimlik: k, ad, erisim, tur: n.tagName.toLowerCase() + (n.type && n.tagName !== "BUTTON" ? `:${n.type}` : ""), etkin: !(n.disabled || n.getAttribute("aria-disabled") === "true"), gorunur: g, kez, satirda });
    }
    return list;
  }
  /** Tıklanabilir mi: görünür alana getirilince ortasındaki nokta kendisi (ya da içi) mi, ekranın dışında mı kalıyor? */
  function ortulu(n) {
    n.scrollIntoView({ block: "center", inline: "center" });
    const r = n.getBoundingClientRect();
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const u = document.elementFromPoint(x, y);
    return Boolean(u && !(u === n || n.contains(u) || u.contains(n) || u.closest("label")?.contains(n)));
  }
  const metin = n => (n ? topla(n) : "");
  const hepsi = s => [...document.querySelectorAll(s)].filter(n => gorunur(n));
  /** Ekrandaki bilgiler: tür + ad → değer. */
  function bilgiler() {
    const out = [];
    const koy = (tur, ad, deger) => (ad || deger) && !out.some(b => b.tur === tur && b.ad === ad && b.deger === deger) && out.push({ tur, ad: duz(ad), deger: duz(deger) });
    const parca = (kok, s) => metin(kok.querySelector(s));
    for (const n of hepsi("[data-pulse-go]")) koy("kutu", parca(n, ".hof-pulse-label") || n.dataset.pulseGo, [parca(n, ".hof-pulse-value"), parca(n, ".hof-pulse-sub")].filter(Boolean).join(" | ") || metin(n));
    for (const n of hepsi("[data-badge]")) koy("rozet", n.dataset.badge, metin(n));
    for (const n of hepsi(".hof-bell-badge")) koy("rozet", "bildirim", metin(n));
    for (const n of hepsi(".hof-pulse-time")) koy("üst", "bağlantı", metin(n));
    for (const n of hepsi("[data-kpi]")) koy("özet", parca(n, ".hof-summary-label") || n.dataset.kpi, [parca(n, ".hof-summary-value"), parca(n, ".hof-summary-help")].join(" | "));
    for (const n of hepsi(".hof-payment-promises-heading small")) koy("takvim", "başlık", metin(n));
    for (const n of document.querySelectorAll(".hof-payment-pill")) if (gorunur(n)) koy("takvim", parca(n, "b"), `${parca(n, ".hof-payment-pill-text span")} | ${parca(n, ".hof-payment-pill-state")}`);
    for (const n of hepsi(".stat-card")) koy("sayaç", parca(n, ".eyebrow"), metin(n).replace(parca(n, ".eyebrow"), ""));
    for (const n of hepsi("#hof-company .hof-session-current strong")) koy("üst", "şirket", metin(n));
    for (const n of hepsi(".topbar .eyebrow")) koy("üst", "tarih", metin(n));
    for (const n of hepsi(".page-title")) koy("üst", "sayfa başlığı", metin(n));
    for (const n of hepsi(".brand-lockup")) koy("üst", "marka", metin(n));
    for (const n of hepsi(".hof-user-info")) koy("üst", "kullanıcı", metin(n));
    for (const n of hepsi(".hof-side-text")) koy("menü", n.closest("[data-action]")?.dataset.action || "", metin(n));
    for (const n of hepsi(".hof-page")) koy("sayfa", parca(n, "b"), metin(n.querySelector("small")));
    for (const n of hepsi(".category-tab")) koy("sekme", duz(n.dataset.label || n.dataset.group || n.firstChild?.textContent), metin(n.querySelector("span:last-of-type")) || metin(n));
    for (const n of hepsi(".sync-card")) koy("durum kartı", "", metin(n));
    for (const n of hepsi(".panel-meta")) koy("tablo", "açıklama", metin(n));
    for (const n of hepsi(".panel-title")) koy("tablo", "başlık", metin(n));
    for (const n of hepsi("#hof-pager > span")) koy("tablo", "sayfalama", metin(n));
    for (const n of hepsi(".panel-footer span")) koy("tablo", "altlık", metin(n));
    for (const t of hepsi(".dynamic-table")) {
      koy("tablo", "kolonlar", [...t.querySelectorAll("thead th")].map(metin).join(" ¦ "));
      for (const tr of t.querySelectorAll("tbody tr")) if (gorunur(tr)) koy("satır", tr.dataset.hofKey || metin(tr.cells[0]), [...tr.cells].map(metin).join(" ¦ ") + (tr.classList.contains("hof-row-check") ? " ¦ [şüpheli]" : ""));
    }
    for (const n of hepsi(".detail-header")) koy("kart", "başlık", metin(n));
    for (const n of hepsi(".detail-label")) koy("kart", metin(n), metin(n.parentElement.querySelector(".detail-value")));
    for (const [s, ad] of [["#hof-checks", "akıllı denetim"], ["#hof-case-plan", "taksit planı"], ["#hof-documents", "belgeler"], ["#hof-activity", "işlem geçmişi"], [".hof-missing-note,[class*=missing]", "bağlı tabloda yok"]]) for (const n of hepsi(s)) koy("kart", ad, metin(n));
    for (const n of hepsi("#hof-license-bar,.hof-license-notice,#hof-archive-bar,.hof-devir-arsiv-serit,[class*=reload-bar],[class*=update-bar]")) koy("şerit", n.id || siniflar(n)[0], metin(n));
    for (const n of hepsi("#hof-start,#hof-getting-started,[class*=getting-started]")) koy("başlangıç", n.id || siniflar(n)[0], metin(n));
    for (const n of hepsi("#hof-notices > *,.hof-toast")) koy("bildirim", "", metin(n).replace(/ \d+\/\d+$/, ""));
    return out;
  }
  /** Pencerenin (ya da verilen kabın) içi: başlık, sekmeler, düğmeler, satır sayısı, boş yazısı, yazının tamamı. */
  function pencere(kok) {
    if (!kok) return null;
    const d = denetimler(kok).filter(x => x.gorunur !== "kapalı");
    const t = s => [...kok.querySelectorAll(s)].filter(n => gorunur(n)).map(metin).filter(Boolean);
    return {
      baslik: t("h1,h2,.hof-modal-title")[0] || metin(kok).slice(0, 80),
      ust: t(".hof-modal-eyebrow,.eyebrow")[0] || "",
      dugmeler: d.filter(x => !x.satirda && !/^input|^select|^textarea/.test(x.tur)).map(x => `${x.kimlik} ${x.ad || x.erisim}${x.etkin ? "" : " (pasif)"}`),
      alanlar: d.filter(x => !x.satirda && /^input|^select|^textarea/.test(x.tur)).map(x => `${x.kimlik} ${x.ad || x.erisim}`.trim()),
      satirda: [...new Set(d.filter(x => x.satirda).map(x => (/=/.test(x.kimlik) ? x.kimlik.replace(/=[^ \]]+/g, "") : x.kimlik)))].sort(),
      kolonlar: t("thead th"),
      satir: [...kok.querySelectorAll("tbody tr,.hof-list-item,[role=listitem]")].filter(n => gorunur(n) && !n.querySelector(".hof-empty")).length,
      bos: t(".hof-empty,[class*=empty]").slice(0, 3),
      bekliyor: t(".hof-loading,[aria-busy=true]").length,
      yazi: parcalar(kok).map(duz).filter(Boolean).slice(0, 1200),
    };
  }
  window.__sayim = { denetimler, bilgiler, yazilar, pencere, ustPencere, pencereler, sohbet, ortulu, gorunur, kimlik, duz };
}
