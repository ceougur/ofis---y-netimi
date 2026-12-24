import io
P='/root/destek-ortam/ana-yk/zemin-z4/test/c6on-bulgu1.test.mjs'
s=io.open(P,encoding='utf-8',newline='').read()
def d(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
d('diyordu, YANLIŞTI). KARAR METNİ','diyordu, YANLIŞTI).\n// KARAR METNİ')
d('await waitForFreeze(server);','await waitForFreeze(api);')
d("""'681: −300,00 TL'; dönem tutarı değişmez",""","""'681: −300,00 TL'",""")
io.open(P,'w',encoding='utf-8',newline='').write(s)
