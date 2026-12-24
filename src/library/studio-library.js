// Keep study groups distinct from training tracks and topic IDs used by saved links.
const libraryTopics = [...topics];
const topicFamilies = curriculum.skills;
const familyOrder = new Map(topicFamilies.flatMap(family=>family.topics).map((id,i)=>[id,i]));
const catalogPreference = 'abap-studio-topic-order-v1';
let catalogOrder = 'subject';
try {
  const preference = localStorage.getItem(catalogPreference);
  if (['title','count'].includes(preference)) catalogOrder = preference;
} catch { /* The subject index also works without storage. */ }

// Match the level that opening a topic will use, even from a focused answer.
function topicScope(){
  if (mode==='learn' && (savedOnly || lessonLibrary || learningCollection || byId.has($('search').value.trim().toUpperCase()))) {
    return learningSettings.level;
  }
  return $('scope').value || 'all';
}

let catalogScope;
const sectionCounts = new Map();
const topicCounts = new Map();
function orderTopics(scope=topicScope()){
  catalogScope = scope;
  for (const topic of topics) {
    let count = 0;
    for (const section of topic.sections) {
      const ids = section.questionIds;
      const matches = scope==='all' ? ids.length : ids.filter(id=>curriculum.questions[id].level===scope).length;
      sectionCounts.set(section,matches);
      count += matches;
    }
    topicCounts.set(topic.id,count);
  }
  const titles = new Intl.Collator(studioLocale, {numeric:true, sensitivity:'base'});
  libraryTopics.sort((a,b)=>{
    if (catalogOrder==='count') return topicCounts.get(b.id)-topicCounts.get(a.id) || titles.compare(a.title,b.title);
    if (catalogOrder==='title') return titles.compare(a.title,b.title);
    return (familyOrder.get(a.id) ?? Infinity) - (familyOrder.get(b.id) ?? Infinity);
  });
  const selected = $('topic').value;
  $('topic').options.length = 1;
  for (const t of libraryTopics) $('topic').add(new Option(t.title,t.id));
  $('topic').value = selected;
}
orderTopics(learningSettings.level);

function topicSorter(){
  const options = studioLocale==='ru'
    ? ['По разделам','По алфавиту','По числу вопросов']
    : ['By subject','Alphabetical','Most questions'];
  return `<label class="catalog-sort">
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h8M3 10h6M3 15h4M15 4v12m-3-3 3 3 3-3"/></svg>
    <select id="topicOrder" aria-label="${studioLocale==='ru'?'Порядок тем':`${uiLabel('Topic')} order`}">${['subject','title','count'].map((value,index)=>
      `<option value="${value}" ${catalogOrder===value?'selected':''}>${options[index]}</option>`).join('')}</select>
  </label>`;
}

function topicIndex(visible,counts){
  const size = t=>`${questionCount(counts.get(t.id))}`;
  const row = t=>`<li><a href="#topic=${t.id}" class="topic-card" data-open="${t.id}">
    ${catalogOrder==='subject'?'':icon(t.icon)}<strong>${esc(t.title)}</strong>
    ${catalogOrder==='subject'?'':`<span class="topic-scope">${esc(t.description)}</span>`}
    <span class="card-count">${counts.get(t.id)}<span class="sr-only">${size(t).slice(String(counts.get(t.id)).length)}</span></span>${icon('arrow')}
  </a></li>`;
  const list = entries=>`<ul class="topic-index">${entries.map(row).join('')}</ul>`;
  if (catalogOrder!=='subject') return list(visible);
  const groups = topicFamilies.map(family=>{
    const members = visible.filter(t=>family.topics.includes(t.id));
    if (!members.length) return '';
    return `<section class="subject-group" data-skill="${family.id}" aria-labelledby="skill-${family.id}">
      <h3 id="skill-${family.id}">${icon(family.icon)}${esc(learningText(family,'title'))}</h3>
      <p class="skill-summary">${esc(learningText(family,'summary'))}</p>${list(members)}
    </section>`;
  });
  const other = visible.filter(t=>!familyOrder.has(t.id));
  if (other.length) groups.push(list(other));
  return `<div class="subject-index">${groups.join('')}</div>`;
}

function renderCatalog(qs){
  const counts = new Map();
  for (const q of qs) counts.set(q.topic,(counts.get(q.topic)||0)+1);
  const visibleTopics = libraryTopics.filter(t=>counts.has(t.id));
  if (catalogOrder==='count') visibleTopics.sort((a,b)=>counts.get(b.id)-counts.get(a.id));
  const recent = byId.get(lastQuestion);
  const resume = recent?`<button class="catalog-continue" id="continueReading">${icon('history')}<span><span class="continue-label">${uiLabel('Continue reading')} &middot; ${recent.id}</span><strong>${technicalText(recent.question)}</strong></span>${icon('arrow')}</button>`:'';
  $('view').innerHTML=`<div class="controls"><p class="subtle">${questionCount(qs.length)} &middot; ${studioLocale==='ru'?localeCount(visibleTopics.length,'topic'):visibleTopics.length+' topics'}</p>${reader.subjectLevels()}${topicSorter()}<button id="allQuestions">${uiLabel('Browse all questions')}${icon('arrow')}</button></div>
    ${catalogLevelStatus()}${resume}${topicIndex(visibleTopics,counts)}${learningEntry()}`;
  $('topicOrder').onchange = event=>{
    catalogOrder = event.target.value;
    saveOptional(catalogPreference,catalogOrder);
    orderTopics();
    render();
    $('topicOrder').focus({preventScroll:true});
  };
  document.querySelectorAll('[data-open]').forEach(link=>link.onclick=event=>{
    if(!isPlainLinkClick(event))return;
    event.preventDefault();
    openTopic(link.dataset.open);
  });
  $('allQuestions').onclick=()=>{libraryList=true;render();routeSelection();focusDestination();};
}

const expandedBriefs = new Set();

function inlineDetail(q){
  return `<div class="brief-clip"><div class="brief-notes"><h3 class="label">${uiLabel('How it works')}</h3>${readingParagraphs(q.detail)}<p class="brief-pitfall"><strong>${uiLabel('Keep in mind')}</strong> ${technicalText(q.pitfall)}</p>${questionReferences(q)}${reader.relatedLinks(q)}</div></div>`;
}

function questionListRow(q){
  const brief = answerDefault==='summary';
  const open = expandedBriefs.has(q.id);
  const label = studioLocale==='ru'?'Пояснение':'Explain';
  const code = brief && examplesByQuestion.has(q.id)
    ? `<button class="row-code" data-review-code="${q.id}" aria-label="${studioLocale==='ru'?'Открыть код':'Open code'} ${q.id}">${icon('code')}${uiLabel('Code')}</button>` : '';
  return `<article class="question-row${brief?' quick-row':''}" id="q-${q.id}">
    <a class="question-row-link" href="#q-${q.id}" data-open-question="${q.id}"><span class="question-row-id">${q.id}${learningBadge(q)}</span><span>${technicalText(q.question)}</span>${icon('arrow')}</a>
    ${questionActions(q)}
    ${brief?`<div class="brief-content">
      <div class="row-summary">${readingParagraphs(q.answer)}</div>
      <div class="brief-actions">
        <button class="row-more" data-explain="${q.id}" aria-expanded="${open}" aria-controls="brief-${q.id}" aria-label="${label} ${q.id}">${icon('arrow')}${label}</button>${code}${reader.compareButton(q.id)}
        <a class="row-focus" href="#q-${q.id}" data-open-question="${q.id}">${icon('focus')}${studioLocale==='ru'?'Открыть отдельно':uiLabel('Focus')}</a>
      </div>
      <div class="brief-detail" id="brief-${q.id}" ${open?'':'hidden'}>${open?inlineDetail(q):''}</div>
    </div>`:''}
  </article>`;
}

// Attach once. Long lists only create the explanations a reader actually asks for.
$('view').addEventListener('click',event=>{
  const button = event.target.closest('[data-explain]');
  if (!button) return;
  const id = button.dataset.explain;
  const detail = $(button.getAttribute('aria-controls'));
  const show = !expandedBriefs.has(id);
  if (show) {
    expandedBriefs.add(id);
    if (!detail.hasChildNodes()) detail.innerHTML = inlineDetail(byId.get(id));
  } else expandedBriefs.delete(id);
  detail.classList.add('reader-toggle');
  detail.hidden = !show;
  button.setAttribute('aria-expanded',String(show));
});
