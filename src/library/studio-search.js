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
  const labels=StudyTerms.concepts(curriculum.questions[q.id]?.keywords);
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
 const symbols=input.toLowerCase().match(/[%$][a-z_]\w*|#(?:filter(?:_and_result)?|result|check|change_set|isolated|for_action|composite)\b/g)||[];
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
function renderGlobalSearch(){
 const matches=globalMatches(searchQuery),strong=matches.filter(item=>item.tier<2),broader=matches.filter(item=>item.tier===2);
 const pool=strong.length&&!searchShowBroader?strong:matches,shown=pool.slice(0,searchLimit);
 const resultList=items=>`<ol class="search-results">${items.map(({q,match,terms})=>`<li><button class="search-result" data-search-result="${q.id}"${match.codeExample?` data-search-code="${esc(match.codeExample)}"`:''}><span class="search-result-meta">${q.id} &middot; ${esc(q.topicTitle)} / ${esc(q.sectionTitle)}</span><strong>${searchHighlight(q.question,terms)}</strong><span class="search-snippet"><span class="match-label">${esc(match.label)}</span> ${searchHighlight(searchExcerpt(match.text,terms),terms)}</span></button>${reader.quickButton(q.id)}</li>`).join('')}</ol>`;
 $('clearGlobalSearch').hidden=!searchQuery;
 $('globalSearchCount').textContent=searchQuery.trim()?(studioLocale==='ru'?`Найдено: ${localeCount(matches.length,'question')}. Поиск по всем темам (${topics.length}).`:`${matches.length} ${matches.length===1?'question':'questions'} found across all ${topics.length} topics`):(studioLocale==='ru'?`Поиск по библиотеке: ${localeCount(all.length,'question')}, ответы, уроки, примеры и источники.`:`Search all ${all.length} questions, answers, guided lessons, examples and references.`);
 if(matches[0]?.corrected?.length)$('globalSearchCount').textContent+=' · '+uiLabel('Spelling suggestion')+' — '+matches[0].corrected.join(', ');
 $('globalResults').innerHTML=!searchQuery.trim()?`<div class="search-empty"><h3>${uiLabel('Find a concept, not just a topic')}</h3><p>${uiLabel('Try a question ID, an acronym or a few words.')}</p><div class="search-examples">${['RAP save','OData vs RFC','Fiori elements','SELECT SINGLE','ARCH-01'].map(term=>`<button data-search-example="${esc(term)}">${esc(term)}</button>`).join('')}</div><p class="small subtle">${uiLabel('Topic, difficulty and practice filters do not limit this search.')}</p></div>`:!matches.length?`<div class="search-empty"><h3>${uiLabel('No matching questions')}</h3><p>${uiLabel('Try fewer words, an acronym such as EML or RFC, or a question ID. You are already searching every topic.')}</p></div>`:`${[0,1,2].map(tier=>{const items=shown.filter(item=>item.tier===tier);return items.length?`<section class="search-match-group" data-match-tier="${tier}"><h3>${[uiLabel('Closest matches'),uiLabel('All search words'),uiLabel('Broader matches')][tier]}</h3>${resultList(items)}</section>`:'';}).join('')}${strong.length&&broader.length&&(searchShowBroader||shown.length>=strong.length)?`<button class="search-broader" data-search-broader aria-expanded="${searchShowBroader}">${searchShowBroader?uiLabel('Hide broader matches'):uiLabel('Show broader matches')} (${broader.length})</button>`:''}`;
 $('moreSearchResults').hidden=pool.length<=shown.length;$('moreSearchResults').textContent=`${studioLocale==='ru'?`Ещё результаты (${shown.length} из ${pool.length})`:`Show more results (${shown.length} of ${pool.length})`}`;
 document.querySelector('[data-search-broader]')?.addEventListener('click',()=>{searchShowBroader=!searchShowBroader;searchLimit=searchShowBroader?Math.max(searchLimit,strong.length+20):20;renderGlobalSearch();document.querySelector('[data-search-broader]')?.focus();});
 document.querySelectorAll('[data-search-example]').forEach(b=>b.onclick=()=>{$('globalSearchInput').value=b.dataset.searchExample;updateGlobalSearch();$('globalSearchInput').focus();});
 document.querySelectorAll('[data-search-result]').forEach(b=>b.onclick=()=>{searchDestination=b.dataset.searchResult;
  if(b.dataset.searchCode){exampleChoices.set(searchDestination,b.dataset.searchCode);studyViewChoices.set(searchDestination,'developer');}
  $('searchDialog').close();});
}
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
 renderGlobalSearch();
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
 if(searchTimer)return;
 $('clearGlobalSearch').hidden=false;
 $('moreSearchResults').hidden=true;
 $('globalResults').replaceChildren();
 $('globalResults').setAttribute('aria-busy','true');
 $('globalSearchCount').textContent=studioLocale==='ru'?'Поиск по всем темам…':'Searching all topics…';
 queueSearchTurn();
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
 if(searchTimer){searchIntent='open';return;}
 $('globalResults').querySelector('[data-search-result]')?.click();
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
 if(searchTimer&&e.key==='ArrowDown'&&e.target===$('globalSearchInput')){
  e.preventDefault();searchIntent='focus';return;
 }
 const buttons=[...document.querySelectorAll('[data-search-result]')];if(!buttons.length)return;
 if(e.target===$('globalSearchInput')&&e.key==='ArrowDown'){e.preventDefault();buttons[0].focus();return;}
 const index=buttons.indexOf(e.target);if(index<0)return;e.preventDefault();const next=index+(e.key==='ArrowDown'?1:-1);if(next<0)$('globalSearchInput').focus();else buttons[Math.min(next,buttons.length-1)].focus();
});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey){if(document.querySelector('dialog[open]:not(#searchDialog)'))return;e.preventDefault();openGlobalSearch();}});
$('resumePractice').onclick=()=>setMode('train',true);

window.addEventListener('load',warmSearch,{once:true});
document.addEventListener('visibilitychange',warmSearch);
