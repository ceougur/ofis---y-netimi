// Seçilen tasarım, yönetici OLMAYAN kullanıcı (personel). Şık A: para kutuları yok, tablo yukarı gelir. Menüde yalnız yetkisi olan modüller.
import { M, SIRA } from "./ortak.mjs"; import * as E from "./e.mjs";
export const ad = "B · Personel (A)"; export const sinif = "b e h"; export const uyarla = E.uyarla; export const css = E.css + ".e.h .ry nav{max-height:640px}.e.h .ry .us0{margin-top:auto}";
const YOK = ["kasa", "fatura", "cek", "banka", "rapor", "personel"];
export const kisi = s => { for (const k of YOK.filter(k => M[k])) s = s.replace(new RegExp(`<li><button type="button">(?:(?!</li>).)*?<span class="a1">${M[k].ad.replace(/[/]/g, "\\/")}</span>(?:(?!</li>).)*</li>`), ""); return s.replace(/<li><button type="button"><span class="cip dy"(?:(?!<\/li>).)*<\/li>/, "").replace('<span class="kk">OY</span><span>Yönetici</span>', '<span class="kk">LA</span><span>Personel</span>').replace(/<button type="button" class="dg">(?:(?!<\/button>).)*Rapor Al<\/button>/, "").replace(E.kucult, ""); };
export const govde = () => kisi(E.govde()).replace(/<div class="kr">.*?<\/div>(?=<div class="tv")/s, "");
