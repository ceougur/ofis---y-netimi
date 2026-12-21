import json,sys
def load(p):
    t=open(p).read(); i=t.index('{\n'); j=t.rindex('\n}')+2
    return json.loads(t[i:j])
