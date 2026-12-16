/*
  Page-to-page moves (see "Page to page" in swiss.css) have one cost: while a move plays, the things being moved
  are pictures of themselves, and the browser does not let you click a picture. A click in that fraction of a
  second, on a tile that is still landing, would go nowhere.
  So a press during a move ends the move at once, and if the press missed everything clickable only because of
  that, the click is passed on to what is really under the pointer.
  This is the inline script for <head>: it has to be listening before the page is first shown.
*/
export const TRANSITION_SCRIPT = `(function(){
var CLICKABLE='a[href],button,summary,label,input,select,textarea,[role=button]';
addEventListener('pagereveal',function(e){
var move=e.viewTransition;if(!move)return;
function press(ev){
if(ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
var x=ev.clientX,y=ev.clientY,reached=ev.target&&ev.target.closest&&ev.target.closest(CLICKABLE);
move.skipTransition();
if(reached)return;
var pass=function(){requestAnimationFrame(function(){var el=document.elementFromPoint(x,y),hit=el&&el.closest(CLICKABLE);if(hit)hit.click()})};
move.finished.then(pass,pass);
}
addEventListener('pointerdown',press,true);
var done=function(){removeEventListener('pointerdown',press,true)};
move.finished.then(done,done);
});
})();`;
