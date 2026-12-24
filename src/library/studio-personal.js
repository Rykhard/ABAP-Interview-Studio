// Personal reading goals use the same self-ratings as the existing recall view.
function familiarity(id) {
  const score = ratings[id];
  if (Number.isInteger(score)) return score >= 2 ? 'known' : score === 1 ? 'review' : 'learn';
  return state[id] ? 'known' : '';
}
function selfCheck(id) {
  const ru = studioLocale === 'ru';
  const choices = [
    ['known', ru ? 'Знаю' : 'Know it'],
    ['review', ru ? 'Повторить' : 'Review'],
    ['learn', ru ? 'Разобраться' : 'Study further']
  ];
  return `<div class="self-check" role="group" aria-label="${ru ? 'Моя оценка' : 'My assessment'}">
    ${choices.map(([value, name]) => `<button type="button" data-familiarity="${value}" aria-pressed="${familiarity(id) === value}">${name}</button>`).join('')}
    <button id="saveToList" type="button">${icon('folder')}${ru ? 'В подборку' : 'Add to collection'}</button>
    </div>`;
}
function bindSelfCheck(id) {
  const controls = document.querySelectorAll('[data-familiarity]');
  for (const button of controls) button.onclick = () => {
    const value = button.dataset.familiarity;
    if (familiarity(id) === value) {
      delete ratings[id];
      delete state[id];
    } else {
      ratings[id] = { known: 3, review: 1, learn: 0 }[value];
      if (value === 'known') state[id] = true;
      else delete state[id];
    }
    save();
    for (const item of controls) item.setAttribute('aria-pressed', String(familiarity(id) === item.dataset.familiarity));
  };
  if ($('saveToList')) $('saveToList').onclick = () => collectionBuilder([id]);
}

function personalLearning() {
  const { show, close, b, bind, row } = AccountPanel;
  const t = (en, ru) => studioLocale === 'ru' ? ru : en;
  const roles = ['junior', 'middle', 'senior', 'architect'];
  const roleName = role => role === 'architect' ? t('Architect', 'Архитектор') : role[0].toUpperCase() + role.slice(1);
  const title = t('My learning', 'Моя подготовка');
  const defaults = { topics: [], role: 'senior', count: 10 };
  let plan = defaults, solved = 0;
  try {
    const option = JSON.parse(localStorage.getItem(StudioSync.keys.plan));
    if (roles.includes(option?.role) && [5, 10, 15, 20].includes(option?.count) && Array.isArray(option.topics)) {
      plan = { ...option, topics: option.topics.filter(key => topicById.has(key)) };
    }
  } catch { /* Defaults work when settings are unavailable. */ }
  try {
    solved = JSON.parse(localStorage.getItem(StudioSync.keys.coding) || '[]')
      .filter(([, status]) => ['pass', 'reviewed'].includes(status)).length;
  } catch { /* A missing practice record should not block the reading plan. */ }

  function recommended() {
    const byRole = {
      junior: ['Core', 'Applied', 'Advanced'], middle: ['Applied', 'Core', 'Advanced'],
      senior: ['Advanced', 'Applied', 'Core'], architect: ['Advanced', 'Applied', 'Core']
    };
    const priority = q => {
      if (familiarity(q.id) === 'learn') return 0;
      if (familiarity(q.id) === 'review') return 1;
      if (plan.role === 'architect' && q.topic === 'architect') return 2;
      if (savedQuestions.has(q.id)) return 3;
      return 4 + byRole[plan.role].indexOf(learningLevel(q));
    };
    const pool = orderedLearningQuestions(all.filter(q => familiarity(q.id) !== 'known' &&
      (!plan.topics.length || plan.topics.includes(q.topic))));
    const result = [], used = new Map();
    while (result.length < plan.count && pool.length) {
      const weight = q => priority(q) + Math.min(1.5, (used.get(q.topic) || 0) * 0.4);
      const next = pool.reduce((a, q) => weight(a) <= weight(q) ? a : q);
      used.set(next.topic, (used.get(next.topic) || 0) + 1);
      result.push(next);
      pool.splice(pool.indexOf(next), 1);
    }
    return result;
  }

  function editor() {
    const roleOptions = roles.map(key => `<option value="${key}" ${plan.role === key ? 'selected' : ''}>${roleName(key)}</option>`);
    show(t('Reading plan','План повторения'), `<div class="account-pair">
      <label>${t('Target level','Уровень')}<select id="targetRole">${roleOptions.join('')}</select></label>
      <label>${t('Questions','Вопросов')}<select id="targetSize">${[5, 10, 15, 20].map(n =>
        `<option ${plan.count === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <p>${t('Choose topics or leave all unchecked to cover the library.', 'Отметьте темы или оставьте список пустым, чтобы охватить всю библиотеку.')}</p>
      <div class="topic-choices">${topics.map(topic =>
        `<label class="account-check"><input type="checkbox" value="${topic.id}" ${plan.topics.includes(topic.id) ? 'checked' : ''}>${esc(topic.title)}</label>`).join('')}</div>
      ${b('saveTarget',t('Save plan','Сохранить план'),'account-primary')}`, overview, true);
    bind('saveTarget', () => {
      plan = { role: $('targetRole').value, count: Number($('targetSize').value),
        topics: [...document.querySelectorAll('.topic-choices input:checked')].map(input => input.value) };
      saveOptional(StudioSync.keys.plan, JSON.stringify(plan));
      overview();
    });
  }

  const statuses = [
    ['known', t('Known','Знаю')], ['review', t('Review','Повторить')], ['learn', t('Study further','Разобраться')]
  ];
  const entries = questions => `<div class="account-list">${questions.map(q => row('read-' + q.id,
    technicalText(q.question), esc(q.id + ' · ' + q.topicTitle))).join('')}</div>`;
  function bindEntries(questions) {
    for (const question of questions) bind('read-' + question.id, () => {
      close();
      learningCollection = null;
      activeLearningPath = '';
      openQuestion(question.id);
    });
  }
  function review(key, label) {
    const questions = all.filter(q => familiarity(q.id) === key);
    show(label + ' · ' + questions.length, entries(questions), overview, true);
    bindEntries(questions);
  }

  function overview() {
    const next = recommended();
    const counts = statuses.map(([key]) => all.filter(q => familiarity(q.id) === key).length);
    const description = plan.topics.length ? plan.topics.map(id => topicById.get(id).title).join(' · ') : t('All topics','Все темы');
    const stats = topics.map(topic => {
      const questions = topicQuestions(topic);
      const known = questions.filter(q => familiarity(q.id) === 'known').length;
      return `<button type="button" data-study-topic="${topic.id}"><span>${esc(topic.title)}</span>
        <progress value="${known}" max="${questions.length}" aria-label="${esc(topic.title)}"></progress>
        <span>${known} / ${questions.length}</span></button>`;
    });
    show(title, `<div class="study-stats">${statuses.map(([key, label], i) =>
      `<button type="button" id="status-${key}" ${counts[i] ? '' : 'disabled'}><strong>${counts[i]}</strong>${label}</button>`).join('')}</div>
      <small>${t('Opened','Открыто')} ${visitedQuestions.size} / ${all.length} · ${t('Quiz','Квиз')} ${quizProgress.mastered.length} / ${quizzes.length} · Live coding ${solved}</small>
      <div class="account-section"><h3>${t('Up next','План повторения')}</h3>${b('editTarget', t('Edit plan','Настроить'))}</div>
      <small>${roleName(plan.role)} · ${esc(description)}</small>
      <p>${t('Start with questions you marked for more study. Mark an answer as known to replace it with a new one.',
        'В начале — вопросы, которые вы отложили для разбора. Отметьте «Знаю», чтобы перейти к новому материалу.')}</p>
      ${next.length ? entries(next) : `<p>${t('You know every question in this selection. Try another topic.',
        'Все вопросы в этом списке отмечены как знакомые. Выберите другую тему.')}</p>`}
      <details class="topic-progress"><summary>${t('Known by topic','Прогресс по темам')}</summary>${stats.join('')}</details>`, null, true);
    for (const [key, name] of statuses) bind('status-' + key, () => review(key, name));
    bind('editTarget', editor);
    bindEntries(next);
    for (const button of document.querySelectorAll('[data-study-topic]')) button.onclick = () => {
      close(); openTopic(button.dataset.studyTopic);
    };
  }
  overview();
}

function collectionBuilder(seed = []) {
  const { show, close, b, bind, message } = AccountPanel;
  const t = (en, ru) => studioLocale === 'ru' ? ru : en;
  const chosen = new Set(seed);
  const items = jobCollections.read();
  const names = items.map((item, index) => `<option value="${index}">${esc(item.title)}</option>`).join('');
  show(t('Build a collection','Собрать подборку'), `${items.length ? `<label for="existingList">${t('Collection','Подборка')}</label>
    <select id="existingList"><option value="">${t('New collection','Новая подборка')}</option>${names}</select>` : ''}
    <div id="newListName"><label for="listName">${t('Collection name','Название подборки')}</label>
    <input id="listName" type="text" maxlength="80" autocomplete="off"></div>
    <label for="listQuery">${t('Find a question or topic','Найти вопрос или тему')}</label>
    <input id="listQuery" type="search" maxlength="120" autocomplete="off">
    <div class="account-actions">${b('listSaved',t('Add bookmarks','Добавить избранное'))}
    ${b('listSelected',t('View selection','Показать выбранные'))}</div>
    <div class="question-choices" id="listResults"></div>
    <div class="account-section"><strong id="listCount" aria-live="polite"></strong>
    ${b('saveList', t('Save collection','Сохранить подборку'),'account-primary')}</div>`, null, true);
  let selected = false;
  const current = () => $('existingList')?.value ? items[Number($('existingList').value)] : null;
  function update() {
    $('listCount').textContent = chosen.size + ' / 60';
    $('saveList').disabled = !chosen.size;
    $('listSelected').setAttribute('aria-pressed', String(selected));
    for (const input of $('listResults').querySelectorAll('input')) {
      input.checked = chosen.has(input.value);
      input.disabled = !input.checked && chosen.size >= 60;
    }
  }
  function search() {
    const term = $('listQuery').value.trim();
    const matches = term ? globalMatches(term).map(hit => hit.q) : all;
    const visible = selected ? [...chosen].map(id => byId.get(id)) : matches.slice(0, 60);
    $('listResults').innerHTML = visible.map(q =>
      `<label class="account-check"><input type="checkbox" value="${q.id}"><span><small>${q.id}</small>${technicalText(q.question)}</span></label>`).join('') ||
      `<p>${t('No questions here yet.','Здесь пока нет вопросов.')}</p>`;
    $('listResults').scrollTop = 0;
    update();
  }
  if ($('existingList')) $('existingList').onchange = () => {
    const collection = current();
    $('newListName').hidden = !!collection;
    chosen.clear();
    for (const id of [...(collection?.questionIds || []), ...seed]) if (chosen.size < 60) chosen.add(id);
    selected = false; search();
  };
  $('listQuery').oninput = () => { selected = false; search(); };
  $('listResults').onchange = event => {
    if (event.target.checked) chosen.add(event.target.value);
    else chosen.delete(event.target.value);
    update();
  };
  bind('listSaved', () => {
    for (const id of savedQuestions) if (chosen.size < 60) chosen.add(id);
    selected = true; search();
    if ([...savedQuestions].some(id => !chosen.has(id))) message(t('Only 60 questions fit in one collection.', 'В подборке помещается 60 вопросов.'));
  });
  bind('listSelected', () => { selected = !selected; search(); });
  $('saveList').onclick = () => {
    const collection = current();
    const result = collection ? jobCollections.update(collection.id, [...chosen]) : jobCollections.save($('listName').value, [...chosen]);
    if (!result.ok) return message(result.error);
    close(); jobCollections.open($('jobCollectionsNav'));
  };
  search();
}

function mountStudyAccount() {
  const learning = () => {
    if (document.body.classList.contains('drawer-open')) $('menuToggle').click();
    personalLearning();
  };
  $('segments').addEventListener('click', event => {
    if (event.target.closest('#myLearningNav')) learning();
  });
  AccountPanel.mount(appBar, {
    byId, learning, save: jobCollections.save,
    open(id) { learningCollection = null; openQuestion(id); },
    collections: () => jobCollections.open($('jobCollectionsNav'))
  });
  if (location.hash === '#view=learning') {
    history.replaceState(null, '', location.pathname + location.search);
    learning();
  }
}
