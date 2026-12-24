# O1 (dk-son-1): Sıra No'su değişen kart yazısı değişmiş sayılır; kapatılmış kart kendi nedeniyle söylenir. Kök: çalışma klasörü.
def oku(p): return open(p,encoding='utf-8',newline='').read()
def yaz(p,s): open(p,'w',encoding='utf-8',newline='').write(s)
def d(p,e,y,n=1):
    s=oku(p); assert s.count(e)==n,(p,s.count(e),e[:110]); yaz(p,s.replace(e,y))
R='server/lib/devir/renew.mjs'
d(R,'''const CARD_TEXT = Object.freeze(["name", "note", "phone", "group_id", "subgroup_id"]);''','''const CARD_TEXT = Object.freeze(["name", "note", "phone", "ref_no", "group_id", "subgroup_id"]);
const CARD_CLOSE = Object.freeze(["status", "closed_at", "close_rule"]);''')
d(R,'''    const ayni = same(CARD_TEXT);
    out.set(card.id, { ayni, yazisi: ayni && !same([]), oturumda: touched.has(card.id) });''','''    const ayni = same(CARD_TEXT);
    const kapandi = !ayni && live.plans[0]?.status === "closed" && same([...CARD_TEXT, ...CARD_CLOSE]);
    out.set(card.id, { ayni, yazisi: ayni && !same([]), kapandi, oturumda: touched.has(card.id) });''')
d(R,'''yazisi — yalnız yazısı (CARD_TEXT) değişmiş; oturumda —''','''yazisi — yalnız yazısı (CARD_TEXT) değişmiş; kapandi — yalnız kapatılmış; oturumda —''')
d(R,'''  for (const [id, { ayni, yazisi, oturumda }] of grown) {''','''  for (const [id, { ayni, yazisi, kapandi, oturumda }] of grown) {''')
d(R,'''neden: "yeni-yilda-degismis", ...store.get(''','''neden: "yeni-yilda-degismis", kapandi, ...store.get(''')
I='server/lib/devir/iletiler.mjs'
s=oku(I); i=s.index('  "kart-yeni-yilda-kaldi": ({ kartlar = [], adet = 0 } = {}) => ({'); j=s.index('  }),\n',i)+len('  }),\n')
s=s[:i]+'''  "kart-yeni-yilda-kaldi": ({ kartlar = [], adet = 0 } = {}) => {
    const adlar = rows => rows.map(row => `“${row.ad}”${row.cari ? ` (${row.cari})` : ""}`).join(", ");
    const [degisen, kapanan] = [kartlar.filter(row => !row.kapandi), kartlar.filter(row => row.kapandi)];
    return {
      seviye: "uyarir",
      baslik: "Taksit Kartı Yeni Yıldaki Hâliyle Kaldı",
      neOldu: [
        degisen.length ? `${adlar(degisen)}: taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı` : "",
        kapanan.length ? `${adlar(kapanan)}: kartı yeni yılda kapattığınız için Devri Yenile karta dokunmadı` : "",
        adet > kartlar.length ? `ayrıca ${countText(adet - kartlar.length)} kart daha` : "",
      ].filter(Boolean).join("; "),
      neden: `Kartın faturasına yazılan iade yeni yılda iptal edilmiş; ${degisen.length ? "kart iadeden önceki tutarına dönseydi sizin verdiğiniz taksitler silinirdi" : "kapatılmış kart kendiliğinden açılmaz ve tutarı değişmez"}`,
      neYapmali: [
        ...(degisen.length ? ["Kartı açıp toplamını faturanın tutarıyla karşılaştırın; eksikse taksit ekleyin"] : []),
        ...(kapanan.length ? ["Kapattığınız kart öyle kalacaksa bir şey yapmayın; borç cari hesabında durur"] : []),
      ],
      nereye: DEVIR_TARGETS.taksitler,
      guvence: "Yenileme tamamlandı; carinin bakiyesi doğru",
    };
  },
'''+s[j:]
yaz(I,s)
T='test/devir-goz-255.test.mjs'
d(T,'''  G5: { adim: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)] },''','''  // G3'ün aynısı; yeni yılda yalnız Sıra No'su değişti (G14) ya da kart kapatıldı (G15).
  G14: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), elle("09.01", async (p, o) => {
    const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("Sıra No", p.api.put(p.w(`plans/${o.k[0]}`), { name: k.name, refNo: "OCAK-14", note: k.note || "", groupId: k.groupId || "" }));
  })] },
  G15: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), kartiKapat("09.01", 0)] },
  G5: { adim: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)] },''')
d(T,'''iade, karsiliksiz, kart, karttan, kos,''','''iade, karsiliksiz, kart, kartiKapat, karttan, kos,''')
d(T,'''            ek.G13 = await pencere(p, O.G13);''','''            ek.G13 = await pencere(p, O.G13);
            ek.G14 = await pencere(p, O.G14);
            ek.G15 = await pencere(p, O.G15);''')
d(T,'''    assert.equal(r.devirli.ek.kalanKart.length, 1);
    assert.match(r.devirli.ek.kalanKart[0], /^“[^”]+” \\(Cari G3B\\): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı/);''','''    assert.equal(r.devirli.ek.kalanKart.length, 1);
    // G14 (yalnız Sıra No) listede yok; kapatılan kart kendi nedeniyle söylenir.
    assert.match(r.devirli.ek.kalanKart[0], /^“[^”]+” \\(Cari G3B\\): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı; “[^”]+” \\(Cari G15\\): kartı yeni yılda kapattığınız için Devri Yenile karta dokunmadı\\.$/);
    assert.equal(r.devirli.ek.G14.toplam, 600, "Sıra No'su değişen kart tutarına döner");
    assert.equal(r.devirli.ek.G15.toplam, 400, "kapatılmış kart olduğu gibi kalır");''')
print('O1 yazıldı')
