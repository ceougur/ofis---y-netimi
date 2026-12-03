"""kc35: muhasebe uretici.py'ye bakım 15 düşük oranlı Gider Ödemesi adımı (ayrı tohumlu rastgele kaynak; ana akışın rastgele sayılarını tüketmez)."""
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
def degis(eski, yeni):
    global s
    assert s.count(eski) == 1, eski
    s = s.replace(eski, yeni)
degis("""        self.r = random.Random(tohum)
""", """        self.r = random.Random(tohum)
        # bakım 15 (README İ15-1; kc35): Gider Ödemesi adımı AYRI tohumlu kaynaktan — ana akışın rastgele sayıları ve izlenen bakiyeleri değişmez
        self.r15 = random.Random(tohum * 1515 + 15)
""")
degis("""            for _ in range(self.r.choice(range(self.yogunluk + 2))):""",
"""            if self.r15.random() < 0.03:
                self.b15_gider_odemesi(t)
            for _ in range(self.r.choice(range(self.yogunluk + 2))):""")
degis("""    def gunler(self, bas, son):""",
"""    def b15_gider_odemesi(self, t):
        \"\"\"Bakım 15 (README İ15-1; S-PG-1 / S-PG-3): düşük oranlı, bağsız, havaleyle Gider Ödemesi — Tedarikçi ya da Diğer cari, Gider Türü listeden ya da türsüz.
        A (açık borca giden kısım) kâhinde ödeme anında ölçülür; üretici izlenen bakiyelere DOKUNMAZ (ana akış aynen).\"\"\"
        c = self.r15.choice(TEDARIKCI + ("D2",))
        tur = self.r15.choice(sorted(M.GIDER_ODEMESI_HESAP) + [None])
        o = {"cari": c, "yol": "havale", "banka": "B1", "tutar": self.r15.randrange(100000, 2000000, 100), "gider_odemesi": True}
        if tur is not None:
            o["gider_adi"] = tur
        self.ekle("odeme", t, id=self.id("GO"), **o)

    def gunler(self, bas, son):""")
open(p, "w", encoding="utf-8").write(s)
