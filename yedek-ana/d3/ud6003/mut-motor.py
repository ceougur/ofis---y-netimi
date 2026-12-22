# mut-motor.py <kaynak ağaç> <mutant ağacı> <ad> — motorun kapsayan kart sınıfına tek hata enjekte eder
import sys
S,T,ad=sys.argv[1:4]
s=open(S+'/test/mutabakat/motor.mjs',encoding='utf-8').read()
def d(a,b):
    global s
    assert s.count(a)==1,(ad,s.count(a),a); s=s.replace(a,b)
if ad=='eski-genis-sinif':
    d(' || !((x.planSeqAt ?? Infinity) >= plan.order)','')
    d(' && original.rest > 0','')
    d('  return { left: room, shown: room !== own, problem: room === own || room === shown ?','  return { left: shown, shown: shown !== own, problem: true ?')
elif ad=='rest-yok': d(' && original.rest > 0','')
elif ad=='sira-yok': d(' || !((x.planSeqAt ?? Infinity) >= plan.order)','')
elif ad=='kendi-karti': d(' && !original.planId && original.rest',' && original.rest')
elif ad=='tarih-yok': d(' && original.date <= plan.registeredOn);\n  });\n}','); \n  });\n}')
elif ad=='kilit-yok': d('x.status !== "issued" || !x.lockKept || !((x.planSeqAt','x.status !== "issued" || !((x.planSeqAt')
elif ad=='sinif-taninmaz': d('  return { left: room, shown: room !== own,','  return { left: own, shown: false,')
elif ad=='denetimsiz': d('problem: room === own || room === shown ? "" :','problem: true ? "" :')
elif ad=='gorunen-kirpilmaz': d('own : Math.min(own, minor(totals.queueRemaining))','own : minor(totals.queueRemaining)')
elif ad!='yok': raise SystemExit('ad?')
open(T+'/test/mutabakat/motor.mjs','w',encoding='utf-8').write(s)
