// Drafts stay in memory unless a signed-in reader explicitly saves one.
(() => {
  const {data,$,esc,read,save,t,icon,label,link,header,bindDialog,dialog,confirmAction,level} = Tool;
  const {tasks,topics} = data;
  // Presentation mode hides study aids. It is not a secure exam environment.
  const presenting = new URLSearchParams(location.search).get('mode') === 'interview';
  const byId = new Map(tasks.map((task,i) => [task.id,i]));
  const drafts = new Map(), progress = new Map();
  const statusKey = 'code-progress';
  try {
    const saved = JSON.parse(read(statusKey,'[]'));
    for (const [id,kind] of saved) if (byId.has(id) && ['seen','pass','reviewed'].includes(kind)) progress.set(id,kind);
  } catch { /* Corrupt or unavailable optional local state cannot block study. */ }
  let active, state, editor, worker, watchdog, running = false, expanded = false;
  const selection = {group:'',level:'',term:'',todo:false};
  const groupLabels = {
    tables:['Internal tables','Внутренние таблицы'],
    records:['Structures & records','Структуры и записи'],
    strings:['String processing','Строки'],
    rules:['Business rules','Бизнес-правила'],
    aggregates:['Grouping & totals','Группировка и итоги'],
    joins:['Matching datasets','Сопоставление данных'],
    sql:['ABAP SQL & joins','ABAP SQL и JOIN'],
    eml:['RAP business objects','Бизнес-объекты RAP']
  };
  const groupName = id => t(...groupLabels[id]);
  // Use both locales even when an exercise has a business-oriented title.
  // Reserve JOIN for exercises actually joining tables in SQL. Older JOIN-xx
  // tasks match records in memory and remain directly accessible by ID.
  const searchableTasks = tasks.map(task => {
    const keywords = task.group === 'sql' ? ['ABAP SQL','SELECT'] : [...groupLabels[task.group]];
    if (task.group === 'tables') keywords.push('internal table','таблицы');
    if (task.group === 'eml') keywords.push('RAP','RAP EML');
    if (/\bINNER JOIN\b/i.test(task.solution)) keywords.push('JOIN','INNER JOIN','SELECT JOIN');
    if (/\bLEFT (?:OUTER )?JOIN\b/i.test(task.solution)) keywords.push('JOIN','LEFT JOIN','SELECT JOIN','левый JOIN','левое соединение');
    if (/\bHASHED TABLE\b/i.test(task.solution)) keywords.push('хешированная таблица','хеш таблица');
    if (/\bSORTED TABLE\b/i.test(task.solution)) keywords.push('сортированная таблица');
    return {...task,keywords};
  });
  // A short working set is the default. Every legacy hash remains a valid destination.
  const paths = {
    tables:['TAB-01','ROW-01','ROW-02','TAB-05','ROW-05','AGG-09','JOIN-09'],
    sql:tasks.filter(q=>q.group==='sql').map(q=>q.id),
    eml:tasks.filter(q=>q.group==='eml').map(q=>q.id)
  };
  const pathNames=()=>({tables:t('Internal tables','Таблицы'),sql:'SELECT & JOIN',eml:'RAP · EML'});
  const recent=new Map();
  const pathById = new Map(Object.entries(paths).flatMap(([key, ids]) => ids.map(id => [id, key])));
  const currentPath = () => pathById.get(active.id);
  // Paging through extra exercises must not jump to a different sequence halfway through.
  const order = () => paths[currentPath()] || tasks.filter(q =>
    q.group === active.group && !pathById.has(q.id)
  ).map(q => q.id);
  function pathTabs(){
    return `<div class="code-paths" role="group" aria-label="${t('Everyday ABAP','Практика ABAP')}">${
      Object.entries(pathNames()).map(([name,label])=>`<button data-code-path="${name}" aria-pressed="${currentPath()===name}">${esc(label)}</button>`).join('')
    }</div>`;
  }
  const solved = id => ['pass','reviewed'].includes(progress.get(id));
  function mark(kind) {
    if (presenting) return;
    if (progress.get(active.id) === 'pass' || kind === 'seen' && solved(active.id)) return;
    progress.set(active.id,kind);
    if (!save(statusKey,JSON.stringify([...progress]))) $('progressNote').hidden = false;
    updateCount();
  }
  function updateCount() {
    if (presenting) return;
    const ids=order();
    $('progressCount').textContent = t('Solved','Решено')+' '+ids.filter(solved).length+' / '+ids.length;
  }
  const pretty = value => {
    if (typeof value === 'boolean') return value ? 'abap_true' : 'abap_false';
    if (typeof value === 'number') return String(value);
    if (typeof value === 'string') return '\x60'+value.replaceAll('\x60','\x60\x60')+'\x60';
    if (Array.isArray(value)) return value.length ? '[ '+value.map(pretty).join(typeof value[0] === 'object' ? ',\n  ' : ', ')+' ]' : '[ ]';
    return '{ '+Object.entries(value).map(([k,v]) => k+' = '+pretty(v)).join(', ')+' }';
  };
  function fixtureTable(rows) {
    const cols=Object.keys(rows[0]);
    return `<div class="fixture" tabindex="0"><table><thead><tr>${cols.map(name=>`<th scope="col">${esc(name)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row=>`<tr>${cols.map(key=>`<td>${esc(pretty(row[key]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const mockSource=name=>['eml','sql'].includes(active.group)&&name.startsWith('z');
  const displayValues = obj => Object.entries(obj).map(([name,value]) =>
    Array.isArray(value)&&value.length&&typeof value[0]==='object'
      ? `<div class="fixture-pair"><dt>${esc(name)}${mockSource(name)?` <small>${t('Sample data','Учебные данные')}</small>`:''}</dt><dd>${fixtureTable(value)}</dd></div>`
      : `<div class="value-pair"><dt>${esc(name)}</dt><dd>${esc(pretty(value))}</dd></div>`).join('');
  const inputView = test => `<dl class="values">${displayValues(test.in)}</dl>`;
  const outputView = value => `<dl class="values expected">${displayValues({result:value})}</dl>`;
  const typeLabel = type => type.endsWith('[]') ? 'STANDARD TABLE OF '+type.slice(0,-2)+' WITH EMPTY KEY' : type;
  function declaration() {
    const types = Object.entries(active.types || {}).map(([name,fields]) => [
      'TYPES: BEGIN OF '+name+',', ...Object.entries(fields).map(([field,type]) => '         '+field+' TYPE '+type+','),
      '       END OF '+name+'.'
    ].join('\n'));
    const sources = Object.entries(active.inputs).filter(([name])=>mockSource(name)).map(([name,type]) =>
      '" '+(active.group==='sql'?t('Mock table','Учебная таблица'):t('Mock RAP buffer','Учебный буфер RAP'))+' '+name+' · '+type.slice(0,-2));
    const lines = Object.entries({...active.inputs,result:active.output}).filter(([name])=>!mockSource(name)).map(([name,type]) => 'DATA '+name+' TYPE '+typeLabel(type)+'.');
    return [...sources,...types,...lines].join('\n');
  }
  function viewProblem(q) {
    const example = active.cases[0];
    return `<article class="problem" aria-labelledby="taskTitle">
      <div class="meta"><span class="badge">${active.id}</span><span>${groupName(active.group)}</span><span>${level(active.level)}</span>
      <span>${icon('clock')}${active.minutes} ${t('min','мин')}</span></div>
      <h1 id="taskTitle" tabindex="-1">${esc(q.title)}</h1>
      <p class="statement">${esc(q.task)}</p>
      ${['sql','eml'].includes(active.group)?`<p class="mock-info">${icon('info')}${active.group==='sql'
        ?t('Sample tables in memory. No database connection.','Учебные таблицы в памяти. Без подключения к БД.')
        :t('Simulated RAP buffer. No save to SAP.','Учебный буфер RAP. Без сохранения в SAP.')}</p>`:''}
      <div class="example">
        <h2>${t('Input example','Пример входных данных')}</h2>${inputView(example)}
        <h2>${t('Expected result','Ожидаемый результат')}</h2>${outputView(example.out)}
      </div>
      <details id="contract" ${state.types ? 'open' : ''}><summary>${t('Predeclared variables & types','Готовые переменные и типы')}</summary>
        <p class="muted">${t('Inputs are local copies. The return value starts empty on each run.','Входные переменные передаются как локальные копии. В начале каждого запуска result имеет начальное значение своего типа.')}</p>
        <pre class="signature" tabindex="0"><code>${esc(declaration())}</code></pre>
      </details>
      ${presenting ? '' : `<details id="taskHint" ${state.hint ? 'open' : ''}><summary>${t('Hint','Подсказка')}</summary><p>${esc(q.hint)}</p></details>
      <details><summary>${t('Related questions','Вопросы по теме')}</summary>
      <ul class="related">${active.related.map(id=>`<li><a href="${link('library','q-'+id)}" target="_blank" rel="noopener">${id} · ${esc(topics[id][Tool.lang])}</a></li>`).join('')}</ul></details>`}
    </article>`;
  }
  // Saving and restoring a cloud draft are both deliberate, per-exercise actions.
  async function cloudDraft() {
    if (presenting || !StudioAccount.user) return;
    const exercise = active.id, textarea = editor;
    const { show, close, b, bind, message, errorText } = AccountPanel;
    const title = t('Account draft', 'Черновик в аккаунте') + ' · ' + exercise;
    show(title, `<p id="draftPending">${t('Checking for a saved draft…', 'Проверяем, есть ли черновик…')}</p>`, null);
    const pending = $('draftPending');
    let copy;
    try { copy = await StudioAccount.api('draft', { exercise }); }
    catch (error) {
      if (pending.isConnected) pending.textContent = errorText(error);
      return;
    }
    if (!pending.isConnected || !$('accountPanel').open || !textarea.isConnected || exercise !== active.id) return;
    const current = copy.revision > 0;
    const write = async source => {
      await StudioAccount.api('save-draft', { exercise, revision: copy.revision, source });
      close();
      $('draftStatus').textContent = source === null ? t('Account draft deleted.', 'Черновик из аккаунта удалён.') :
        t('Saved to your account.', 'Сохранено в аккаунте.');
      textarea.focus();
    };
    const load = () => {
      close();
      textarea.value = copy.source;
      input(); textarea.focus();
      $('draftStatus').textContent = t('Loaded from your account.', 'Загружено из аккаунта.');
    };
    function confirm(title, detail, action, accept, danger = false) {
      show(title, `<p>${detail}</p><div class="account-actions">${b('cancelDraft', t('Cancel','Отмена'))}
        ${b('confirmDraft', accept, danger ? 'account-danger' : 'account-primary')}</div>`, null);
      bind('cancelDraft', close);
      bind('confirmDraft', action);
    }
    show(title, `<p>${t('Only this solution is saved. Avoid private information and company code. There is no automatic upload.',
      'Сохраняется только это решение. Не указывайте личные данные и код компании. Автоматической загрузки нет.')}</p>
      ${current ? `<small>${t('Saved', 'Сохранено')} · ${new Date(copy.updated*1000).toLocaleString(Tool.lang)}</small>
        <pre class="draft-preview"><code>${esc(copy.source)}</code></pre>` : `<p>${t('There is no saved draft yet.', 'Для этой задачи пока нет черновика.')}</p>`}
      <div class="account-actions">
        ${b('saveCloudDraft',current ? t('Replace saved draft', 'Обновить черновик') : t('Save to account', 'Сохранить в аккаунт'), 'account-primary')}
        ${current ? b('loadCloudDraft',t('Load in editor', 'Открыть в редакторе')) +
          b('deleteCloudDraft',t('Delete…','Удалить…'),'account-danger') : ''}
      </div>`, null);
    $('saveCloudDraft').disabled = !textarea.value.trim() || copy.source === textarea.value;
    bind('saveCloudDraft', () => current ? confirm(t('Replace the saved draft?', 'Заменить черновик?'),
      t('Your previous account copy will be replaced.', 'Предыдущая копия в аккаунте будет заменена.'),
      () => write(textarea.value), t('Replace','Заменить')) : write(textarea.value));
    if (current) {
      bind('loadCloudDraft', () => textarea.value && textarea.value !== copy.source ?
        confirm(t('Replace editor contents?', 'Заменить текст редактора?'),
          t('Your current unsaved edits will be lost.', 'Несохранённые изменения пропадут.'), load, t('Load draft', 'Загрузить')) : load());
      bind('deleteCloudDraft', () => confirm(t('Delete this draft?', 'Удалить черновик?'),
        t('The code in your editor stays here.', 'Код в редакторе останется на месте.'),
        () => write(null), t('Delete draft', 'Удалить черновик'), true));
    }
  }
  function viewEditor() {
    return `<section class="panel lab" aria-label="${t('Code editor','Редактор кода')}">
      <div class="lab-header flex spread"><h2>${icon('coding')}ABAP</h2>
       <div class="flex">
       <button class="ghost" id="syntax">${icon('info')}${t('Syntax','Синтаксис')}</button>
       ${label('resetCode',t('Clear editor','Очистить редактор'),'reset')}
       ${label('expandCode',t('Expand editor','Развернуть редактор'),'expand')}</div>
      </div>
      <p id="methodNote">${t('Write the method body. Inputs and','Напишите тело метода. Входные переменные и')} <code>result</code> ${t('are already declared.','уже объявлены.')}</p>
      <div class="editor-wrap">
        <div class="gutter" aria-hidden="true"><pre id="numbers"></pre></div>
        <pre id="paint" aria-hidden="true"><code id="paintBody"></code></pre>
        <textarea id="source" aria-describedby="methodNote tabHelp" aria-label="${t('ABAP solution','Решение на ABAP')}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" maxlength="12000"></textarea>
      </div>
      <div class="editor-status"><span>${t('Local simulator','Локальный симулятор')}</span><span id="caret"></span></div>
      <div class="run-bar"><button id="checkCode" class="primary" aria-keyshortcuts="Control+Enter Meta+Enter">${icon('play')}${t('Run checks','Проверить')}<kbd>Ctrl ↵</kbd></button>
        ${StudioAccount.user && !presenting ? `<button type="button" id="cloudDraft" aria-haspopup="dialog">${t('Account draft','Черновик в аккаунте')}</button>` : ''}
        ${presenting?'':`<button id="showSolution" aria-controls="solution" aria-expanded="false">${t('Show solution','Показать решение')}</button>`}</div>
      <div id="tabHelp" class="sr">${t('Tab leaves the editor. Ctrl or Command and Enter runs all checks.','Tab переводит фокус дальше. Ctrl или Command и Enter запускают проверку.')}</div>
      <div id="runSummary" role="status" aria-live="polite"></div><div id="testReport"></div>
      <div id="solution" hidden></div>
    </section>`;
  }
  function render(focus = false) {
    stopWorker();
    const series=order(),at=series.indexOf(active.id);
    if(currentPath())recent.set(currentPath(),active.id);
    state = drafts.get(active.id) || {source:'',attempt:null,reference:false,case:0,seen:progress.get(active.id)==='seen'};
    drafts.set(active.id,state);
    const q = active[Tool.lang];
    document.title = q.title+' · Live coding · ABAP Interview Studio';
    $('workspace').innerHTML = `<div class="task-nav flex spread">
      ${presenting ? `<span class="badge">${t('Interview task','Задача на интервью')}</span>` : `${pathTabs()}<div class="flex task-browse"><button id="browseTasks">${icon('list')}${t('All tasks','Все задачи')} <span>${tasks.length}</span></button>
        <span class="muted" id="progressCount"></span></div>
      <div class="flex pager">${label('previousTask',t('Previous task','Предыдущая задача'),'left',at===0?'disabled':'')}
        <span class="muted">${at+1} / ${series.length}</span>
        ${label('nextTask',t('Next task','Следующая задача'),'right',at===series.length-1?'disabled':'')}</div>`}</div>
      <p class="muted" hidden id="progressNote">${t('Progress lasts for this visit only.','Прогресс сохранится только до закрытия страницы.')}</p>
      <div class="lab-grid">${viewProblem(q)}<div class="lab-column">${viewEditor()}
        <p class="lab-notice"><span id="draftStatus" role="status"></span> ${StudioAccount.user ?
          t('Changes stay here until you save. The simulator runs locally, without SAP.', 'Изменения остаются на странице до сохранения. Симулятор работает локально, без SAP.') :
          t('Your draft stays on this page. The simulator checks a subset of ABAP without connecting to SAP.','Черновик остаётся на этой странице. Симулятор проверяет подмножество ABAP без подключения к SAP.')}</p></div></div>`;
    editor = $('source');
    editor.value = state.source;
    editor.placeholder = '" '+t('Set result here','Ответ в result');
    if (!presenting) {
      if ($('cloudDraft')) bindDialog($('cloudDraft'), cloudDraft);
      bindDialog($('browseTasks'),taskPicker);
      document.querySelectorAll('[data-code-path]').forEach(button=>button.onclick=()=>{
        const key=button.dataset.codePath;
        navigate(recent.get(key)||paths[key].find(id=>!solved(id))||paths[key][0]);
      });
      $('previousTask').onclick = () => navigate(series[at-1]);
      $('nextTask').onclick = () => navigate(series[at+1]);
    }
    bindDialog($('syntax'),syntax);
    if (!presenting) $('taskHint').ontoggle = event => { if (event.target.isConnected) state.hint = event.target.open; };
    $('contract').ontoggle = event => { if (event.target.isConnected) state.types = event.target.open; };
    $('resetCode').onclick = () => {
      if (!editor.value) { editor.focus(); return; }
      confirmAction(t('Clear this draft?','Очистить черновик?'),t('Only this solution will be cleared.','Будет удалён только текст текущего решения.'),t('Clear','Очистить'),() => {
        editor.value = ''; input(); editor.focus();
      },$('resetCode'));
    };
    $('expandCode').onclick = () => setExpanded(!expanded);
    $('checkCode').onclick = () => run(false);
    if (!presenting) $('showSolution').onclick = () => toggleReference(!state.reference,true);
    editor.oninput = input;
    editor.onscroll = align;
    editor.onkeydown = editKey;
    editor.onkeyup = cursor;
    editor.onclick = cursor;
    editor.onselect = cursor;
    updateCount(); highlight(); showReport();
    if (!presenting) toggleReference(state.reference,false);
    if (expanded) setExpanded(true);
    if (focus) {
      window.scrollTo(0,0);
      $('taskTitle').focus({preventScroll:true});
    }
  }
  function navigate(id) {
    if (!byId.has(id)) return;
    if (active.id === id) return;
    location.hash = id;
  }
  function route(focus) {
    const id = location.hash.slice(1).toUpperCase();
    active = tasks[byId.get(id) ?? 0];
    expanded = false;
    document.body.classList.remove('wide-editor');
    if (focus) for (const el of document.querySelectorAll('dialog[open]')) el.close();
    render(focus);
  }
  function setExpanded(value) {
    expanded = value;
    document.body.classList.toggle('wide-editor',value);
    const button = $('expandCode');
    button.innerHTML = icon(value ? 'shrink' : 'expand');
    button.title = value ? t('Restore editor','Свернуть редактор') : t('Expand editor','Развернуть редактор');
    button.setAttribute('aria-label',button.title);
    editor.focus(); align();
  }

  const keywords = new Set(('abap_true abap_false space data final field-symbol field-symbols constants type like value of table line standard '+
    'sorted hashed with key unique non-unique empty initial by to into assigning returning from where endloop loop at '+
    'if elseif else endif when then others case endcase do times while enddo endwhile group read append lines insert delete sort '+
    'ascending descending adjacent duplicates comparing all fields transporting modify clear free exit continue check return '+
    'add subtract multiply divide condense split concatenate replace occurrences occurrence first translate no-gaps upper lower '+
    'and or not is between div mod eq ne lt gt le ge cs ns ca na co cn cp np index separated collect reduce init for in next cond '+
    'select distinct as inner outer join on order null entities entity failed reported mapped create update '+
    'corresponding conv switch xsdbool shift left right stable binary search i string abap_bool').split(' '));
  function colorize(source) {
    // Every segment, including quoted strings and comments, is escaped before it reaches the DOM.
    const re = /^(\*.*)$|(".*$)|('(?:''|[^'\n])*'|\x60(?:\x60\x60|[^\x60\n])*\x60|\|[^|\n]*\|)|(\b\d+\b)|([a-z_][a-z0-9_-]*)/gim;
    let previous = 0, out = '';
    for (const token of source.matchAll(re)) {
      out += esc(source.slice(previous,token.index));
      const word = token[0].toLowerCase();
      const kind = token[1] || token[2] ? 'comment' : token[3] ? 'literal' : token[4] ? 'number' :
        keywords.has(word) ? 'keyword' : word.startsWith('sy-') || word === 'result' ? 'special' : '';
      out += kind ? `<span class="syn-${kind}">${esc(token[0])}</span>` : esc(token[0]);
      previous = token.index+token[0].length;
    }
    return out+esc(source.slice(previous));
  }
  function align() {
    $('paintBody').style.transform = 'translate('+-editor.scrollLeft+'px,'+-editor.scrollTop+'px)';
    $('numbers').style.transform = 'translateY('+-editor.scrollTop+'px)';
  }
  function cursor() {
    const before = editor.value.slice(0,editor.selectionStart).split('\n');
    $('caret').textContent = t('Line ','Строка ')+before.length+t(', column ',', столбец ')+(before.at(-1).length+1);
  }
  function highlight() {
    const lines = editor.value.split('\n').length;
    $('numbers').textContent = Array.from({length:lines},(_,i) => i+1).join('\n');
    $('paintBody').innerHTML = colorize(editor.value)+'\n';
    cursor(); align();
  }
  function input() {
    if (running) { stopWorker(); showReferenceStatus(); }
    $('draftStatus').textContent = '';
    state.source = editor.value;
    state.attempt = null;
    highlight(); showReport();
  }
  function editKey(event) {
    if (event.isComposing) return;
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); run(false); return; }
    if (event.key !== 'Enter' || event.altKey || event.shiftKey) return;
    const line = editor.value.slice(0,editor.selectionStart).split('\n').at(-1);
    const indent = line.match(/^ */)[0];
    const extra = /^ *(IF|WHILE|LOOP|DO|CASE|WHEN|ELSE|ELSEIF)\b/i.test(line) ? '  ' : '';
    if (!indent && !extra || indent.length > 58) return;
    const next = '\n'+indent+extra;
    if (editor.value.length + next.length > editor.maxLength) return;
    event.preventDefault();
    editor.setRangeText(next,editor.selectionStart,editor.selectionEnd,'end'); input();
    const y = editor.value.slice(0,editor.selectionStart).split('\n').length * parseFloat(getComputedStyle(editor).lineHeight);
    if (y > editor.scrollTop + editor.clientHeight - 22) editor.scrollTop = y-editor.clientHeight+30;
  }
  function stopWorker() {
    clearTimeout(watchdog);
    if (worker) worker.terminate();
    worker = null; running = false;
    if ($('checkCode')) $('checkCode').disabled = false;
    if ($('checkExample')) $('checkExample').disabled = false;
  }
  function run(example) {
    if (running || example && presenting) return;
    const source = example ? active.solution : editor.value;
    const {id,group,inputs,output,types,cases} = active;
    const task = {id,group,inputs,output,types,cases};
    running = true;
    $('checkCode').disabled = true;
    if ($('checkExample')) $('checkExample').disabled = true;
    const area = example ? 'referenceStatus' : 'runSummary';
    $(area).textContent = t('Checking…','Проверяем…');
    const finish = report => {
      stopWorker();
      if (example) {
        state.referenceResult = report;
        showReferenceStatus();
      } else {
        state.attempt = report;
        state.case = Math.max(0,report.cases.findIndex(test => !test.ok));
        if (report.passed === report.total) mark(state.seen ? 'reviewed' : 'pass');
        showReport();
        const el = $('runSummary');
        if (el.getBoundingClientRect().bottom > innerHeight || el.getBoundingClientRect().top < 0) el.scrollIntoView({block:'center'});
      }
    };
    const error = code => finish({error:{code},cases:[],passed:0,total:task.cases.length});
    // A file:// copy has no same-origin worker endpoint. The same bounded interpreter
    // is embedded for the portable edition. The online edition can terminate a worker.
    if (location.protocol === 'file:' || !window.Worker) {
      try { finish(AbapSimulator.check(task,source)); } catch { error('unsupported'); }
      return;
    }
    try {
      const current = new Worker('assets/abap-simulator.js');
      worker = current;
      current.onmessage = event => { if (worker === current) finish(event.data); };
      current.onerror = () => { if (worker === current) error('worker'); };
      watchdog = setTimeout(() => { if (worker === current) error('budget'); },4500);
      current.postMessage({task,source});
    } catch { error('worker'); }
  }
  function errorText(error) {
    const messages = {
      unstable:t('Row order can change. Add a tie-breaker or sort the response by key.','Порядок может измениться. Уточните ключ сортировки или отсортируйте ответ по ключу.'),
      empty:t('Write a solution before running the checks.','Сначала напишите решение.'),
      size:t('The code, a string or a table exceeds the simulator limit.','Превышено ограничение на размер кода, строки или таблицы.'),
      budget:t('Execution stopped. Check loop exits and growing values.','Выполнение остановлено. Проверьте выход из цикла и рост значений.'),
      worker:t('The checker could not start. Reload or open the offline copy.','Проверка не запустилась. Обновите страницу или откройте офлайн-копию.'),
      period:t('End each statement with a period.','Завершайте каждую инструкцию точкой.'),
      quote:t('Check the closing quotation mark.','Проверьте закрывающую кавычку.'),
      symbol:t('Unrecognized character','Неизвестный символ'),
      unexpected:t('Unexpected token','Неожиданный фрагмент'),
      expected:t('Expected','Ожидается'),
      name:t('Check this name','Проверьте имя'),
      expression:t('An expression is missing or unsupported.','Пропущено выражение или оно пока не поддерживается.'),
      unsupported:t('Outside the simulator subset. See Syntax.','Симулятор пока не поддерживает эту конструкцию. Откройте «Синтаксис».'),
      variable:t('Unknown variable. Check the declarations.','Неизвестная переменная. Проверьте объявления.'),
      field:t('Unknown component','Неизвестное поле'),
      type:t('Check the type or conversion','Проверьте тип или преобразование'),
      constant:t('Read-only value','Значение доступно только для чтения'),
      index:t('Use a valid one-based table index.','Укажите допустимый номер строки начиная с единицы.'),
      duplicate:t('Duplicate name or key','Повтор имени или ключа'),
      missing:t('No matching row. Check the key or position before access.','Строка не найдена. Проверьте ключ или позицию перед обращением.'),
      unassigned:t('Field symbol is unassigned','Полевой символ не назначен'),
      bounds:t('Check the offset, length or occurrence.','Проверьте смещение, длину или номер вхождения.'),
      emptyNeedle:t('The search string must not be empty.','Строка поиска не должна быть пустой.'),
      overflow:t('The value is outside the range of type i.','Число вне диапазона типа i.'),
      zero:t('Division by zero. Guard the denominator.','Деление на ноль. Проверьте знаменатель.'),
      nesting:t('Too many nested expressions.','Слишком много вложенных выражений.')
    };
    const go = error.line ? `<button class="jump" data-line="${Number(error.line)}">${t('Line','Строка')} ${Number(error.line)}</button>` : '';
    return `<p class="warn debug">${go}${esc(messages[error.code] || messages.unsupported)}${error.info ? ' · <code>'+esc(error.info)+'</code>' : ''}</p>`;
  }
  function jump(line) {
    const lines = editor.value.split('\n'), i = Math.max(0, Math.min(lines.length-1, line-1));
    const offset = lines.slice(0,i).reduce((n,s) => n+s.length+1,0);
    editor.focus();
    editor.setSelectionRange(offset,offset+lines[i].length);
    editor.scrollTop = Math.max(0,i-2)*parseFloat(getComputedStyle(editor).lineHeight);
    cursor();
  }
  function score(report) {
    return `<strong class="${report.passed === report.total?'good':'warn'}">${t('Passed','Пройдено')} ${report.passed} / ${report.total}</strong>`;
  }
  function showReport() {
    const report = state.attempt, output = $('testReport'), summary = $('runSummary');
    output.replaceChildren();
    if (!report) {
      summary.innerHTML = `<span class="muted">${t('Test cases','Наборов данных')} · ${active.cases.length}. ${t('Checks compare the final value of result.','Проверяется итоговое значение result.')}</span>`;
      return;
    }
    if (report.error) {
      summary.innerHTML = errorText(report.error);
    } else {
      const passed = report.passed === report.total;
      summary.innerHTML = `${score(report)}<span>${passed ? t('All example outputs match.','Все результаты совпали.') : t('Check the highlighted case.','Посмотрите выделенный пример.')}</span>`;
      output.innerHTML = `<div class="cases" role="group" aria-label="${t('Test cases','Проверки')}">${report.cases.map((test,i) =>
        `<button data-case="${i}" aria-pressed="${state.case===i}" class="${test.ok?'good':'warn'}" aria-label="${i+1} · ${test.ok?t('Passed','Пройдено'):t('Failed','Ошибка')}">${icon(test.ok?'check':'close')}${i+1}</button>`).join('')}</div>
        <div id="caseView"></div>${passed&&!presenting?`<div class="probe"><h3>${t('Discuss','Вопрос для обсуждения')}</h3><p>${esc(active[Tool.lang].probe)}</p></div>`:''}`;
      viewCase(report);
      output.querySelectorAll('[data-case]').forEach(button => button.onclick = () => {
        state.case = Number(button.dataset.case);
        output.querySelectorAll('[data-case]').forEach(item => item.setAttribute('aria-pressed',String(item===button)));
        viewCase(report);
      });
    }
    summary.querySelectorAll('[data-line]').forEach(button => button.onclick = () => jump(Number(button.dataset.line)));
  }
  function viewCase(report) {
    const test = active.cases[state.case], outcome = report.cases[state.case];
    const details = $('caseView');
    details.innerHTML = `<h3>${t('Input','На входе')}</h3>${inputView(test)}
      <h3>${t('Expected','Ожидается')}</h3>${outputView(test.out)}
      <h3>${t('Your result','Ваш результат')}</h3>${outcome.error ? errorText(outcome.error) : outputView(outcome.actual)}`;
    details.querySelectorAll('[data-line]').forEach(button => button.onclick = () => jump(Number(button.dataset.line)));
  }
  function showReferenceStatus() {
    if (!$('referenceStatus')) return;
    const result = state.referenceResult;
    $('referenceStatus').innerHTML = result ? (result.error ? errorText({...result.error,line:0}) : score(result)) : '';
  }
  function toggleReference(open,interactive) {
    if (running) { stopWorker(); showReport(); }
    state.reference = open;
    const el = $('solution'), btn = $('showSolution');
    btn.textContent = open ? t('Hide solution','Скрыть решение') : t('Show solution','Показать решение');
    btn.setAttribute('aria-expanded',String(open));
    el.hidden = !open;
    if (!open) { el.replaceChildren(); return; }
    const taskId = active.id;
    state.seen = true; mark('seen');
    el.innerHTML = `<h3 tabindex="-1">${t('One possible solution','Один из вариантов решения')}</h3>
      <pre class="reference" tabindex="0"><code>${colorize(active.solution)}</code></pre>
      <p>${esc(active[Tool.lang].why)}</p>
      <div class="actions"><span id="referenceStatus" role="status"></span>
        <button id="checkExample">${icon('play')}${t('Test example','Проверить эталон')}</button>
        <button id="copyExample">${icon('copy')}${t('Copy','Копировать')}</button></div>`;
    $('checkExample').onclick = () => run(true);
    $('copyExample').onclick = async () => {
      try {
        await navigator.clipboard.writeText(active.solution);
        if ($('copyExample') && taskId === active.id) $('copyExample').textContent = t('Copied','Скопировано');
      } catch {
        if (taskId !== active.id || el.hidden) return;
        const range = document.createRange(); range.selectNodeContents(el.querySelector('code'));
        const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
        $('copyExample').textContent = t('Selected · Ctrl+C','Выделено · Ctrl+C');
      }
    };
    showReferenceStatus();
    if (interactive) el.querySelector('h3').focus();
  }

  function taskPicker() {
    const groups = [...new Set(['tables','sql','eml',...tasks.map(item => item.group)])];
    const modal = dialog('picker', t('Choose a task','Выбор задачи'),`<div class="picker-body">
      <div class="picker-filters">
        <input id="taskSearch" type="search" maxlength="120" placeholder="${t('Task, technique or ID','Задача, приём или ID')}" aria-label="${t('Find a task','Найти задачу')}">
        <select id="taskGroup" aria-label="${t('Topic','Тема')}"><option value="">${t('All topics','Все темы')}</option>
          ${groups.map(id=>`<option value="${id}">${groupName(id)}</option>`).join('')}</select>
        <select id="taskLevel" aria-label="${t('Difficulty','Сложность')}"><option value="">${t('All levels','Все уровни')}</option>
          ${['core','applied','advanced'].map(id=>`<option value="${id}">${level(id)}</option>`).join('')}</select>
      </div>
      <div class="picker-count flex spread"><span class="muted" role="status" id="taskCount"></span>
        <label class="flex muted"><input type="checkbox" id="todo">${t('Unsolved only','Только нерешённые')}</label></div>
      <ul class="picker-list" id="tasks"></ul></div>`);
    $('taskSearch').value = selection.term; $('taskGroup').value = selection.group;
    $('taskLevel').value = selection.level; $('todo').checked = selection.todo;
    function list() {
      const tasksShown = StudyTerms.search(searchableTasks,selection.term).filter(task =>
        (!selection.group || task.group===selection.group) && (!selection.level || task.level===selection.level) &&
        (!selection.todo || !solved(task.id)));
      $('taskCount').textContent = t('Showing ','Найдено ')+tasksShown.length+' / '+tasks.length;
      const taskList = $('tasks');
      taskList.innerHTML = tasksShown.map(task => `<li><button data-task="${task.id}" aria-current="${task.id===active.id}">
        <span class="badge">${task.id}</span><span>${esc(task[Tool.lang].title)}
        <small>${groupName(task.group)} · ${level(task.level)} · ${task.minutes} ${t('min','мин')}</small></span>
        ${solved(task.id) ? '<span class="good">'+icon('check')+'<span class="sr">'+t('Passed','Пройдено')+'</span></span>' : icon('right')}
      </button></li>`).join('') || `<li class="empty">${t('No matching tasks. Change the filters.','Нет подходящих задач. Измените фильтры.')}</li>`;
      taskList.scrollTop = 0;
      taskList.querySelectorAll('[data-task]').forEach(button => button.onclick = () => {modal.close(); navigate(button.dataset.task);});
    }
    $('taskSearch').oninput = e => { selection.term = e.target.value; list(); };
    $('taskGroup').onchange = e => { selection.group = e.target.value; list(); };
    $('taskLevel').onchange = e => { selection.level = e.target.value; list(); };
    $('todo').onchange = e => { selection.todo = e.target.checked; list(); };
    $('taskSearch').onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); $('tasks').querySelector('button')?.click(); }
      if (event.key === 'ArrowDown') { event.preventDefault(); $('tasks').querySelector('button')?.focus(); }
    };
    list(); $('taskSearch').focus();
  }
  function syntax() {
    dialog('help',t('Writing a solution','Как написать решение'),`<div class="dialog-copy">
      <p>${t('Write the method body only. Use the supplied inputs, put your answer in result and finish each statement with a period. Open the declarations under the example to see every type.','Напишите только тело метода. Используйте готовые входные переменные, ответ запишите в result. Ставьте точку после каждой инструкции. Типы перечислены под примером.')}</p>
      ${active.group==='sql'?`<h3>ABAP SQL</h3>
        <p>${t('Use one ordered SELECT on the sample tables. The simulator accepts one INNER or LEFT OUTER JOIN on equal columns, field lists, aliases, AND, IS NULL and @host variables.','Используйте один SELECT с ORDER BY на учебных таблицах. Поддерживаются один INNER или LEFT OUTER JOIN по равенству полей, списки полей, псевдонимы, AND, IS NULL и переменные с @.')}</p>
        <pre class="signature" tabindex="0"><code>${colorize('SELECT FROM zproducts AS p\n  FIELDS p~id, p~price\n  WHERE p~price >= @minimum\n  ORDER BY p~id\n  INTO TABLE @result.')}</code></pre>`:
        active.group==='eml'?`<h3>RAP · EML</h3>
        <p>${t('The simulated non-draft BO zi_ticket has alias Ticket and fields TicketId (key), Agent and Priority. Use READ ENTITIES or MODIFY ENTITIES with the operation named in the task. Collect FAILED and REPORTED with inline DATA. A create also returns MAPPED. Each case resets the buffer. No COMMIT, IN LOCAL MODE or authorization checks.','Учебный объект zi_ticket без черновиков имеет псевдоним Ticket и поля TicketId (ключ), Agent и Priority. Используйте READ ENTITIES или MODIFY ENTITIES с операцией из задания. Соберите FAILED и REPORTED через DATA. Для создания нужен и MAPPED. Каждый пример запускается с новым буфером. COMMIT, IN LOCAL MODE и проверки полномочий не моделируются.')}</p>
        <pre class="signature" tabindex="0"><code>${colorize('READ ENTITIES OF zi_order\n  ENTITY Order ALL FIELDS\n  WITH CORRESPONDING #( lt_keys )\n  RESULT DATA(lt_orders)\n  FAILED DATA(ls_failed)\n  REPORTED DATA(ls_reported).')}</code></pre>`:`<h3>${t('Example with a different input','Пример для других входных данных')}</h3>
      <pre class="signature" tabindex="0"><code>${colorize('LOOP AT lt_values INTO DATA(number).\n  IF number > 0.\n    result += number.\n  ENDIF.\nENDLOOP.')}</code></pre>`}
      <h3>${t('Supported in the exercises','Что поддерживается в задачах')}</h3>
      <ul>
        <li>${t('Integers, strings, booleans, structures with scalar fields and local tables.','Целые числа, строки, логические значения, структуры со скалярными полями и локальные таблицы.')} <code>i, string, abap_bool</code></li>
        <li><code>DATA, CONSTANTS, FIELD-SYMBOLS, ASSIGN, UNASSIGN, IF, CASE, DO, WHILE, CHECK, EXIT, RETURN, LOOP AT, GROUP BY</code></li>
        <li><code>READ TABLE, APPEND, INSERT, MODIFY, SORT, COLLECT, DELETE, CLEAR, sy-subrc, sy-tabix, sy-index</code></li>
        <li><code>VALUE, OPTIONAL, DEFAULT, COND, REDUCE, FOR, INDEX INTO, CORRESPONDING, lines, line_exists, line_index, xsdbool, nmin, nmax, DIV, MOD</code></li>
        <li><code>strlen, substring, text+off(len), find, count, replace, condense, to_upper, to_lower, SPLIT, CONCATENATE</code></li>
      </ul>
      <h3>${t('What a pass means','Что означает успешная проверка')}</h3>
      <p>${t('Every run compares final values on fixed examples, including row order. It does not grade complexity. The interpreter covers selected forms of these statements. Some valid ABAP is outside its grammar and some SAP syntax rules are not checked.','Сравниваются конечные значения на фиксированных примерах, включая порядок строк. Сложность алгоритма не оценивается. Поддерживаются отдельные формы перечисленных конструкций. Некоторые корректные программы могут не запуститься, а часть ошибок синтаксиса SAP останется незамеченной.')}</p>
      <p>${t('Use inputs and intermediate integer values in the signed 32-bit range. All positions start at 1, except text offsets which start at 0. Ties in a SORT without STABLE are checked in two possible orders.','Входные и промежуточные целые значения должны помещаться в 32 бита со знаком. Номера строк начинаются с 1, смещения в строке с 0. При SORT без STABLE проверяются два допустимых порядка строк с равными ключами.')}</p>
      <p>${t('No database, SAP classes, external calls or SAP kernel. Check production code in your SAP system. Avoid secrets. Limits per run include 12,000 code characters and 1,024 rows per table.','Нет базы данных, классов SAP, внешних вызовов и ядра SAP. Рабочий код проверяйте в своей системе SAP. Не вставляйте секреты. Ограничения включают 12 000 символов кода и 1 024 строки на таблицу.')}</p>
    </div>`);
  }
  window.addEventListener('keydown',event => {
    if (event.key === 'Escape' && expanded && !document.querySelector('dialog[open]')) setExpanded(false);
  });
  window.addEventListener('hashchange',() => route(true));
  window.addEventListener('pagehide',() => {
    if (running) { stopWorker(); showReport(); showReferenceStatus(); }
  });
  header(() => render());
  route(false);
})();
