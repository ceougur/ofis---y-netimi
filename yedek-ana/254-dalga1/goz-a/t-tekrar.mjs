import { bolum, hucre, bitir, yukle, kayit, kisi, gun } from "../tablo/ortak.mjs";
const S="SATILIK", T=["TARİH","ALICI","SATICI","VADE","TUTAR"];
const sat = s => [["Deniz Akça",s[0]],["Irmak Doru",s[1]],["Toprak Ören",s[2]],["Güneş Alkan",s[3]]].map(([x,y],i)=>[gun(-i-1),x,y,gun(i+1),`${4+i}10.000,00`]);
for (const [no,ad,s] of [["a","SATICI'da tekrar var",["Umut Seren","Yağız Koru","Umut Seren","Yağız Koru"]],["b","SATICI'da tekrar yok",["Umut Seren","Yağız Koru","Bahar Süer","Çınar Uysal"]]])
 await bolum([no+1,no+2], async a => { await yukle(a,{[S]:[T,...sat(s)]}); hucre(no+1,ad+" önce","ALICI",await kisi(a)); await kayit(a,S,{SATICI:"Kaya Tuna",TUTAR:"900.000,00"}); hucre(no+2,ad+" boş alanlı kayıttan sonra (hata üretilirse SATICI)","SATICI",await kisi(a)); });
bitir([]);
