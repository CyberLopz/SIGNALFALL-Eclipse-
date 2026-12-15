window.SF_ART={};window.SF_LOOP={};window.SF_ATK={};
for(const d of [...SF_CARDS,SF_SECRET]){
 SF_ART[d.art]='../art/'+d.n+'.webp';
 if(d.r==='L'){
  SF_LOOP[d.art]='../art/'+d.n+'.mp4';
  SF_ATK[d.art]=[38,62,63,86,133].includes(d.n)?SF_LOOP[d.art]:'../art/hit'+d.n+'.mp4';
 }
}
for(const k of ['the-eleventh-day','subject-zero','saint-of-small-hours','duplex-wraith-legendary','the-drowned-root'])SF_ART[k+'-fa']=k+'-fa.webp';

