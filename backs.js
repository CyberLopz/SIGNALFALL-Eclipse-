'use strict';
// One renderer for the lobby, pack opener and both seats in the arena.
// Only catalog values ever reach the markup, including in friend matches.
function backArt(id,animate=true) {
 const b=SFProfile.BACKS.find(item=>item.id===id)||SFProfile.BACKS[0];
 const fx=animate?'<span class="cb-orbit"></span><span class="cb-trail"><i></i><i></i><i></i><i></i></span>':'';
 return '<span aria-hidden="true" class="cb-art" data-sleeve="'+b.id+'" style="--glint:'+b.tint+'">'+fx+'</span>'
}
