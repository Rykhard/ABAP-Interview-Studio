// Authored worked examples change the explanation, process stage and visible data together.
const lessons=readStudioData('lesson-data');
const lessonById=new Map(lessons.map(lesson=>[lesson.id,lesson]));
const lessonsByQuestion=new Map();
for(const lesson of lessons)for(const id of lesson.questions){if(!lessonsByQuestion.has(id))lessonsByQuestion.set(id,[]);lessonsByQuestion.get(id).push(lesson);}
const lessonPositions=new Map(),lessonChoices=new Map(),studyViewChoices=new Map();
try{const stored=JSON.parse(localStorage.getItem('abap-studio-study-views-v1')||'{}');if(stored&&typeof stored==='object'&&!Array.isArray(stored))for(const [id,value] of Object.entries(stored))if(byId.has(id)&&['calm','developer','guided'].includes(value))studyViewChoices.set(id,value);}catch{/* Optional view preferences must not block learning. */}
function availableStudyViews(q){
 const views=[['calm',uiLabel('Explanation')]];
 if(examplesByQuestion.has(q.id))views.push(['developer',uiLabel('Code')]);
 if(lessonsByQuestion.has(q.id))views.push(['guided',uiLabel('Step by step')]);
 return views;
}
function selectedStudyView(q){
 const requested=studyViewChoices.get(q.id)||readingPreference.format||'calm';
 return availableStudyViews(q).some(([key])=>key===requested)?requested:'calm';
}
function studyViewToolbar(q,selected){
 const available=availableStudyViews(q);
 if(available.length===1)return '';
 return `<div class="study-view-toolbar"><div class="study-view-picker" role="group" aria-label="${uiLabel('Answer format for')} ${q.id}">${available.map(([key,label])=>`<button data-study-view="${key}" aria-pressed="${key===selected}">${label}</button>`).join('')}</div></div>`;
}

// Static examples and interactive simulations share the same step navigation.
function stepCaption(index, total) {
  return studioLocale === 'ru' ? `Шаг ${index+1} из ${total}` : `Step ${index+1} of ${total}`;
}

function guideNavigation(titles, index, simulation = false) {
  const ru = studioLocale === 'ru';
  const last = index === titles.length - 1;
  const previous = ru ? 'Назад' : 'Back';
  const forward = last ? (ru ? 'Сначала' : 'Restart') : (ru ? 'Далее' : 'Next');
  const mode = simulation ? 'scene' : 'lesson';
  const action = (name, value) => simulation ? `data-scene-action="${name}"` : `data-lesson-step="${value}"`;
  const steps = titles.map((title,n) => {
    const label = stepCaption(n,titles.length) + ' · ' + title;
    return `<button data-${mode}-step="${n}" class="${n<index?'step-done':''}"
      aria-label="${esc(label)}" title="${esc(label)}" ${index===n?'aria-current="step"':''}>
      <span class="lesson-step-number">${n+1}</span></button>`;
  }).join('');
  return `<div class="guide-progress">
    <nav class="${simulation?'scene-step-nav':'lesson-step-list'}" aria-label="${uiLabel('Lesson steps')}">${steps}</nav>
    <div class="${mode}-navigation">
      <button ${action('previous',index-1)} ${index===0?'disabled':''}>&larr; ${previous}</button>
      <button class="primary" ${action(last?'restart':'next',last?0:index+1)}>${forward} ${last?'&#8635;':'&rarr;'}</button>
    </div></div>`;
}

function guideHeading(index, titles, label='') {
  return `<div class="lesson-step-heading">
    <p class="lesson-kicker">${stepCaption(index,titles.length)}${label?`<span>${technicalText(label)}</span>`:''}</p>
    <h4>${technicalText(titles[index])}</h4>
  </div>`;
}

function guideHeader(q, lesson, interactive) {
  const ru = studioLocale === 'ru';
  const shown = interactive ? interactiveLessonOverview(lesson) : lesson;
  const options = [];
  for (const other of lessonsByQuestion.get(q.id)) {
    const model = interactiveLessonOverview(other);
    if (model !== other) {
      options.push([other.id,ru?'Интерактивный пример':'Interactive example']);
      options.push([other.id+'-text',ru?'Пошаговый разбор':'Worked example']);
    } else {
      const names = {
        'lesson-rap-save': ru?'Успешное сохранение':'Successful save',
        'lesson-rap-save-rejected': ru?'Ошибка при проверке даты':'Invalid delivery date'
      };
      options.push([other.id,names[other.id] || other.title]);
    }
  }
  const value = lessonChoices.get(q.id) || lesson.id;
  const picker = options.length>1 ? `<label class="lesson-choice-label">
    <span>${ru?'Сценарий':'Scenario'}</span><select data-lesson-choice>
      ${options.map(([id,text])=>`<option value="${id}" ${value===id?'selected':''}>${esc(text)}</option>`).join('')}
    </select></label>` : '';
  return `${picker}<div class="lesson-intro">
    <h3>${technicalText(shown.title)}</h3><p>${technicalText(shown.scenario)}</p>
  </div>`;
}

function guideSources(lesson, limit, goal='') {
  const links = lesson.references.map(ref=>
    `<li><a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} &#8599;</a></li>`);
  return `<details class="lesson-sources">
    <summary>${studioLocale==='ru'?'Условия примера и источники':'Scope and sources'}</summary>
    ${goal?`<p>${technicalText(goal)}</p>`:''}
    <p>${technicalText(limit)}</p><ul>${links.join('')}</ul></details>`;
}

function guideResult(text, final=false) {
  return `<div class="${final?'lesson-takeaway':'lesson-outcome'}">
    <strong>${final?uiLabel('Remember'):(studioLocale==='ru'?'Результат':'Result')}</strong>
    <p>${technicalText(text)}</p></div>`;
}

function stateTable(step, previous) {
  const previousValues = new Map((previous?.states || []).map(x=>[x.label,x.value]));
  const rows = step.states.map(({label,value})=>{
    const old = previousValues.get(label);
    const changed = old !== undefined && old !== value;
    const before = changed ? `<span class="state-before">${technicalText(old)}</span>
      <span class="state-arrow" aria-label="${uiLabel('changes to')}">&rarr;</span>` : '';
    return `<div class="${changed?'state-changed':''}">
      <dt>${technicalText(label)}</dt><dd>${before}<span class="state-current">${technicalText(value)}</span></dd></div>`;
  }).join('');
  return `<dl class="lesson-state-values" aria-label="${uiLabel('Example state')}">${rows}</dl>`;
}

function stepStage(lesson,index) {
  const ru = studioLocale === 'ru';
  const step = lesson.steps[index];
  const final = index === lesson.steps.length-1;
  const label = step.active.map(id=>lesson.nodes.find(node=>node.id===id).label).join(' · ');
  const rejected = lesson.id==='lesson-rap-save-rejected' && index>=1;
  const stop = ru?'Сохранение прервано до точки невозврата. ADJUST_NUMBERS и SAVE не выполнялись.'
    :'The save stopped before the point of no return. ADJUST_NUMBERS and SAVE did not run.';
  return `<div class="lesson-stage">
    <div class="lesson-narrative" aria-live="polite" aria-atomic="true">
      ${guideHeading(index,lesson.steps.map(x=>x.title),label)}
      <p class="lesson-explanation">${technicalText(step.explanation)}</p>
    </div>
    ${stateTable(step,lesson.steps[index-1])}
    ${rejected?`<p class="save-flow-stop">${technicalText(stop)}</p>`:''}
    ${guideResult(step.outcome)}
    ${final?guideResult(lesson.takeaway,true):''}
  </div>`;
}

function guidedLesson(q) {
  const related = lessonsByQuestion.get(q.id);
  const choice = lessonChoices.get(q.id) || related[0].id;
  const lesson = related.find(x=>x.id===choice || x.id+'-text'===choice) || related[0];
  const model = choice===lesson.id && interactiveLesson(q,lesson);
  if (model) return model;
  const index = Math.min(lessonPositions.get(q.id+':'+lesson.id)||0,lesson.steps.length-1);
  return `<section class="lesson-player" data-lesson="${lesson.id}" data-lesson-question="${q.id}" aria-label="${esc(lesson.title)}">
    ${guideHeader(q,lesson,false)}
    ${guideNavigation(lesson.steps.map(x=>x.title),index)}
    ${stepStage(lesson,index)}
    ${guideSources(lesson,lesson.limitation,lesson.goal)}
  </section>`;
}

function displayStep(player,button,index) {
  const lesson = lessonById.get(player.dataset.lesson);
  if (!Number.isInteger(index) || index<0 || index>=lesson.steps.length) return;
  const key = player.dataset.lessonQuestion+':'+lesson.id;
  if (index === (lessonPositions.get(key)||0)) return;
  lessonPositions.set(key,index);
  // Retain the step buttons, their focus and any open references.
  const list = player.querySelectorAll('.lesson-step-list button');
  list.forEach((item,n)=>{
    if (index===n) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
    item.classList.toggle('step-done',n<index);
  });
  const [back,next] = player.querySelectorAll('.lesson-navigation button');
  const last = index===lesson.steps.length-1;
  back.disabled = index===0;
  back.dataset.lessonStep = index-1;
  next.dataset.lessonStep = last?0:index+1;
  next.textContent = last ? (studioLocale==='ru'?'Сначала ↻':'Restart ↻') : (studioLocale==='ru'?'Далее →':'Next →');
  if (button===back && back.disabled) next.focus({preventScroll:true});
  const fresh=document.createElement('template');
  fresh.innerHTML=stepStage(lesson,index);
  const stage=player.querySelector('.lesson-stage');
  stage.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  const incoming=fresh.content.firstElementChild;
  stage.querySelector('.lesson-narrative').replaceChildren(...incoming.querySelector('.lesson-narrative').childNodes);
  stage.querySelector('.lesson-state-values').replaceWith(incoming.querySelector('.lesson-state-values'));
  stage.querySelectorAll('.lesson-outcome,.lesson-takeaway,.save-flow-stop').forEach(el=>el.remove());
  stage.append(...incoming.querySelectorAll('.lesson-outcome,.lesson-takeaway,.save-flow-stop'));
  animateLessonStep(player);
}

function replaceStudyExperience(region,q,view){
 if(selectedStudyView(q)===view)return;
 // Keep the actual buttons and reading text in place, including keyboard focus.
 const marker=region.querySelector('.study-motion-indicator');
 const previousTab=(marker||region.querySelector('[data-study-view][aria-pressed=true]'))?.getBoundingClientRect();
 region.querySelectorAll('.study-motion-indicator').forEach(line=>line.getAnimations().forEach(animation=>animation.cancel()));
 studyViewChoices.set(q.id,view);saveOptional('abap-studio-study-views-v1',JSON.stringify(Object.fromEntries(studyViewChoices)));
 const current=region.querySelector(':scope > .reading-flow,:scope > .lesson-player');
 const holder=document.createElement('div');
 region.dataset.studyView=view;
 region.querySelectorAll('button[data-study-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.studyView===view)));
 if(current?.matches('.reading-flow')&&view!=='guided'){
  // Keep the summary, text selection and disclosures in place even for code without a diagram.
  holder.innerHTML=visualPanel(q,view==='developer');
  const panel=holder.firstElementChild;
  current.querySelector('.visual-panel')?.remove();
  current.classList.toggle('has-visual',!!panel);
  if(panel){
   if(view==='developer')current.prepend(panel);
   else current.append(panel);
   playMotion(panel,[{opacity:.82},{opacity:1}],120);
  }
 }else if(current){
  if(view==='guided')region.toggleAttribute('data-open-details',!!current.querySelector('.answer-details')?.open);
  holder.innerHTML=view==='guided'?guidedLesson(q):readingAnswer(q,view);
  const next=holder.firstElementChild;
  if(region.hasAttribute('data-open-details'))next.querySelector('.answer-details')?.setAttribute('open','');
  replaceStudyContent(current,next);
 }
 animateStudySelection(region,previousTab);
}
// The same library keeps the reader's place when they open an example and return.
let lessonQuery = '', lessonTopic = '', lessonOrigin = '';
function openLessonLibrary() {
  learningCollection=null;
  activeLearningPath='';
  storeFilters();
  mode='learn';
  lessonLibrary=true;
  savedOnly=false;
  libraryList=false;
  questionFromSearch=false;
  prefs.learn={search:'',topic:'',section:'',scope:'all',selection:'all'};
  restoreFilters();
  document.querySelector('aside').classList.remove('nav-open');
  $('menuToggle').setAttribute('aria-expanded','false');
  render();
  routeSelection();
  focusDestination();
}

function lessonDirectory() {
  const ru=studioLocale==='ru';
  const order=topicFamilies.flatMap(family=>family.topics);
  const items = new Map(order.map(key=>[key,[]]));
  const words = searchTokens(lessonQuery);
  for (const lesson of lessons) {
    const topic = byId.get(lesson.questions[0]).topic;
    if (lessonTopic && topic!==lessonTopic) continue;
    const shown=interactiveLessonOverview(lesson);
    const simulation=shown!==lesson;
    if (words.length) {
      const corpus=[lesson.id,lesson.title,lesson.scenario,shown.title,shown.scenario,
        topicById.get(topic).title,simulation?(ru?'интерактивный пример':'interactive example'):'',
        ...lesson.questions.map(id=>id+' '+byId.get(id).question)].join(' ');
      const line=searchTokens(corpus).join(' ');
      if (!words.every(word=>line.includes(word))) continue;
    }
    const count=shown.steps.length;
    const steps=ru?localeCount(count,'step'):count+' steps';
    items.get(topic).push(`<li class="guided-library-card">
      <button data-open-lesson="${lesson.id}">
        <span class="guide-summary"><strong>${technicalText(shown.title)}</strong>
          <span>${technicalText(shown.scenario)}</span></span>
        <span class="guide-meta">${simulation?`<span class="simulation-label">${ru?'Интерактивный':'Interactive'}</span>`:''}
          <span>${steps}</span></span>${icon('arrow')}
      </button></li>`);
  }
  let total=0;
  $('guideGroups').innerHTML = order.map(id=>{
    const rows = items.get(id);
    if (!rows.length) return '';
    total+=rows.length;
    const topic=topicById.get(id);
    return `<section class="lesson-topic-group"><h3>${icon(topic.icon)}${esc(topic.title)}</h3>
      <ul class="guided-library">${rows.join('')}</ul></section>`;
  }).join('') || `<div class="guide-empty"><h3>${ru?'Таких уроков нет':'No lessons found'}</h3>
    <p>${ru?'Попробуйте другое слово или выберите все темы.':'Try another term or choose all topics.'}</p>
    <button data-reset-guides>${ru?'Сбросить фильтры':'Clear filters'}</button></div>`;
  const count = ru?`${total} из ${lessons.length}`:`${total} of ${lessons.length}`;
  $('guideResultCount').textContent=lessonTopic||words.length?count:'';
}

function renderLessonLibrary() {
  const ru=studioLocale==='ru';
  const supported=new Set(lessons.map(l=>byId.get(l.questions[0]).topic));
  const options=topicFamilies.flatMap(f=>f.topics).filter(id=>supported.has(id)).map(id=>
    `<option value="${id}" ${id===lessonTopic?'selected':''}>${esc(topicById.get(id).title)}</option>`);
  const title=ru?'Поиск по урокам':'Search lessons';
  $('view').innerHTML=`<div class="lesson-directory">
    <div class="guide-filters">
      <label class="guide-search">${icon('search')}<input type="search" id="guideSearch" autocomplete="off"
        value="${esc(lessonQuery)}" placeholder="${title}" aria-label="${title}"></label>
      <select id="guideTopic" aria-label="${ru?'Тема урока':'Lesson topic'}">
        <option value="">${uiLabel('All topics')}</option>${options.join('')}</select>
      <span id="guideResultCount" role="status"></span>
    </div><div id="guideGroups"></div></div>`;
  $('guideSearch').oninput=event=>{lessonQuery=event.target.value;lessonDirectory();};
  $('guideTopic').onchange=event=>{lessonTopic=event.target.value;lessonDirectory();};
  lessonDirectory();
}

$('view').addEventListener('click',event=>{
  const choice=event.target.closest('button[data-study-view]');
  if (choice) {
    const region=choice.closest('[data-study-question]');
    replaceStudyExperience(region,byId.get(region.dataset.studyQuestion),choice.dataset.studyView);
    return;
  }
  const step=event.target.closest('button[data-lesson-step]');
  if (step) {
    displayStep(step.closest('[data-lesson]'),step,Number(step.dataset.lessonStep));
    return;
  }
  if (event.target.closest('[data-reset-guides]')) {
    lessonQuery=lessonTopic='';
    renderLessonLibrary();
    $('guideSearch').focus();
    return;
  }
  const button=event.target.closest('[data-open-lesson]');
  if (!button) return;
  const lesson=lessonById.get(button.dataset.openLesson);
  const id=lesson.questions[0];
  lessonOrigin=lesson.id;
  lessonChoices.set(id,lesson.id);
  studyViewChoices.set(id,'guided');
  saveOptional('abap-studio-study-views-v1',JSON.stringify(Object.fromEntries(studyViewChoices)));
  openQuestion(id);
});

$('view').addEventListener('change',event=>{
  const select=event.target.closest('[data-lesson-choice]');
  if (!select) return;
  const player=select.closest('[data-lesson]');
  const q=byId.get(player.dataset.lessonQuestion);
  lessonChoices.set(q.id,select.value);
  const holder=document.createElement('template');
  holder.innerHTML=guidedLesson(q);
  const next=holder.content.firstElementChild;
  player.replaceWith(next);
  next.querySelector('[data-lesson-choice]').focus({preventScroll:true});
});
