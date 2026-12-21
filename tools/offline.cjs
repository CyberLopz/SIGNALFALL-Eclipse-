'use strict';
// Embed the static resource index so every change gives the browser a new worker.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(path.join(__dirname,'worker-template.js'),'utf8');
const files=fs.readdirSync(root,{recursive:true}).map(s=>s.split(path.sep).join('/')).sort()
.filter(s=>!['sw.js','version.js','version.json'].includes(s)&&!s.includes('-check.html')&&!s.startsWith('.')&&fs.statSync(path.join(root,s)).isFile());
let bytes=0;
const record=name=>{
 const data=fs.readFileSync(path.join(root,name));bytes+=data.length;
 return [name,hash(data)]
};
const index=files.map(record);
// version.js ships inside each build. version.json stays out of the offline inventory, so the
// game always reads it from the live site. The date only moves when the game's files do.
const live=path.join(root,'version.json'),build=hash(JSON.stringify(index)+source).slice(0,8);
let version;try{version=JSON.parse(fs.readFileSync(live,'utf8'))}catch{}
// Friend duels compare this fingerprint, so both players always run identical rules and cards.
const rules=hash(['engine.js','cards.js'].map(f=>hash(fs.readFileSync(path.join(root,f)))).join()).slice(0,8);
if(version?.build!==build||version.rules!==rules)version={build,date:new Date().toLocaleDateString('en-CA'),rules};
fs.writeFileSync(live,JSON.stringify(version)+'\n');
fs.writeFileSync(path.join(root,'version.js'),'window.SF_VERSION='+JSON.stringify(version)+';\n');
index.push(record('version.js'));
fs.writeFileSync(path.join(root,'sw.js'),"const inventory="+JSON.stringify({build:hash(JSON.stringify(index)+source).slice(0,16),bytes,index})+';\n'+source);
console.log(index.length+' offline files, '+bytes+' bytes, version '+version.date+' '+build.slice(0,4));
