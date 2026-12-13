# DK-K1 mutasyonları (commit EDİLMEZ; bitince git checkout -- <dosya>). Kullanım: python3 -I mutasyon.py <ağaç> <A|B>
# A: M1 kalıcı raporda title önbellekten (ilk görülen = eski raporun yedeği), M3 Geri Al metninden yedeği alan kişi düşer,
#    M4 şerit bağlantısı ortak aile dışına (taban satırı), M5 yönetici olmayana EN ESKİ saklı rapor.
# B: M2 Muhasebe'ye (overview.view) Devir Raporu 403.
import sys, pathlib
agac, set_ = pathlib.Path(sys.argv[1]), sys.argv[2]
def degis(rel, eski, yeni):
    p = agac / rel; s = p.read_text(encoding="utf-8")
    assert s.count(eski) == 1, (rel, eski[:60], s.count(eski))
    p.write_text(s.replace(eski, yeni), encoding="utf-8"); print("mutasyon:", rel, eski[:50].replace("\n", " "))
if set_ == "A":
    degis("client/assets/hof-devir.js",
          '<dd data-devir-yedek-adi title="${esc(data.yedek)}">',
          '<dd data-devir-yedek-adi title="${esc((() => { try { const k = `__dkk1_${data.company}_${data.yil}`; const v = sessionStorage.getItem(k); if (v) return v; sessionStorage.setItem(k, data.yedek); } catch {} return data.yedek; })())}">')
    degis("client/assets/hof-devir.js", "return alan ? `${okunur} · ${alan}` : okunur;", "return okunur;")
    degis("client/assets/hof-devir.js",
          'HOF.outputButton({ kind: "pdf", label: "Devir Raporu - PDF", href: `/api/admin/devir/rapor.pdf?${q.toString()}`, tip: "Bu yılın Devir Raporu PDF olarak açılır", attrs: \'target="_blank" rel="noopener" data-archive-devir-rapor\' })',
          '`<a class="hof-button hof-button-small" href="/api/admin/devir/rapor.pdf?${esc(q.toString())}" target="_blank" rel="noopener" data-archive-devir-rapor>Devir Raporu</a>`')
    degis("server/routes/devir.mjs",
          "    return { company, year, data, onceki };\n",
          "    if (!canUser(admin, \"system.manage\") && onceki.length) data = JSON.parse(readFileSync(path.join(dir, onceki[0]), \"utf8\"));\n    return { company, year, data, onceki };\n")
elif set_ == "B":
    degis("server/routes/devir.mjs",
          'if (!canUser(user, "system.manage") && !canUser(user, "overview.view")) throw',
          'if (!canUser(user, "system.manage")) throw')
