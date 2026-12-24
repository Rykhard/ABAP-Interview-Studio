const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const planner=require('../src/interview/interview-planner.js');

const html=fs.readFileSync('public/interview.html','utf8');
const {questions}=JSON.parse(html.match(/<script id="toolData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const rapid=fs.readdirSync('content/interview').filter(file=>file.endsWith('.json'))
  .flatMap(file=>require('../content/interview/'+file));
const bank={questions,rapid};
const byId=new Map(bank.questions.map(q=>[q.id,q]));
const topic=item=>byId.get(item.questionId).topic;
const added=require('../content/interview/core-rap.json');
const ids=items=>items.map(row=>row.questionId);

test('the Core ABAP and RAP expansion has distinct, balanced, bilingual prompts',()=>{
  for (const family of ['abap','rap']) {
    const rows=added.filter(item=>topic(item)===family);
    assert.ok(rows.length>=20);
    assert.equal(rows.filter(row=>row.correct).length*2,rows.length);
    assert.equal(new Set(ids(rows)).size,rows.length);
    for (const language of ['en','ru']) {
      const prompts=rows.map(row=>row[language]);
      for (const field of ['question','why','probe']) {
        assert.equal(new Set(prompts.map(item=>item[field])).size,rows.length);
      }
      assert.ok(prompts.every(item=>item.question.endsWith('?')&&item.probe.endsWith('?')));
    }
  }
});

test('explicit topics respect seniority and give a balanced mix independently of the plan',()=>{
  const options={topics:['fiori'],vacancy:'No RAP. SAPUI5.',profile:'fiori',seed:42};
  assert.ok(planner.quick(bank,options).every(item=>topic(item)==='fiori'));
  for (const focus of ['abap','rap','mixed']) {
    for (const role of planner.roles) for (const count of [10,15,20]) for (const seed of [0,42,783]) {
      const opts={...options,focus,role,count,seed};
      const items=planner.quick(bank,opts);
      assert.equal(items.length,count);
      assert.equal(new Set(ids(items)).size,count);
      assert.ok(items.every(item=>planner.rapidTopics[focus].includes(topic(item))));
      if (focus==='mixed') assert.ok(Math.abs(items.filter(item=>topic(item)==='abap').length-count/2)<=.5);
      assert.ok(Math.abs(items.filter(item=>item.correct).length-count/2)<=.5);
      assert.deepEqual(planner.quick(bank,opts),items);
    }
    const junior=planner.quick(bank,{...options,focus,role:'junior'});
    const senior=planner.quick(bank,{...options,focus,role:'senior'});
    const basics=items=>items.filter(item=>byId.get(item.questionId).level==='core').length;
    assert.ok(basics(junior)>basics(senior));
  }
  assert.deepEqual(planner.quick(bank,{...options,focus:'plan'}),planner.quick(bank,options));
});

test('manual selection preserves exact order, including single-question rounds',()=>{
  const ordered=['RAP-12','ABAP-01','RAP-06'];
  assert.deepEqual(ids(planner.selectedPrompts(bank,new Set(ordered))),ordered);
  assert.deepEqual(ids(planner.selectedPrompts(bank,['RAP-12','RAP-12','unknown'])),['RAP-12']);
  assert.deepEqual(planner.selectedPrompts(bank,[]),[]);
  assert.equal(planner.selectedPrompts(bank,['ABAP-01'])[0].correct,false);
});

test('storage parsing keeps only complete named rounds with canonical prompt IDs',()=>{
  const valid={name:'Мои вопросы & RAP',ids:['RAP-12','ABAP-01']};
  const next={name:'Core',ids:['ABAP-01']};
  const malformed=[null,{},'bad',[],{name:'bad',ids:'{}'},{...valid,ids:[]},
    {...valid,ids:['RAP-12','RAP-12']},{...valid,ids:['RAP-12','missing']},
    {...valid,name:'<img onerror=alert(1)>'},{...valid,name:'\u202eRAP'}, {...valid,name:'   '}];
  const saved=JSON.stringify([...malformed,{...valid,vacancy:'private',answers:[true],notes:'private'},
    {...valid,name:valid.name.toUpperCase()},next]);
  assert.deepEqual(planner.savedRounds(bank,saved),[valid,next]);
  for (const bad of [null,undefined,'broken','[]','{}','42','"text"']) {
    assert.deepEqual(planner.savedRounds(bank,bad),[]);
  }
  assert.equal(planner.roundName('  Вопросы   №1  '),'Вопросы №1');
  for (const name of ['',null,'\0','a'.repeat(61),'a\nb','<b>']) assert.equal(planner.roundName(name),'');
});

test('focused plans can recommend matching live SQL and EML exercises at the requested level',()=>{
  const exercises=['sql','eml','joins'].flatMap(group=>['core','applied','advanced'].map(level=>({group,level,related:[]})));
  for (const [family,expected] of [['rap','eml'],['sql','sql']]) {
    for (const [role,level] of [['junior','core'],['middle','applied'],['senior','advanced']]) {
      const plan=planner.build({...bank,exercises},{topics:[family],role,seed:2});
      assert.equal(plan.exercise.group,expected);
      assert.equal(plan.exercise.level,level);
    }
  }
  const excluded=planner.build({...bank,exercises},{topics:['rap'],vacancy:'RAP, no EML. No SQL.'});
  assert.equal(excluded.exercise.group,'joins');
});
