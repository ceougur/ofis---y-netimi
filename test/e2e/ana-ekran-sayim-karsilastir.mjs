// ANA EKRAN SAYIMI — karşılaştırma kipi: eski sayımın her denetimi, bilgisi, isteği ve modül ekranı yeni sayımda aranır (yer değil kimlik ve yazı karşılaştırılır).
// EKSİK: eskide var, yenide yok. FARKLI: ikisinde de var, adı / sayısı / isteği / sonucu ayrı. TAŞINDI (yalnız bilgi verir, düşürmez): yazısı aynı, kabı değişmiş.
// YENİ: yalnız yenide var (bilgi verir, düşürmez).
// Bilinen istisnalar adıyla ayrı dosyada durur ({ istisnalar: [{ ad, neden, durum?, satir }] }; durum ve satir düzenli ifade); kullanılmayan istisna yazılır.
import { existsSync, readFileSync } from "node:fs";
import { okuDosya } from "./ana-ekran-sayim-dosya.mjs";

const kat = s => String(s ?? "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i");
const sozler = s => kat(s).match(/[\p{L}\p{N}₺%+−-][\p{L}\p{N}₺%+−.,:/-]*/gu) || [];
/** Simge ve harf büyüklüğü düşülmüş ad ("☰ Cari" = "Cari"); yalnız simgeyse kendisi. */
const adOf = s => sozler(s).join(" ") || kat(s).trim();
const ayniKume = (a, b) => a.length === b.length && [...a].sort().join("\n") === [...b].sort().join("\n");
const GUCLU = /^(#|\[)/; // id ya da data-* kimliği

/** Eskinin her öğesine yeniden bir karşılık: önce tam, sonra güçlü kimlik, sonra yazı. Dönüş: [eski, yeni | null, nasıl]. */
function esle(eski, yeni) {
  const bos = new Set(yeni.map((_, i) => i));
  const al = kosul => { for (const i of bos) if (kosul(yeni[i])) { bos.delete(i); return yeni[i]; } return null; };
  const yazi = x => adOf(x.ad) || adOf(x.erisim);
  const sonuc = eski.map(x => [x, al(y => y.kimlik === x.kimlik && adOf(y.ad) === adOf(x.ad) && adOf(y.erisim) === adOf(x.erisim)), "tam"]);
  for (const s of sonuc) if (!s[1] && GUCLU.test(s[0].kimlik)) { s[1] = al(y => y.kimlik === s[0].kimlik && yazi(y) === yazi(s[0])) || al(y => y.kimlik === s[0].kimlik); s[2] = "kimlik"; }
  for (const s of sonuc) if (!s[1] && yazi(s[0])) { s[1] = al(y => yazi(y) === yazi(s[0])) || al(y => adOf(y.erisim) === yazi(s[0]) || adOf(y.ad) === adOf(s[0].erisim) && adOf(y.ad)); s[2] = "yazı"; }
  return sonuc;
}
const goster = x => `${x.kimlik} “${x.ad || x.erisim || "adsız"}”`;

export function farklar(eski, yeni) {
  const out = [];
  const yaz = (tur, durum, satir) => out.push({ tur, durum, satir });
  const yeniAdlar = new Set(Object.values(yeni.durumlar).flatMap(d => [...(d.denetimler || []), ...(d.tiklamalar || [])].flatMap(x => [adOf(x.ad), adOf(x.erisim)])).filter(Boolean));
  for (const [durum, e] of Object.entries(eski.durumlar)) {
    const y = yeni.durumlar[durum];
    if (e.sayilamadi) { yaz("EKSİK", durum, `eski sayım yapılamamış: ${e.sayilamadi}`); continue; }
    if (!y || y.sayilamadi) { yaz("EKSİK", durum, `durum sayılamadı: ${y?.sayilamadi || "yeni sayımda yok"}`); continue; }
    for (const h of y.hatalar || []) if (!(e.hatalar || []).includes(h)) yaz("FARKLI", durum, `yeni hata: ${h}`);
    if (e.denetimler) {
      const cift = esle(e.denetimler, y.denetimler);
      const bulunan = new Set(cift.map(c => c[1]));
      for (const b of y.denetimler) if (!bulunan.has(b)) yaz("YENİ", durum, `denetim: ${goster(b)} (${b.nerede})`);
      for (const [a, b, nasil] of cift) {
        if (!b) { yaz("EKSİK", durum, `denetim: ${goster(a)} (${a.nerede})`); continue; }
        if (adOf(a.ad) !== adOf(b.ad) || adOf(a.erisim) !== adOf(b.erisim)) {
          if (nasil === "kimlik" || adOf(a.ad) !== adOf(b.ad) && adOf(a.ad)) yaz("FARKLI", durum, `denetim yazısı: ${a.kimlik} “${a.ad}” [${a.erisim}] → “${b.ad}” [${b.erisim}]`);
          else yaz("TAŞINDI", durum, `denetim: ${goster(a)} → ${goster(b)}`);
        } else if (a.kimlik !== b.kimlik) yaz("TAŞINDI", durum, `denetim: ${goster(a)} → ${b.kimlik}`);
        if (a.etkin !== b.etkin) yaz("FARKLI", durum, `denetim ${a.etkin ? "etkinken pasif" : "pasifken etkin"}: ${goster(a)}`);
        if (b.ortulu && !a.ortulu) yaz("FARKLI", durum, `denetimin üstü örtülü: ${goster(b)}`);
      }
      const ekran = new Set(y.yazilar.flatMap(sozler));
      const kap = new Map();
      for (const b of y.bilgiler) { const k = `${b.tur}|${adOf(b.ad)}`; kap.set(k, [...(kap.get(k) || []), sozler(b.deger).join(" ")]); }
      for (const b of e.bilgiler) {
        const deger = sozler(b.deger);
        const ayni = kap.get(`${b.tur}|${adOf(b.ad)}`);
        if (ayni?.some(d => d === deger.join(" ") || ayniKume(d.split(" "), deger))) continue;
        if (ayni) yaz("FARKLI", durum, `bilgi: ${b.tur} “${b.ad}”: ${b.deger} → ${y.bilgiler.filter(x => x.tur === b.tur && adOf(x.ad) === adOf(b.ad)).map(x => x.deger).join(" // ").slice(0, 300)}`);
        else if ([...sozler(b.ad), ...deger].every(t => ekran.has(t))) yaz("TAŞINDI", durum, `bilgi: ${b.tur} “${b.ad}”: ${b.deger}`);
        else yaz("EKSİK", durum, `bilgi: ${b.tur} “${b.ad}”: ${b.deger}`);
      }
      const tam = new Set(y.yazilar.map(adOf));
      const butun = ` ${y.yazilar.map(adOf).join(" ")} `;
      for (const t of e.yazilar) if (!tam.has(adOf(t)) && !butun.includes(` ${adOf(t)} `) && !sozler(t).every(s => ekran.has(s))) yaz("EKSİK", durum, `yazı: ${t}`);
    }
    if (e.tiklamalar) {
      const ekranlar = e.tiklamalar.flatMap(t => t.sonuc.filter(r => /^ekran: /.test(r)));
      const yerinde = [...new Set(ekranlar)].sort((p, q) => ekranlar.filter(r => r === q).length - ekranlar.filter(r => r === p).length)[0]; // durumun kendi ekranı
      for (const [a, b] of esle(...[e, y].map(d => d.tiklamalar.map(t => ({ ...t, kimlik: t.kimlik.split(" › ").at(-1) }))))) { // menünün içine giren denetim son adıyla tanınır
        if (!b) { yaz("EKSİK", durum, `tıklanacak denetim: ${goster(a)}`); continue; }
        for (const i of a.istekler) if (!b.istekler.includes(i)) yaz("FARKLI", durum, `istek gitmedi: ${goster(a)}: ${i}`);
        for (const i of b.istekler) if (!a.istekler.includes(i)) yaz("FARKLI", durum, `yeni istek: ${goster(a)}: ${i}`);
        // Menünün / kutunun içindeki seçenek tıklanınca menü kapanır: yer aynı kaldıysa bu "görünür değişiklik" sayılmaz. "çıkan" listesi yerleşime bağlıdır: ayrıca,
        // adıyla aranır — eskide çıkan denetim yeni sayımın hiçbir yerinde yoksa farktır.
        const [s1, s2] = [a, b].map(x => x.sonuc.filter(r => !/^çıkan: /.test(r) && r !== "görünür değişiklik yok" && !(r === yerinde && (a.sonuc.includes(r) !== b.sonuc.includes(r)))).map(adOf));
        const cikan = a.sonuc.filter(r => /^çıkan: /.test(r)).flatMap(r => r.slice(7).replace(/ … \(\d+\)$/, "").split(/, (?=\S)/)).map(adOf).filter(Boolean);
        const burada = adOf(b.sonuc.join(" ").replace(/, /g, " "));
        const yok = cikan.filter(c => !` ${burada} `.includes(` ${c} `) && !b.sonuc.some(r => r.includes(c)) && ![...yeniAdlar].some(n => n.includes(c)));
        if (yok.length) yaz("FARKLI", durum, `tıklayınca çıkmadı: ${goster(a)}: ${yok.join(", ")}`);
        if (!ayniKume(s1, s2)) yaz("FARKLI", durum, `tıklama sonucu: ${goster(a)}: ${a.sonuc.join("; ")} → ${b.sonuc.join("; ")}`);
      }
    }
    if (e.ekranlar) {
      const bul = new Map(y.ekranlar.map(x => [x.yol.map(adOf).join(" › "), x]));
      for (const a of e.ekranlar) {
        const yol = a.yol.join(" › ");
        const b = bul.get(a.yol.map(adOf).join(" › "));
        if (!b || (b.yok && !a.yok) || (a.acildi && !b.acildi)) { yaz("EKSİK", durum, `modül ekranı: ${yol}`); continue; }
        if (a.yok) { if (!b.yok) yaz("FARKLI", durum, `eskide yetkisi olmayan ekran açılıyor: ${yol}`); continue; }
        for (const k of ["baslik", "dolu", "satir"]) if (adOf(a[k]) !== adOf(b[k])) yaz("FARKLI", durum, `${yol}: ${k} ${a[k]} → ${b[k]}`);
        for (const k of ["dugmeler", "alanlar", "kolonlar", "satirda", "bos", "istekler", "acilan"]) {
          const kalan = (b[k] || []).map(adOf);
          for (const d of a[k] || []) { const i = kalan.indexOf(adOf(d)); if (i < 0) yaz(k === "istekler" ? "FARKLI" : "EKSİK", durum, `${yol}: ${k === "istekler" ? "istek gitmedi" : k}: ${d}`); else kalan.splice(i, 1); }
          for (const d of kalan) yaz("FARKLI", durum, `${yol}: yeni ${k}: ${d}`);
        }
        const [ya, yb] = [a.yazi, b.yazi].map(y => [y || []].flat().join(" "));
        if (adOf(ya) !== adOf(yb)) { const v = new Set(sozler(yb)); const g = sozler(ya).filter(t => !v.has(t)); yaz("FARKLI", durum, `${yol}: yazı ayrı${g.length ? ` (yenide olmayan: ${[...new Set(g)].slice(0, 12).join(" ")})` : " (sıra ya da yinelenme)"}`); }
        for (const h of b.hatalar || []) if (!(a.hatalar || []).includes(h)) yaz("FARKLI", durum, `${yol}: yeni hata: ${h}`);
      }
      for (const b of y.ekranlar) if (!b.yok && !e.ekranlar.some(a => a.yol.map(adOf).join(" › ") === b.yol.map(adOf).join(" › "))) yaz("YENİ", durum, `modül ekranı: ${b.yol.join(" › ")}`);
    }
  }
  return out;
}

export function karsilastir(eskiYol, yeniYol, { istisna = "", kisa = false, durum = "" } = {}) {
  const [eski, yeni] = [eskiYol, yeniYol].map(y => okuDosya(y));
  const adlar = durum ? String(durum).split(",") : [];
  if (adlar.length) for (const v of [eski, yeni]) v.durumlar = Object.fromEntries(Object.entries(v.durumlar).filter(([ad]) => adlar.some(x => (x.endsWith("*") ? ad.startsWith(x.slice(0, -1)) : ad === x))));
  if (!Object.keys(eski.durumlar).length) { console.error("Karşılaştırılacak durum yok."); return 2; }
  const istisnalar = istisna && existsSync(istisna) ? JSON.parse(readFileSync(istisna, "utf8")).istisnalar || [] : [];
  const kullanilan = new Map();
  // karsilik: bilginin yeni ekrandaki yeri (düzenli ifade; $1 = satir'in ilk yakaladığı). AYNI durumun yeni sayımında bulunmazsa istisna sayılmaz, satır EKSİK kalır.
  const satirlar = new Map();
  const yeniSatirlar = ad => {
    const d = yeni.durumlar[ad];
    if (!satirlar.has(ad)) satirlar.set(ad, d ? [...(d.denetimler || []), ...(d.bilgiler || []), ...(d.yazilar || []), ...(d.tiklamalar || [])].map(x => (typeof x === "string" ? x : Object.values(x).flat().join(" ¦ "))).concat((d.ekranlar || []).map(x => `${x.yol.join(" › ")}: ${[x.alanlar, x.yazi].flat().join(" ¦ ")}`)) : []);
    return satirlar.get(ad);
  };
  const kacir = s => String(s ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const karsiligiVar = (x, f) => {
    if (!x.karsilik) return true;
    const e = new RegExp(x.satir, "u").exec(f.satir);
    const ara = new RegExp(x.karsilik.replace(/\$(\d)/g, (_, n) => kacir(e[n])), "iu");
    return yeniSatirlar(f.durum).some(s => ara.test(s));
  };
  const liste = farklar(eski, yeni).map(f => {
    const i = /^(TAŞINDI|YENİ)$/.test(f.tur) ? null : istisnalar.find(x => new RegExp(x.satir, "u").test(f.satir) && (!x.durum || new RegExp(x.durum, "u").test(f.durum)) && karsiligiVar(x, f));
    if (!i) return f;
    kullanilan.set(i.ad, (kullanilan.get(i.ad) || 0) + 1);
    return { ...f, tur: "İSTİSNA", satir: `${f.satir}   [${i.ad}]` };
  });
  const sayi = t => liste.filter(f => f.tur === t).length;
  for (const f of liste) if (!kisa || /EKSİK|FARKLI/.test(f.tur)) console.log(`${f.tur}\t${f.durum}\t${f.satir}`);
  for (const i of istisnalar) if (!kullanilan.has(i.ad)) console.log(`KULLANILMAYAN İSTİSNA\t${i.ad}`);
  const topla = (v, k) => Object.values(v.durumlar).reduce((t, d) => t + (d[k]?.length || 0), 0);
  for (const [ad, v] of [["Eski", eski], ["Yeni", yeni]]) console.log(`${ad} ${v.surum}: ${Object.keys(v.durumlar).length} durum, ${topla(v, "denetimler")} denetim, ${topla(v, "bilgiler")} bilgi, ${topla(v, "tiklamalar")} tıklama, ${topla(v, "ekranlar")} modül ekranı`);
  console.log(`SONUÇ: eksik ${sayi("EKSİK")}, farklı ${sayi("FARKLI")}, istisna ${sayi("İSTİSNA")}, yeri değişen ${sayi("TAŞINDI")}, yeni ${sayi("YENİ")}`);
  return sayi("EKSİK") + sayi("FARKLI") > 0 ? 1 : 0;
}
