// Deneme kopyasında dar komşu testleri (tam test DEĞİL): beklentisi değişen testleri görmek için.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
const adlar = "workspace permissions kullanici-yetki-210 table-columns sutun-sirasi-kayit-adi-254 numara-kurali-254 eh3-yurt-disi-numara-254 mi2-tek-numara-251 whatsapp-213 wa-resim-254 tablo-hucre-bicim msux-oturum-kilidi-253 kilit-iletileri-p3b-253 devir-d4a9-ileti devir-d5-saf devir-d5t2-saf son-mm1-ileti sirketler-217 sirket-listesi-221 sirket-yetkisi-adres-254 sirket-canli-olay-244 mobil-ozet-247 mobil-eslesme-247 banka-210-yetki-matrisi guvenilirlik-221-bulgular yedek-220 chat yazim-duzeni yetki-gorunurluk form-izolasyon kilit2-ileti-adimlari-251 disa-aktarim-dugmeleri".split(" ");
const dosyalar = adlar.map(ad => `test/${ad}.test.mjs`);
const yok = dosyalar.filter(dosya => !existsSync(path.join(process.env.KOK, dosya)));
console.log("dosyası olmayan:", yok.join(" ") || "—");
const sonuc = spawnSync(process.execPath, ["--test", "--test-concurrency=2", "--test-reporter=tap", ...dosyalar.filter(dosya => !yok.includes(dosya))], { cwd: process.env.KOK, encoding: "utf8", maxBuffer: 1 << 28 });
const satirlar = sonuc.stdout.split("\n");
satirlar.forEach((satir, i) => /^\s*not ok/.test(satir) && console.log(satir.slice(0, 220), "|", (satirlar.slice(i, i + 25).find(s => /error:/.test(s)) || "").trim().slice(0, 260), satirlar.slice(i, i + 30).find(s => /\|-/.test(s)) ? satirlar.slice(i + 6, i + 14).join(" ").slice(0, 400) : ""));
console.log(satirlar.filter(satir => /^# (tests|pass|fail|cancelled|skipped|todo)/.test(satir)).join(" · "), "· çıkış", sonuc.status);
process.exit(sonuc.status ?? 1);
