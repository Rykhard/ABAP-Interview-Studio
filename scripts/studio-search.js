// Global search has its own state and never narrows or resets a practice session.
let searchShowBroader=false;
let searchQuery='',searchLimit=20,searchOpener=null,searchDestination=null,questionFromSearch=false,searchRouteClosing=false;
// Normalize both languages with the same vocabulary. Keep short symbols such as API
// separate from BAPI. Treat common spellings of a product as one token.
const searchAliases=new Map(Object.entries({
 'абап':'abap','рап':'rap','сдс':'cds','цдс':'cds','емл':'eml','эмл':'eml',
 'одата':'odata','одатa':'odata','оdata':'odata','рфс':'rfc','рфц':'rfc','эрэфси':'rfc',
 'бапи':'bapi','бади':'badi','апи':'api','айдиок':'idoc','идок':'idoc','идоки':'idoc',
 'фиори':'fiori','фьори':'fiori','файори':'fiori','sapui5':'ui5','уи5':'ui5','юай5':'ui5',
 'сап':'sap','оо':'oo','ооп':'oop','скл':'sql','бтп':'btp','хaна':'hana','хана':'hana',
 'apis':'api','bapis':'bapi','badis':'badi','idocs':'idoc','rfcs':'rfc','etags':'etag',
 'drafts':'draft','черновик':'draft','драфт':'draft','locks':'lock','блокировка':'lock',
 'архитектор':'architect','архитектура':'architecture','индексы':'индекс'
}));
const searchWord=word=>{
 const known=searchAliases.get(word);
 if(known)return known;
 if(/^[а-я]+$/.test(word)){
  // Inflections of frequent interview terms, without conflating unrelated short words.
  if(/^внутренн(яя|юю|ей|их|им|ими|ие|его|ему|ий|ее|ем)$/.test(word))return 'внутренний';
  if(/^таблиц(а|ы|у|е|ей|ами|ам|ах)?$/.test(word))return 'таблица';
  if(/^(черновик|драфт)(а|у|ом|е|и|ов|ам|ами|ах)$/.test(word))return 'draft';
  if(/^блокиров(к[ауие]|ок|кой|ках|ками|кам)$/.test(word))return 'lock';
  if(/^архитектор(а|у|ом|е|ы|ов|ами|ам|ах)$/.test(word))return 'architect';
  if(/^архитектур(ы|у|е|ой|ные|ный|ных)$/.test(word))return 'architecture';
 }
 return word;
};
const searchTokens=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е')
 .replace(/\bs\s*\/?\s*4\s*hana\b/g,'s4hana').replace(/\bsap\s*ui\s*5\b/g,'ui5')
 .replace(/\bo[\s-]+data\b/g,'odata').replace(/\bfae\b/g,'for all entries')
 .match(/[\p{L}\p{N}]+/gu)?.map(searchWord)||[];
// Prefer a section's own questions for broad topic names.
const searchSubjects=new Map(Object.entries({
 architecture:'ARCH',architect:'ARCH',ui5:'FIORI',draft:'RAP',oop:'OO',hana:'SQL',s4hana:'ARCH'
}));
const searchFillers=new Set('разница различие отличия отличие сравнение сравнить отличается отличаются чем в между от с и или как что такое по для на vs versus difference differences between and or compare with what is the'.split(' '));
const alternateSearchQuestions=new Map((studioLocale==='ru'?englishStudyModules:otherLocalePayloads['study-data']).flatMap(module=>module.questions.map(q=>[q.id,q])));
let searchIndex,previousSearch;
const searchVocabulary=new Map();
function makeSearchField(label,text,weight,substantive=true,codeExample=''){
 const words=searchTokens(text),keys=new Set(words);
 for(const key of keys)searchVocabulary.set(key,(searchVocabulary.get(key)||0)+1);
 return {label,text:String(text||''),weight,substantive,codeExample,keys,phrase:' '+words.join(' ')+' '};
}
function getSearchIndex(){
 if(searchIndex)return searchIndex;
 const codeFields=new Map();
 return searchIndex=all.map(q=>{
  const alternate=alternateSearchQuestions.get(q.id)||{};
  const fields=[
   ['Question',q.question,160],['Answer',q.answer,112],['Example',q.detail,94],['Common mistake',q.pitfall,66],
   ...['question','answer','detail','pitfall'].map((key,i)=>['EN / RU',alternate[key]||'',[153,106,88,60][i]]),
   ['Topic',[q.moduleTitle,q.topicTitle,q.sectionTitle,q.id.split('-')[0],q.id.startsWith('ARCH-')?'architecture architect':'',q.id.startsWith('OO-')?'oop':''].join(' '),22,false],
   ['Follow-up',[...q.followups||[],...q.signals||[],q.evidence||''].join(' '),55],
   ['Reference',(q.references||[]).map(r=>r.title+' '+r.note).join(' '),10,false],
   ['Guided lesson',(lessonsByQuestion.get(q.id)||[]).map(lesson=>[lesson.title,lesson.scenario,lesson.goal,...lesson.steps.map(step=>step.title+' '+step.explanation)].join(' ')).join(' '),80],
   ['Diagram',(visualsByQuestion.get(q.id)||[]).map(v=>v.title+' '+v.caption).join(' '),64]
  ].map(args=>makeSearchField(...args));
  for(const sample of typeof examplesByQuestion==='undefined'?[]:examplesByQuestion.get(q.id)||[]){
   if(!codeFields.has(sample.id))codeFields.set(sample.id,makeSearchField('Code',sample.code,101,true,sample.id));
   fields.push(codeFields.get(sample.id));
  }
  return {q,fields,keys:new Set(fields.flatMap(field=>[...field.keys]))};
 });
}
// One insertion, deletion, substitution or adjacent transposition. Only suggest
// known longer words if no exact spelling or prefix exists in the catalogue.
function searchNear(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function searchVariants(word){
 const prefix=word.length>=4&&!/^(?:rest|bapi|badi|abap|html|json|http|soap|core|oo|data|view|read|save|test|loop|type|form|open)$/.test(word)?[...searchVocabulary.keys()].filter(key=>key!==word&&key.startsWith(word)):[];
 if(searchVocabulary.has(word)||prefix.length||word.length<5||word.length>32||/\d/.test(word))return {word,keys:[word,...prefix]};
 const guess=[...searchVocabulary.keys()].filter(key=>key.length>=4&&searchNear(key,word))
  .sort((a,b)=>searchVocabulary.get(b)-searchVocabulary.get(a)||a.localeCompare(b,'en'))[0];
 return guess?{word:guess,keys:[guess],corrected:true}:{word,keys:[word]};
}
function globalMatches(query){
 const words=searchTokens(String(query).slice(0,160));
 if(!words.length)return [];
 const key=words.join(' ');
 if(previousSearch?.key===key)return previousSearch.matches;
 const id=key.match(/^([a-zа-я]+)\s*0*(\d{1,3})$/);
 if(id){
  const prefix=searchWord(id[1]).toUpperCase()+'-';
  const exact=all.find(q=>q.id===prefix+id[2].padStart(2,'0'));
  if(exact)return [{q:exact,match:{label:'Answer',text:exact.answer},score:1000,tier:0,terms:[]}];
  if(all.some(q=>q.id.startsWith(prefix)))return [];
 }
 const index=getSearchIndex(),important=words.filter(word=>!searchFillers.has(word));
 const variants=[...new Set(important.length?important:words)].map(searchVariants);
 const terms=variants.map(item=>item.word),corrected=variants.filter(item=>item.corrected).map(item=>item.word);
 const covers=(keys,item)=>item.keys.some(key=>keys.has(key));
 const phrase=' '+terms.join(' ')+' ';
 const subjects=terms.map(term=>searchSubjects.get(term)||term.toUpperCase());
 const matches=[];
 for(const entry of index){
  if(!variants.every(item=>covers(entry.keys,item)))continue;
  let best,score=0,tier=3;
  for(const field of entry.fields){
   const count=variants.filter(item=>covers(field.keys,item)).length;
   if(!count)continue;
   const together=count===terms.length,exact=together&&field.phrase.includes(phrase);
   const level=field.substantive?(exact?0:together?1:2):2;
   const value=field.weight+count*35+(together?100:0)+(exact?60:0);
   if(level<tier||level===tier&&value>score){best=field;score=value;tier=level;}
  }
  const subject=entry.q.id.split('-')[0];
  if(subjects.includes(subject)&&subject.length>1){
   score+=38;
   if(terms.length===1&&['architect','architecture','oop'].includes(terms[0])){tier=0;best=entry.fields[1];}
  }
  if(best===entry.fields[0])best=entry.fields[1];
  matches.push({q:entry.q,match:best,score,tier,terms,corrected});
 }
 matches.sort((a,b)=>a.tier-b.tier||b.score-a.score||a.q.id.localeCompare(b.q.id,'en',{numeric:true}));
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
 const resultList=items=>`<ol class="search-results">${items.map(({q,match,terms})=>`<li><button class="search-result" data-search-result="${q.id}"${match.codeExample?` data-search-code="${esc(match.codeExample)}"`:''}><span class="search-result-meta">${q.id} &middot; ${esc(q.topicTitle)} / ${esc(q.sectionTitle)}</span><strong>${searchHighlight(q.question,terms)}</strong><span class="search-snippet"><span class="match-label">${esc(match.label)}</span> ${searchHighlight(searchExcerpt(match.text,terms),terms)}</span></button></li>`).join('')}</ol>`;
 $('clearGlobalSearch').hidden=!searchQuery;
 $('globalSearchCount').textContent=searchQuery.trim()?`${matches.length} ${matches.length===1?'question':'questions'} found across all ${topics.length} topics`:`Search all ${all.length} questions, answers, guided lessons, examples and references.`;
 if(matches[0]?.corrected?.length)$('globalSearchCount').textContent+=' · '+'Spelling suggestion'+' — '+matches[0].corrected.join(', ');
 $('globalResults').innerHTML=!searchQuery.trim()?`<div class="search-empty"><h3>Find a concept, not just a topic</h3><p>Try a question ID, an acronym or a few words.</p><div class="search-examples">${['RAP save','OData vs RFC','Fiori elements','SELECT SINGLE','ARCH-01'].map(term=>`<button data-search-example="${esc(term)}">${esc(term)}</button>`).join('')}</div><p class="small subtle">Topic, difficulty and practice filters do not limit this search.</p></div>`:!matches.length?'<div class="search-empty"><h3>No matching questions</h3><p>Try fewer words, an acronym such as EML or RFC, or a question ID. You are already searching every topic.</p></div>':`${[0,1,2].map(tier=>{const items=shown.filter(item=>item.tier===tier);return items.length?`<section class="search-match-group" data-match-tier="${tier}"><h3>${['Closest matches','All search words','Broader matches'][tier]}</h3>${resultList(items)}</section>`:'';}).join('')}${strong.length&&broader.length&&(searchShowBroader||shown.length>=strong.length)?`<button class="search-broader" data-search-broader aria-expanded="${searchShowBroader}">${searchShowBroader?'Hide broader matches':'Show broader matches'} (${broader.length})</button>`:''}`;
 $('moreSearchResults').hidden=pool.length<=shown.length;$('moreSearchResults').textContent=`Show more results (${shown.length} of ${pool.length})`;
 document.querySelector('[data-search-broader]')?.addEventListener('click',()=>{searchShowBroader=!searchShowBroader;searchLimit=searchShowBroader?Math.max(searchLimit,strong.length+20):20;renderGlobalSearch();document.querySelector('[data-search-broader]')?.focus();});
 document.querySelectorAll('[data-search-example]').forEach(b=>b.onclick=()=>{$('globalSearchInput').value=b.dataset.searchExample;updateGlobalSearch();$('globalSearchInput').focus();});
 document.querySelectorAll('[data-search-result]').forEach(b=>b.onclick=()=>{searchDestination=b.dataset.searchResult;
  if(b.dataset.searchCode){exampleChoices.set(searchDestination,b.dataset.searchCode);studyViewChoices.set(searchDestination,'developer');}
  $('searchDialog').close();});
}
function updateGlobalSearch(){$('searchDialog').scrollTop=0;searchQuery=$('globalSearchInput').value;searchLimit=20;searchShowBroader=false;renderGlobalSearch();}
function openGlobalSearch(opener=document.activeElement){
 if($('visualDialog').open||$('codeDialog').open||$('readingDialog').open)return;
 searchOpener=opener;searchDestination=null;$('globalSearchInput').value=searchQuery;renderGlobalSearch();
 if(!$('searchDialog').open)$('searchDialog').showModal();$('globalSearchInput').focus();
}
$('openSearch').onclick=()=>openGlobalSearch($('openSearch'));
$('closeSearch').onclick=()=>$('searchDialog').close();
$('searchDialog').addEventListener('close',()=>{if(searchRouteClosing){searchRouteClosing=false;return;}if(searchDestination){const id=searchDestination;searchDestination=null;openQuestion(id,true);}else if(searchOpener?.isConnected)searchOpener.focus();else $('openSearch').focus();});
$('globalSearchForm').onsubmit=e=>{e.preventDefault();document.querySelector('[data-search-result]')?.click();};
$('globalSearchInput').addEventListener('input',updateGlobalSearch);
$('clearGlobalSearch').onclick=()=>{$('globalSearchInput').value='';updateGlobalSearch();$('globalSearchInput').focus();};
$('moreSearchResults').onclick=()=>{const firstNew=searchLimit;searchLimit+=20;renderGlobalSearch();document.querySelectorAll('[data-search-result]')[firstNew]?.focus();};
$('searchDialog').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();$('searchDialog').close();return;}
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const buttons=[...document.querySelectorAll('[data-search-result]')];if(!buttons.length)return;
 if(e.target===$('globalSearchInput')&&e.key==='ArrowDown'){e.preventDefault();buttons[0].focus();return;}
 const index=buttons.indexOf(e.target);if(index<0)return;e.preventDefault();const next=index+(e.key==='ArrowDown'?1:-1);if(next<0)$('globalSearchInput').focus();else buttons[Math.min(next,buttons.length-1)].focus();
});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey){e.preventDefault();openGlobalSearch();}});
$('resumePractice').onclick=()=>setMode('train',true);
