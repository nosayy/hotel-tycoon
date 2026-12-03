const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const folders = ['js', 'tests', 'tests/e2e', 'tests/helpers', 'scripts'];
let checked = 0;
for(const folder of folders){
  for(const name of fs.readdirSync(path.join(root, folder))){
    if(!/\.(js|cjs)$/.test(name)) continue;
    const relative = path.join(folder, name);
    new vm.Script(fs.readFileSync(path.join(root, relative), 'utf8'), {filename:relative});
    checked++;
  }
}
new vm.Script(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{filename:'sw.js'});
for(const name of ['package.json','package-lock.json','manifest.json']) JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
console.log(`Syntax OK: ${checked+1} JavaScript files and 3 JSON files.`);
