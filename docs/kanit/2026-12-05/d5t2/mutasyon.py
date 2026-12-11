# D5 TUR 2 mutasyonları (istemdeki liste). Kullanım: python3 -I mutasyon.py <mutasyon kopyasının kökü> <ad>
# Her mutasyon tek bir metin değişikliğidir; eşleşme tam bir kez olmalı (yoksa hata — boş mutasyon sayılmaz).
import sys
kok, ad = sys.argv[1], sys.argv[2]
M = {
  # M1 oturum şeridi gösterilmez
  "M1": [("client/assets/hof-devir.js", "    if (HOF.renewSession) return oturumSeridiKur();", "    if (HOF.renewSession) return;")],
  # M2 Bitir sonrası rapor eski raporu gösterir (sekme önbelleği: ilk okunan rapor yeniden okunmaz)
  "M2": [("client/assets/hof-devir.js",
          "      const data = await HOF.api(`/api/admin/devir/rapor?company=${encodeURIComponent(HOF.companyId)}&year=${encodeURIComponent(year)}`);",
          "      const onbellek = sessionStorage.getItem(`m2-${year}`);\n      const data = onbellek ? JSON.parse(onbellek) : await HOF.api(`/api/admin/devir/rapor?company=${encodeURIComponent(HOF.companyId)}&year=${encodeURIComponent(year)}`);\n      sessionStorage.setItem(`m2-${year}`, JSON.stringify(data));")],
  # M3 çakışma listesi gösterilmez
  "M3": [("client/assets/hof-devir.js", "        ${D5.cakismaHtml(j.cakisma)}", "        ${\"\"}")],
  # M4a seçici devir kalemini listelemez
  "M4a": [("client/assets/hof-accounts.js", "          .concat(HOF.invoices.devirKalemSecenekleri?.(data) || []);", "          .concat([]);")],
  # M4b seçici yanlış kimlik gönderir (kalemin değil faturanın numarası)
  "M4b": [("client/assets/hof-invoices.js", ".map(item => ({ value: item.id, devirKalemi: true,", ".map(item => ({ value: String(item.id).replace(/^devir-\\d{4}-kalem-inv:/, \"\"), devirKalemi: true,")],
  # M5 KDV Özeti'nde not koşulsuz (dönem arşivde olmasa da) — BİLİNEN FARK cümlesi bu turda yok (D4a TUR 14'E); koşulsuzluk notun kendisinde denenir
  "M5": [("client/assets/hof-report-center.js", "HOF.devirArsiv?.not(main.querySelector(\"[data-rc-result]\"), { from: center.params.preset === \"all\" ? \"\" : center.params.from || \"\", to: center.params.to || \"\",",
          "HOF.devirArsiv?.not(main.querySelector(\"[data-rc-result]\"), { from: \"\", to: \"\",")],
  # M6 sıfırlamada 'kaldırıldı' cümlesi geri gelir (eski ileti)
  "M6": [("client/assets/admin.js", "const unlocked = cumle !== null ? (cumle ? ` ${cumle}` : \"\") : result.unlocked && !devirBase ?", "const unlocked = result.unlocked ?")],
  # M7 C1'de İleri açık kalır
  "M7": [("client/assets/hof-devir.js", "      if (adim === 4 && ctx.dene && ctx.dene !== \"done\") return {", "      if (false && adim === 4 && ctx.dene && ctx.dene !== \"done\") return {")],
  # M8 '+ Sayfa' arşivde görünür
  "M8": [("client/assets/hof-sessions.js", "      ${HOF.archiveYear ? \"\" : `<div class=\"hof-pages-add\">", "      ${false ? \"\" : `<div class=\"hof-pages-add\">")],
}
for dosya, eski, yeni in M[ad]:
    yol = f"{kok}/{dosya}"
    s = open(yol, encoding="utf-8").read()
    n = s.count(eski)
    assert n == 1, f"{ad}: {dosya} eşleşme {n}"
    open(yol, "w", encoding="utf-8").write(s.replace(eski, yeni))
    print(f"{ad}: {dosya} değişti")
