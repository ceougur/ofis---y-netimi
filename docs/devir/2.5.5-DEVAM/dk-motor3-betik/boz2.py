f='server/routes/plans.mjs'; s=open(f,encoding='utf8').read()
a='    if (closed === false && process.env.DK_BOZ === "e") excess'
assert s.count(a)==1
B='process.env.DK_BOZ'
s=s.replace(a,f'''    if (closed === false && covering.length > 1 && excess > 0.005) {{
      if ({B} === "j") excess = roundMoney(excess + 0.01);
      if ({B} === "k") excess = roundMoney(excess * 1.5);
      if ({B} === "l") excess = roundMoney(excess * 0.9);
      if ({B} === "m") excess = roundMoney(excess * 1.05);
    }}
'''+a)
a='for (const planId of coverIds) {'
assert s.count(a)==1
s=s.replace(a,f'for (const planId of {B} === "s" ? [] : coverIds) {{')
open(f,'w',encoding='utf8').write(s)
