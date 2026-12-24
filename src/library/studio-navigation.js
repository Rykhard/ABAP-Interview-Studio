// Manual disclosures are independent. Opening one must never move a second
// disclosure away from the mouse or touch point by collapsing a sibling above.
const expandedTopics = new Set();
const expandedPreference = 'abap-studio-subtopics-v1';
try {
  const recent = localStorage.getItem(expandedPreference);
  if (topicById.has(recent)) expandedTopics.add(recent);
} catch { /* The same controls work without browser storage. */ }

let navStructure = '', lastNavTopic = null;
const navRows = new Map();

function expandSelectedTopic(id) {
  if (!topicById.has(id) || (expandedTopics.size === 1 && expandedTopics.has(id))) return;
  expandedTopics.clear();
  expandedTopics.add(id);
  saveOptional(expandedPreference, id);
}

function showSubtopics(row, expanded) {
  if (row.panel.hidden === !expanded) return;
  row.disclosure.setAttribute('aria-expanded', String(expanded));
  row.panel.hidden = !expanded;
}

function markNavSelection() {
  const selected = $('topic').value;
  const section = $('section').value;
  const nav = $('segments');
  const current = nav.querySelector('[aria-current="page"]');
  const row = navRows.get(selected);
  let next;
  if (row) {
    const child = section && !row.panel.hidden && row.sections.get(section);
    next = child || row.topic;
  } else {
    next = savedOnly ? $('savedQuestionsNav') : lessonLibrary ? $('guidedLessonsNav')
      : learningCollection ? $('jobCollectionsNav') : nav.querySelector('.nav-home');
  }
  if (current === next) return;
  current?.removeAttribute('aria-current');
  current?.classList.remove('active');
  nav.querySelector('.is-current-topic')?.classList.remove('is-current-topic');
  row?.topic.parentElement.classList.add('is-current-topic');
  next.classList.add('active');
  next.setAttribute('aria-current','page');
}

let revealTimer;
function revealFirstSection(row) {
  const sidebar = row.topic.closest('aside');
  const first = row.panel.firstElementChild;
  const viewport = sidebar.getBoundingClientRect();
  if (first.getBoundingClientRect().bottom <= viewport.bottom) return;
  const available = row.disclosure.getBoundingClientRect().top - viewport.top - 8;
  const overflow = row.panel.getBoundingClientRect().bottom - viewport.bottom + 10;
  if (overflow > 0 && available > 0) sidebar.scrollTop += Math.min(available, overflow);
}

function toggleSubtopics(id, keyboard) {
  const row = navRows.get(id);
  clearTimeout(revealTimer);
  const expanded = row.panel.hidden;
  if (expanded) expandedTopics.add(id);
  else expandedTopics.delete(id);
  // Retain the last disclosure for existing bookmarks and older installations.
  saveOptional(expandedPreference, [...expandedTopics].at(-1) || '');
  showSubtopics(row, expanded);
  if ($('topic').value === id) markNavSelection();
  if (!expanded) return;

  // At the bottom of the drawer, reveal the first entry after a tap sequence.
  // Never scroll the page or move a target between successive pointer clicks.
  if (keyboard) revealFirstSection(row);
  else {
    const sidebar = row.topic.closest('aside');
    const scrollTop = sidebar.scrollTop;
    revealTimer = setTimeout(() => {
      if (row.panel.isConnected && !row.panel.hidden && sidebar.scrollTop === scrollTop &&
          row.panel.getClientRects().length) revealFirstSection(row);
    }, 240);
  }
}

function buildNavigation(scope) {
  const container = $('segments');
  const sidebar = container.closest('aside');
  // The empty sidebar has no position to preserve. A scrollTop read here
  // would force layout between removal of the opening links and the first view.
  const scroll = container.firstElementChild ? sidebar.scrollTop : 0;
  const level = learningLevels.get(scope);
  const links = `<div class="nav-library">
    <button class="nav-home" data-topic="">${icon('library')}<span>${uiLabel('All topics')}</span></button>
    <button id="savedQuestionsNav" class="nav-saved">${icon('saved')}<span>${uiLabel('Saved questions')}</span><span class="nav-count">${savedQuestions.size}</span></button>
    <button id="guidedLessonsNav" class="nav-saved">${icon('lessons')}<span>${uiLabel('Guided lessons')}</span><span class="nav-count">${lessons.length}</span></button>
    <button id="myLearningNav" class="nav-saved" aria-haspopup="dialog">${icon('history')}<span>${studioLocale==='ru'?'Моя подготовка':'My learning'}</span></button>
    <button id="jobCollectionsNav" class="nav-saved" aria-haspopup="dialog">${icon('folder')}<span>${studioLocale==='ru'?'Мои подборки':'My collections'}</span></button>
    ${reader.compareButton('',true)}
    <a class="nav-tool" href="coding${location.protocol==='file:'?'.html':''}?lang=${studioLocale}">${icon('code')}<span>Live coding</span>${icon('arrow')}</a>
    <a class="nav-tool" href="interview${location.protocol==='file:'?'.html':''}?lang=${studioLocale}">${icon('interview')}<span>${studioLocale==='ru'?'Интервьюер':'Interviewer'}</span>${icon('arrow')}</a>
  </div>`;
  const levelLabel = level ? `<p class="nav-level">${studioLocale==='ru'?'Уровень':'Level'} · ${esc(learningText(level,'title'))}</p>` : '';
  const groups = libraryTopics.map(topic => {
    const expanded = expandedTopics.has(topic.id);
    const children = topic.sections.map(section =>
      `<button data-topic="${topic.id}" data-section="${section.id}" class="nav-section">
        <span class="nav-section-title">${esc(section.title)}</span><span class="nav-count">${sectionCounts.get(section)}</span></button>`).join('');
    return `<div class="nav-topic-row">
      <button data-topic="${topic.id}" class="nav-topic">${icon(topic.icon)}
        <span class="nav-title">${esc(topic.title)}</span><span class="nav-count">${topicCounts.get(topic.id)}</span></button>
      <button class="nav-disclosure" data-expand-topic="${topic.id}" aria-expanded="${expanded}" aria-controls="subtopics-${topic.id}" aria-label="${uiLabel('Subtopics:')} ${esc(topic.title)}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg></button>
    </div><div class="nav-subtopics" id="subtopics-${topic.id}" ${expanded?'':'hidden'}>${children}</div>`;
  });
  container.innerHTML = links + levelLabel + groups.join('');
  navRows.clear();
  for (const disclosure of container.querySelectorAll('[data-expand-topic]')) {
    const id = disclosure.dataset.expandTopic;
    const panel = $('subtopics-' + id);
    const sections = new Map([...panel.children].map(element => [element.dataset.section, element]));
    navRows.set(id, {topic:disclosure.previousElementSibling, disclosure, panel, sections});
  }
  if (scroll) sidebar.scrollTop = scroll;
}

function nav() {
  clearTimeout(revealTimer);
  const scope = topicScope();
  if (scope !== catalogScope) orderTopics(scope);
  const selected = $('topic').value;
  if (selected !== lastNavTopic) {
    lastNavTopic = selected;
    expandSelectedTopic(selected);
  }
  // Selection, bookmarks and filtering the question text do not change the tree.
  const structure = scope + ':' + catalogOrder;
  if (structure !== navStructure) {
    buildNavigation(scope);
    navStructure = structure;
  } else {
    for (const [id,row] of navRows) showSubtopics(row, expandedTopics.has(id));
    const badge = $('savedQuestionsNav').querySelector('.nav-count');
    if (badge.textContent !== String(savedQuestions.size)) badge.textContent = savedQuestions.size;
  }
  markNavSelection();
}

$('segments').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.expandTopic) toggleSubtopics(button.dataset.expandTopic, event.detail === 0);
  else if (button.id === 'savedQuestionsNav') openSavedQuestions();
  else if (button.id === 'guidedLessonsNav') openLessonLibrary();
  else if (button.hasAttribute('data-topic')) selectTopic(button.dataset.topic, button.dataset.section || '');
});
