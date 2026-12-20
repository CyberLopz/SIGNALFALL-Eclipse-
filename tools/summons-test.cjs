'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../dist/cards.js');
const SFEngine=require('../dist/engine.js'),profile=require('../dist/lobby/profile.js');
const code=name=>fs.readFileSync('dist/'+name+'.js','utf8'),arena=code('arena');
const cut=(from,to)=>arena.slice(arena.indexOf(from),arena.indexOf(to,arena.indexOf(from)));
const source=[code('legends'),code('summons'),'const'+cut(' D=Object.fromEntries','const icons='),cut('let game, B','let prefs='),cut('const enemy=','function tools()'),cut('const persist=','let toastTimer'),cut('function seatField','// Keep both sides'),
 `({Summons,legends,run(n,i,seat){
   const action=Summons.setup(n,i),out=game.dispatch(i,action);
   if(!out.ok)throw Error(out.error+' for '+n);
   const deploy=out.events.find(e=>e.type==='deploy');seatField(B.sides[i],seat,deploy.uid);
   persist();write('preferences',{});return B.sides[i].field[0]
 }})`].join('\n');
const writes=[];
const {Summons,legends,run}=vm.runInNewContext(source,{SFEngine,SF_CARDS,SF_SECRET,SF_DECKS,URLSearchParams,location:{search:'?summons'},career:false,localStorage:{setItem:(...args)=>writes.push(args)}});
const voiceCheck=vm.runInNewContext(code('summons')+';Summons.gallery.map(s=>s.n)',{URLSearchParams,location:{search:'?summons=voices'}});
assert.deepEqual(Array.from(voiceCheck.slice(0,2)),[135,153]);
assert.equal(new Set(voiceCheck).size,Summons.profiles.length);
assert.deepEqual(Summons.profiles,Summons.gallery);
const inspect=path=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path])).streams;
const roster=[...SF_CARDS,SF_SECRET].filter(d=>d.r==='L');
assert.equal(Summons.profiles.length,roster.length);
assert.equal(new Set(Summons.profiles.map(s=>s.kind)).size,roster.length);
const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??((...args)=>args.forEach(v=>{if(typeof v==='number')assert(Number.isFinite(v))}))});
for(const {n,name,voiceClip} of roster){
 const p=Summons.byId[n];
 assert.equal(p.title.replace('|',' ').toUpperCase(),name);
 assert(legends[n][0].length);assert(Summons.length('quick',n)<Summons.length('full',n));
 for(const path of ['audio/summon-'+n+'.mp3','art/'+n+'.mp4','art/'+n+'.webp'])assert(fs.statSync('dist/'+path).size>10000);
 if(voiceClip){
  const [take]=inspect('dist/audio/'+voiceClip+'.mp3');
  assert.equal(take.channels,1);
  assert(+take.duration*1000<=Summons.length('quick',n),name+' extends past the quick entrance');
  assert(+take.duration*1000+520<=Summons.length('full',n),name+' extends past the full entrance');
 }
 const streams=inspect('dist/art/summons/'+n+'.mp4'),clip=streams[0];
 assert.equal(streams.length,1);
 assert.equal(clip.codec_name,'h264');
 assert(clip.width>=540 && clip.height>=1080 && +clip.duration>=3.4);
 const [num,den]=clip.avg_frame_rate.split('/').map(Number);
 assert(num/den>=23.9);
 for(const t of [.15,.67,1.6,2.1,3])Summons.signature(ctx,p,t);
 for(const k of [.05,.6,.72,.88,.99]){
  Summons.procession(ctx,p,k,[628,151],[415,279],360);
  Summons.land(ctx,n,k,78)
 }
 for(const actor of [0,1])for(const seat of [0,1,2]){
  const c=run(n,actor,seat);assert.equal(c.n,n);assert.equal(c.seat,seat)
 }
}
assert.equal(writes.length,0);
const saved=profile.fresh();
for(const value of ['full','quick','off']){
 saved.settings.summons=value;
 assert.equal(profile.migrate(saved).settings.summons,value)
}
delete saved.settings.summons;saved.settings.cine=false;
assert.equal(profile.migrate(saved).settings.summons,'off');
console.log('Verified all 19 presentations and audio files, 114 preview plays, no save writes, and legacy and current settings.');
