const w=require('diceware-wordlist-en-eff'); const arr=Object.keys(w).sort().map(k=>w[k]);
if(arr.length!==7776) throw new Error('wordlist');
const fs = require('node:fs');
const file = 'src/words.js';
const source = '// EFF large wordlist (7,776 words), CC BY 3.0, Electronic Frontier Foundation\nexport default '+JSON.stringify(arr)+';\n';
// The local preview watches src. Do not trigger another build on every run.
if (!fs.existsSync(file) || fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n') !== source) fs.writeFileSync(file, source);
console.log('words', arr.length);
