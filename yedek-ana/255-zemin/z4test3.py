import io
P='/root/destek-ortam/ana-yk/zemin-z4/test/c6on-bulgu1.test.mjs'
s=io.open(P,encoding='utf-8',newline='').read()
def degis(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90])
    s=s.replace(a,b)
# 1) S-SONDA-K1 = A: fişin TAMAMI fazlayken Yönetim fiş önermez
degis("""      const plan = data(yeni, "plan");
      assert.deepEqual(plan.lines.filter(line => gtHesap(line.account)).map(line => metin([line.account, line.sub, line.debit - line.credit])), beklenen, `${sinif}: Yönetim'in KALAN'ı = kâhin`);
""","""      const plan = data(yeni, "plan");
      // S-SONDA-K1 = A (kullanıcı 04.12.2026): 2025'te fark yokken (pos, stok) fişin TAMAMI fazladır → Yönetim ikinci fiş önermez, Ters Kaydet'e yönlendirir; satır göstermez. Öbür ikisinde KALAN'ı yazar.
      const tamamiFazla = ["pos", "stok"].includes(sinif);
      assert.equal(plan.code, tamamiFazla ? "rule-diff-over" : "", `${sinif}: Yönetim'in yanıtı`);
      assert.deepEqual(plan.lines.filter(line => gtHesap(line.account)).map(line => metin([line.account, line.sub, line.debit - line.credit])), tamamiFazla ? [] : beklenen, `${sinif}: Yönetim'in KALAN'ı = kâhin`);
""")
degis("""      assert.equal(data(yeni, "plan").code, "rule-diff-no-lock", `${sinif}: Yönetim kilitsizken fiş önermiyor`);
""","""      // S-SONDA-K1 = A: fark yok, etkin fiş var → fişin tamamı fazla; Yönetim yeni fiş önermez, fişi adıyla söyler.
      assert.deepEqual([data(yeni, "plan").code, data(yeni, "plan").lines], ["rule-diff-over", []], `${sinif}: Yönetim kilitsizken fiş önermiyor`);
""")
degis("KOMŞU (kilit kaldırılmış + etkin fiş): §11.2 açıkça kapsamıyor (Yönetim kilitsizken fiş önermiyor — rule-diff-no-lock) → KODLANMADI, bugünkü yanıt ölçülür (KULLANICIYA SORULMALI).",
      "KOMŞU (kilit kaldırılmış + etkin fiş): §11.2 açıkça kapsamıyor (Yönetim fişin tamamını fazla sayar — rule-diff-over, S-SONDA-K1 = A) → KODLANMADI, bugünkü yanıt ölçülür.")
degis("KOMŞU — kilit kaldırılmış + etkin fiş (2.5.1 verisi): BUGÜNKÜ yanıt ölçülür (kodlanmadı — KULLANICIYA SORULMALI); yeni kodda bu durum kurulamaz (409)",
      "KOMŞU — kilit kaldırılmış + etkin fiş (2.5.1 verisi): BUGÜNKÜ yanıt ölçülür (kodlanmadı); yeni kodda bu durum kurulamaz (409)")
degis("bugün neden yok (karar bekleniyor)","bugün neden yok")
# 2) K19: donma kancayı görsün (PUT'un dondurması iş parçacığında)
degis("""      rule.fn = kural("770");
      await must("kilit 31.12.2025", api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true }));
      await waitForFreeze(api);
      rule.fn = entries => entries;
""","""      // Eski kuralla donmuş dönem: PUT period-lock'un dondurması iş parçacığındadır, test kancasını görmez → aynı işlevin eşzamanlı kipi (devir-d3-kural.test.mjs'teki gibi).
      rule.fn = kural("770");
      server.app.store.tx(() => {
        server.app.context.period.setLock("2025-12-31");
        server.app.ledger.snapshots.freezeSync({ through: "2025-12-31", reason: "test" });
      });
      rule.fn = entries => entries;
""")
degis("""      assert.equal(plan.date, "2026-01-01", "ön koşul: yıl sonu kilidinde fiş 1 Ocak tarihlidir");
""","""      assert.deepEqual([plan.date, plan.code, plan.lines.map(line => [line.account, line.debit, line.credit])], ["2026-01-01", "", [["671", 0, 30000], ["681", 30000, 0]]], "ön koşul: yıl sonu kilidinde fiş 1 Ocak tarihlidir, satırları elle hesaptaki gibi");
""")
degis("""import { waitForFreeze } from "./fixtures/donma-bekle.mjs";
""","")
io.open(P,'w',encoding='utf-8',newline='').write(s)
print('tamam')
