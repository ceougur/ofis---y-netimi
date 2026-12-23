# İkinci devirde faturasız borcun yaşlandırma günü: şüpheli olmayan Borç Yaz (Z1), Şüpheliden Çıkar (Z2: hucre yok, kalıcı testin B4'ü)
import json
B=lambda t,gun,vade='':dict(c='C0',gun=gun,tur='borc',t=t,vade=vade)
print(json.dumps([B(900,'2026-06-08','2027-02-01')],separators=(',',':')))
