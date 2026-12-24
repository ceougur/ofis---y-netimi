# birleşimde eksik içe aktarma: iki ebeveynin içe aktardığı, birleşimde kullanılan ama içe aktarılmayan / tanımlanmayan ad
import re, subprocess, sys
def git(*a): return subprocess.run(["git",*a],capture_output=True,text=True).stdout
ebeveyn=git("rev-list","--parents","-n","1","HEAD").split()[1:]
dosyalar=[f for f in git("diff","--name-only",ebeveyn[0],"HEAD").split() if f.endswith(".mjs")]
def adlar(s): return {x.strip().split(" as ")[-1].strip() for m in re.finditer(r'^import \{([^}]*)\} from',s,re.M) for x in m.group(1).split(",") if x.strip()}
for f in dosyalar:
    try: s=open(f,encoding="utf-8").read()
    except FileNotFoundError: continue
    var=adlar(s)
    for e in ebeveyn:
        for ad in adlar(git("show",f"{e}:{f}"))-var:
            if re.search(r'(?<![\w.$])'+re.escape(ad)+r'\b',re.sub(r'//.*','',s)) and not re.search(r'(function|const|let|class)\s+'+re.escape(ad)+r'\b',s): print(f,"EKSİK",ad)
print(len(dosyalar),"dosya bakıldı")
