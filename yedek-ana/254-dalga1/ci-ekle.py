import io, json, re
K = "/root/destek-ortam/ana-yk/dalga1b-254/"
YENI = ["senaryo-ekran-254", "senaryo-sutun-sirasi-254", "senaryo-wa-resim-254", "senaryo-devir-254", "senaryo-kilit-bekleme-254", "senaryo-devirwa-254"]
def oku(y): return io.open(K + y, encoding="utf-8", newline="").read()
def yaz(y, s): io.open(K + y, "w", encoding="utf-8", newline="").write(s)
def tek(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:120]); return s.replace(a, b)
p = oku("package.json")
a = '    "test:senaryo-msux-253": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-msux-253.mjs",\n'
p = tek(p, a, a + "".join(f'    "test:{y}": "node --disable-warning=ExperimentalWarning test/e2e/{y}.mjs",\n' for y in YENI)); json.loads(p); yaz("package.json", p)
c = oku(".github/workflows/ci.yml")
a = "      - run: node tools/kanit.mjs kos e2e-senaryo-msux-253 npm run test:senaryo-msux-253\n"
c = tek(c, a, a + "      # 2.5.4 ilk dalga: iki kart + Görevler (EK), sütun sırası + Kayıt Adı (MI-1, MI-3), seçilen resimler WhatsApp'a (MI-2), devir ekranı / Dönem Kilidi beklemesi (D3, D6), devirde WhatsApp gönderimi durur (S-C5C-9)\n" + "".join(f"      - run: node tools/kanit.mjs kos e2e-{y} npm run test:{y}\n" for y in YENI))
l = re.findall(r"--beklenen \S+", c); assert len(l) == 1, len(l)
assert "e2e-senaryo-msux-253" in l[0].split(" ")[1].split(","), "beklenen listesinde yok"
c = c.replace(l[0], l[0] + "".join(f",e2e-{y}" for y in YENI)); yaz(".github/workflows/ci.yml", c)
r = oku(".github/workflows/release.yml")
a = "      - run: npm run test:senaryo-msux-253\n"
r = tek(r, a, a + "".join(f"      - run: npm run test:{y}\n" for y in YENI)); yaz(".github/workflows/release.yml", r)
