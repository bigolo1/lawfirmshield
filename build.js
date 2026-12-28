const fs = require('node:fs');
const path = require('node:path');
const output = path.join(__dirname, 'dist');
fs.rmSync(output, {recursive:true, force:true});
for (const file of ['index.html','shield.css','consult.js','contact/index.html','robots.txt','sitemap.xml','assets']) {
  fs.cpSync(path.join(__dirname, 'public', file), path.join(output, file), {recursive:true});
}
