/*
  Page-to-page moves (see "Page to page" in swiss.css) have one cost: while a move plays, the things being moved
  are pictures of themselves, and the browser does not let you click a picture. A click in that fraction of a
  second, on a tile that is still landing, would go nowhere.
  So a press during a move ends the move at once. If that press becomes a click (pressed and let go in one place)
  and the click reached nothing clickable only because of the move, it is passed on to what is really under the
  pointer. A press that is held, dragged somewhere else or cancelled is left alone.
  This is the inline script for <head>: it has to be listening before the page is first shown.
*/
export const TRANSITION_SCRIPT = `(function(){
var CLICKABLE='a[href],button,summary,label,input,select,textarea,[role=button]';
addEventListener('pagereveal',function(e){
var move=e.viewTransition;if(!move)return;
function press(ev){
if(ev.button!==0)return;
removeEventListener('pointerdown',press,true);
move.skipTransition();
var x=ev.clientX,y=ev.clientY;
addEventListener('click',function(c){
if(!c.isTrusted||c.metaKey||c.ctrlKey||c.shiftKey||c.altKey)return;
if(Math.abs(c.clientX-x)>6||Math.abs(c.clientY-y)>6)return;
if(c.target&&c.target.closest&&c.target.closest(CLICKABLE))return;
var el=document.elementFromPoint(c.clientX,c.clientY),hit=el&&el.closest(CLICKABLE);
if(hit)hit.click();
},{capture:true,once:true});
}
addEventListener('pointerdown',press,true);
var done=function(){removeEventListener('pointerdown',press,true)};
move.finished.then(done,done);
});
})();`;
