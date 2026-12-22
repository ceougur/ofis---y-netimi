// run.mjs:454-455'in okuduğu alan sayısı: 8 sütunlu sekmede Yeni Kayıt formu. KOK=son3 → 8; KOK=tablo/yama → ?
import { bolum, hucre, bitir, yukle } from "../tablo/ortak.mjs";
import { P, tarayici, ac, formAc } from "../tablo/ekran-ortak.mjs";
const B=["DOSYA NO","BORÇLU","TELEFON","TARİH","TUTAR","DURUM","SORUMLU","NOT"]; const br=await tarayici();
await bolum(["f"], async (a,sv)=>{ await yukle(a,{Aktif:[B,["2026/1","Örnek Kişi","0500 111 22 33","01.01.2026","100,00","Açık","Ayşe","x"]]}); const p=await ac(br,sv.base); await formAc(p); hucre("f","run.mjs seçicisi: .hof-modal .hof-field span",8,(await p.$$eval(".hof-modal .hof-field span",l=>l.map(n=>n.textContent))).length); });
await br.close(); bitir([]);
