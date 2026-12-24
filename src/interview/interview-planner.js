// Deterministic local planning for an interviewer. The caller owns all state.
// Candidate seniority, reading difficulty and the original question rubric are distinct.
const InterviewPlanner = (() => {
  const profiles = {
    general: ['abap','sql','rap','cds','integration','quality','clean-core','extensions','fiori','ui5','odata'],
    classic: ['abap','sql','extensions','integration','quality','clean-core','forms','odata'],
    cloud: ['rap','cds','cloud','clean-core','fiori','quality','odata','integration','iam'],
    integration: ['integration','cpi','odata','cloud','extensions','quality','rap','clean-core'],
    fiori: ['fiori','ui5','odata','rap','cds','quality','iam','abap'],
    modernization: ['clean-core','cloud','extensions','cds','integration','abap','quality','odata','delivery']
  };
  const roles = ['junior','middle','senior','architect'];
  // Each entry points to real topic, section or question identifiers. More precise
  // requirements take precedence over a platform name in the same vacancy.
  const skills = [
    ['RAP', 'rap|рап|restful application programming', 'rap'],
    ['EML', 'eml|эмл|емл|read entities|modify entities', 'RAP-07 RAP-08 RAP-10 RAP-21 RAP-22 SRAP-05 SRAP-06 SRAP-07'],
    ['Draft', 'draft|drafts|черновик*|драфт*', 'RAP-12 RAP-23 ADV-01 ADV-02 ADV-03 SRAP-09 SRAP-10 SRAP-19'],
    ['CDS', 'cds|цдс|сдс|core data services|view entity|view entities', 'cds'],
    ['DCL', 'dcl|access control', 'cds-security CDS-07'],
    ['ABAP Cloud', 'abap cloud|steampunk|абап клауд', 'cloud CORE-09 CORE-12'],
    ['Clean Core', 'clean core|чист* яд*', 'clean-core'],
    ['Released APIs', 'released api*|release contract*|стабильн* api', 'core-contracts cloud-apis'],
    ['BTP', 'btp|бтп|business technology platform', 'integration-btp'],
    ['S/4HANA', 's 4hana|s 4|s4hana|s4|migration|conversion|brownfield|greenfield|миграц*|переход на s*', 'RICEFW-15 ARCH-10'],
    ['Fiori', 'fiori|фиори|фьори', 'fiori'],
    ['Fiori elements', 'fiori elements|list report|object page|фиори элемент*', 'fiori-pages fiori-layout fiori-behavior'],
    ['SAPUI5', 'ui5|sapui5|sap ui5|sap ui 5|ui 5|openui5|freestyle|уи5|сапуи5|юай5', 'ui5'],
    ['Launchpad', 'launchpad|flp|лаунчпад', 'fiori-launchpad'],
    ['OData', 'odata|odata4|odatav4|odata2|odatav2|o data|о дата|одата|оdata|gateway|segw', 'odata FIORI-10'],
    ['HTTP', 'http|rest|restful api*|json|xml|csrf', 'integration-http'],
    ['RFC', 'rfc|рфс|рфц|qrfc|trfc|bgrfc|arfc', 'integration-rfc ODATA-13'],
    ['BAPI', 'bapi*|бапи', 'RFC-03 RFC-04 RAP-15 SRAP-15'],
    ['IDoc', 'idoc*|айдок*|идок*|ale|edi', 'INTF-01 INTF-02 INTF-03 INTF-04 INTF-05 INTF-06 INTF-12 RICEFW-06'],
    ['AIF', 'aif|application interface framework', 'INTF-07 INTF-08 INTF-09 INTF-10 INTF-11 INTF-12'],
    ['Integration Suite', 'integration suite|cpi|sap cloud integration|cloud integration|iflow*|i flow*|айфлоу*', 'cpi'],
    ['ProcessDirect', 'processdirect|process direct', 'CPI-07'],
    ['Groovy', 'groovy|груви', 'CPI-05'],
    ['SOAP', 'soap|wsdl', 'HTTP-01 CPI-03'],
    ['Cloud Foundry', 'cloud foundry|клауд фаундри', 'BTP-05'],
    ['Events', 'event driven|events|event mesh|событи*', 'BTP-08 SRAP-18 ARCH-06 OO-12'],
    ['Integration', 'integration*|interface development|интеграц*', 'integration cpi ARCH-04 ARCH-06 ARCH-09'],
    ['SQL', 'sql|opensql|open sql|абап sql|hana|хана', 'sql'],
    ['AMDP', 'amdp|амдп|sqlscript|sql script|table function*', 'sql-pushdown SQL-14 SQL-15'],
    ['Performance', 'performance|optimization|tuning|st05|sat|sqlm|оптимизац*|производительн*', 'sql-performance sql-plans SQL-17 ARCH-05 ARCH-08'],
    ['PlanViz', 'planviz|plan viz|sql analyzer|планвиз', 'sql-plans'],
    ['BOPF', 'bopf|business object processing framework', 'abap-bopf'],
    ['Internal tables', 'internal table*|внутренн* таблиц*|hashed table*|sorted table*', 'abap-tables ABAP-01'],
    ['ABAP OO', 'oo|ооп|objects|object oriented|oop|abapoo|solid|design pattern*|паттерн*', 'abap-oo abap-patterns'],
    ['DDIC', 'ddic|dictionary|словар* данных', 'ABAP-05 ABAP-06'],
    ['SAP LUW', 'luw|transaction*|транзакц*|enqueue|блокиров*', 'ABAP-07 ABAP-08 ABAP-09 rap-transactions'],
    ['ABAP Unit', 'abap unit|unit test*|abapunit|tdd|test double*|модульн* тест*', 'TEST-01 TEST-02 TEST-03 TEST-04 DEVCORE-04 OPS-04'],
    ['E2E', 'e2e|end to end test*|сквозн* тест*', 'INTF-12 RICEFW-14'],
    ['ATC', 'atc|code inspector', 'quality-atc TEST-05 CORE-03 CORE-16'],
    ['Delivery', 'transport*|ci cd|cicd|devops|транспорт*', 'quality-delivery'],
    ['Operations', 'support|troubleshooting|debug*|отлад*|сопровожден*', 'quality-operations ABAP-14 ARCH-09'],
    ['Authorization', 'security|authori*|oauth*|sso|безопасност*|авторизац*|полномоч*', 'iam cds-security cloud-isolation TEST-06 ARCH-07'],
    ['IAM', 'iam|айам|business role*|бизнес рол*|authorization object*|объект* полномоч*|su53', 'iam'],
    ['App Authorization Variants', 'app authorization variant*|app authorisation variant*', 'IAM-08'],
    ['BAdI', 'badi*|бади|se18|se19', 'extensions-badi extensions-runtime ENH-01 ENH-12 ENH-14 ENH-21 RICEFW-03 CLOUD-14'],
    ['Exits', 'user exit*|userexit*|customer exit*|smod|cmod|юзер экзит*', 'extensions-hooks ENH-12 ENH-14'],
    ['Enhancement Framework', 'enhancement*|энхансмент*|расширени* abap|spau enh', 'extensions-source extensions-badi extensions-runtime extensions-upgrade ENH-01 RICEFW-03'],
    ['Workflow', 'workflow*|воркфлоу|согласован*', 'extensions-workflow'],
    ['RICEFW', 'ricefw|wricef|ricef|smart forms|sapscript', 'extensions-scope RICEFW-08'],
    ['Adobe Forms', 'adobe form*|adobe interactive form*|adobe livecycle|адоб* форм*|pdf form*', 'forms'],
    ['AI', 'ai|ии|llm*|coding assistant*|промпт*|prompt*|агент* ии', 'ai'],
    ['MCP', 'mcp|мсп|model context protocol', 'ai-mcp'],
    ['Technical leadership', 'technical leadership|tech lead|team lead|техлид*|тимлид*|ментор*|наставнич*|mentoring|code review*|ревью кода', 'delivery'],
    ['SDD', 'sdd|solution design document*|оценк* трудозатрат', 'delivery-design'],
    ['Architecture', 'architect*|архитект*|solution design|adr', 'architect'],
    // Distinct decisions in the same section must not satisfy one another.
    ['Recovery', 'rto|rpo|recovery|восстановлен*', 'ARCH-12'],
    ['Cutover', 'cutover|go live|окно перехода', 'ARCH-11'],
    ['ABAP', 'abap|абап', 'abap']
  ];
  const fold = value => String(value).normalize('NFKC').toLowerCase().replace(/ё/g,'е')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const catalog = skills.map(([name,aliases,targets]) => ({
    name, targets:targets.split(' '),
    phrases:aliases.split('|').map(alias => alias.replaceAll('-',' ').split(' '))
  }));
  function matchAt(tokens,index,phrase) {
    return phrase.every((part,i) => part.endsWith('*')
      ? tokens[index+i]?.startsWith(part.slice(0,-1)) : tokens[index+i] === part);
  }
  function detect(vacancy) {
    const matches = new Map(), omit = new Map();
    for (const piece of String(vacancy || '').slice(0,3200).split(/[\n.;!?•]/)) {
      const terms = fold(piece).split(' ');
      for (let i=0;i<terms.length;i++) {
        const before = terms.slice(Math.max(0,i-3),i).join(' ');
        const best = [];
        for (const item of catalog) {
          const length = Math.max(0,...item.phrases.filter(p => matchAt(terms,i,p)).map(p=>p.length));
          if (length) best.push({item,length});
        }
        if (!best.length) continue;
        const {item,length} = best.sort((a,b)=>b.length-a.length)[0];
        const after = terms.slice(i+length,i+length+3).join(' ');
        const excluded = /(?:^| )(?:no|without|excluding|exclude|без|кроме|исключая|не нужен|не нужно|не требуется)(?: any| опыта| knowledge of)?$/.test(before) ||
          /^(?:(?:is |are )?not (?:required|needed|used)|не (?:нуж|требу|использу|обязат))/.test(after);
        const optional = /(?:preferred|optional|nice to have|желательн|плюсом)/.test(before+' '+after);
        if (excluded) { omit.set(item.name,item); matches.delete(item.name); }
        else if (!omit.has(item.name)) {
          matches.set(item.name,{...item,weight:Math.max(matches.get(item.name)?.weight||0,optional?1:2)});
        }
        i += length-1;
      }
    }
    if (matches.size > 1) matches.delete('ABAP');
    return {selected:[...matches.values()].sort((a,b)=>b.weight-a.weight),excluded:[...omit.values()]};
  }

  function relevant(q,skill) {
    return skill.targets.includes(q.id) || skill.targets.includes(q.section) || skill.targets.includes(q.topic);
  }
  function fit(q,role) {
    const index = ['core','applied','advanced'].indexOf(q.level);
    if (role==='junior') return [52,9,-45][index] - (q.senior?50:0);
    if (role==='middle') return [22,44,2][index] - (q.senior?18:0);
    if (role==='senior') return [2,35,49][index] + (q.senior?12:0);
    return [-7,32,49][index] + (q.senior?17:0) + (q.topic==='architect'?14:0);
  }
  function random(seed) {
    let n=seed>>>0;
    return () => {
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      return n / 4294967296;
    };
  }
  function context(bank,options) {
    const role=roles.includes(options.role) ? options.role : 'senior';
    const profile=Object.hasOwn(profiles,options.profile) ? options.profile : 'general';
    const scope=new Set(options.topics || []);
    const {selected,excluded}=detect(options.vacancy);
    const pool=bank.questions.filter(q=>(scope.size===0 || scope.has(q.topic)) &&
      !excluded.some(item=>relevant(q,item)));
    const direct=selected.filter(item=>pool.some(q=>relevant(q,item)));
    return {role,profile,scope,selected:direct,excluded,pool,seed:options.seed||0};
  }

  // Cover distinct requirements before repeating a narrow topic. Respect explicit
  // topic restrictions, even when fewer questions are available than requested.
  function pick(ctx,limit,rapid) {
    const {role,profile,selected,pool,seed}=ctx;
    const anchors=profiles[profile];
    const rng=random(seed+2453);
    const rapidMap=rapid && new Map(rapid.map(r=>[r.questionId,r]));
    const all=rapidMap ? pool.filter(q=>rapidMap.has(q.id)) : pool;
    const count=Math.min(limit,all.length);
    const chosen=[], used=new Set();
    const counts=new Map();
    const total=key=>counts.get(key)||0;
    const add=key=>counts.set(key,total(key)+1);
    const rows=all.map(q=>{
      const rank=anchors.indexOf(q.topic), primary=rank===0;
      const related=selected.filter(s=>relevant(q,s));
      const rapidItem=rapidMap?.get(q.id);
      let score=fit(q,role);
      if (rank>=0) score+=primary ? (profile==='general'?35:58) : 25-rank*2;
      if (q.topic==='architect' && role!=='architect') score-=role==='senior'?13:70;
      if (q.topic==='architect' && profile==='integration' && ['architect-data','architect-reliability'].includes(q.section)) score+=21;
      if (q.topic==='architect' && profile==='modernization' && q.section==='architect-change') score+=35;
      if (profile==='fiori' && q.topic==='odata') score+=33;
      if (profile==='fiori' && q.topic==='ui5') score+=30;
      if (profile==='cloud' && q.topic==='odata') score+=17;
      if (role==='junior' && (q.level==='advanced' || q.senior)) score-=75;
      if (related.length) {
        const title=' '+fold(q.en.question)+' ';
        const exact=related.some(skill=>title.includes(' '+fold(skill.name)+' '));
        score+=27+Math.max(...related.map(s=>s.weight))*11+(exact?18:0);
        if (related.some(skill=>skill.targets.includes(q.id))) score+=8;
      }
      // Variation within equivalent candidates. Planners can reproduce an
      // identical round with the same seed. No candidate data is part of it.
      score+=rng()*(rapidMap?31:24);
      // Cover each named requirement directly once. Later slots can explore
      // adjacent areas without letting a platform name dominate the plan.
      const direct=related.filter(skill=>skill.name.toLowerCase()===q.topic ||
        (role==='architect' && q.topic==='architect' && skill.targets.includes(q.id)));
      return {q,score,related,direct,rapidItem};
    });
    const quota=role==='architect' ? Math.min(Math.ceil(count*.38),
      rows.filter(r=>r.q.topic==='architect').length) : 0;
    let yes=0;
    const desiredYes=Math.floor(count/2)+(count%2 && rng()>.5?1:0);
    while(chosen.length<count) {
      let winner,best=-Infinity;
      const needArch=quota-total('architect');
      const remaining=count-chosen.length;
      const available=rows.filter(row=>!used.has(row.q.id));
      for (const row of available) {
        const {q,related,rapidItem}=row;
        let score=row.score;
        const seen=total(q.topic);
        const first=anchors[0]===q.topic;
        score-=seen*(first && profile!=='general'?15:22);
        score-=total(q.section)*20;
        if (role==='architect' && q.topic==='architect') {
          if (needArch>0) score+=(needArch===remaining?650:seatDue(chosen.length,total('architect'),quota,count)?260:55);
          else score-=30;
        }
        if (related.length) {
          score+=Math.max(...related.map(skill=>total(skill.name)===0?skill.weight*75:0));
          score+=related.filter(skill=>total(skill.name)===0).length*24;
          if (row.direct.some(skill=>!total(skill.name))) score+=60;
        }
        if (rapidMap) {
          if (ctx.mixed && seen>=Math.ceil(count/2)) score-=1500;
          const polarityFull=rapidItem.correct?yes>=desiredYes:chosen.length-yes>=count-desiredYes;
          if (polarityFull) score-=1200;
          if (chosen.length>=2 && chosen.slice(-2).every(prev=>prev.rapidItem.correct===rapidItem.correct)) score-=22;
        }
        if (score>best) { best=score; winner=row; }
      }
      chosen.push(winner);
      const {q,related,rapidItem}=winner;
      used.add(q.id); add(q.topic); add(q.section);
      for (const skill of related) add(skill.name);
      if (rapidItem?.correct) yes++;
    }
    if (rapidMap) {
      // Avoid exposing role/priority ordering or a fixed alternating answer pattern.
      for (let i=chosen.length-1;i>0;i--) {
        const j=Math.floor(rng()*(i+1));
        [chosen[i],chosen[j]]=[chosen[j],chosen[i]];
      }
      return chosen.map(row=>row.rapidItem);
    }
    // Begin with an approachable question, then progress to concrete cases.
    if (chosen.length>2 && role!=='architect') {
      const first=chosen.slice(0,4).findIndex(({q})=>q.level===(role==='senior'?'applied':'core'));
      if (first>0) chosen.unshift(chosen.splice(first,1)[0]);
    }
    return chosen.map(row=>row.q);
  }
  function seatDue(index,already,quota,total) {
    return already < Math.ceil((index+1)*quota/total);
  }

  function exercise(bank,questions,opts) {
    const level={junior:'core',middle:'applied',senior:'advanced',architect:'advanced'}[opts.role]||'applied';
    const profileGroups={
      classic:['records','tables'],cloud:['aggregates','joins'],fiori:['strings','records'],
      integration:['joins','strings'],modernization:['joins','rules'],general:['tables','aggregates']
    };
    const topics=new Set(questions.map(q=>q.topic));
    const groups=topics.has('sql')?['sql','joins','aggregates']:profileGroups[opts.profile]||[];
    const matches=skill=>opts.selected.some(item=>item.name===skill);
    const preferred=new Set();
    if (topics.has('sql') && (topics.size===1 || matches('SQL'))) preferred.add('sql');
    if (topics.has('rap') && (topics.size===1 || matches('EML') || matches('RAP'))) preferred.add('eml');
    const excluded=new Set(opts.excluded.map(item=>item.name.toLowerCase()));
    if (excluded.has('rap')) excluded.add('eml');
    const ids=new Set(questions.map(q=>q.id));
    const rng=random((opts.seed||0)+4321);
    return bank.exercises.filter(task=>task.level===level && !excluded.has(task.group)).map(task=>({
      task,score:rng()*14+(groups.includes(task.group)?6:0)+(preferred.has(task.group)?48:0)+
        task.related.filter(id=>ids.has(id)).length*12
    })).sort((a,b)=>b.score-a.score)[0]?.task;
  }

  function build(bank,opts={}) {
    const ctx=context(bank,opts);
    const count=[5,8,12].includes(opts.count) ? opts.count : 8;
    const questions=pick(ctx,count);
    const pool=new Set(ctx.pool.map(q=>q.id));
    return {questions,exercise:exercise(bank,questions,ctx),
      matched:ctx.selected.map(item=>item.name),skipped:ctx.excluded.map(item=>item.name),
      rapidCount:bank.rapid.filter(item=>pool.has(item.questionId)).length};
  }
  const rapidTopics={abap:['abap'],rap:['rap'],mixed:['abap','rap']};
  function quick(bank,opts={}) {
    // Explicit topic rounds use the chosen seniority but have their own scope.
    const scope=Object.hasOwn(rapidTopics,opts.focus)?rapidTopics[opts.focus]:null;
    const ctx=context(bank,scope?{...opts,topics:scope,vacancy:''}:opts);
    ctx.mixed=opts.focus==='mixed';
    return pick(ctx,[10,15,20].includes(opts.count)?opts.count:10,bank.rapid);
  }
  function selectedPrompts(bank,ids) {
    const available=new Map(bank.rapid.map(item=>[item.questionId,item]));
    return [...new Set(ids)].map(id=>available.get(id)).filter(Boolean);
  }
  function roundName(value) {
    if (typeof value!=='string' || /[<>\p{Cc}\p{Cf}]/u.test(value)) return '';
    const name=value.normalize('NFC').trim().replace(/\s+/gu,' ');
    return name.length<=60 ? name : '';
  }
  function savedRounds(bank,raw) {
    let rows;
    try { rows=JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(rows)) return [];
    const available=new Set(bank.rapid.map(item=>item.questionId));
    const names=new Set(), result=[];
    for (const row of rows) {
      const name=roundName(row?.name);
      if (!name || names.has(name.toLowerCase()) || !Array.isArray(row.ids)) continue;
      // Only restore complete rounds. Never silently substitute missing prompts.
      if (!row.ids.length || row.ids.length>available.size || new Set(row.ids).size!==row.ids.length ||
          !row.ids.every(id=>available.has(id))) continue;
      names.add(name.toLowerCase());
      result.push({name,ids:row.ids});
    }
    return result;
  }
  const searchTerms=typeof StudyTerms==='undefined' ? require('../shared/search-terms.js') : StudyTerms;
  function search(questions,query,topic) {
    return searchTerms.search(questions,query).filter(q=>!topic || q.topic===topic);
  }
  return {build,quick,rapidTopics,selectedPrompts,roundName,savedRounds,search,detect,roles,profiles};
})();
if (typeof module!=='undefined' && module.exports) module.exports=InterviewPlanner;
