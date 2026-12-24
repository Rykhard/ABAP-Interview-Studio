// Motion follows the system preference, including changes made while the app is open.
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const entranceAnimations=new Set();
function playMotion(element,frames,duration=180,cleanup=()=>{}){
 if(!element||reducedMotion.matches||!element.animate){cleanup();return;}
 const animation=element.animate(frames,{duration,easing:'cubic-bezier(.2,0,.2,1)'});
 entranceAnimations.add(animation);
 const release=()=>{entranceAnimations.delete(animation);cleanup();};
 animation.onfinish=release;animation.oncancel=release;
 return animation;
}
function replaceStudyContent(current,next){
 // Commit layout once. Resizing the panel on every frame reflowed the
 // surrounding answer, clipped diagrams and sometimes hid the next button.
 current.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
 current.replaceWith(next);
 playMotion(next,[{opacity:.82},{opacity:1}],120);
}
function animateStudySelection(region,before){
 const picker=region.querySelector('.study-view-picker'),active=picker?.querySelector('[aria-pressed=true]');
 if(!active||!before||reducedMotion.matches)return;
 const rect=active.getBoundingClientRect(),base=picker.getBoundingClientRect(),line=document.createElement('span');
 line.className='study-motion-indicator';line.setAttribute('aria-hidden','true');
 Object.assign(line.style,{left:rect.left-base.left+'px',width:rect.width+'px'});
 picker.append(line);active.classList.add('study-motion-current');
 playMotion(line,[{transform:`translateX(${before.left-rect.left}px) scaleX(${before.width/rect.width})`},{transform:'none'}],150,()=>{line.remove();active.classList.remove('study-motion-current');});
}
function animateLessonStep(player){
 animateSaveFlow(player);
 const number=player.querySelector('[aria-current=step] .lesson-step-number');
 playMotion(number,[{transform:'scale(.9)'},{transform:'scale(1)'}],180);
 const color=getComputedStyle(document.documentElement).getPropertyValue('--soft-blue').trim();
 player.querySelectorAll('.state-changed').forEach(state=>playMotion(state,[{backgroundColor:color},{backgroundColor:'transparent'}],420));
}
function animateCodeStep(region){
 const color=getComputedStyle(document.documentElement).getPropertyValue('--soft-blue').trim();
 region.querySelectorAll('.code-focus').forEach(line=>playMotion(line,[{backgroundColor:color},{backgroundColor:getComputedStyle(line).backgroundColor}],320));
 animateEntrance(region.querySelector('.code-explanation'));
}
function animateEntrance(element){
 if(!element||reducedMotion.matches||!element.animate)return;
 element.getAnimations().forEach(animation=>animation.cancel());
 const animation=element.animate([{opacity:.45},{opacity:1}],{duration:160,easing:'cubic-bezier(.2,0,.2,1)'});
 entranceAnimations.add(animation);
 const release=()=>entranceAnimations.delete(animation);
 animation.onfinish=release;animation.oncancel=release;
}
function markReadingPosition(target){
 // Confirm the reader's place without moving the text or the scroll position.
 const accent=getComputedStyle(document.documentElement).getPropertyValue('--soft').trim();
 playMotion(target,[{backgroundColor:accent},{backgroundColor:accent,offset:.24},{backgroundColor:'transparent'}],450);
}
reducedMotion.addEventListener('change',()=>{
 if(reducedMotion.matches)for(const animation of entranceAnimations)animation.cancel();
});

let topButtonFrame=0;
function updateTopButton(){
 topButtonFrame=0;
 const visible=window.scrollY>320;
 if($('backToTop').dataset.visible===String(visible))return;
 $('backToTop').dataset.visible=String(visible);
 $('backToTop').disabled=!visible;
}
window.addEventListener('scroll',()=>{
 if(!topButtonFrame)topButtonFrame=requestAnimationFrame(updateTopButton);
},{passive:true});
window.addEventListener('resize',updateTopButton);
updateTopButton();
$('backToTop').onclick=()=>{
 const heading=document.querySelector('main.single-question .focused-card>h2')||$('sessionQuestion')||$('heading');
 heading.focus({preventScroll:true});
 window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});
};
$('brandHome').onclick=event=>{
 // Preserve normal link behavior for a new tab or window.
 if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 document.querySelector('aside').classList.remove('nav-open');
 $('menuToggle').setAttribute('aria-expanded','false');
 openTopic('');
};

// Animate only an explicitly opened answer, never every card in a long topic.
$('view').addEventListener('click',event=>{
 const summary=event.target.closest('summary');
 if(!summary)return;
 const details=summary.parentElement;
 if(details.tagName!=='DETAILS'||details.open)return;
 requestAnimationFrame(()=>{
  if(details.isConnected&&details.open)animateEntrance(details.querySelector(':scope > .answer, :scope > .rubric'));
 });
});

function animateSaveFlow(player){
 const current=player.querySelector('.save-flow [aria-current=step]');
 if(!current)return;
 playMotion(current.querySelector('.save-flow-dot'),[{transform:'scale(.75)'},{transform:'scale(1.12)',offset:.5},{transform:'scale(1)'}],420);
 const connector=current.closest('li').querySelector('.save-flow-connector');
 playMotion(connector,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],400);
}
