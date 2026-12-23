import { spawnSync } from "node:child_process";
const s = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "test/mobil-ozet-247.test.mjs"], { cwd: process.env.KOK, encoding: "utf8", maxBuffer: 1 << 28 });
console.log((s.stdout + s.stderr).split("\n").filter(x => /^#|not ok|error|Error|at file/.test(x)).join("\n").slice(-3500)); console.log("çıkış", s.status);
