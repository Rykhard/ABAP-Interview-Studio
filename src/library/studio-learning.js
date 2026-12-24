// Editorial learning metadata is separate from the historical interview rubrics.
const curriculum=readStudioData('learning-data');
const learningPaths=new Map(curriculum.paths.map(path=>[path.topic,path]));
const learningLevels=new Map(curriculum.levels.map(level=>[level.id,level]));
const learningLevelOrder=[...learningLevels.keys()];
const learningPathRanks=new Map(curriculum.paths.flatMap(path=>path.questionIds.map((id,index)=>[id,index])));
const learningSettings={level:'all',sort:'recommended'};
const visitedQuestions=new Set();
let activeLearningPath='';
try{
 const saved=JSON.parse(localStorage.getItem('abap-studio-learning-v1')||'{}');
 if(saved.level==='all'||learningLevels.has(saved.level))learningSettings.level=saved.level;
 if(saved.sort==='id')learningSettings.sort='id';
 const visited=JSON.parse(localStorage.getItem('abap-studio-visited-v1')||'[]');
 if(Array.isArray(visited))visited.filter(id=>byId.has(id)).forEach(id=>visitedQuestions.add(id));
}catch{/* Learning remains available without browser storage. */}
function learningText(record,key){return record[studioLocale==='ru'?key+'Ru':key];}
function learningLevel(q){return curriculum.questions[q.id].level;}
function learningBadge(q){const level=learningLevels.get(learningLevel(q));return `<span class="learning-badge" title="${esc(learningText(level,'description'))}">${esc(learningText(level,'title'))}</span>`;}
function saveLearningSettings(){saveOptional('abap-studio-learning-v1',JSON.stringify(learningSettings));}
function markQuestionVisited(id){visitedQuestions.add(id);saveOptional('abap-studio-visited-v1',JSON.stringify([...visitedQuestions]));}
const compareStudyIds=new Intl.Collator('en',{numeric:true}).compare;
function orderedLearningQuestions(questions){
 return [...questions].sort((a,b)=>learningSettings.sort==='id'?compareStudyIds(a.id,b.id):
  (learningPathRanks.get(a.id)??999)-(learningPathRanks.get(b.id)??999)||learningLevelOrder.indexOf(learningLevel(a))-learningLevelOrder.indexOf(learningLevel(b))||compareStudyIds(a.id,b.id));
}
function pathQuestionLink(id,path){return `<a href="#q-${id}&path=${path.topic}" data-open-question="${id}" data-learning-path="${path.topic}">${esc(byId.get(id).question)}</a>`;}
function topicStartingPath(topic){
 const path=learningPaths.get(topic.id),seen=path.questionIds.filter(id=>visitedQuestions.has(id)).length;
 const next=path.questionIds.find(id=>!visitedQuestions.has(id))||path.questionIds[0];
 return `<section class="topic-start learning-path" aria-label="${uiLabel('Suggested learning path')}">
  <details>
   <summary>${uiLabel('Reading path')} <span>${seen} / ${path.questionIds.length} ${uiLabel('opened')}</span></summary>
   <div class="topic-start-heading"><h3>${esc(learningText(path,'title'))}</h3><p>${esc(learningText(path,'goal'))}</p></div>
   <ol>${path.questionIds.map((id,index)=>`<li><span class="topic-start-number">${index+1}</span><div>${pathQuestionLink(id,path)}${learningBadge(byId.get(id))}</div></li>`).join('')}</ol>
   <p class="small subtle">${uiLabel('This path includes several levels. Filters apply to the question library below.')}</p>
  </details>
  <button data-start-path="${path.topic}" data-path-question="${next}">${seen&&seen<path.questionIds.length?uiLabel('Continue path'):uiLabel('Start path')}${icon('arrow')}</button>
 </section>`;
}
function learningEntry(){
 return `<div class="learning-entry"><button data-learning-entry="basics">${uiLabel('Review ABAP basics')}</button>
  <a class="privacy-link" href="privacy.html#${studioLocale}" target="_blank" rel="noopener">${studioLocale==='ru'?'Данные и cookies':'Privacy and cookies'}</a></div>`;
}
function catalogLevelStatus(){
 const level=learningLevels.get($('scope').value);
 return level?`<div class="catalog-level-state"><span>${uiLabel('Learning level')}: <strong>${esc(learningText(level,'title'))}</strong></span><button data-clear-catalog-level>${uiLabel('Show all levels')}</button></div>`:'';
}
function activePathFor(q){const path=learningPaths.get(activeLearningPath);return path?.questionIds.includes(q.id)?path:null;}
// Direct links use the same section order as the full topic. A saved list,
// path or filtered view supplies its own order when it is the entry point.
function topicSequence(topicId){
 return topicById.get(topicId).sections.flatMap(section=>
  orderedLearningQuestions(section.questionIds.map(id=>byId.get(id))).map(item=>item.id));
}
function questionSequence(q){
 if(learningCollection?.questionIds.includes(q.id))return jobCollections.sequence(learningCollection);
 const path=activePathFor(q);if(path)return path.questionIds;
 const selection=questionReturn?.ids?.filter(id=>byId.has(id));
 if(selection?.includes(q.id))return selection;
 return topicSequence(q.topic);
}
function learningContext(q){
 const path=activePathFor(q),home=learningPaths.get(q.topic);
 const prerequisiteIds=(home.prerequisites?.[q.id]||[]);
 return `${path?`<p class="learning-context">${esc(learningText(path,'title'))} &middot; ${path.questionIds.indexOf(q.id)+1} / ${path.questionIds.length} <button data-exit-path>${uiLabel('Leave path')}</button></p>`:''}${prerequisiteIds.length?`<details class="learning-prerequisites"><summary>${uiLabel('Helpful first')}</summary><ul>${prerequisiteIds.map(id=>`<li><a href="#q-${id}" data-open-question="${id}" data-prerequisite>${esc(byId.get(id).question)}</a></li>`).join('')}</ul>${path?`<p class="small subtle">${uiLabel('Use browser Back to return to this path.')}</p>`:''}</details>`:''}`;
}
function learningCheckpoint(q){
 const path=activePathFor(q);if(!path||path.questionIds.at(-1)!==q.id)return '';
 const check=path.checkpoint;
 return `<section class="learning-checkpoint"><h3>${uiLabel('Check your understanding')}</h3><p>${esc(learningText(check,'prompt'))}</p><details><summary>${uiLabel('Compare your explanation')}</summary><p>${esc(learningText(check,'answer'))}</p></details><p class="small subtle">${uiLabel('Explain your reasoning before revealing the answer. Opening a question does not mean you have mastered it.')}</p><button data-practice-path="${path.topic}">${uiLabel('Practice this path')}</button></section>`;
}
function bindLearningControls(){
 document.querySelector('[data-clear-catalog-level]')?.addEventListener('click',()=>{
  learningSettings.level='all';prefs.learn.scope='all';saveLearningSettings();restoreFilters();render();routeSelection();$('heading').focus({preventScroll:true});
 });
 document.querySelectorAll('[data-start-path]').forEach(button=>button.onclick=()=>{activeLearningPath=button.dataset.startPath;openQuestion(button.dataset.pathQuestion);});
 document.querySelectorAll('[data-learning-path]').forEach(link=>link.onclick=event=>{if(!isPlainLinkClick(event))return;event.preventDefault();activeLearningPath=link.dataset.learningPath;openQuestion(link.dataset.openQuestion);});
 document.querySelectorAll('[data-prerequisite]').forEach(link=>link.onclick=event=>{if(!isPlainLinkClick(event))return;event.preventDefault();activeLearningPath='';openQuestion(link.dataset.openQuestion);});
 document.querySelector('[data-exit-path]')?.addEventListener('click',()=>{activeLearningPath='';openTopic($('topic').value);});
 document.querySelector('[data-learning-entry=basics]')?.addEventListener('click',()=>{
  learningSettings.level='Core';learningSettings.sort='recommended';$('learningSort').value='recommended';saveLearningSettings();openTopic('abap','','Core');
 });
 document.querySelector('[data-practice-path]')?.addEventListener('click',event=>{
  const path=learningPaths.get(event.currentTarget.dataset.practicePath);
  setMode('train');prefs.train={search:'',topic:path.topic,section:'',scope:'all',selection:'all'};restoreFilters();
  beginPractice(path.questionIds,'recall');routeSelection();
 });
}
