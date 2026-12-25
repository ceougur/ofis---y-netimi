// Büyük yük testinin özet tablosu (2.5.5; .github/workflows/olcek.yml son işi): üretim parçaları, tek kullanıcılı ölçümler, yük sonucu; bütçe yan yana.
//   node tools/olcek-ozet.mjs <klasör: olcek-*.json dosyalarının bulunduğu yer> [--satir n] [--kullanici n]
// Yazılan: GITHUB_STEP_SUMMARY (varsa) ve stdout. Hükmü bu araç VERMEZ (tools/kanit.mjs kapi verir); eksik dosya "yok" diye yazılır, boş geçilmez (ders 4, 62).
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { log } from "./olcek-ortak.mjs";

const dir = process.argv[2] || "kanit";
const bul = name => {
  const all = root => readdirSync(root, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? all(path.join(root, entry.name)) : [path.join(root, entry.name)]));
  const file = existsSync(dir) ? all(dir).find(item => path.basename(item) === name) : "";
  return file ? JSON.parse(readFileSync(file, "utf8")) : null;
};
const n = value => (value === null || value === undefined ? "—" : Number(value).toLocaleString("tr-TR"));
const sn = ms => (ms === null || ms === undefined ? "—" : ms >= 10_000 ? `${(ms / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} sn` : `${n(ms)} ms`);
const out = ["# Büyük yük testi — özet", ""];
const olcum = bul("olcek-olcum-sonuc.json");
const yuk = bul("olcek-yuk-sonuc.json");

const veri = yuk?.veri || null;
out.push("## Veri üretimi (programın API'sinden)", "");
if (veri) {
  out.push(`Para satırı: 001 ${n(veri.satir["001"])}, 002 ${n(veri.satir["002"])}`, "", "| Parça | Yazım (001 / 002) | Üretim | Toplam | Açılış | En çok bellek | 001 satır |", "|---|---|---|---|---|---|---|");
  for (const p of veri.parcalar) out.push(`| ${p.parca} | ${n(p.yazim["001"])} / ${n(p.yazim["002"])} | ${n(Math.round(p.uretimSn / 60))} dk | ${n(Math.round(p.toplamSn / 60))} dk | ${sn(p.acilisMs)} | ${n(p.bellekMB)} MB | ${n(p.satir["001"])} |`);
} else out.push("Yük sonucu dosyası yok; üretim tablosu yazılamadı (parça günlükleri kanıt kayıtlarında).");

out.push("", "## Tek kullanıcı", "");
if (olcum) {
  out.push(`Veri ${n(olcum.veriMB)} MB · makine ${JSON.stringify(olcum.makine)}`, "", "| Ölçüm | Süre | Bütçe | En çok donma | En çok bellek |", "|---|---|---|---|---|");
  for (const row of olcum.olcumler) out.push(`| ${row.ad} | ${row.olculemedi ? `ölçülemedi: ${row.olculemedi.replace(/\|/g, "/")}` : sn(row.ms)} | ${row.butceMs ? sn(row.butceMs) : "yok"} | ${sn(row.donmaMs)} | ${row.bellekMB ? `${n(row.bellekMB)} MB` : "—"} |`);
  out.push("", `Ölçülemeyen satır: ${n(olcum.olculemeyen ?? null)} / ${olcum.olcumler.length}`, "", ...(olcum.denetimler || []).filter(item => !item.ok).map(item => `- BAŞARISIZ: ${item.message}`));
} else out.push("Ölçüm sonucu dosyası yok (iş koşmadı ya da yazmadan düştü).");

out.push("", "## Yük", "");
for (const d of yuk?.duzeyler || []) {
  const s = d.sunucu;
  out.push(`### ${d.kullanici} kullanıcı, ${d.sure} sn, ${d.pencere} pencere, yedekleme sırasında`, "", `İstek ${n(s.istek)} (${n(s.istekSn)} / sn) · başarılı yazım ${n(s.yazimBasarili)} · 5xx ${n(s.besyuz)} · kopan ${n(s.kopan)} (boşta kapanan bağlantıda yinelenen ${n(s.yinelenenBaglanti)}) · beklenen 409 ${JSON.stringify(s.beklenen409)} · olay döngüsü en çok ${sn(s.olayDongusu.enCok)} · en çok bellek ${n(s.olayDongusu.enCokBellekMB)} MB`, "", "| İşlem | Adet | Ortanca | 95. yüzdelik | En çok |", "|---|---|---|---|---|");
  for (const t of s.turler) out.push(`| ${t.tur} | ${n(t.adet)} | ${sn(t.p50)} | ${sn(t.p95)} | ${sn(t.enCok)} |`);
  out.push("", "| Ekran (gerçek Chromium) | Adet | Ortanca | 95. yüzdelik | En çok |", "|---|---|---|---|---|");
  for (const [ad, key] of [["Cari: tuş → harf", "cariTusHarf"], ["Cari arama sonucu", "cariAramaSonucu"], ["Banka Hareketleri hesap süzgeci", "hareketSuzgec"], ["Daha Fazla Göster", "hareketDahaFazla"], ["Masraf Kaydet → listede", "kaydetListede"], ["Başkasının kaydı → açık listede", "baskasininKaydiListede"], ["Raporlar penceresi açılışı", "raporlarAcilis"], ["Banka Bakiye Raporu ön izleme", "bankaBakiyeOnIzleme"], ["PDF", "pdf"], ["Excel", "excel"]]) {
    const e = d.ekran[key];
    out.push(`| ${ad} | ${n(e?.adet)} | ${sn(e?.p50)} | ${sn(e?.p95)} | ${sn(e?.enCok)} |`);
  }
  out.push("", ...d.yedekler.map(y => `- Yedek (${y.tur}): ${sn(y.ms)}; ${(y.dosyalar || []).map(f => `${f.klasor}: integrity_check ${f.integrity}, ${n(f.paraSatiri)} para satırı`).join(" · ")}`), "", d.sonuc.hatalar.length ? d.sonuc.hatalar.map(item => `- BAŞARISIZ: ${item}`).join("\n") : `Doğruluk: ${d.sonuc.gecen} / ${d.sonuc.denetim} denetim geçti`, d.ekran.hatalar.length ? `\nEkran olayları (${d.ekran.hatalar.length}): ${d.ekran.hatalar.slice(0, 5).map(item => item.slice(0, 220)).join(" | ")}` : "", `\nAçık listede kayıt hâli: kendi ${JSON.stringify(d.ekran.kaydetListedeDurum)}, başkası ${JSON.stringify(d.ekran.baskasininListedeDurum)}`);
}
if (!yuk?.duzeyler?.length) out.push("Yük sonucu dosyası yok (iş koşmadı ya da yazmadan düştü).");
const text = out.join("\n");
log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
