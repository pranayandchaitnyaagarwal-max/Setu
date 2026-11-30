const fs = require('fs');
const s = fs.readFileSync('src/lib/_t_missing.js', 'utf8');
const re = /: ('[^']*'|"[^"]*")/g;
let m, values = [];
while ((m = re.exec(s))) values.push(m[1]);
const empties = values.filter(v => v === "''" || v === '""');
console.log('total matching values in _t_missing:', values.length, 'empty:', empties.length);

// Also count keys in en that use double quotes vs single
const enSrc = fs.readFileSync('src/lib/_t_en.js', 'utf8');
const enKeys = [...enSrc.matchAll(/(?:^|\n)\s{2}([A-Za-z0-9_'\"]+):\s/g)].map(m => m[1].replace(/['"]/g, ''));
console.log('en keys found:', enKeys.length, 'unique:', new Set(enKeys).size);

// Check _t_en.js for templated values with {n} vs single quotes escaping
const tpl = [...enSrc.matchAll(/: ('[^']*\{n\}[^']*')/g)].map(m => m[1]);
console.log('en template keys with {n}:', tpl.length, '->', tpl.slice(0, 10).join(' | '));