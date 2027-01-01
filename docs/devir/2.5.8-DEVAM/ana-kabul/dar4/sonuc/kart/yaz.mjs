import { uret } from "./gen.mjs"; console.log(JSON.stringify(uret(+process.argv[2], JSON.parse(process.argv[3] || "{}"))));
