'use strict';
// Print order follows the five relic seals. This table has no role in card rolls.
const Covers=(()=>{
 const series={
  e1:{file:'pack-art',title:'EDITION 1',ids:[37,61,13,85,15]},
  ft:{file:'pack-ft',title:'FIRST TRANSMISSION',ids:[125,128,134,133,124]},
  rw:{file:'pack-rw',title:'THE REWRITTEN',ids:[153,137,135,141,148]}
 };
 const seals=[
  ['Nova','#ff7198','M0-40 8-10 30-28 13-3 38 2 10 9 0 40-9 10-34 27-16 2-39-3-10-10Z'],
  ['Tide','#45dfff','M-38 8 Q-22-21 0-24 Q20-27 37-14 Q9-20 0-1 Q-10 18-38 8 M-31 18 Q-8 23 6 1 Q18-14 38-6 Q8 42-31 18'],
  ['Zenith','#d1a0ff','M0-43 32 4 20 25 0-6-20 25-32 4Z M0 4 14 25 0 39-14 25Z'],
  ['Echo','#54ffc6','M-6-37 2-30-21 0 2 30-6 37-36 0Z M10-31 36 0 10 31 4 23 21 0 4-23Z M-12 0 0-16 12 0 0 16Z'],
  ['Sol','#ff9368','M0-41 9-23 28-29 23-9 40 0 23 9 28 29 9 23 0 41-9 23-28 29-23 9-40 0-23-9-28-29-9-23Z M0-14 14 0 0 14-14 0Z']
 ];
 function src(set,i){return series[set].file+(i===2?'':'-'+seals[i][0].toLowerCase())+'.webp'}
 return {series,seals,src}
})();
if(typeof module!=='undefined')module.exports=Covers;
