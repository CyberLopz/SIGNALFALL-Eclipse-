'use strict';
// The wind travels across the courtyard. Each suspended object responds
// with its own period and drag. Coordinates are native pixels of the two paintings.
const Citadel=(()=>{
 const {sin,cos,exp,PI,hypot}=Math,tau=2*PI;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const clock=()=>performance.now()/1000;
 const wind=t=>.43*sin(.81*t)+.22*sin(1.63*t+.6)+.12*sin(2.54*t)+.78*Math.pow(.5+.5*cos(.58*t-1),7);
 let hit=-Infinity,kick=0,angle0=0,images,west,east,held=null;
 // x, y, width, height, suspension point, and tassel length, back to front.
 const lights=[
  [187,216,16,23,192,8],[241,216,19,26,164,10],[261,211,15,20,168,9],
  [275,187,23,27,161,12],[305,214,25,41,148,15],[154,242,21,26,195,12],
  [206,227,11,19,183,5],[226,227,34,35,174,26],[309,268,15,29,176,16],
  [152,295,20,29,202,19],[203,298,14,25,184,18],[291,319,32,42,172,32],
  [227,320,37,44,188,39],[185,268,65,58,195,48],[263,266,60,69,179,48]
 ].map(([x,y,w,h,pivot,tail],i)=>({x,y,w,h,pivot,tail,i,lit:-Infinity}));
 function reset(){
  hit=-Infinity;held=null;
  for(const lamp of lights)lamp.lit=-Infinity
 }
 function oscillation(t){
  const a=t-hit;
  if(a<0||a>9)return 0;
  return exp(-.86*a)*(angle0*cos(4.65*a)+kick*sin(4.65*a))
 }
 function strike(side){
  const now=clock();
  angle0=oscillation(now);kick=side*.178;hit=now
 }
 function sway(l,t){
  const a=t-l.lit;
  return -.084*wind(t-1.5-l.h*.009)+.018*sin(2.8*t+l.i)+
   (a>=0&&a<5 ? .105*exp(-1.26*a)*sin(5.7*a) : 0)
 }
 function position(l,t){
  const r=sway(l,t),length=l.y-l.pivot;
  return [l.x-length*sin(r),l.pivot+length*cos(r)]
 }
 function light(x,y,press=false){
  const now=clock();
  let best=Infinity,chosen;
  for(const l of lights){
   const [u,v]=position(l,now),d=hypot(x-u,y-v)-.26*l.w;
   if(d<best){best=d;chosen=l}
  }
  if(chosen!==held)chosen.lit=now;
  held=press?chosen:null
 }
 function release(){
  if(held)held.lit=clock();
  held=null
 }
 function glow(l,t){
  if(held===l)return 1;
  const a=t-l.lit;
  if(a<0||a>4)return 0;
  return exp(-1.64*Math.max(0,a-.23))
 }
 function load(){
  images=['citadel','east','shrine'].map(name=>{
   const img=new Image();img.src='atelier/'+name+'.webp';return img
  })
 }
 // Bake small transparent layers once, including a clean view behind the
 // bell and lanterns. The underlying architecture never moves with them.
 function layer(x,y,w,h,draw){
  const tile=document.createElement('canvas');tile.width=w;tile.height=h;
  const c=tile.getContext('2d');c.translate(-x,-y);draw(c);
  return g=>g.drawImage(tile,x,y)
 }
 function silhouette(img,x,y,w,h,outline){
  return layer(x,y,w,h,c=>{
   c.clip(new Path2D(outline));c.drawImage(img,0,0)
  })
 }
 function backdrop(eastern,outline){
  const x=eastern?0:118,y=eastern?0:309;
  return layer(x,y,314,627,c=>{
   c.drawImage(images[2],x-(eastern?314:0),y);
   c.globalCompositeOperation='destination-in';c.filter='blur(3px)';
   c.fill(new Path2D(outline))
  })
 }
 // Separate anchored spans of the tree. Each bends farther at the outer
 // tip, with a little delay from the heavier branches to the blossom sprays.
 function branch(img,x,y,w,h,root,stem,flex,delay,outline){
  const paint=layer(x,y,w,h,c=>{
   c.drawImage(img,0,0);
   c.globalCompositeOperation='destination-in';c.filter='blur(3px)';
   c.fill(new Path2D(outline))
  });
  return (c,t)=>{
   const a=flex*(wind(t-delay)+.14*sin(t*3.6+stem));
   c.save();c.translate(root,stem);c.rotate(a);c.transform(1,0,-a*.46,1,0,0);
   c.translate(-root,-stem);paint(c);c.restore()
  }
 }
 function makeWest(){
  const [img]=images;
  return {
   wall:backdrop(false,'M216 505L258 491L278 500L328 500L369 557L371 620L391 686L361 716L188 717L172 675L204 602L158 604L124 592L134 573L191 560Z'),
   bronze:layer(187,479,190,234,c=>{
    c.clip(new Path2D('M269 508Q284 500 313 506 Q349 516 352 556L358 608Q366 647 372 681 C379 717 188 720 191 683Q201 645 211 592L223 543Q229 520 269 508Z'));
    c.drawImage(img,0,0);
    // Clear the painted striker from the hollow mouth of the bell.
    const mouth=c.createLinearGradient(0,665,0,696);
    mouth.addColorStop(0,'#39102b');mouth.addColorStop(.53,'#a52c61');mouth.addColorStop(1,'#ff6792');
    c.fillStyle=mouth;c.fillRect(284,665,25,30)
   }),
   striker:silhouette(img,283,664,29,32,'M288 664L304 664L306 687Q298 698 286 687Z'),
   rope:silhouette(img,123,461,124,148,'M205 549L213 526L214 501L209 468L221 469L223 495L243 511L229 545L228 595L201 599L207 572Q184 596 135 597L128 582L150 576Q192 571 205 549Z'),
   trees:[
    branch(img,0,0,271,60,30,8,.039,.3,'M-10 -12H254L258 11L194 23L105 11L87 35L37 18L29 46H-10Z'),
    branch(img,0,183,120,175,0,319,.075,.55,'M-10 192L62 202L110 241L111 281L63 318L-10 353Z'),
    branch(img,208,252,110,87,216,301,.093,.9,'M216 284L231 265L254 277L309 299L287 325L237 325Z'),
    branch(img,0,419,133,195,0,538,.059,.2,'M-10 431L71 460L118 491L96 516L35 496L80 564L34 599H-10Z'),
    branch(img,0,658,210,173,0,710,.046,.73,'M-10 666L22 695L119 743L192 804L131 820L23 810H-10Z'),
    branch(img,0,803,380,138,34,921,-.043,.4,'M-12 823L88 830L194 811L266 859L354 949H-12Z')
   ]
  }
 }
 function makeEast(){
  const img=images[1];
  for(const l of lights){
   const {x,y,w,h}=l;
   l.paper=layer(x-w/2-2,y-h/2-1,w+4,h+2,c=>{
    c.beginPath();c.ellipse(x,y,w/2,h/2,0,0,tau);c.clip();c.drawImage(img,0,0)
   })
  }
  return {
   valley:backdrop(true,'M138 232L175 200L227 194L320 154V365L299 390L212 396L144 342Z'),
   trees:[
    branch(img,46,0,230,131,57,31,.042,.46,'M51 -15H247L212 29L167 52L185 93L124 67L115 117L69 89Z'),
    branch(img,51,271,143,126,56,345,-.078,.15,'M57 296L99 285L149 327L183 379L127 365L81 339L54 351Z')
   ]
  }
 }
 // Project tumbling petals and leaves against the local wind. A gust
 // dislodges fresh petals at the canopy and carries them past the belfry.
 const sprays=[[26,14],[148,9],[28,247],[18,444],[230,290],[68,747],[130,834]];
 const canopy=[[95,44],[134,24],[67,314],[119,337]];
 function falling(c,t,right){
  const sources=right?canopy:sprays;
  const gust=wind(t);
  for(let j=0;j<(right?25:49);j++){
   const [x,y]=sources[j%sources.length],depth=.55+.45*cos(j*47);
   const f=(t*(.118+.044*depth)+j*.618)%1;
   const phase=t*(1.84+depth)+j*9;
   const drift=58*sin(f*PI)*wind(t-f*1.4)+f*(right?129:225);
   const X=x+drift+16*sin(phase*.64)+22*cos(3*j);
   const Y=y+f*(right?254:384)+12*sin(phase)-16*gust;
   c.save();c.translate(X,Y);c.rotate(phase*.92+.6*gust);
   c.globalAlpha=.96*clamp(f*8)*clamp((1-f)*4)*(.69+.31*depth);
   const leaf=j%6===1;
   c.scale((right ? .73 : 1)*(.61+.76*depth),(.18+.78*Math.abs(sin(phase*1.51)))*(right ? .72 : 1));
   c.fillStyle=leaf?'#e3889c':j%3?'#ff98cf':'#ffe0ed';
   c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(leaf?1:-6,-7,7,-1);
   if(!leaf){c.lineTo(4,1);c.lineTo(7,2)}
   c.quadraticCurveTo(1,7,-7,0);c.fill();c.restore()
  }
 }
 function pivot(c,x,y,angle){
  c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
 }
 function belfry(c,t,flare){
  const a=t-hit,rock=oscillation(t);
  const swing=.025*wind(t-.64)+rock;
  const strike=a<.127?0:exp(-2.55*(a-.127));
  west.wall(c);
  c.save();pivot(c,291,490,swing);
  west.bronze(c);
  c.save();pivot(c,294,665,-.16*wind(t-.43)-2.6*rock);
  west.striker(c);c.restore();
  c.globalCompositeOperation='lighter';
  flare(c,279,696,46+47*strike,'#ff418859');
  if(strike>.01){
   c.globalAlpha=.48*strike;
   flare(c,279,689,105,'#ffae568f');
   c.scale(1,.31);flare(c,279,2216,78,'#fff5c6bb')
  }
  c.restore();
  c.save();pivot(c,216,475,.071*wind(t-.12)+.43*oscillation(t-.09));west.rope(c);c.restore();
  // The sound disturbs a handful of petals in the nearest tree.
  if(a>.13&&a<3.4)for(let i=0;i<15;i++){
   const f=(a-.13-i*.032)/2.72;
   if(f<0||f>1)continue;
   c.save();c.globalAlpha=sin(PI*f);
   c.translate(28+43*cos(i*7)+f*(227+86*sin(i*11))+33*wind(t)*f,478+i*8-76*sin(f*PI)+211*f*f);
   c.rotate(i+f*11);c.scale(1,.3+.68*Math.abs(cos(f*13+i)));
   c.fillStyle=i%2?'#ff87ba':'#ffd4e8';
   c.beginPath();c.ellipse(0,0,7,4,0,0,tau);c.fill();c.restore()
  }
  if(a>.13&&a<2){
   c.save();c.globalCompositeOperation='lighter';
   for(let i=0;i<3;i++){
    const f=(a-.13-i*.19)/1.32;
    if(f<0||f>1)continue;
    c.globalAlpha=(1-f)**2;c.lineWidth=2.8;c.strokeStyle='#ffc693';
    c.beginPath();c.ellipse(281-185*swing,683+65*f,83+119*f,21+35*f,swing,0,tau);c.stroke()
   }
   c.restore()
  }
 }
 function lanterns(c,t,flare){
  east.valley(c);
  // Suspension threads pass behind the paper. The tassels trail each turn.
  c.lineWidth=1.1;c.strokeStyle='#59172b';c.beginPath();
  for(const l of lights){
   const [x,y]=position(l,t);c.moveTo(l.x,l.pivot);c.lineTo(x,y)
  }
  c.stroke();
  const strengths=lights.map(l=>glow(l,t));
  for(const l of lights){
   const {x,y,w,h,tail,i,pivot:hook}=l;
   let light=strengths[i];
   for(const other of lights){
    if(!strengths[other.i]||other===l)continue;
    const d=hypot(x-other.x,y-other.y);
    light=Math.max(light,.51*glow(other,t-d*.0018)*exp(-d/121))
   }
   c.save();pivot(c,x,hook,sway(l,t));
   const flicker=.16+.048*sin(4*t+i)+.045*cos(t*2.5+i*.7);
   c.save();c.globalCompositeOperation='lighter';
   c.globalAlpha=flicker+light*.67;
   flare(c,x,y,w*1.37,'#ff5218ca');c.restore();
   const base=y+h*.48;
   c.save();pivot(c,x,base,-.23*wind(t-1.7)+.04*sin(t*4+i)-.13*light);
   c.fillStyle='#57122a';c.fillRect(x-1,base,2,tail);
   for(let j=-2;j<=2;j++){
    c.strokeStyle=j===0?'#ec4526':'#9a1025';c.lineWidth=1.6;
    c.beginPath();c.moveTo(x,base+tail*.33);
    c.quadraticCurveTo(x+j,base+tail*.72,x+1.6*j+tail*.12*wind(t-1.95),base+tail);c.stroke()
   }
   c.restore();l.paper(c);
   for(const side of [-1,1]){
    const yy=y+side*h*.49;
    c.fillStyle='#4b171d';c.fillRect(x-w*.2,yy-h*.051,w*.4,h*.11);
    c.fillStyle='#e6963a';c.fillRect(x-w*.19,yy+1,w*.38,1);
    c.fillStyle='#bb6125';c.fillRect(x-w*.125,yy-h*.04,w*.056,h*.09);
    c.fillStyle='#703b1c';c.fillRect(x+w*.06,yy-h*.04,w*.044,h*.09)
   }
   c.globalCompositeOperation='lighter';
   c.globalAlpha=flicker+.72*light;
   flare(c,x,y+h*.17,.54*w,'#ffbf56e6');
   if(light>.01){
    c.globalAlpha=.82*light;
    flare(c,x,y-h*.04,.95*w,'#ff761eb9');
    for(let k=0;k<6;k++){
     const f=(t*1.25+k*.167)%1;
     c.globalAlpha=light*sin(PI*f);
     flare(c,x+cos(i+k*5)*w*.63+wind(t)*f*21,y-f*h*1.52,3.5,'#ffe6a5')
    }
   }
   c.restore()
  }
 }
 function paint(c,t,right,flare){
  if(!images)load();
  c.save();c.globalCompositeOperation='source-over';
  if(right)c.translate(-313.5*.70,-627*.43);
  else c.translate(-1672*.17,-941*.71);
  c.beginPath();c.rect(0,0,right?313.5:438,right?627:941);c.clip();
  if(images[2].naturalWidth&&images[right?1:0].naturalWidth){
   if(right){
    if(!east)east=makeEast();
    lanterns(c,t,flare)
   }else{
    if(!west)west=makeWest();
    belfry(c,t,flare)
   }
   for(const tree of (right?east:west).trees)tree(c,t-(right?1.33:0))
  }
  falling(c,t-(right?1.33:0),right);
  c.restore()
 }
 return {paint,reset,light,release,strike}
})();
