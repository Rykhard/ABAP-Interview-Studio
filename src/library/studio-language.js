// Both language changes and an explicit update return to the same reading position.
const languagePicker=document.createElement('div');
languagePicker.className='language-picker';languagePicker.setAttribute('role','group');languagePicker.setAttribute('aria-label',uiLabel('Language'));
languagePicker.innerHTML='<button type="button" data-language="en" lang="en" title="English">EN</button><button type="button" data-language="ru" lang="ru" title="Русский">RU</button>';
$('themeSwitch').after(languagePicker);
languagePicker.querySelectorAll('button').forEach(button=>{
 button.setAttribute('aria-pressed',String(button.dataset.language===studioLocale));
 button.onclick=()=>{
  if(button.dataset.language!==studioLocale)return reloadLibrary(button.dataset.language);
 };
});

async function reloadLibrary(next=studioLocale){
  const updating=next===studioLocale;
  const url=new URL(location.href);
  if((updating&&StudioAccount.locked)||!await StudioAccount.flush()){AccountPanel.home();return;}
  if(url.href!==location.href||(updating&&!navigator.onLine))return;
  storeFilters();
  const snapshot={version:1,owner:StudioAccount.user?.id||'',path:location.pathname,hash:location.hash,mode,prefs,libraryList,savedOnly,lessonLibrary,practiceKind,activeSession,questionReturn,questionFromSearch,searchQuery,searchLimit,sessionLength:$('sessionLength').value,scrollY:window.scrollY,
   answerDefault,expandedBriefs:[...expandedBriefs],answerOverrides:[...answerOverrides],
   lessons:{lessonOrigin,lessonQuery,lessonTopic},
   maps:{interactiveSceneStates:[...interactiveSceneStates],answerWindows:[...answerWindows],lessonPositions:[...lessonPositions],lessonChoices:[...lessonChoices],studyViewChoices:[...studyViewChoices],exampleChoices:[...exampleChoices],codeSteps:[...codeSteps],visualChoices:[...visualChoices]}};
  // An old tab must not overwrite progress or bookmarks from a newer tab.
  if(!updating){
   Object.assign(snapshot,{state,ratings,quizProgress,bookmarks:[...savedQuestions]});
   url.searchParams.set('lang',next);
   try{localStorage.setItem('abap-studio-language-v1',next);}catch{/* The explicit URL also retains the chosen language. */}
  }
  try{history.replaceState({...history.state,languageSnapshot:snapshot},'',url);location.reload();}
  catch{$('notice').textContent=updating
   ? (studioLocale==='ru'?'Не удалось обновить страницу. Обновите её в браузере.':'Could not load the update. Refresh the page in your browser.')
   : uiLabel('Language switching is unavailable in this browser context. Open the hosted app or enable local file navigation.');}
}
const languageSnapshot=history.state?.languageSnapshot;
if(languageSnapshot?.version===1&&(languageSnapshot.owner||'')===(StudioAccount.user?.id||'')&&languageSnapshot.path===location.pathname&&languageSnapshot.hash===location.hash){
 try{
  const s=languageSnapshot;
  if(['learn','train'].includes(s.mode)&&s.prefs?.learn&&s.prefs?.train){
   mode=s.mode;Object.assign(prefs,s.prefs);libraryList=!!s.libraryList;savedOnly=!!s.savedOnly;lessonLibrary=!!s.lessonLibrary;
   practiceKind=s.practiceKind==='quiz'?'quiz':'recall';
   if(s.activeSession&&s.activeSession.ids.every(id=>byId.has(id)&&(s.activeSession.kind!=='quiz'||quizByQuestion.has(id)))&&s.activeSession.index>=0&&s.activeSession.index<s.activeSession.ids.length)activeSession=s.activeSession;
   if(Array.isArray(s.bookmarks)){
    state=s.state||state;ratings=s.ratings||ratings;quizProgress=validatedQuizProgress(s.quizProgress);
    savedQuestions.clear();s.bookmarks.filter(id=>byId.has(id)).forEach(id=>savedQuestions.add(id));
   }
   questionReturn=s.questionReturn;questionFromSearch=!!s.questionFromSearch;searchQuery=s.searchQuery||'';searchLimit=s.searchLimit||20;
   expandedBriefs.clear();
   if(Array.isArray(s.expandedBriefs))for(const id of s.expandedBriefs)if(byId.has(id))expandedBriefs.add(id);
   answerDefault=Object.hasOwn(answerViews,s.answerDefault)?s.answerDefault:'summary';answerOverrides.clear();s.answerOverrides.forEach(([key,value])=>answerOverrides.set(key,value));
   for(const [name,map] of Object.entries({interactiveSceneStates,answerWindows,lessonPositions,lessonChoices,studyViewChoices,exampleChoices,codeSteps,visualChoices})){map.clear();(s.maps[name]||[]).forEach(([key,value])=>map.set(key,value));}
   if(s.lessons){
    lessonOrigin=lessonById.has(s.lessons.lessonOrigin)?s.lessons.lessonOrigin:'';
    lessonQuery=typeof s.lessons.lessonQuery==='string'?s.lessons.lessonQuery:'';
    lessonTopic=topicById.has(s.lessons.lessonTopic)?s.lessons.lessonTopic:'';
   }
   restoreFilters();$('sessionLength').value=s.sessionLength;
   if(activeSession&&activeSession.source!=='collection')activeSession.title=activeSession.source==='job'?(studioLocale==='ru'?'Подготовка к вакансии':'Job preparation'):practiceContext();render();
   requestAnimationFrame(()=>window.scrollTo({top:s.scrollY||0,behavior:'instant'}));
  }
 }catch{/* A stale snapshot must not prevent normal study. */}
}
if(languageSnapshot){
 const clean={...history.state};delete clean.languageSnapshot;history.replaceState(clean,'');
}
