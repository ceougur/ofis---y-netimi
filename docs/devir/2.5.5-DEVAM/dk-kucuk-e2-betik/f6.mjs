import { execFileSync } from "node:child_process";
const [Y,E,V]=[process.argv[2],process.argv[3],process.argv[4]];
const y=await import(`${Y}/test/fixtures/numara-okuyucular.mjs`), e=await import(`${E}/test/fixtures/numara-okuyucular.mjs`);
const v=V?await import(`${V}/test/fixtures/numara-okuyucular.mjs`):null;
const oku=m=>s=>[m.kartNumaralari(s).join(","),m.pencereNumaralari(s).join(","),m.kutuNumarasi(s),m.sunucuNumarasi(s)];
const oy=oku(y),oe=oku(e),ov=v?oku(v):null;
const kod=["90","49","44","39","39 ","390","393","378","379","225","242","33","7","1","34","994","48","380"];
const pre=["+","00","+ ","+(","00(","(+","+  ","Tel: +","Cep +"], ara=["",")"," ",") ","  ","\u00a0","-",".","\n"], sif=["(0)","( 0 )","(0 )","0","(06)","(0) (0)","((0))","(0)0","[0]",""], sonek=["6 1234 5678","1512 3456789","500 111 22 33","612 34 56 78","347 1234567","7 12 34 56 78"];
let n=0; const fark=[],uc=new Map(),yv=new Map();
for(const p of pre)for(const k of kod)for(const a of ara)for(const s of sif)for(const b of ["",""," ","-"].slice(1))for(const t of sonek){
 const x=p+k+a+s+b+t; n++; const A=oy(x),B=oe(x);
 if(A.join("|")!==B.join("|"))fark.push([x,B,A]);
 const set=new Set(A.filter(Boolean)); if(s==="(0)"&&(set.size>1||A.some(q=>!q))){const g=`${JSON.stringify(p)} k=${k==="39"||k==="39 "?"39":"öbür"} ara=${JSON.stringify(a)} [${A.map(q=>q?1:0)}] ayrı=${set.size}`; uc.set(g,[(uc.get(g)?.[0]||0)+1,x,A]);}
 if(ov){const C=ov(x);for(let i=0;i<4;i++)if(C[i]&&C[i]!==A[i]&&!(s==="(0)"))yv.set(`${s}|${i}`,[(yv.get(`${s}|${i}`)?.[0]||0)+1,x,C[i],A[i]]);}
}
console.log("yazılış",n,"eski↔yeni farklı",fark.length,"39 dışı farklı",fark.filter(f=>!/39/.test(f[0].slice(0,9))).length);
for(const f of fark.filter((_,i)=>i%Math.ceil(fark.length/14)===0))console.log(JSON.stringify(f));
console.log("okuyucular ayrışan (0):",uc.size);for(const [g,[c,x,A]] of [...uc].slice(0,45))console.log(c,g,JSON.stringify(x),JSON.stringify(A));
console.log("2.5.4→yeni, (0) dışı:",JSON.stringify([...yv]));
for(const s of ["+225 (0)7 12 34 56 78","+242 (0)6 612 3456","+378 (0)549 123456","+379 (0)6 698 12345","+39(0)6 1234 5678","+39 (0) 347 1234567"])console.log(s,"2.5.4",ov?JSON.stringify(ov(s)):"","onceki",JSON.stringify(oe(s)),"yeni",JSON.stringify(oy(s)));
