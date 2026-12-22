import sys
p=sys.argv[1]+"/server/lib/obligation-queue.mjs"; s=open(p,encoding="utf-8").read()
a="    let capped = prepaid;\n"; assert s.count(a)==1
s=s.replace(a,"    let capped = trimless(prepaid);\n")
b="function runQueue(input, mode, pieces) {"; assert s.count(b)==1
s=s.replace(b,"""// D5 prototipi: sınırlı geçiş sınırsız geçişin KIRPMASINI devralmaz (avans ölçümü korunur).
const trimless = prepaid => {
  const out = new Map([...(prepaid || new Map())].filter(([, value]) => value.advance > 0).map(([key, value]) => [key, { advance: value.advance, trim: 0 }]));
  return out.size ? out : null;
};
"""+b)
open(p,"w",encoding="utf-8").write(s)
