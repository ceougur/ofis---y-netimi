import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
T = R + "test/d1-supheli-fatura-devir-254.test.mjs"
s = io.open(T, encoding="utf-8", newline="").read()
a = """          const red = await yenileDene(side.api, company);
          assert.deepEqual([red.status, red.data.code], [409, "yenile:sema-farki"]);
"""
b = """          const red = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
          assert.deepEqual([red.status, red.data.code], [409, "yenile:sema-farki"], JSON.stringify(red.data).slice(0, 400));
"""
assert s.count(a) == 1
s = s.replace(a, b)
io.open(T, "w", encoding="utf-8", newline="").write(s)
# koşu betikleri: git ağacında (taslak) test o ağaçtadır; yalnız git'siz deneme kopyasına para254'ten kopyalanır
for p, a, b in [
  ("/root/destek-ortam/ana-yedek/yedek-ana/254-dalga1/para/deneme/d1-test-kos.sh", 'if [ "$K" != "$P" ]; then', 'if [ "$K" != "$P" ] && [ ! -e "$K/.git" ]; then'),
  ("/root/destek-ortam/ana-yk/para254-tmp/d1/tek.sh", '[ "$K" != "$P" ] && for', '[ "$K" != "$P" ] && [ ! -e "$K/.git" ] && for'),
]:
    s = io.open(p, encoding="utf-8").read(); assert s.count(a) == 1, p
    io.open(p, "w", encoding="utf-8").write(s.replace(a, b))
