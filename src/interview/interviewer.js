// Only explicitly saved templates and rapid rounds persist. Candidate information stays in this tab.
(() => {
  const {data,$,esc,t,icon,label,link,header,bindDialog,dialog,confirmAction,level}=Tool;
  const planner=InterviewPlanner;
  const byId=new Map(data.questions.map(q=>[q.id,q]));
  const topics=new Map(data.topics.map(topic=>[topic.id,topic]));
  const rapidById=new Map(data.rapid.map(item=>[item.questionId,item]));
  const rapidRows=data.rapid.map(item=>{
    const {id,topic,section,level,keywords}=byId.get(item.questionId);
    return {id,topic,section,level,keywords,en:item.en,ru:item.ru};
  }).sort((a,b)=>Number(!['abap','rap'].includes(a.topic))-Number(!['abap','rap'].includes(b.topic)));
  const readRounds=()=>planner.savedRounds(data,Tool.read('rapid-sets','[]'));
  const pickerLabel=count=>icon('list')+(count?t('My rounds','Мои блицы')+' · '+count:
    t('Pick & save questions','Выбрать и сохранить вопросы'));
  const topicTitle=id=>topics.get(id)[Tool.lang];
  const text=q=>q[Tool.lang];
  const roleName=role=>({junior:'Junior',middle:'Middle',senior:'Senior',architect:t('Architect','Архитектор')})[role];
  const profileName=id=>({
    general:t('ABAP developer','ABAP-разработчик'),
    classic:t('Classic ABAP & enhancements','Классический ABAP и расширения'),
    cloud:'ABAP Cloud · RAP · CDS',
    integration:t('Integration & APIs','Интеграции и API'),
    fiori:'SAP Fiori & SAPUI5',
    modernization:t('S/4HANA modernization','Переход на S/4HANA')
  })[id];
  const expectation=role=>({
    junior:t('Look for a clear explanation and a small working example.','Попросите объяснить принцип и привести небольшой рабочий пример.'),
    middle:t('Ask for the implementation steps and one edge case.','Попросите описать шаги реализации и один граничный случай.'),
    senior:t('Ask about failure modes, alternatives and evidence from a real project.','Уточните, что может пойти не так, какие есть альтернативы и как их проверяли на проекте.'),
    architect:t('Ask which constraints drive the decision, who owns the risks and how the outcome will be measured.','Обсудите ограничения, ответственность за риски и способ измерить результат решения.')
  })[role];
  const genericProbe=role=>({
    junior:t('Can you give a small example with an input and the expected result?','Приведёте небольшой пример с исходными данными и результатом?'),
    middle:t('Which edge case would you test first and why?','Какой граничный случай проверите первым и почему?'),
    senior:t('Which failure have you seen in practice and how did you isolate the cause?','С каким сбоем вы сталкивались на практике и как установили причину?'),
    architect:t('Which constraint would change your decision, and how would you validate the alternative?','При каком ограничении вы измените решение и как проверите альтернативу?')
  })[role];
  const newSeed=()=>Math.floor(Math.random()*4294967296);
  let input={role:'senior',profile:'general',count:8,topics:[],vacancy:''};
  let applied,plan,dirty=false,edited=false,configOpen=false;
  let mode='build',current=0,answer=false,probe=false,notesOpen=false;
  let answers=[],round=[],roundSize=10,timed=false,ticker=null,remaining=20,paused=false;
  let rapidFocus='plan',customRound=false;
  const selectedIds=new Set();
  let selectedName='';
  let questionsOnly=false;
  const revisit=new Set(),notes=new Map();
  const focus=id=>{ window.scrollTo(0,0); $(id)?.focus({preventScroll:true}); };
  const blankLink=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
  const libraryLink=q=>blankLink(link('library','q-'+q.id),t('Review','Повторить')+' '+q.id);
  const option=(value,title,selected)=>`<option value="${esc(value)}"${selected?' selected':''}>${esc(title)}</option>`;
  const counts=(label,name,values,value)=>`<div class="select-group" role="group" aria-label="${label}">
    ${values.map(n=>`<button data-${name}="${n}" aria-pressed="${value===n}">${n}</button>`).join('')}</div>`;
  function choices() {
    return `<section class="panel setup" aria-labelledby="setupTitle">
      <h2 id="setupTitle">${t('Candidate profile','Профиль кандидата')}</h2>
      <label class="field" for="profile">${t('Position','Вакансия')}
        <select id="profile">${Object.keys(planner.profiles).map(id=>option(id,profileName(id),input.profile===id)).join('')}</select>
      </label>
      <div class="field"><span>${t('Seniority','Уровень')}</span>
        <div class="select-group roles" role="group" aria-label="${t('Seniority','Уровень')}">
          ${planner.roles.map(role=>`<button data-role="${role}" aria-pressed="${input.role===role}">${roleName(role)}</button>`).join('')}
        </div>
      </div>
      <div class="flex spread quantity"><span>${t('Questions','Вопросов')}</span>
        ${counts(t('Plan length','Длина плана'),'size',[5,8,12],input.count)}
      </div>
      <label for="vacancy" class="field">${t('Job requirements','Требования вакансии')}
        <textarea id="vacancy" autocomplete="off" spellcheck="false" maxlength="3200" rows="3" placeholder="${t('Optional, e.g. RAP, EML, CDS and OData V4','Например, RAP, EML, CDS и OData V4')}"></textarea>
      </label>
      <p class="muted privacy">${t('Optional. Use skills only. Text stays in this tab.','Необязательно. Укажите навыки без личных данных. Текст остаётся в этой вкладке.')}</p>
      <div id="skills" class="muted" role="status"></div>
      <details id="scope" ${configOpen?'open':''}><summary>${t('Limit topics','Ограничить темы')} <span id="scopeCount"></span></summary>
        <div class="scope-list">${data.topics.map(topic=>`<label><input type="checkbox" data-scope="${topic.id}" ${input.topics.includes(topic.id)?'checked':''}>${esc(topicTitle(topic.id))}</label>`).join('')}</div>
        <button id="clearScope" class="ghost">${t('All topics','Все темы')}</button>
      </details>
      <button class="primary" id="build"></button>
      <p class="muted" id="pending" role="status" hidden></p>
    </section>`;
  }
  function rapidCapacity() {
    const scope=planner.rapidTopics[rapidFocus];
    return scope?rapidRows.filter(row=>scope.includes(row.topic)).length:plan.rapidCount;
  }
  function roundLength() {
    const cap=rapidCapacity();
    if (!cap) return `<p class="muted">${t('No matching prompts. Try another topic or pick questions below.','Нет подходящих вопросов. Смените тему или выберите вопросы вручную.')}</p>`;
    const lengths=cap<10?[cap]:[10,15,20].filter(n=>n<=cap);
    if (!lengths.includes(roundSize)) roundSize=lengths.find(n=>n>=roundSize) || lengths.at(-1);
    return `<div class="flex spread quantity"><span>${t('Questions','Вопросов')}</span>
      ${counts(t('Round length','Длина блица'),'round',lengths,roundSize)}</div>`;
  }
  function brief() {
    const focuses={plan:t('By plan','По плану'),abap:'Core ABAP',rap:'RAP',mixed:'ABAP + RAP'};
    return `<section class="panel brief" aria-labelledby="quickHeading">
      <div class="flex spread"><h2 tabindex="-1" id="quickHeading">${t('Quick round','Блиц')}</h2><span class="badge">${t('Yes / No','Да / Нет')}</span></div>
      <div id="roundLength">${roundLength()}</div>
      <div class="select-group rapid-focus" role="group" aria-label="${t('Round topics','Темы блица')}">
        ${Object.entries(focuses).map(([id,name])=>`<button data-rapid-focus="${id}" aria-pressed="${rapidFocus===id}">${name}</button>`).join('')}
      </div>
      <label for="timed" class="flex"><input type="checkbox" id="timed" ${timed?'checked':''}>${t('20-second guide per question','Ориентир на вопрос — 20 секунд')}</label>
      <button id="startRapid">${icon('play')}${t('Start quick round','Начать блиц')}</button>
      <button id="pickRapid" class="ghost">${pickerLabel(readRounds().length)}</button>
    </section>`;
  }
  function rapidPicker() {
    let saved=readRounds(), selectedOnly=false;
    const modal=dialog('picker',t('My quick rounds','Мои блицы'),`<div class="picker-body rapid-picker">
      <div class="rapid-saved" id="savedTools">
        <select id="savedRapid" aria-label="${t('Saved rounds','Сохранённые блицы')}"></select>
        <button id="deleteRapid" class="ghost">${t('Delete','Удалить')}</button>
      </div>
      <div class="picker-filters">
        <input id="findRapid" type="search" maxlength="160" autocomplete="off" placeholder="${t('Text or ID','Текст или ID')}" aria-label="${t('Search questions','Поиск вопросов')}">
        <select id="rapidTopic" aria-label="${t('Topic','Тема')}">
          ${option('',t('All topics','Все темы'))}${option('abap','Core ABAP')}${option('rap','RAP')}
          ${data.topics.filter(topic=>!['abap','rap'].includes(topic.id)).map(topic=>option(topic.id,topicTitle(topic.id))).join('')}
        </select>
      </div>
      <div class="rapid-count actions spread">
        <span class="muted" id="rapidFound" role="status"></span>
        <button class="ghost" id="rapidOnly" aria-pressed="false" aria-live="polite"></button>
        <button class="ghost" id="clearRapid">${t('Clear','Сбросить')}</button>
      </div>
      <ul class="picker-list" id="rapidOptions"></ul>
      <div class="rapid-footer">
        <div class="rapid-saved">
          <input id="rapidName" type="text" maxlength="60" autocomplete="off" spellcheck="false"
            placeholder="${t('Round name','Название блица')}" aria-label="${t('Round name','Название блица')}">
          <button id="saveRapid">${t('Save','Сохранить')}</button>
        </div>
        <p id="rapidStatus" class="muted" role="status"></p>
        <div class="actions spread">
          <label class="flex"><input type="checkbox" id="rapidTimer" ${timed?'checked':''}>${t('20 s per question','20 с на вопрос')}</label>
          <button id="startSelected" class="primary">${icon('play')}${t('Start','Начать')} <span id="rapidCount"></span></button>
        </div>
      </div>
    </div>`);
    const status=(message,warning=false)=>{
      $('rapidStatus').textContent=message || (StudioAccount.user ?
        t('Only the name and question IDs sync with your account.', 'В аккаунте сохраняются только название и ID вопросов.') :
        t('Only the name and question IDs are saved in this browser.', 'В этом браузере сохраняются только название и ID вопросов.'));
      $('rapidStatus').classList.toggle('warn',warning);
    };
    function syncSaved(index) {
      $('savedTools').hidden=!saved.length;
      $('savedRapid').innerHTML=option('',t('Saved rounds','Сохранённые блицы')+' · '+saved.length)+
        saved.map(({name,ids},i)=>option(i,name+' · '+ids.length,i===index)).join('');
      $('deleteRapid').disabled=$('savedRapid').value==='';
    }
    function syncSelection() {
      const count=selectedIds.size;
      $('rapidOnly').textContent=t('Selected','Выбрано')+' · '+count;
      $('rapidOnly').setAttribute('aria-pressed',String(selectedOnly));
      $('rapidCount').textContent='· '+count;
      $('clearRapid').disabled=$('rapidOnly').disabled=$('startSelected').disabled=$('saveRapid').disabled=!count;
    }
    function show() {
      if (!selectedIds.size) selectedOnly=false;
      if (selectedOnly) $('findRapid').value=$('rapidTopic').value='';
      const rows=selectedOnly?planner.selectedPrompts(data,selectedIds).map(item=>byId.get(item.questionId)):
        planner.search(rapidRows,$('findRapid').value,$('rapidTopic').value);
      $('rapidFound').textContent=selectedOnly?t('Pick order','По порядку'):t('Found','Найдено')+' · '+rows.length;
      $('rapidOptions').innerHTML=rows.map(({id,topic,level:depth})=>`<li><label>
        <input type="checkbox" data-rapid-id="${id}" ${selectedIds.has(id)?'checked':''}>
        <span><small>${id} · ${esc(topicTitle(topic))} · ${level(depth)}</small>${esc(text(rapidById.get(id)).question)}</span>
      </label></li>`).join('') || `<li class="empty">${t('No results. Try a different topic or a shorter query.','Ничего не найдено. Измените тему или сократите запрос.')}</li>`;
      $('rapidOptions').scrollTop=0;
      syncSelection();
    }
    function showAll() { selectedOnly=false;show(); }
    function clear() {
      selectedIds.clear();
      selectedName=$('rapidName').value='';
      syncSaved();
      showAll();
      status();
    }
    function store(next) {
      if (next.length > 50) { status(t('You can save 50 rapid rounds.', 'Можно сохранить 50 блицев.')); return false; }
      if (!Tool.save('rapid-sets',JSON.stringify(next))) {
        status(t('Storage unavailable. You can still start this round.',
          'Хранилище недоступно. Блиц всё равно можно начать.'),true);
        return false;
      }
      saved=next;
      $('pickRapid').innerHTML=pickerLabel(saved.length);
      return true;
    }
    $('findRapid').oninput=showAll;
    $('rapidTopic').onchange=showAll;
    $('rapidOnly').onclick=()=>{selectedOnly=!selectedOnly;show();};
    $('clearRapid').onclick=clear;
    $('rapidTimer').onchange=e=>{timed=$('timed').checked=e.target.checked;};
    $('rapidName').value=selectedName;
    $('rapidName').oninput=e=>{selectedName=e.target.value;status();};
    $('rapidOptions').onchange=e=>{
      const id=e.target.dataset.rapidId;
      if (e.target.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      if (selectedOnly) {
        const index=Array.from($('rapidOptions').children).indexOf(e.target.closest('li'));
        show();
        const boxes=$('rapidOptions').querySelectorAll('input');
        (selectedOnly?boxes[Math.min(index,boxes.length-1)]:$('findRapid')).focus();
      } else syncSelection();
      status();
    };
    $('savedRapid').onchange=e=>{
      if (!e.target.value) {clear();return;}
      const item=saved[Number(e.target.value)];
      selectedIds.clear();
      item.ids.forEach(id=>selectedIds.add(id));
      selectedName=$('rapidName').value=item.name;
      $('deleteRapid').disabled=false;
      selectedOnly=true;
      show();status();
    };
    $('deleteRapid').onclick=()=>{
      const item=saved[Number($('savedRapid').value)];
      confirmAction(t('Delete saved round?','Удалить сохранённый блиц?'),
        StudioAccount.user ? t('This removes the round from your account.', 'Блиц будет удалён из аккаунта.') :
          t('This removes the round from this browser.','Блиц будет удалён из этого браузера.'),
        t('Delete','Удалить'),()=>{
          if (!store(readRounds().filter(row=>row.name!==item.name))) return;
          clear();
          status(t('Round deleted.','Блиц удалён.'));
          $('findRapid').focus();
        },$('deleteRapid'));
    };
    $('saveRapid').onclick=()=>{
      const name=planner.roundName(selectedName);
      if (!name) {
        status(t('Use a name of 1–60 characters without angle brackets or control characters.',
          'Введите название от 1 до 60 символов без угловых скобок и управляющих символов.'),true);
        $('rapidName').focus();
        return;
      }
      const next=readRounds(), index=next.findIndex(item=>item.name.toLowerCase()===name.toLowerCase());
      const save=()=>{
        const item={name,ids:[...selectedIds]};
        if (index<0) next.push(item);
        else next[index]=item;
        if (!store(next)) return;
        selectedName=$('rapidName').value=name;
        syncSaved(index<0?next.length-1:index);
        status(StudioAccount.user ? t('Round saved.', 'Блиц сохранён.') :
          t('Round saved in this browser.','Блиц сохранён в этом браузере.'));
      };
      if (index<0) save();
      else confirmAction(t('Replace saved round?','Заменить сохранённый блиц?'),
        t('This name is in use. Replace its question list?','Это название уже занято. Заменить список вопросов?'),
        t('Replace','Заменить'),save,$('saveRapid'));
    };
    $('startSelected').onclick=()=>{
      if (!selectedIds.size) return;
      modal.close();
      modal.replaceChildren();
      startQuick(true);
    };
    // A closed picker should leave no private round titles in the presentation DOM.
    modal.addEventListener('close',()=>{if (!modal.open) modal.replaceChildren();},{once:true});
    syncSaved(saved.findIndex(item=>item.name===selectedName));
    status();show();$('findRapid').focus();
  }
  function dirtyNotice() {
    dirty=['role','profile','count','vacancy'].some(key=>input[key]!==applied[key]) ||
      input.topics.join(',')!==applied.topics.join(',');
    $('pending').hidden=!dirty;
    $('pending').textContent=dirty?t('Apply the new settings before starting.','Примените новые настройки перед началом.'):'';
    $('build').innerHTML=dirty?icon('check')+t('Update plan','Обновить план'):icon('swap')+t('Shuffle questions','Сменить вопросы');
    $('scopeCount').textContent=input.topics.length ? '· '+input.topics.length : '';
    const detected=planner.detect(input.vacancy);
    const groups=[];
    if (input.vacancy.trim()) {
      if (detected.selected.length) groups.push(t('Skills found','Найденные навыки')+' · '+detected.selected.map(x=>x.name).join(', '));
      if (detected.excluded.length) groups.push(t('Excluded','Исключено')+' · '+detected.excluded.map(x=>x.name).join(', '));
      if (!groups.length) groups.push(t('No matching keywords. Using the position and topics.','Знакомых терминов нет. Подбор по вакансии и темам.'));
    }
    $('skills').textContent=groups.join('\n');
    for (const id of ['startInterview','copyPlan']) if ($(id)) $(id).disabled=dirty;
    $('startRapid').disabled=dirty || !rapidCapacity();
    const slot=$('taskSlot');
    $('jumpCoding').hidden=!plan.exercise;
    if (slot.dataset.pending!==String(dirty)) {
      slot.dataset.pending=String(dirty);
      slot.innerHTML=challenge();
      if ($('replaceTask')) bindDialog($('replaceTask'),exercisePicker);
    }
    $('planHeading').textContent=dirty?t('Current plan','Текущий план'):t('Interview plan','План интервью');
  }
  function bindSelection(name,fn) {
    const buttons=document.querySelectorAll('[data-'+name+']');
    for (const button of buttons) button.onclick=()=>{
      for (const item of buttons) item.setAttribute('aria-pressed',String(item===button));
      fn(button.getAttribute('data-'+name));
    };
  }
  function templates() {
    const { show, close, b, bind, message } = AccountPanel;
    let items = [];
    try {
      const records = JSON.parse(Tool.read('templates','[]'));
      items = records.filter(record => planner.roundName(record?.name) &&
        planner.roles.includes(record.role) && Object.hasOwn(planner.profiles, record.profile) &&
        Array.isArray(record.topics) && record.topics.every(id => topics.has(id)) &&
        Array.isArray(record.ids) && record.ids.length && record.ids.length <= 20 &&
        record.ids.every(id => byId.has(id)) && new Set(record.ids).size === record.ids.length &&
        (!record.exercise || data.exercises.some(row => row.id === record.exercise))).slice(0, 50);
    } catch { /* Missing templates do not affect the current interview. */ }
    const write = next => {
      if (!Tool.save('templates', JSON.stringify(next))) {
        message(t('Storage unavailable.', 'Хранилище недоступно.'));
        return false;
      }
      items = next;
      return true;
    };
    const unique = (name, except) => {
      if (!name || items.some(item => item !== except && item.name.toLowerCase() === name.toLowerCase())) {
        message(t('Use a unique name of 1–60 characters.', 'Укажите уникальное название от 1 до 60 символов.'));
        return false;
      }
      return true;
    };
    const heading = t('Interview templates','Шаблоны интервью');
    const label = t('Template name', 'Название шаблона');
    function list() {
      show(heading, `<p>${t('Save the level, profile, topics, exact question order and coding task. Vacancy text, answers, scores and notes stay out of the template. Do not include names of candidates.',
        'Сохраняются уровень, профиль, темы, порядок вопросов и задача. Вакансия, ответы, оценки и заметки в шаблон не входят. Не указывайте имя кандидата.')}</p>
        ${dirty || !plan.questions.length ? `<small>${t('Apply your settings before saving a plan.', 'Чтобы сохранить план, примените настройки.')}</small>` :
          `<label for="templateName">${label}</label><input id="templateName" type="text" maxlength="60" autocomplete="off">
          ${b('saveTemplate', t('Save current plan','Сохранить текущий план'), 'account-primary')}`}
        ${items.map((item, index) => `<div class="account-link">
          <strong>${esc(item.name)}</strong>
          <small>${roleName(item.role)} · ${profileName(item.profile)} · ${item.ids.length} ${t('questions','вопр.')}</small>
          <div class="account-actions">${b('use-template-' + index,t('Load','Открыть'))}
          ${b('rename-template-' + index,t('Rename','Переименовать'))}
          ${b('delete-template-' + index,t('Delete…','Удалить…'),'account-danger')}</div></div>`).join('')}`, null, true);
      bind('saveTemplate', () => {
        if (items.length >= 50) return message(t('You can save 50 templates.', 'Можно сохранить 50 шаблонов.'));
        const name = planner.roundName($('templateName').value);
        if (!unique(name)) return;
        const item = { name, role: applied.role, profile: applied.profile, topics: [...applied.topics],
          ids: plan.questions.map(question => question.id), exercise: plan.exercise?.id || '' };
        if (write([item, ...items])) { list(); message(t('Template saved.', 'Шаблон сохранён.')); }
      });
      items.forEach((item, index) => {
        bind('rename-template-' + index, () => {
          show(t('Rename template', 'Переименовать шаблон'),
            `<label for="renameTemplate">${label}</label><input type="text" id="renameTemplate" value="${esc(item.name)}" maxlength="60" autocomplete="off">
            ${b('changeName', t('Save','Сохранить'), 'account-primary')}`, list);
          bind('changeName', () => {
            const name = planner.roundName($('renameTemplate').value);
            if (unique(name, item) && write(items.map(row => row === item ? { ...row, name } : row))) list();
          });
        });
        bind('delete-template-' + index, () => {
          show(t('Delete template?', 'Удалить шаблон?'), `<p>${esc(item.name)}</p>
            <div class="account-actions">${b('cancelTemplate', t('Cancel','Отмена'))}
            ${b('removeTemplate', t('Delete','Удалить'), 'account-danger')}</div>`, list);
          bind('cancelTemplate', list);
          bind('removeTemplate', () => { if (write(items.filter(row => row !== item))) list(); });
        });
        bind('use-template-' + index, () => {
          const load = () => {
            close();
            input = { role: item.role, profile: item.profile, topics: [...item.topics], vacancy: '',
              count: [5,8,12].includes(item.ids.length) ? item.ids.length : 8 };
            apply();
            plan.questions = item.ids.map(id => byId.get(id));
            plan.exercise = data.exercises.find(exercise => exercise.id === item.exercise);
            edited = true;
            buildView();
            $('planHeading').focus();
          };
          if (!dirty && !edited && !notes.size && !revisit.size && !input.vacancy) return load();
          show(t('Load template?', 'Открыть шаблон?'), `<p>${t('The current plan, vacancy, marks and notes will be cleared.',
            'Текущий план, вакансия, отметки и заметки будут очищены.')}</p>
            <div class="account-actions">${b('cancelTemplate',t('Cancel','Отмена'))}
            ${b('loadTemplate',t('Load','Открыть'),'account-primary')}</div>`, list);
          bind('cancelTemplate', list);
          bind('loadTemplate', load);
        });
      });
    }
    list();
  }
  function setPresentation() {
    document.body.classList.toggle('questions-only', questionsOnly);
  }

  function buildView() {
    setPresentation();
    $('workspace').innerHTML=`<div class="page-head flex spread">
      <h1 tabindex="-1" id="heading">${t('Interviewer','Интервьюер')}</h1>
      <div class="flex">
        <button id="openTemplates">${icon('list')}${t('Templates','Шаблоны')}</button>
        <button class="ghost" id="guide">${icon('info')}${t('How it works','Как это работает')}</button>
      </div>
    </div>
    <div class="jump-to" role="group" aria-label="${t('Jump to','Перейти')}">
      <button id="jumpPlan">${icon('list')}${t('Plan','План')} · ${plan.questions.length}</button>
      <button id="jumpQuick">${icon('clock')}${t('Quick round','Блиц')}</button>
      <button id="jumpCoding">${icon('coding')}Live coding</button>
    </div><div class="builder">
      ${choices()}${brief()}
      <section class="panel plan" id="plan" aria-labelledby="planHeading"></section></div>`;
    $('vacancy').value=input.vacancy;
    $('profile').onchange=e=>{input.profile=e.target.value;dirtyNotice();};
    bindSelection('role',value=>{input.role=value;dirtyNotice();});
    bindSelection('size',value=>{input.count=Number(value);dirtyNotice();});
    const chooseLength=()=>bindSelection('round',value=>{roundSize=Number(value);});
    chooseLength();
    bindSelection('rapid-focus',value=>{
      rapidFocus=value;
      $('roundLength').innerHTML=roundLength();
      chooseLength();
      $('startRapid').disabled=dirty || !rapidCapacity();
    });
    $('vacancy').oninput=e=>{ input.vacancy=e.target.value;dirtyNotice(); };
    $('scope').ontoggle=e=>{if(e.target.isConnected) configOpen=e.target.open;};
    $('clearScope').onclick=()=>{
      input.topics=[];
      document.querySelectorAll('[data-scope]').forEach(box=>box.checked=false);
      dirtyNotice();
    };
    document.querySelectorAll('[data-scope]').forEach(box=>box.onchange=()=>{
      input.topics=Array.from(document.querySelectorAll('[data-scope]:checked'),el=>el.dataset.scope);
      dirtyNotice();
    });
    $('timed').onchange=e=>{ timed=e.target.checked; };
    $('startRapid').onclick=()=>startQuick(false);
    bindDialog($('pickRapid'),rapidPicker);
    bindDialog($('openTemplates'),templates);
    bindDialog($('guide'),guide);
    function jump(id) {
      $(id).focus({preventScroll:true}); $(id).scrollIntoView({block:'center'});
    }
    $('jumpPlan').onclick=()=>jump('planHeading');
    $('jumpQuick').onclick=()=>jump('quickHeading');
    $('jumpCoding').onclick=()=>jump(dirty?'updateTask':'liveTask');
    $('build').onclick=()=>refreshPlan();
    planView();

    function refreshPlan(openTask=false) {
      const next=()=>{
        apply();buildView();
        if (openTask && $('liveTask')) { jump('liveTask');return; }
        $('planHeading').focus({preventScroll:true});
        $('plan').scrollIntoView({block:'start'});
      };
      if (edited || notes.size || revisit.size) {
        confirmAction(t('Replace this interview plan?','Заменить этот план интервью?'),
          t('Manual selections, marks and notes for this plan will be cleared.','Ручной подбор, отметки и заметки к текущему плану будут удалены.'),
          t('Replace plan','Заменить план'),next,$(openTask?'updateTask':'build'));
      } else next();
    }
    $('plan').onclick=e=>{
      if (e.target.closest('#updateTask')) refreshPlan(true);
    };
  }
  function apply() {
    applied={...input,topics:[...input.topics],seed:newSeed()};
    plan=planner.build(data,applied);
    dirty=false;edited=false;
    notes.clear();revisit.clear();
  }
  function editButton(name,at,title,svg,disabled=false) {
    const caption=title+' · '+(at+1);
    return `<button type="button" class="icon-button" data-${name}="${at}" aria-label="${esc(caption)}" title="${esc(title)}" ${disabled?'disabled':''}>${icon(svg)}</button>`;
  }
  function challenge() {
    const item=plan.exercise;
    if (!item) return '';
    if (dirty) return `<div class="challenge">
      <p>${t('Update the plan to get a task for the new settings.','Обновите план, чтобы подобрать задачу по новым условиям.')}</p>
      <button id="updateTask">${icon('check')}${t('Update plan','Обновить план')}</button></div>`;
    const url=link('coding')+'&mode=interview#'+item.id;
    return `<div class="challenge">
      <div><h3>${t('Optional live coding','Задача для лайв-кодинга')}</h3>
      <p>${esc(item[Tool.lang])}</p>
      <small>${item.id} · ${level(item.level)} · ${item.minutes} ${t('min','мин')}</small>
      <p class="muted">${t('Opens in a new tab with hints and the solution hidden.','Откроется в новой вкладке без подсказок и решения.')}</p></div>
      <div class="actions">
        <button id="replaceTask">${icon('swap')}${t('Change','Заменить')}</button>
        <a class="button" id="liveTask" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('coding')}${t('Open task','Открыть задачу')}</a>
      </div></div>`;
  }
  function planView() {
    const list=plan.questions;
    $('jumpPlan').innerHTML=icon('list')+t('Plan','План')+' · '+list.length;
    const available=list.length>0;
    const max=list.length>=20;
    $('plan').innerHTML=`<div class="plan-head">
      <div class="flex spread"><h2 tabindex="-1" id="planHeading"></h2>
      <span class="badge" id="currentRole">${roleName(applied.role)}</span></div>
      <div class="muted profile-summary">${profileName(applied.profile)} · ${list.length} ${t('questions','вопр.')}
        ${applied.topics.length?' · '+applied.topics.map(topicTitle).map(esc).join(', '):''}</div>
      <p class="role-expectation">${expectation(applied.role)}</p>
      ${available?`<div class="actions">
        <button id="startInterview" class="primary">${icon('play')}${t('Start interview','Начать интервью')}</button>
        <button id="copyPlan">${icon('copy')}${t('Copy questions','Копировать вопросы')}</button>
      </div>`:''}
      <p id="copyResult" role="status" class="muted"></p>
      ${!edited && list.length<applied.count?`<p class="muted shortage">${t('Only this many questions fit the selected criteria. Widen the topics or add one manually.','В выборке меньше вопросов, чем запрошено. Расширьте темы или добавьте вопросы вручную.')}</p>`:''}
    </div>
    <ol class="plan-list">${list.map((q,i)=>`<li>
      <span class="counter">${String(i+1).padStart(2,'0')}</span>
      <div class="line-text"><div class="meta">${esc(topicTitle(q.topic))} · ${q.id}${revisit.has(q.id)?' · '+t('Revisit','Уточнить'):''}</div>
        <p>${technicalText(text(q).question)}</p></div>
      <div class="edit-actions">
        ${editButton('up',i,t('Move up','Выше'),'up',!i)}
        ${editButton('down',i,t('Move down','Ниже'),'down',i===list.length-1)}
        ${editButton('replace',i,t('Replace','Заменить'),'swap')}
        ${editButton('remove',i,t('Remove','Убрать'),'close')}
      </div>
    </li>`).join('')}</ol>
    <div class="plan-tail"><button id="addQuestion" class="ghost" ${max?'disabled':''}>${icon('plus')}${t('Add a question','Добавить вопрос')}${max?' · 20 / 20':''}</button></div>
    <div id="taskSlot"></div>`;
    if (available) {
      $('startInterview').onclick=()=>{ current=0;mode='interview';showQuestion(); };
      $('copyPlan').onclick=copyQuestions;
    }
    const buttons=(name,action)=>document.querySelectorAll('[data-'+name+']').forEach(button=>{
      const activate=()=>action(Number(button.dataset[name]),button);
      if (name==='replace') bindDialog(button,activate);
      else button.onclick=activate;
    });
    const move=(i,d)=>{
      [list[i],list[i+d]]=[list[i+d],list[i]];
      edited=true; planView();
      const direction=d>0?'down':'up';
      const target=document.querySelector('[data-'+direction+'="'+(i+d)+'"]');
      (target.disabled?document.querySelector('[data-replace="'+(i+d)+'"]'):target).focus();
    };
    buttons('up',i=>move(i,-1));buttons('down',i=>move(i,1));buttons('replace',questionPicker);
    buttons('remove',(i,button)=>{
      const id=list[i].id;
      const remove=()=>{
        list.splice(i,1); notes.delete(id);revisit.delete(id); edited=true;planView();
        (document.querySelector('[data-remove="'+Math.min(i,list.length-1)+'"]')||$('addQuestion')).focus();
      };
      if (notes.has(id)) confirmAction(t('Remove question?','Удалить вопрос?'),
        t('This will also remove your notes for this question.','Заметки к этому вопросу также будут удалены.'),t('Remove','Удалить'),remove,button);
      else remove();
    });
    bindDialog($('addQuestion'),()=>questionPicker(-1));
    dirtyNotice();
  }
  async function copyQuestions() {
    const plain=plan.questions.map((q,i)=>(i+1)+'. '+text(q).question).join('\n\n');
    const button=$('copyPlan');
    try {
      await navigator.clipboard.writeText(plain);
      if (button.isConnected) $('copyResult').textContent=t('Questions copied. Answers and notes are excluded.','Вопросы скопированы без ответов и заметок.');
    } catch {
      if (!button.isConnected) return;
      button.focus({preventScroll:true});
      dialog('picker',t('Copy questions','Копировать вопросы'),`<div class="dialog-copy"><textarea id="copyText" aria-label="${t('Questions','Вопросы')}" readonly rows="10"></textarea>
        <p class="muted">${t('Select and copy the text with your device’s Copy command.','Скопируйте выделенный текст через меню устройства.')}</p></div>`);
      $('copyText').value=plain; $('copyText').focus(); $('copyText').select();
    }
  }
  function pickerView(title,filters,getRows,select) {
    const modal=dialog('picker',title,`<div class="picker-body">
      <div class="picker-filters">
        <input id="findItem" type="search" maxlength="160" placeholder="${t('Search in English or Russian, or enter an ID','Поиск на русском, английском или по ID')}" aria-label="${t('Search','Поиск')}">
        ${filters}</div>
      <div class="picker-count muted" id="foundItems" role="status"></div>
      <ul class="picker-list" id="options"></ul></div>`);
    function show(){
      const rows=getRows($('findItem').value);
      $('foundItems').textContent=t('Found','Найдено')+' · '+rows.length;
      $('options').innerHTML=rows.map(({id,title,sub})=>`<li><button data-option="${id}"><span class="badge">${id}</span>
        <span>${esc(title)}<small>${esc(sub)}</small></span>${icon('right')}</button></li>`).join('')||
        `<li class="empty">${t('No results. Try a topic or a shorter query.','Ничего не найдено. Измените тему или сократите запрос.')}</li>`;
      $('options').scrollTop=0;
    }
    $('options').onclick=e=>{
      const id=e.target.closest('button')?.dataset.option;
      if (id) {modal.close();select(id);}
    };
    $('findItem').oninput=show;
    modal.querySelectorAll('select').forEach(el=>el.onchange=show);
    $('findItem').onkeydown=event=>{
      if(event.key==='Enter' && !event.isComposing) {event.preventDefault();$('options').querySelector('button')?.click();}
      if(event.key==='ArrowDown'){event.preventDefault();$('options').querySelector('button')?.focus();}
    };
    show();$('findItem').focus();
  }
  function questionPicker(i) {
    const existing=new Set(plan.questions.map(q=>q.id));
    const pool=data.questions.filter(q=>!existing.has(q.id));
    const title=i<0?t('Add a question','Добавить вопрос'):t('Replace','Заменить')+' '+plan.questions[i].id;
    const filters=`<select id="topicFilter" aria-label="${t('Topic','Тема')}">
      ${option('',t('All topics','Все темы'))}${data.topics.map(item=>option(item.id,topicTitle(item.id),applied.topics.length===1 && applied.topics[0]===item.id)).join('')}</select>
      <select id="difficulty" aria-label="${t('Difficulty','Сложность')}">
        ${option('',t('Any difficulty','Любая сложность'))}${['core','applied','advanced'].map(id=>option(id,level(id))).join('')}</select>`;
    pickerView(title,filters,query=>planner.search(pool,query,$('topicFilter').value)
      .filter(q=>!$('difficulty').value || $('difficulty').value===q.level)
      .map(q=>({id:q.id,title:text(q).question,sub:topicTitle(q.topic)+' · '+level(q.level)})),id=>{
        const prev=plan.questions[i]?.id;
        const commit=()=>{
          if (prev) { notes.delete(prev);revisit.delete(prev); }
          const index=i<0?plan.questions.length:i;
          plan.questions[index]=byId.get(id);
          edited=true;planView();
          document.querySelector('[data-replace="'+index+'"]').focus();
        };
        if (notes.has(prev)) confirmAction(t('Replace question?','Заменить вопрос?'),
          t('Notes attached to the original question will be cleared.','Заметки к прежнему вопросу будут удалены.'),t('Replace','Заменить'),commit);
        else commit();
      });
  }
  function exercisePicker() {
    const filters=`<select id="difficulty" aria-label="${t('Difficulty','Сложность')}">
      ${option('',t('Any difficulty','Любая сложность'))}${['core','applied','advanced'].map(id=>option(id,level(id))).join('')}</select>`;
    pickerView(t('Choose a coding task','Выбор задачи'),filters,query=>StudyTerms.search(data.exercises,query)
      .filter(task=>!$('difficulty').value || task.level===$('difficulty').value)
      .map(task=>({id:task.id,title:task[Tool.lang],sub:level(task.level)+' · '+task.minutes+' '+t('min','мин')})),id=>{
      plan.exercise=data.exercises.find(item=>item.id===id);edited=true;planView();$('liveTask').focus();
    });
  }
  function backToPlan() {
    stopClock();
    mode='build'; questionsOnly=false; answers=[];round=[];
    buildView();focus('heading');
  }
  function frame(size) {
    return `<div class="session-bar flex spread">
      <button class="ghost" id="backPlan">${icon('back')}${t('Back to plan','К плану')}</button>
      <span class="muted">${mode==='quick' && customRound?t('Quick round','Блиц'):roleName(applied.role)} · ${current+1} / ${size}</span>
    </div><progress aria-label="${t('Question','Вопрос')}" value="${current+1}" max="${size}"></progress>`;
  }
  function showQuestion() {
    answer=false; probe=false; notesOpen=false;
    runView();focus('sessionTitle');
  }
  const lines=items=>`<ul>${items.map(item=>`<li>${technicalText(item)}</li>`).join('')}</ul>`;
  function runView() {
    setPresentation();
    const questions=plan.questions;
    const q=questions[current];
    const v=text(q),last=current===questions.length-1;
    const followups=v.followups?.length ? v.followups : [text(rapidById.get(q.id)||{})?.probe || genericProbe(applied.role)];
    $('workspace').innerHTML=`<div class="session">
      ${frame(questions.length)}
      <section class="panel stage">
        <div class="meta"><span class="badge">${q.id}</span>${esc(topicTitle(q.topic))}</div>
        <h1 tabindex="-1" id="sessionTitle">${technicalText(v.question)}</h1>
        ${!questionsOnly?`<div class="stage-actions actions">
          <button aria-expanded="${answer}" id="toggleAnswer" aria-controls="answer">${icon('eye')}${answer?t('Hide answer','Скрыть ответ'):t('Answer guide','Ориентир ответа')}</button>
          <button aria-expanded="${probe}" id="toggleProbe" aria-controls="probe">${t('Follow-up','Уточнение')}</button>
        </div>
        <div id="probe" class="discussion" ${probe?'':'hidden'}><h2>${t('Ask next','Уточните')}</h2>${lines(followups)}</div>
        <div id="answer" class="discussion" ${answer?'':'hidden'}>
          <h2>${t('Answer guide','Ориентир ответа')}</h2><p>${technicalText(v.answer)}</p>
          ${v.signals?.length?`<h3>${t('Listen for','На что обратить внимание')}</h3>${lines(v.signals)}`:''}
          <h3>${t('Common pitfall','Типичная ошибка')}</h3><p>${technicalText(v.pitfall)}</p>
          ${v.evidence?`<h3>${t('Evidence','Чем подтвердить')}</h3><p>${technicalText(v.evidence)}</p>`:''}
          <p>${libraryLink(q)}</p>
        </div>`:''}
        <div class="actions spread session-nav">
          <button id="prev" ${current?'':'disabled'}>${icon('left')}${t('Back','Назад')}</button>
          <button class="primary" id="next">${last?t('Finish','Завершить'):t('Next question','Следующий вопрос')}${icon('right')}</button>
        </div>
      </section>
      <div class="session-extras actions">
        <button id="present" aria-pressed="${questionsOnly}">${icon(questionsOnly?'shrink':'expand')}${questionsOnly?t('Interviewer view','Режим интервьюера'):t('Questions only','Только вопросы')}</button>
        ${questionsOnly?'':`<label class="flex"><input type="checkbox" id="revisit" ${revisit.has(q.id)?'checked':''}>${t('Revisit','Уточнить позже')}</label>
          <button id="openNotes" aria-expanded="${notesOpen}" aria-controls="notes">${t('Notes','Заметки')}${notes.has(q.id)?' · 1':''}</button>`}
      </div>
      ${questionsOnly?'':`<div class="field" id="notes" ${notesOpen?'':'hidden'}>
        <label for="draftNote">${t('Notes for this question','Заметки к вопросу')}</label>
        <textarea id="draftNote" rows="3" maxlength="1600" spellcheck="false" autocomplete="off"></textarea>
        <span class="muted">${t('Private to this tab. Avoid personal details.','Только в этой вкладке. Не указывайте личные данные.')}</span>
      </div>`}
    </div>`;
    $('backPlan').onclick=()=>{
      if (!questionsOnly) return backToPlan();
      confirmAction(t('Return to the plan?','Вернуться к плану?'),
        t('Stop screen sharing first. The plan shows the job description and your marks.',
          'Сначала остановите показ экрана. В плане видны описание вакансии и ваши отметки.'),
        t('Back to plan','К плану'),backToPlan,$('backPlan'));
    };
    $('prev').onclick=()=>{ if (current) { current--;showQuestion(); } };
    $('next').onclick=()=>{
      if (!last) {current++;showQuestion();return;}
      if (questionsOnly) {
        $('workspace').innerHTML=`<div class="session panel stage"><h1 id="done" tabindex="-1">${t('Questions complete','Вопросы закончились')}</h1>
          <button id="returnHost">${t('Return to interviewer view','Вернуться в режим интервьюера')}</button></div>`;
        mode='finish';focus('done');$('returnHost').onclick=()=>{questionsOnly=false;summary();};
      } else summary();
    };
    $('present').onclick=()=>{ questionsOnly=!questionsOnly;showQuestion(); };
    if (questionsOnly) return;
    $('toggleAnswer').onclick=()=>{ answer=!answer; runView(); $('toggleAnswer').focus({preventScroll:true}); };
    $('toggleProbe').onclick=()=>{ probe=!probe; runView(); $('toggleProbe').focus({preventScroll:true}); };
    $('revisit').onchange=e=>e.target.checked?revisit.add(q.id):revisit.delete(q.id);
    $('openNotes').onclick=()=>{
      notesOpen=!notesOpen;$('notes').hidden=!notesOpen;
      $('openNotes').setAttribute('aria-expanded',String(notesOpen));
      if(notesOpen) $('draftNote').focus();
    };
    $('draftNote').value=notes.get(q.id)||'';
    $('draftNote').oninput=e=>{
      if (e.target.value.trim()) notes.set(q.id,e.target.value);
      else notes.delete(q.id);
    };
  }
  function summary() {
    setPresentation();
    mode='summary';
    $('workspace').innerHTML=`<div class="session">
      <section class="panel stage review-list">
        <h1 id="done" tabindex="-1">${t('Interview notes','Заметки по интервью')}</h1>
        <p>${expectation(applied.role)}</p>
        <p class="muted">${t('Marked to revisit','Уточнить позже')} · ${revisit.size}. ${t('Notes last until you replace the plan or leave this page.','Заметки исчезнут после замены плана или ухода со страницы.')}</p>
        <ol>${plan.questions.map((q,i)=>`<li>
          ${revisit.has(q.id)?`<span class="badge">${t('Revisit','Уточнить')}</span>`:''}
          <button class="inline" data-review="${i}">${technicalText(text(q).question)}</button>
          ${notes.has(q.id)?`<p>${esc(notes.get(q.id))}</p>`:''}
        </li>`).join('')}</ol>
        <div class="actions"><button id="clearNotes">${t('Clear notes & marks','Очистить заметки и отметки')}</button>
          <button class="primary" id="backPlan">${t('Back to plan','К плану')}</button></div>
      </section></div>`;
    $('backPlan').onclick=backToPlan;
    $('clearNotes').disabled=!notes.size&&!revisit.size;
    $('clearNotes').onclick=()=>confirmAction(t('Clear all notes and marks?','Очистить все заметки и отметки?'),
      t('Questions stay in the plan.','Вопросы останутся в плане.'),t('Clear','Очистить'),()=>{notes.clear();revisit.clear();summary();},$('clearNotes'));
    document.querySelectorAll('[data-review]').forEach(button=>button.onclick=()=>{
      mode='interview'; current=Number(button.dataset.review);showQuestion();
    });
    focus('done');
  }
  function stopClock() {
    clearInterval(ticker);
    ticker=null;
  }
  function clock() {
    stopClock();
    if (!$('timeLeft')) return;
    function write() {
      $('timeLeft').textContent=remaining>0?remaining+' '+t('s','с'):t('Ask why','Спросите почему');
      $('pauseTimer').hidden=remaining<=0;
    }
    write();
    if (paused || remaining<=0) return;
    const end=Date.now()+remaining*1000;
    ticker=setInterval(()=>{
      remaining=Math.max(0,Math.ceil((end-Date.now())/1000));write();
      if (!remaining) stopClock();
    },200);
  }
  function startQuick(custom) {
    if (!custom && dirty) return;
    const prompts=custom ? planner.selectedPrompts(data,selectedIds) :
      planner.quick(data,{...applied,focus:rapidFocus,count:roundSize,seed:newSeed()});
    if (!prompts.length) return;
    round=prompts;customRound=custom;questionsOnly=false;
    answers=[];current=0;mode='quick';
    nextPrompt();
  }
  function nextPrompt() {
    remaining=20;paused=false;
    quickView();focus('sessionTitle');
  }
  function quickView() {
    setPresentation();
    stopClock();
    const item=round[current], v=text(item);
    const q=byId.get(item.questionId);
    const pick=answers[current];
    const answered=typeof pick==='boolean',ok=pick===item.correct;
    const last=current===round.length-1;
    $('workspace').innerHTML=`<div class="session">
      ${frame(round.length)}
      <section class="panel stage rapid">
        <div class="meta flex spread"><span class="badge">${t('Quick round','Блиц')}</span>
          ${timed&&!answered?`<div class="flex timer"><span id="timeLeft"></span>
            ${label('pauseTimer',paused?t('Resume timer','Продолжить отсчёт'):t('Pause timer','Пауза'),paused?'play':'pause')}</div>`:''}
        </div>
        <h1 id="sessionTitle" tabindex="-1">${technicalText(v.question)}</h1>
        ${!answered?`<div class="actions responses">
          <button id="yes">${t('Yes','Да')}</button><button id="no">${t('No','Нет')}</button>
        </div><div class="actions spread rapid-mode">
          <p class="muted">${questionsOnly?t('Feedback stays hidden until you return to interviewer view.','Разбор скрыт до возврата в режим интервьюера.'):
            t('Ask for the reasoning before revealing the answer.','Попросите объяснить выбор до разбора ответа.')}</p>
          <button id="rapidPresent" class="ghost" aria-pressed="${questionsOnly}">
            ${icon(questionsOnly?'shrink':'expand')}${questionsOnly?t('Interviewer view','Режим интервьюера'):t('Questions only','Только вопросы')}
          </button>
        </div>`:
        `<div class="discussion" id="feedback" role="status" tabindex="-1">
          <h2 class="${ok?'good':'warn'}">${icon(ok?'check':'close')}${ok?t('Correct','Верно'):t('Incorrect','Неверно')}</h2>
          <p>${t('Answer','Ответ')} · <strong>${item.correct?t('Yes','Да'):t('No','Нет')}</strong></p>
          <p>${technicalText(v.why)}</p>
          <h3>${t('Follow-up','Уточнение')}</h3><p>${technicalText(v.probe)}</p>
          <p>${libraryLink(q)}</p>
        </div>
        <div class="actions"><button id="nextRapid" class="primary">${last?t('See results','Итоги'):t('Next question','Следующий вопрос')}${icon('right')}</button></div>`}
      </section>
    </div>`;
    $('backPlan').onclick=()=>{
      if (!answers.length && !questionsOnly) backToPlan();
      else confirmAction(t('Leave quick round?','Выйти из блица?'),questionsOnly?
        t('Stop screen sharing first. The plan will be visible and responses will be cleared.','Сначала остановите показ экрана. План станет виден, ответы будут удалены.'):
        t('This round’s answers will be cleared.','Ответы этого раунда будут удалены.'),t('Leave','Выйти'),backToPlan,$('backPlan'));
    };
    const advance=()=>{
      if (last) { if (questionsOnly) quickFinish(); else quickResult();return; }
      current++;nextPrompt();
    };
    if (answered) $('nextRapid').onclick=advance;
    else {
      $('rapidPresent').onclick=()=>{
        const toggle=()=>{
          questionsOnly=!questionsOnly;
          quickView();$('rapidPresent').focus({preventScroll:true});
        };
        if (!questionsOnly) toggle();
        else confirmAction(t('Show feedback again?','Снова показывать разбор?'),
          t('Stop screen sharing before showing answers.','Остановите показ экрана перед разбором ответов.'),
          t('Interviewer view','Режим интервьюера'),toggle,$('rapidPresent'));
      };
      const respond=value=>{
        if (typeof answers[current]==='boolean') return;
        answers[current]=value;
        if (questionsOnly) { advance();return; }
        quickView();$('feedback').focus();
      };
      $('yes').onclick=()=>respond(true);
      $('no').onclick=()=>respond(false);
      if (timed) {
        $('pauseTimer').onclick=()=>{paused=!paused;quickView();$('pauseTimer').focus({preventScroll:true});};
        clock();
      }
    }
  }
  function quickFinish() {
    mode='quickFinish';stopClock();
    $('workspace').innerHTML=`<div class="session panel stage">
      <h1 id="done" tabindex="-1">${t('Questions complete','Вопросы закончились')}</h1>
      <p class="muted">${t('Stop screen sharing before reviewing the answers.','Перед разбором ответов остановите показ экрана.')}</p>
      <div class="actions"><button id="returnHost">${t('Return to interviewer view','Вернуться в режим интервьюера')}</button></div>
    </div>`;
    $('returnHost').onclick=()=>{questionsOnly=false;quickResult();};
    focus('done');
  }
  function quickResult() {
    setPresentation();
    mode='result';stopClock();
    const rows=round.map((item,i)=>({item,i,ok:item.correct===answers[i]}));
    const passed=rows.filter(row=>row.ok).length;
    $('workspace').innerHTML=`<div class="session">
      <section class="panel stage review-list">
        <span class="badge">${t('Quick round','Блиц')}</span>
        <h1 tabindex="-1" id="done">${passed} / ${round.length} · ${t('correct','верно')}</h1>
        <p>${t('Use the explanations to choose the next discussion. This score alone cannot establish seniority.','Выберите, что обсудить подробнее. По одному результату блица нельзя определить уровень кандидата.')}</p>
        <div class="actions"><button id="backPlan">${t('Back to plan','К плану')}</button>
          <button class="primary" id="again">${icon('swap')}${customRound?t('Repeat round','Повторить блиц'):t('New round','Новый блиц')}</button></div>
        <div class="breakdown">${rows.sort((a,b)=>a.ok-b.ok).map(({item,ok,i})=>`<details>
          <summary class="${ok?'good':'warn'}"><span>${icon(ok?'check':'close')}${i+1}. ${technicalText(text(item).question)}</span></summary>
          <p>${t('Answer','Ответ')} · <strong>${item.correct?t('Yes','Да'):t('No','Нет')}</strong>. ${technicalText(text(item).why)}</p>
          <p>${technicalText(text(item).probe)}</p><p>${libraryLink(byId.get(item.questionId))}</p>
        </details>`).join('')}</div>
      </section></div>`;
    $('again').onclick=()=>startQuick(customRound);$('backPlan').onclick=backToPlan;
    focus('done');
  }
  function guide() {
    dialog('help',t('Running a structured interview','Как провести интервью'),`<div class="dialog-copy">
      <h3>${t('Prepare','Подготовка')}</h3>
      <p>${t('Choose the position and seniority. Add the technologies that matter and review the plan. Keyword matches influence the order. The topic filter limits automatic selection. You can replace, add or reorder questions.','Задайте вакансию и уровень. Укажите важные технологии и проверьте список. Ключевые слова влияют на порядок, а фильтр тем ограничивает автоматический подбор. Вопросы можно менять, добавлять и перемещать.')}</p>
      <h3>${t('Compare like for like','Сопоставимые условия')}</h3>
      <p>${t('Use the same core questions and expectations for candidates for one job. Copy the questions if you want to reuse them. Ask for concrete decisions, tests and trade-offs before opening the answer guide.','Для одной вакансии используйте общие ключевые вопросы и критерии. Скопируйте вопросы, если хотите использовать их повторно. Перед разбором попросите привести примеры решений, проверок и компромиссов.')}</p>
      <h3>${t('Screen sharing','Демонстрация экрана')}</h3>
      <p>${t('Choose Questions only to hide notes and answers. The coding task opens separately. These are presentation controls. A browser cannot prevent outside help or AI. Change one condition and ask the candidate to explain the impact.','Включите «Только вопросы», чтобы скрыть заметки и ответы. Задача открывается отдельно. Это настройки показа. Браузер не исключает помощь извне или использование ИИ. Измените одно условие и попросите объяснить последствия.')}</p>
      <h3>${t('Quick round','Блиц')}</h3>
      <p>${t('Choose By plan to use your job requirements and topics. Core ABAP, RAP and the mixed round use their own topics at the selected seniority. The timer never submits an answer.','Вариант «По плану» учитывает требования вакансии и темы. Core ABAP, RAP и смешанный блиц используют свои темы и выбранный уровень. Таймер не отправляет ответ.')}</p>
      <p>${t('Pick from','Выберите из')} ${data.rapid.length} ${t('prompts. Your selections run in the order you pick them. Save a name and question IDs to reuse a round. Avoid personal details.','вопросов. Они идут в порядке выбора. Для повторного запуска сохраните название и ID вопросов. Не указывайте личные данные.')}</p>
      <p class="muted">${t('Your vacancy, notes and responses are processed in this tab only. Reloading clears them.','Текст вакансии, заметки и ответы обрабатываются в текущей вкладке. При перезагрузке они исчезнут.')}</p>
    </div>`);
  }
  function repaint() {
    if (mode==='build') buildView();
    if (mode==='interview') runView();
    if (mode==='finish') { runView(); $('next').click(); }
    if (mode==='summary') summary();
    if (mode==='quick') quickView();
    if (mode==='quickFinish') quickFinish();
    if (mode==='result') quickResult();
  }
  window.addEventListener('pagehide',stopClock);
  window.addEventListener('pageshow',event=>{ if (event.persisted && mode==='quick') clock(); });
  header(repaint);
  apply();buildView();
})();
