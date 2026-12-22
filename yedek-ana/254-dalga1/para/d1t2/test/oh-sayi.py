# oh-sayi.py <ağaç> : "N kişiye bu dönem daha önce gönderildi" sayısının sınamasını gönderim testine ekler
import sys
yol = sys.argv[1] + '/test/odeme-hatirlatma-254-gonderim.test.mjs'
s = open(yol, encoding='utf-8').read()
isaret = '  it("H15 / S-C5C-8 —'
assert s.count(isaret) == 1, s.count(isaret)
yeni = '''  it("dar kontrol dk-oh B1 (ilke 2.5) — 'N kişiye bu dönem daha önce gönderildi' sorusunun sayısına başka nedenle elenen kişi girmez; numarası silinen girer (06.11.2026 kararı)", kosu(async (oh, ctx) => {
    const adlar = ["Sayı Söz", "Sayı Şüpheli", "Sayı Tedarikçi", "Sayı Ödedi", "Sayı Mesaj İstemiyor", "Sayı Telefonsuz", "Sayı Normal"];
    const [soz, sup, ted, odedi, istemiyor, telsiz, normal] = await Promise.all(adlar.map(ad => oh.cari(ad)));
    const hepsi = [soz, sup, ted, odedi, istemiyor, telsiz, normal];
    for (const c of hepsi) await oh.borc(c, 1000, { vade: "2026-09-15" });
    await oh.ac(hepsi);
    await ctx.drain();
    for (const c of hepsi) assert.equal(oh.giden(c).length, 1, `ön koşul: ${c.name} sabah aldı`);
    await oh.borc(soz, 10, { date: "2026-10-01", vade: "2026-10-02", soz: "2026-10-20" });
    await oh.supheli(sup, 400);
    await oh.tur(ted, "supplier");
    await oh.odeme(odedi, 1000);
    const duzenle = async (c, ek) => {
      const card = await oh.kart(c);
      await oh.must(`${c.name} düzenle`, ctx.api.put(`/api/workspace/accounts/${c.id}`, { name: card.name, phone: card.phone, type: card.type, registeredOn: card.registeredOn, ...ek }));
    };
    await duzenle(istemiyor, { waOptOut: true });
    await duzenle(telsiz, { phone: "" });
    const sayi = async (liste, ek = {}) => {
      const pv = await oh.onizle(liste, ek);
      return { sayi: pv.alreadySent.count, giden: pv.alreadySent.included, nedenler: Object.fromEntries(pv.people.map(p => [p.name.replace("Sayı ", ""), p.skip])), satir: pv.people.filter(p => p.sentBefore).map(p => p.name.replace("Sayı ", "")) };
    };
    const nedenler = { "Söz": SOZ, "Şüpheli": SUPHELI, "Tedarikçi": "Tedarikçi", "Ödedi": "Gecikmiş Borç Yok", "Mesaj İstemiyor": "WhatsApp Mesajı İstemiyor", "Telefonsuz": "Telefon yok" };
    assert.deepEqual(await sayi(hepsi), { sayi: 2, giden: 0, nedenler: { ...nedenler, Normal: "Daha Önce Gönderildi" }, satir: ["Telefonsuz", "Normal"] });
    assert.deepEqual(await sayi(hepsi, { sendAgain: true }), { sayi: 2, giden: 1, nedenler: { ...nedenler, Normal: "" }, satir: ["Telefonsuz", "Normal"] }, "Yine de Gönder: yalnız Normal'e gider");
    const elenen = Object.fromEntries(Object.entries(nedenler).filter(([ad]) => ad !== "Telefonsuz"));
    assert.deepEqual(await sayi([soz, sup, ted, odedi, istemiyor]), { sayi: 0, giden: 0, nedenler: elenen, satir: [] }, "seçilenlerin hepsi başka nedenle elendi: soru hiç çıkmaz");
    // "Yine de Ekle" ile elle eklenen kişi artık elenmez → sayıya girer (cevap ona da uygulanır).
    assert.deepEqual(await sayi([soz], { manual: [{ id: soz.id, labels: [SOZ] }] }), { sayi: 1, giden: 0, nedenler: { "Söz": "Daha Önce Gönderildi" }, satir: ["Söz"] });
  }));
'''
s = s.replace(isaret, yeni + isaret)
open(yol, 'w', encoding='utf-8').write(s)
print('eklendi')
