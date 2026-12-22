# tek.sh <eski|yeni> <betik> <sn> <cikti>
B=/root/destek-ortam/dk-d1b
if [ "$1" = eski ]; then export ROOT=$B/eski; else export ROOT=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5d9c946418faf5e5; fi
export OUT=$B/cikti/$4.json; cd $B/betik && timeout -k 5 "$3" node --no-warnings "$2"; echo "$4 ($1) cikis $?"
