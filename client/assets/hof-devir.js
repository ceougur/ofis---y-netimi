/* DestekOfis — Yıl Sonu Devri ekranları (2.5.2 D5 TUR 1; tasarım docs/devir/2.5.2-DEVAM/d5-tasarim.md; sunucu server/routes/devir.mjs — bu dosya sunucuya bir şey eklemez).
   İki sayfada yüklenir:
   - Yönetim (admin.html): "Yıl Sonu Devri" sekmesi — durum kutusu (arşivler, Devir Yedekleri, Devri Geri Al), beş adımlı sihirbaz (Başlangıç, Ön Denetim, Seçenekler, Ön İzleme, Onay),
     işlem ve sonuç, Devri Geri Al penceresi, Devir Raporu.
   - Ana sayfa (index.html): arşiv kipi şeridi ("/?arsiv=<yıl>"), arşivde yazma reddi ve devir bakım kapısının dört alanlı iletisi, 'bu dönem arşivde' notunun TEK ortak yardımcısı
     (HOF.devirArsiv.not), Nereye bağlantılarının ana sayfa tarafı ("/?devirGit=<hedef>").
   DEVİR NEDEN DURDU (kullanıcı 27.11.2026): devri durduran her neden dört alanla (Ne Oldu, Neden Duruyor, Ne Yapmalı, Nereye), hepsi birlikte; uyarılar ayrı başlıkta; iç kod gösterilmez.
   Saf kısım (D5-SAF-BASLA … D5-SAF-BITIS) DOM'a ve HOF'a dokunmaz; testler onu kaynaktan node:vm ile yükler (test/devir-d5-saf.test.mjs). */
(() => {
  "use strict";
  /* D5-SAF-BASLA */
  const D5 = (() => {
    const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ESC[char]);
    const gun = iso => (/^\d{4}-\d{2}-\d{2}/.test(String(iso || "")) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
    const sayi = value => new Intl.NumberFormat("tr-TR").format(Number(value) || 0);
    // İşlerin aşamaları (sunucunun asama alanı) → ekrandaki ad. Bilinmeyen aşama genel cümleyle gösterilir (iç ad ekrana çıkmaz).
    const ASAMALAR = {
      onizleme: [
        ["basladi", "Ön İzleme Başladı"],
        ["okuma", "Veri Okunuyor"],
        ["plan", "Devir Planı Hesaplanıyor"],
        ["on-denetim", "Ön Denetim Yapılıyor"],
        ["rapor", "Devir Raporu Hazırlanıyor"],
      ],
      devir: [
        ["basladi", "Devir Başladı"],
        ["kip", "Şirket Bakım Kipine Alındı"],
        ["yedek", "Devir Öncesi Yedek Alındı"],
        ["alan", "Boş Alan Denetlendi"],
        ["kopya", "Verinin Kopyası Alınıyor"],
        ["plan", "Devir Planı Hesaplanıyor"],
        ["arsiv", "Arşiv Dosyası Hazırlanıyor"],
        ["yeni-yil", "Yeni Yılın Dosyası Hazırlanıyor"],
        ["degismez", "Tutarlar Karşılaştırılıyor"],
        ["takas-kapat", "Şirket Kapatılıyor"],
        ["takas-hazirlik", "Yeni Yıl Açılışa Hazırlanıyor"],
        ["takas-sahipsiz", "Eski Yarım Dosyalar Ayrılıyor"],
        ["takas-arsiv", "Arşiv Yerine Taşınıyor"],
        ["takas-canli", "Yeni Yıl Devreye Alınıyor"],
        ["takas-kayit", "Arşiv Kaydı Yazılıyor"],
        ["takas-rapor", "Devir Raporu Yazılıyor"],
      ],
      geriAl: [
        ["basladi", "Geri Alma Başladı"],
        ["kip", "Şirket Bakım Kipine Alındı"],
        ["yedek", "Şu Anki Hâlin Yedeği Alındı"],
        ["alan", "Boş Alan Denetlendi"],
        ["sayim", "Devirden Sonraki Kayıtlar Sayıldı"],
        ["gunluk", "İşlem Günlüğü Yazıldı"],
        ["geri-yukle", "Devir Öncesi Yedeğe Dönülüyor"],
        ["kayit", "Arşiv Kaydı Kaldırılıyor"],
        ["arsiv", "Arşiv Dosyası Ayrılıyor"],
        ["belgeler", "Belgeler Denetleniyor"],
        ["iz", "Denetim İzi Yazılıyor"],
      ],
    };
    const GENEL = { onizleme: "Ön İzleme Sürüyor", devir: "Devir Sürüyor", geriAl: "Geri Alma Sürüyor" };
    const asamaAdi = (tur, asama) => (ASAMALAR[tur] || []).find(([kod]) => kod === asama)?.[1] || GENEL[tur] || "Sürüyor";
    const asamaOrani = (tur, asama) => {
      const list = ASAMALAR[tur] || [];
      const index = list.findIndex(([kod]) => kod === asama);
      return index < 0 ? 0 : Math.round(((index + 1) / (list.length + 1)) * 100);
    };
    // Yoklama: sekme görünürken 1 sn, görünmezken 5 sn (gereksiz yük yok — d5-tasarim §9 madde 18).
    const yoklamaAraligi = gizli => (gizli ? 5000 : 1000);

    // Nereye hedefleri (sunucunun DEVIR_TARGETS hedef anahtarı → programdaki yer). yer: "ana" (ana ekranda, yeni sekmede /?devirGit=), "yonetim" (Yönetim sayfasının sekmesi),
    // "sihirbaz" (bu ekranın kendisi). Bilinmeyen hedef: yalnız ekran adı yazılır (bağlantısız).
    const HEDEFLER = {
      "invoices:waiting": { yer: "ana", ac: "faturalar", sekme: "pending" },
      invoices: { yer: "ana", ac: "faturalar", sekme: "" },
      "invoices:inbox": { yer: "ana", ac: "faturalar", sekme: "inbox" },
      "bank:jobs": { yer: "ana", ac: "banka", sekme: "" },
      "bank:legacy": { yer: "ana", ac: "banka", eski: true },
      "bank:pos": { yer: "ana", ac: "banka", sekme: "pos" },
      "bank:accounts": { yer: "ana", ac: "banka", sekme: "accounts" },
      "ledger:reconcile": { yer: "ana", ac: "rapor", rapor: "defter-mutabakati" },
      "tax:vat-offset": { yer: "ana", ac: "kdv-mahsup" },
      plans: { yer: "ana", ac: "taksitler" },
      stock: { yer: "ana", ac: "stok" },
      cash: { yer: "ana", ac: "kasa" },
      accounts: { yer: "ana", ac: "cari" },
      "accounts:doubtful": { yer: "ana", ac: "cari" },
      "whatsapp:batches": { yer: "ana", ac: "whatsapp" },
      "admin:opening-review": { yer: "yonetim", sekme: "system/acilis-olabilir" },
      "admin:rule-diff": { yer: "yonetim", sekme: "system" },
      "admin:period-lock": { yer: "yonetim", sekme: "system" },
      "admin:integrity": { yer: "yonetim", sekme: "system" },
      "admin:backups": { yer: "yonetim", sekme: "backups" },
      "admin:backups:devir": { yer: "yonetim", sekme: "backups" },
      "devir:wizard": { yer: "sihirbaz", adim: "durum" },
      "devir:report": { yer: "sihirbaz", adim: 4 },
    };
    const hedefOf = hedef => HEDEFLER[String(hedef || "")] || null;
    /** Ana ekran hedefinin adresi (yeni sekmede açılır; sihirbaz açık kalır). */
    const hedefAdresi = (hedef, kayit = null) => {
      const spec = hedefOf(hedef);
      if (!spec) return "";
      if (spec.yer === "yonetim") return `/admin.html#${spec.sekme}`;
      if (spec.yer !== "ana") return "";
      const params = new URLSearchParams({ devirGit: String(hedef) });
      if (kayit?.kimlik) params.set("devirKayit", String(kayit.kimlik));
      return `/?${params.toString()}`;
    };

    // ---------- İleti (dört alan) ----------
    /** Bir neden / uyarı kartı. seviye "uyarir" → "Neden Önemli", öbürü "Neden Duruyor". kod HİÇBİR ZAMAN gösterilmez; dört alan yoksa metin (sunucunun birleşik cümlesi). */
    function iletiHtml(ileti, { sira = 0 } = {}) {
      const item = ileti && typeof ileti === "object" ? ileti : { metin: String(ileti || "") };
      const uyari = item.seviye === "uyarir";
      const baslik = String(item.baslik || "").trim() || (uyari ? "Uyarı" : "Devri Durduran Neden");
      const adimlar = (Array.isArray(item.neYapmali) ? item.neYapmali : []).filter(step => String(step || "").trim());
      const dort = Boolean(String(item.neOldu || "").trim() || String(item.neden || "").trim() || adimlar.length);
      const ekran = String(item.nereye?.ekran || "").trim();
      const hedef = String(item.nereye?.hedef || "").trim();
      const nereye = ekran
        ? hedefOf(hedef)
          ? `<button type="button" class="hof-link-button hof-devir-git" data-devir-git="${esc(hedef)}"${item.nereye?.kayit?.kimlik ? ` data-devir-kayit="${esc(item.nereye.kayit.kimlik)}"` : ""}>${esc(ekran)}</button>`
          : `<span data-devir-yer>${esc(ekran)}</span>`
        : "";
      const satir = (etiket, html, ek = "") => (html ? `<div${ek}><dt>${esc(etiket)}</dt><dd>${html}</dd></div>` : "");
      const govde = dort
        ? `<dl class="hof-devir-dort">
            ${satir("Ne Oldu", esc(String(item.neOldu || "").trim()))}
            ${satir(uyari ? "Neden Önemli" : "Neden Duruyor", esc([String(item.neden || "").trim(), String(item.guvence || "").trim()].filter(Boolean).join(" ")))}
            ${satir("Ne Yapmalı", adimlar.length === 1 ? esc(adimlar[0]) : adimlar.length ? `<ol>${adimlar.map(step => `<li>${esc(step)}</li>`).join("")}</ol>` : "")}
            ${satir("Nereye", nereye)}
            ${satir("Ayrıntı", item.tamListe ? `<div class="hof-devir-ayrinti" tabindex="0" role="region" aria-label="${esc(`${baslik} — Ayrıntı`)}">${esc(item.tamListe)}</div>` : "")}
          </dl>`
        : `<p class="hof-devir-metin">${esc(String(item.metin || item.error || "").trim() || "Nedeni sunucudan okunamadı; sayfayı yenileyip yeniden deneyin.")}</p>`;
      return `<article class="hof-devir-neden ${uyari ? "is-uyari" : "is-durdurur"}" data-devir-neden="${uyari ? "uyarir" : "durdurur"}"${sira ? ` data-sira="${sira}"` : ""}>
          <h4>${esc(baslik)}</h4>${govde}
        </article>`;
    }
    /** Nedenler ve uyarılar iki AYRI başlık altında, hepsi birlikte. */
    function nedenlerHtml(durdurur = [], uyarir = []) {
      const stop = Array.isArray(durdurur) ? durdurur : [];
      const warn = Array.isArray(uyarir) ? uyarir : [];
      const block = (baslik, list, bos, tur) =>
        `<section class="hof-devir-nedenler is-${tur}" data-devir-nedenler="${tur}" aria-label="${esc(baslik)}"><h3>${esc(baslik)} <span class="hof-devir-sayi">${sayi(list.length)}</span></h3>${list.length ? list.map((item, index) => iletiHtml({ ...item, seviye: tur === "uyarir" ? "uyarir" : item.seviye || "durdurur" }, { sira: index + 1 })).join("") : `<p class="hof-muted">${esc(bos)}</p>`}</section>`;
      return `${block("Devri Durduran Nedenler", stop, "Devri durduran neden yok.", "durdurur")}${block("Uyarılar", warn, "Uyarı yok.", "uyarir")}`;
    }
    /** Hatalı yanıttan nedenler (409 gövdesinin ileti.nedenler'i, yoksa tek ileti, yoksa sunucu cümlesi). */
    const hataNedenleri = error => {
      const ileti = error?.data?.ileti;
      if (Array.isArray(ileti?.nedenler) && ileti.nedenler.length) return ileti.nedenler;
      if (Array.isArray(error?.data?.nedenler) && error.data.nedenler.length) return error.data.nedenler;
      if (ileti && typeof ileti === "object") return [ileti];
      return [{ metin: error?.message || "İşlem tamamlanamadı." }];
    };

    // ---------- Devir Raporu (ekran = PDF = Excel: aynı satırlar; uzun hücre kendi kutusunda kayar) ----------
    const UZUN = 180;
    function raporHtml(rapor) {
      if (!rapor || !Array.isArray(rapor.headers)) return '<p class="hof-muted">Devir Raporu hazır değil.</p>';
      const types = rapor.types || [];
      const isNum = index => types[index] === "money" || types[index] === "number";
      const cell = (value, index) => {
        const text = String(value ?? "");
        const inner = text.length > UZUN ? `<div class="hof-devir-uzun" tabindex="0">${esc(text)}</div>` : esc(text);
        return `<td class="${isNum(index) ? "num" : ""}">${inner}</td>`;
      };
      const summary = (rapor.summary || []).map(([label, value]) => `<span><small>${esc(label)}</small><b>${esc(value)}</b></span>`).join("");
      return `<div class="hof-devir-rapor" data-devir-rapor>
          <header><h3>${esc(rapor.title || "Devir Raporu")}</h3>${rapor.subtitle ? `<small>${esc(rapor.subtitle)}</small>` : ""}</header>
          ${summary ? `<div class="hof-rc-summary hof-devir-ozet">${summary}</div>` : ""}
          <div class="hof-devir-tablo"><table class="hof-table is-dense"><thead><tr>${rapor.headers.map((header, index) => `<th class="${isNum(index) ? "num" : ""}">${esc(header)}</th>`).join("")}</tr></thead>
          <tbody>${(rapor.rows || []).map(row => `<tr${String(row[1] ?? "") === "TOPLAM" ? ' class="hof-rc-total"' : ""}>${row.map(cell).join("")}</tr>`).join("") || `<tr><td colspan="${rapor.headers.length}" class="hof-empty">Satır yok.</td></tr>`}</tbody></table></div>
          <p class="hof-rep-note">${sayi((rapor.rows || []).length)} satır.</p>
        </div>`;
    }

    // ---------- Adımlar ----------
    const ADIMLAR = ["Başlangıç", "Ön Denetim", "Seçenekler", "Ön İzleme", "Onay"];
    /** İleri / Devri Başlat açık mı; kapalıysa görünür neden cümlesi (pasif düğmenin nedeni görünür yazı — kalıcı ürün kararı). */
    function ileriDurumu(adim, ctx = {}) {
      const preview = ctx.preview;
      if (adim === 1) return ctx.cutoff ? { acik: true } : { acik: false, neden: ctx.yilYokNedeni || "Devredilecek bir yıl seçin." };
      if (adim === 2 || adim === 4) {
        if (!preview || preview.state === "running") return { acik: false, neden: "Ön denetim sürüyor; bitince devam edebilirsiniz." };
        if (preview.state !== "done") return { acik: false, neden: "Ön denetim tamamlanamadı; nedeni yukarıda. Düzeltip Yeniden Denetle'ye basın." };
        const n = preview.result?.onDenetim?.durdurur?.length || 0;
        if (n) return { acik: false, neden: `Devri durduran ${sayi(n)} neden var. Hepsini giderip Yeniden Denetle'ye basın; ondan sonra devam edebilirsiniz.` };
        if (adim === 4 && ctx.dene === "running") return { acik: false, neden: "Denetim sürüyor; bitince devam edebilirsiniz." };
        return { acik: true };
      }
      if (adim === 3) return ctx.option ? { acik: true } : { acik: false, neden: "Cari bakiye tipini seçin." };
      if (adim === 5) {
        if (String(ctx.yazilanKod || "").trim() !== String(ctx.kod || "")) return { acik: false, neden: `Onaylamak için kutuda şirket kodu (${ctx.kod || ""}) yazılı olmalı.` };
        return ileriDurumu(4, ctx);
      }
      return { acik: true };
    }
    /** Seçilebilecek devir yılları: bugünden önceki yıl sonları, son arşivden sonraki yıllar (en çok üç; en yenisi önce). */
    function devirYillari(today, archiveYears = []) {
      const year = Number(String(today || "").slice(0, 4));
      if (!year) return [];
      const last = Math.max(0, ...archiveYears.map(Number).filter(Number.isFinite));
      const list = [];
      for (let y = year - 1; y > last && list.length < 3; y -= 1) list.push(`${y}-12-31`);
      return list;
    }

    // ---------- 'Bu dönem arşivde' notu ----------
    /** Dönemin başı (from) devir tabanından önceyse ya da boşsa (Tümü) not; değilse null. Arşiv kipinde ve devirsiz dosyada (taban boş) hiçbir zaman not yok. */
    function arsivNotu({ devirBase = "", from = "", to = "", arsivKipi = false, arsivYillari = [] } = {}) {
      if (arsivKipi || !/^\d{4}-12-31$/.test(String(devirBase || ""))) return null;
      if (from && from > devirBase) return null;
      const baseYear = devirBase.slice(0, 4);
      const fromYear = from ? from.slice(0, 4) : "";
      const sorted = arsivYillari.map(String).filter(y => /^\d{4}$/.test(y)).sort();
      const yil = (fromYear && sorted.find(y => y >= fromYear)) || baseYear;
      const tamami = Boolean(to) && to <= devirBase;
      const metin = tamami
        ? `Bu dönemin hareketleri ${yil} arşivinde: ${baseYear} yılı ${gun(devirBase)} tarihinde devredildi.`
        : `Bu dönemin ${gun(devirBase)} ve öncesine düşen hareketleri ${yil} arşivinde: ${baseYear} yılı ${gun(devirBase)} tarihinde devredildi; burada o günlerden yalnız devir açılışı görünür.`;
      return { yil, metin };
    }

    // ---------- Devri Geri Al ----------
    function geriAlDurumu(form = {}, onBilgi = {}) {
      if ((onBilgi.nedenler || []).length) return { acik: false, neden: "Geri alma şu an yapılamaz; nedenleri yukarıda." };
      if (String(form.kod || "").trim() !== String(onBilgi.onay?.kod || "")) return { acik: false, neden: `Şirket kodu (${onBilgi.onay?.kod || ""}) yazılı olmalı.` };
      if (String(form.sozcuk || "").trim().toLocaleUpperCase("tr-TR") !== String(onBilgi.onay?.sozcuk || "GERİ AL")) return { acik: false, neden: `Onay için ${onBilgi.onay?.sozcuk || "GERİ AL"} yazın.` };
      if (!String(form.parola || "")) return { acik: false, neden: "Parolanızı yazın." };
      if (String(form.gerekce || "").trim().length < 3) return { acik: false, neden: "Gerekçe en az 3 harf olmalı." };
      const toplam = Number(onBilgi.sonrakiKayit?.toplam) || 0;
      if (toplam > 0 && !form.ikinciOnay) return { acik: false, neden: `Devirden sonra girilen ${sayi(toplam)} kaydın kaybolmasını kabul ettiğinizi işaretleyin.` };
      return { acik: true };
    }

    return { esc, gun, sayi, ASAMALAR, asamaAdi, asamaOrani, yoklamaAraligi, HEDEFLER, hedefOf, hedefAdresi, iletiHtml, nedenlerHtml, hataNedenleri, raporHtml, ADIMLAR, ileriDurumu, devirYillari, arsivNotu, geriAlDurumu };
  })();
  /* D5-SAF-BITIS */

  const HOF = window.HOF;
  if (!HOF) return;
  HOF.devirSaf = D5;
  const { esc, gun, sayi } = D5;
  const STORE_IS = "hof-devir-is";
  const STORE_AC = "hof-devir-arsiv-ac";
  const ssGet = key => {
    try {
      return JSON.parse(sessionStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  };
  const ssSet = (key, value) => {
    try {
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Tarayıcı saklamayı kapatmışsa iş yalnız bu açılışta izlenir.
    }
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const boyut = bytes => {
    const value = Number(bytes) || 0;
    if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} GB`;
    if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;
    return `${Math.max(1, Math.round(value / 1024)).toLocaleString("tr-TR")} KB`;
  };
  const yetkiliMi = permission => (HOF.permissionsFull || HOF.user?.permissions || []).includes(permission);

  // ---------- Arşivi aç (her giriş aynı yoldan) ----------
  async function arsiviAc(year, { companyId = "", rapor = null, yeniSekme = false } = {}) {
    if (rapor) ssSet(STORE_AC, { ...rapor, yil: String(year) });
    const pageCompany = HOF.user?.company?.id || "";
    if (companyId && companyId !== pageCompany) await HOF.api("/api/companies/select", { method: "POST", body: { id: companyId } });
    const url = `/?arsiv=${encodeURIComponent(year)}`;
    if (yeniSekme) window.open(url, "_blank", "noopener");
    else window.location.href = url;
  }

  // =====================================================================================================
  // ANA SAYFA: arşiv şeridi, arşivde yazma reddi, bakım kapısı iletisi, arşiv notu, Nereye (devirGit)
  // =====================================================================================================
  let baseOnce = null;
  let archiveListOnce = null;
  const devirBase = () => (baseOnce ||= HOF.api("/api/workspace/ledger/lock").then(data => String(data?.devirBase || ""), () => ""));
  const arsivListesi = () => (archiveListOnce ||= yetkiliMi("system.manage") ? HOF.api("/api/admin/devir/archives").then(data => data?.archives || [], () => []) : Promise.resolve([]));
  HOF.on?.("live:resync", () => {
    baseOnce = null;
  });

  /** 'Bu dönem arşivde' notu: anchor'ın hemen önüne TEK not (varsa yerinde güncellenir). Devirsiz dosyada ve arşiv kipinde hiçbir şey eklemez. */
  function not(anchor, { from = "", to = "", rapor = null } = {}) {
    if (!anchor || HOF.archiveYear) return Promise.resolve(null);
    return Promise.all([devirBase(), arsivListesi()]).then(([base, archives]) => {
      const company = HOF.companyId || HOF.user?.company?.id || "";
      const years = archives.filter(item => !company || item.companyId === company).map(item => String(item.year));
      const karar = D5.arsivNotu({ devirBase: base, from, to, arsivYillari: years });
      const prev = anchor.previousElementSibling?.matches?.("[data-devir-arsiv-not]") ? anchor.previousElementSibling : null;
      if (!karar || !anchor.isConnected) {
        prev?.remove();
        return null;
      }
      const html = `<span>${esc(karar.metin)}</span><button type="button" class="hof-button hof-button-small hof-button-ghost" data-devir-arsiv-ac="${esc(karar.yil)}">Arşivi Aç</button>`;
      const node = prev || HOF.el("p", { class: "hof-devir-arsiv-not", "data-devir-arsiv-not": "", role: "note" });
      if (node.innerHTML !== html) node.innerHTML = html;
      node.querySelector("[data-devir-arsiv-ac]").onclick = () => arsiviAc(karar.yil, { rapor }).catch(error => HOF.toastError(error));
      if (!prev) anchor.before(node);
      return karar;
    });
  }
  HOF.devirArsiv = { not, ac: arsiviAc };

  // Arşiv kipi: şerit + yazma reddi.
  let refusalOpen = false;
  function seritKur() {
    if (!HOF.archiveYear || document.getElementById("hof-archive-bar")) return;
    const company = HOF.user?.company;
    const bar = HOF.el(
      "div",
      { id: "hof-archive-bar", class: "hof-devir-arsiv-serit", role: "status", "data-archive-bar": "" },
      `<b>${esc(HOF.archiveYear)} Arşivi — Yalnız Görüntüleme</b><span data-archive-company>${esc(company?.label || "")}</span><span data-archive-cutoff></span><span class="hof-devir-arsiv-uyari" data-archive-warning hidden></span><a class="hof-button hof-button-small" href="/" data-working-year>Çalışma Yılına Dön</a>`,
    );
    document.body.prepend(bar);
    document.documentElement.classList.add("hof-has-archive-bar");
    // Şerit sabit (CSS); sayfa ve kenar çubuğu şeridin gerçek yüksekliği kadar aşağıdan başlar (dar ekranda şerit iki satıra iner).
    const olc = () => document.documentElement.style.setProperty("--hof-arsiv-serit", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    olc();
    if (window.ResizeObserver) new ResizeObserver(olc).observe(bar);
    arsivListesi().then(list => {
      const entry = list.find(item => item.companyId === HOF.companyId && String(item.year) === HOF.archiveYear);
      if (!entry) return;
      if (entry.cutoff) bar.querySelector("[data-archive-cutoff]").textContent = `Son İşlem Tarihi ${gun(entry.cutoff)}`;
      if (entry.status === "changed" || entry.status === "missing") uyariYaz(`Arşiv dosyasının durumu: ${entry.statusLabel}. Yıl Sonu Devri'nde arşivi doğrulayın.`);
    });
  }
  function uyariYaz(text) {
    const node = document.querySelector("#hof-archive-bar [data-archive-warning]");
    if (!node || !text) return;
    node.textContent = text;
    node.hidden = false;
  }
  HOF.on?.("archive-read-only", payload => {
    if (payload?.archive?.warning) uyariYaz(payload.archive.warning);
    if (refusalOpen) return;
    refusalOpen = true;
    const modal = HOF.modal({
      title: "Arşiv Yalnız Görüntülenir",
      eyebrow: "ARŞİV",
      size: "small",
      body: `<p class="hof-modal-text" data-archive-refusal>${esc(payload?.error || `${HOF.archiveYear} arşivi yalnız görüntülenir; kayıt eklenemez, değiştirilemez, silinemez.`)}</p><p class="hof-modal-text">Kayıt girmek için çalışma yılına dönün.</p><div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-close-refusal>Tamam</button><a class="hof-button" href="/" data-working-year>Çalışma Yılına Dön</a></div>`,
      onClose: () => {
        refusalOpen = false;
      },
    });
    modal.dialog.querySelector("[data-close-refusal]").onclick = () => modal.close();
  });
  // Devir / Devri Geri Al bakım kapısı (yazma 503): dört alanlı ileti bir kez (30 sn içinde yinelenmez).
  let bakimAt = 0;
  HOF.on?.("devir-maintenance", payload => {
    if (Date.now() - bakimAt < 30_000 || HOF.hasOpenModal?.()) return;
    bakimAt = Date.now();
    const ileti = payload?.ileti || { metin: payload?.error };
    HOF.modal({ title: ileti.baslik || "Şirket Bakımda", eyebrow: "BAKIM", size: "small", body: `<div class="hof-devir" data-devir-bakim>${D5.iletiHtml({ ...ileti, seviye: "durdurur", baslik: "" })}</div>` });
  });

  // Nereye: ana ekran hedefi (/?devirGit=<hedef>) — var olan açma işlevleri (dosyaları değişmez).
  function anaHedefAc(hedef, kimlik = "") {
    const spec = D5.hedefOf(hedef);
    if (!spec || spec.yer !== "ana") return false;
    const run = {
      faturalar: () => HOF.invoices?.open({ tab: spec.sekme || "" }),
      banka: () => HOF.bank?.open(spec.eski ? { legacy: true } : { tab: spec.sekme || "" }),
      rapor: () => HOF.reportCenter?.open(spec.rapor),
      "kdv-mahsup": () => HOF.vatOffset?.({}),
      taksitler: () => HOF.plans?.open(),
      stok: () => HOF.stock?.open(),
      kasa: () => HOF.workspace?.openCash(),
      cari: () => HOF.accounts?.open(kimlik || ""),
      whatsapp: () => null,
    }[spec.ac];
    const result = run ? run() : null;
    if (result === null || result === undefined) {
      if (spec.ac === "whatsapp") HOF.toast("Gönderimler, WhatsApp penceresindeki Gönderimler düğmesinden açılır.", { type: "info", timeout: 7000 });
    }
    return true;
  }
  function anaSayfaAcilisi() {
    const params = new URLSearchParams(window.location.search);
    const hedef = params.get("devirGit");
    if (hedef && !HOF.archiveYear) {
      const kimlik = params.get("devirKayit") || "";
      params.delete("devirGit");
      params.delete("devirKayit");
      const rest = params.toString();
      history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
      setTimeout(() => anaHedefAc(hedef, kimlik), 400);
    }
    if (HOF.archiveYear) {
      seritKur();
      const istek = ssGet(STORE_AC);
      if (istek && String(istek.yil) === HOF.archiveYear) {
        ssSet(STORE_AC, null);
        setTimeout(() => {
          if (istek.tur === "rapor-merkezi") HOF.reportCenter?.open(istek.id, { params: istek.params || {}, account: istek.account || null });
          else if (istek.tur === "cari") HOF.accounts?.open(istek.id || "");
          else if (istek.tur === "genel-bakis") HOF.overview?.openReports?.("mizan");
        }, 400);
      }
    }
  }
  if (window.location.pathname !== "/admin.html") HOF.whenReady?.(anaSayfaAcilisi);

  // =====================================================================================================
  // YÖNETİM: Yıl Sonu Devri sekmesi
  // =====================================================================================================
  const S = {
    adim: "durum", // "durum" | 1..5 | "islem" | "sonuc"
    today: "",
    archives: [],
    orphans: [],
    maintenance: [],
    company: null,
    cutoff: "",
    option: "borc-alacak",
    preview: null, // GET preview/:id yanıtı
    dene: null, // kuru koşu işi
    job: null, // devir işi
    yazilanKod: "",
    hata: null,
    yeniden: false,
  };
  let timer = 0;
  let host = null;
  const root = () => document.getElementById("adm-devir");
  const companyCode = () => S.company?.code || "";
  const companyLabel = () => S.company?.label || (S.company ? `${S.company.code} · ${S.company.name}` : "");
  const yilOf = cutoff => String(cutoff || "").slice(0, 4);
  const sonrakiYil = cutoff => String(Number(yilOf(cutoff)) + 1);
  const arsivlerim = () => S.archives.filter(item => item.companyId === HOF.companyId);
  const kaydet = () => ssSet("hof-devir-sihirbaz", { adim: S.adim, cutoff: S.cutoff, option: S.option, previewId: S.preview?.id || "", company: HOF.companyId });

  function stopPoll() {
    clearTimeout(timer);
    timer = 0;
  }
  function poll(fn) {
    stopPoll();
    timer = setTimeout(fn, D5.yoklamaAraligi(document.hidden));
  }

  async function yukle() {
    host = root();
    if (!host) return;
    host.classList.add("hof-devir");
    try {
      const [archives, maint, companies, lock] = await Promise.all([
        HOF.api("/api/admin/devir/archives"),
        HOF.api("/api/admin/maintenance").catch(() => ({ active: [] })),
        HOF.api("/api/companies").catch(() => ({ companies: [] })),
        HOF.api("/api/workspace/ledger/lock").catch(() => ({})),
      ]);
      S.archives = archives.archives || [];
      S.orphans = archives.orphans || [];
      S.maintenance = maint.active || [];
      S.company = (companies.companies || []).find(item => item.id === HOF.companyId) || HOF.user?.company || null;
      S.today = lock.today || new Date().toISOString().slice(0, 10);
      S.hata = null;
    } catch (error) {
      S.hata = error;
    }
    if (!S.yeniden) {
      S.yeniden = true;
      if (await yenidenBaglan()) return;
    }
    ciz();
  }

  // Sayfa yenilendiyse süren işe yeniden bağlanır (iş kimliği sekmede saklı; sunucuda iş listesi ucu yok).
  async function yenidenBaglan() {
    const is = ssGet(STORE_IS);
    const sihirbaz = ssGet("hof-devir-sihirbaz");
    if (is && is.company === HOF.companyId) {
      if (is.tur === "geri-al") {
        geriAlPenceresi({ isId: is.id });
        return false;
      }
      S.cutoff = is.cutoff || "";
      S.option = is.option || S.option;
      S.adim = "islem";
      S.job = { id: is.id, state: "running", asama: "basladi", company: is.company, cutoff: is.cutoff };
      ciz();
      isiYokla();
      return true;
    }
    if (sihirbaz && sihirbaz.company === HOF.companyId && sihirbaz.previewId && Number(sihirbaz.adim) >= 2) {
      S.cutoff = sihirbaz.cutoff;
      S.option = sihirbaz.option || S.option;
      S.adim = Number(sihirbaz.adim);
      S.preview = { id: sihirbaz.previewId, state: "running", asama: "basladi" };
      ciz();
      onizlemeYokla();
      return true;
    }
    return false;
  }

  // ---------- Çizim ----------
  function adimSeridi() {
    const active = typeof S.adim === "number" ? S.adim : 0;
    return `<ol class="hof-devir-adimlar" aria-label="Devir Adımları">${D5.ADIMLAR.map((name, index) => `<li class="${index + 1 === active ? "is-on" : index + 1 < active ? "is-done" : ""}"${index + 1 === active ? ' aria-current="step"' : ""}><span>${index + 1}</span>${esc(name)}</li>`).join("")}</ol>`;
  }
  function durumHtml() {
    const list = arsivlerim();
    const bakim = S.maintenance.find(item => item.companyId === HOF.companyId);
    const rows = list.length
      ? list
          .map(
            item => `<tr data-devir-arsiv="${esc(item.year)}"><td><b>${esc(item.year)}</b></td><td>${esc(gun(item.cutoff))}</td><td>${item.createdAt ? esc(HOF.formatDateTime(item.createdAt)) : "—"}</td><td>${esc(item.createdBy || item.by || "—")}</td><td data-devir-arsiv-durum>${esc(item.statusLabel || "—")}</td>
              <td class="adm-right adm-row-actions"><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-dogrula="${esc(item.year)}">Doğrula</button><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-arsiv-ac="${esc(item.year)}">Arşivi Aç</button></td></tr>`,
          )
          .join("")
      : `<tr><td colspan="6" class="adm-muted">Bu şirketin henüz devri yapılmadı.</td></tr>`;
    const yillar = D5.devirYillari(S.today, list.map(item => item.year));
    return `<section class="adm-card hof-devir-durum" data-devir-durum aria-labelledby="hof-devir-durum-baslik">
        <h2 id="hof-devir-durum-baslik">Durum</h2>
        <p><b>Şirket:</b> ${esc(companyLabel())}</p>
        ${bakim ? `<p class="hof-devir-bakim" data-devir-bakim-satiri><b>${esc(bakim.reason === "devri-geri-al" ? "Devri geri alma sürüyor" : "Devir sürüyor")}</b>${bakim.by?.name ? ` · ${esc(bakim.by.name)}` : ""}${bakim.since ? ` · ${esc(HOF.formatDateTime(bakim.since))}` : ""}</p>` : ""}
        <div class="adm-table-wrap"><table class="hof-table"><thead><tr><th>Arşiv Yılı</th><th>Son İşlem Tarihi</th><th>Devir Anı</th><th>Yapan</th><th>Durum</th><th class="adm-right">İşlemler</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="adm-muted">Devir yedekleri Yedekler sekmesindeki Devir Yedekleri bölümündedir. Yalnız son yapılan devir geri alınır.</p>
        <div class="adm-actions hof-devir-durum-dugmeler">
          <a class="hof-button hof-button-ghost" href="#backups" data-devir-yedekler>Devir Yedekleri</a>
          ${list.length ? '<button type="button" class="hof-button hof-button-ghost" data-devir-geri-al>Devri Geri Al</button>' : ""}
          <button type="button" class="hof-button" data-devir-basla${yillar.length && !bakim ? "" : ' disabled aria-describedby="hof-devir-basla-neden"'}>Yıl Sonu Devrini Başlat</button>
        </div>
        ${yillar.length && !bakim ? "" : `<p class="hof-devir-neden-yazi" id="hof-devir-basla-neden">${esc(bakim ? "Bu şirkette şu an devir ya da devri geri alma sürüyor; bitmesini bekleyin." : "Devredilecek yıl yok: geçen yılın devri yapıldı. Yeni yılın devri, yıl bittikten sonra yapılır.")}</p>`}
      </section>`;
  }
  function adim1Html() {
    const yillar = D5.devirYillari(S.today, arsivlerim().map(item => item.year));
    if (!S.cutoff || !yillar.includes(S.cutoff)) S.cutoff = yillar[0] || "";
    return `<h3>Başlangıç</h3>
      <p>Devir, seçilen yılın son gününe kadarki kayıtları o yılın arşivine ayırır; sonrası yeni çalışma yılında kalır. Cari, banka, kasa, stok, çek / senet ve taksit bakiyeleri yeni yıla açılış olarak geçer.</p>
      <div class="hof-devir-alanlar">
        <label class="hof-field"><span>Devir İçin Son İşlem Tarihi</span><select data-devir-kesim>${yillar.map(value => `<option value="${esc(value)}"${value === S.cutoff ? " selected" : ""}>${esc(gun(value))}</option>`).join("")}</select></label>
        <label class="hof-field"><span>Oluşturulacak Çalışma Yılı</span><input type="text" value="${esc(S.cutoff ? sonrakiYil(S.cutoff) : "")}" readonly data-devir-yeni-yil></label>
      </div>
      ${S.cutoff ? `<p class="hof-devir-bilgi" data-devir-kesim-bilgi>${esc(`${gun(S.cutoff)} ve öncesindeki kayıtlar ${yilOf(S.cutoff)} arşivine, ${gun(`${sonrakiYil(S.cutoff)}-01-01`)} ve sonrasındakiler ${sonrakiYil(S.cutoff)} çalışma yılına geçer.`)}</p>` : ""}`;
  }
  function onizlemeDurumHtml() {
    const p = S.preview;
    if (!p || p.state === "running") return `<p class="hof-devir-surer" role="status" aria-busy="true" data-devir-surer>${esc(D5.asamaAdi("onizleme", p?.asama))}…</p><div class="hof-progress hof-devir-cubuk"><span style="width:${D5.asamaOrani("onizleme", p?.asama)}%"></span></div>`;
    if (p.state !== "done") return `<div data-devir-hata>${D5.nedenlerHtml(p.error?.ileti ? [p.error.ileti] : [{ metin: p.error?.message || "Ön izleme tamamlanamadı." }], [])}</div>`;
    return "";
  }
  function adim2Html() {
    const od = S.preview?.result?.onDenetim;
    return `<h3>Ön Denetim</h3>
      <p>${esc(`${gun(S.cutoff)} ve öncesindeki kayıtlar denetlenir. Devri durduran neden varsa önce o giderilir; uyarılar devri durdurmaz.`)}</p>
      ${onizlemeDurumHtml()}
      ${od ? `<div class="hof-devir-sonuc" data-devir-on-denetim>${D5.nedenlerHtml(od.durdurur, od.uyarir)}</div>` : ""}
      <div class="hof-actions hof-devir-ara"><button type="button" class="hof-button hof-button-ghost" data-devir-yeniden${S.preview?.state === "running" ? " disabled" : ""}>Yeniden Denetle</button></div>`;
  }
  function adim3Html() {
    const radio = (value, label, help) => `<label class="hof-devir-secenek"><input type="radio" name="devir-option" value="${value}"${S.option === value ? " checked" : ""}><span><b>${esc(label)}</b><small>${esc(help)}</small></span></label>`;
    return `<h3>Seçenekler</h3>
      <fieldset class="hof-devir-secenekler"><legend>Cari Bakiye Tipi</legend>
        ${radio("borc-alacak", "Borç ve Alacakları Aktar", "Her carinin açık kalemleri (fatura, taksit, borç kaydı) asıl tarihleri ve vadeleriyle yeni yıla geçer; yaşlandırma ve vade takibi sürer.")}
        ${radio("sadece-bakiye", "Sadece Bakiyeyi Aktar", "Her cari için tek açılış satırı geçer (kesim gününün bakiyesi); açık kalemlerin ayrıntısı arşivde kalır.")}
      </fieldset>
      <div class="hof-devir-secenekler"><p class="hof-devir-baslik-kucuk">Stok Değeri</p><p>Ağırlıklı Ortalama Alış Fiyatı — stoklar kesim günündeki miktarı ve değeriyle, kuruşu kuruşuna yeni yıla geçer.</p></div>`;
  }
  function adim4Html() {
    const p = S.preview;
    const id = p?.id || "";
    const ready = p?.state === "done";
    const d = S.dene;
    const deneHtml = d
      ? d.state === "running"
        ? `<p class="hof-devir-surer" role="status" aria-busy="true" data-devir-dene-surer>${esc(D5.asamaAdi("devir", d.asama))}…</p>`
        : d.state === "done"
          ? `<div data-devir-dene-sonuc><p class="hof-devir-iyi"><b>Denetim Tamam:</b> devir bu veriyle yapılabilir. Şirketin verisi değişmedi.</p>${(d.uyarilar || []).length ? D5.nedenlerHtml([], d.uyarilar) : ""}</div>`
          : `<div data-devir-dene-sonuc>${D5.nedenlerHtml(d.nedenler || [], d.uyarilar || [])}</div>`
      : "";
    return `<h3>Ön İzleme</h3>
      ${onizlemeDurumHtml()}
      ${ready ? `<span class="hof-rep-export" role="group" aria-label="Dışa Aktar">${HOF.outputButton({ kind: "pdf", href: `/api/admin/devir/preview/${encodeURIComponent(id)}/report.pdf`, what: "Devir Raporu", attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: `/api/admin/devir/preview/${encodeURIComponent(id)}/report.xlsx`, what: "Devir Raporu", attrs: "download" })}<button type="button" class="hof-button hof-button-small hof-button-ghost" data-devir-dene${d?.state === "running" ? " disabled" : ""} title="Devri yeni yıl dosyası oluşturmadan sınar">Denetle</button></span>
        <p class="hof-muted hof-devir-dene-bilgi">Denetle, devri şirkete uygulamadan baştan sona sınar. Sürerken şirkete kayıt girilemez ve kalıcı bir devir yedeği alınır; isteğe bağlıdır — Devri Başlat da devri önce kopyada doğrular.</p>
        ${deneHtml}
        ${D5.raporHtml(p.result?.rapor)}` : ""}`;
  }
  function adim5Html() {
    const kod = companyCode();
    const root001 = HOF.companyId === "sirket-001" || S.company?.root;
    return `<h3>Onay</h3>
      <dl class="hof-devir-onay" data-devir-onay>
        <div><dt>Şirket</dt><dd>${esc(companyLabel())}</dd></div>
        <div><dt>Kaynak Dönem</dt><dd>${esc(`${gun(S.cutoff)} ve öncesi — ${yilOf(S.cutoff)} arşivi`)}</dd></div>
        <div><dt>Hedef Dönem</dt><dd>${esc(`${gun(`${sonrakiYil(S.cutoff)}-01-01`)} ve sonrası — ${sonrakiYil(S.cutoff)} çalışma yılı`)}</dd></div>
        <div><dt>Cari Bakiye Tipi</dt><dd>${esc(S.option === "sadece-bakiye" ? "Sadece Bakiyeyi Aktar" : "Borç ve Alacakları Aktar")}</dd></div>
      </dl>
      <p>Devirden önce şirketin zorunlu devir yedeği alınır (Yedekler › Devir Yedekleri; hiçbir zaman kendiliğinden silinmez). Devir sürerken bu şirkete kimse kayıt giremez.${root001 ? " İlk şirkette (001) devirden sonra program yeniden başlar; açık pencereler kendiliğinden yenilenir." : ""}</p>
      <label class="hof-field hof-devir-kod"><span>Onaylamak İçin Şirket Kodu</span><input type="text" data-devir-onay-kod value="${esc(S.yazilanKod)}" autocomplete="off" inputmode="numeric"></label>`;
  }
  function islemHtml() {
    const j = S.job || {};
    const bekle = j.yenidenBaslatiliyor;
    return `<section class="adm-card hof-devir-islem" data-devir-islem aria-live="polite">
        <h3>Devir Yapılıyor</h3>
        <p>${esc(`${companyLabel()} · ${yilOf(S.cutoff || j.cutoff)} yılı devrediliyor.`)} Bu sayfayı kapatabilirsiniz; yeniden açınca durum buradan izlenir.</p>
        <p class="hof-devir-surer" role="status" aria-busy="true" data-devir-asama>${esc(bekle ? "Program yeniden başlatılıyor; hazır olunca durum kendiliğinden yenilenir" : D5.asamaAdi("devir", j.asama))}…</p>
        <div class="hof-progress hof-devir-cubuk"><span style="width:${bekle ? 100 : D5.asamaOrani("devir", j.asama)}%"></span></div>
      </section>`;
  }
  function sonucHtml() {
    const j = S.job || {};
    const yil = yilOf(S.cutoff || j.cutoff);
    if (j.state === "done" || j.state === "arsivden") {
      return `<section class="adm-card hof-devir-sonuc-kart" data-devir-sonuc="tamam">
          <h3>Devir Tamamlandı</h3>
          <p class="hof-devir-iyi">${esc(`${yil} yılı ${gun(S.cutoff || j.cutoff)} tarihinde devredildi. ${yil} yılının kayıtları ${yil} arşivinde; yeni kayıtlar ${sonrakiYil(S.cutoff || j.cutoff)} çalışma yılına girilir.`)}</p>
          ${j.yedek ? `<p>Devir öncesi yedek: <code>${esc(j.yedek)}</code></p>` : ""}
          ${(j.uyarilar || []).length ? D5.nedenlerHtml([], j.uyarilar) : ""}
          <div class="adm-actions"><a class="hof-button" href="/" data-devir-yeni-yil-gec>${esc(sonrakiYil(S.cutoff || j.cutoff))} Çalışma Yılına Geç</a><button type="button" class="hof-button hof-button-ghost" data-devir-arsiv-ac="${esc(yil)}">${esc(yil)} Arşivini Aç</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
          ${S.preview?.result?.rapor ? `<h4>Devir Raporu (Ön İzleme)</h4><span class="hof-rep-export" role="group" aria-label="Dışa Aktar">${HOF.outputButton({ kind: "pdf", href: `/api/admin/devir/preview/${encodeURIComponent(S.preview.id)}/report.pdf`, what: "Devir Raporu", attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: `/api/admin/devir/preview/${encodeURIComponent(S.preview.id)}/report.xlsx`, what: "Devir Raporu", attrs: "download" })}</span>${D5.raporHtml(S.preview.result.rapor)}` : ""}
        </section>`;
    }
    return `<section class="adm-card hof-devir-sonuc-kart" data-devir-sonuc="durdu">
        <h3>Devir Durdu</h3>
        <p>${esc(`${yil} yılının devri tamamlanmadı.`)}${j.canli?.ayni === true ? " Şirketin verisi devirden önceki hâliyle aynı." : ""}</p>
        ${D5.nedenlerHtml(j.nedenler?.length ? j.nedenler : j.hata ? D5.hataNedenleri(j.hata) : [], j.uyarilar || [])}
        <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button><button type="button" class="hof-button" data-devir-basla>Yeniden Başla</button></div>
      </section>`;
  }

  function ciz() {
    host = root();
    if (!host) return;
    if (S.hata) {
      host.innerHTML = `<section class="adm-card" data-devir-hata>${D5.nedenlerHtml(D5.hataNedenleri(S.hata), [])}<div class="adm-actions"><button type="button" class="hof-button" data-devir-tazele>Yeniden Dene</button></div></section>`;
      return;
    }
    if (S.adim === "durum") {
      host.innerHTML = durumHtml();
      return;
    }
    if (S.adim === "islem") {
      host.innerHTML = islemHtml();
      return;
    }
    if (S.adim === "sonuc") {
      host.innerHTML = sonucHtml();
      return;
    }
    // Gövde ÖNCE çizilir: Başlangıç adımı varsayılan yılı (S.cutoff) gövdede seçer; İleri'nin durumu ondan sonra hesaplanır (yoksa ilk açılışta İleri yanlışlıkla pasif kalır).
    const govde = { 1: adim1Html, 2: adim2Html, 3: adim3Html, 4: adim4Html, 5: adim5Html }[S.adim]();
    const ctx = { cutoff: S.cutoff, option: S.option, preview: S.preview, dene: S.dene?.state, yazilanKod: S.yazilanKod, kod: companyCode(), yilYokNedeni: "Devredilecek yıl yok: geçen yılın devri yapıldı." };
    const ileri = D5.ileriDurumu(S.adim, ctx);
    const son = S.adim === 5;
    const focusName = document.activeElement?.closest?.("#adm-devir") ? document.activeElement.getAttribute("data-devir-onay-kod") !== null : false;
    host.innerHTML = `<form class="adm-card hof-devir-sihirbaz" data-devir-sihirbaz data-adim="${S.adim}" novalidate>
        ${adimSeridi()}
        <div class="hof-devir-govde">${govde}</div>
        <div class="hof-devir-alt">
          <button type="button" class="hof-button hof-button-ghost" data-devir-vazgec>Vazgeç</button>
          <span class="hof-devir-bosluk"></span>
          ${S.adim > 1 ? '<button type="button" class="hof-button hof-button-ghost" data-devir-geri>Geri</button>' : ""}
          <button type="submit" class="hof-button${son ? " hof-button-danger" : ""}" data-devir-ileri${ileri.acik ? "" : ' disabled aria-describedby="hof-devir-ileri-neden"'}>${son ? "Devri Başlat" : "İleri"}</button>
        </div>
        ${ileri.acik ? "" : `<p class="hof-devir-neden-yazi" id="hof-devir-ileri-neden" data-devir-ileri-neden>${esc(ileri.neden)}</p>`}
      </form>`;
    if (focusName) {
      const input = host.querySelector("[data-devir-onay-kod]");
      input?.focus();
      input?.setSelectionRange?.(input.value.length, input.value.length);
    }
  }
  /** Yalnız İleri düğmesi ve nedeni (yazarken form yeniden kurulmaz — imleç kaybolmaz). */
  function ileriTazele() {
    const form = root()?.querySelector("[data-devir-sihirbaz]");
    if (!form) return;
    const ileri = D5.ileriDurumu(S.adim, { cutoff: S.cutoff, option: S.option, preview: S.preview, dene: S.dene?.state, yazilanKod: S.yazilanKod, kod: companyCode() });
    const button = form.querySelector("[data-devir-ileri]");
    button.disabled = !ileri.acik;
    let why = form.querySelector("[data-devir-ileri-neden]");
    if (ileri.acik) {
      button.removeAttribute("aria-describedby");
      why?.remove();
    } else {
      button.setAttribute("aria-describedby", "hof-devir-ileri-neden");
      if (!why) {
        why = HOF.el("p", { class: "hof-devir-neden-yazi", id: "hof-devir-ileri-neden", "data-devir-ileri-neden": "" });
        form.append(why);
      }
      why.textContent = ileri.neden;
    }
  }

  // ---------- Ön izleme ----------
  async function onizlemeBaslat() {
    S.dene = null;
    S.preview = { state: "running", asama: "basladi" };
    ciz();
    try {
      const started = await HOF.api("/api/admin/devir/preview", { method: "POST", body: { company: HOF.companyId, cutoff: S.cutoff, option: S.option } });
      S.preview = started;
      kaydet();
      ciz();
      if (started.state === "running") onizlemeYokla();
      else onizlemeBitti();
    } catch (error) {
      S.preview = { state: "failed", error: { ileti: error.data?.ileti || null, message: error.message } };
      ciz();
    }
  }
  async function onizlemeYokla() {
    if (!S.preview?.id) return;
    try {
      const data = await HOF.api(`/api/admin/devir/preview/${encodeURIComponent(S.preview.id)}`);
      S.preview = data;
    } catch (error) {
      if (error.status === 404) {
        // Ön izlemeler bellekte tutulur (program yeniden başladıysa yok): yeniden hesaplanır.
        ssSet("hof-devir-sihirbaz", null);
        return onizlemeBaslat();
      }
      if (error.status === 0) return poll(onizlemeYokla);
      S.preview = { ...S.preview, state: "failed", error: { ileti: error.data?.ileti || null, message: error.message } };
    }
    if (S.preview.state === "running") {
      if (typeof S.adim === "number") ciz();
      return poll(onizlemeYokla);
    }
    onizlemeBitti();
  }
  function onizlemeBitti() {
    kaydet();
    if (typeof S.adim === "number") ciz();
  }

  // ---------- Kuru koşu (Denetle) ----------
  async function deneBaslat() {
    const yes = await HOF.confirm({ title: "Devri Denetle", message: "Denetle, devri şirkete uygulamadan baştan sona sınar. Sürerken bu şirkete kayıt girilemez ve kalıcı bir devir yedeği alınır. Başlatılsın mı?", confirmLabel: "Denetle" });
    if (!yes) return;
    S.dene = { state: "running", asama: "basladi" };
    ciz();
    try {
      const started = await HOF.api("/api/admin/devir/uygula-dene", { method: "POST", body: { company: HOF.companyId, cutoff: S.cutoff, option: S.option, previewId: S.preview?.id || "" } });
      S.dene = started;
      deneYokla();
    } catch (error) {
      S.dene = { state: "stopped", nedenler: D5.hataNedenleri(error) };
      ciz();
    }
  }
  async function deneYokla() {
    if (!S.dene?.id) return;
    try {
      S.dene = await HOF.api(`/api/admin/devir/uygula-dene/${encodeURIComponent(S.dene.id)}`);
    } catch (error) {
      if (error.status === 0) return poll(deneYokla);
      S.dene = { state: "stopped", nedenler: D5.hataNedenleri(error) };
    }
    if (S.adim === 4) ciz();
    if (S.dene.state === "running") poll(deneYokla);
  }

  // ---------- Devir (takaslı uç) ----------
  async function devriBaslat() {
    try {
      const started = await HOF.api("/api/admin/devir/uygula", { method: "POST", body: { company: HOF.companyId, cutoff: S.cutoff, option: S.option, previewId: S.preview?.id || "" } });
      S.job = started;
      ssSet(STORE_IS, { tur: "devir", id: started.id, company: HOF.companyId, cutoff: S.cutoff, option: S.option, an: new Date().toISOString() });
      S.adim = "islem";
      ciz();
      isiYokla();
    } catch (error) {
      const nedenler = D5.hataNedenleri(error);
      // Ön izlemeden sonra veri değiştiyse (bayat) ya da ön izleme bellekte yoksa: yeni ön izleme gerekir — sunucunun cümlesiyle Ön Denetim'e dönülür.
      if (error.status === 409 && nedenler.some(item => item.kod === "on-izleme-bayat" || item.kod === "on-izleme-gerekli")) {
        S.adim = 2;
        ssSet("hof-devir-sihirbaz", null);
        await onizlemeBaslat();
        const box = root()?.querySelector(".hof-devir-govde");
        box?.insertAdjacentHTML("afterbegin", `<div data-devir-bayat>${D5.nedenlerHtml(nedenler, [])}</div>`);
        return;
      }
      S.job = { state: "stopped", nedenler, cutoff: S.cutoff };
      S.adim = "sonuc";
      ciz();
    }
  }
  async function isiYokla() {
    const job = S.job;
    if (!job?.id) return;
    try {
      const data = await HOF.api(`/api/admin/devir/uygula/${encodeURIComponent(job.id)}`);
      S.job = { ...data, yenidenBaslatiliyor: false };
    } catch (error) {
      if (error.status === 0 || error.status >= 500) {
        S.job = { ...job, yenidenBaslatiliyor: job.yenidenBekle === true || job.yenidenBaslatiliyor };
        if (S.adim === "islem") ciz();
        return poll(isiYokla);
      }
      if (error.status === 404) return arsivdenSonuc(job);
      S.job = { ...job, state: "stopped", hata: error };
    }
    if (S.job.state === "running") {
      if (S.adim === "islem") ciz();
      return poll(isiYokla);
    }
    if (S.job.state === "done" && S.job.takas?.yenidenBaslatma?.gerekli && S.job.takas.yenidenBaslatma.istendi) {
      // 001: program yeniden başlatılıyor — iş bellekte olduğundan yeni süreçte 404 olur; sonuç arşiv listesinden okunur.
      S.job = { ...S.job, yenidenBekle: true, yenidenBaslatiliyor: true };
      ciz();
      return yenidenBaslamaBekle(() => arsivdenSonuc(S.job));
    }
    bitir();
  }
  // Program yeniden başladı mı: (1) sağlık yanıtının çalışma süresi küçüldü (süreç yeniden açıldı; yanıt { ok, data } sarılı), ya da (2) sunucu yanıt veriyor ve bu şirketin bakım
  // kaydı kalktı (bakım, yeniden başlatma bekleyişinde sürer — yeni açılışta yoktur; servis yöneticisi uygulamayı aynı süreçte yeniden açtığında çalışma süresi küçülmez).
  // Üst sınır 2 dk: sonra sonuç arşiv listesinden okunur (orada da yoksa 'durdu' değil, sunucunun cümlesi).
  const calismaSuresi = async () => {
    const body = await (await HOF.nativeFetch("/api/health", { cache: "no-store" })).json();
    const value = Number((body && typeof body === "object" && "data" in body ? body.data : body)?.uptimeSeconds);
    return Number.isFinite(value) ? value : null;
  };
  async function yenidenBaslamaBekle(sonra) {
    let before = null;
    try {
      before = await calismaSuresi();
    } catch {
      before = null;
    }
    const started = Date.now();
    for (;;) {
      await sleep(D5.yoklamaAraligi(document.hidden) * 2);
      if (Date.now() - started > 120_000) break;
      try {
        const now = await calismaSuresi();
        if (before !== null && now !== null && now < before) break;
        const bakim = await HOF.api("/api/admin/maintenance");
        if (!(bakim?.active || []).some(item => item.companyId === HOF.companyId)) break;
      } catch {
        // sunucu kapalı / açılıyor: bir sonraki turda yeniden bakılır
      }
    }
    return sonra();
  }
  async function arsivdenSonuc(job) {
    try {
      const archives = await HOF.api("/api/admin/devir/archives");
      S.archives = archives.archives || [];
    } catch {
      // okunamadı: aşağıda "durdu" denmez, sunucunun cümlesi yazılır
    }
    const yil = yilOf(job.cutoff || S.cutoff);
    const entry = arsivlerim().find(item => String(item.year) === yil);
    S.job = entry ? { ...job, state: "arsivden", cutoff: entry.cutoff || job.cutoff, yedek: job.yedek || entry.backup || "" } : { ...job, state: "stopped", nedenler: [{ seviye: "durdurur", baslik: "Devir İşi Bulunamadı", neOldu: "Devir işinin durumu okunamadı (program yeniden başlamış olabilir) ve bu yılın arşivi kayıtlı değil", neden: "Devir tamamlanmadıysa şirket devirden önceki hâlindedir", neYapmali: ["Durum kutusunda arşivleri ve Yedekler › Devir Yedekleri'ni denetleyin", "Gerekirse devri yeniden başlatın"], nereye: { ekran: "Yönetim › Yedekler › Devir Yedekleri", hedef: "admin:backups:devir" } }] };
    bitir();
  }
  function bitir() {
    ssSet(STORE_IS, null);
    ssSet("hof-devir-sihirbaz", null);
    S.adim = "sonuc";
    ciz();
    HOF.devirBackups?.load?.();
  }

  // ---------- Nereye (yönetim sayfasında) ----------
  function git(hedef, kimlik = "") {
    const spec = D5.hedefOf(hedef);
    if (!spec) return;
    if (spec.yer === "sihirbaz") {
      if (spec.adim === 4 && S.preview?.state === "done") S.adim = 4;
      else S.adim = "durum";
      ciz();
      return;
    }
    if (spec.yer === "yonetim") {
      const [tab, intent] = spec.sekme.split("/");
      document.querySelector(`.adm-tabs [data-tab="${CSS.escape(tab)}"]`)?.click();
      if (intent === "acilis-olabilir") document.dispatchEvent(new CustomEvent("hof:opening-review-open"));
      return;
    }
    const url = D5.hedefAdresi(hedef, kimlik ? { kimlik } : null);
    // Ana ekran yeni sekmede (sihirbaz açık kalır; düzeltip "Yeniden Denetle"). Şirket bu sayfanınki (?sirket= değil: ana ekran seçili şirketle açılır).
    if (url) window.open(url, "_blank", "noopener");
  }

  // ---------- Devri Geri Al ----------
  async function geriAlPenceresi({ isId = "" } = {}) {
    let onBilgi = null;
    let job = null;
    const modal = HOF.modal({ title: "Devri Geri Al", eyebrow: "YIL SONU DEVRİ", size: "wide", body: '<div class="hof-devir hof-devir-geri-al" data-devir-geri-al><p class="hof-empty">Yükleniyor…</p></div>' });
    const box = () => modal.dialog.querySelector("[data-devir-geri-al]");
    const form = { kod: "", sozcuk: "", parola: "", gerekce: "", ikinciOnay: false };
    let gonderiyor = false;
    let hata = null;
    const tablo = sk => {
      const list = sk?.tablolar || [];
      if (!list.length) return '<p data-devir-sonraki-yok>Devirden sonra girilen kayıt yok.</p>';
      return `<div class="adm-table-wrap"><table class="hof-table" data-devir-sonraki><thead><tr><th>Kayıt Türü</th><th class="num">Eklenen</th><th class="num">Değişen</th><th class="num">Silinen</th></tr></thead><tbody>${list.map(row => `<tr><td>${esc(row.ad)}</td><td class="num">${esc(sayi(row.eklenen))}</td><td class="num">${esc(sayi(row.degisen))}</td><td class="num">${esc(sayi(row.silinen))}</td></tr>`).join("")}</tbody><tfoot><tr class="hof-rc-total"><td>TOPLAM</td><td class="num">${esc(sayi(sk.eklenen))}</td><td class="num">${esc(sayi(sk.degisen))}</td><td class="num">${esc(sayi(sk.silinen))}</td></tr></tfoot></table></div><p data-devir-sonraki-toplam>${esc(`Devirden sonra ${sayi(sk.toplam)} kayıt girildi ya da değişti. Geri alınca bu kayıtlar şirketten çıkar; "Devri Geri Al Öncesi" yedeğinde kalır.`)}</p>`;
    };
    const cizForm = () => {
      if (!onBilgi) return;
      const durum = D5.geriAlDurumu(form, onBilgi);
      const toplam = Number(onBilgi.sonrakiKayit?.toplam) || 0;
      box().innerHTML = `<p><b>Yalnız son yapılan devir geri alınır.</b> Program önce şirketin şu anki hâlinin yedeğini alır, sonra şirketi devirden önceki yedeğe döndürür.</p>
        <dl class="hof-devir-onay" data-devir-on-bilgi>
          <div><dt>Şirket</dt><dd>${esc(onBilgi.sirket)}</dd></div>
          <div><dt>Geri Alınacak Yıl</dt><dd>${esc(onBilgi.yil || "—")}</dd></div>
          <div><dt>Son İşlem Tarihi</dt><dd>${esc(gun(onBilgi.kesim) || "—")}</dd></div>
          <div><dt>Devir Anı</dt><dd>${onBilgi.devirAni ? esc(HOF.formatDateTime(onBilgi.devirAni)) : "—"}</dd></div>
          <div><dt>Dönülecek Yedek</dt><dd>${onBilgi.yedek ? `<code>${esc(onBilgi.yedek.ad)}</code><small>${onBilgi.yedek.alindi ? esc(HOF.formatDateTime(onBilgi.yedek.alindi)) : ""} · ${esc(boyut(onBilgi.yedek.boy))}</small>` : "Bulunamadı"}</dd></div>
        </dl>
        ${onBilgi.yenidenBaslatma ? '<p class="hof-devir-bilgi" data-devir-yeniden-baslatma>Program yeniden başlatılacak (ilk şirket, 001); açık pencereler kendiliğinden yenilenir.</p>' : ""}
        <h4>Devirden Sonra Girilen Kayıtlar</h4>${tablo(onBilgi.sonrakiKayit)}
        ${(onBilgi.nedenler || []).length ? D5.nedenlerHtml(onBilgi.nedenler, []) : ""}
        ${hata ? `<div data-devir-geri-al-hata>${D5.nedenlerHtml(D5.hataNedenleri(hata), [])}</div>` : ""}
        <form class="hof-devir-geri-al-form" data-devir-geri-al-form novalidate>
          <label class="hof-field"><span>Şirket Kodu</span><input type="text" name="kod" value="${esc(form.kod)}" autocomplete="off" inputmode="numeric"></label>
          <label class="hof-field"><span>Onay İçin ${esc(onBilgi.onay?.sozcuk || "GERİ AL")} Yazın</span><input type="text" name="sozcuk" value="${esc(form.sozcuk)}" autocomplete="off"></label>
          <label class="hof-field"><span>Parolanız</span><input type="password" name="parola" value="" autocomplete="current-password"></label>
          <label class="hof-field is-wide"><span>Gerekçe</span><textarea name="gerekce" rows="2" maxlength="500">${esc(form.gerekce)}</textarea></label>
          ${toplam > 0 ? `<label class="hof-devir-ikinci is-wide"><input type="checkbox" name="ikinciOnay"${form.ikinciOnay ? " checked" : ""}> <span>${esc(`${sayi(toplam)} kaydın kaybolmasını kabul ediyorum`)}</span></label>` : ""}
          <div class="hof-actions is-wide"><button type="button" class="hof-button hof-button-ghost" data-devir-geri-al-vazgec>Vazgeç</button><button type="submit" class="hof-button hof-button-danger" data-devir-geri-al-onay${durum.acik && !gonderiyor ? "" : ' disabled aria-describedby="hof-devir-geri-al-neden"'}>Geri Al</button></div>
          ${durum.acik ? "" : `<p class="hof-devir-neden-yazi is-wide" id="hof-devir-geri-al-neden" data-devir-geri-al-neden>${esc(durum.neden)}</p>`}
        </form>`;
      const passwordInput = box().querySelector('[name="parola"]');
      if (passwordInput) passwordInput.value = form.parola;
    };
    const tazeleDugme = () => {
      const durum = D5.geriAlDurumu(form, onBilgi || {});
      const button = box().querySelector("[data-devir-geri-al-onay]");
      if (!button) return;
      button.disabled = !durum.acik || gonderiyor;
      let why = box().querySelector("[data-devir-geri-al-neden]");
      if (durum.acik) why?.remove();
      else {
        if (!why) {
          why = HOF.el("p", { class: "hof-devir-neden-yazi is-wide", id: "hof-devir-geri-al-neden", "data-devir-geri-al-neden": "" });
          box().querySelector("[data-devir-geri-al-form]").append(why);
        }
        why.textContent = durum.neden;
      }
    };
    const cizIs = () => {
      const j = job || {};
      if (j.state === "running" || j.yenidenBaslatiliyor) {
        box().innerHTML = `<p class="hof-devir-surer" role="status" aria-busy="true" data-devir-geri-al-asama>${esc(j.yenidenBaslatiliyor ? "Program yeniden başlatılıyor; hazır olunca durum kendiliğinden yenilenir" : D5.asamaAdi("geriAl", j.asama))}…</p><div class="hof-progress hof-devir-cubuk"><span style="width:${j.yenidenBaslatiliyor ? 100 : D5.asamaOrani("geriAl", j.asama)}%"></span></div>`;
        return;
      }
      if (j.state === "done" || j.state === "arsivden") {
        box().innerHTML = `<div data-devir-geri-al-sonuc="tamam"><p class="hof-devir-iyi"><b>Devir geri alındı.</b> ${esc(`${j.yil || ""} yılının devri kaldırıldı; şirket devirden önceki hâline döndü.`)}</p>${j.yedek ? `<p>Geri almadan önceki hâlin yedeği: <code>${esc(j.yedek)}</code></p>` : ""}${(j.uyarilar || []).length ? D5.nedenlerHtml([], j.uyarilar) : ""}<div class="hof-actions"><button type="button" class="hof-button" data-devir-geri-al-kapat>Kapat</button></div></div>`;
        return;
      }
      box().innerHTML = `<div data-devir-geri-al-sonuc="durdu"><p>Geri alma tamamlanmadı.${j.canli?.ayni === true ? " Şirketin verisi değişmedi." : ""}</p>${D5.nedenlerHtml(j.nedenler?.length ? j.nedenler : j.hata ? D5.hataNedenleri(j.hata) : [], j.uyarilar || [])}<div class="hof-actions"><button type="button" class="hof-button" data-devir-geri-al-kapat>Kapat</button></div></div>`;
    };
    const yokla = async () => {
      if (!job?.id || !modal.node.isConnected) return;
      try {
        job = { ...(await HOF.api(`/api/admin/devir/geri-al/${encodeURIComponent(job.id)}`)), yenidenBaslatiliyor: false };
      } catch (error) {
        if (error.status === 0 || error.status >= 500) {
          job = { ...job, yenidenBaslatiliyor: job.yenidenBekle === true };
          cizIs();
          return setTimeout(yokla, D5.yoklamaAraligi(document.hidden));
        }
        if (error.status === 404) {
          const archives = await HOF.api("/api/admin/devir/archives").catch(() => ({ archives: null }));
          const kaldi = (archives.archives || []).some(item => item.companyId === HOF.companyId && String(item.year) === String(job.yil));
          job = archives.archives && !kaldi ? { ...job, state: "arsivden" } : { ...job, state: "stopped", hata: error };
          ssSet(STORE_IS, null);
          cizIs();
          return yukle();
        }
        job = { ...job, state: "stopped", hata: error };
      }
      if (job.state === "running") {
        cizIs();
        return setTimeout(yokla, D5.yoklamaAraligi(document.hidden));
      }
      if (job.state === "done" && job.sonuc?.yenidenBaslatma?.gerekli && job.sonuc.yenidenBaslatma.istendi) {
        job = { ...job, yenidenBekle: true, yenidenBaslatiliyor: true };
        cizIs();
        return yenidenBaslamaBekle(async () => {
          job = { ...job, state: "arsivden", yenidenBaslatiliyor: false };
          ssSet(STORE_IS, null);
          cizIs();
          yukle();
        });
      }
      ssSet(STORE_IS, null);
      cizIs();
      yukle();
    };
    modal.dialog.addEventListener("input", event => {
      const field = event.target;
      if (!field.name || !(field.name in form)) return;
      form[field.name] = field.type === "checkbox" ? field.checked : field.value;
      tazeleDugme();
    });
    modal.dialog.addEventListener("change", event => {
      if (event.target.name === "ikinciOnay") {
        form.ikinciOnay = event.target.checked;
        tazeleDugme();
      }
    });
    modal.dialog.addEventListener("click", event => {
      if (event.target.closest("[data-devir-geri-al-vazgec], [data-devir-geri-al-kapat]")) modal.close();
      const git1 = event.target.closest("[data-devir-git]");
      if (git1) git(git1.dataset.devirGit, git1.dataset.devirKayit || "");
    });
    modal.dialog.addEventListener("submit", async event => {
      event.preventDefault();
      if (!D5.geriAlDurumu(form, onBilgi || {}).acik || gonderiyor) return;
      gonderiyor = true;
      tazeleDugme();
      try {
        job = await HOF.api("/api/admin/devir/geri-al", { method: "POST", body: { company: HOF.companyId, year: onBilgi.yil, confirm: form.kod.trim(), onay: form.sozcuk.trim(), password: form.parola, gerekce: form.gerekce.trim(), kayitSayisi: Number(onBilgi.sonrakiKayit?.toplam) || 0 } });
        ssSet(STORE_IS, { tur: "geri-al", id: job.id, company: HOF.companyId, yil: onBilgi.yil, an: new Date().toISOString() });
        cizIs();
        setTimeout(yokla, D5.yoklamaAraligi(document.hidden));
      } catch (error) {
        gonderiyor = false;
        hata = error;
        // İkinci onay sayısı değiştiyse (arada kayıt girildi): yeni sayı gösterilir, onay yeniden istenir.
        if (error.data?.ileti?.sonrakiKayit) {
          onBilgi = { ...onBilgi, sonrakiKayit: error.data.ileti.sonrakiKayit };
          form.ikinciOnay = false;
        }
        cizForm();
      }
    });
    if (isId) {
      const kayit = ssGet(STORE_IS);
      job = { id: isId, yil: kayit?.yil || "", state: "running", asama: "basladi" };
      cizIs();
      return yokla();
    }
    try {
      onBilgi = await HOF.api(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(HOF.companyId)}`);
      form.kod = onBilgi.onay?.kod || "";
      cizForm();
    } catch (error) {
      box().innerHTML = `${D5.nedenlerHtml(D5.hataNedenleri(error), [])}<div class="hof-actions"><button type="button" class="hof-button" data-devir-geri-al-kapat>Kapat</button></div>`;
    }
  }

  // ---------- Olaylar ----------
  function onClick(event) {
    const target = event.target.closest("button, a");
    if (!target || target.disabled) return;
    if (target.matches("[data-devir-git]")) return git(target.dataset.devirGit, target.dataset.devirKayit || "");
    if (target.matches("[data-devir-tazele]")) return yukle();
    if (target.matches("[data-devir-basla]")) {
      S.adim = 1;
      S.preview = null;
      S.dene = null;
      S.job = null;
      S.yazilanKod = companyCode();
      return ciz();
    }
    if (target.matches("[data-devir-durum-don]")) {
      S.adim = "durum";
      return yukle();
    }
    if (target.matches("[data-devir-yedekler]")) {
      event.preventDefault();
      return git("admin:backups:devir");
    }
    if (target.matches("[data-devir-geri-al]")) return geriAlPenceresi();
    if (target.matches("[data-devir-arsiv-ac]")) return arsiviAc(target.dataset.devirArsivAc, { companyId: HOF.companyId, yeniSekme: true }).catch(error => HOF.toastError(error));
    if (target.matches("[data-devir-dogrula]")) return dogrula(target);
    if (target.matches("[data-devir-vazgec]")) {
      stopPoll();
      S.adim = "durum";
      ssSet("hof-devir-sihirbaz", null);
      return ciz();
    }
    if (target.matches("[data-devir-geri]")) {
      S.adim = Math.max(1, S.adim - 1);
      return ciz();
    }
    if (target.matches("[data-devir-yeniden]")) return onizlemeBaslat();
    if (target.matches("[data-devir-dene]")) return deneBaslat();
  }
  async function dogrula(button) {
    const row = button.closest("tr");
    const cell = row?.querySelector("[data-devir-arsiv-durum]");
    button.disabled = true;
    if (cell) cell.textContent = "Doğrulanıyor…";
    try {
      await HOF.api("/api/admin/devir/archives/verify", { method: "POST", body: { company: HOF.companyId, year: button.dataset.devirDogrula } });
      const archives = await HOF.api("/api/admin/devir/archives");
      S.archives = archives.archives || [];
      const entry = arsivlerim().find(item => String(item.year) === button.dataset.devirDogrula);
      if (cell) cell.textContent = entry?.statusLabel || "—";
    } catch (error) {
      if (cell) cell.textContent = "Okunamadı";
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  }
  async function onSubmit(event) {
    event.preventDefault();
    const ileri = D5.ileriDurumu(S.adim, { cutoff: S.cutoff, option: S.option, preview: S.preview, dene: S.dene?.state, yazilanKod: S.yazilanKod, kod: companyCode() });
    if (!ileri.acik) return;
    if (S.adim === 1) {
      S.adim = 2;
      if (!S.preview || S.preview.cutoff !== S.cutoff || S.preview.option !== S.option || S.preview.state === "failed") return onizlemeBaslat();
      return ciz();
    }
    if (S.adim === 2) {
      S.adim = 3;
      return ciz();
    }
    if (S.adim === 3) {
      S.adim = 4;
      kaydet();
      if (S.preview?.option !== S.option) return onizlemeBaslat();
      return ciz();
    }
    if (S.adim === 4) {
      S.adim = 5;
      kaydet();
      return ciz();
    }
    if (S.adim === 5) {
      const button = root()?.querySelector("[data-devir-ileri]");
      if (button) button.disabled = true;
      return devriBaslat();
    }
  }
  function onChange(event) {
    const t = event.target;
    if (t.matches("[data-devir-kesim]")) {
      S.cutoff = t.value;
      S.preview = null;
      return ciz();
    }
    if (t.name === "devir-option") {
      S.option = t.value;
      S.dene = null;
      return ileriTazele();
    }
  }
  function onInput(event) {
    if (event.target.matches("[data-devir-onay-kod]")) {
      S.yazilanKod = event.target.value;
      ileriTazele();
    }
  }
  function onKey(event) {
    if (event.key !== "Escape" || HOF.hasOpenModal?.() || !event.target.closest?.("[data-devir-sihirbaz]")) return;
    event.preventDefault();
    root()?.querySelector("[data-devir-vazgec]")?.click();
  }
  document.addEventListener("visibilitychange", () => {
    // Görünür olunca bekleme kısalır (yoklama aralığı 5 sn'den 1 sn'ye) — süren yoklama hemen bir kez daha.
    if (!document.hidden && timer) {
      const fn = S.adim === "islem" ? isiYokla : S.dene?.state === "running" ? deneYokla : onizlemeYokla;
      poll(fn);
    }
  });

  function bagla() {
    const node = root();
    if (!node || node.dataset.devirBagli) return;
    node.dataset.devirBagli = "1";
    node.addEventListener("click", onClick);
    node.addEventListener("submit", onSubmit);
    node.addEventListener("change", onChange);
    node.addEventListener("input", onInput);
    node.addEventListener("keydown", onKey);
  }
  HOF.devirEkrani = {
    yukle: () => {
      bagla();
      return yukle();
    },
    git,
    geriAl: geriAlPenceresi,
  };
})();
