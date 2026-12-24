const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const planner = require('../src/interview/interview-planner.js');

const html=fs.readFileSync('public/interview.html','utf8');
const bank=JSON.parse(html.match(/<script id="toolData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const byId=new Map(bank.questions.map(q=>[q.id,q]));

test('interview prompts use canonical IDs, reasons, probes and bilingual answer keys',()=>{
  assert.equal(bank.rapid.length,280);
  assert.equal(new Set(bank.rapid.map(item=>item.questionId)).size,bank.rapid.length);
  assert.equal(bank.rapid.filter(item=>item.correct).length,bank.rapid.length/2);
  for (const item of bank.rapid) {
    assert.ok(byId.has(item.questionId));
    for (const lang of ['en','ru']) {
      assert.ok(item[lang].question.endsWith('?'));
      assert.ok(item[lang].probe.endsWith('?'));
      assert.ok(item[lang].why.trim().length>20);
    }
  }
  for(const topic of bank.topics) {
    const rows=bank.rapid.filter(r=>byId.get(r.questionId).topic===topic.id);
    assert.ok(rows.length>=10);
    assert.equal(rows.filter(r=>r.correct).length*2,rows.length);
  }
  assert.ok(bank.exercises.every(q=>q.en && q.ru && !q.solution && !q.cases));
});

test('vacancy skills match the new reading subjects, including individual tools',()=>{
  const pairs=[
    ['Adobe Forms','forms'],['MCP','ai-mcp'],['Groovy','CPI-05'],['BOPF','abap-bopf'],
    ['ProcessDirect','CPI-07'],['App Authorization Variants','IAM-08'],
    ['Планвиз','sql-plans'],['наставничество','delivery'],['OData','odata'],['SDD','delivery-design']
  ];
  for (const [vacancy,key] of pairs) {
    const plan=planner.build(bank,{vacancy,role:'senior',profile:'general',count:5,seed:23});
    assert.ok(plan.questions.some(q=>[q.id,q.section,q.topic].includes(key)),vacancy);
  }
  assert.deepEqual(planner.detect('Adobe Forms. Без Groovy. IAM.').excluded.map(s=>s.name),['Groovy']);
  const plan=planner.build(bank,{role:'senior',profile:'integration',count:12,vacancy:'CPI. Без Groovy.'});
  assert.ok(plan.questions.some(q=>q.topic==='cpi'));
  assert.ok(!plan.questions.some(q=>q.id==='CPI-05'));
});

test('the manual picker shares bilingual concept labels with the study library',()=>{
  for(const [query,id] of [['E2E','INTF-12'],['CI/CD','DELIV-01'],['Печатные формы','FORM-01'],
    ['REST vs SOAP','HTTP-01'],['DCL','CDS-07'],['авторизация','IAM-01']]){
    assert.equal(planner.search(bank.questions,query)[0].id,id,query);
  }
});

test('each position and level offers stable unique plans and a matching exercise',()=>{
  for (const profile of Object.keys(planner.profiles)) {
    for (const role of planner.roles) {
      for (const count of [5,8,12]) {
        const opts={role,profile,count,seed:42};
        const plan=planner.build(bank,opts);
        assert.equal(plan.questions.length,count);
        assert.equal(new Set(plan.questions.map(q=>q.id)).size,count);
        assert.ok(plan.questions.every(q=>byId.has(q.id)));
        assert.equal(plan.exercise.level,role==='junior'?'core':role==='middle'?'applied':'advanced');
        assert.deepEqual(planner.build(bank,opts),plan);
        assert.ok(plan.questions.some(q=>q.topic===planner.profiles[profile][0]),profile+' '+role+' '+count);
        if (role==='junior') assert.ok(plan.questions.every(q=>q.level!=='advanced'&&!q.senior));
        if (role==='architect') assert.ok(plan.questions.filter(q=>q.topic==='architect').length>=Math.ceil(count*.38));
      }
    }
  }
  assert.notDeepEqual(planner.build(bank,{seed:1}).questions,planner.build(bank,{seed:2}).questions);
});

test('job vocabulary in both languages promotes precise skills and recognizes exclusions',()=>{
  const detect=vacancy=>planner.detect(vacancy);
  const names=x=>x.map(s=>s.name);
  assert.deepEqual(names(detect('Develop SAPUI5 apps. Experience with RAP, CDS. No RFC.').selected),['SAPUI5','RAP','CDS']);
  assert.deepEqual(names(detect('одата, РАП, цдс. Без рфс.').excluded),['RFC']);
  assert.deepEqual(names(detect('BAPI, ABAP Unit, SAP Fiori elements, EML, Clean Core. IDoc not required.').selected),
    ['BAPI','ABAP Unit','Fiori elements','EML','Clean Core']);
  assert.deepEqual(names(detect('BAPIs excepted, rfcisnotaword. Обязательно ООП.').selected),['BAPI','ABAP OO']);
  assert.deepEqual(names(detect('without SAPUI5, BTP preferred').excluded),['SAPUI5']);
  assert.deepEqual(names(detect('Требуется ABAP Cloud. Согласование и переносы.').selected),['ABAP Cloud','Workflow']);
  assert.equal(detect('unsupported acronym xyxyxy').selected.length,0);
  assert.equal(detect('x'.repeat(3200)+' SAPUI5').selected.length,0);
  for (const seed of [0,1,55,543,714,907,39011]) {
    const plan=planner.build(bank,{seed,profile:'integration',role:'middle',count:8,
      vacancy:'Develop RAP apps with EML, CDS views, OData, SAPUI5 and ABAP Unit. No RFC.'});
    const rows=plan.questions;
    assert.ok(rows.some(q=>q.section==='rap-eml'),seed);
    assert.ok(rows.some(q=>q.topic==='cds'),seed);
    assert.ok(rows.some(q=>q.topic==='fiori'),seed);
    assert.ok(rows.some(q=>q.topic==='odata'),seed);
    assert.ok(rows.some(q=>q.topic==='quality'),seed);
    assert.ok(!rows.some(q=>q.section==='integration-rfc' || q.id==='ODATA-13'));
    assert.ok(!JSON.stringify(plan).includes('Develop RAP apps'));
  }
});

test('an architect shortlist covers migration, cutover, recovery and BTP as distinct requirements',()=>{
  const vacancy='SAP Solution Architect. Миграция S/4HANA, выбор расширений Clean Core, интеграции SAP BTP. Восстановление RTO и RPO, cutover.';
  for (const seed of [0,1,18,42,657,719,1015,51504]) {
    const plan=planner.build(bank,{vacancy,role:'architect',count:8,seed});
    const ids=plan.questions.map(q=>q.id);
    for(const id of ['ARCH-10','ARCH-11','ARCH-12']) assert.ok(ids.includes(id),ids.join(', '));
    assert.ok(ids.some(id=>id.startsWith('BTP-')),ids.join(', '));
    assert.ok(plan.questions.some(q=>q.topic==='clean-core'));
    assert.equal(new Set(ids).size,8);
  }
  const plan=planner.build(bank,{role:'architect',count:8,vacancy:'S/4HANA migration. No recovery. No cutover.'});
  assert.ok(plan.questions.some(q=>q.id==='ARCH-10'));
  assert.ok(plan.questions.every(q=>!['ARCH-11','ARCH-12'].includes(q.id)));
  assert.deepEqual(planner.detect('РАП, ЭМЛ, СДС, о дата, сапуи5. Без драфта.').selected.map(s=>s.name),
    ['RAP','EML','CDS','OData','SAPUI5']);
});

test('manual scopes stay strict and do not invent missing rapid questions',()=>{
  for (const topic of bank.topics) {
    const opts={topics:[topic.id],count:12,role:'architect',seed:25};
    const plan=planner.build(bank,opts);
    assert.ok(plan.questions.length);
    assert.ok(plan.questions.every(q=>q.topic===topic.id));
    const quick=planner.quick(bank,{...opts,count:20});
    assert.ok(quick.every(row=>byId.get(row.questionId).topic===topic.id));
    assert.equal(quick.length,Math.min(20,plan.rapidCount));
  }
  const conflict=planner.build(bank,{topics:['rap'],vacancy:'No RAP'});
  assert.equal(conflict.questions.length,0);
  assert.equal(conflict.rapidCount,0);
});

test('rapid rounds use a balanced, varied subset with level and vacancy relevance',()=>{
  for (const count of [10,15,20]) for (const role of planner.roles) for (const seed of [4,8,653]) {
    const current=planner.quick(bank,{profile:'cloud',role,count,seed,vacancy:'RAP, CDS'});
    assert.equal(current.length,count);
    assert.equal(new Set(current.map(x=>x.questionId)).size,count);
    assert.ok(Math.abs(current.filter(x=>x.correct).length-count/2)<=.5);
    const topics=current.map(q=>byId.get(q.questionId).topic);
    assert.ok(topics.includes('rap')&&topics.includes('cds'));
    if (role==='architect') assert.ok(topics.filter(t=>t==='architect').length>=Math.floor(count*.33));
  }
});

test('manual replacement search matches compact IDs, multilingual words and topic scope',()=>{
  for (const query of ['odata13','ODATA-13','RFC OData','OData и RFC']) {
    assert.ok(planner.search(bank.questions,query,'odata').some(q=>q.id==='ODATA-13'),query);
  }
  assert.ok(planner.search(bank.questions,'RTO RPO','architect').some(q=>q.id==='ARCH-12'));
  assert.ok(planner.search(bank.questions,'submitBatch','fiori').some(q=>q.id==='FIORI-10'));
  assert.equal(planner.search(bank.questions,'missing_term_12345').length,0);
  assert.equal(planner.search(bank.questions,'').length,bank.questions.length);
});

test('all canonical IDs resolve exactly before a title containing the same tokens',()=>{
  for (const q of bank.questions) {
    for (const query of [q.id,q.id.toLowerCase().replace('-',''),q.id.replace('-',' ')]) {
      assert.deepEqual(planner.search(bank.questions,query).map(item=>item.id),[q.id],query);
    }
  }
  for(const [query,expected] of [['фиори10','FIORI-10'],['разница одата с рфс','ODATA-13'],['РАП 5','RAP-05'],['фиори-9','FIORI-09']])
    assert.equal(planner.search(bank.questions,query)[0].id,expected);
  assert.deepEqual(planner.search(bank.questions,'ODATA-99'),[]);
});

test('both task pickers share a bilingual ID and title index',()=>{
  const terms=require('../src/shared/search-terms.js');
  const tasks=JSON.parse(fs.readFileSync('public/coding.html','utf8')
    .match(/<script id="toolData" type="application\/json">([\s\S]*?)<\/script>/)[1]).tasks;
  for (const list of [tasks,bank.exercises]) for (const item of list) {
    assert.deepEqual(terms.search(list,item.id.toLowerCase().replace('-',' ')).map(x=>x.id),[item.id]);
    assert.ok(terms.search(list,item.ru.title||item.ru).some(row=>row.id===item.id),item.id);
    assert.ok(terms.search(list,item.en.title||item.en).some(row=>row.id===item.id),item.id);
  }
  assert.equal(terms.search(tasks,'tab 1')[0].id,'TAB-01');
  assert.ok(terms.search(tasks,'binary search').length>0 || terms.search(tasks,'READ TABLE').length>0);
});
