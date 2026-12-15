'use strict';
// Run from repository root with @napi-rs/canvas and sharp. No image processing in the client.
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas'),sharp=require('sharp');
const Covers=require('../dist/lobby/covers.js');
const TAU=Math.PI*2;
GlobalFonts.registerFromPath('dist/BarlowCondensed_700Bold.ttf','Bar');
GlobalFonts.registerFromPath('dist/SpaceGrotesk_700Bold.ttf','Space');
const themes={
 e1:{x:58,end:574,lit:'#ffca60',lo:'#a5601f',ink:'#25150c',bevel:'#fff4b5',gem:'#ffa12a'},
 ft:{x:623,end:1139,lit:'#ff65b8',lo:'#a41964',ink:'#300b27',bevel:'#ffe9a8',gem:'#ff1c85'},
 rw:{x:1176,end:1694,lit:'#68ffef',lo:'#396b8b',ink:'#002330',bevel:'#e4faff',gem:'#1deaea'}
};
// Horizontal focus, top margin and zoom of the print within the foil window.
const shots={
 37:[.49,.18,1.05],61:[.53,0,1.19],13:[.49,.072,1.28],85:[.485,.055,1.26],15:[.51,.035,1.19],
 125:[.47,.235,1.13],128:[.54,.064,1.14],134:[.51,.025,1.13],133:[.515,.094,1.32],124:[.48,.082,1.04],
 153:[.486,0,1.06],137:[.506,0,1.34],135:[.508,0,1.16],141:[.52,0,1.21],148:[.5,0,1.32]
};
async function print(stock,key,i){
 const cv=createCanvas(1280,2112),c=cv.getContext('2d');c.scale(2,2);
 const scheme=themes[key],{x,end,lit,lo,bevel,ink,gem}=scheme;
 const {ids,title}=Covers.series[key],id=ids[i],pic=await loadImage('dist/art/'+id+'.webp');
 const [seal,color,path]=Covers.seals[i],rw=key==='rw',ft=key==='ft';
 c.drawImage(stock,x,8,end-x,877,0,0,640,1056);
 const grad=(x,y,u,v,stops)=>{
  const g=c.createLinearGradient(x,y,u,v);for(const [j,s] of stops.entries())g.addColorStop(Array.isArray(s)?s[0]:j/(stops.length-1),Array.isArray(s)?s[1]:s);return g
 };
 function line(points,style,w=1){
  c.beginPath();for(const [j,p] of points.entries())j?c.lineTo(...p):c.moveTo(...p);
  c.strokeStyle=style;c.lineWidth=w;c.stroke()
 }
 function glow(x,y,r,col,ys=1){
  c.save();c.translate(x,y);c.scale(1,ys);
  const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
 }
 function poly(coords,style){
  c.beginPath();coords.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=style;c.fill()
 }
 function circle(r,fill,border,w=1){
  c.beginPath();c.arc(0,0,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke()}
 }
 const alloy=grad(60,0,580,0,[lo,bevel,lit,'#fff',lo,bevel,lit,bevel,lo]);
 // An elliptical ink fade preserves the seam folds, foil reflections and embossed frame.
 const face=createCanvas(1280,2112),f=face.getContext('2d');f.scale(2,2);
 const [cx,top,zoom]=shots[id],w=535*zoom,h=w*pic.height/pic.width;
 const start=id>=135?242:176;
 f.filter='saturate(1.28) brightness(1.24) contrast(1.06)';
 f.drawImage(pic,320-cx*w,start-h*top,w,h);f.filter='none';
 f.globalCompositeOperation='destination-in';
 f.fillStyle=grad(0,start,0,888,['#0000',[.125,'#000'],[.56,'#000'],[.74,'#000d'],[.91,'#0004'],'#0000']);f.fillRect(0,0,640,1056);
 f.fillStyle=grad(0,0,640,0,['#0000',[.065,'#0000'],[.19,'#000'],[.81,'#000'],[.935,'#0000'],'#0000']);f.fillRect(0,0,640,1056);
 c.save();c.globalCompositeOperation='screen';c.drawImage(face,0,0,640,1056);
 c.restore();
 c.save();c.globalCompositeOperation='source-atop';
 // The imprint spans the metallic rails but leaves the two folded crimps untouched.
 glow(320,221,298,'#030713d9',.32);
 c.globalCompositeOperation='screen';
 glow(320,280,260,gem+'40',.44);
 let state=id;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
 for(let k=0;k<136;k++){
  const side=k%2?-1:1,a=rand(),x=320+side*(93+rand()*147),y=306+rand()*439;
  c.fillStyle=k%3?lit+'a7':'#fbffff99';c.fillRect(x,y,rw?a*8:a*3,rw?1.7:a*3);
  if(k%12===0){glow(x,y,13,lit+'a0');glow(x,y,25,'#fff8d8aa',.05)}
 }
 c.restore();
 function words(s,y,font,size,width,space,style,skew=0,stroke=0){
  c.save();c.font=size+'px '+font;c.textAlign='left';c.textBaseline='alphabetic';
  const widths=[...s].map(h=>c.measureText(h).width+space),sum=widths.reduce((t,l)=>t+l,0)-space;
  const sc=width/sum;c.translate(320,y);c.transform(sc,0,skew,1,-skew*size*.35,0);
  function draw(y,fill,lw=0){
   let x=-sum/2;
   c.fillStyle=fill;c.strokeStyle=fill;c.lineWidth=lw;c.lineJoin='round';
   for(const [j,h] of [...s].entries()){if(lw)c.strokeText(h,x,y);else c.fillText(h,x,y);x+=widths[j]}
  }
  if(stroke){
   c.save();c.shadowBlur=16;c.shadowOffsetY=8;c.shadowColor='#000';draw(3,'#030516',stroke*2);c.restore();
   draw(3,'#100c1a',stroke);draw(1,bevel,stroke*.48);draw(2,lo)
  }
  draw(0,style);c.restore()
 }
 // Embossed logo above the character window. Top 12.5% is the tear strip.
 const brand=grad(0,-80,0,4,['#fffcdd','#ffffff',bevel,[.53,rw?'#82b1c0':ft?'#db6894':'#c38135'],lit,'#fffcf4']);
 words('SIGNALFALL',231,'Bar',114,462,-1.1,brand,-.16,5);
 words('ECLIPSE',271,'Space',28,236,11,bevel,0,1.4);
 for(const sign of [-1,1]){
  c.save();c.translate(320,0);c.scale(sign,1);
  poly([[137,260],[157,257],[218,260],[157,262]],lit);
  for(let j=0;j<3;j++)poly([[8,0],[0,7],[-8,0],[0,-7]].map(([x,y])=>[x*.68+157+j*16,y*.68+894]),j?lo:bevel);
  c.restore()
 }
 const textMetal=grad(0,-53,0,6,[bevel,'#fff',lit,bevel]);
 glow(320,832,269,'#050618fc',.38);
 words(title,856,'Bar',ft?59:rw?66:74,ft?457:rw?403:329,ft?1:rw?3:7,textMetal,0,3);
 words('6 CARDS',902,'Space',24,144,4,bevel);
 for(let s of [-1,1])line([[320+s*91,894],[320+s*143,894]],alloy,1.75);
 // Five signatures. A matched chassis, center die and serial identify each cover even mid-rip.
 c.save();c.translate(320,743);
 const metal=grad(-54,-61,42,58,[lo,'#ffffff',bevel,lo,lit,bevel,lo]);
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  if(ft){
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(46,24-13*j);c.bezierCurveTo(131,-55+j*12,146,43,224,-47+j*7);
    c.strokeStyle=j===1?lit:metal;c.lineWidth=j===1?4:1.55;c.stroke()
   }
   for(let j=0;j<3;j++){c.save();c.translate(104+47*j,-7-j*6);poly([[0,-13],[3,-3],[10,0],[3,3],[0,13],[-3,3],[-10,0],[-3,-3]],bevel);c.restore()}
  }else if(rw){
   for(let j=0;j<13;j++){
    const x=60+rand()*119,y=rand()*34-17;
    line([[x,y],[x+rand()*66,y]],j%3?lit:metal,rand()*3+.7)
   }
   line([[47,0],[183,0],[203,-15],[229,-15]],bevel,1.7)
  }else{
   for(let j=0;j<3;j++)line([[47,17-j*8],[92+j*13,17-j*8],[113+j*13,-4-j*8],[186+j*13,-4-j*8],[209+j*13,-27-j*8]],j===1?lit:metal,j===1?5:2.4)
  }
  c.restore()
 }
 c.shadowColor='#020414';c.shadowBlur=14;c.shadowOffsetY=7;
 circle(60,metal,'#171222',3);c.shadowBlur=c.shadowOffsetY=0;
 circle(54,ink,'#fff5cf',2);circle(44,'#06091c',metal,3);
 for(let j=0;j<32;j++){c.rotate(TAU/32);c.fillStyle=bevel;c.fillRect(-1,47,2,j%4?2:5)}
 glow(0,0,47,color+'81');
 c.scale(.81,.81);const glyph=new Path2D(path);c.fillStyle=color;c.shadowColor=color;c.shadowBlur=17;
 c.fill(glyph,'evenodd');c.shadowBlur=0;c.strokeStyle='#ffffffdc';c.lineWidth=1.8;c.stroke(glyph);
 c.restore();
 for(let s of [-1,1]){
  const p=s===1?'0'+(i+1):seal.toUpperCase();
  c.save();c.translate(s*115,0);words(p,776,'Space',15,s===1?24:55,1,bevel);c.restore()
 }
 // Narrow interference bands along the soft film creases.
 c.globalCompositeOperation='source-atop';
 c.fillStyle=grad(0,0,640,0,['#00000000',[.11,'#00000000'],[.136,'#ffffff2b'],[.16,'#00052244'],[.23,'#fffbd80c'],[.4,'#fffbd800'],[.76,'#fffbd800'],[.82,'#bfffff0f'],[.862,'#02072040'],[.89,'#ffffff19'],[.91,'#ffffff00'],'#ffffff00']);
 c.fillRect(0,95,640,867);
 const name=Covers.src(key,i);
 await sharp(cv.toBuffer('image/png')).resize(800,1320).webp({quality:91,alphaQuality:93}).toFile('dist/lobby/'+name)
}
(async()=>{
 const stock=await loadImage('tools/foil-stock.png');
 for(const key of Object.keys(themes))for(const i of [2,0,1,3,4])await print(stock,key,i)
})().catch(e=>{console.error(e);process.exitCode=1});
