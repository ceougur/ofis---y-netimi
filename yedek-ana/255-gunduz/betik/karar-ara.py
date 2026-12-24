# karar-ara.py <etiket> <kelime1&kelime2[|…]> … — karar kayıtlarında (iş listeleri C/D, arşiv, planlar) arar; satırdan kelimelerin çevresini yazar
import sys,re,glob,io
kok="/home/user/ofis---y-netimi/"
F=[kok+"docs/GECMIS-KARARLAR.md"]+sorted(glob.glob(kok+"docs/2.*IS-LISTESI.md"))+sorted(glob.glob(kok+"docs/devir/2.5.*IS-LISTESI.md"))+[kok+"docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md",kok+"docs/erp/BILANCO.md",kok+"docs/devir/DEVIR-PLANI.md",kok+"docs/BANKA-MODULU-PLAN.md",kok+"docs/devir/2.5.3-DEVAM/mmi-rapor.md",kok+"docs/devir/2.5.2-DEVAM/pg-tasarim.md"]
gen=int(sys.argv[1]); en=int(sys.argv[2])
for q in sys.argv[3:]:
    ks=[k.casefold() for k in q.split("&")]
    print("=== ",q); n=0
    for f in F:
        try: L=io.open(f,encoding="utf-8").read().split("\n")
        except FileNotFoundError: continue
        for i,l in enumerate(L,1):
            c=l.casefold()
            if all(k in c for k in ks):
                if not re.search(r"KARAR|YANIT|= [ABC]|AYNEN|S-|SK-|BM-|S\d{2}",l): continue
                n+=1
                if n>en: continue
                p=c.index(ks[0]); a=max(0,p-gen); b=min(len(l),p+gen)
                m=re.search(r"\b(BM-[A-Z0-9-]+|S-[A-Z0-9]+-[A-Z0-9-]+|SK-\d+|S\d{2,3})\b",l)
                print(f"  {f.split('/')[-1]}:{i} [{m.group(0) if m else ''}] …{l[a:b]}…")
    print("  toplam",n)
