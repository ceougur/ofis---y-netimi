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
      // 2.5.2 D5 TUR 2: Devri Yenile (sunucu routes/devir.mjs yenile + devir-worker runRenewDry; devrin kendi adımları arada).
      yenile: [
        ["basladi", "Düzeltme Oturumu Hazırlanıyor"],
        ["oturum", "Düzeltme Oturumu Açık"],
        ["bitir", "Düzeltmeler Alınıyor"],
        ["yenile-fark", "Düzeltmeler Karşılaştırılıyor"],
        ["yenile-onceki-plan", "Önceki Devir Planı Okunuyor"],
        ["kopya", "Verinin Kopyası Alınıyor"],
        ["plan", "Devir Planı Hesaplanıyor"],
        ["arsiv", "Arşiv Dosyası Hazırlanıyor"],
        ["yeni-yil", "Yeni Yılın Dosyası Hazırlanıyor"],
        ["degismez", "Tutarlar Karşılaştırılıyor"],
        ["yenile-yeni-yil", "Yeni Yıla Düzeltmeler Aktarılıyor"],
        ["yenile-takas-kapat", "Şirket Kapatılıyor"],
        ["yenile-takas-eski-arsiv", "Önceki Arşiv Ayrılıyor"],
        ["yenile-takas-arsiv", "Yenilenen Arşiv Yerine Taşınıyor"],
        ["yenile-takas-canli", "Yenilenen Yıl Devreye Alınıyor"],
      ],
    };
    const GENEL = { onizleme: "Ön İzleme Sürüyor", devir: "Devir Sürüyor", geriAl: "Geri Alma Sürüyor", yenile: "Devri Yenileme Sürüyor" };
    const asamaAdi = (tur, asama) => (ASAMALAR[tur] || []).find(([kod]) => kod === asama)?.[1] || GENEL[tur] || "Sürüyor";
    const asamaOrani = (tur, asama) => {
      const list = ASAMALAR[tur] || [];
      const index = list.findIndex(([kod]) => kod === asama);
      return index < 0 ? 0 : Math.round(((index + 1) / (list.length + 1)) * 100);
    };
    // Yoklama: sekme görünürken 1 sn, görünmezken 5 sn (gereksiz yük yok — d5-tasarim §9 madde 18).
    const yoklamaAraligi = gizli => (gizli ? 5000 : 1000);
    // Devri Yenile: oturum açıkken 15 sn (gizliyken 60 sn) — oturum iki saate kadar sürer, bu sürede saniyede bir istek gereksiz yük olurdu; bitirme sürerken devrin aralığı.
    const yenileYoklamaAraligi = (state, gizli) => (state === "oturum" ? (gizli ? 60000 : 15000) : yoklamaAraligi(gizli));

    // Sayıdan sonraki yönelme eki, sayının okunuşunun son sözcüğüne göre ("31.12.2026'ya", "16:30'a", "14:05'e", "10:00'a").
    const BIRLER = ["", "'e", "'ye", "'e", "'e", "'e", "'ya", "'ye", "'e", "'a"];
    const ONLAR = ["", "'a", "'ye", "'a", "'a", "'ye", "'a", "'e", "'e", "'a"];
    const yonelmeEki = value => {
      const n = Math.abs(Math.trunc(Number(value) || 0));
      if (n === 0) return "'a";
      if (n % 10) return BIRLER[n % 10];
      if (n % 100) return ONLAR[(n % 100) / 10];
      if (n % 1000000) return "'e";
      return "'a";
    };
    /** "31.12.2026'ya" (gün + yılın okunuşuna göre ek). */
    const gunEki = iso => (gun(iso) ? `${gun(iso)}${yonelmeEki(String(iso).slice(0, 4))}` : "");
    /** "05.12.2026 16:30'a kadar" — tarayıcının yerel saatiyle; dakika 00 ise saatin okunuşuna göre ek. Geçersiz tarih → "". */
    const saatKadar = iso => {
      const date = new Date(String(iso || ""));
      if (!iso || Number.isNaN(date.getTime())) return "";
      const p = n => String(n).padStart(2, "0");
      return `${p(date.getDate())}.${p(date.getMonth() + 1)}.${date.getFullYear()} ${p(date.getHours())}:${p(date.getMinutes())}${yonelmeEki(date.getMinutes() || date.getHours())} kadar`;
    };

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
      "accounts:doubtful": { yer: "ana", ac: "cari", bolum: "supheli" },
      "reports:vade": { yer: "ana", ac: "vade-takip" },
      "whatsapp:batches": { yer: "ana", ac: "whatsapp" },
      "admin:opening-review": { yer: "yonetim", sekme: "system/acilis-olabilir" },
      "admin:rule-diff": { yer: "yonetim", sekme: "system" },
      "admin:period-lock": { yer: "yonetim", sekme: "system" },
      "oturum:donem-kilidi": { yer: "oturum" },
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

    // 2.5.4 (3.6): hedef bu sayfada açılabiliyor mu — açılamıyorsa 'Nereye' düğme değil düz yazıdır (ölü düğme yok). Kuralı sayfa verir (yetki, oturumun hâli); kuralsız her hedef düğmedir.
    let hedefKurali = () => true;
    const hedefKuraliKoy = kural => {
      hedefKurali = kural;
    };

    // ---------- İleti (dört alan) ----------
    /** Bir neden / uyarı kartı. seviye "uyarir" → "Neden Önemli", öbürü "Neden Duruyor". kod HİÇBİR ZAMAN gösterilmez; dört alan yoksa metin (sunucunun birleşik cümlesi). nedenAdi: o başlığın yerine (kullanıcının kendi Vazgeç'i bir duruş nedeni değildir → "Açıklama"; 2.5.5 E16). */
    function iletiHtml(ileti, { sira = 0, nedenAdi = "" } = {}) {
      const item = ileti && typeof ileti === "object" ? ileti : { metin: String(ileti || "") };
      const uyari = item.seviye === "uyarir";
      const baslik = String(item.baslik || "").trim() || (uyari ? "Uyarı" : "Devri Durduran Neden");
      const adimlar = (Array.isArray(item.neYapmali) ? item.neYapmali : []).filter(step => String(step || "").trim());
      const dort = Boolean(String(item.neOldu || "").trim() || String(item.neden || "").trim() || adimlar.length);
      const ekran = String(item.nereye?.ekran || "").trim();
      const hedef = String(item.nereye?.hedef || "").trim();
      const nereye = ekran
        ? hedefOf(hedef) && hedefKurali(hedef)
          ? `<button type="button" class="hof-link-button hof-devir-git" data-devir-git="${esc(hedef)}"${item.nereye?.kayit?.kimlik ? ` data-devir-kayit="${esc(item.nereye.kayit.kimlik)}"` : ""}>${esc(ekran)}</button>`
          : `<span data-devir-yer>${esc(ekran)}</span>`
        : "";
      const satir = (etiket, html, ek = "") => (html ? `<div${ek}><dt>${esc(etiket)}</dt><dd>${html}</dd></div>` : "");
      const govde = dort
        ? `<dl class="hof-devir-dort">
            ${satir("Ne Oldu", esc(String(item.neOldu || "").trim()))}
            ${satir(nedenAdi || (uyari ? "Neden Önemli" : "Neden Duruyor"), esc([String(item.neden || "").trim(), String(item.guvence || "").trim()].filter(Boolean).join(" ")))}
            ${satir("Ne Yapmalı", adimlar.length === 1 ? esc(adimlar[0]) : adimlar.length ? `<ol>${adimlar.map(step => `<li>${esc(step)}</li>`).join("")}</ol>` : "")}
            ${satir("Nereye", nereye)}
            ${satir("Ayrıntı", item.tamListe ? `<div class="hof-devir-ayrinti" tabindex="0" role="region" aria-label="${esc(`${baslik} — Ayrıntı`)}">${esc(item.tamListe)}</div>` : "")}
          </dl>`
        : `<p class="hof-devir-metin">${esc(String(item.metin || item.error || "").trim() || "Nedeni sunucudan okunamadı; sayfayı yenileyip yeniden deneyin.")}</p>`;
      return `<article class="hof-devir-neden ${uyari ? "is-uyari" : "is-durdurur"}" data-devir-neden="${uyari ? "uyarir" : "durdurur"}"${sira ? ` data-sira="${sira}"` : ""}>
          <h4>${esc(baslik)}</h4>${govde}
        </article>`;
    }
    // son-mm1 (UX-13): ön denetimin ÖZET satırı ("… n neden var (her biri aşağıda ayrıca yazılı)") bir neden değildir — başlık sayısına girmez, listenin üstünde sırasız durur;
    // başlıktaki sayı = gerçek neden sayısı = özetin söylediği sayı. Özet: sunucunun işareti (ozet: true; Devri Yenile) ya da olağan devrin özet kodu.
    const ozetMi = item => Boolean(item && typeof item === "object" && (item.ozet === true || item.kod === "on-denetim"));
    /** Nedenler ve uyarılar iki AYRI başlık altında, hepsi birlikte. */
    function nedenlerHtml(durdurur = [], uyarir = []) {
      const stop = Array.isArray(durdurur) ? durdurur : [];
      const warn = Array.isArray(uyarir) ? uyarir : [];
      const block = (baslik, all, bos, tur) => {
        const ozet = tur === "durdurur" ? all.filter(ozetMi) : [];
        const list = tur === "durdurur" ? all.filter(item => !ozetMi(item)) : all;
        const ust = ozet.map(item => iletiHtml({ ...item, seviye: item.seviye || "durdurur" }).replace('data-devir-neden="durdurur"', 'data-devir-neden="durdurur" data-devir-neden-ozet')).join("");
        return `<section class="hof-devir-nedenler is-${tur}${all.length ? "" : " is-bos"}" data-devir-nedenler="${tur}" aria-label="${esc(baslik)}"><h3>${esc(baslik)} <span class="hof-devir-sayi">${sayi(list.length)}</span></h3>${ust}${list.length ? list.map((item, index) => iletiHtml({ ...item, seviye: tur === "uyarir" ? "uyarir" : item.seviye || "durdurur" }, { sira: index + 1 })).join("") : ozet.length ? "" : `<p class="hof-muted">${esc(bos)}</p>`}</section>`;
      };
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
        // 2.5.2 D5 TUR 2 (C1): Denetle durduysa ya da tamamlanamadıysa İleri / Devri Başlat kapalı — nedenleri Ön İzleme adımında.
        if (adim === 4 && ctx.dene && ctx.dene !== "done") return { acik: false, neden: "Denetle durdu; nedenleri Ön İzleme adımında. Nedenleri giderip Denetle'ye yeniden basın." };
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

    // ---------- 2.5.2 D5 TUR 2: Devri Yenile ----------
    /** Başlat düğmesi: gerekçe (en az 3 harf), uyarı onayı, beyan dönemi geçtiyse ikinci onay. Kapalıysa görünür neden. */
    function yenileDurumu(form = {}, { ikinciGerekli = false } = {}) {
      if (String(form.gerekce || "").trim().length < 3) return { acik: false, neden: "Gerekçe en az 3 harf olmalı." };
      if (!form.uyari) return { acik: false, neden: "Uyarıyı okuyup onay kutusunu işaretleyin." };
      if (ikinciGerekli && !form.ikinciOnay) return { acik: false, neden: "Beyan dönemi geçti; devam etmek için ikinci onay kutusunu da işaretleyin." };
      return { acik: true };
    }
    // Çakışma satırları (sunucu renewConflicts): kalem / cari kimlikleri ekrana çıkmaz; bağlı kayıt türü, tarihi ve tutarlar gösterilir.
    const CAKISMA_NEDENI = { "kalem-yok": "Düzeltmede bu kalem kalmadı", "cari-degisti": "Kalem başka bir cariye geçti", "tutar-dustu": "Kalemin tutarı bağlı tutarın altına indi" };
    const KAYIT_TURU = { in: "Tahsilat", out: "Ödeme", debt: "Borç Kaydı", credit: "Alacak Kaydı" };
    const kayitAdi = row => (row?.tablo === "invoice_offsets" ? "Mahsup" : row?.tablo === "account_entries" ? KAYIT_TURU[row.tur] || "Cari Hareketi" : row?.tablo === "cheques" ? "Çek / Senet" : "Bağlı Kayıt");
    const kurus = minor => (minor === null || minor === undefined || minor === "" ? "—" : new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((Number(minor) || 0) / 100));
    function cakismaHtml(list = []) {
      const rows = Array.isArray(list) ? list : [];
      if (!rows.length) return "";
      const body = rows
        .map(row => {
          const bagli = (Array.isArray(row.satirlar) ? row.satirlar : []).map(item => `${gun(item.tarih) || "—"} · ${kayitAdi(item)}`);
          return `<tr data-devir-cakisma="${esc(row.neden || "")}"><td>${esc(bagli.join(", ") || "—")}</td><td class="num">${esc(kurus(row.bagliMinor))}</td><td class="num">${esc(kurus(row.eskiMinor))}</td><td class="num">${esc(row.yeniMinor === null || row.yeniMinor === undefined ? "Kalmadı" : kurus(row.yeniMinor))}</td><td>${esc(CAKISMA_NEDENI[row.neden] || "Çakışma")}</td></tr>`;
        })
        .join("");
      return `<div class="hof-devir-tablo" data-devir-cakisma-listesi><table class="hof-table is-dense"><caption>Çakışan Devir Kalemleri</caption><thead><tr><th>Yeni Yıldaki Bağlı Kayıt</th><th class="num">Bağlı Tutar</th><th class="num">Önceki Kalem</th><th class="num">Düzeltilen Kalem</th><th>Neden</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    /** Şirket Verisini Sıfırla'nın kilit cümlesi — kilidin SON hâli (BM-DKA1213-1): değişmediyse ""; devir tabanına indiyse 'indirildi'; kalktıysa 'kaldırıldı'. */
    function sifirlaKilitCumlesi({ once = "", sonra = "", devirBase = "" } = {}) {
      const before = String(once || "");
      const after = String(sonra || "");
      if (before === after) return "";
      if (!after) return `Dönem kilidi (${gun(before)}) kaldırıldı.`;
      if (after === String(devirBase || "")) return `Dönem kilidi ${gunEki(after)} (devir tabanı) indirildi.`;
      return `Dönem kilidi ${gunEki(after)} indirildi.`;
    }

    // ---------- 2.5.2 D5 TUR 3: Devri Yenile durum alanından (sunucu archives[].yenile, kökte sonYenile; tasarım docs/devir/2.5.2-DEVAM/d5t3-tasarim.md §1–§3) ----------
    const YENILE_GENEL = "Devri Yenile şu an yapılamaz; sayfayı yenileyip yeniden deneyin.";
    const YENILE_BAKIM = "Bu şirkette şu an bir devir işlemi sürüyor; bitmesini bekleyin.";
    /** Devri Yenile düğmesi: yalnız mumkun === true iken açık. Alan yoksa (eski sunucu) bakımda pasif, değilse açık. Kapalıyken görünür cümle + sunucunun dört alanlı nedeni;
     *  oturum bu şirkette sürüyorsa (durum "suruyor" + is) oturuma dönüş. Neden koduna / şirket koduna bakılmaz; bilinmeyen durum ekranı düşürmez (kapalı + nedeni). */
    function yenileDugmesi(yenile, { bakim = false } = {}) {
      if (!yenile || typeof yenile !== "object") return bakim ? { acik: false, cumle: YENILE_BAKIM, neden: null, is: "", durum: "" } : { acik: true, cumle: "", neden: null, is: "", durum: "" };
      const durum = String(yenile.durum || "");
      if (yenile.mumkun === true) return { acik: true, cumle: "", neden: null, is: "", durum };
      const neden = yenile.neden && typeof yenile.neden === "object" ? yenile.neden : null;
      const baslik = String(neden?.baslik || "").trim().replace(/[.!]+$/, "");
      const islem = (durum === "yeniden-baslatma-bekliyor" && BEKLEYEN_ISLEM[String(yenile.bekleyen || "")]) || "Devri Yenile";
      return { acik: false, cumle: baslik ? `${islem}: ${baslik}.` : YENILE_GENEL, bekleyen: durum === "yeniden-baslatma-bekliyor" ? String(yenile.bekleyen || "") : "", neden, is: durum === "suruyor" && yenile.is ? String(yenile.is) : "", durum };
    }
    /** Yenile işinin sonucu: 001'de (asama yeniden-baslatma-bekliyor ya da sonuc.yenidenBaslatma.gerekli) düzeltilmiş açılışlar program yeniden başlayınca devreye girer — başarı cümlesi o zaman değil. */
    function yenileSonucu(job = {}) {
      const j = job && typeof job === "object" ? job : {};
      const yil = /^\d{4}$/.test(String(j.yil || "")) ? String(j.yil) : "";
      const bekliyor = j.state === "done" && (j.asama === "yeniden-baslatma-bekliyor" || j.sonuc?.yenidenBaslatma?.gerekli === true);
      if (!bekliyor) return { bekliyor: false, istendi: false, cumle: "" };
      const istendi = j.sonuc?.yenidenBaslatma?.istendi === true;
      const ilk = `${yil ? `${yil} yılının devri` : "Devir"} düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer.`;
      return {
        bekliyor: true,
        istendi,
        cumle: istendi
          ? `${ilk} Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir.`
          : `${ilk} Program bu kurulumda kendiliğinden yeniden başlayamıyor: programı kapatıp yeniden açın. Yeniden açılana kadar bu şirkete kayıt girilemez.`,
      };
    }
    /** Yeniden başlatmadan sonra 001 yenilemesinin sonucu: sonYenile bu işin yeni çalışmasınınsa tamam / uygulanamadı; değilse satır hâlâ bekliyorsa bekliyor; okunamadıysa bilinmiyor. */
    function yenile001Sonucu({ sonYenile, yeniCalisma = "", satirDurumu = "" } = {}) {
      if (sonYenile === undefined) return { durum: "bilinmiyor", ileti: null, an: "" };
      const son = sonYenile && typeof sonYenile === "object" ? sonYenile : null;
      if (son && yeniCalisma && String(son.calisma || "") === String(yeniCalisma)) {
        return son.ok === true ? { durum: "tamam", ileti: null, an: String(son.an || "") } : { durum: "uygulanamadi", ileti: son.ileti && typeof son.ileti === "object" ? son.ileti : null, an: String(son.an || "") };
      }
      return { durum: satirDurumu === "yeniden-baslatma-bekliyor" ? "bekliyor" : "bilinmiyor", ileti: null, an: "" };
    }
    /** Açılış bildirimi: işaret (bu tarayıcıda 001 Bitir'i 'bekliyor' gördü) sonYenile'yle eşleşirse bir kez. Eşleşmezse "bekle" (işaret kalır); 7 günden eski / bozuk işaret "sil". */
    function acilisBildirimi(isaret, sonYenile, simdi = Date.now()) {
      if (!isaret || typeof isaret !== "object" || !isaret.calisma) return { tur: "sil" };
      const an = Date.parse(String(isaret.an || ""));
      if (!Number.isFinite(an) || simdi - an > 7 * 24 * 3600 * 1000) return { tur: "sil" };
      const sonuc = yenile001Sonucu({ sonYenile, yeniCalisma: isaret.calisma });
      const yil = /^\d{4}$/.test(String(isaret.yil || "")) ? `${isaret.yil} yılının devri` : "Devir";
      if (sonuc.durum === "tamam") return { tur: "tamam", cumle: `${yil} yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi.` };
      if (sonuc.durum === "uygulanamadi") return { tur: "uygulanamadi", ileti: sonuc.ileti || { baslik: "Devri Yenileme Uygulanamadı", metin: YENILE_GENEL } };
      return { tur: "bekle" };
    }

    // 2.5.3 P3a (B 223 / B 225): devir yedeğinin OKUNUR adı — ham ad ("2026-12-11T00-21-27-882Z-devir-oncesi-2026": ISO an, 'Z') yerine "11.12.2026 03:21 — Devir Öncesi Yedek (2026)".
    // Saat bu bilgisayarın saat dilimiyle (Intl; ekranın öbür saatleriyle aynı) — sunucunun ürettiği başlıktaki saat ikinci kez yazılmaz. Tanınmayan ad aynen döner (bilgi kaybolmaz).
    const YEDEK_TURU = { "devir-oncesi": "Devir Öncesi Yedek", "devri-geri-al-oncesi": "Devri Geri Al Öncesi Yedek", "devri-yenile-oncesi": "Devri Yenile Öncesi Yedek" };
    const anMetni = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    function yedekAdi(ad, { alindi = "" } = {}) {
      const name = String(ad || "").trim();
      const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})(?:-(\d{3}))?Z-(devir-oncesi|devri-geri-al-oncesi|devri-yenile-oncesi)-(\d{4})$/.exec(name);
      if (!m) return name;
      const iso = /^\d{4}-\d{2}-\d{2}T/.test(String(alindi || "")) ? String(alindi) : `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.${m[7] || "000"}Z`;
      const at = new Date(iso);
      return `${Number.isNaN(at.getTime()) ? "" : `${anMetni.format(at)} — `}${YEDEK_TURU[m[8]]} (${m[9]})`;
    }
    // 2.5.3 DZ1 (M3 — DKB DÜŞÜK-2; K3): Geri Al penceresinin 'Dönülecek Yedek' metni — okunur ad (B 223 biçimi, bu bilgisayarın saati — B 225) + yedeği ALAN KİŞİ (sunucunun
    // yapılandırılmış 'alan' alanı; başlık metni ayrıştırılmaz): "12.12.2026 08:29 — Devir Öncesi Yedek (2026) · Ofis yöneticisi". Ad tanınmazsa sunucunun başlığı (kişi zaten içinde).
    function geriAlYedekMetni(yedek) {
      const y = yedek && typeof yedek === "object" ? yedek : {};
      const ham = String(y.ad || "");
      const okunur = yedekAdi(ham, { alindi: y.alindi });
      if (okunur === ham) return String(y.baslik || ham);
      const alan = String(y.alan || "").trim();
      return alan ? `${okunur} · ${alan}` : okunur;
    }
    /** Yönetim › Yıl Sonu Devri, verilen şirketle (admin.js ?sirket=). */
    const yonetimAdresi = sirket => `/admin.html${sirket ? `?sirket=${encodeURIComponent(sirket)}` : ""}#devir`;
    // 2.5.3 P3a (B 224): program yeniden başlatılınca uygulanacak işlemin adı (sunucu archives[].yenile.bekleyen) — durum bandı 'Devri Yenile: …' yerine o işlemin adıyla.
    const BEKLEYEN_ISLEM = { "devri-geri-al": "Devri Geri Al", "devri-yenile": "Devri Yenile", devir: "Yıl Sonu Devri" };

    return { yedekAdi, geriAlYedekMetni, BEKLEYEN_ISLEM, yonetimAdresi, esc, gun, sayi, ASAMALAR, asamaAdi, asamaOrani, yoklamaAraligi, yenileYoklamaAraligi, yonelmeEki, gunEki, saatKadar, HEDEFLER, hedefOf, hedefAdresi, hedefKuraliKoy, iletiHtml, nedenlerHtml, hataNedenleri, raporHtml, ADIMLAR, ileriDurumu, devirYillari, arsivNotu, geriAlDurumu, yenileDurumu, cakismaHtml, sifirlaKilitCumlesi, yenileDugmesi, yenileSonucu, yenile001Sonucu, acilisBildirimi };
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
  // 2.5.2 D5 TUR 3: 001 Devri Yenile açılış işareti (bu tarayıcıda Bitir "yeniden başlatma bekliyor" görüldü; sonuç açılışta bir kez bildirilir).
  const ISARET_001 = "hof-devir-001-yenile";
  const isaretOku = () => {
    try {
      return JSON.parse(localStorage.getItem(ISARET_001) || "null");
    } catch {
      return null;
    }
  };
  const isaretYaz = value => {
    try {
      if (value === null) localStorage.removeItem(ISARET_001);
      else localStorage.setItem(ISARET_001, JSON.stringify(value));
    } catch {
      // Tarayıcı saklamayı kapatmışsa açılış bildirimi yalnız Yıl Sonu Devri'nde (kalıcı kart / sonuç ekranı) görünür.
    }
  };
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
    // 2.5.2 D5 TUR 2 (sonda): arşivin şirketi adreste (&sirket=) — yeni pencere sunucudaki şirket seçimine (başka pencerede değişebilir) bağlı kalmadan o şirketin
    // arşivini açar; seçim değiştirilmez (önceden seçim değiştiriliyordu: iki pencere / iki şirkette arşiv başka şirketle açılabiliyordu).
    const company = companyId || HOF.companyId || HOF.user?.company?.id || "";
    const params = new URLSearchParams({ arsiv: String(year) });
    if (company) params.set("sirket", company);
    const url = `/?${params.toString()}`;
    if (yeniSekme) window.open(url, "_blank", "noopener");
    else window.location.href = url;
  }

  // =====================================================================================================
  // ANA SAYFA: arşiv şeridi, arşivde yazma reddi, bakım kapısı iletisi, arşiv notu, Nereye (devirGit)
  // =====================================================================================================
  let baseOnce = null;
  let archiveListOnce = null;
  // Dönem kilidi Finans Raporları yetkisi ister; yetkisi olmayan (Avukat) devrin son gününü arşiv bilgisinden okur (S-258-20).
  const devirBase = () => (baseOnce ||= yetkiliMi("overview.view") ? HOF.api("/api/workspace/ledger/lock").then(data => String(data?.devirBase || ""), () => "") : arsivTabani());
  const arsivListesi = () => (archiveListOnce ||= yetkiliMi("system.manage") ? HOF.api("/api/admin/devir/archives").then(data => data?.archives || [], () => []) : Promise.resolve([]));
  // 2.5.2 D5 TUR 2: arşiv bilgisi (kesim, yenilenme anı, şirket adı) her kullanıcıya salt okunur uçtan (arsiv-bilgi); dönem kilidini okuyabilen kişide devirsiz dosyada hiç istenmez.
  let bilgiOnce = null;
  const arsivBilgi = () => (bilgiOnce ||= HOF.api("/api/admin/devir/arsiv-bilgi").then(data => data?.archives || [], () => []));
  const sirketim = () => HOF.companyId || HOF.user?.company?.id || "";
  const arsivTabani = () => arsivBilgi().then(list => list.filter(item => item.companyId === sirketim()).map(item => String(item.cutoff || "")).sort().at(-1) || "");
  HOF.on?.("live:resync", () => {
    baseOnce = null;
    bilgiOnce = null;
  });

  /** 'Bu dönem arşivde' notu: anchor'ın hemen önüne TEK not (varsa yerinde güncellenir). Devirsiz dosyada ve arşiv kipinde hiçbir şey eklemez. */
  function not(anchor, { from = "", to = "", rapor = null } = {}) {
    if (!anchor || HOF.archiveYear) return Promise.resolve(null);
    return devirBase()
      .then(base => Promise.all([base, base ? arsivBilgi() : []]))
      .then(([base, archives]) => {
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
  HOF.devirArsiv = { not, ac: arsiviAc, taban: devirBase };

  // Arşiv kipi: şerit + yazma reddi.
  let refusalOpen = false;
  function seritKur() {
    if (!HOF.archiveYear || document.getElementById("hof-archive-bar")) return;
    if (HOF.renewSession) return oturumSeridiKur();
    // Şirket adı: pencere arşivin şirketiyle açıldıysa (&sirket=) seçili şirketin adı yazılmaz; ad arşiv bilgisinden gelir.
    const company = HOF.user?.company?.id === HOF.companyId ? HOF.user.company : null;
    const bar = HOF.el(
      "div",
      { id: "hof-archive-bar", class: "hof-devir-arsiv-serit", role: "status", "data-archive-bar": "" },
      `<b>${esc(HOF.archiveYear)} Arşivi — Yalnız Görüntüleme</b><span data-archive-company>${esc(company?.label || "")}</span><span data-archive-cutoff></span><span data-archive-renewed hidden></span><span class="hof-devir-arsiv-uyari" data-archive-warning hidden></span><a class="hof-button hof-button-small" href="/" data-working-year>Çalışma Yılına Dön</a>`,
    );
    document.body.prepend(bar);
    document.documentElement.classList.add("hof-has-archive-bar");
    // Şerit sabit (CSS); sayfa ve kenar çubuğu şeridin gerçek yüksekliği kadar aşağıdan başlar (dar ekranda şerit iki satıra iner).
    const olc = () => document.documentElement.style.setProperty("--hof-arsiv-serit", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    olc();
    if (window.ResizeObserver) new ResizeObserver(olc).observe(bar);
    // 2.5.2 D5 TUR 2: kesim, şirket adı ve yenilenme anı arşiv bilgisinden (yönetici olmayan kullanıcı dahil); dosya durumu uyarısı yalnız yöneticiye (yönetici ucu).
    arsivBilgi().then(list => {
      const entry = list.find(item => item.companyId === HOF.companyId && String(item.year) === HOF.archiveYear);
      if (!entry) return;
      if (entry.companyLabel) bar.querySelector("[data-archive-company]").textContent = entry.companyLabel;
      if (entry.cutoff) bar.querySelector("[data-archive-cutoff]").textContent = `Son İşlem Tarihi ${gun(entry.cutoff)}`;
      if (entry.renewedAt) {
        const node = bar.querySelector("[data-archive-renewed]");
        node.textContent = `Devir Yenilendi ${HOF.formatDateTime(entry.renewedAt)}`;
        node.hidden = false;
      }
      // 2.5.3 P3a (B 221 — F-8 (b) = A, "Muhasebe rolü Devir Raporu'nu okur"): bu yılın Devir Raporu (PDF; yalnız okuma) — yönetici ya da Finans Raporları yetkisi olan kişiye. Düğme
      // belge çıktısı olduğu için dışa aktarım ailesinden (UI11: HOF.outputButton, adlı "Devir Raporu - PDF" — "Cari Ekstre - PDF" gibi); komşusu 'Çalışma Yılına Dön' ile aynı
      // yükseklik ve hizada (ders 57; e2e senaryo-p3a-devir-253). Sunucu yetkiyi yine kendisi denetler (yetkisize 403).
      if ((yetkiliMi("system.manage") || yetkiliMi("overview.view")) && !bar.querySelector("[data-archive-devir-rapor]")) {
        const q = new URLSearchParams({ company: HOF.companyId, year: HOF.archiveYear });
        bar.querySelector("[data-working-year]")?.insertAdjacentHTML("beforebegin", HOF.outputButton({ kind: "pdf", label: "Devir Raporu - PDF", href: `/api/admin/devir/rapor.pdf?${q.toString()}`, tip: "Bu yılın Devir Raporu PDF olarak açılır", attrs: 'target="_blank" rel="noopener" data-archive-devir-rapor' }));
      }
      olc();
    });
    arsivListesi().then(list => {
      const entry = list.find(item => item.companyId === HOF.companyId && String(item.year) === HOF.archiveYear);
      if (entry && (entry.status === "changed" || entry.status === "missing")) uyariYaz(`Arşiv dosyasının durumu: ${entry.statusLabel}. Yıl Sonu Devri'nde arşivi doğrulayın.`);
    });
  }

  // ---------- 2.5.2 D5 TUR 2: devir düzeltme oturumu (ana sayfa; "/?hofCompany=&hofArchive=&yenile=") ----------
  // Şerit: "Devir Düzeltme Oturumu · <yıl> Arşivi · <şirket> · <gün saat>'e kadar · Bitir · Vazgeç". Oturumun durumu 15 sn'de bir (gizliyken 60 sn) okunur; oturum kapanınca
  // (Vazgeç, süre, başka pencereden Bitir) pencere nedenini söyler. Bitir → Yönetim › Yıl Sonu Devri'nde iş izlenir (aynı sekme; iş kimliği sekmede saklı).
  let oturum = null;
  let oturumTimer = 0;
  let oturumKapandi = false;
  function oturumSeridiKur() {
    const r = HOF.renewSession;
    const bar = HOF.el(
      "div",
      { id: "hof-archive-bar", class: "hof-devir-arsiv-serit hof-devir-oturum-serit", role: "status", "data-archive-bar": "", "data-renew-bar": "" },
      `<b>Devir Düzeltme Oturumu</b><span data-archive-company>${esc(`${r.year} Arşivi`)}</span><span data-renew-until></span><span class="hof-devir-arsiv-uyari" data-archive-warning hidden></span><button type="button" class="hof-button hof-button-small hof-button-ghost" data-renew-lock>Dönem Kilidi</button><button type="button" class="hof-button hof-button-small" data-renew-finish>Bitir</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-renew-cancel>Vazgeç</button>`,
    );
    document.body.prepend(bar);
    document.documentElement.classList.add("hof-has-archive-bar");
    const olc = () => document.documentElement.style.setProperty("--hof-arsiv-serit", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    olc();
    if (window.ResizeObserver) new ResizeObserver(olc).observe(bar);
    arsivBilgi().then(list => {
      const entry = list.find(item => item.companyId === r.company && String(item.year) === r.year);
      if (entry?.companyLabel) bar.querySelector("[data-archive-company]").textContent = `${r.year} Arşivi · ${entry.companyLabel}`;
    });
    bar.querySelector("[data-renew-lock]").onclick = () => oturumKilidiPenceresi().catch(error => HOF.toastError(error));
    bar.querySelector("[data-renew-finish]").onclick = () => oturumBitir().catch(error => HOF.toastError(error));
    bar.querySelector("[data-renew-cancel]").onclick = () => oturumVazgec().catch(error => HOF.toastError(error));
    oturumYokla();
  }
  const oturumDugmeleri = kapali => {
    for (const button of document.querySelectorAll("#hof-archive-bar [data-renew-lock], #hof-archive-bar [data-renew-finish], #hof-archive-bar [data-renew-cancel]")) button.disabled = kapali;
  };
  async function oturumYokla() {
    clearTimeout(oturumTimer);
    if (oturumKapandi) return;
    const r = HOF.renewSession;
    try {
      oturum = await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(r.id)}`);
    } catch (error) {
      if (error.status === 404 || error.status === 403) return oturumKapali({ state: "stopped", nedenler: D5.hataNedenleri(error) });
      oturumTimer = setTimeout(oturumYokla, D5.yenileYoklamaAraligi("oturum", document.hidden));
      return;
    }
    const until = document.querySelector("#hof-archive-bar [data-renew-until]");
    if (until) until.textContent = D5.saatKadar(oturum.sonGun);
    if (oturum.state !== "oturum") return oturumKapali(oturum);
    oturumTimer = setTimeout(oturumYokla, D5.yenileYoklamaAraligi(oturum.state, document.hidden));
  }
  function oturumKapali(job) {
    if (oturumKapandi) return;
    oturumKapandi = true;
    clearTimeout(oturumTimer);
    oturumDugmeleri(true);
    // 2.5.4 (3.6): açık pencerelerdeki 'Nereye' düğmeleri kapanmış oturumda bir yere gitmez → düz yazı.
    for (const button of document.querySelectorAll("[data-devir-git]")) button.replaceWith(HOF.el("span", { "data-devir-yer": "" }, esc(button.textContent)));
    const r = HOF.renewSession;
    const surer = job.state === "running" || job.state === "done";
    if (surer) ssSet(STORE_IS, { tur: "yenile", id: r.id, company: r.company, yil: r.year, yeniCalisma: job.yeniCalisma || "", an: new Date().toISOString() });
    const baslik = surer ? "Düzeltme Oturumu Bitirildi" : job.asama === "vazgecildi" ? "Düzeltmeden Vazgeçildi" : "Düzeltme Oturumu Kapandı";
    const cumle = surer
      ? "Oturum bitirildi; düzeltmeler arşive ve yeni yıla uygulanıyor. Sonucu Yıl Sonu Devri'nde izleyin."
      : `Bu pencerede artık düzeltme yapılamaz.${job.canli?.ayni === true ? " Şirketin verisi değişmedi." : ""}`;
    const modal = HOF.modal({
      title: baslik,
      eyebrow: "DEVİR DÜZELTME OTURUMU",
      size: "small",
      body: `<div class="hof-devir" data-devir-oturum-kapandi="${surer ? "bitirildi" : "kapandi"}"><p class="hof-modal-text">${esc(cumle)}</p>${surer ? "" : (job.nedenler || []).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" }, { nedenAdi: job.asama === "vazgecildi" ? "Açıklama" : "" })).join("")}<div class="hof-actions"><a class="hof-button hof-button-ghost" href="/" data-working-year>Çalışma Yılına Dön</a><a class="hof-button" href="${esc(D5.yonetimAdresi(r.company))}" data-devir-yonetim>Yıl Sonu Devri'ne Git</a></div></div>`,
    });
    return modal;
  }
  // 2.5.3 MS/UX (ORTA-2; DEVIR-PLANI G7 'düzeltme → arşiv yeniden kilitlenir'): geçen yılı yıl sonuna kadar Dönem Kilidi ile kilitleyip devreden dosyada oturumun KENDİ kilidi buradan geriye
  // alınır (yalnız oturumun kopyası; çalışma yılının kilidi ve Yönetim'deki kart değişmez), düzeltmeden sonra yeniden konur. Kilidi tamamen kaldırma yok: düzeltilecek günün öncesi yeter.
  const kilitGunu = value => (value ? gun(value) : "");
  // 2.5.4 (3.7): süren kilit isteği ve sonucu PENCERENİN DIŞINDA — pencere kapatılıp açılınca bekleme yazısı yine görünür, ikinci istek gitmez.
  let kilitIsi = null; // { gun }
  let kilitPenceresi = null; // açık pencere: { ciz(), goster(sonuc), modal }
  async function oturumKilidiKaydet(value) {
    if (kilitIsi) return;
    kilitIsi = { gun: value };
    kilitPenceresi?.goster({});
    let sonuc;
    try {
      const next = await HOF.periodLock.save(value);
      sonuc = { durum: "tamam", gun: next.lockedUntil };
    } catch (error) {
      if (HOF.periodLock.reddedildi(error)) sonuc = { durum: "ret", hata: error.data?.ileti && typeof error.data.ileti === "object" ? error.data.ileti : { baslik: "Kilit Değiştirilemedi", metin: error.message } };
      else sonuc = { gun: value, ...(await HOF.periodLock.sonucuOku(value)) };
    }
    kilitIsi = null;
    if (sonuc.durum === "tamam") {
      HOF.toast(`Bu oturumda ${kilitGunu(sonuc.gun)} ve öncesi kilitlendi.`, { type: "success" });
      return kilitPenceresi?.modal.close();
    }
    if (kilitPenceresi) return kilitPenceresi.goster(sonuc);
    HOF.toast(sonuc.durum === "ret" ? `Bu oturumda Dönem Kilidi değiştirilemedi: ${sonuc.hata.metin || sonuc.hata.neOldu || ""}` : sonuc.durum === "eski" ? HOF.periodLock.BELIRSIZ : HOF.periodLock.OKUNAMADI, { type: "error", timeout: 12000 });
  }
  async function oturumKilidiPenceresi() {
    const pencere = { ciz: null, goster: null, modal: null };
    const modal = HOF.modal({
      title: "Dönem Kilidi",
      eyebrow: "DEVİR DÜZELTME OTURUMU",
      size: "small",
      body: '<div class="hof-devir" data-devir-oturum-kilidi><p class="hof-empty">Yükleniyor…</p></div>',
      onClose: () => {
        if (kilitPenceresi === pencere) kilitPenceresi = null;
      },
    });
    const box = () => modal.dialog.querySelector("[data-devir-oturum-kilidi]");
    const asil = String(oturum?.kilit || "");
    let view = null;
    let sonuc = {};
    const cizKilit = () => {
      const target = box();
      if (!target) return;
      const okunamadi = sonuc.durum === "okunamadi";
      const simdi = okunamadi ? "" : view?.lockedUntil || "";
      const durum = okunamadi ? HOF.periodLock.OKUNAMADI : !view ? "" : simdi ? `Bu oturumda ${kilitGunu(simdi)} ve öncesi kilitli.` : "Bu oturumda kilitli dönem yok.";
      const yol = asil
        ? "Kilitli dönemdeki bir kaydı düzeltmek için kilidi o günün bir gün öncesine alın. Düzeltme bitince Bitir, kilidi kendisi geri alır. Çalışma yılının kilidi değişmez."
        : "Kilit yalnız bu düzeltme oturumunda değişir; çalışma yılının kilidi değişmez.";
      const kapali = kilitIsi || okunamadi ? " disabled" : "";
      target.innerHTML = `${kilitIsi ? `<p class="hof-devir-surer" role="status" aria-busy="true" data-renew-lock-surer>${esc(HOF.periodLock.bekleme(kilitIsi.gun))}</p>` : `<p class="hof-modal-text" data-renew-lock-durum><b>${esc(durum)}</b> ${esc(yol)}</p>`}
        ${sonuc.durum === "ret" ? `<div data-renew-lock-hata>${D5.iletiHtml({ ...sonuc.hata, seviye: "durdurur" })}</div>` : ""}
        ${sonuc.durum === "eski" ? `<p class="hof-devir-bakim" data-renew-lock-belirsiz>${esc(HOF.periodLock.BELIRSIZ)}</p>` : ""}
        <form data-renew-lock-form novalidate>
          <label class="hof-field"><span>Son Kapalı Gün (Dahil)</span><input type="date" name="kilit" value="${esc(kilitIsi ? kilitIsi.gun : simdi)}"${view?.today ? ` max="${esc(view.today)}"` : ""}${kapali}></label>
          <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-renew-lock-close>Kapat</button><button type="submit" class="hof-button" data-renew-lock-save${kapali}>Kilitle</button></div>
        </form>`;
    };
    pencere.modal = modal;
    pencere.goster = next => {
      sonuc = next;
      if (next.view) view = next.view;
      cizKilit();
    };
    kilitPenceresi = pencere;
    modal.dialog.addEventListener("click", event => {
      if (event.target.closest("[data-renew-lock-close]")) modal.close();
    });
    modal.dialog.addEventListener("submit", event => {
      event.preventDefault();
      if (kilitIsi) return;
      const wrongDate = HOF.dateProblem(event.target);
      if (wrongDate) return HOF.toast(wrongDate.message, { type: "error" });
      const value = event.target.elements.kilit?.value || "";
      if (!value) return HOF.toast("Kilitlenecek son günü seçin.", { type: "error" });
      oturumKilidiKaydet(value).catch(error => HOF.toastError(error));
    });
    if (kilitIsi) cizKilit();
    try {
      const okunan = await HOF.api("/api/workspace/ledger/lock");
      // İstek sürerken okunan gün sonuç gelince eskimiş olabilir: sonucun getirdiği durum korunur.
      if (!sonuc.view) view = okunan;
    } catch (error) {
      if (!kilitIsi && !sonuc.durum) throw error;
    }
    cizKilit();
    box()?.querySelector('input[name="kilit"]')?.focus();
  }
  // 2.5.5 F3: kilidin döneceği gün yazılmaz — kilit devirden önce yıl sonundan geriyse (15.12) yenilenen arşivin kilidi yıl sonudur (31.12).
  /** Bitir onayındaki hatırlatma: devirdeki kilit (işin `kilit` alanı) oturumda geriye alınıp yeniden konmadıysa. Okunamazsa not yok (Bitir engellenmez; kararı sunucu verir). */
  async function kilitNotu() {
    const asil = String(oturum?.kilit || "");
    if (!asil) return "";
    try {
      const simdi = String((await HOF.api("/api/workspace/ledger/lock")).lockedUntil || "");
      if (simdi && simdi >= asil) return "";
      return ` Bu oturumda Dönem Kilidi ${kilitGunu(asil)} gününden ${simdi ? `${kilitGunu(simdi)} gününe` : "geriye"} alınmış durumda; Bitir, kilidi kendisi geri alır.`;
    } catch {
      return "";
    }
  }
  async function oturumBitir() {
    const r = HOF.renewSession;
    const not = await kilitNotu();
    const yes = await HOF.confirm({ title: "Düzeltmeyi Bitir", message: `Oturumdaki düzeltmeler ${r.year} arşivine ve yeni yılın açılışına uygulanır; program sonucu önce kopyada denetler, tutmazsa hiçbir şey değişmez.${not} Bitirilsin mi?`, confirmLabel: "Bitir" });
    if (!yes || oturumKapandi) return;
    oturumDugmeleri(true);
    try {
      const job = await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(r.id)}/bitir`, { method: "POST", body: {} });
      ssSet(STORE_IS, { tur: "yenile", id: job.id || r.id, company: r.company, yil: r.year, yeniCalisma: job.yeniCalisma || "", an: new Date().toISOString() });
      oturumKapandi = true;
      clearTimeout(oturumTimer);
      // Yönetim sunucuda seçili şirketi değil düzeltilen şirketi açar (seçim başka pencerede değişmiş olabilir).
      window.location.href = D5.yonetimAdresi(r.company);
    } catch (error) {
      oturumDugmeleri(false);
      HOF.modal({ title: "Oturum Bitirilemedi", eyebrow: "DEVİR DÜZELTME OTURUMU", size: "small", body: `<div class="hof-devir" data-devir-oturum-hata>${D5.hataNedenleri(error).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" })).join("")}</div>` });
      oturumYokla();
    }
  }
  async function oturumVazgec() {
    const r = HOF.renewSession;
    const yes = await HOF.confirm({ title: "Düzeltmeden Vazgeç", message: "Oturumda yapılan düzeltmeler silinir; şirketin verisi ve arşivi oturumdan önceki hâlinde kalır. Vazgeçilsin mi?", confirmLabel: "Vazgeç", cancelLabel: "Oturuma Dön", danger: true });
    if (!yes || oturumKapandi) return;
    oturumDugmeleri(true);
    try {
      oturumKapali(await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(r.id)}/vazgec`, { method: "POST", body: {} }));
    } catch (error) {
      oturumDugmeleri(false);
      HOF.modal({ title: "Vazgeçilemedi", eyebrow: "DEVİR DÜZELTME OTURUMU", size: "small", body: `<div class="hof-devir" data-devir-oturum-hata>${D5.hataNedenleri(error).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" })).join("")}</div>` });
      oturumYokla();
    }
  }
  // Oturumda izin verilmeyen yazma (sunucunun cümlesi; 30 sn içinde yinelenmez) ve kapanmış oturum.
  let oturumRedAt = 0;
  HOF.on?.("devir-renew-read-only", payload => {
    if (Date.now() - oturumRedAt < 30_000 || HOF.hasOpenModal?.()) return;
    oturumRedAt = Date.now();
    HOF.modal({ title: "Düzeltme Oturumunda Yapılamaz", eyebrow: "DEVİR DÜZELTME OTURUMU", size: "small", body: `<p class="hof-modal-text" data-renew-refusal>${esc(payload?.error || "Bu işlem devir düzeltme oturumunda yapılamaz.")}</p>` });
  });
  HOF.on?.("devir-renew-closed", payload => oturumKapali({ state: "stopped", nedenler: [payload?.ileti && typeof payload.ileti === "object" ? payload.ileti : { metin: payload?.error }] }));
  document.addEventListener("visibilitychange", () => {
    if (HOF.renewSession && !document.hidden && !oturumKapandi && oturum) oturumYokla();
  });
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
    // Bakımdaki şirket sayfanın şirketi olmayabilir (yedek ve şirket işlerini öbür şirketin bakımı da durdurur): düğme onu açar (2.5.5 F2).
    const sirket = payload?.maintenance?.companyId || "";
    HOF.modal({ title: ileti.baslik || "Şirket Bakımda", eyebrow: "BAKIM", size: "small", body: `<div class="hof-devir" data-devir-bakim${sirket ? ` data-devir-sirket="${esc(sirket)}"` : ""}>${D5.iletiHtml({ ...ileti, seviye: "durdurur", baslik: "" })}</div>` });
  });

  // 2.5.4 (3.6): Yönetim dışındaki bütün 'Nereye' düğmelerinin TEK işleyicisi; Yönetim'de yalnız 'Şirket Bakımda' penceresininki (öbürlerini sihirbaz işler; 2.5.5 E3). Hedef yeni sekmede açılır, bu sayfa (açık form, düzeltme oturumu) yerinde kalır.
  const YONETIMDE = window.location.pathname === "/admin.html";
  D5.hedefKuraliKoy(hedef => {
    if (oturumKapandi) return false;
    const yer = D5.hedefOf(hedef)?.yer;
    if (yer === "oturum") return Boolean(HOF.renewSession);
    if (yer === "yonetim" || yer === "sihirbaz") return YONETIMDE || yetkiliMi("system.manage");
    return true;
  });
  function nereyeGit(hedef, kimlik = "", sirket = "") {
    const spec = D5.hedefOf(hedef);
    if (!spec || oturumKapandi) return;
    if (spec.yer === "oturum") {
      if (HOF.renewSession && !kilitPenceresi) oturumKilidiPenceresi().catch(error => HOF.toastError(error));
      return;
    }
    let url = spec.yer === "sihirbaz" ? "/admin.html#devir" : D5.hedefAdresi(hedef, kimlik ? { kimlik } : null);
    if (spec.yer === "ana" && HOF.renewSession) {
      // Düzeltme oturumunda ekran oturumun adresiyle açılır (çalışma yılı değil, düzeltilen arşiv).
      const r = HOF.renewSession;
      url = `/?${new URLSearchParams({ hofCompany: r.company, hofArchive: r.year, yenile: r.id }).toString()}&${url.slice(2)}`;
    }
    const hedefSirket = sirket || (YONETIMDE ? HOF.companyId : "");
    if (hedefSirket && url?.startsWith("/admin.html")) {
      // Yönetim'in yeni sekmesi SEÇİLİ şirketi değil bakımdaki şirketi, yoksa bu sayfanın şirketini açar (ana sayfada ikincisini hof-boot.js withCompany yapar).
      const adres = new URL(url, window.location.origin);
      adres.searchParams.set("sirket", hedefSirket);
      url = `${adres.pathname}${adres.search}${adres.hash}`;
    }
    if (url) window.open(url, "_blank", "noopener");
  }
  document.addEventListener("click", event => {
    const button = event.target.closest?.(YONETIMDE ? "[data-devir-bakim] [data-devir-git]" : "[data-devir-git]");
    if (button && !button.disabled) nereyeGit(button.dataset.devirGit, button.dataset.devirKayit || "", button.closest("[data-devir-sirket]")?.dataset.devirSirket || "");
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
      "vade-takip": () => HOF.overview?.openReports?.("vade"),
      taksitler: () => HOF.plans?.open(),
      stok: () => HOF.stock?.open(),
      kasa: () => HOF.workspace?.openCash(),
      cari: () => {
        const result = HOF.accounts?.open(kimlik || "");
        // 2.5.2 D5 TUR 2: Şüpheli Alacaklar hedefi carinin kartında o bölüme iner (kart yoksa cari listesi açılır).
        if (spec.bolum === "supheli" && kimlik) bekleVeYap("[data-acc-doubtful]", node => node.scrollIntoView({ block: "start" }));
        return result;
      },
      whatsapp: () => waGonderimleri(),
    }[spec.ac];
    if (run) run();
    return true;
  }
  /** Seçici görünene kadar (en çok 8 sn) bekler; görününce iş yapılır. Dönüş: bulundu mu. */
  function bekleVeYap(selector, fn, sure = 8000) {
    return new Promise(resolve => {
      const started = Date.now();
      const bak = () => {
        const node = document.querySelector(selector);
        if (node) {
          fn(node);
          return resolve(true);
        }
        if (Date.now() - started > sure) return resolve(false);
        setTimeout(bak, 150);
      };
      bak();
    });
  }
  // 2.5.2 D5 TUR 2: 'Nereye: WhatsApp Gönderimleri' ekranı gerçekten açar — WhatsApp penceresi açılır, Otomatik Gönder yolu seçilir, Gönderimler listesi açılır
  // (WhatsApp dosyalarına dokunmadan, pencerenin kendi düğmeleriyle). WhatsApp Business API bağlı değilse gönderim listesi yoktur: bu söylenir.
  async function waGonderimleri() {
    if (!HOF.whatsapp?.open) return HOF.toast("WhatsApp penceresi bu sayfada açılamıyor; Cari Listesi'ndeki WhatsApp düğmesinden açın.", { type: "info", timeout: 7000 });
    HOF.whatsapp.open({ kind: "message", selection: { all: true }, title: "Gönderimler" });
    const yol = await bekleVeYap('[data-wa-path="api"]', node => node.click(), 6000);
    const liste = yol && (await bekleVeYap("[data-wa-api] [data-wa-api-list]", node => node.click(), 6000));
    if (!liste) HOF.toast("WhatsApp Business API bağlı değil ya da gönderme yetkiniz yok; Gönderimler listesi yalnız Otomatik Gönder yolunda vardır.", { type: "info", timeout: 8000 });
  }
  // 2.5.2 D5 TUR 3: açılış bildirimi — yalnız bu tarayıcıda işaret varsa (001 Bitir'den sonra) BİR arşiv durumu isteği; işaret yoksa istek yok.
  function acilisBildirimiAnaSayfa() {
    const isaret = isaretOku();
    if (!isaret || HOF.archiveYear || HOF.renewSession || !yetkiliMi("system.manage")) return;
    const once = D5.acilisBildirimi(isaret, null, Date.now());
    if (once.tur === "sil") return isaretYaz(null);
    // Şirket seçicinin zaten yaptığı arşiv durumu isteğinin yanıtı kullanılır (hof-companies: HOF.devirArsivYaniti) — açılış bildirimi YENİ istek açmaz.
    const kullan = yanit =>
      Promise.resolve(yanit).then(
        data => {
          const karar = D5.acilisBildirimi(isaret, "sonYenile" in (data || {}) ? data.sonYenile : undefined, Date.now());
          if (karar.tur === "bekle") return;
          isaretYaz(null);
          if (karar.tur === "tamam") HOF.toast(karar.cumle, { type: "success", timeout: 9000 });
          else if (karar.tur === "uygulanamadi") {
            const ileti = karar.ileti || {};
            HOF.modal({ title: ileti.baslik || "Devri Yenileme Uygulanamadı", eyebrow: "YIL SONU DEVRİ", size: "small", body: `<div class="hof-devir" data-devir-acilis-bildirimi="uygulanamadi">${D5.iletiHtml({ ...ileti, seviye: "durdurur", baslik: "" })}</div>` });
          }
        },
        () => {},
      );
    if (HOF.devirArsivYaniti) return void kullan(HOF.devirArsivYaniti);
    const birak = HOF.on?.("devir:arsiv-yaniti", yanit => {
      birak?.();
      kullan(yanit);
    });
  }
  function anaSayfaAcilisi() {
    acilisBildirimiAnaSayfa();
    const params = new URLSearchParams(window.location.search);
    const hedef = params.get("devirGit");
    // Yalnız görüntülenen arşivde açılmaz; düzeltme oturumunda (2.5.4) açılır.
    if (hedef && (!HOF.archiveYear || HOF.renewSession)) {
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
  if (!YONETIMDE) HOF.whenReady?.(anaSayfaAcilisi);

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
    bayat: null, // ön izlemeden sonra araya giren kayıtla duran devrin nedenleri (Ön Denetim'in üstünde kalır)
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
      const [archives, maint, companies, lock, geriAl] = await Promise.all([
        HOF.api("/api/admin/devir/archives"),
        HOF.api("/api/admin/maintenance").catch(() => ({ active: [] })),
        HOF.api("/api/companies").catch(() => ({ companies: [] })),
        HOF.api("/api/workspace/ledger/lock").catch(() => ({})),
        // 2.5.4 (3.4): bu şirketin son Devri Geri Al'ının sonucu (kendi dosyasındaki iz).
        HOF.api(`/api/admin/devir/geri-al/sonuc?company=${encodeURIComponent(HOF.companyId)}`).catch(() => null),
      ]);
      S.sonGeriAl = geriAl?.goster && geriAl.sonuc ? geriAl.sonuc : null;
      S.archives = archives.archives || [];
      S.orphans = archives.orphans || [];
      S.maintenance = maint.active || [];
      S.company = (companies.companies || []).find(item => item.id === HOF.companyId) || HOF.user?.company || null;
      S.today = lock.today || new Date().toISOString().slice(0, 10);
      S.hata = null;
      // 2.5.2 D5 TUR 3: Devri Yenile düğmesi ve nedeni arşiv satırının durum alanından (yenile); 001'in son yenilemesinin açılış sonucu kökteki sonYenile'den. Açılışta Yenile
      // ucuna istek GİTMEZ (D5 TUR 2'nin ön denetimi kalktı). Alanı hiç olmayan (eski) yanıtta sonYenile undefined: sonuç 'bilinmiyor'.
      S.sonYenile = "sonYenile" in archives ? archives.sonYenile : undefined;
      acilisIsaretiYonetimde();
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
    // 2.5.2 D5 TUR 2: Devri Yenile işi (oturum sayfasında Bitir'e basıldı ya da sayfa yenilendi) ya da bu şirkette açık düzeltme oturumu (bakım kaydı).
    const yenileBakim = S.maintenance.find(item => item.companyId === HOF.companyId && item.reason === "devri-yenile" && item.runId);
    if ((is?.tur === "yenile" && is.id) || yenileBakim) {
      yenileGoster(is?.tur === "yenile" && is.id ? { id: is.id, yil: is.yil || "", company: is.company || HOF.companyId, yeniCalisma: is.yeniCalisma || "", state: "running", asama: "bitir" } : { id: yenileBakim.runId, company: HOF.companyId, state: "oturum", asama: "oturum" });
      return true;
    }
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
      // 2.5.4 (S-254-D3 = B): onay kutusu sayfa yenilendikten sonra da şirket koduyla dolu gelir.
      S.yazilanKod = companyCode();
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
  // 2.5.3 P3a (B 224): 001'de program yeniden başlatılınca uygulanacak işlem — bant işlemin kendi adıyla (Geri Al'dan sonra 'Devir yenilemesi hazırlandı' yazmaz).
  const BEKLEME_BANDI = {
    "devri-geri-al": "Devri geri alma hazırlandı; program yeniden başlatılmayı bekliyor",
    "devri-yenile": "Devir yenilemesi hazırlandı; program yeniden başlatılmayı bekliyor",
    devir: "Devir hazırlandı; program yeniden başlatılmayı bekliyor",
  };
  function durumHtml() {
    const list = arsivlerim();
    const bakim = S.maintenance.find(item => item.companyId === HOF.companyId);
    // 2.5.2 D5 TUR 2: son devrin satırında Devri Yenile (yalnız son devir yenilenir — sunucu). Her satırda Devir Raporu.
    // 2.5.2 D5 TUR 3: düğmenin açıklığı ve nedeni satırın durum alanından (yenile: mumkun / durum / neden / is) — şirket koduna bakılmaz.
    const sonYil = String(Math.max(0, ...list.map(item => Number(item.year) || 0)));
    const sonSatir = list.find(item => String(item.year) === sonYil);
    const dugme = list.length ? D5.yenileDugmesi(sonSatir?.yenile, { bakim: Boolean(bakim) }) : { acik: true, cumle: "", neden: null, is: "" };
    const yenileKapali = !dugme.acik;
    const rows = list.length
      ? list
          .map(
            item => `<tr data-devir-arsiv="${esc(item.year)}"><td><b>${esc(item.year)}</b>${item.renewedAt ? `<small class="adm-muted" data-devir-yenilendi>Yenilendi ${esc(HOF.formatDateTime(item.renewedAt))}</small>` : ""}</td><td>${esc(gun(item.cutoff))}</td><td>${item.createdAt ? esc(HOF.formatDateTime(item.createdAt)) : "—"}</td><td>${esc(item.createdBy || item.by || "—")}</td><td data-devir-arsiv-durum>${esc(item.statusLabel || "—")}</td>
              <td class="adm-right adm-row-actions"><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-dogrula="${esc(item.year)}">Doğrula</button><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-arsiv-ac="${esc(item.year)}">Arşivi Aç</button><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-rapor="${esc(item.year)}">Devir Raporu</button>${String(item.year) === sonYil ? `<button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-yenile="${esc(item.year)}"${yenileKapali ? ' disabled aria-describedby="hof-devir-yenile-neden"' : ""}>Devri Yenile</button>` : ""}</td></tr>`,
          )
          .join("")
      : `<tr><td colspan="6" class="adm-muted">Bu şirketin henüz devri yapılmadı.</td></tr>`;
    const yenileNeden = yenileKapali
      ? `<div class="hof-devir-yenile-neden" data-devir-yenile-neden-kutu="${esc(dugme.durum || "")}"><p class="hof-devir-neden-yazi" id="hof-devir-yenile-neden" data-devir-yenile-neden>${esc(dugme.cumle)}</p>${dugme.neden ? D5.iletiHtml({ ...dugme.neden, seviye: dugme.neden.seviye === "uyarir" ? "uyarir" : "durdurur" }) : ""}${dugme.is ? `<div class="adm-actions"><button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-yenile-izle="${esc(dugme.is)}">Oturuma Dön</button></div>` : ""}</div>`
      : "";
    // 001'in son yenileme hazırlığı açılışta uygulanamadıysa (sonYenile.ok false) kalıcı kart; başarılıysa ek satır yok.
    const sonYenile = S.sonYenile && typeof S.sonYenile === "object" && S.sonYenile.ok === false && (S.company?.root || HOF.companyId === "sirket-001") ? S.sonYenile : null;
    const sonYenileHtml = sonYenile
      ? `<div class="hof-devir-son-yenile" data-devir-son-yenile="uygulanamadi"><h3>Son Devri Yenileme Uygulanamadı</h3>${sonYenile.an ? `<p class="adm-muted">${esc(HOF.formatDateTime(sonYenile.an))}</p>` : ""}${D5.iletiHtml({ ...(sonYenile.ileti || { metin: "Devri yenileme program açılırken uygulanamadı; şirket ve arşiv yenilemeden önceki hâlinde." }), seviye: "durdurur" })}</div>`
      : "";
    // 2.5.4 (3.4): seçili şirketin son Devri Geri Al'ı — tamamsa tek satır; uygulanamadıysa 'Son Devri Yenileme' kartıyla aynı görünümde nedeni.
    const son = S.sonGeriAl;
    const sonGeriAlHtml = !son
      ? ""
      : son.ok
        ? `<p class="hof-devir-iyi" data-devir-son-geri-al-satiri="tamam">${esc(`${son.yil} yılının devri ${HOF.formatDateTime(son.an)} tarihinde geri alındı; şirket devirden önceki hâline döndü.`)}</p>`
        : `<div class="hof-devir-son-yenile" data-devir-son-geri-al-satiri="uygulanamadi"><h3>Son Devri Geri Alma Uygulanamadı</h3><p class="adm-muted">${esc(HOF.formatDateTime(son.an))}</p>${D5.iletiHtml({ ...son.ileti, seviye: "durdurur" })}</div>`;
    const yillar = D5.devirYillari(S.today, list.map(item => item.year));
    return `<section class="adm-card hof-devir-durum" data-devir-durum aria-labelledby="hof-devir-durum-baslik">
        <h2 id="hof-devir-durum-baslik">Durum</h2>
        <p><b>Şirket:</b> ${esc(companyLabel())}</p>
        ${bakim ? `<p class="hof-devir-bakim" data-devir-bakim-satiri><b>${esc(dugme.durum === "yeniden-baslatma-bekliyor" ? (BEKLEME_BANDI[dugme.bekleyen] || BEKLEME_BANDI["devri-yenile"]) : bakim.reason === "devri-geri-al" ? "Devri geri alma sürüyor" : bakim.reason === "devri-yenile" ? "Devir düzeltme oturumu açık ya da devir yenileniyor" : "Devir sürüyor")}</b>${bakim.by?.name ? ` · ${esc(bakim.by.name)}` : ""}${bakim.since ? ` · ${esc(HOF.formatDateTime(bakim.since))}` : ""}${bakim.reason === "devri-yenile" && bakim.runId && bakim.runId !== dugme.is && dugme.durum !== "yeniden-baslatma-bekliyor" ? ` <button type="button" class="hof-button hof-button-ghost hof-button-small" data-devir-yenile-izle="${esc(bakim.runId)}">Oturumu Göster</button>` : ""}</p>` : ""}${sonYenileHtml}${sonGeriAlHtml}
        <div class="adm-table-wrap"><table class="hof-table"><thead><tr><th>Arşiv Yılı</th><th>Son İşlem Tarihi</th><th>Devir Anı</th><th>Yapan</th><th>Durum</th><th class="adm-right">İşlemler</th></tr></thead><tbody>${rows}</tbody></table></div>
        ${yenileNeden}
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
  // 2.5.3 MS/UX (ORTA-3 — DEVİR NEDEN DURDU): Devri Başlat ön izlemeden sonra araya giren kayıtla (ya da bellekten düşen ön izlemeyle) reddedilince neden Ön Denetim'in üstünde DURUR.
  // Önceden çizilmiş sayfaya ekleniyordu; yeni ön izlemenin ilk yoklaması sayfayı yeniden çizince (≤ 1 sn) siliniyor, kullanıcı devrin neden başa döndüğünü göremiyordu. Yeniden Denetle,
  // İleri, Geri ya da Vazgeç'e kadar kalır.
  const bayatHtml = nedenler => `<section class="hof-devir-nedenler is-durdurur" data-devir-bayat aria-label="Devir Başlatılmadı">
      <h3>Devir Başlatılmadı</h3>
      <p class="hof-modal-text">Program ön izlemeyi yeniden başlattı; nedeni okuyun, yeni sayıları inceleyip devri yeniden onaylayın.</p>
      ${nedenler.map(item => D5.iletiHtml({ ...item, seviye: item.seviye || "durdurur" })).join("")}
    </section>`;
  function adim2Html() {
    const od = S.preview?.result?.onDenetim;
    return `${S.bayat?.length ? bayatHtml(S.bayat) : ""}<h3>Ön Denetim</h3>
      <p>${esc(`${gun(S.cutoff)} ve öncesindeki kayıtlar denetlenir. Devri durduran neden varsa önce o giderilir; uyarılar devri durdurmaz.`)}</p>
      ${onizlemeDurumHtml()}
      ${od ? `<div class="hof-devir-sonuc" data-devir-on-denetim>${D5.nedenlerHtml(od.durdurur, od.uyarir)}</div>` : ""}
      <div class="hof-actions hof-devir-ara"><button type="button" class="hof-button hof-button-ghost" data-devir-yeniden${S.preview?.state === "running" ? " disabled" : ""}>Yeniden Denetle</button></div>`;
  }
  function adim3Html() {
    const radio = (value, label, help) => `<label class="hof-devir-secenek"><input type="radio" name="devir-option" value="${value}"${S.option === value ? " checked" : ""}><span><b>${esc(label)}</b><small>${esc(help)}</small></span></label>`;
    return `<h3>Seçenekler</h3>
      <fieldset class="hof-devir-secenekler"><legend>Cari Bakiye Tipi</legend>
        ${radio("borc-alacak", "Borç ve Alacakları Aktar", "Her carinin açık kalemleri (fatura, taksit, borç kaydı) asıl tarihleri ve vadeleriyle yeni yıla geçer; kalan tutar Borç Toplamı ve Alacak Toplamı satırlarıyla açılır. Yaşlandırma ve vade takibi sürer.")}
        ${radio("sadece-bakiye", "Sadece Bakiyeyi Aktar", "Açık kalemler (fatura, taksit, borç kaydı) yine asıl tarihleri ve vadeleriyle yeni yıla geçer; kalan tutar her cari için tek Devir Bakiyesi satırıyla açılır. Kapanmış hareketlerin ayrıntısı arşivde kalır.")}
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
        ${D5.raporHtml(p.durmaRaporu || p.result?.rapor)}` : ""}`;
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
          ${j.yedek ? `<p data-devir-yedek-adi>Devir öncesi yedek: <b title="${esc(j.yedek)}">${esc(D5.yedekAdi(j.yedek))}</b></p>` : ""}
          ${(j.uyarilar || []).length ? D5.nedenlerHtml([], j.uyarilar) : ""}
          <div class="adm-actions"><a class="hof-button" href="/" data-devir-yeni-yil-gec>${esc(sonrakiYil(S.cutoff || j.cutoff))} Çalışma Yılına Geç</a><button type="button" class="hof-button hof-button-ghost" data-devir-arsiv-ac="${esc(yil)}">${esc(yil)} Arşivini Aç</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
          <div data-devir-kalici-rapor-yeri data-yil="${esc(yil)}"></div>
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
    if (S.adim === "sonuc" || S.adim === "yenile" || S.adim === "rapor") {
      host.innerHTML = S.adim === "sonuc" ? sonucHtml() : S.adim === "yenile" ? yenileHtml() : raporSayfasiHtml();
      const yer = host.querySelector("[data-devir-kalici-rapor-yeri]");
      if (yer) kaliciRapor(yer, yer.dataset.yil);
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
  async function onizlemeBaslat({ bayat = null } = {}) {
    S.bayat = bayat;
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
        return onizlemeBaslat({ bayat: S.bayat });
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
    let sonraki;
    try {
      sonraki = await HOF.api(`/api/admin/devir/uygula-dene/${encodeURIComponent(S.dene.id)}`);
    } catch (error) {
      if (error.status === 0) return poll(deneYokla);
      sonraki = { state: "stopped", nedenler: D5.hataNedenleri(error) };
    }
    if (sonraki.state === "running") {
      S.dene = sonraki;
      if (S.adim === 4) ciz();
      return poll(deneYokla);
    }
    // 2.5.3 DZ1 (P3A-YU-1): denetim bitince ön izleme ÖNCE tazelenir, ekran SONRA çizilir — durunca rapor nedenle gelir; sonraki deneme tamam bitince önceki durmanın
    // nedeni ('Devir Denetimi Tutmadı') 'Denetim Tamam' ile aynı anda bir an bile görünmez (tazeleme bitene dek ekranda 'sürüyor' kalır).
    if (sonraki.state === "stopped" || S.preview?.durmaRaporu) await onizlemeTazele({ tamam: sonraki.state === "done" });
    S.dene = sonraki;
    if (S.adim === 4) ciz();
  }
  // 2.5.3 P3a (B 211 (1)): devir (Denetle / Devri Başlat) ön denetimden SONRA durunca ön izlemenin Devir Raporu durduran nedenleri de taşır (sunucu durmaRaporu) — ön izleme bir kez
  // yeniden okunur; ÇİZMEZ (çağıran çizer). Okunamazsa (program yeniden başladı) rapor olduğu gibi kalır — yalnız tamam biten denetimden sonra önceki durmanın nedeni düşer (sunucu
  // her yeni denemenin başında o nedenleri siler); yeni ön izleme BAŞLATILMAZ.
  async function onizlemeTazele({ tamam = false } = {}) {
    if (!S.preview?.id || S.preview.state !== "done") return;
    try {
      const data = await HOF.api(`/api/admin/devir/preview/${encodeURIComponent(S.preview.id)}`);
      if (data?.state === "done") S.preview = data;
    } catch {
      if (tamam && S.preview.durmaRaporu) S.preview = { ...S.preview, durmaRaporu: undefined };
    }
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
        await onizlemeBaslat({ bayat: nedenler });
        root()?.querySelector("[data-devir-bayat]")?.scrollIntoView({ block: "center" });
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
    if (S.job.state === "stopped") onizlemeTazele().then(() => S.adim === 4 && ciz());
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

  // ---------- 2.5.2 D5 TUR 2: kalıcı Devir Raporu (uygulanmış devrin ölçülmüş raporu; sayfa yenilense de okunur) ----------
  function kaliciRaporHtml(data) {
    const q = `company=${encodeURIComponent(data.company || HOF.companyId)}&year=${encodeURIComponent(data.yil || "")}`;
    const yapan = typeof data.yapan === "string" ? data.yapan : data.yapan?.ad || data.yapan?.name || "";
    const onceki = Array.isArray(data.oncekiRaporlar) ? data.oncekiRaporlar.length : 0;
    const geri = data.sonGeriAl && typeof data.sonGeriAl === "object" ? data.sonGeriAl : null;
    return `<section class="hof-devir-kalici" data-devir-kalici-rapor="${esc(data.yil || "")}">
        <h4>${esc(`${data.yil || ""} Devir Raporu`.trim())}</h4>
        <dl class="hof-devir-onay">
          <div><dt>Son İşlem Tarihi</dt><dd>${esc(gun(data.kesim) || "—")}</dd></div>
          <div><dt>Devir Anı</dt><dd>${data.an ? esc(HOF.formatDateTime(data.an)) : "—"}</dd></div>
          ${yapan ? `<div><dt>Yapan</dt><dd>${esc(yapan)}</dd></div>` : ""}
          ${data.yedek ? `<div><dt>Devir Öncesi Yedek</dt><dd data-devir-yedek-adi title="${esc(data.yedek)}">${esc(D5.yedekAdi(data.yedek))}</dd></div>` : ""}
          ${onceki ? `<div><dt>Önceki Raporlar</dt><dd data-devir-onceki-rapor>${esc(`${sayi(onceki)} rapor arşivde saklı (devir yenilenmeden önceki hâli)`)}</dd></div>` : ""}
          ${geri ? `<div><dt>Son Devri Geri Al</dt><dd data-devir-son-geri-al>${esc([geri.yil ? `${geri.yil} yılı` : "", geri.an ? HOF.formatDateTime(geri.an) : "", geri.ok === false ? "Tamamlanamadı" : "Tamamlandı"].filter(Boolean).join(" · "))}</dd></div>` : ""}
        </dl>
        ${data.rapor ? `<span class="hof-rep-export" role="group" aria-label="Dışa Aktar">${HOF.outputButton({ kind: "pdf", href: `/api/admin/devir/rapor.pdf?${q}`, what: "Devir Raporu", attrs: 'target="_blank" rel="noopener"' })}${HOF.outputButton({ kind: "xlsx", href: `/api/admin/devir/rapor.xlsx?${q}`, what: "Devir Raporu", attrs: "download" })}</span>${D5.raporHtml(data.rapor)}` : '<p class="hof-muted" data-devir-rapor-yok>Bu devirde Devir Raporu saklanmamış.</p>'}
      </section>`;
  }
  async function kaliciRapor(node, year) {
    if (!node || !year) return;
    node.innerHTML = '<p class="hof-empty">Devir Raporu yükleniyor…</p>';
    try {
      const data = await HOF.api(`/api/admin/devir/rapor?company=${encodeURIComponent(HOF.companyId)}&year=${encodeURIComponent(year)}`);
      if (node.isConnected) node.innerHTML = kaliciRaporHtml(data);
    } catch (error) {
      if (node.isConnected) node.innerHTML = `<div data-devir-rapor-hata>${D5.hataNedenleri(error).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" })).join("")}</div>`;
    }
  }
  function raporSayfasiHtml() {
    return `<section class="adm-card hof-devir-sonuc-kart" data-devir-rapor-sayfasi>
        <h3>Devir Raporu</h3>
        <div data-devir-kalici-rapor-yeri data-yil="${esc(S.raporYil || "")}"></div>
        <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
      </section>`;
  }

  // ---------- 2.5.2 D5 TUR 2: Devri Yenile (yönetim tarafı) ----------
  // Yan etkisiz ön denetim: uyarı onaysız istek sunucuda oturum açmadan reddedilir; dönen ileti uyarının metnini (uyari-onayi) ya da başlatma reddini (001, süren devir, bakım) taşır.
  async function yenileOnDenetim(year) {
    try {
      await HOF.api("/api/admin/devir/yenile", { method: "POST", body: { company: HOF.companyId, year, uyari: false } });
      return null;
    } catch (error) {
      return error.data?.ileti && typeof error.data.ileti === "object" ? error.data.ileti : { metin: error.message || "Devri Yenile şu an başlatılamıyor." };
    }
  }
  const yenileImza = j => `${j?.state}|${j?.asama}|${j?.sonGun}|${(j?.nedenler || []).length}`;
  function yenileGoster(job) {
    S.yenile = job;
    S.adim = "yenile";
    ciz();
    if (job.state === "oturum" || job.state === "running") {
      stopPoll();
      timer = setTimeout(yenileYokla, job.state === "oturum" ? 50 : D5.yoklamaAraligi(document.hidden));
    }
  }
  async function yenileYokla() {
    const j = S.yenile;
    if (!j?.id) return;
    const once = yenileImza(j);
    try {
      S.yenile = await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(j.id)}`);
    } catch (error) {
      if (error.status === 0 || error.status >= 500) {
        stopPoll();
        timer = setTimeout(yenileYokla, D5.yenileYoklamaAraligi(j.state, document.hidden));
        return;
      }
      // Oturum / iş bellekte tutulur: program yeniden başladıysa bulunamaz. 2.5.2 D5 TUR 3: 001'de iş yeniden başlatmada uygulanır — önce arşiv durumunun sonYenile'si okunur
      // (bu işin yeni çalışmasıysa sonuç oradan); değilse sunucunun cümlesi (şirket ve arşiv oturumdan önceki hâlinde).
      return yenile001Sonuc(j, error);
    }
    if (S.yenile.state === "oturum" || S.yenile.state === "running") {
      if (S.adim === "yenile" && yenileImza(S.yenile) !== once) ciz();
      stopPoll();
      timer = setTimeout(yenileYokla, D5.yenileYoklamaAraligi(S.yenile.state, document.hidden));
      return;
    }
    stopPoll();
    const bekleme = D5.yenileSonucu(S.yenile);
    if (bekleme.bekliyor) return yenileBekliyor(bekleme);
    ssSet(STORE_IS, null);
    if (S.adim === "yenile") ciz();
    if (S.yenile.state === "done") {
      HOF.devirBackups?.load?.();
      HOF.api("/api/admin/devir/archives").then(data => (S.archives = data.archives || S.archives), () => {});
    }
  }
  // ---------- 2.5.2 D5 TUR 3: 001'in Devri Yenile'si — yeniden başlatma bekleyişi ve açılıştaki sonucu ----------
  /** İş bitti, düzeltilmiş açılışlar yeniden başlatmada devreye girecek: bekleme ekranı + bu tarayıcıda açılış işareti; program kendiliğinden yeniden başlıyorsa beklenir. */
  function yenileBekliyor(bekleme) {
    const j = S.yenile;
    if (j.yeniCalisma) isaretYaz({ calisma: j.yeniCalisma, yil: j.yil || "", an: new Date().toISOString() });
    ssSet(STORE_IS, { tur: "yenile", id: j.id, company: j.company || HOF.companyId, yil: j.yil || "", yeniCalisma: j.yeniCalisma || "", an: new Date().toISOString() });
    if (S.adim === "yenile") ciz();
    HOF.devirBackups?.load?.();
    if (bekleme.istendi) yenidenBaslamaBekle(() => yenile001Sonuc(S.yenile, null, { bekledi: true }));
  }
  /** Yeniden başlatmadan sonra (ya da iş bulunamayınca) sonuç arşiv durumundan: tamam / uygulanamadı / hâlâ bekliyor; bulunamadıysa ve hata varsa eski 'durdu' ekranı. */
  async function yenile001Sonuc(j, error = null, { bekledi = false } = {}) {
    let data = null;
    try {
      data = await HOF.api("/api/admin/devir/archives");
      S.archives = data.archives || S.archives;
      S.sonYenile = "sonYenile" in data ? data.sonYenile : undefined;
    } catch {
      data = null;
    }
    const satir = (data?.archives || []).find(item => item.companyId === (j.company || HOF.companyId) && String(item.year) === String(j.yil || ""));
    const sonuc = D5.yenile001Sonucu({ sonYenile: data ? data.sonYenile : undefined, yeniCalisma: j.yeniCalisma || "", satirDurumu: satir?.yenile?.durum || "" });
    if (sonuc.durum === "tamam" || sonuc.durum === "uygulanamadi") {
      isaretYaz(null);
      ssSet(STORE_IS, null);
      S.yenile = { ...j, state: "done", sonuc001: sonuc.durum, ileti001: sonuc.ileti, an001: sonuc.an };
    } else if (sonuc.durum === "bekliyor" || bekledi || D5.yenileSonucu(j).bekliyor) {
      S.yenile = { ...j, state: "done", asama: "yeniden-baslatma-bekliyor", sonuc001: "henuz", sonuc: { ...(j.sonuc || {}), yenidenBaslatma: { gerekli: true, istendi: j.sonuc?.yenidenBaslatma?.istendi === true } } };
    } else {
      ssSet(STORE_IS, null);
      S.yenile = { ...j, state: "stopped", asama: "", nedenler: D5.hataNedenleri(error || { message: "Devri Yenile işinin durumu okunamadı." }) };
    }
    stopPoll();
    if (S.adim === "yenile") ciz();
    if (sonuc.durum === "tamam") HOF.devirBackups?.load?.();
  }
  /** Yıl Sonu Devri açılışında: bu tarayıcının işareti sonYenile'yle eşleşirse bir kez bildirim (ek istek yok — arşiv yanıtı zaten okundu). */
  function acilisIsaretiYonetimde() {
    const isaret = isaretOku();
    if (!isaret) return;
    const karar = D5.acilisBildirimi(isaret, S.sonYenile, Date.now());
    if (karar.tur === "bekle") return;
    isaretYaz(null);
    // Süren işe yeniden bağlanılıyorsa sonuç o ekranda görünür; uygulanamadıysa kalıcı kart Durum'da.
    if (karar.tur === "tamam" && ssGet(STORE_IS)?.tur !== "yenile") HOF.toast(karar.cumle, { type: "success", timeout: 9000 });
  }
  function yenileHtml() {
    const j = S.yenile || {};
    const yil = j.yil || "";
    if (j.state === "done" && j.sonuc001 === "uygulanamadi") {
      return `<section class="adm-card hof-devir-sonuc-kart" data-devir-yenile-durum="uygulanamadi">
          <h3>Devri Yenileme Uygulanamadı</h3>
          ${D5.iletiHtml({ ...(j.ileti001 || { metin: "Devri yenileme program açılırken uygulanamadı; şirket ve arşiv yenilemeden önceki hâlinde." }), seviye: "durdurur" })}
          <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
        </section>`;
    }
    if (j.state === "done" && j.sonuc001 === "henuz") {
      return `<section class="adm-card hof-devir-sonuc-kart" data-devir-yenile-durum="bekliyor">
          <h3>Program Henüz Yeniden Başlamadı</h3>
          <p data-devir-yenile-bekleme>İlk şirkette (001) yenileme bitince program yeniden başlatılır; düzeltilmiş açılışlar yeniden başlatmadan sonra görünür. Yeniden başlatmaya kadar ilk şirkette kayıt girilemez. Program kendiliğinden yeniden başlamazsa kapatıp yeniden açın.</p>
          <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-yenile-yeniden-bak>Yeniden Bak</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
        </section>`;
    }
    const bekleme = j.state === "done" && !j.sonuc001 ? D5.yenileSonucu(j) : { bekliyor: false };
    if (bekleme.bekliyor) {
      return `<section class="adm-card hof-devir-islem" data-devir-yenile-durum="yeniden-baslatma" aria-live="polite">
          <h3>Devir Yenilemesi Hazırlandı</h3>
          <p data-devir-yenile-bekleme>${esc(bekleme.cumle)}</p>
          ${bekleme.istendi ? '<p class="hof-devir-surer" role="status" aria-busy="true">Program yeniden başlatılıyor…</p>' : ""}
          ${j.yedek ? `<p data-devir-yedek-adi>Devri Yenile öncesi yedek: <b title="${esc(j.yedek)}">${esc(D5.yedekAdi(j.yedek))}</b></p>` : ""}
          ${(j.uyarilar || []).length ? D5.nedenlerHtml([], j.uyarilar) : ""}
          ${bekleme.istendi ? "" : '<div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>'}
        </section>`;
    }
    // son-mm1 (S-MS-1 = A): Bitir takas başlamadan durdu — oturum AÇIK, düzeltmeler duruyor: nedenler + Düzeltme Oturumuna Dön (Git ile aynı yer ve görünüm), Bitir, Vazgeç.
    if (j.state === "oturum" && (j.nedenler || []).length) {
      return `<section class="adm-card hof-devir-yenile-kart" data-devir-yenile-durum="durdu">
          <h3>Devri Yenileme Durdu</h3>
          <p data-devir-yenile-acik>${esc(`${yil ? `${yil} yılının` : "Devrin"} yenilenmesi tamamlanmadı; düzeltme oturumunuz açık ve girdiğiniz düzeltmeler duruyor. Aşağıdaki nedenleri oturumda giderip Bitir'e yeniden basın.`)}${j.canli?.ayni === true ? " Şirketin verisi değişmedi." : ""}</p>
          ${j.sonGun ? `<p data-devir-yenile-son>${esc(`Oturum ${D5.saatKadar(j.sonGun)} açık kalır; o ana kadar bitirilmezse kendiliğinden kapanır ve düzeltmeler uygulanmaz.`)}</p>` : ""}
          ${D5.nedenlerHtml(j.nedenler || [], j.uyarilar || [])}
          ${D5.cakismaHtml(j.cakisma)}
          <div class="adm-actions">${j.oturum?.adres ? `<a class="hof-button" href="${esc(j.oturum.adres)}" data-devir-yenile-don>Düzeltme Oturumuna Dön</a>` : ""}<button type="button" class="hof-button hof-button-ghost" data-devir-yenile-bitir>Bitir</button><button type="button" class="hof-button hof-button-ghost" data-devir-yenile-vazgec>Vazgeç</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
        </section>`;
    }
    if (j.state === "oturum") {
      return `<section class="adm-card hof-devir-yenile-kart" data-devir-yenile-durum="oturum">
          <h3>Devir Düzeltme Oturumu Açık</h3>
          <p>${esc(`${yil ? `${yil} arşivinin` : "Arşivin"} düzeltme oturumu açık. Oturumda yalnız ${gun(j.kesim) || "kesim günü"} ve öncesindeki kayıtları düzeltin; bitirince Bitir'e basın. Oturum açıkken bu şirkete kayıt girilemez.`)}</p>
          ${j.sonGun ? `<p data-devir-yenile-son>${esc(`Oturum ${D5.saatKadar(j.sonGun)} açık kalır; o ana kadar bitirilmezse kendiliğinden kapanır ve düzeltmeler uygulanmaz.`)}</p>` : ""}
          ${j.yedek ? `<p data-devir-yedek-adi>Devri Yenile öncesi yedek: <b title="${esc(j.yedek)}">${esc(D5.yedekAdi(j.yedek))}</b></p>` : ""}
          <div class="adm-actions">${j.oturum?.adres ? `<a class="hof-button" href="${esc(j.oturum.adres)}" data-devir-yenile-git>Düzeltme Oturumuna Git</a>` : ""}<button type="button" class="hof-button hof-button-ghost" data-devir-yenile-bitir>Bitir</button><button type="button" class="hof-button hof-button-ghost" data-devir-yenile-vazgec>Vazgeç</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
        </section>`;
    }
    if (j.state === "running") {
      return `<section class="adm-card hof-devir-islem" data-devir-yenile-durum="running" aria-live="polite">
          <h3>Devir Yenileniyor</h3>
          <p>${esc(`${companyLabel()}${yil ? ` · ${yil} yılının devri düzeltmelerle yeniden yapılıyor.` : ""}`)} Bu sayfayı kapatabilirsiniz; yeniden açınca durum buradan izlenir.</p>
          <p class="hof-devir-surer" role="status" aria-busy="true" data-devir-asama>${esc(D5.asamaAdi("yenile", j.asama))}…</p>
          <div class="hof-progress hof-devir-cubuk"><span style="width:${D5.asamaOrani("yenile", j.asama)}%"></span></div>
        </section>`;
    }
    if (j.state === "done") {
      return `<section class="adm-card hof-devir-sonuc-kart" data-devir-yenile-durum="done">
          <h3>Devir Yenilendi</h3>
          <p class="hof-devir-iyi">${esc(`${yil} yılının devri düzeltmelerle yeniden yapıldı: ${yil} arşivi ve ${Number(yil) + 1} yılının açılışları yenilendi.${j.sonuc001 === "tamam" ? " Düzeltilmiş açılışlar program açılırken devreye girdi." : ""} Önceki Devir Raporu arşivde saklı.`)}</p>
          ${j.yedek ? `<p data-devir-yedek-adi>Devri Yenile öncesi yedek: <b title="${esc(j.yedek)}">${esc(D5.yedekAdi(j.yedek))}</b></p>` : ""}
          ${(() => {
            // Yeniden başlatmadan sonra 'Program Yeniden Başlatılacak' uyarısı artık geçmişte kaldı — gösterilmez.
            const uyarilar = (j.uyarilar || []).filter(item => !(j.sonuc001 === "tamam" && item?.kod === "yenile:yeniden-baslatma"));
            return uyarilar.length ? D5.nedenlerHtml([], uyarilar) : "";
          })()}
          <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-arsiv-ac="${esc(yil)}">${esc(yil)} Arşivini Aç</button><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
          <div data-devir-kalici-rapor-yeri data-yil="${esc(yil)}"></div>
        </section>`;
    }
    const vazgec = j.asama === "vazgecildi";
    const baslik = vazgec ? "Düzeltmeden Vazgeçildi" : j.asama === "sure-doldu" ? "Düzeltme Oturumunun Süresi Doldu" : "Devri Yenileme Durdu";
    return `<section class="adm-card hof-devir-sonuc-kart" data-devir-yenile-durum="stopped">
        <h3>${esc(baslik)}</h3>
        <p>${esc(vazgec ? "Düzeltme oturumu kapatıldı; oturumda yapılanlar uygulanmadı." : `${yil ? `${yil} yılının` : "Devrin"} yenilenmesi tamamlanmadı.`)}${j.canli?.ayni === true ? " Şirketin verisi değişmedi." : ""}</p>
        ${vazgec || j.asama === "sure-doldu" ? (j.nedenler || []).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" }, { nedenAdi: vazgec ? "Açıklama" : "" })).join("") : D5.nedenlerHtml(j.nedenler || [], j.uyarilar || [])}
        ${D5.cakismaHtml(j.cakisma)}
        <div class="adm-actions"><button type="button" class="hof-button hof-button-ghost" data-devir-durum-don>Duruma Dön</button></div>
      </section>`;
  }
  async function yenileBitir() {
    const j = S.yenile;
    const yes = await HOF.confirm({ title: "Düzeltmeyi Bitir", message: `Oturumdaki düzeltmeler ${j?.yil || ""} arşivine ve yeni yılın açılışına uygulanır; program sonucu önce kopyada denetler, tutmazsa hiçbir şey değişmez. Bitirilsin mi?`, confirmLabel: "Bitir" });
    if (!yes) return;
    try {
      const job = await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(j.id)}/bitir`, { method: "POST", body: {} });
      ssSet(STORE_IS, { tur: "yenile", id: job.id, company: HOF.companyId, yil: job.yil, yeniCalisma: job.yeniCalisma || "", an: new Date().toISOString() });
      yenileGoster(job);
    } catch (error) {
      HOF.toastError(error);
      yenileYokla();
    }
  }
  async function yenileVazgec() {
    const j = S.yenile;
    const yes = await HOF.confirm({ title: "Düzeltmeden Vazgeç", message: "Oturumda yapılan düzeltmeler silinir; şirketin verisi ve arşivi oturumdan önceki hâlinde kalır. Vazgeçilsin mi?", confirmLabel: "Vazgeç", cancelLabel: "Oturuma Dön", danger: true });
    if (!yes) return;
    try {
      stopPoll();
      yenileGoster(await HOF.api(`/api/admin/devir/yenile/${encodeURIComponent(j.id)}/vazgec`, { method: "POST", body: {} }));
      ssSet(STORE_IS, null);
    } catch (error) {
      HOF.toastError(error);
      yenileYokla();
    }
  }
  async function yenilePenceresi(year) {
    const modal = HOF.modal({ title: "Devri Yenile", eyebrow: "YIL SONU DEVRİ", size: "wide", body: '<div class="hof-devir hof-devir-yenile" data-devir-yenile-pencere><p class="hof-empty">Yükleniyor…</p></div>' });
    const box = () => modal.dialog.querySelector("[data-devir-yenile-pencere]");
    const form = { gerekce: "", uyari: false, ikinciOnay: false };
    let ikinci = null;
    let hata = null;
    let gonderiyor = false;
    const ilk = await yenileOnDenetim(year);
    if (!ilk || ilk.kod !== "yenile:uyari-onayi") {
      box().innerHTML = `<div data-devir-yenile-red>${(ilk ? [ilk] : [{ metin: "Devri Yenile şu an başlatılamıyor; sayfayı yenileyip yeniden deneyin." }]).map(item => D5.iletiHtml({ ...item, seviye: "durdurur" })).join("")}</div><div class="hof-actions"><button type="button" class="hof-button" data-devir-yenile-kapat>Kapat</button></div>`;
      box().querySelector("[data-devir-yenile-kapat]").onclick = () => modal.close();
      return;
    }
    const cumle = text => {
      const value = String(text || "").trim();
      return value && !/[.!?]$/.test(value) ? `${value}.` : value;
    };
    const uyariMetni = [cumle(ilk.neden), ...(ilk.neYapmali || []).slice(1).map(cumle)].filter(Boolean).join(" ");
    const durum = () => D5.yenileDurumu(form, { ikinciGerekli: Boolean(ikinci) });
    const cizForm = () => {
      const d = durum();
      box().innerHTML = `<p>${esc(`${year} yılının devri, düzeltilmiş kayıtlarla yeniden yapılır. Program önce şirketin devir yedeğini alır ve ${year} arşivinin düzeltme oturumunu açar; düzeltmeleri oturumda yapıp Bitir'e basarsınız. Oturum açıkken bu şirkete kayıt girilemez.`)}</p>
        <form class="hof-devir-geri-al-form" data-devir-yenile-form novalidate>
          <div class="hof-devir-yenile-uyari is-wide" role="note" data-devir-yenile-uyari><p>${esc(uyariMetni)}</p></div>
          <label class="hof-devir-ikinci is-wide"><input type="checkbox" name="uyari"${form.uyari ? " checked" : ""}> <span>Uyarıyı okudum; devri yenilemek istiyorum</span></label>
          <label class="hof-field is-wide"><span>Gerekçe</span><textarea name="gerekce" rows="2" maxlength="500">${esc(form.gerekce)}</textarea></label>
          ${ikinci ? `<div class="hof-devir-yenile-uyari is-wide" role="note" data-devir-yenile-ikinci-metin><p>${esc([cumle(ikinci.neOldu), cumle(ikinci.neden)].filter(Boolean).join(" "))}</p></div><label class="hof-devir-ikinci is-wide"><input type="checkbox" name="ikinciOnay"${form.ikinciOnay ? " checked" : ""}> <span>Beyan dönemi geçti; düzeltmeyi yine de onaylıyorum</span></label>` : ""}
          ${hata ? `<div class="is-wide" data-devir-yenile-hata>${D5.nedenlerHtml(D5.hataNedenleri(hata), [])}</div>` : ""}
          <div class="hof-actions is-wide"><button type="button" class="hof-button hof-button-ghost" data-devir-yenile-kapat>Vazgeç</button><button type="submit" class="hof-button hof-button-danger" data-devir-yenile-onay${d.acik && !gonderiyor ? "" : ' disabled aria-describedby="hof-devir-yenile-form-neden"'}>Düzeltme Oturumunu Aç</button></div>
          ${d.acik ? "" : `<p class="hof-devir-neden-yazi is-wide" id="hof-devir-yenile-form-neden" data-devir-yenile-form-neden>${esc(d.neden)}</p>`}
        </form>`;
    };
    const tazele = () => {
      const d = durum();
      const button = box().querySelector("[data-devir-yenile-onay]");
      if (!button) return;
      button.disabled = !d.acik || gonderiyor;
      let why = box().querySelector("[data-devir-yenile-form-neden]");
      if (d.acik) {
        button.removeAttribute("aria-describedby");
        why?.remove();
      } else {
        button.setAttribute("aria-describedby", "hof-devir-yenile-form-neden");
        if (!why) {
          why = HOF.el("p", { class: "hof-devir-neden-yazi is-wide", id: "hof-devir-yenile-form-neden", "data-devir-yenile-form-neden": "" });
          box().querySelector("[data-devir-yenile-form]").append(why);
        }
        why.textContent = d.neden;
      }
    };
    modal.dialog.addEventListener("input", event => {
      const field = event.target;
      if (!field.name || !(field.name in form)) return;
      form[field.name] = field.type === "checkbox" ? field.checked : field.value;
      tazele();
    });
    modal.dialog.addEventListener("change", event => {
      const field = event.target;
      if (field.type === "checkbox" && field.name in form) {
        form[field.name] = field.checked;
        tazele();
      }
    });
    modal.dialog.addEventListener("click", event => {
      if (event.target.closest("[data-devir-yenile-kapat]")) modal.close();
      const hedef = event.target.closest("[data-devir-git]");
      if (hedef) git(hedef.dataset.devirGit, hedef.dataset.devirKayit || "");
    });
    modal.dialog.addEventListener("submit", async event => {
      event.preventDefault();
      if (!durum().acik || gonderiyor) return;
      gonderiyor = true;
      tazele();
      try {
        const job = await HOF.api("/api/admin/devir/yenile", { method: "POST", body: { company: HOF.companyId, year, uyari: true, gerekce: form.gerekce.trim(), ...(ikinci ? { ikinciOnay: form.ikinciOnay === true } : {}) }, timeoutMs: 600000 });
        ssSet(STORE_IS, { tur: "yenile", id: job.id, company: HOF.companyId, yil: job.yil || year, yeniCalisma: job.yeniCalisma || "", an: new Date().toISOString() });
        modal.close();
        yenileGoster(job);
      } catch (error) {
        gonderiyor = false;
        const ileti = error.data?.ileti;
        if (error.status === 409 && ileti?.kod === "yenile:ikinci-onay") {
          ikinci = ileti;
          hata = null;
          form.ikinciOnay = false;
        } else hata = error;
        cizForm();
      }
    });
    cizForm();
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
      // 2.5.2 D5 TUR 2: devir yenilendiyse geri alma ilk devrin yedeğine döner (sunucu) — cümleyle söylenir.
      const yenilendi = S.archives.find(item => item.companyId === HOF.companyId && String(item.year) === String(onBilgi.yil))?.renewedAt || "";
      const toplam = Number(onBilgi.sonrakiKayit?.toplam) || 0;
      box().innerHTML = `<p><b>Yalnız son yapılan devir geri alınır.</b> Program önce şirketin şu anki hâlinin yedeğini alır, sonra şirketi devirden önceki yedeğe döndürür.</p>
        <dl class="hof-devir-onay" data-devir-on-bilgi>
          <div><dt>Şirket</dt><dd>${esc(onBilgi.sirket)}</dd></div>
          <div><dt>Geri Alınacak Yıl</dt><dd>${esc(onBilgi.yil || "—")}</dd></div>
          <div><dt>Son İşlem Tarihi</dt><dd>${esc(gun(onBilgi.kesim) || "—")}</dd></div>
          <div><dt>Devir Anı</dt><dd>${onBilgi.devirAni ? esc(HOF.formatDateTime(onBilgi.devirAni)) : "—"}</dd></div>
          <div><dt>Dönülecek Yedek</dt><dd>${onBilgi.yedek ? `<b data-devir-yedek-baslik title="${esc(onBilgi.yedek.ad)}">${esc(D5.geriAlYedekMetni(onBilgi.yedek))}</b><small>${esc(boyut(onBilgi.yedek.boy))}</small>` : "Bulunamadı"}</dd></div>
        </dl>
        ${yenilendi ? `<p class="hof-devir-bilgi" data-devir-geri-al-yenilendi>${esc(`Bu devir ${HOF.formatDateTime(yenilendi)} tarihinde yenilendi. Geri alınca şirket ilk devirden önceki yedeğe döner; yenilemede yapılan düzeltmeler de geri alınır.`)}</p>` : ""}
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
      const kapat = '<div class="hof-actions"><button type="button" class="hof-button" data-devir-geri-al-kapat>Kapat</button></div>';
      const yedek = j.yedek ? `<p data-devir-yedek-adi>Geri almadan önceki hâlin yedeği: <b title="${esc(j.yedek)}">${esc(D5.yedekAdi(j.yedek))}</b></p>` : "";
      // 2.5.4 (3.4): 'Devir geri alındı.' yalnız sonuç ucu "tamam" dediyse — iş bitti / program yeniden başladı tek başına başarı değildir.
      if (j.sonucu?.durum === "tamam") {
        box().innerHTML = `<div data-devir-geri-al-sonuc="tamam"><p class="hof-devir-iyi"><b>Devir geri alındı.</b> ${esc(`${j.yil || ""} yılının devri kaldırıldı; şirket devirden önceki hâline döndü.`)}</p>${yedek}${(j.uyarilar || []).length ? D5.nedenlerHtml([], j.uyarilar) : ""}${kapat}</div>`;
        return;
      }
      if (j.sonucu?.durum === "bekliyor") {
        const uyarilar = (j.uyarilar || []).filter(item => item.kod !== "geri-al:yeniden-baslatma");
        box().innerHTML = `<div data-devir-geri-al-sonuc="hazirlandi"><p class="hof-devir-bilgi"><b>Devri geri alma hazırlandı.</b> ${esc(`Programı kapatıp yeniden açın; ${j.yil || ""} yılının devri açılışta geri alınacak. O zamana kadar şirket devirli hâlindedir ve kayıt girilemez. Sonucu açılıştan sonra Yıl Sonu Devri'nin Durum kutusunda görürsünüz.`)}</p>${yedek}${uyarilar.length ? D5.nedenlerHtml([], uyarilar) : ""}${kapat}</div>`;
        return;
      }
      if (j.sonucu?.durum === "uygulanamadi") {
        box().innerHTML = `<div data-devir-geri-al-sonuc="durdu"><p>Geri alma tamamlanmadı.</p>${D5.iletiHtml({ ...j.sonucu.ileti, seviye: "durdurur" })}${kapat}</div>`;
        return;
      }
      if (j.sonucu) {
        box().innerHTML = `<div data-devir-geri-al-sonuc="bilinmiyor">${D5.iletiHtml({ ...j.sonucu.ileti, seviye: "durdurur" })}${kapat}</div>`;
        return;
      }
      box().innerHTML = `<div data-devir-geri-al-sonuc="durdu"><p>Geri alma tamamlanmadı.${j.canli?.ayni === true ? " Şirketin verisi değişmedi." : ""}</p>${D5.nedenlerHtml(j.nedenler?.length ? j.nedenler : j.hata ? D5.hataNedenleri(j.hata) : [], j.uyarilar || [])}${kapat}</div>`;
    };
    const bitir = () => {
      ssSet(STORE_IS, null);
      cizIs();
      return yukle();
    };
    // Sonuç şirketin kendi dosyasındaki izden (iş belleği yeniden başlatmada boşalır). Uç yanıt vermezse yoklama sürer.
    const sonucuOku = async () => {
      if (!modal.node.isConnected) return;
      let is;
      try {
        is = (await HOF.api(`/api/admin/devir/geri-al/sonuc?company=${encodeURIComponent(HOF.companyId)}&is=${encodeURIComponent(job.id)}`)).is;
      } catch (error) {
        if (error.status === 0 || error.status >= 500) {
          cizIs();
          return setTimeout(sonucuOku, D5.yoklamaAraligi(document.hidden));
        }
        job = { ...job, state: "stopped", yenidenBaslatiliyor: false, hata: error };
        return bitir();
      }
      if (is.durum === "suruyor") return setTimeout(yokla, D5.yoklamaAraligi(document.hidden));
      job = { ...job, state: "sonuc", yenidenBaslatiliyor: false, sonucu: is };
      return bitir();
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
        // Program yeniden başladı (iş bellekte yok): sonuç dosyadan.
        if (error.status === 404) return sonucuOku();
        job = { ...job, state: "stopped", hata: error };
      }
      if (job.state === "running") {
        cizIs();
        return setTimeout(yokla, D5.yoklamaAraligi(document.hidden));
      }
      if (job.state === "done" && job.sonuc?.yenidenBaslatma?.gerekli && job.sonuc.yenidenBaslatma.istendi) {
        job = { ...job, yenidenBekle: true, yenidenBaslatiliyor: true };
        cizIs();
        return yenidenBaslamaBekle(sonucuOku);
      }
      if (job.state === "done") {
        // Sonuç okunana dek ekranda 'sürüyor' kalır.
        job = { ...job, state: "running" };
        return sonucuOku();
      }
      return bitir();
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
      stopPoll();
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
    if (target.matches("[data-devir-yenile]")) return yenilePenceresi(target.dataset.devirYenile).catch(error => HOF.toastError(error));
    if (target.matches("[data-devir-yenile-izle]")) return yenileGoster({ id: target.dataset.devirYenileIzle, company: HOF.companyId, state: "oturum", asama: "oturum" });
    if (target.matches("[data-devir-yenile-yeniden-bak]")) return yenile001Sonuc(S.yenile || {}, null, { bekledi: true });
    if (target.matches("[data-devir-yenile-bitir]")) return yenileBitir();
    if (target.matches("[data-devir-yenile-vazgec]")) return yenileVazgec();
    if (target.matches("[data-devir-rapor]")) {
      stopPoll();
      S.adim = "rapor";
      S.raporYil = target.dataset.devirRapor;
      return ciz();
    }
    if (target.matches("[data-devir-vazgec]")) {
      stopPoll();
      S.bayat = null;
      S.adim = "durum";
      ssSet("hof-devir-sihirbaz", null);
      return ciz();
    }
    if (target.matches("[data-devir-geri]")) {
      S.bayat = null;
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
      S.bayat = null;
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
      const fn = S.adim === "yenile" ? yenileYokla : S.adim === "islem" ? isiYokla : S.dene?.state === "running" ? deneYokla : onizlemeYokla;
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
