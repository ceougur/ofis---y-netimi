# Ocak'ta (devirden önce) yazılmış şüpheli kayıt + faturaya bağlı tahsilat hücreleri; hucreler.py'nin yardımcılarıyla. Beklenen elle.
import importlib.util,json,sys
D='/root/destek-ortam/254-hazirlik/d1t2/'
sp=importlib.util.spec_from_file_location('h',D+'hucreler.py'); H=importlib.util.module_from_spec(sp); sp.loader.exec_module(H)
F,T,S,B,I,A=H.F,H.T,H.S,H.B,H.I,H.A; X,Y,taban=H.X,H.Y,H.taban
g2,g3,g4='2027-01-02','2027-01-03','2027-01-04'
h={}
h['J1']=(taban+[S(1,g3)],dict(bakiye=1000,s=1000,acik={'F0':400,'F1':600}))
h['J2']=(taban+[S(1,g3),T(300,g4,'F0')],dict(bakiye=700,s=700,acik={'F0':100,'F1':600}))
h['J3']=(taban+[S(1,g3),T(500,g4,'F0')],dict(bakiye=500,s=500,acik={'F1':500}))
h['J4']=(taban+[S(1,g3),T(300,g4)],dict(bakiye=700,s=700,acik={'F0':100,'F1':600}))
h['J5']=(taban+[T(100,g3,'F0'),S(1,g3)],dict(bakiye=900,s=None,acik={'F0':300,'F1':600}))
h['J6']=(taban+[T(100,g2,'F0'),S(1,g3)],dict(bakiye=900,s=900,acik={'F0':300,'F1':600}))
h['J7']=(taban+[T(100,g2,'F0'),S(1,g3),T(300,g4,'F0')],dict(bakiye=600,s=600,acik={'F1':600}))
h['J8']=(taban+[T(100,g2,'F0'),S(1,g3),T(500,g4,'F0')],dict(bakiye=400,s=400,acik={'F1':400}))
h['J9']=([X,S(1,g3),T(300,g4,'F0')],dict(bakiye=600,s=600,acik={'F0':600}))
h['J10']=([X,Y,S(1,g3),T(500,g4,'F0')],dict(bakiye=1000,s=1000,acik={'F0':400,'F1':600}))
h['J11']=(taban+[S(0.4,g3),T(300,g4,'F0')],dict(bakiye=700,s=100,acik={'F0':100,'F1':600}))
h['J12']=(taban+[S(0.4,g3),T(500,g4,'F0')],dict(bakiye=500,s=0,acik={'F1':500}))
h['J13']=(taban+[S(0.2,g3),T(500,g4,'F0')],dict(bakiye=500,s=0,acik={'F1':500}))
# devirden SONRA şüpheliye alma + bağlı tahsilat (devirli dosyada eski yılın faturası)
g8,g12,g14='2027-01-08','2027-01-12','2027-01-14'
h['R1']=([X,S(1,g8),T(300,g12,'F0')],dict(bakiye=600,s=600,acik={'F0':600}))
h['R2']=(taban+[S(1,g8),T(300,g12,'F0')],dict(bakiye=700,s=700,acik={'F0':100,'F1':600}))
h['R3']=(taban+[S(0.4,g8),T(300,g12,'F0')],dict(bakiye=700,s=100,acik={'F0':100,'F1':600}))
h['R4']=(taban+[S(1,g8),T(300,g12)],dict(bakiye=700,s=700,acik={'F0':100,'F1':600}))
h['R5']=(taban+[S(0.5,g8),T(200,g12,'F1')],dict(bakiye=800,s=None,acik=None))
h['R6']=([X,F('F1',600,'2027-01-02','2027-03-01'),S(1,g8),T(300,g12,'F1')],dict(bakiye=1200,s=1200,acik={'F0':900,'F1':300}))
if __name__=='__main__':
    if sys.argv[1]=='tsv':
        for ad in (sys.argv[2:] or h): print(ad+'\t'+json.dumps(h[ad][0],separators=(',',':')))
