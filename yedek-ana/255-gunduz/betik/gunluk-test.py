K='/root/destek-ortam/ana-yk/gunluk-255/'
def isle(p,ciftler):
    s=open(K+p,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+p,'w',encoding='utf-8').write(s)
isle('test/gunluk-255.test.mjs',[
# B3
('''      const taslakli = async ek => {
        const doc = await must("satış",''','''      const portaldaDuran = async ek => {
        const doc = await must("satış",'''),
('''        assert.equal(yuklu.eStatus, "draft");
        edm.state.drafts.delete(yuklu.ettn);
        edm.state.statuses.delete(yuklu.ettn);
        return o.oku(doc.id);
      };''','''        assert.equal(yuklu.eStatus, "draft");
        return o.oku(doc.id);
      };
      const taslakli = async ek => {
        const doc = await portaldaDuran(ek);
        edm.state.drafts.delete(doc.ettn);
        edm.state.statuses.delete(doc.ettn);
        return o.oku(doc.id);
      };'''),
('''      assert.equal((await o.oku(iki.id)).lines[0].qty, 50);
      await integrityOk(o.api, "G2-5");''','''      assert.equal((await o.oku(iki.id)).lines[0].qty, 50);
      // [G2-8] Düzenle EDM'nin yanıtını beklerken faturanın çeki kendi kartından düzeltilir (yanıt gelmeden araya zorla girilir): Düzenle reddedilir, çekin yeni vadesi durur.
      const uc = await portaldaDuran({ payment: { rest: "open", cheques: [{ instrument: "cheque", amount: 120, dueDate: "2027-02-17", serialNo: "E-1", bank: "Akbank", drawer: "" }] } });
      const vade = () => o.store.get("SELECT due_date AS d FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", uc.id).d;
      const oku = edm.state.drafts.get;
      let araya = 0;
      edm.state.drafts.get = function get(uuid) {
        if (uuid === uc.ettn && (araya += 1) === 1) o.store.run("UPDATE cheques SET due_date = '2027-03-31', updated_at = ? WHERE invoice_id = ?", new Date(o.server.clock.ms() + 1000).toISOString(), uc.id);
        return oku.call(this, uuid);
      };
      expectStatus(await o.api.post(`${W}/invoices/${uc.id}/edit`, { ...govde(uc), updatedAt: uc.updatedAt, note: "Not" }), 409, "invoice-stale", "çeki o arada değişen fatura");
      assert.ok(araya > 0, "ön koşul: EDM'ye soruldu");
      assert.deepEqual([vade(), (await o.oku(uc.id)).note], ["2027-03-31", ""]);
      await integrityOk(o.api, "G2-5");'''),
# madde 29
('''  it("[G10-2] birim fiyat 0,0745: stok Excel'i dört hane, stok kartının PDF'inde Stok › Giriş satırı dört hane; tutarlar iki hane", async () => {''',
'''  it("[G10-2] birim fiyat 0,0745: stok listesinin Excel'i ve PDF'i, faturanın Excel'i ve stok kartının PDF'inde Stok › Giriş satırı dört hane; tutarlar iki hane", async () => {'''),
('''    const pdf = pdfText(await ham(`${W}/stock/${vida.id}/hareketler.pdf`)).split("\\n");''','''    const liste = pdfText(await ham(`${W}/stock/liste.pdf`)).split("\\n");
    assert.ok(liste.includes("0,0745 TL") && liste.includes("372,50 TL"), liste.join("|").slice(0, 900));
    const kalemler = xlsxSheets(await ham(`${W}/invoices/export.xlsx`)).Kalemler;
    assert.deepEqual(["Birim Fiyat", "Toplam"].map(ad => kalemler[1][kalemler[0].indexOf(ad)]), [0.0745, 298]);
    const pdf = pdfText(await ham(`${W}/stock/${vida.id}/hareketler.pdf`)).split("\\n");'''),
])
isle('test/e2e/senaryo-gunluk-255.mjs',[
# M3
('''  icinde(await s.pencereMetni(), "Müşterinin borcu yok, ₺400,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.", "[G1-7] borç yok");
  await s.kapatHepsi();''','''  icinde(await s.pencereMetni(), "Müşterinin borcu yok, ₺400,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.", "[G1-7] borç yok");
  await s.kapatHepsi();
  // Mahsup edemeyen kullanıcı: borç bilgisi var, yapamayacağı iş ve ₺0,00 yazmaz.
  const tahsildar = await o.kullanici("tahsildar", "personel", { add: ["accounts.collect", "invoices.view"], remove: ["accounts.manage", "invoices.manage"] });
  await tahsildar.tahsilatAc(f6.id);
  const metin = await tahsildar.pencereMetni();
  ok(metin.includes("Müşterinin borcu yok.") && !metin.includes("Mahsup Et"), `[G1-7] mahsup yetkisi olmayan: ${metin.slice(0, 260)}`);
  await tahsildar.kapatHepsi();'''),
# M1
('''  await tarihYaz(tarih, "2026-11-10");
  esit(await s.deger(vade), "2026-11-22", "[G5-1] tarih değişince vade");''','''  await tarihYaz(tarih, ""); // tarih kutusu boşaltılır: sayfa hatası yok, vade de boş (sayfa hatasını senaryonun dinleyicisi düşürür)
  esit(await s.deger(vade), "", "[G5-1] tarihsiz vade");
  await tarihYaz(tarih, "2026-11-10");
  esit(await s.deger(vade), "2026-11-22", "[G5-1] tarih değişince vade");'''),
# E5 + M2
('''  // G9-3: havale.
  const m = await o.cari("Havaleci");''','''  // G9-8: Kredi Kartına İade karta yazılmadan kaydedilmez → cümle "görünür" ya da "Hesapsız seçin" demez, tarihi düzelttirir.
  const IADE = "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki tahsilat karta yazılmaz; tarihi düzeltin.";
  await hareketFormu(s, t, "in", "card", "10");
  await s.page.click(`${form} input[name="cardRefund"]`);
  await s.bekle(500);
  await s.tarih(`${form} [name="date"]`, "2026-11-20");
  esit(await s.metin(cumle), IADE, "[G9-8] tek kart, Kredi Kartına İade");
  await s.cek("karta-iade");
  r = await s.gonder();
  ok(r.status === 400, `[G9-8] sunucu reddeder (${r.status} ${r.hata.slice(0, 120)})`);
  await s.tarih(`${form} [name="date"]`, "2026-11-24");
  ok(!(await s.gorunur(cumle)), "[G9-8] açılış gününde cümle yok");
  await s.kapatHepsi();

  // G9-3: havale.
  const m = await o.cari("Havaleci");'''),
('''  // G9-7: hesaba bağlı ödemeyi Düzelt; verilen çekin kendi hesabı.''','''  // G9-9: hesaba bağlı peşin satırı olan faturanın Düzenle'sinde tarih geriye alınır: satır kayıtlı hesabında kalır → tarihi düzeltin.
  const bagli = await o.fatura(m.id, 500, { issueDate: "2026-12-03", payment: { rest: "open", cash: [{ method: "bank", amount: 100, bankAccountId: garanti.id }] } });
  esit(o.store.get("SELECT fin_ref AS h FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'in'", bagli.id).h, garanti.id, "[G9-9] ön koşul: satır hesaba bağlı");
  await s.duzenleAc(bagli.id);
  await s.page.fill(`${top} [data-f="issueDate"]:not([data-l])`, "2026-11-25");
  await s.bekle(1300);
  esit(await s.metin(cumle), "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; tarihi düzeltin.", "[G9-9] Düzenle'de bağlı peşin satır");
  await s.kapatHepsi();

  // G9-7: hesaba bağlı ödemeyi Düzelt; verilen çekin kendi hesabı.'''),
])
s=open(K+'test/e2e/senaryo-gunluk-255.mjs',encoding='utf-8').read()
i=s.index('  // G5-7: ayarlardaki varsayılan.'); print(s[i-200:i+1500])
