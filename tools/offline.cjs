'use strict';
// Embed the static resource index so every change gives the browser a new worker.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=fs.readdirSync(root,{recursive:true}).map(s=>s.split(path.sep).join('/')).sort()
.filter(s=>s!=='sw.js'&&!s.includes('-check.html')&&!s.startsWith('.')&&fs.statSync(path.join(root,s)).isFile());
let bytes=0;
const index=files.map(name=>{
 const data=fs.readFileSync(path.join(root,name));bytes+=data.length;
 return [name,hash(data)]
});
const source=fs.readFileSync(path.join(__dirname,'worker-template.js'),'utf8');
fs.writeFileSync(path.join(root,'sw.js'),"const inventory="+JSON.stringify({build:hash(JSON.stringify(index)+source).slice(0,16),bytes,index})+';\n'+source);
console.log(files.length+' offline files, '+bytes+' bytes');
