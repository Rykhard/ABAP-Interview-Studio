// A language change keeps the same stable content IDs and ongoing session.
const languagePicker=document.createElement('div');
languagePicker.className='language-picker';languagePicker.setAttribute('role','group');languagePicker.setAttribute('aria-label',uiLabel('Language'));
languagePicker.innerHTML='<button type="button" data-language="en" lang="en" title="English">EN</button><button type="button" data-language="ru" lang="ru" title="Русский">RU</button>';
appBar.insertBefore(languagePicker,$('backToTop'));
languagePicker.querySelectorAll('button').forEach(button=>{
 button.setAttribute('aria-pressed',String(button.dataset.language===studioLocale));
 button.onclick=async()=>{
  const next=button.dataset.language;if(next===studioLocale)return;
  storeFilters();
  const snapshot={version:1,owner:StudioAccount.user?.id||'',path:location.pathname,hash:location.hash,mode,prefs,libraryList,savedOnly,lessonLibrary,practiceKind,activeSession,questionReturn,questionFromSearch,searchQuery,searchLimit,sessionLength:$('sessionLength').value,scrollY:window.scrollY,
   state,ratings,quizProgress,bookmarks:[...savedQuestions],answerDefault,expandedBriefs:[...expandedBriefs],answerOverrides:[...answerOverrides],
   lessons:{lessonOrigin,lessonQuery,lessonTopic},
   maps:{interactiveSceneStates:[...interactiveSceneStates],answerWindows:[...answerWindows],lessonPositions:[...lessonPositions],lessonChoices:[...lessonChoices],studyViewChoices:[...studyViewChoices],exampleChoices:[...exampleChoices],codeSteps:[...codeSteps],visualChoices:[...visualChoices]}};
  const url=new URL(location.href);url.searchParams.set('lang',next);
  try{localStorage.setItem('abap-studio-language-v1',next);}catch{/* The explicit URL also retains the chosen language. */}
  if(!await StudioAccount.flush()){AccountPanel.home();return;}
  try{history.replaceState({...history.state,languageSnapshot:snapshot},'',url);location.reload();}
  catch{$('notice').textContent=uiLabel('Language switching is unavailable in this browser context. Open the hosted app or enable local file navigation.');}
 };
});
const languageSnapshot=history.state?.languageSnapshot;
if(languageSnapshot?.version===1&&(languageSnapshot.owner||'')===(StudioAccount.user?.id||'')&&languageSnapshot.path===location.pathname&&languageSnapshot.hash===location.hash){
 try{
  const s=languageSnapshot;
  if(['learn','train'].includes(s.mode)&&s.prefs?.learn&&s.prefs?.train){
   mode=s.mode;Object.assign(prefs,s.prefs);libraryList=!!s.libraryList;savedOnly=!!s.savedOnly;lessonLibrary=!!s.lessonLibrary;
   practiceKind=s.practiceKind==='quiz'?'quiz':'recall';
   if(s.activeSession&&s.activeSession.ids.every(id=>byId.has(id)&&(s.activeSession.kind!=='quiz'||quizByQuestion.has(id)))&&s.activeSession.index>=0&&s.activeSession.index<s.activeSession.ids.length)activeSession=s.activeSession;
   state=s.state||state;ratings=s.ratings||ratings;quizProgress=validatedQuizProgress(s.quizProgress);
   savedQuestions.clear();s.bookmarks.filter(id=>byId.has(id)).forEach(id=>savedQuestions.add(id));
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
 const clean={...history.state};delete clean.languageSnapshot;history.replaceState(clean,'');
}
