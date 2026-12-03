# BKT-2 F2 (b) 'bağlantı koptu' kırmızısının zorla üretimi (ders 20) ve test düzeltmesinin denenmesi.
# Kullanım: python3 -I zorla.py <ağaç>   → <ağaç>/test/e2e/ altına üç kopya yazar:
#   zz-canli-z1.mjs : ÖZGÜN ölçüm + ZORLANMIŞ ön koşul (taban anlık görüntüsünden sonra bir yenileme isteği yola çıkar, hemen ağ kesilir) → beklenen KIRMIZI
#   zz-canli-z2.mjs : DÜZELTİLMİŞ ölçüm (ağ kesildikten sonra bir bağlantı ömrü beklenir, taban ondan sonra alınır) + aynı zorlanmış ön koşul → beklenen YEŞİL
#   zz-canli-z3.mjs : DÜZELTİLMİŞ ölçüm, ön koşul zorlanmadan (asıl testin yeni hâli) → beklenen YEŞİL
import sys
agac = sys.argv[1]
kay = agac + '/test/e2e/senaryo-bkt2-canli-252.mjs'
s = open(kay, encoding='utf-8').read()
ESKI = """  const beforeOff = await counters();
  await context.setOffline(true);
  // Açık akış ağ kesilince hemen düşmeyebilir; ömrü (3 sn) dolunca planlı yenileme ağsız kurulamaz → bağlantı gerçekten kopar. Kanıt: 3 sn ömürle 8 sn'de en az iki
  // yenileme olurdu; ağsızken hiç hello gelmez.
  await pause(8000);
"""
assert s.count(ESKI) == 1, 'ölçüm bölümü bulunamadı'
ZORLA = """  const beforeOff = await counters();
  await page.waitForEvent("request", r => r.url().includes("/api/events"), { timeout: 15000 });
  await context.setOffline(true);
  console.log("    ZORLA: taban alındıktan sonra yenileme isteği yola çıktı, ağ hemen kesildi");
  await pause(8000);
"""
DUZ = """  await context.setOffline(true);
  // Ağ kesilmeden ÖNCE yola çıkmış bir planlı yenileme kesilmeden sonra tamamlanabilir (hello gelir); bu, ağsızken kurulan bağlantı değildir.
  // Taban bir bağlantı ömrü (+ pay) SONRA alınır; ondan sonraki 8 sn'de (3 sn ömürle en az iki yenileme olurdu) ağsızken hiç hello gelmez.
  await pause(LIFE_MS + 1000);
  const beforeOff = await counters();
  await pause(8000);
"""
DUZ_ZORLA = """  await page.waitForEvent("request", r => r.url().includes("/api/events"), { timeout: 15000 });
""" + DUZ.replace("  await context.setOffline(true);\n", "  await context.setOffline(true);\n  console.log(\"    ZORLA: yenileme isteği yola çıktı, ağ hemen kesildi\");\n", 1)
for ad, yeni in (('z1', ZORLA), ('z2', DUZ_ZORLA), ('z3', DUZ)):
    t = s.replace(ESKI, yeni).replace('test/e2e/artifacts/senaryo-bkt2-canli-252', 'test/e2e/artifacts/zz-canli-' + ad)
    open(agac + '/test/e2e/zz-canli-' + ad + '.mjs', 'w', encoding='utf-8').write(t)
    print('yazıldı', ad)
