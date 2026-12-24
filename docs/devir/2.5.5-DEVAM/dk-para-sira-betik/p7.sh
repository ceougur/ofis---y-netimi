Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-af99ec42e7037c20b; E=/root/destek-ortam/dk-para-sira/eski
for a in "$@"; do AGAC=$Y node p7.mjs g-$a.json 0 p7-$a-ni.json; AGAC=$Y node p7.mjs g-$a.json 1 p7-$a-nd.json; AGAC=$E node p7.mjs g-$a.json 1 p7-$a-od.json; done 2>&1 | grep -v -i "warning\|trace-w"
