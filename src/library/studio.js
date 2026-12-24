'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modules=readStudioData('study-data'),visuals=readStudioData('visual-data'),tracks=readStudioData('track-data');
const topics=readStudioData('topic-data'),topicById=new Map(topics.map(t=>[t.id,t]));
const placement=new Map(topics.flatMap(t=>t.sections.flatMap(section=>section.questionIds.map(id=>[id,{topic:t.id,section:section.id,topicTitle:t.title,sectionTitle:section.title}]))));
const quizzes=readStudioData('quiz-data'),quizByQuestion=new Map(quizzes.map(q=>[q.questionId,q]));
const all=modules.flatMap(m=>m.questions.map(q=>({...q,module:m.id,...placement.get(q.id),moduleTitle:placement.get(q.id).topicTitle+' / '+placement.get(q.id).sectionTitle}))),byId=new Map(all.map(q=>[q.id,q]));
const topicQuestions=t=>t.sections.flatMap(section=>section.questionIds.map(id=>byId.get(id)));
let state={},ratings={},mode='learn',libraryList=false,restoringRoute=false,savedOnly=false,lessonLibrary=false;
const answerWindows=new Map();
let listedQuestionIds=[],learningCollection=null;
const isPlainLinkClick=event=>event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey;
const answerViews={questions:'collapseAll',summary:'quickReview',answers:'expandAll'};
let answerDefault='summary';const answerOverrides=new Map();
try{const saved=localStorage.getItem('abap-studio-answer-view-v2');if(Object.hasOwn(answerViews,saved))answerDefault=saved;}catch{/* View selection also works without storage. */}
__LEARNING_APP__
const prefs={learn:{search:'',topic:'',section:'',scope:learningSettings.level,selection:'all'},train:{search:'',topic:'',section:'',scope:'all',selection:'all'}};
try{state=JSON.parse(localStorage.getItem('abap-study-progress-v1')||'{}');ratings=JSON.parse(localStorage.getItem('abap-study-ratings-v2')||'{}');if(!state||typeof state!=='object'||Array.isArray(state))state={};if(!ratings||typeof ratings!=='object'||Array.isArray(ratings))ratings={};}catch{state={};ratings={};$('notice').textContent='Browser storage is unavailable. Changes last only until you close this page.';}
function save(){try{localStorage.setItem('abap-study-progress-v1',JSON.stringify(state));localStorage.setItem('abap-study-ratings-v2',JSON.stringify(ratings));}catch{$('notice').textContent='Progress is in memory only and will be lost when this page closes.';}}
function storeFilters(){if(prefs[mode])for(const key of ['search','topic','section','scope','selection'])prefs[mode][key]=$(key).value;}
function sectionOptions(selected=''){const topic=topicById.get($('topic').value);$('section').innerHTML='<option value="">All subtopics</option>'+(topic?topic.sections.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join(''):'');$('section').disabled=!topic;$('section').value=selected;}
function restoreFilters(){for(const key of ['search','topic','scope','selection'])$(key).value=prefs[mode][key];sectionOptions(prefs[mode].section);}
function questionStatus(q,kind=practiceKind){
 if(kind==='quiz'){const item=quizByQuestion.get(q.id),attempt=item&&quizProgress.attempts[item.id];if(attempt?.tries>0)return attempt.lastCorrect?'complete':'retry';return item&&quizProgress.mastered.includes(item.id)?'complete':'new';}
 if(Number.isInteger(ratings[q.id]))return ratings[q.id]>=2?'complete':'retry';
 return state[q.id]?'complete':'new';
}
function filtered(includeSelection=true){
 const term=$('search').value.trim().toLowerCase(),topic=$('topic').value,section=$('section').value,scope=$('scope').value,selection=$('selection').value;
 const candidates=term?globalMatches(term).map(item=>item.q):topics.flatMap(topicQuestions);
 return candidates.filter(q=>(mode!=='learn'||!learningCollection||learningCollection.questionIds.includes(q.id))&&(mode!=='learn'||!savedOnly||savedQuestions.has(q.id))&&(!topic||topic===q.topic)&&(!section||section===q.section)&&(scope==='all'||scope===learningLevel(q))&&(mode==='learn'||!includeSelection||selection==='all'||questionStatus(q)===selection));
}
function focusDestination(id){
 const target=id?document.querySelector('#answer-'+id+' > h2, #q-'+id+' :is(h2,h3), #q-'+id+' .question-row-link'):$('heading');
 if(!target)return;
 if(!target.matches('a,button'))target.tabIndex=-1;
 target.focus({preventScroll:true});
 if(id&&!target.closest('.focused-card'))document.querySelector('#q-'+id).scrollIntoView({block:'start'});
 else window.scrollTo({top:0,behavior:'instant'});
 if(id&&questionFromSearch)markReadingPosition(target);
 else animateDestination();
}
function setMode(next,resume=false){if(next==='learn'&&mode==='train'&&jobCollections.find(activeSession?.collectionId)){jobCollections.study(activeSession.collectionId);return;}if(next==='train'&&learningCollection&&!resume){const item=learningCollection;learningCollection=null;mode='train';savedOnly=false;lessonLibrary=false;beginPractice(item.questionIds,'recall',item.title,'collection',item.id);return;}storeFilters();if(next==='train'&&mode==='learn'&&!resume){prefs.train={...prefs.learn};activeSession=null;}mode=next;if(next==='train'){savedOnly=false;lessonLibrary=false;}restoreFilters();render();routeSelection();focusDestination();}
function route(hash,replace=false){if(restoringRoute)return;const next=hash||location.pathname+location.search;if((hash&&location.hash===hash)||(!hash&&!location.hash))return;try{history[replace?'replaceState':'pushState'](null,'',next);}catch{/* Local file contexts may restrict history updates. */}}
function routeSelection(replace=false){const params=new URLSearchParams();if(mode==='learn'&&learningCollection)params.set('collection',learningCollection.id);if(mode==='train'){params.set('mode','train');params.set('kind',practiceKind);params.set('size',$('sessionLength').value);}else if(lessonLibrary)params.set('view','lessons');else if(savedOnly)params.set('view','saved');else if(libraryList&&!$('topic').value)params.set('view','list');for(const key of (mode==='train'?['topic','section','scope','selection','search']:['topic','section','scope','search'])){const value=$(key).value;if(value&&(value!=='all'||key==='scope'&&learningSettings.level!=='all'))params.set(key,value);}route(params.size?'#'+params:'',replace);}
function openTopic(id,section='',scope=mode==='learn'?topicScope():learningSettings.level){learningCollection=null;expandSelectedTopic(id);activeLearningPath='';lessonLibrary=false;savedOnly=false;if(!topicById.has(id))id='';storeFilters();questionFromSearch=false;mode='learn';prefs.learn={search:'',topic:id,section,scope,selection:'all'};restoreFilters();libraryList=!!id;render();routeSelection();focusDestination();}
function selectTopic(id,section=''){expandSelectedTopic(id);if(mode==='learn'){openTopic(id,section);return;}storeFilters();prefs.train={...prefs.train,search:'',topic:id,section};activeSession=null;restoreFilters();render();routeSelection();focusDestination();}
function openQuestion(id,fromSearch=false){if(!byId.has(id))return;if(fromSearch||!learningCollection?.questionIds.includes(id))learningCollection=null;if(fromSearch||!learningPaths.get(activeLearningPath)?.questionIds.includes(id))activeLearningPath='';markQuestionVisited(id);captureQuestionReturn();lessonLibrary=false;savedOnly=false;rememberQuestion(id);const q=byId.get(id);storeFilters();questionFromSearch=fromSearch;mode='learn';prefs.learn={search:id,topic:q.topic,section:q.section,scope:'all',selection:'all'};answerOverrides.set(id,true);restoreFilters();libraryList=true;render();route('#q-'+id+(activeLearningPath?'&path='+activeLearningPath:'')+(learningCollection?'&collection='+encodeURIComponent(learningCollection.id):''));focusDestination(id);}
__LIBRARY_APP__
// Original topic glyphs: one 24px grid, consistent strokes and recognizable SAP/ABAP concepts.
const iconPaths={
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l5 5',
 compare:'M4 5h16M8 3 4 5l4 2 M20 19H4m12 2 4-2-4-2 M4 10v4h5v-4z M15 10v4h5v-4z',
 zen:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M8 12h8',
 focus:'M3 4h18v16H3z M9 4v16 M12 9h6 M12 13h4',
 eye:'M2 12q10-16 20 0-10 16-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',

 odata:'M4 5h16v14H4Z M4 9h16 M10 12l-2 2 2 2 M14 12l2 2-2 2',
 forms:'M5 3h10l4 4v14H5Z M14 3v5h5 M8 12h8 M8 16h6',
 cpi:'M3 4h6v6H3Z M15 14h6v6h-6Z M9 7h8v4 M15 17H7v-4',
 iam:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5Z M8 11l3 3 5-6',
 ai:'M5 4h14v16H5Z M9 9l-2 3 2 3 M15 9l2 3-2 3 M2 8h3 M2 16h3 M19 8h3 M19 16h3 M9 2v2 M15 2v2 M9 20v2 M15 20v2',
 delivery:'M3 20v-1a6 6 0 0 1 12 0v1 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a3 3 0 0 1 0 6 M17 13c3 0 5 3 5 6',
 library:'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z',
 saved:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 lessons:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Z M12 6v14',
 folder:'M3 5h7l2 3h9v12H3Z M3 11h18',
 architect:'M12 2 2 7l10 5 10-5-10-5Z M2 12l10 5 10-5 M2 17l10 5 10-5',
 fiori:'M3 4h18v16H3Z M3 8h18 M7 12h3v4H7Z M14 12h3v4h-3Z',
 arrow:'M9 5l7 7-7 7',
 code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
 history:'M4 11a8 8 0 1 1 2 6 M4 5v6h6 M12 8v5l3 2',

 cloud:'M6 18H5.5a3.5 3.5 0 0 1 0-7H6a6 6 0 0 1 12 0a3.5 3.5 0 0 1 .5 7H18 M10 12l-3 3 3 3 M14 12l3 3-3 3',
 rap:'M8 3h8v7H8Z M12 10v4 M5.5 17v-3h13v3 M3 17h5v4H3Z M16 17h5v4h-5Z',
 core:'M8.5 7 2 10.5v7L8.5 21l6.5-3.5v-7Z M2 10.5 8.5 14l6.5-3.5 M8.5 14v7 M18 1.5l1 2.5 2.5 1-2.5 1L18 8.5 17 6l-2.5-1L17 4Z',
 cds:'M3 3h8v8H3Z M13 13h8v8h-8Z M3 6.5h8 M13 16.5h8 M7 11v6h6',
 abap:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z M3 8h18 M9 11l-3 3 3 3 M15 11l3 3-3 3',
 performance:'M21 5.5c0 1.7-4 3-9 3s-9-1.3-9-3 4-3 9-3 9 1.3 9 3Z M3 5.5v12c0 1.7 4 3 9 3s9-1.3 9-3v-12 M13.5 10.5l-4 4h5l-4 4',
 integration:'M2.5 6h5v12h-5Z M16.5 6h5v12h-5Z M8 9h8 M13.5 6.5 16 9l-2.5 2.5 M16 15H8 M10.5 12.5 8 15l2.5 2.5',
 quality:'M8 4H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3 M8 2h8v4H8Z M8 13l3 3 6-7',
 extension:'M9 7H3v14h18v-2h-2a3 3 0 0 1 0-6h2V7h-6 M9 7V5a3 3 0 0 1 6 0v2',
 interview:'M4 3h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H8l-5 4V4a1 1 0 0 1 1-1Z M8 17h8l5 4V9 M7 7h6 M7 10h3'
};
const iconMarkup = new Map();
function icon(key){
 if (!iconMarkup.has(key)) {
  const paths = (iconPaths[key] || iconPaths.abap).split(/ (?=M)/).map(part=>`<path d="${part}"/>`).join('');
  iconMarkup.set(key, `<span class="topic-icon" data-topic-icon="${key}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" focusable="false">${paths}</svg></span>`);
 }
 return iconMarkup.get(key);
}
__CODE_APP__
__LESSON_APP__
__READING_APP__
function references(m){return `<details class="references"><summary>Official references for this topic</summary><ul class="small">${m.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('')||'<li>Rehearsal prompts: use your own truthful experience.</li>'}</ul></details>`;}
let expandedNavTopic='',lastNavOutput='',lastNavTopic=null;
try{expandedNavTopic=localStorage.getItem('abap-studio-subtopics-v1')||'';}catch{/* Navigation remains usable without storage. */}
function expandSelectedTopic(id){
 if(!topicById.has(id)||expandedNavTopic===id)return;
 expandedNavTopic=id;saveOptional('abap-studio-subtopics-v1',id);
}
function nav(animate=true){
 const scope=topicScope();
 if(scope!==catalogScope)orderTopics(scope);
 const selected=$('topic').value,section=$('section').value;
 // Topic changes reveal their sections; manual collapse survives unrelated renders.
 if(selected!==lastNavTopic){lastNavTopic=selected;expandSelectedTopic(selected);}
 let output=`<div class="nav-library"><button class="nav-home ${!selected&&!savedOnly&&!lessonLibrary&&!learningCollection?'active':''}" data-topic="" ${!selected&&!savedOnly&&!lessonLibrary&&!learningCollection?'aria-current="page"':''}>${icon("library")}<span>All topics</span></button><button id="savedQuestionsNav" class="nav-saved ${savedOnly?'active':''}" ${savedOnly?'aria-current="page"':''}>${icon("saved")}<span>Saved questions</span><span class="nav-count">${savedQuestions.size}</span></button><button id="guidedLessonsNav" class="nav-saved ${lessonLibrary?'active':''}" ${lessonLibrary?'aria-current="page"':''}>${icon("lessons")}<span>Guided lessons</span><span class="nav-count">${lessons.length}</span></button><button id="jobCollectionsNav" class="nav-saved ${learningCollection?'active':''}" aria-haspopup="dialog">${icon("folder")}<span>${studioLocale==='ru'?'Мои подборки':'My collections'}</span></button>
  ${reader.compareButton('',true)}
  <a class="nav-tool" href="coding${location.protocol==='file:'?'.html':''}?lang=${studioLocale}">${icon('code')}<span>Live coding</span>${icon('arrow')}</a>
  <a class="nav-tool" href="interview${location.protocol==='file:'?'.html':''}?lang=${studioLocale}">${icon('interview')}<span>${studioLocale==='ru'?'Интервьюер':'Interviewer'}</span>${icon('arrow')}</a></div>`;
 const level=learningLevels.get(scope);
 if(level)output+=`<p class="nav-level">${studioLocale==='ru'?'Уровень':'Level'} · ${esc(learningText(level,'title'))}</p>`;
 for(const t of libraryTopics){
  const expanded=expandedNavTopic===t.id,current=selected===t.id,active=current&&(!section||!expanded);
  output+=`<div class="nav-topic-row ${current?'is-current-topic':''}"><button data-topic="${t.id}" class="nav-topic ${active?'active':''}" ${active?'aria-current="page"':''}>${icon(t.icon)}<span class="nav-title">${esc(t.title)}</span><span class="nav-count">${topicCounts.get(t.id)}</span></button><button class="nav-disclosure" data-expand-topic="${t.id}" aria-expanded="${expanded}" aria-controls="subtopics-${t.id}" aria-label="Subtopics: ${esc(t.title)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg></button></div><div class="nav-subtopics" id="subtopics-${t.id}" ${expanded?'':'hidden'}>${t.sections.map(x=>`<button data-topic="${t.id}" data-section="${x.id}" class="nav-section ${current&&section===x.id?'active':''}" ${current&&section===x.id&&expanded?'aria-current="page"':''}><span class="nav-section-title">${esc(x.title)}</span><span class="nav-count">${sectionCounts.get(x)}</span></button>`).join('')}</div>`;
 }
 // Preserve DOM, keyboard focus and scroll when only the main content changes.
 if(output===lastNavOutput)return;
 const previousNav=animate?navMotionSnapshot():null;
 const sidebar=document.querySelector('aside'),scrollTop=sidebar.scrollTop;
 const subtopicScroll=new Map([...$('segments').querySelectorAll('.nav-subtopics')].map(group=>[group.id,group.scrollTop]));
 $('segments').innerHTML=output;lastNavOutput=output;
 $('savedQuestionsNav').onclick=openSavedQuestions;$('guidedLessonsNav').onclick=openLessonLibrary;
 $('segments').querySelectorAll('.nav-subtopics').forEach(group=>{group.scrollTop=subtopicScroll.get(group.id)||0;});
 $('segments').querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{selectTopic(b.dataset.topic,b.dataset.section||'');document.querySelector('aside').classList.remove('nav-open');$('menuToggle').setAttribute('aria-expanded','false');});
 $('segments').querySelectorAll('[data-expand-topic]').forEach(button=>button.onclick=()=>{
  expandedNavTopic=expandedNavTopic===button.dataset.expandTopic?'':button.dataset.expandTopic;
  saveOptional('abap-studio-subtopics-v1',expandedNavTopic);nav(false);
  $('segments').querySelector(`[data-expand-topic="${button.dataset.expandTopic}"]`).focus({preventScroll:true});
 });
 sidebar.scrollTop=scrollTop;animateNavSelection(previousNav);
}
function breadcrumbs(){const topic=topicById.get($('topic').value),section=topic?.sections.find(x=>x.id===$('section').value);$('breadcrumbs').innerHTML='<button id="homeCrumb">Topics</button>'+(topic?`<span>/</span><button id="topicCrumb">${esc(topic.title)}</button>`:'')+(section?`<span>/</span><span>${esc(section.title)}</span>`:'');$('homeCrumb').onclick=()=>openTopic('');if(topic)$('topicCrumb').onclick=()=>openTopic(topic.id);}
function answerIsOpen(id){return answerOverrides.has(id)?answerOverrides.get(id):answerDefault==='answers';}
function syncAnswerDisplay(){
 for(const [view,id] of Object.entries(answerViews)){
  $(id).setAttribute('aria-pressed',String(answerDefault===view));
  $(id).onclick=()=>setAnswerDisplay(view);
 }
}
function setAnswerDisplay(value){
 answerDefault=value;
 answerOverrides.clear();
 saveOptional('abap-studio-answer-view-v2',value);
 render();
 $(answerViews[value]).focus({preventScroll:true});
}
function learn(){
 listedQuestionIds=[];
 if(lessonLibrary){renderLessonLibrary();return;}
 const qs=filtered(),topic=topicById.get($('topic').value),showList=savedOnly||libraryList||topic||$('search').value.trim();
 if(!showList){renderCatalog(qs);return;}
 const ranked=$('search').value.trim()&&learningSettings.sort!=='id';
 const groups=[];for(const t of (learningCollection?topics:libraryTopics))for(const section of t.sections){const members=qs.filter(q=>q.topic===t.id&&q.section===section.id);if(members.length)groups.push({topic:t,section,questions:ranked?members:orderedLearningQuestions(members)});}
 if(ranked)groups.sort((a,b)=>qs.indexOf(a.questions[0])-qs.indexOf(b.questions[0]));
 const exact=qs.length===1&&byId.has($('search').value.trim().toUpperCase())?qs[0]:null;
 if(exact){$('view').innerHTML=focusedQuestion(exact);bindFocusedQuestion(exact);return;}
 listedQuestionIds=groups.flatMap(group=>group.questions.map(q=>q.id));
 const windowKey=listedQuestionIds.join(','),limit=answerWindows.get(windowKey)||20;
 let remaining=answerDefault==='answers'?limit:qs.length;
 const visibleGroups=groups.map(group=>{const questions=group.questions.slice(0,remaining);remaining=Math.max(0,remaining-questions.length);return {...group,totalQuestions:group.questions.length,questions};}).filter(group=>group.questions.length);
 const moreAnswers=answerDefault==='answers'&&qs.length>limit;

 $('view').innerHTML=(qs.length&&topic&&!$('section').value&&!$('search').value.trim()&&!savedOnly?topicStartingPath(topic):'')+`<div class="answer-toolbar"><div class="answer-toggle" role="group" aria-label="Question display"><button id="collapseAll" aria-pressed="false">Questions only</button><button id="quickReview" aria-pressed="false">Short answers</button><button id="expandAll" aria-pressed="false">Full answers</button></div><span class="list-count">${qs.length} ${qs.length===1?'question':'questions'}</span></div>`+(qs.length?visibleGroups.map(g=>`<section class="question-group"><div class="section-heading"><h3>${topic?'':esc(g.topic.title)+' / '}${esc(g.section.title)}</h3><p class="small subtle">${g.totalQuestions} questions</p></div>${g.questions.map(q=>answerDefault!=='answers'?questionListRow(q):`<article class="card" id="q-${q.id}"><div class="meta"><a class="question-id" href="#q-${q.id}" data-open-question="${q.id}">${q.id} &nearr;</a>${learningBadge(q)}${questionActions(q)}</div><h3 tabindex="-1"><a href="#q-${q.id}" data-open-question="${q.id}">${esc(q.question)}</a></h3>${answer(q)}${reader.relatedLinks(q)}${questionReferences(q)}</article>`).join('')}</section>`).join(''):'<div class="card empty"><h3>No questions in this view</h3><p>Clear the text filter, choose another topic, or use the global search above to search every topic.</p></div>');
 if(moreAnswers){
  $('view').insertAdjacentHTML('beforeend',`<div class="answer-pagination controls"><span><span>Answers shown</span> ${limit} / ${qs.length}</span><button id="moreAnswers">Load more answers</button></div>`);
  $('moreAnswers').onclick=()=>{const nextId=listedQuestionIds[limit];answerWindows.set(windowKey,limit+20);render();const next=document.querySelector(`#q-${nextId} [data-open-question]`);next?.focus({preventScroll:true});next?.scrollIntoView({block:'start'});};
 }
 syncAnswerDisplay();
 if(!qs.length){
  if($('scope').value!=='all'&&!$('search').value.trim()&&!savedOnly&&!learningCollection){
   const empty=$('view').querySelector('.empty');
   empty.querySelector('p').textContent=studioLocale==='ru'?'В этом разделе нет вопросов выбранного уровня.':'There are no questions at this level in this section.';
   empty.insertAdjacentHTML('beforeend',catalogLevelStatus());
  }else if(savedOnly&&!$('search').value){
   $('view').querySelector('.empty p').textContent=studioLocale==='ru'?'Нажмите на закладку рядом с вопросом, чтобы вернуться к нему позже.':'Use the bookmark next to any question to find it here later.';
  }
  return;
 }
 $('view').insertAdjacentHTML('beforeend','<button id="practiceSelection">Practice this selection</button>');
 $('practiceSelection').onclick=()=>{if(learningCollection){setMode('train');return;}storeFilters();const ids=filtered().map(q=>q.id);prefs.train={...prefs.learn};activeSession=null;practiceKind='recall';if(savedOnly){savedOnly=false;mode='train';restoreFilters();beginPractice(ids,'recall');}else setMode('train');};
}
function shuffled(items){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
function render(){document.querySelector('main').classList.toggle('in-session',mode==='train'&&!!activeSession);const topic=topicById.get($('topic').value),section=topic?.sections.find(x=>x.id===$('section').value),progressQuestions=topic?topicQuestions(topic):all,ready=progressQuestions.filter(q=>state[q.id]).length;$('readyCount').textContent=ready+' / '+progressQuestions.length;$('progress').value=ready/progressQuestions.length*100;document.querySelector('.stat').hidden=mode!=='learn'||!topic||!ready;$('heading').textContent=mode==='learn'?(section?section.title:topic?topic.title:libraryList?'Question library':'Interview topics'):'Practice';$('intro').textContent=mode==='learn'?(topic&&!section?topic.description:''):'Choose a format, practice a short session, then review what needs another attempt.';practiceSetup();for(const x of ['learn','train']){$(x+'Tab').classList.toggle('active',x===mode);$(x+'Tab').setAttribute('aria-pressed',String(x===mode));}$('resumePractice').hidden=mode!=='learn'||!activeSession||activeSession.done;nav();breadcrumbs();if(mode==='learn')learn();else practice();syncCalmView();}
for(const key of ['search','topic','section','scope','selection'])$(key).addEventListener(key==='search'?'input':'change',()=>{if(key==='topic'){sectionOptions();libraryList=!!$('topic').value;}if(mode==='train')activeSession=null;questionFromSearch=false;if(key==='scope'){learningSettings.level=$('scope').value;saveLearningSettings();}storeFilters();render();routeSelection(key==='search');});for(const x of ['learn','train'])$(x+'Tab').onclick=()=>setMode(x);
$('learningSort').value=learningSettings.sort;$('learningSort').onchange=()=>{learningSettings.sort=$('learningSort').value;saveLearningSettings();render();};
$('clearFilters').onclick=()=>{learningCollection=null;learningSettings.level='all';learningSettings.sort='recommended';$('learningSort').value='recommended';saveLearningSettings();prefs[mode]={search:'',topic:'',section:'',scope:'all',selection:'all'};restoreFilters();if(mode==='train')activeSession=null;questionFromSearch=false;libraryList=false;savedOnly=false;lessonLibrary=false;$('advancedSettings').open=false;render();routeSelection();};
document.querySelector('.skip-link').onclick=e=>{e.preventDefault();$('mainContent').focus({preventScroll:true});window.scrollTo(0,0);};

document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY|A/.test(e.target.tagName)||mode!=='train'||!activeSession||activeSession.done)return;if(e.key===' '&&activeSession.kind==='recall'&&!activeSession.revealed){e.preventDefault();$('revealPractice')?.click();}});
__SEARCH_APP__
__QUIZ_APP__
__MOTION_APP__
const {resetInteractiveScene, interactiveLesson, interactiveLessonOverview} = createInteractiveScenes({
 $, esc, byId, lessonById, lessonsByQuestion, reducedMotion, playMotion
});
__CALM_APP__
__COLLECTION_APP__
const reader=createHorizon({$,esc,icon,all,byId,openTopic,openQuestion,openSavedQuestions,
 questionSequence,globalMatches,readingParagraphs,applyReading,readingPreference});
restoreFilters();
function loadRoute(focus=false){
 restoringRoute=true;
 try{
  if($('searchDialog').open){searchRouteClosing=true;$('searchDialog').close();}
  reader.closeComparison();
  const hash=location.hash;const collectionParams=new URLSearchParams(hash.startsWith('#q-')?hash.slice(3).split('&').slice(1).join('&'):hash.slice(1));if(learningCollection||collectionParams.has('collection'))questionReturn=null;learningCollection=jobCollections.find(collectionParams.get('collection'));if(hash.startsWith('#q-')){try{const [ident,...options]=hash.slice(3).split('&');activeLearningPath=new URLSearchParams(options.join('&')).get('path')||'';const id=decodeURIComponent(ident);if(byId.has(id)){openQuestion(id);return;}}catch{/* Fall back to a usable view for malformed external fragments. */}}
  const params=new URLSearchParams(hash.slice(1));if(!hash||['topic','mode','search','scope','view','collection'].some(key=>params.has(key))){
   // Older bookmarks grouped all OData questions under Integration.
   if(params.get('topic')==='integration'){
    const section=params.get('section'),search=params.get('search')||'';
    if(section==='integration-odata'||(!section&&searchTokens(search).some(word=>/^odata[0-9]*$/.test(word)))){
     params.set('topic','odata');params.delete('section');
    }
   }
   const topic=topicById.get(params.get('topic')),section=topic?.sections.some(x=>x.id===params.get('section'))?params.get('section'):'';
   const nextMode=params.get('mode')==='train'?'train':'learn',nextPrefs={topic:topic?.id||'',section,search:(params.get('search')||'').slice(0,160),scope:params.get('scope')==='Senior'?'Advanced':learningLevels.has(params.get('scope'))?params.get('scope'):params.has('scope')?'all':learningSettings.level,selection:['new','retry'].includes(params.get('selection'))?params.get('selection'):'all'},nextKind=params.get('kind')==='quiz'?'quiz':'recall';
   if(nextMode==='train'&&activeSession&&(activeSession.kind!==nextKind||['topic','section','search','scope','selection'].some(key=>prefs.train[key]!==nextPrefs[key])))activeSession=null;
   mode=nextMode;savedOnly=mode==='learn'&&params.get('view')==='saved';lessonLibrary=mode==='learn'&&params.get('view')==='lessons';prefs[mode]=nextPrefs;questionFromSearch=false;
   activeLearningPath='';if(mode==='learn'){prefs.learn.selection='all';}else practiceKind=nextKind;
   restoreFilters();$('sessionLength').value=['5','10','20','all'].includes(params.get('size'))?params.get('size'):'10';$('advancedSettings').open=mode==='train'&&(prefs.train.scope!=='all'||!!prefs.train.search);libraryList=!!learningCollection||!!topic||params.get('view')==='list';render();if(focus)focusDestination();
  }else{render();if(focus)focusDestination();}
 }finally{restoringRoute=false;}
}
loadRoute(topicChosen);let routeFrame=0;function locationChanged(){cancelAnimationFrame(routeFrame);routeFrame=requestAnimationFrame(()=>loadRoute(true));}
window.addEventListener('hashchange',locationChanged);window.addEventListener('popstate',locationChanged);
