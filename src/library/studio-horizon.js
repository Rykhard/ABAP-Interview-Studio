// Library-only controls. Stored study progress and practice sessions stay in their owners.
function createHorizon({$, esc, icon, all, byId, openTopic, openQuestion, openSavedQuestions, reloadLibrary,
                        questionSequence, globalMatches, readingParagraphs, applyReading, readingPreference}) {
  const ru = studioLocale === 'ru';
  const t = (en, localized) => ru ? localized : en;
  const {comparisonPartners, comparisons} = readStudioData('reading-data');
  const byAnchor = new Map(comparisons.map(pair => [pair.ids[0],pair]));
  const bar = document.querySelector('.app-bar');
  const sidebar = document.querySelector('aside');
  const rail = $('sequenceNav');
  const drawer = matchMedia('(max-width: 900px)');
  const phone = matchMedia('(max-width: 700px)');
  const mobile = $('mobileNav');
  const toggle = $('menuToggle');
  const primary = $('segments');
  const compareLabel = t('Compare','Сравнить');
  let current = null, lastSequence = '', previousSidebarScroll = 0;
  let showQuestions = true;

  // Hash navigation keeps an old document alive across deployments. Check only
  // on a return to the library or navigation, never on startup or on a timer.
  const revision = document.documentElement.dataset.libraryRevision;
  const checkInterval = 10 * 60 * 1000;
  let lastCheck = Date.now(), updateButton;
  function placeUpdate() {
    if (!updateButton) return;
    if (drawer.matches) sidebar.prepend(updateButton);
    else $('openSearch').before(updateButton);
  }
  async function checkForUpdate() {
    if (!StudioAccount.hosted || !revision || updateButton || document.hidden || !navigator.onLine ||
        Date.now() - lastCheck < checkInterval) return;
    lastCheck = Date.now();
    try {
      const response = await fetch('/', {
        method:'HEAD', credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
        signal: AbortSignal.timeout(6000)
      });
      const latest = response.headers.get('X-Studio-Revision');
      if (!response.ok || !/^[0-9a-f]{16}$/.test(latest) || latest === revision) return;
    } catch { return; } // A failed check must never block reading.
    const label = t('Load the new version','Загрузить новую версию');
    updateButton = document.createElement('button');
    updateButton.id = 'libraryUpdate';
    updateButton.type = 'button';
    updateButton.setAttribute('aria-label', label);
    updateButton.innerHTML = icon('refresh') + '<span>' + label + '</span>';
    updateButton.onclick = async () => {
      if (updateButton.disabled || !navigator.onLine) return;
      updateButton.disabled = true;
      try { await reloadLibrary(); }
      finally { updateButton.disabled = !navigator.onLine; }
    };
    window.addEventListener('offline', () => { updateButton.disabled = true; });
    window.addEventListener('online', () => { updateButton.disabled = false; });
    placeUpdate();
    drawer.addEventListener('change',placeUpdate);
  }
  document.addEventListener('visibilitychange',checkForUpdate);
  window.addEventListener('pageshow',event => { if (event.persisted) checkForUpdate(); });

  // The same controls move between the shell and mobile navigation.
  mobile.setAttribute('aria-label',t('Quick access','Быстрый доступ'));
  mobile.innerHTML = `<button id="mobileTopics">${icon('library')}${t('Topics','Темы')}</button>
    <button id="mobileSaved">${icon('saved')}${t('Saved','Избранное')}</button>`;
  $('mobileTopics').onclick = () => openTopic('');
  $('mobileSaved').onclick = openSavedQuestions;
  $('closeNav').setAttribute('aria-label',t('Close navigation','Закрыть меню'));
  const closeDrawer = (restore = false) => {
    sidebar.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded','false');
    $('closeNav').hidden = true;
    $('mainContent').inert = false;
    document.body.classList.remove('drawer-open');
    if (restore) toggle.focus({preventScroll:true});
  };
  function placeControls() {
    if (phone.matches) {
      mobile.insertBefore($('openSearch'),$('mobileSaved'));
      mobile.append($('backToTop'),toggle);
    } else {
      bar.prepend($('backToTop'),$('openSearch'));
      bar.before(toggle);
    }
    placeUpdate();
    closeDrawer();
  }
  phone.addEventListener('change',placeControls);
  drawer.addEventListener('change',() => closeDrawer());
  placeControls();
  toggle.onclick = () => {
    if (sidebar.classList.contains('nav-open')) return closeDrawer(true);
    sidebar.classList.add('nav-open');
    toggle.setAttribute('aria-expanded','true');
    $('closeNav').hidden = false;
    $('mainContent').inert = true;
    document.body.classList.add('drawer-open');
    sidebar.querySelector(showQuestions&&!rail.hidden?'#sequenceNav button':'#segments .nav-home')?.focus({preventScroll:true});
  };
  $('closeNav').onclick = () => closeDrawer(true);
  sidebar.addEventListener('click',event => {
    const action = event.target.closest('button,a');
    if (action && !action.matches('[data-expand-topic],[data-switch-rail]')) closeDrawer();
  },true);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]') && sidebar.classList.contains('nav-open')) {
      event.preventDefault();
      closeDrawer(true);
    }
  });

  const zen = document.createElement('button');
  zen.id = 'zenMode';
  zen.innerHTML = icon('zen');
  bar.insertBefore(zen,$('readingOptions'));
  zen.onclick = () => {
    // Keep the text being read in view when the column reflows.
    const anchor = [...document.querySelectorAll('#view article')].find(el => el.getBoundingClientRect().bottom > 95);
    const top = anchor?.getBoundingClientRect().top;
    closeDrawer();
    readingPreference.focus = !readingPreference.focus;
    applyReading(true);
    syncZen();
    if (anchor) window.scrollBy({top:anchor.getBoundingClientRect().top-top,behavior:'instant'});
  };
  function syncZen() {
    zen.setAttribute('aria-label',readingPreference.focus ? t('Exit Zen mode','Выйти из режима Дзен') : t('Zen mode','Режим Дзен'));
    zen.setAttribute('aria-pressed',String(readingPreference.focus));
  }
  $('focusReading').addEventListener('change',()=>{ closeDrawer(); syncZen(); });
  syncZen();

  // The account and assistant buttons can arrive after this bar is mounted.
  // Read their current accessible names only when the user asks for a hint.
  const hint = document.createElement('span');
  hint.className = 'shell-hint';
  hint.hidden = true;
  hint.setAttribute('aria-hidden','true');
  bar.append(hint);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  $('openSearch').dataset.hint = t('Search','Поиск') + (mac ? ' · ⌘ K' : ' · Ctrl K');
  const hideHint = () => { hint.hidden = true; };
  function showHint(event) {
    if (event.pointerType === 'touch' || event.target === hint) return;
    const button = event.target.closest('button');
    if (!button?.matches('#libraryUpdate,#backToTop,#openSearch,#zenMode,#readingOptions,#themeSwitch,#prepareJob,#prepareJobSession,#accountMenu')) return;
    if (event.type === 'focusin' && !button.matches(':focus-visible')) return;
    if (event.type === 'pointerover' && button.contains(event.relatedTarget)) return;
    hint.textContent = button.dataset.hint || button.getAttribute('aria-label');
    hint.hidden = false;
    const box = button.getBoundingClientRect();
    const width = hint.offsetWidth;
    const center = box.left + (box.width - width) / 2;
    hint.style.left = Math.max(8, Math.min(center, document.documentElement.clientWidth - width - 8)) + 'px';
  }
  bar.addEventListener('focusin',showHint);
  bar.addEventListener('pointerover',showHint);
  bar.addEventListener('pointerout',event => {
    const button = event.target.closest('button');
    if (event.relatedTarget !== hint && !button?.contains(event.relatedTarget)) hideHint();
  });
  bar.addEventListener('focusout',hideHint);
  bar.addEventListener('click',hideHint);
  window.addEventListener('resize',hideHint);
  document.addEventListener('keydown',event => { if (event.key === 'Escape') hideHint(); });

  // Use arrows only in the reading area. Inputs, lesson players, code and
  // assistive navigation keep their own key handling.
  document.addEventListener('keydown',event=>{
    if(!current || event.defaultPrevented || event.isComposing || event.repeat ||
       event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
       !['ArrowLeft','ArrowRight'].includes(event.key))return;
    if(document.querySelector('dialog[open]') || sidebar.classList.contains('nav-open') ||
       window.getSelection()?.isCollapsed===false ||
       event.target.closest('input,textarea,select,button,summary,a,pre,[contenteditable=true],.code-window,.lesson-player'))return;
    const button=$(event.key==='ArrowRight'?'nextQuestion':'previousQuestion');
    if(button && !button.disabled){event.preventDefault();button.click();}
  });

  const subjectLevels = () => `<div class="subject-levels" role="group" aria-label="${t('Level','Уровень')}">
    ${['all','Core','Applied','Advanced'].map((level,i)=>`<button data-level-filter="${level}" aria-pressed="${$('scope').value===level}">${(ru?['Все','Основы','Применение','Сложные']:['All levels','Core','Applied','Advanced'])[i]}</button>`).join('')}
  </div>`;
  function switchRail(questions) {
    showQuestions = questions;
    rail.hidden = !questions;
    primary.classList.toggle('sequence-tools',questions);
    toggle.setAttribute('aria-controls',questions?'sequenceNav':'segments');
    if (questions) {
      sidebar.scrollTop = 0;
      const active=rail.querySelector('[aria-current]');
      if (active) sidebar.scrollTop = Math.max(0,active.offsetTop - sidebar.clientHeight/3);
    } else sidebar.scrollTop = previousSidebarScroll;
  }
  function sync({question, catalog, saved, reading}) {
    closeDrawer();
    if (reading) checkForUpdate();
    const previous = current;
    current = question;
    const mobileActive = catalog ? 'mobileTopics' : saved ? 'mobileSaved' : '';
    for (const id of ['mobileTopics','mobileSaved']) {
      if (id===mobileActive) $(id).setAttribute('aria-current','page');
      else $(id).removeAttribute('aria-current');
    }
    document.body.classList.toggle('reader-open',!!question);
    document.body.classList.toggle('library-page',reading);
    document.body.classList.toggle('answer-list',reading && !!$('view').querySelector('.answer-toolbar'));
    $('view').classList.toggle('long-list',reading && $('view').querySelectorAll('.question-row').length>6);
    const show = !!question && !previous;
    if (show) previousSidebarScroll=sidebar.scrollTop;
    if (!question) {
      if (previous) switchRail(false);
      primary.querySelector('[data-switch-rail]')?.remove();
      return;
    }
    $('previousQuestion').setAttribute('aria-keyshortcuts','ArrowLeft');
    $('nextQuestion').setAttribute('aria-keyshortcuts','ArrowRight');
    const ids=questionSequence(question);
    const key=ids.join(',');
    if (key!==lastSequence) {
      lastSequence=key;
      rail.setAttribute('aria-label',t('In this list','В этом списке'));
      const grouped=ids.length>5 && new Set(ids.map(id=>byId.get(id).section)).size>1;
      const oneTopic=ids.every(id=>byId.get(id).topic===question.topic);
      const links=ids.map((id,i)=>{
        const q=byId.get(id);
        const heading=grouped && (!i||byId.get(ids[i-1]).section!==q.section)
          ? `<h2>${esc(oneTopic?q.sectionTitle:q.topicTitle+' / '+q.sectionTitle)}</h2>` : '';
        return `${heading}<a href="#q-${id}" data-sequence="${id}"><span>${String(i+1).padStart(2,'0')}</span>${esc(q.question)}</a>`;
      });
      rail.innerHTML=`<div class="rail-heading">
        <button data-switch-rail="topics">${icon('library')}${t('All topics','Все темы')}</button>
        <span>${t('In list','В списке')} · ${ids.length}</span></div>`+links.join('');
    }
    rail.querySelector('[aria-current]')?.removeAttribute('aria-current');
    rail.querySelector(`[data-sequence="${question.id}"]`)?.setAttribute('aria-current','page');
    if (!primary.querySelector('[data-switch-rail]')) {
      primary.insertAdjacentHTML('afterbegin',`<button data-switch-rail="sequence">${icon('focus')}${t('Current question list','К списку вопросов')}</button>`);
    }
    if (show || previous.id!==question.id || showQuestions) switchRail(true);
  }

  function compareButton(id,always=false) {
    if (!always && !byAnchor.has(id)) return '';
    return `<button class="compare-action" data-compare="${id}" aria-haspopup="dialog" aria-label="${compareLabel}" title="${compareLabel}">${icon('compare')}<span>${compareLabel}</span></button>`;
  }
  function quickButton(id) {
    return `<button type="button" class="quick-preview" data-preview="${id}" aria-controls="preview-${id}" aria-expanded="false">
      ${icon('eye')}${t('Quick view','Быстрый просмотр')}<span class="sr-only"> ${id}</span></button>
      <div class="preview-answer" id="preview-${id}" hidden></div>`;
  }
  $('globalResults').addEventListener('click',event=>{
    const button=event.target.closest('[data-preview]');
    if (!button) return;
    const q=byId.get(button.dataset.preview);
    const target=$(button.getAttribute('aria-controls'));
    if (!target.hasChildNodes()) {
      target.innerHTML=`${readingParagraphs(q.answer)}
        <p class="brief-pitfall"><strong>${t('Keep in mind','Важный нюанс')}</strong> ${technicalText(q.pitfall)}</p>
        <button data-preview-open="${q.id}">${t('Open question','Открыть вопрос')}${icon('arrow')}</button>`;
      target.querySelector('[data-preview-open]').onclick=()=>button.parentElement.querySelector('[data-search-result]').click();
    }
    target.hidden=!target.hidden;
    button.setAttribute('aria-expanded',String(!target.hidden));
    if (!target.hidden) {
      const search=$('searchDialog');
      const top=search.querySelector('.search-header').getBoundingClientRect().bottom;
      const item=button.closest('li').getBoundingClientRect();
      if(item.top<top || item.bottom>search.getBoundingClientRect().bottom)search.scrollTop+=item.top-top;
    }
  });

  // Reference matrices are concise. Custom pairs always use live library answers.
  const dialog=$('compareDialog');
  let launcher, choices, selected, editing=-1;
  function showComparison(button) {
    launcher=button;
    button.focus({preventScroll:true});
    const id=button.dataset.compare || current?.id;
    const pair=id ? byAnchor.get(id) : comparisons[0];
    const start=id||pair.ids[0];
    choices=[start,comparisonPartners[start]];
    selected=pair || null;
    const label=t('Choose a comparison','Выбрать сравнение');
    dialog.innerHTML=`<div class="dialog-heading">
      <h2 id="compareHeading">${compareLabel}</h2><button id="closeCompare">${t('Close','Закрыть')}</button></div>
      <div class="compare-body">
        <select id="comparisonChoice" aria-label="${label}">
          ${comparisons.map(item=>`<option value="${item.ids[0]}">${esc(item[studioLocale][0].slice(1).join(' / '))}</option>`).join('')}
          <option value="custom">${t('Choose two questions','Выбрать два вопроса')}</option>
        </select>
        <div id="pairPicker" hidden>
          <label for="pairField"></label>
          <input type="search" id="pairField" autocomplete="off" maxlength="160" placeholder="${t('Question ID or topic','Номер вопроса или тема')}">
          <div id="pairMatches"></div>
          <button id="cancelPair">${t('Cancel','Отмена')}</button>
        </div>
        <div id="compareResults"></div>
      </div>`;
    $('comparisonChoice').value=selected?selected.ids[0]:'custom';
    $('closeCompare').onclick=()=>dialog.close();
    $('comparisonChoice').onchange=event=>{
      if(event.target.value==='custom' && selected)choices=selected.ids.slice(0,2);
      selected=byAnchor.get(event.target.value)||null;
      drawPair();
    };
    $('pairField').oninput=matchPair;
    $('pairField').onkeydown=event=>{
      if(event.key==='Enter' && !event.isComposing){
        event.preventDefault();
        $('pairMatches').querySelector('button')?.click();
      }
    };
    $('cancelPair').onclick=cancelPick;
    drawPair();
    dialog.showModal();
  }
  function drawPair() {
    $('pairPicker').hidden=true;
    $('compareResults').hidden=false;
    const questions=choices.map(id=>byId.get(id));
    const [heads,...rows]=selected?selected[studioLocale]:[
      [t('Question','Вопрос'),...choices],
      [t('Question','Вопрос'),...questions.map(q=>q.question)],
      [t('Short answer','Короткий ответ'),...questions.map(q=>q.answer)],
      [t('Pitfall','Частая ошибка'),...questions.map(q=>q.pitfall)]
    ];
    const change=i=>`<button data-change-pair="${i}" aria-label="${t('Change question','Заменить вопрос')} ${choices[i]}">${icon('search')}${t('Change','Заменить')}</button>`;
    const links=selected?selected.ids:choices;
    $('compareResults').innerHTML=`<table class="comparison">
      <thead><tr><th scope="col">${esc(heads[0])}</th>${heads.slice(1).map((text,i)=>`<th scope="col">${esc(text)}${!selected?change(i):''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label,left,right])=>`<tr><th scope="row">${esc(label)}</th>
        <td>${technicalText(left)}</td><td>${technicalText(right)}</td></tr>`).join('')}</tbody></table>
      <div class="connections"><h3>${t('Read the full answers','Полные ответы')}</h3>
      ${links.map(id=>`<a href="#q-${id}" data-compared="${id}"><span>${id}</span><span>${technicalText(byId.get(id).question)}</span>${icon('arrow')}</a>`).join('')}</div>
      ${selected?`<button id="customPair">${icon('compare')}${t('Choose two questions','Выбрать два вопроса')}</button>`:''}`;
    if(selected)$('customPair').onclick=()=>{
      choices=selected.ids.slice(0,2);
      selected=null;
      $('comparisonChoice').value='custom';
      drawPair();
      dialog.querySelector('[data-change-pair]').focus();
    };
    dialog.querySelector('.compare-body').scrollTop=0;
  }
  function matchPair(){
    const term=$('pairField').value.trim();
    const options=(term?globalMatches(term).map(hit=>hit.q):all).filter(q=>!choices.includes(q.id));
    $('pairMatches').innerHTML=options.length?options.slice(0,20).map(q=>
      `<button data-pair-id="${q.id}"><span>${q.id}</span>${esc(q.question)}</button>`).join(''):
      `<p>${t('No other questions match. Try a topic or a different ID.','Других совпадений нет. Введите тему или другой номер.')}</p>`;
  }
  function cancelPick(){
    drawPair();
    dialog.querySelector(`[data-change-pair="${editing}"]`)?.focus();
    editing=-1;
  }
  function cancelPairPicker(event){
    if (!$('pairPicker').hidden) {
      event.preventDefault();
      cancelPick();
    }
  }
  // The native search field can consume Escape before a dialog receives cancel.
  dialog.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !event.isComposing) cancelPairPicker(event);
  });
  dialog.addEventListener('cancel',cancelPairPicker);
  function closeComparison(){
    if (dialog.open) {
      launcher=null;
      dialog.close();
    }
  }
  dialog.addEventListener('close',()=>{
    if(launcher) (launcher.getClientRects().length?launcher:toggle).focus({preventScroll:true});
  });
  dialog.addEventListener('click',event=>{
    const change=event.target.closest('[data-change-pair]');
    if(change){
      editing=Number(change.dataset.changePair);
      $('compareResults').hidden=true;
      $('pairPicker').hidden=false;
      $('pairPicker').querySelector('label').textContent=t('Replace','Заменить')+' '+choices[editing];
      $('pairField').value='';
      matchPair();
      $('pairField').focus();
    }
    const option=event.target.closest('[data-pair-id]');
    if(option){
      choices[editing]=option.dataset.pairId;
      cancelPick();
    }
  });
  document.addEventListener('click', event=>{
    const button=event.target.closest('button');
    if(button?.hasAttribute('data-switch-rail')){
      switchRail(button.dataset.switchRail==='sequence');
      (showQuestions?rail:primary).querySelector('[data-switch-rail]').focus();
    }
    if(button?.hasAttribute('data-compare'))showComparison(button);
    if(button?.dataset.levelFilter){
      $('scope').value=button.dataset.levelFilter;
      $('scope').dispatchEvent(new Event('change'));
      document.querySelector(`[data-level-filter="${button.dataset.levelFilter}"]`)?.focus({preventScroll:true});
    }
    const link=event.target.closest('[data-sequence],[data-compared]');
    if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    closeComparison();
    openQuestion(link.dataset.sequence||link.dataset.compared);
  });
  return {sync,compareButton,quickButton,subjectLevels,closeComparison};
}
