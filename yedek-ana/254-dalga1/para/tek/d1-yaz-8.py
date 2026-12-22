import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:120])
        s = s.replace(a, b)
    yaz(p, s)
T = "test/d1-supheli-fatura-devir-254.test.mjs"
ed(T, [
  ("const cumle = tutar => `2026'dan devreden ${tutar} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile.`;",
   "const cumle = (tutar, yol) => `2026'dan devreden ${tutar} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › ${yol}.`;"),
  ("for (const eskiSurum of ESKILER) {\n", "for (const [eskiSurum, { yol, yenilenir }] of Object.entries(ESKILER)) {\n"),
  ("    it(\"rapor nedenini ve yolunu söyler; Devri Yenile faturaları ve Ocak bağını geri getirir; yenilenmeden ikinci kez devredilen dosyada yanlış yol gösterilmez\", { timeout: 900_000 }, async () => {\n",
   "    it(`rapor nedenini ve yolunu söyler; ${yenilenir ? \"Devri Yenile faturaları ve Ocak bağını geri getirir\" : \"Devri Yenile bu devri açmaz\"}; yenilenmeden ikinci kez devredilen dosyada yanlış yol gösterilmez`, { timeout: 900_000 }, async () => {\n"),
  ("[cumle(\"6.000,00 TL\")]), \"yenilemeden önce: fatura listede yok, cümle nedenini ve yolunu söyler\");", "[cumle(\"6.000,00 TL\", yol)]), \"fatura listede yok, cümle nedenini ve yolunu söyler\");"),
  ("[cumle(\"17.000,00 TL\")], \"cari seçilmeden: şirketin toplamı\");", "[cumle(\"17.000,00 TL\", yol)], \"cari seçilmeden: şirketin toplamı\");"),
  ("        assert.ok(once.pdf.includes(cumle(\"6.000,00 TL\")) && once.excel.includes(cumle(\"6.000,00 TL\")), `PDF ve Excel'de aynı cümle: ${JSON.stringify(once).slice(0, 600)}`);\n",
   "        assert.ok(once.pdf.includes(cumle(\"6.000,00 TL\", yol)) && once.excel.includes(cumle(\"6.000,00 TL\", yol)), `PDF ve Excel'de aynı cümle: ${JSON.stringify(once).slice(0, 600)}`);\n"),
])
s = oku(T)
i = s.index("        await p.kayit(O.N2.C, \"in\", 500, \"2027-01-06\", { invoiceId: O.N2.hedef(\"Y\") });\n")
j = s.index("        const b = dosyalar.Yenilenmeyen;\n")
k = s.index("      } finally {\n        await side.server.app.close();\n      }\n", j)
print(s[j:k])
blok = s[i:j]
govde = "".join(("  " + l if l.strip() else l) for l in blok.splitlines(True))
s = s[:i] + "        if (yenilenir) {\n" + govde + """        } else {
          // Kaynağın şeması eski: cümle Devri Yenile'yi gösterseydi yönetici bu redde varırdı. Yenileme bir gün bu devri de açarsa burası kırmızıya döner ve cümle Devri Yenile'ye çevrilir.
          const red = await yenileDene(side.api, company);
          assert.deepEqual([red.status, red.data.code], [409, "yenile:sema-farki"]);
        }
""" + """        yeni.gun(DEVIR2);
        await devret(side.api, dosyalar.Yenilenmeyen.company, "2027-12-31");
""" + "      } finally {\n        await side.server.app.close();\n      }\n" + """      // 001'in devri program yeniden açılınca uygulanır.
      const ikinci = saat(DEVIR2);
      const son = await boot({ ...dizin, now: ikinci.now });
      try {
        const { company, O } = dosyalar.Yenilenmeyen;
        const p = islemler(son.api, company);
        ikinci.gun(OKUMA2);
        assert.equal((await p.ok("kilit oku", son.api.get(p.w("ledger/lock")))).devirBase, "2027-12-31", "ön koşul: ikinci devir uygulandı");
        const { para, notlar } = await okunan(p, O.N1);
        assert.deepEqual([para, notlar], [[600000, "0/0", 600000], []], "ikinci devri bugünkü sürüm yaptı: 'bu devir eski sürümle yapıldı' denmez (Devri Yenile o faturaları getiremez)");
        await p.mutabakat(`${eskiSurum}: yenilenmeden ikinci devirden sonra`);
      } finally {
        await son.server.app.close();
      }
""" + s[k + len("      } finally {\n        await side.server.app.close();\n      }\n"):]
yaz(T, s)
