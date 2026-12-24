// Global search has its own state and never narrows or resets a practice session.
let searchShowBroader=false;
let searchQuery='',searchLimit=20,searchOpener=null,searchDestination=null,questionFromSearch=false,searchRouteClosing=false;
const {searchTokens} = StudyTerms;
// Prefer a section's own questions for broad topic names.
const searchSubjects=new Map(Object.entries({
 architecture:'ARCH',architect:'ARCH',ui5:'FIORI',draft:'RAP',oop:'OO',hana:'SQL',s4hana:'ARCH',
 eml:'RAP',badi:'ENH',enhancement:'ENH',workflow:'RICEFW',gateway:'ODATA',pattern:'PAT',save:'RAP',optimization:'SQL',
 performance:'SQL',trace:'SQL',testing:'TEST',forms:'FORM',adobe:'FORM',planviz:'HANA',
 iflow:'CPI',groovy:'CPI',processdirect:'CPI',mcp:'AI',mentoring:'LEAD',sdd:'LEAD'
}));
let searchIndex,previousSearch,indexBuilder;
const searchVocabulary=new Map();
// A small directory of editor-selected terms is independent of the full text index.
// A direct label has the highest rank in globalMatches, even when it is an alias.
const searchLabels=new Map();
let directDirectory;
function questionLabels(q){
 if(!searchLabels.has(q.id)){
  searchLabels.set(q.id,StudyTerms.concepts(curriculum.questions[q.id]?.keywords));
 }
 return searchLabels.get(q.id);
}
function searchSymbols(input){
 return input.toLowerCase().match(/[%$][a-z_]\w*|#(?:filter(?:_and_result)?|result|check|change_set|isolated|for_action|composite)\b/g)||[];
}
function directMatches(input){
 const phrase=input.trim().slice(0,160);
 if(!phrase)return [];
 if(!directDirectory){
  directDirectory=new Map();
  for(const q of all){
   for(const label of new Set(questionLabels(q))){
    if(!label)continue;
    if(!directDirectory.has(label))directDirectory.set(label,[]);
    directDirectory.get(label).push(q);
   }
  }
  for(const rows of directDirectory.values())rows.sort((a,b)=>compareStudyIds(a.id,b.id));
 }
 const key=searchSymbols(phrase).length?phrase.toLowerCase():StudyTerms.concepts([phrase])[0];
 const questions=directDirectory.get(key);
 if(!questions)return [];
 const terms=StudyTerms.terms(searchTokens(phrase));
 return questions.slice(0,searchLimit).map(q=>({q,terms,match:{label:uiLabel('Answer'),text:q.answer}}));
}
function makeSearchField(label,text,weight,substantive=true,codeExample=''){
 const words=text?searchTokens(text):[],keys=new Set(words);
 for(const key of keys)searchVocabulary.set(key,(searchVocabulary.get(key)||0)+1);
 return {label,text:String(text||''),weight,substantive,codeExample,keys,phrase:' '+words.join(' ')+' '};
}
// Build incrementally during idle time. An immediate search can finish
// the same iterator synchronously, including in file:// and older browsers.
function* indexedQuestions(){
 const alternateContent=alternateSearchData();
 const alternateSearchQuestions=new Map(alternateContent['study-data'].flatMap(module=>module.questions.map(q=>[q.id,q])));
 yield;
 // Many cards share the same topic, source or code example.
 const codeFields=new Map(), sharedFields=new Map();
 function indexedField(label, text, weight, substantive=true){
  if(substantive && text)return makeSearchField(label,text,weight);
  const key=label+'|'+weight+'|'+text;
  const cached=sharedFields.get(key);
  if(!cached){
   const field=makeSearchField(label,text,weight,substantive);
   sharedFields.set(key,field);
   return field;
  }
  for(const term of cached.keys)searchVocabulary.set(term,searchVocabulary.get(term)+1);
  return cached;
 }
 const skillLabels=new Map(topicFamilies.flatMap(skill=>skill.topics.map(id=>[id,skill.title+' '+skill.titleRu])));
 const alternateTopics=alternateContent['topic-data'];
 const alternatePlacement=new Map((alternateTopics||[]).flatMap(topic=>topic.sections.flatMap(section=>
  section.questionIds.map(id=>[id,topic.title+' '+section.title]))));
 const index=[];
 for(const q of all){
  const alternate=alternateSearchQuestions.get(q.id)||{};
  const subject=q.id.split('-')[0];
  const labels=questionLabels(q);
  const category={ARCH:'architecture architect',OO:'oop',PAT:'pattern',SQL:'query запрос',TEST:'testing'}[subject]||'';
  const fields=[
   [uiLabel('Question'),q.question,160],[uiLabel('Answer'),q.answer,112],[uiLabel('Example'),q.detail,94],[uiLabel('Common mistake'),q.pitfall,66],
   ...['question','answer','detail','pitfall'].map((key,i)=>['EN / RU',alternate[key]||'',[160,112,94,66][i]]),
   [uiLabel('Topic'),[q.topicTitle,q.sectionTitle,subject,category].join(' '),22,false],
   ['EN / RU',alternatePlacement.get(q.id)||'',22,false],
   [uiLabel('Topic'),skillLabels.get(q.topic)||'',10,false],
   [uiLabel('Follow-up'),[...q.followups||[],...q.signals||[],q.evidence||''].join(' '),55],
   ['EN / RU',[...alternate.followups||[],...alternate.signals||[],alternate.evidence||''].join(' '),55],
   [uiLabel('Reference'),(q.references||[]).map(r=>r.title+' '+r.note).join(' '),10,false],
   ['EN / RU',(alternate.references||[]).map(r=>r.title+' '+r.note).join(' '),10,false],
   [uiLabel('Guided lesson'),(lessonsByQuestion.get(q.id)||[]).map(lesson=>[lesson.title,lesson.scenario,lesson.goal,...lesson.steps.map(step=>step.title+' '+step.explanation)].join(' ')).join(' '),80],
   [uiLabel('Diagram'),(visualsByQuestion.get(q.id)||[]).map(v=>v.title+' '+v.caption).join(' '),64]
  ].map(args=>indexedField(...args));
  for(const sample of typeof examplesByQuestion==='undefined'?[]:examplesByQuestion.get(q.id)||[]){
   if(!codeFields.has(sample.id))codeFields.set(sample.id,makeSearchField(uiLabel('Code'),sample.code,101,true,sample.id));
   fields.push(codeFields.get(sample.id));
  }
  const keywords=labels.length?makeSearchField(uiLabel('Topic'),labels.join(' '),15,false):null;
  if(keywords)fields.push(keywords);
  const keys=new Set();
  for(const field of fields)for(const key of field.keys)keys.add(key);
  index.push({q,fields,labels,keywords,keys});
  yield;
 }
 searchIndex=index;
}
function getSearchIndex(deadline){
 if(searchIndex)return searchIndex;
 indexBuilder??=indexedQuestions();
 do{
  if(indexBuilder.next().done)break;
 }while(!deadline||deadline.timeRemaining()>3);
 return searchIndex;
}
let searchSliceQueued = false;
function warmSearch() {
 if (searchIndex || document.hidden || searchSliceQueued) return;
 searchSliceQueued = true;
 const resume = deadline => {
  searchSliceQueued = false;
  if (searchIndex || document.hidden) return;
  // Yield between slices so a pending scroll or keystroke takes priority.
  const end = performance.now() + 9;
  getSearchIndex({timeRemaining: () => Math.min(
   deadline ? deadline.timeRemaining() : Infinity, end - performance.now() + 3
  )});
  if (!searchIndex) warmSearch();
 };
 if (typeof requestIdleCallback === 'function') requestIdleCallback(resume, {timeout: 300});
 else setTimeout(resume, 16);
}
function globalMatches(query){
 const input=String(query).slice(0,160).trim().replace(/^#q-(?=[a-z]+-?\d+$)/i,'');
 const words=searchTokens(input);
 if(!words.length)return [];
 const symbols=searchSymbols(input);
 const key=words.join(' ')+'|'+symbols.join(' ');
 if(previousSearch?.key===key)return previousSearch.matches;
 const id=StudyTerms.identifier(words.join(' '));
 if(id){
  const prefix=id.split('-')[0]+'-';
  const exact=all.find(q=>q.id===id);
  if(exact)return [{q:exact,match:{label:uiLabel('Answer'),text:exact.answer},score:1000,tier:0,terms:[]}];
  if(all.some(q=>q.id.startsWith(prefix)))return [];
 }
 const index=getSearchIndex();
 const requested=StudyTerms.terms(words);
 // A role alone asks for the architect bank. Preserve specific qualifiers such as
 // migration or integration when the user is looking for a narrower scenario.
 const role=requested.includes('architect')&&requested.every(term=>['architect','sap','solution','решений','abap'].includes(term));
 const variants=(role?['architect']:requested).map(term=>StudyTerms.searchVariants(term,searchVocabulary));
 const terms=variants.map(item=>item.word),corrected=variants.filter(item=>item.corrected).map(item=>item.word);
 const covers=(keys,item)=>item.keys.some(key=>keys.has(key));
 const phrase=' '+terms.join(' ')+' ';
 const concept=terms.join(' ');
 const labelQuery=symbols.length?input.trim().toLowerCase():concept;
 const skill=topicFamilies.find(group=>StudyTerms.concepts([group.title,group.titleRu]).includes(concept));
 const subjects=terms.map(term=>searchSubjects.get(term)||term.toUpperCase());
 const matches=[];
 for(const entry of index){
  if(!variants.every(item=>covers(entry.keys,item)))continue;
  // An OData option, RAP component or CDS enum is significant. The normalized
  // keyword SELECT must not turn a $select query into a list of SQL examples.
  if(symbols.length&&!symbols.every(token=>entry.fields.some(field=>field.text.toLowerCase().includes(token))))continue;
  let best,score=0,tier=3;
  for(const field of entry.fields){
   let count=0;
   for(const item of variants)if(covers(field.keys,item))count++;
   if(!count)continue;
   const together=count===terms.length,exact=together&&field.phrase.includes(phrase);
   const level=field.substantive?(exact?0:together?1:2):2;
   const symbolMatch=symbols.length&&symbols.every(symbol=>field.text.toLowerCase().includes(symbol));
   const value=field.weight+count*35+(together?100:0)+(exact?60:0)+(symbolMatch?75:0);
   if(level<tier||level===tier&&value>score){best=field;score=value;tier=level;}
  }
  const subject=entry.q.id.split('-')[0];
  // A subject is often implicit in its own questions. For example, a reader
  // asking for "OData $expand" needs the query option even if the answer
  // does not spell out "OData" a second time.
  const focus=variants.filter(term=>term.word.toUpperCase()!==subject &&
    !(subject==='SQL'&&['query','запрос'].includes(term.word)));
  if(focus.length&&focus.length<variants.length){
   for(const field of [entry.fields[0],entry.fields[4],entry.fields[1],entry.fields[5]]){
    if(!focus.every(term=>covers(field.keys,term)))continue;
    if(symbols.length&&!symbols.every(token=>field.text.toLowerCase().includes(token)))continue;
    const contiguous=field.phrase.includes(' '+focus.map(term=>term.word).join(' ')+' ');
    const focusedTier=contiguous?0:1;
    const focusedScore=field.weight+focus.length*35+100+(symbols.length?75:0)+(contiguous?60:0);
    if(tier>focusedTier||tier===focusedTier&&focusedScore>score){
     tier=focusedTier;score=focusedScore;best=field;
    }
    break;
   }
  }
  if(subject==='TEST'&&terms.includes('abap')&&terms.includes('unit'))score+=38;
  if(subjects.includes(subject)&&subject.length>1){
   score+=38;
   if(terms.length===1&&['architect','architecture','oop','pattern','testing'].includes(terms[0])){
    tier=0;score=500;best=entry.fields[1];
   }
  }
  // A named skill is a shortcut to its reading topics. Specific queries
  // still rank the original title, answer, examples and code independently.
  if(skill?.topics.includes(entry.q.topic)){tier=0;score+=180;best=entry.fields[1];}
  if(entry.labels.includes(labelQuery)){tier=0;score=900;best=entry.fields[1];}
  if(best===entry.keywords)best=entry.fields[1];
  if(best===entry.fields[0]||best===entry.fields[4])best=entry.fields[1];
  matches.push({q:entry.q,match:best,score,tier,terms,corrected});
 }
 matches.sort((a,b)=>a.tier-b.tier||b.score-a.score||compareStudyIds(a.q.id,b.q.id));
 previousSearch={key,matches};
 return matches;
}
function searchIncludes(token,terms){
 return searchTokens(token).some(word=>terms.some(term=>word===term||term.length>=4&&word.startsWith(term)));
}
function searchExcerpt(text,terms){
 if(!terms.length)return text.slice(0,230)+(text.length>230?'…':'');
 const clean=text.replace(/\s+/g,' '),words=clean.matchAll(/[\p{L}\p{N}]+/gu);
 let at=0;
 for(const word of words)if(searchIncludes(word[0],terms)){at=word.index;break;}
 const start=Math.max(0,at-65),end=Math.min(clean.length,start+230);
 return (start?'…':'')+clean.slice(start,end)+(end<clean.length?'…':'');
}
function searchHighlight(text,terms){
 if(!terms.length)return esc(text);
 return text.split(/([\p{L}\p{N}]+)/gu).map((part,i)=>i%2&&searchIncludes(part,terms)?'<mark>'+esc(part)+'</mark>':esc(part)).join('');
}
function resultItems(items){
 return items.map(({q,match,terms})=>`<li><button class="search-result" data-search-result="${q.id}"${match.codeExample?` data-search-code="${esc(match.codeExample)}"`:''}><span class="search-result-meta">${q.id} &middot; ${esc(q.topicTitle)} / ${esc(q.sectionTitle)}</span><strong>${searchHighlight(q.question,terms)}</strong><span class="search-snippet"><span class="match-label">${esc(match.label)}</span> ${searchHighlight(searchExcerpt(match.text,terms),terms)}</span></button>${reader.quickButton(q.id)}</li>`).join('');
}
function resultGroup(tier,items,early=false){
 if(!items.length)return '';
 const heading=['Closest matches','All search words','Broader matches'][tier];
 return `<section class="search-match-group" data-match-tier="${tier}"${early?' data-early':''}><h3>${uiLabel(heading)}</h3><ol class="search-results">${resultItems(items)}</ol></section>`;
}
function renderGlobalSearch(completeEarly=false){
 const matches=globalMatches(searchQuery),strong=matches.filter(item=>item.tier<2),broader=matches.filter(item=>item.tier===2);
 const pool=strong.length&&!searchShowBroader?strong:matches,shown=pool.slice(0,searchLimit);
 $('clearGlobalSearch').hidden=!searchQuery;
 $('globalSearchCount').textContent=searchQuery.trim()?(studioLocale==='ru'?`Найдено: ${localeCount(matches.length,'question')}. Поиск по всем темам (${topics.length}).`:`${matches.length} ${matches.length===1?'question':'questions'} found across all ${topics.length} topics`):(studioLocale==='ru'?`Поиск по библиотеке: ${localeCount(all.length,'question')}, ответы, уроки, примеры и источники.`:`Search all ${all.length} questions, answers, guided lessons, examples and references.`);
 if(matches[0]?.corrected?.length)$('globalSearchCount').textContent+=' · '+uiLabel('Spelling suggestion')+' — '+matches[0].corrected.join(', ');
 const empty=!searchQuery.trim()?`<div class="search-empty"><h3>${uiLabel('Find a concept, not just a topic')}</h3><p>${uiLabel('Try a question ID, an acronym or a few words.')}</p><div class="search-examples">${['RAP save','OData vs RFC','Fiori elements','SELECT SINGLE','ARCH-01'].map(term=>`<button data-search-example="${esc(term)}">${esc(term)}</button>`).join('')}</div><p class="small subtle">${uiLabel('Topic, difficulty and practice filters do not limit this search.')}</p></div>`:!matches.length?`<div class="search-empty"><h3>${uiLabel('No matching questions')}</h3><p>${uiLabel('Try fewer words, an acronym such as EML or RFC, or a question ID. You are already searching every topic.')}</p></div>`:'';
 const results=$('globalResults');
 const extra=strong.length&&broader.length&&(searchShowBroader||shown.length>=strong.length)?`<button class="search-broader" data-search-broader aria-expanded="${searchShowBroader}">${searchShowBroader?uiLabel('Hide broader matches'):uiLabel('Show broader matches')} (${broader.length})</button>`:'';
 // Extend the current list in place. A focused result or an open Quick View
 // must survive the transition from an exact hit to the complete matches.
 const early=completeEarly?[...results.querySelectorAll('[data-early] [data-search-result]')]:[];
 const append=early.length && early.every((button,i)=>shown[i]?.tier===0 && shown[i].q.id===button.dataset.searchResult);
 const groups=[0,1,2].map(tier=>shown.filter(item=>item.tier===tier));
 if(append){
  const first=results.querySelector('[data-early]');
  first.removeAttribute('data-early');
  first.querySelector('ol').insertAdjacentHTML('beforeend',resultItems(groups[0].slice(early.length)));
  results.insertAdjacentHTML('beforeend',resultGroup(1,groups[1])+resultGroup(2,groups[2])+extra);
 }else{
  results.innerHTML=empty || groups.map((items,tier)=>resultGroup(tier,items)).join('')+extra;
 }
 $('moreSearchResults').hidden=pool.length<=shown.length;$('moreSearchResults').textContent=`${studioLocale==='ru'?`Ещё результаты (${shown.length} из ${pool.length})`:`Show more results (${shown.length} of ${pool.length})`}`;
 document.querySelector('[data-search-broader]')?.addEventListener('click',()=>{searchShowBroader=!searchShowBroader;searchLimit=searchShowBroader?Math.max(searchLimit,strong.length+20):20;renderGlobalSearch();document.querySelector('[data-search-broader]')?.focus();});
 document.querySelectorAll('[data-search-example]').forEach(b=>b.onclick=()=>{$('globalSearchInput').value=b.dataset.searchExample;updateGlobalSearch();$('globalSearchInput').focus();});
}
$('globalResults').addEventListener('click',event=>{
 const button=event.target.closest('[data-search-result]');
 if(!button)return;
 searchDestination=button.dataset.searchResult;
 if(button.dataset.searchCode){
  exampleChoices.set(searchDestination,button.dataset.searchCode);
  studyViewChoices.set(searchDestination,'developer');
 }
 $('searchDialog').close();
});
// A reader can type while the two-language index is still being prepared.
// Finish the same iterator in small tasks and only display the latest query.
let searchTimer=0, searchFrame=0, searchIntent='';
function cancelSearchTurn(){
 clearTimeout(searchTimer);
 cancelAnimationFrame(searchFrame);
 searchTimer=0;
 searchFrame=0;
}
function queueSearchTurn(){
 // A frame keeps the visible dialog progressing when nested timers are delayed.
 // The first callback cancels its partner before doing any work.
 searchTimer=setTimeout(finishPendingSearch,0);
 searchFrame=requestAnimationFrame(finishPendingSearch);
}
function cancelPendingSearch(){
 cancelSearchTurn();
 searchIntent='';
 $('globalResults').removeAttribute('aria-busy');
}
function advanceSearchIndex(){
 const end=performance.now()+9;
 return getSearchIndex({timeRemaining:()=>end-performance.now()+3});
}
// A search opened just after load can get ahead of idle callbacks.
// Use the time before the first keystroke without changing the displayed results.
function prepareOpenSearch(){
 if(searchIndex || searchTimer || document.hidden || !$('searchDialog').open)return;
 const next=setTimeout(prepareOpenSearch,0);
 if(advanceSearchIndex())clearTimeout(next);
}
function finishPendingSearch(){
 cancelSearchTurn();
 const input=$('globalSearchInput');
 if(!$('searchDialog').open){cancelPendingSearch();return;}
 // Let the browser's minimum timer delay elapse while this slice runs.
 queueSearchTurn();
 if(!advanceSearchIndex())return;
 const intent=searchIntent;
 cancelPendingSearch();
 renderGlobalSearch(true);
 if(document.activeElement!==input)return;
 const first=$('globalResults').querySelector('[data-search-result]');
 if(intent==='open')first?.click();
 if(intent==='focus')first?.focus();
}
function showLatestSearch(){
 const term=searchQuery.trim().replace(/^#q-/i,'');
 // Exact question links have no dependency on the text index.
 if(!term||searchIndex||byId.has(StudyTerms.identifier(searchTokens(term).join(' ')))){
  cancelPendingSearch();
  renderGlobalSearch();
  return;
 }
 searchIntent='';
 $('clearGlobalSearch').hidden=false;
 $('moreSearchResults').hidden=true;
 const exact=directMatches(term);
 $('globalResults').setAttribute('aria-busy','true');
 $('globalResults').innerHTML=resultGroup(0,exact,true);
 $('globalSearchCount').textContent=exact.length
  ? (studioLocale==='ru'?'Ищем другие совпадения…':'Looking for more matches…')
  : (studioLocale==='ru'?'Поиск по всем темам…':'Searching all topics…');
 if(!searchTimer)queueSearchTurn();
}
function updateGlobalSearch(){
 $('searchDialog').scrollTop=0;
 searchQuery=$('globalSearchInput').value;
 searchLimit=20;
 searchShowBroader=false;
 showLatestSearch();
}
function openGlobalSearch(opener=document.activeElement){
 if(document.querySelector('dialog[open]:not(#searchDialog)'))return;
 if(!$('searchDialog').open)cancelPendingSearch();
 searchOpener=opener;
 searchDestination=null;
 $('globalSearchInput').value=searchQuery;
 showLatestSearch();
 if(!$('searchDialog').open){
  $('searchDialog').showModal();
  if(!searchIndex&&!searchTimer)setTimeout(prepareOpenSearch,0);
 }
 $('globalSearchInput').focus();
}
$('openSearch').onclick=()=>openGlobalSearch($('openSearch'));
$('closeSearch').onclick=()=>$('searchDialog').close();
$('searchDialog').addEventListener('close',()=>{
 // The previous dialog can deliver its close event after a fast reopen.
 const navigating=searchRouteClosing;
 searchRouteClosing=false;
 if($('searchDialog').open)return;
 cancelPendingSearch();
 if(navigating)return;
 if(searchDestination){
  const id=searchDestination;
  searchDestination=null;
  openQuestion(id,true);
 }else if(searchOpener?.isConnected)searchOpener.focus();
 else $('openSearch').focus();
});
$('globalSearchForm').onsubmit=e=>{
 e.preventDefault();
 const first=$('globalResults').querySelector('[data-search-result]');
 if(first)first.click();
 else if(searchTimer)searchIntent='open';
};
$('globalSearchInput').addEventListener('input',updateGlobalSearch);
$('clearGlobalSearch').onclick=()=>{$('globalSearchInput').value='';updateGlobalSearch();$('globalSearchInput').focus();};
$('moreSearchResults').onclick=()=>{const firstNew=searchLimit;searchLimit+=20;renderGlobalSearch();document.querySelectorAll('[data-search-result]')[firstNew]?.focus();};
$('searchDialog').addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  e.preventDefault();
  const shown=e.target.closest('li')?.querySelector('[data-preview][aria-expanded=true]') || $('globalResults').querySelector('[data-preview][aria-expanded=true]');
  if(shown){shown.click();shown.focus();return;}
  $('searchDialog').close();return;
 }
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
 if(searchTimer&&e.key==='ArrowDown'&&e.target===$('globalSearchInput')&&!$('globalResults').querySelector('[data-search-result]')){
  e.preventDefault();searchIntent='focus';return;
 }
 const buttons=[...document.querySelectorAll('[data-search-result]')];if(!buttons.length)return;
 if(e.target===$('globalSearchInput')&&e.key==='ArrowDown'){e.preventDefault();buttons[0].focus();return;}
 const index=buttons.indexOf(e.target);if(index<0)return;e.preventDefault();const next=index+(e.key==='ArrowDown'?1:-1);if(next<0)$('globalSearchInput').focus();else buttons[Math.min(next,buttons.length-1)].focus();
});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='k'||e.code==='KeyK')&&!e.altKey&&!e.isComposing){if(document.querySelector('dialog[open]:not(#searchDialog)'))return;e.preventDefault();openGlobalSearch($('openSearch'));}});
$('resumePractice').onclick=()=>setMode('train',true);

window.addEventListener('load',warmSearch,{once:true});
document.addEventListener('visibilitychange',warmSearch);
