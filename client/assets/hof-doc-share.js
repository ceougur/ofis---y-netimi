/* DestekOfis — "WhatsApp İçin Hazırla" (2.5.4 MI-2): kartta tiklenen resimler ve işaretlenen kart bilgileri TEK görselde birleşir.
 * Tarayıcı panoya birden çok ayrı resim koyamadığı için birleştirilir. "WhatsApp İçin Kopyala" görseli panoya alır; "WhatsApp'ta Aç" ayrıca kişinin
 * sohbetini yeni sekmede açar. Yapıştırmayı ve göndermeyi kullanıcı yapar; WhatsApp'a tuş basılmaz, adrese numaradan başka bir şey yazılmaz.
 * Kopyalanan şey her zaman ön izlemedeki görselin kendisidir: bir şey değişince düğmeler aynı anda kapanır, yenisi hazır olunca açılır. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const MAX_IMAGES = 10;
  const FIELDS_URL = "/api/workspace/document-share/fields";
  const FONT = '"DM Sans",system-ui,"Segoe UI",sans-serif';

  // Onaylı dizgi (kullanıcı 22.12.2026: "b hali gayet güzel"): aynısı test/fixtures/wa-resim-dizgi-254.mjs'te; test ikisini 4.000 karışımda karşılaştırır.
  /* MI2-YERLESIM-BASLA */
  function yerlestir(resimler, { uzun = 3200, ara = 0.008, ekran = 1.9, kirp = 0 } = {}) {
    const n = resimler.length; if (!n) return { w: 0, h: 0, kutu: [] };
    const yaprak = i => ({ i, a: resimler[i].h / resimler[i].w, b: 0 });
    const alt = c => c.length === 1 ? c[0] : { alt: c, a: c.reduce((t, d) => t + d.a, 0), b: c.reduce((t, d) => t + d.b, 0) + ara * (c.length - 1) };
    const yan = c => { if (c.length === 1) return c[0]; const p = c.reduce((t, d) => t + 1 / d.a, 0); return { yan: c, a: 1 / p, b: (c.reduce((t, d) => t + d.b / d.a, 0) - ara * (c.length - 1)) / p }; };
    const satirlar = (i, k) => {                                             // i'den başlayan k resimlik bir satırın bütün hâlleri
      const s = [], kur = (j, hucre) => { if (j === i + k) { if (hucre.length > 1 || k === 1) s.push(yan(hucre)); return; } if (hucre.length === 3) return;
        for (let m = 1; m <= 3 && j + m <= i + k; m++) kur(j + m, [...hucre, alt(Array.from({ length: m }, (_, q) => yaprak(j + q)))]); };
      kur(i, []); return s;
    };
    const kutula = (d, x, y, w, cikti) => {
      const h = d.a * w + d.b;
      if (d.alt) { let t = y; for (const c of d.alt) { const ch = c.a * w + c.b; kutula(c, x, t, w, cikti); t += ch + ara; } }
      else if (d.yan) { let t = x; for (const c of d.yan) { const cw = (h - c.b) / c.a; kutula(c, t, y, cw, cikti); t += cw + ara; } }
      else cikti[d.i] = { x, y, w, h };
      return cikti;
    };
    let iyi = null;
    const dene = (s, adet) => {
      const d = alt(s), H0 = d.a + d.b, f = Math.min(1 / (1 - kirp), Math.max(1 - kirp, ekran / H0)), H = H0 * f, kutu = kutula(d, 0, 0, 1, []).map(q => ({ ...q, y: q.y * f, h: q.h * f })), k = Math.min(1, ekran / H);
      if (kutu.some(q => !(q.w > 0 && q.h > 0))) return;
      const dolu = H * k * k / ekran, enKucuk = Math.min(...kutu.map(q => Math.sqrt(q.w * q.h))) * k;   // ekranı doldurma payı; telefonda en küçük resmin kenarı (genişlik = 1)
      let puan = dolu ** 2 * Math.min(1, enKucuk / 0.43) ** 2;
      puan *= 1 - 0.25 * (1 - Math.min(f, 1 / f));                           // aynı doluluğa az kırpmayla ulaşan düzen önde
      if (adet[0] === 1) puan *= 1.02;                                       // eşitlikte: ilk resim büyük, düzen simetrik
      if (adet.every((v, i) => v === adet.at(-1 - i))) puan *= 1.02;
      if (!iyi || puan > iyi.puan + 1e-9) iyi = { puan, kutu, H };
    };
    if (n <= 10) { const gez = (i, s, adet) => { if (i === n) return dene(s, adet); for (let k = 1; k <= 9 && i + k <= n; k++) for (const r of satirlar(i, k)) gez(i + k, [...s, r], [...adet, k]); }; gez(0, [], []); }
    else for (let k = 1; k <= 5; k++) for (const bas of new Set([n % k || k, k])) { const s = [], adet = []; for (let i = 0; i < n;) { const m = Math.min(i ? k : bas, n - i); s.push(yan(Array.from({ length: m }, (_, q) => yaprak(i + q)))); adet.push(m); i += m; } dene(s, adet); }
    const B = uzun / Math.max(1, iyi.H), yuv = v => Math.round(v * B);       // kenarlar yuvarlanır: komşu kutular arasında boşluk kaymaz
    return { w: yuv(1), h: yuv(iyi.H), kutu: iyi.kutu.map(q => { const x = yuv(q.x), y = yuv(q.y); return { x, y, w: yuv(q.x + q.w) - x, h: yuv(q.y + q.h) - y }; }) };
  }
  function kaynak(en, boy, q) { const o = Math.max(q.w / en, q.h / boy), sw = Math.min(en, q.w / o), sh = Math.min(boy, q.h / o); return [(en - sw) / 2, (boy - sh) / 2, sw, sh]; }
  /* MI2-YERLESIM-BITIS */

  // Tablonun hücre biçimi: derlenmiş paketteki (client/assets/app-*.js) işlevlerin kopyası; test ikisini aynı değerlerle karşılaştırır.
  /* MI2-DEGER-BASLA */
  function od(n){return n.trim().toLocaleLowerCase("tr-TR").replace(/[İI]/g,"i").replace(/ı/g,"i")}
  function T0(n){return(n.match(/(?:^|[^\d])(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})(?=$|[^\d])/g)??[]).map(i=>{const s=i.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);if(!s)return null;const u=Number(s[3].length===2?`20${s[3]}`:s[3]);return{day:Number(s[1]),month:Number(s[2]),year:u}}).filter(Boolean)}
  function sT(n){return T0(n).length>0||/\b(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\b/i.test(n)}
  function oT(n){return/(?:₺|tl|try|€|\$|\b(?:tutar|bedel|ücret|ödeme|avans|alacak|bakiye|borç)\b)/i.test(n)&&/\d/.test(n)}
  const hofIdHeader=n=>/\b(no|numara\w*|kod|kodu|tel|telefon\w*|gsm|cep|tc|tckn|vkn|kimlik|iban)\b/.test(String(n??"").replace(/İ/g,"i").toLowerCase().replace(/[çğıöşüâîû]/g,c=>({ç:"c",ğ:"g",ı:"i",ö:"o",ş:"s",ü:"u",â:"a",î:"i",û:"u"})[c]).replace(/[^a-z0-9]+/g," ").trim());
  function cT(n,r){const i=od(n);return/(tarih|date|gün|ay|yıl|vade|son ödeme)/.test(i)||r.filter(sT).length>=Math.max(1,Math.ceil(r.length*.55))?"date":hofIdHeader(n)?"text":/(tutar|ödeme|avans|alacak|borç|bakiye|bedel|ücret|fiyat|maaş|maliyet|depozito|tl|₺)/.test(i)||r.filter(oT).length>=Math.max(1,Math.ceil(r.length*.45))?"money":r.length>0&&r.every(s=>/^[-+]?\d+(?:[.,]\d+)?$/.test(s.replace(/\s/g,"")))?"number":"text"}
  function hf(n,r){return n?r==="money"||r==="date"?n:n.replace(/\s+/g," ").trim():"—"}
  function hfCell(n,r){if(r!=="money"||!n)return hf(n,r);const t=String(n).replace(/\u00a0/g," ").replace(/₺|\bTL\b/gi,"").trim();if(/^-?\d{11,}$/.test(t))return hf(n,r);let v=null;if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)||/^-?\d+(,\d+)?$/.test(t))v=Number(t.replace(/\./g,"").replace(",","."));else if(/^-?\d+\.\d{1,2}$/.test(t))v=Number(t);return v===null||!Number.isFinite(v)?hf(n,r):new Intl.NumberFormat("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)}
  /* MI2-DEGER-BITIS */

  /* MI2-NUMARA-BASLA */
  // Düğmenin yazısı ve kutuya yazdığı. "+53 50011122": 5 ile başlayan on haneli yabancı numarada ülke kodu ayrı yazılır; bitişik yazılsa kutu onu 90'ı
  // unutulmuş Türk cebi diye okurdu (yukarıdaki kural) ve başkasının sohbeti açılırdı.
  const numaraYazisi = no => (/^905\d{9}$/.test(no) ? `0${no.slice(2, 5)} ${no.slice(5, 8)} ${no.slice(8, 10)} ${no.slice(10)}` : /^5\d{9}$/.test(no) ? `+${no.slice(0, 2)} ${no.slice(2)}` : `+${no}`);
  // Bitmiş yurt dışı numaranın sonundaki "(2)", "-12", "/ 12", "[2]" ya da "dahili 12" numaraya girmez; tanınmayan işaret bitmemiş numarayı kesmez (2.5.8; sunucudaki dropNote ile aynı kural).
  const tamBoy = hane => (/^(?:3[26]|4[57]|53|65|354|372|96[01])/.test(hane) ? 10 : /^(?:4[39]|5[245]|62|86|22[59]|234|358|856|880|964|977)/.test(hane) ? 12 : 11);
  const haneler = metin => metin.replace(/\D/g, "").replace(/^00/, "");
  function notsuz(yazi) {
    const not = [...yazi.matchAll(/[^\d\s)./–—-]/gu)].find(isaret => {
      const hane = haneler(yazi.slice(0, isaret.index));
      return hane.length >= (isaret[0] === "(" ? 10 : /[\p{L}[\]{}#+:*]/u.test(isaret[0]) ? 8 : tamBoy(hane));
    });
    let metin = not ? yazi.slice(0, not.index) : yazi;
    for (let ek = /[-–—/]\s*\d{1,5}\D*$/.exec(metin); ek; ek = /[-–—/]\s*\d{1,5}\D*$/.exec(metin)) {
      const hane = haneler(metin.slice(0, ek.index));
      if (hane.length < tamBoy(hane)) break;
      metin = metin.slice(0, ek.index);
    }
    return metin;
  }
  // "Kime?" kutusuna yazılan: { no } ya da { hata }.
  function numaraOku(yazi) {
    // "+49 (0) 1512…": ülke kodundan hemen sonraki "(0)" numaraya girmez (2.5.5; sunucudaki TRUNK_ZERO ile aynı kural); İtalya'da (39) girer.
    const metin = String(yazi ?? "").trim().replace(/^([^\d+]*(?:\+|00)[\s(]*(?!39(?!\d))[1-9]\d{0,2}\s*\)?\s*)\(0\)/, "$1");
    const eksik = { hata: "Numara eksik ya da fazla haneli." };
    if (!metin) return { hata: "Kime? kutusuna cep telefonu yazın." };
    const ulke = /^(?:\+|00)[\s(]*([1-9]\d*)/.exec(metin);
    const hane = (ulke && !ulke[1].startsWith("90") ? notsuz(metin) : metin).replace(/^00/, "").replace(/\D/g, "");
    if (ulke && !hane.startsWith("90")) {
      if (hane.length === 10 && hane[0] === "5" && ulke[1].length !== 2) return { no: `90${hane}` };
      return hane.length >= 8 && hane.length <= 15 ? { no: hane } : eksik;
    }
    if (!hane) return eksik;
    if (!/^(?:0|5|90)/.test(hane)) return { hata: "Yurt dışı numarasının başına + ve ülke kodunu yazın." };
    const yerel = hane.replace(/^90/, "").replace(/^0/, "");
    if (yerel.length !== 10) return eksik;
    return yerel[0] === "5" ? { no: `90${yerel}` } : { hata: "Sabit hat; WhatsApp cep numarası ister." };
  }
  /* MI2-NUMARA-BITIS */

  // ---------- Kart ----------
  // Aynı kayıt numarası iki sekmede de olabilir: önce açık sekmedeki satır (işaretler sekmenin adıyla saklanır).
  const satirOf = key => {
    const tab = HOF.activeTab?.() || "";
    const satirlar = (HOF.data?.rows || []).filter(row => row.__hofKey === key);
    return satirlar.find(row => row.__sheet === tab) || satirlar[0] || null;
  };
  // Tablodaki yazı. Sütunun türü yalnız sonucu değiştirebilecekse aranır (büyük tabloda bütün satırlar boşuna okunmaz).
  function tabloYazisi(ad, deger, satir) {
    if (!deger) return "";
    if (hfCell(deger, "money") === deger && hf(deger, "text") === deger) return deger;
    const dolu = satir ? HOF.data.rows.filter(row => row.__sheet === satir.__sheet).map(row => row[ad] ?? "").filter(Boolean).map(String) : [];
    return hfCell(deger, cT(ad, dolu));
  }
  function kartAlanlari(selected) {
    const satir = satirOf(selected.key);
    const serbest = Boolean(HOF.free?.isActive?.()); // serbest sayfada görünen ad asıl addır (hof-columns.js)
    return [...selected.panel.querySelectorAll(".dynamic-detail-grid > div")]
      .map(cell => {
        const ad = HOF.columnOf(cell.querySelector(".detail-label"));
        const yazi = cell.querySelector(".detail-value")?.textContent?.trim() ?? "";
        const ham = yazi === "—" ? "" : yazi;
        return { ad, gorunen: serbest ? ad : HOF.columnLabel(ad), ham, deger: tabloYazisi(ad, ham, satir), secili: false };
      })
      .filter(alan => alan.ad);
  }

  // ---------- Çizim (onaylı deneme sayfasındaki ölçü, punto ve renkler) ----------
  // Satıra tek başına sığmayan boşluksuz uzun değer (ör. bağlantı) harften bölünür.
  function sar(x, yazi, en) {
    const satirlar = [];
    let c = "";
    for (const kelime of String(yazi).split(" ")) {
      const d = c ? `${c} ${kelime}` : kelime;
      if (c && x.measureText(d).width > en) {
        satirlar.push(c);
        c = kelime;
      } else c = d;
      while (x.measureText(c).width > en) {
        const harf = [...c];
        let n = 1;
        while (n < harf.length - 1 && x.measureText(harf.slice(0, n + 1).join("")).width <= en) n += 1;
        if (n >= harf.length) break;
        satirlar.push(harf.slice(0, n).join(""));
        c = harf.slice(n).join("");
      }
    }
    satirlar.push(c);
    return satirlar;
  }
  // Görselin altına yazılan bilgi bölümü; ciz = false iken yalnız yüksekliği döner. Punto genişliğe bağlıdır: telefonda tam ekran açılınca okunur.
  function bilgi(x, alanlar, W, y0, ciz) {
    const p = Math.round(W * 0.045);
    const f = Math.round(W * 0.046);
    const s = Math.round(f * 1.32);
    const e = Math.round(W * 0.39);
    let y = y0 + p;
    alanlar.forEach((alan, i) => {
      x.font = `600 ${f}px ${FONT}`;
      const ad = sar(x, alan.gorunen, e - f);
      x.font = `400 ${f}px ${FONT}`;
      const deger = sar(x, alan.deger, W - 2 * p - e);
      const n = Math.max(ad.length, deger.length);
      if (ciz) {
        x.textBaseline = "top";
        x.fillStyle = "#142b25";
        deger.forEach((t, j) => x.fillText(t, p + e, y + j * s));
        x.font = `600 ${f}px ${FONT}`;
        x.fillStyle = "#1f6a50";
        ad.forEach((t, j) => x.fillText(t, p, y + j * s));
        if (i < alanlar.length - 1) {
          x.fillStyle = "#d9e6de";
          x.fillRect(p, Math.round(y + n * s + f * 0.16), W - 2 * p, Math.max(2, Math.round(W * 0.0012)));
        }
      }
      y += n * s + Math.round(f * 0.5);
    });
    return y - y0 + p - Math.round(f * 0.5);
  }
  // resimler: [{ en, boy (küçültülmeden önceki), bitmap }]. Dönüş: { blob, pay } — pay = bilgi bölümünün yüksekliği / genişlik.
  async function gorsel(resimler, alanlar, doldur) {
    const tuval = document.createElement("canvas");
    const x = tuval.getContext("2d");
    const olcu = resimler.map(r => ({ w: r.en, h: r.boy }));
    const pay = alanlar.length ? bilgi(x, alanlar, 1000, 0, false) / 1000 : 0;
    const ekran = pay ? Math.max(0.9, 2.05 - pay) : 1.9;
    const kirp = resimler.length > 1 && doldur ? 0.2 : 0;
    let y = yerlestir(olcu, { uzun: 3200, ekran, kirp });
    let ek = pay ? bilgi(x, alanlar, y.w, 0, false) : 0;
    if (y.h + ek > 3600) {
      y = yerlestir(olcu, { uzun: Math.floor((3200 * 3600) / (y.h + ek)), ekran, kirp });
      ek = pay ? bilgi(x, alanlar, y.w, 0, false) : 0;
    }
    tuval.width = y.w;
    tuval.height = y.h + ek;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, tuval.width, tuval.height);
    x.imageSmoothingQuality = "high";
    resimler.forEach((r, i) => {
      const q = y.kutu[i];
      x.drawImage(r.bitmap, ...kaynak(r.bitmap.width, r.bitmap.height, q), q.x, q.y, q.w, q.h);
    });
    if (ek) bilgi(x, alanlar, y.w, y.h, true);
    const blob = await new Promise(resolve => tuval.toBlob(resolve, "image/png"));
    tuval.width = tuval.height = 0;
    if (!blob) throw new Error("görsel üretilemedi");
    return { blob, pay };
  }
  // Yazı tipi harf kümesine göre parçalı iner: çizilecek yazı verilir ki Türkçe harflerin parçası da gelsin. Gelmezse sistem yazısıyla sürer.
  const yaziTipi = yazi => Promise.all([400, 600].map(kalin => document.fonts.load(`${kalin} 46px "DM Sans"`, `Aığüşöçİ ${yazi}`))).catch(() => null);

  // ---------- İşaretlerin saklanması ----------
  // Kayıtlar sırayla gider; pencere hemen yeniden açılırsa okuma son kaydı bekler. Hata sessizdir (bağlantı): kopyalama sürer. Arşiv yılına kayıt
  // gönderilmez: yazılamaz, denense her işarette "Arşiv Yalnız Görüntülenir" penceresi açılırdı (hof-devir.js).
  let sonKayit = Promise.resolve();
  const isaretleriKaydet = (tab, fields) => {
    if (HOF.archiveYear) return;
    sonKayit = sonKayit.then(() => HOF.api(FIELDS_URL, { method: "PUT", body: { tab, fields } })).catch(() => null);
  };
  const isaretleriOku = async tab => {
    await sonKayit;
    try {
      return new Set((await HOF.api(`${FIELDS_URL}?tab=${encodeURIComponent(tab)}`)).fields);
    } catch {
      return new Set();
    }
  };

  // ---------- Pencere ----------
  const NEDEN = {
    tur: ad => `“${ad}” resim değil, görsele girmedi.`,
    acilmaz: ad => `“${ad}” tarayıcıda açılmıyor, görsele girmedi.`,
    bozuk: ad => `“${ad}” açılamadı (dosya bozuk olabilir), görsele girmedi.`,
    silinmis: ad => `“${ad}” silinmiş, görsele girmedi.`,
  };

  function open() {
    const selected = HOF.selectedCase();
    if (!selected || !HOF.documents.selectedImages().length) return;
    const satir = satirOf(selected.key);
    const tab = String(satir?.__hofSheet || satir?.__sheet || ""); // sekmenin asıl adı: sekme yeniden adlandırılınca işaretler kaybolmaz
    const alanlar = kartAlanlari(selected);
    let kapandi = false;
    let sira = 0; // geç biten eski hazırlık atılır
    let hazir = null; // { blob, url, cerceve }
    let mesgul = false;
    const gorulen = new Map(); // seçilip sonradan listeden düşen belgenin adı
    const onbellek = new Map(); // belge kimliği → { sinir, tam, sonuc }
    const birakilacak = [];

    const modal = HOF.modal({
      title: "WhatsApp İçin Hazırla",
      eyebrow: selected.title || "BELGE",
      size: "wide",
      body: `<div class="hof-doc-share" data-nodirty>
        <div class="hof-doc-share-view">
          <div class="hof-doc-share-stage"><img alt="WhatsApp'a gidecek görsel" data-share-image hidden></div>
          <div class="hof-doc-share-fill" data-share-fill-row hidden><label><input type="checkbox" checked data-share-fill> Ekranı Doldur</label> <small>(gerekirse her kenardan en çok %10 kırpar)</small></div>
        </div>
        <div class="hof-doc-share-side">
          ${alanlar.length ? `<fieldset class="hof-doc-share-fields" data-share-fields disabled><legend>Kart Bilgileri</legend><div>${alanlar.map((alan, i) => `<label><input type="checkbox" data-share-field="${i}"> <b>${esc(alan.gorunen)}</b> <span>${esc(alan.deger || "—")}</span></label>`).join("")}</div></fieldset>` : ""}
          <div class="hof-doc-share-step"><button type="button" class="hof-button" data-share-copy disabled>WhatsApp İçin Kopyala</button><small>Numara gerekmez. WhatsApp'ta sohbeti açıp Ctrl+V yapın.</small></div>
          <div class="hof-doc-share-step">
            <label class="hof-doc-share-to">Kime? <input type="tel" inputmode="tel" placeholder="05xx xxx xx xx" autocomplete="off" autofocus data-share-to></label>
            <fieldset class="hof-doc-share-phones" data-share-phones hidden><legend>Karttaki Numaralar</legend><div></div></fieldset>
            <button type="button" class="hof-button hof-button-ghost" data-share-open disabled>WhatsApp'ta Aç</button><small>Sohbet bu tarayıcıda açılır. WhatsApp'ınız başka yerdeyse WhatsApp İçin Kopyala'yı kullanın.</small>
          </div>
          <div class="hof-doc-share-status" role="status"><p data-share-state></p><p data-share-long hidden>Bilgiler uzun, resimler telefonda küçülür. Uzun alanların işaretini kaldırın.</p><ul data-share-notes></ul></div>
        </div>
      </div>`,
      onClose: () => {
        kapandi = true;
        sira += 1;
        dinleme();
        hazir = null;
        for (const birak of birakilacak.splice(0)) birak();
        for (const { sonuc } of onbellek.values()) sonuc.then(r => r.bitmap?.close());
        onbellek.clear();
      },
    });
    modal.dialog.classList.add("hof-doc-share-modal");
    const bul = secici => modal.dialog.querySelector(secici);
    const resimKutusu = bul("[data-share-image]");
    const kopyalaDugmesi = bul("[data-share-copy]");
    const acDugmesi = bul("[data-share-open]");
    const kime = bul("[data-share-to]");
    const durum = (yazi, hata = false) => {
      const p = bul("[data-share-state]");
      p.textContent = yazi;
      p.classList.toggle("is-error", hata);
    };
    const notlariYaz = notlar => bul("[data-share-notes]").replaceChildren(...notlar.map(yazi => Object.assign(document.createElement("li"), { textContent: yazi })));

    // Resimler tek tek çözülür (bellek), küçülmüş hâli pencere kapanana kadar tutulur. Dönüş: { en, boy, bitmap } ya da { neden }.
    let kuyruk = Promise.resolve();
    function resimAl(item, sinir) {
      const eski = onbellek.get(item.id);
      if (eski && (eski.tam || eski.sinir >= sinir)) return eski.sonuc;
      eski?.sonuc.then(r => r.bitmap?.close());
      const kayit = { sinir, tam: false, sonuc: null };
      const unut = neden => {
        if (onbellek.get(item.id) === kayit) onbellek.delete(item.id);
        return { neden };
      };
      const coz = async () => {
        if (kapandi) return unut("bozuk");
        let yanit;
        try {
          yanit = await fetch(HOF.apiUrl(`/api/workspace/documents/${encodeURIComponent(item.id)}/file`));
        } catch {
          return unut("bozuk");
        }
        if (!yanit.ok) return unut(yanit.status === 404 || yanit.status === 410 ? "silinmis" : "bozuk");
        try {
          const buyuk = await createImageBitmap(await yanit.blob()); // EXIF yönünü tarayıcı uygular
          const { width: en, height: boy } = buyuk;
          const oran = sinir / Math.max(en, boy);
          if (oran >= 1) {
            kayit.tam = true;
            return { en, boy, bitmap: buyuk };
          }
          const bitmap = await createImageBitmap(buyuk, { resizeWidth: Math.max(1, Math.round(en * oran)), resizeHeight: Math.max(1, Math.round(boy * oran)), resizeQuality: "high" });
          buyuk.close();
          return { en, boy, bitmap };
        } catch {
          return { neden: "bozuk" };
        }
      };
      kayit.sonuc = kuyruk = kuyruk.then(coz);
      onbellek.set(item.id, kayit);
      return kayit.sonuc;
    }

    // Kopyalama çerçevesi DÜĞMEYE BASILMADAN yüklenmiş olmalı: ofis ağında (http) tarayıcı, basıştan sonra kurulan çerçevede kopyalamaya izin vermeyebilir.
    function cerceveKur(url) {
      const cerceve = document.createElement("iframe");
      cerceve.className = "hof-doc-share-frame";
      cerceve.tabIndex = -1;
      cerceve.setAttribute("aria-hidden", "true");
      cerceve.src = url;
      return new Promise(resolve => {
        cerceve.onload = cerceve.onerror = () => resolve(cerceve);
        modal.dialog.append(cerceve);
      });
    }

    // Görseli yeniden hazırlar. Düğmeler çağrıldığı anda (aynı olay içinde) kapanır.
    async function hazirla() {
      const no = (sira += 1);
      const eskimis = () => no !== sira;
      hazir = null;
      kopyalaDugmesi.disabled = acDugmesi.disabled = true;
      bul("[data-share-long]").hidden = true;
      const secili = HOF.documents.selection();
      const resimler = HOF.documents.selectedImages();
      const dusen = [...gorulen].filter(([id]) => !secili.some(item => item.id === id)).map(([, ad]) => ad);
      for (const item of secili) gorulen.set(item.id, item.name);
      const nedenler = new Map(secili.filter(item => !resimler.includes(item)).map(item => [item.id, item.kind === "image" ? "acilmaz" : "tur"]));
      const notlar = () => notlariYaz([...secili.filter(item => nedenler.has(item.id)).map(item => NEDEN[nedenler.get(item.id)](item.name)), ...dusen.map(NEDEN.silinmis)]);
      const tekrarli = adet => {
        bul("[data-share-fill-row]").hidden = adet < 2;
        if (!adet) resimKutusu.hidden = true;
      };
      notlar();
      tekrarli(resimler.length);
      durum("");
      if (!resimler.length) return;
      if (resimler.length > MAX_IMAGES) {
        resimKutusu.hidden = true;
        durum(`En çok ${MAX_IMAGES} resim gönderilebilir (şu an ${resimler.length} seçili).`, true);
        return;
      }
      const cozulen = [];
      for (const [i, item] of resimler.entries()) {
        durum(`Görsel hazırlanıyor… ${i + 1} / ${resimler.length}`);
        const r = await resimAl(item, resimler.length > 1 ? 2500 : 3200);
        if (eskimis()) return;
        if (r.bitmap) cozulen.push(r);
        else {
          nedenler.set(item.id, r.neden);
          notlar();
        }
      }
      tekrarli(cozulen.length);
      if (!cozulen.length) return durum("");
      try {
        const yazilan = alanlar.filter(alan => alan.secili && alan.deger);
        await yaziTipi(yazilan.map(alan => `${alan.gorunen} ${alan.deger}`).join(" "));
        if (eskimis()) return;
        const { blob, pay } = await gorsel(cozulen, yazilan, bul("[data-share-fill]").checked);
        if (eskimis()) return;
        const url = URL.createObjectURL(blob);
        const cerceve = await cerceveKur(url);
        const birak = () => {
          cerceve.remove();
          URL.revokeObjectURL(url);
        };
        if (eskimis()) return birak();
        resimKutusu.src = url;
        resimKutusu.hidden = false;
        for (const eski of birakilacak.splice(0)) eski();
        birakilacak.push(birak);
        bul("[data-share-long]").hidden = pay <= 1.15;
        durum("");
        hazir = { blob, cerceve };
        kopyalaDugmesi.disabled = acDugmesi.disabled = false;
      } catch {
        if (!eskimis()) durum("Görsel hazırlanamadı. Pencereyi kapatıp yeniden açın.", true);
      }
    }

    // Panoya alır; olmadıysa false (panoda eski içerik durur).
    async function kopyala({ blob, cerceve }) {
      try {
        if (window.isSecureContext && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          return true;
        }
        cerceve.contentWindow.focus();
        const oldu = cerceve.contentDocument.execCommand("copy");
        window.focus();
        return oldu === true;
      } catch {
        return false;
      }
    }
    // Dönüş: kopyalandı ve pencerede hâlâ aynı görsel var.
    async function dugmeyleKopyala(dugme) {
      const kopyalanan = hazir;
      if (!kopyalanan || mesgul) return false;
      mesgul = true;
      const oldu = await kopyala(kopyalanan);
      mesgul = false;
      if (kapandi || hazir !== kopyalanan) return false;
      dugme.focus();
      if (!oldu) durum("Kopyalanamadı, yeniden basın.", true);
      return oldu;
    }
    kopyalaDugmesi.addEventListener("click", async () => {
      if (await dugmeyleKopyala(kopyalaDugmesi)) durum("Kopyalandı. WhatsApp'ta sohbeti açıp Ctrl+V yapın.");
    });
    acDugmesi.addEventListener("click", async () => {
      const { no, hata } = numaraOku(kime.value);
      if (hata) {
        durum(hata, true);
        kime.focus();
        return;
      }
      if (!(await dugmeyleKopyala(acDugmesi))) return;
      const pencere = window.open(`https://web.whatsapp.com/send?phone=${no}`, "_blank"); // "noopener" verilirse dönüş hep null: engellendiği anlaşılmaz
      if (!pencere) return durum("Tarayıcı yeni sekmeyi engelledi. Resim kopyalandı; WhatsApp'ta sohbeti açıp Ctrl+V yapın.", true);
      pencere.opener = null;
      durum("Resim kopyalandı, sohbet açılıyor. Açılınca Ctrl+V yapın.");
    });
    modal.dialog.addEventListener("change", event => {
      const kutu = event.target.closest("[data-share-field]");
      if (kutu) {
        alanlar[Number(kutu.dataset.shareField)].secili = kutu.checked;
        if (tab) isaretleriKaydet(tab, alanlar.filter(alan => alan.secili).map(alan => alan.ad));
      } else if (!event.target.closest("[data-share-fill]")) return;
      hazirla();
    });

    // ---------- Karttaki numaralar: kartın alanları + karta eklenen telefonlar (okuyucu kartınkiyle aynı: hof-workspace.js extractPhones) ----------
    const numaralariYaz = kaynaklar => {
      const gosterilen = new Map();
      for (const { yazi, ad } of kaynaklar) for (const no of HOF.workspace.extractPhones(yazi, { strict: true })) if (!gosterilen.has(no)) gosterilen.set(no, ad);
      const kutu = bul("[data-share-phones]");
      kutu.hidden = !gosterilen.size;
      kutu.querySelector("div").innerHTML = [...gosterilen].map(([no, ad]) => `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-share-phone="${esc(numaraYazisi(no))}">${esc([numaraYazisi(no), ad].filter(Boolean).join(" · "))}</button>`).join("");
    };
    const alanKaynaklari = alanlar.map(alan => ({ yazi: alan.ham, ad: alan.gorunen }));
    numaralariYaz(alanKaynaklari);
    bul("[data-share-phones]").addEventListener("click", event => {
      const dugme = event.target.closest("[data-share-phone]");
      if (dugme) kime.value = dugme.dataset.sharePhone;
    });
    HOF.api(`/api/workspace/cases/${encodeURIComponent(selected.key)}/activity`).then(
      sonuc => !kapandi && numaralariYaz([...alanKaynaklari, ...sonuc.items.filter(item => item.type === "phone").map(item => ({ yazi: item.phone, ad: [item.label, item.unsure ? "kime ait olduğu belli değil" : ""].filter(Boolean).join(" · ") }))]),
      () => null, // eklenen telefonlar okunamadı: kartın alanlarındakiler yeter
    );

    const dinleme = HOF.on("documents-selection", () => {
      const simdiki = HOF.selectedCase();
      if (simdiki && simdiki.key !== selected.key) modal.close(); // kart arkada değişti (kayıt silindi): bilgiler artık o kartın değil
      else hazirla();
    });
    (async () => {
      const adet = HOF.documents.selectedImages().length;
      if (adet <= MAX_IMAGES) durum(`Görsel hazırlanıyor… 1 / ${adet}`);
      const isaretli = tab ? await isaretleriOku(tab) : new Set();
      if (kapandi) return;
      alanlar.forEach((alan, i) => {
        alan.secili = isaretli.has(alan.ad);
        bul(`[data-share-field="${i}"]`).checked = alan.secili;
      });
      bul("[data-share-fields]")?.removeAttribute("disabled");
      hazirla();
    })();
  }

  HOF.docShare = { open };
  HOF.moneyCell = deger => hfCell(deger, "money"); // tablodaki tutar yazısı (hof-grid.js kolon genişliği)
})();
