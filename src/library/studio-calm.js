// Appearance and reading preferences are independent of study/practice progress.
const themeMedia=matchMedia('(prefers-color-scheme: dark)');
const savedQuestions=new Set();
let lastQuestion='',readingPreference={size:'17',focus:false,layout:'balanced',format:'calm'};
try{
 const saved=JSON.parse(localStorage.getItem('abap-studio-bookmarks-v1')||'[]');
 if(Array.isArray(saved))saved.filter(id=>byId.has(id)).forEach(id=>savedQuestions.add(id));
 lastQuestion=localStorage.getItem('abap-studio-last-question-v1')||'';
 if(!byId.has(lastQuestion))lastQuestion='';
 const options=JSON.parse(localStorage.getItem('abap-studio-reading-v1')||'{}');
 if(options&&typeof options==='object'){if(['17','19','21'].includes(options.size))readingPreference.size=options.size;readingPreference.focus=options.focus===true;if(options.layout==='workspace')readingPreference.layout='workspace';if(options.format==='developer')readingPreference.format='developer';}
}catch{/* Use defaults when optional local preferences are unavailable. */}
function saveOptional(key,value){try{localStorage.setItem(key,value);}catch{$('notice').textContent=uiLabel('This preference is active for this visit. Browser storage is unavailable.');}}
function saveBookmarks(){saveOptional('abap-studio-bookmarks-v1',JSON.stringify([...savedQuestions]));}
function visualImageSource(visual){return document.documentElement.dataset.theme==='dark'&&visual.darkImage?visual.darkImage:visual.image;}
function syncDiagramTheme(){
 document.querySelectorAll('img[data-visual-image]').forEach(img=>{const v=visualById.get(img.dataset.visualImage);if(v)img.src=visualImageSource(v);});
 const current=visualById.get($('visualDialog').dataset.visualId);if(current){$('visualOriginal').href=diagramDownload(current);$('visualDownload').href=diagramDownload(current);}
}
let themeTransitionFrame=0;
function applyTheme(choice,saveChoice=false,animate=false){
 // Apply the palette once. Color transitions on every visible label made a
 // theme switch animate hundreds of independent elements in a long list.
 if(animate){
  const root=document.documentElement;
  root.classList.add('theme-changing');
  cancelAnimationFrame(themeTransitionFrame);
  themeTransitionFrame=requestAnimationFrame(()=>root.classList.remove('theme-changing'));
 }
 const root=document.documentElement;root.dataset.themeChoice=choice;
 root.dataset.theme=choice==='system'?(themeMedia.matches?'dark':'light'):choice;
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--surface').trim();
 const dark=root.dataset.theme==='dark';$('themeSwitch').setAttribute('aria-checked',String(dark));$('themeSwitch').dataset.hint=dark?uiLabel('Switch to light theme'):uiLabel('Switch to dark theme');$('systemTheme').checked=choice==='system';syncDiagramTheme();
 if(saveChoice)saveOptional('abap-studio-theme-v1',choice);
}
themeMedia.addEventListener('change',()=>{if(document.documentElement.dataset.themeChoice==='system')applyTheme('system',false,true);});
function applyReading(saveChoice=false){
 document.documentElement.style.setProperty('--reading-size',readingPreference.size+'px');
 document.body.classList.toggle('focus-reading',readingPreference.focus);
 // The format belongs to a question; reading settings only control readability.
 $('readingSize').value=readingPreference.size;$('focusReading').checked=readingPreference.focus;
 document.querySelectorAll('[data-default-format]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.defaultFormat===readingPreference.format)));
 document.querySelectorAll('[data-reading-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.readingLayout===readingPreference.layout)));
 if(saveChoice)saveOptional('abap-studio-reading-v1',JSON.stringify(readingPreference));
}
function rememberQuestion(id){lastQuestion=id;saveOptional('abap-studio-last-question-v1',id);}
function bookmarkHint(saved){
 return saved ? uiLabel('Remove from saved questions') : uiLabel('Add to saved questions');
}
function questionActions(q){
 const saved=savedQuestions.has(q.id),label=uiLabel('Bookmark');
 // Keep the spoken name and visible label stable. Pressed state and the hint convey the change.
 return `<div class="question-toolbar"><button type="button" data-save-question="${q.id}" title="${bookmarkHint(saved)}" aria-pressed="${saved}" aria-label="${label} ${q.id}">${icon('saved')}<span>${label}</span></button></div>`;
}
function toggleBookmark(button){
 const id=button.dataset.saveQuestion;
 const saved=!savedQuestions.has(id);
 if(saved)savedQuestions.add(id);
 else savedQuestions.delete(id);
 saveBookmarks();
 if(savedOnly){
  // Removing a row changes the pagination key. Keep the reader at the same place in long lists.
  const index=listedQuestionIds.indexOf(id);
  if(answerDefault==='answers'){
   const limit=answerWindows.get(listedQuestionIds.join(','));
   if(limit){
    const remaining=listedQuestionIds.filter(item=>item!==id).join(',');
    answerWindows.set(remaining,Math.max(limit,answerWindows.get(remaining)||0));
   }
  }
  render();
  if($('browseSavedTopics'))$('browseSavedTopics').focus();
  else focusDestination(listedQuestionIds[index]||listedQuestionIds[index-1]);
  return;
 }
 button.setAttribute('aria-pressed',String(saved));
 button.title=bookmarkHint(saved);
 playMotion(button,[{transform:'scale(.96)'},{transform:'scale(1)'}],160);
 nav();
}
let questionReturn=null;
function captureQuestionReturn(){
 if(restoringRoute||mode!=='learn'||document.querySelector('main.single-question'))return;
 const ids=[...listedQuestionIds];
 storeFilters();questionReturn={prefs:{...prefs.learn},libraryList,savedOnly,lessonLibrary,ids,scrollY:window.scrollY};
}
function returnToQuestions(q){
 if(learningCollection){jobCollections.study(learningCollection.id,false);focusDestination(q.id);return;}
 activeLearningPath='';
 if(!questionReturn){
  const ids=topicSequence(q.topic),key=ids.join(',');
  if(answerDefault==='answers')answerWindows.set(key,Math.max(answerWindows.get(key)||20,Math.ceil((ids.indexOf(q.id)+1)/20)*20));
  openTopic(q.topic,'','all');
  focusDestination(q.id);
  return;
 }
 const origin=questionReturn;mode='learn';prefs.learn={...origin.prefs};libraryList=origin.libraryList;savedOnly=origin.savedOnly;lessonLibrary=origin.lessonLibrary;questionFromSearch=false;
 const index=origin.ids.indexOf(q.id),windowKey=origin.ids.join(',');
 if(answerDefault==='answers'&&index>=0)answerWindows.set(windowKey,Math.max(answerWindows.get(windowKey)||20,Math.ceil((index+1)/20)*20));
 restoreFilters();render();routeSelection();
 const source=lessonLibrary&&lessonById.has(lessonOrigin)?document.querySelector(`[data-open-lesson="${lessonOrigin}"]`):null;
 const target=source||document.querySelector(`#q-${q.id} .question-row-link, #q-${q.id} h3`)||$('heading');target.focus({preventScroll:true});window.scrollTo({top:origin.scrollY,behavior:'instant'});
 if(target!==$('heading')){
  const bounds=target.getBoundingClientRect();
  if(bounds.bottom<80||bounds.top>innerHeight-30)target.scrollIntoView({block:'center',behavior:'instant'});
  markReadingPosition(target);
 }
}
function openSavedQuestions(){learningCollection=null;activeLearningPath='';lessonLibrary=false;storeFilters();mode='learn';savedOnly=true;libraryList=true;questionFromSearch=false;prefs.learn={search:'',topic:'',section:'',scope:'all',selection:'all'};document.querySelector('aside').classList.remove('nav-open');$('menuToggle').setAttribute('aria-expanded','false');restoreFilters();render();routeSelection();focusDestination();}
// The router owns #q-ID. A different element ID prevents native fragment navigation
// from taking focus or scrolling away from a control at the end of a streamed response.
function focusedQuestion(q){
 const sequence=questionSequence(q),position=sequence.indexOf(q.id),next=byId.get(sequence[position+1]);
 const addLabel=studioLocale==='ru'?'В подборку':'Add to collection';
 const addButton=`<button type="button" id="saveToList" aria-haspopup="dialog" title="${addLabel}" aria-label="${addLabel}">${icon('folder')}<span>${addLabel}</span></button>`;
 return `<div class="question-routebar"><button id="questionTopic">&larr; ${questionReturn?.lessonLibrary?uiLabel('Guided lessons'):uiLabel('Back to questions')}</button>${questionFromSearch?`<button id="backSearch">${uiLabel('Search results')}</button>`:''}</div><section class="question-group"><article class="card focused-card" id="answer-${q.id}" data-answer-id="${q.id}"><div class="meta"><span>${q.id} &middot; ${esc(q.topicTitle)} ${learningBadge(q)}</span><div class="detail-tools">${reader.compareButton(q.id,true)}${addButton}${questionActions(q)}</div></div><h2 tabindex="-1">${technicalText(q.question)}</h2>${activePathFor(q)?learningContext(q):''}${answer(q)}${activePathFor(q)?'':learningContext(q)}${learningCheckpoint(q)}${questionReferences(q)}<footer class="question-next-actions"><button data-practice-question="${q.id}">${uiLabel('Practice this question')}</button><div class="route-controls"><button id="previousQuestion" ${position===0?'disabled':''} aria-label="${uiLabel('Previous question')}">&larr;</button><span class="route-position">${position+1} / ${sequence.length}</span><button id="nextQuestion" class="primary" ${position===sequence.length-1?'disabled':''}>${next?`${uiLabel('Next question')}: `+esc(next.question):uiLabel('End of this sequence')} &rarr;</button></div></footer></article></section>`;
}
function bindFocusedQuestion(q){
 $('saveToList').onclick=()=>collectionBuilder([q.id]);
 const sequence=questionSequence(q),position=sequence.indexOf(q.id),next=byId.get(sequence[position+1]);
 $('previousQuestion').onclick=()=>openQuestion(sequence[position-1]);
 $('nextQuestion').onclick=()=>openQuestion(sequence[position+1]);
 $('questionTopic').onclick=()=>returnToQuestions(q);
 if($('backSearch'))$('backSearch').onclick=()=>openGlobalSearch($('backSearch'));
}
function syncCalmView(){
 const main=$('mainContent'),exact=mode==='learn'&&$('view').querySelector('.focused-card');
 main.classList.toggle('single-question',!!exact);
 document.body.classList.toggle('practice-focus',mode==='train'&&!!activeSession&&!activeSession.done);
 main.classList.toggle('is-catalog',mode==='learn'&&!lessonLibrary&&!savedOnly&&!libraryList&&!$('topic').value&&!$('search').value.trim());
 $('learnFilters').hidden=mode!=='learn'||lessonLibrary||!!learningCollection;
 $('filterSummary').textContent=[$('search').value&&!exact?$('search').value:'',$('scope').value!=='all'?learningText(learningLevels.get($('scope').value),'title'):''].filter(Boolean).join(' · ');
 if(lessonLibrary&&mode==='learn'){$('heading').textContent=uiLabel('Guided lessons');$('intro').textContent=(studioLocale==='ru'?localeCount(lessons.length,'lesson'):lessons.length+' guided lessons')+' · '+questionCount(lessonsByQuestion.size);}
 if(learningCollection&&mode==='learn'){$('heading').textContent=learningCollection.title;$('intro').textContent=studioLocale==='ru'?'Все вопросы подборки по темам. Начните с изучения, затем переходите к практике.':'Your questions grouped by topic. Study first, then practice.';$('breadcrumbs').innerHTML=`<button id=collectionLibraryLink aria-haspopup="dialog">${studioLocale==='ru'?'Мои подборки':'My collections'}</button><span>/</span><span>${esc(learningCollection.title)}</span>`;$('collectionLibraryLink').onclick=event=>jobCollections.open(event.currentTarget);document.querySelector('.stat').hidden=true;}
 if(savedOnly&&mode==='learn'){$('heading').textContent=uiLabel('Saved questions');$('intro').textContent=uiLabel('Your personal collection. Open a question to read, or practice the collection aloud.');}
 document.querySelectorAll('[data-open-question]').forEach(a=>{if(learningCollection)a.href='#q-'+a.dataset.openQuestion+'&collection='+encodeURIComponent(learningCollection.id);a.onclick=e=>{if(!isPlainLinkClick(e))return;e.preventDefault();activeLearningPath='';openQuestion(a.dataset.openQuestion);};});
 if($('continueReading'))$('continueReading').onclick=()=>openQuestion(lastQuestion);
 bindLearningControls();
 reader.sync({question:exact?byId.get(exact.dataset.answerId):null,catalog:main.classList.contains('is-catalog'),saved:savedOnly,reading:mode==='learn'});
}
const appBar=document.querySelector('.app-bar');
const optionsButton=document.createElement('button');optionsButton.id='readingOptions';optionsButton.setAttribute('aria-label',studioLocale==='ru'?'Чтение и размер текста':uiLabel('Reading preferences'));optionsButton.setAttribute('aria-haspopup','dialog');optionsButton.innerHTML=`<svg class="type-icon" width="21" height="18" viewBox="0 0 21 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M1 15 6 3l5 12M3 11h6m4.5-3.5Q19 5 19 10v5m0-4c-9-1-6.5 7.5 0 2.5"/></svg>`;
appBar.insertBefore(optionsButton,$('backToTop'));
const themeSwitch=document.createElement('button');themeSwitch.id='themeSwitch';themeSwitch.className='theme-switch';themeSwitch.type='button';themeSwitch.setAttribute('role','switch');themeSwitch.setAttribute('aria-label',uiLabel('Dark theme'));themeSwitch.setAttribute('aria-checked','false');
themeSwitch.innerHTML='<span class="theme-thumb" aria-hidden="true"></span><svg class="theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg class="theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13A8.6 8.6 0 0 1 11 3.5 8.7 8.7 0 1 0 20.5 13Z"/></svg>';
appBar.insertBefore(themeSwitch,$('backToTop'));themeSwitch.onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true,true);

$('readingOptions').onclick=()=>$('readingDialog').showModal();$('closeReading').onclick=()=>$('readingDialog').close();
$('readingDialog').addEventListener('close',()=>$('readingOptions').focus({preventScroll:true}));
$('readingSize').onchange=()=>{readingPreference.size=$('readingSize').value;applyReading(true);};
document.querySelectorAll('[data-default-format]').forEach(button=>button.onclick=()=>{readingPreference.format=button.dataset.defaultFormat;for(const [id,view] of studyViewChoices)if(view!=='guided')studyViewChoices.delete(id);saveOptional('abap-studio-study-views-v1',JSON.stringify(Object.fromEntries(studyViewChoices)));applyReading(true);render();});
$('focusReading').onchange=()=>{readingPreference.focus=$('focusReading').checked;applyReading(true);};
$('systemTheme').onchange=()=>applyTheme($('systemTheme').checked?'system':document.documentElement.dataset.theme,true,true);
document.querySelectorAll('[data-reading-layout]').forEach(button=>button.onclick=()=>{readingPreference.layout=button.dataset.readingLayout;studyViewChoices.clear();saveOptional('abap-studio-study-views-v1','{}');applyReading(true);render();});
$('view').addEventListener('click',event=>{
 const code=event.target.closest('[data-review-code]');
 if(code){
  const id=code.dataset.reviewCode;
  if(examplesByQuestion.has(id)){studyViewChoices.set(id,'developer');activeLearningPath='';openQuestion(id);}
  return;
 }
 const saveButton=event.target.closest('[data-save-question]');
 if(saveButton){toggleBookmark(saveButton);return;}
 const practiceButton=event.target.closest('[data-practice-question]');
 if(practiceButton){const q=byId.get(practiceButton.dataset.practiceQuestion);storeFilters();prefs.train={search:q.id,topic:q.topic,section:q.section,scope:'all',selection:'all'};mode='train';savedOnly=false;activeSession=null;restoreFilters();beginPractice([q.id],'recall');}
});
applyReading();applyTheme(document.documentElement.dataset.themeChoice||'system');
