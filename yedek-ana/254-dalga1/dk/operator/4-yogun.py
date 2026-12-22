# 4-takvim.py'nin aynısı, uzun süren tek uyarı dizileri eklenmiş (older / çoklu grup yoğun).
import sys
src = open("/root/destek-ortam/dk-operator/betik/4-takvim.py").read()
ek = '''    if k%2:
        bas=now-timedelta(days=r.randint(55,75)); a=r.randint(1,9)
        for j in range(r.randint(5,60)):
            t=bas+timedelta(days=j*a,seconds=r.randint(-40000,40000))
            if t<=now: ev.append((t,{"id":100+j,"at":iso(t),"type":r.choice(["license.stop_sent"]*9+["license.rejected"]),"machine":"a","licenseId":"L1","detail":{}}))
'''
hedef = "    ev.sort(key"
assert src.count(hedef) == 1
exec(compile(src.replace(hedef, ek + hedef), "yogun", "exec"))
