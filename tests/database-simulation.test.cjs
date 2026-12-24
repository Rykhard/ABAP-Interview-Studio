'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const simulator = require('../src/coding/abap-simulator.js');
const tasks = new Map([
  ...require('../content/coding/sql.json'),
  ...require('../content/coding/eml.json')
].map(task=>[task.id,task]));

// Use the worker's public input shape. Grading must not need the answer key.
function check(id,source,fixtures) {
  const {group,inputs,types,output,cases} = tasks.get(id);
  return simulator.check({id,group,inputs,types,output,cases:fixtures || cases},source);
}
const solution = id => tasks.get(id).solution;
function pass(id,source,fixtures) {
  const report = check(id,source,fixtures);
  assert.equal(report.passed,report.total,id+' '+JSON.stringify(report.error || report.cases.find(c=>!c.ok)));
  return report;
}
function reject(id,source,code,fixtures) {
  const report = check(id,source,fixtures);
  assert.ok(report.passed < report.total,id+' unexpectedly passed '+source);
  const error = report.error || report.cases.find(c=>c.error)?.error;
  if (code) assert.equal(error?.code,code,JSON.stringify(report));
  return report;
}

test('all SQL and EML references work without their answer keys and leave fixtures intact',()=>{
  assert.equal(tasks.size,11);
  const original = JSON.stringify([...tasks]);
  for (const [id,task] of tasks) {
    assert.ok(task.cases.length >= 8);
    const report = pass(id,task.solution);
    assert.ok(report.cases.every(row=>row.steps>0 && row.steps<simulator.limits.steps));
    reject(id,'CLEAR result.','expected');
    reject(id,'RETURN.\n'+task.solution,'expected');
    // Repeated runs must start with the original buffer, including deleted rows.
    pass(id,task.solution);
  }
  assert.equal(JSON.stringify([...tasks]),original);
});

test('SQL supports both clause orders, inline targets, aliases and corresponding targets',()=>{
  pass('DBQ-01',[
    '* The original source order is irrelevant',
    'select c~customer_name, c~customer_id from zcustomers as c',
    'order by c~customer_id ascending into corresponding fields of table @result.'
  ].join('\n'));
  pass('DBQ-02',[
    'SELECT order_id, qty FROM zorders',
    '  WHERE qty >= @min_qty AND status = @wanted_status',
    '  ORDER BY qty DESCENDING, order_id ASCENDING',
    '  INTO TABLE @DATA(lt_queue).',
    'result = lt_queue.'
  ].join('\n'));
  pass('DBQ-03',[
    'SELECT FROM zcustomers AS buyers JOIN zorders AS sales',
    '  ON buyers~customer_id = sales~customer_id',
    '  FIELDS sales~order_id, buyers~customer_name',
    '  ORDER BY sales~order_id INTO TABLE @result.'
  ].join('\n'));
  pass('DBQ-04',solution('DBQ-04').replace('LEFT OUTER JOIN','LEFT JOIN'));
  pass('DBQ-04',solution('DBQ-04').replace('o~order_id, i~item_no,','o~order_id AS order_no, i~item_no,')
    .replace('ORDER BY o~order_id','ORDER BY order_no'));
  pass('DBQ-05',solution('DBQ-05').replace('o~order_id IS NULL','o~customer_id IS NULL'));
});

test('ordinary assignment from an inline selection preserves positions and CORRESPONDING matches names',()=>{
  const project = (columns,copy) => solution('DBQ-02').replace('FIELDS order_id, qty','FIELDS '+columns)
    .replace('@result.','@DATA(lt_sel).\n'+copy);
  const swapped = reject('DBQ-02',project('qty, order_id','result = lt_sel.'));
  assert.deepEqual(swapped.cases[0].actual,tasks.get('DBQ-02').cases[0].out.map(row=>({order_id:row.qty,qty:row.order_id})));
  reject('DBQ-02',project('qty, order_id','APPEND LINES OF lt_sel TO result.'));
  reject('DBQ-02',project('qty, order_id','DATA(lt_copy) = lt_sel. result = lt_copy.'));
  pass('DBQ-02',project('order_id AS id, qty AS quantity','result = lt_sel.'));
  pass('DBQ-02',project('qty, order_id','result = CORRESPONDING #( lt_sel ).'));
  reject('DBQ-02',project('order_id AS id, qty AS quantity','result = CORRESPONDING #( lt_sel ).'));
  const incompatible = solution('DBQ-01').replace('customer_id, customer_name','customer_name, customer_id')
    .replace('@result.','@DATA(lt_sel). result = lt_sel.');
  reject('DBQ-01',incompatible,'type',[{in:{zcustomers:[]},out:[]}]);
});

test('SQL protects inclusive filters, stable ordering, outer rows and NULL predicates',()=>{
  reject('DBQ-02',solution('DBQ-02').replace('>=','>'));
  reject('DBQ-02',solution('DBQ-02').replace('DESCENDING, order_id','DESCENDING, customer_id DESCENDING'));
  const missingTieBreak = solution('DBQ-02').replace('DESCENDING, order_id','DESCENDING');
  reject('DBQ-02',missingTieBreak);
  const tied = [{order_id:3,qty:7},{order_id:7,qty:7}];
  const ordered = tied.map(row=>({...row,customer_id:2,status:'HELD'}));
  reject('DBQ-02',missingTieBreak,'unstable',[{in:{zorders:ordered,wanted_status:'HELD',min_qty:7},out:tied}]);
  reject('DBQ-03',solution('DBQ-03').replace('INNER JOIN','LEFT OUTER JOIN'));
  reject('DBQ-04',solution('DBQ-04').replace('LEFT OUTER JOIN','INNER JOIN'));
  reject('DBQ-04',solution('DBQ-04').replace('i~qty','o~qty'));
  reject('DBQ-05',solution('DBQ-05').replace('IS NULL','= 0'));
  reject('DBQ-05',solution('DBQ-05').replace('AND o~status = @wanted_status','')
    .replace('o~order_id IS NULL','o~status <> @wanted_status'));
  const zcustomers = [{customer_id:2,customer_name:'Sea',city:'Oslo'},{customer_id:1,customer_name:'Hill',city:'Lyon'}];
  const zorders = [{customer_id:2,order_id:3,status:'OPEN',qty:0},{customer_id:2,order_id:4,status:'HELD',qty:9}];
  pass('DBQ-05',solution('DBQ-05'),[{in:{zcustomers,zorders,wanted_status:'OPEN'},out:[{customer_id:1,customer_name:'Hill'}]}]);
});

test('SQL checks the schema with empty data, rejects ambiguity and cannot expose host objects',()=>{
  const empty = [{in:{zorders:[],zitems:[]},out:[]}];
  reject('DBQ-04',solution('DBQ-04').replace('i~qty','qty'),'field',empty);
  reject('DBQ-04',solution('DBQ-04').replace('i~qty','i~constructor'),'field',empty);
  reject('DBQ-04',solution('DBQ-04').replace('i~qty','missing~qty'),'field',empty);
  reject('DBQ-04',solution('DBQ-04').replace('i~order_id = o~order_id','o~order_id = o~order_id'),'expected');
  reject('DBQ-01',solution('DBQ-01').replace('zcustomers','constructor'),'variable');
  reject('DBQ-01','CLEAR zcustomers. '+solution('DBQ-01'),'variable');
  reject('DBQ-01',solution('DBQ-01').replace('@result','result'),'expected');
  reject('DBQ-01',solution('DBQ-01').replace('ORDER BY customer_id',''),'expected');
  reject('DBQ-02',solution('DBQ-02').replace('@wanted_status','wanted_status'),'expected');
  reject('DBQ-03',solution('DBQ-03')+'\nCOMMIT WORK.','unsupported');
});

test('the SQL row and step budgets also cover fan-out and filtered pairs',()=>{
  const many = Array.from({length:300},(_,i)=>({order_id:i+1,customer_id:1,status:'OPEN',qty:2}));
  const matches = Array.from({length:300},()=>({customer_id:1,customer_name:'A',city:'Oslo'}));
  const fixtures = [{in:{zorders:many,zcustomers:matches},out:[]}];
  reject('DBQ-03',solution('DBQ-03'),'size',fixtures);
  reject('DBQ-03',solution('DBQ-03').replace('ORDER BY',"WHERE o~status = 'VOID' ORDER BY"),'budget',fixtures);
});

test('EML keys, constructor iteration, inline names and field order may vary',()=>{
  pass('EMLX-01',solution('EMLX-01').replace('TicketId = ticket_no','%key-TicketId = ticket_no')
    .replace('TicketId Agent','Agent TicketId').replaceAll('DATA(','FINAL(').replaceAll('lt_tickets','lt_found'));
  pass('EMLX-02',solution('EMLX-02').replace('FIELDS ( TicketId )','ALL FIELDS')
    .replace('CORRESPONDING #( lt_keys )','VALUE #( FOR ls_key IN lt_keys ( TicketId = ls_key-ticketid ) )'));
  pass('EMLX-03',solution('EMLX-03').replaceAll('TicketId = ticket_no','%tky-TicketId = ticket_no')
    .replace('ALL FIELDS','FIELDS ( Agent Priority TicketId )'));
  pass('EMLX-04',solution('EMLX-04').replace('CORRESPONDING #( lt_changes )',
    'VALUE #( FOR ls_change IN lt_changes ( TicketId = ls_change-ticketid Agent = ls_change-agent ) )'));
  pass('EMLX-05',solution('EMLX-05').replace('TicketId Agent Priority','Priority TicketId Agent'));
  pass('EMLX-06',solution('EMLX-06').replace('CORRESPONDING #( lt_keys )',
    'VALUE #( FOR ls_key IN lt_keys ( %key-TicketId = ls_key-ticketid ) )'));
});

test('EML validates operation, entire request, field control and responses even for plausible counts',()=>{
  reject('EMLX-01',solution('EMLX-01').replace('zi_ticket','zi_other'),'expected');
  reject('EMLX-01',solution('EMLX-01').replace('ENTITY Ticket','IN LOCAL MODE ENTITY Ticket'),'expected');
  reject('EMLX-01',solution('EMLX-01').replace('ENTITY Ticket','ENTITY Tickets'),'expected');
  reject('EMLX-01',solution('EMLX-01').replace('ticket_no','ticket_no + 1'),'unexpected');
  reject('EMLX-02',solution('EMLX-02').replace('lines( ls_failed-ticket )','lines( ls_reported-ticket )'));
  reject('EMLX-03',solution('EMLX-03').replace('FIELDS ( Priority )','FIELDS ( Agent Priority )'),'expected');
  reject('EMLX-03',solution('EMLX-03').replace('Priority = new_priority','Priority = 4'),'unexpected');
  reject('EMLX-03',solution('EMLX-03').split('READ ENTITIES')[0],'expected');
  reject('EMLX-04',solution('EMLX-04').replace('UPDATE FIELDS ( Agent )\n    WITH','DELETE FROM'),'expected');
  reject('EMLX-04',solution('EMLX-04').replace('UPDATE FIELDS ( Agent )','UPDATE FIELDS ( TicketId )'),'constant');
  reject('EMLX-04',solution('EMLX-04').replace('CORRESPONDING #( lt_changes )',
    'VALUE #( FOR ls_change IN lt_changes ( TicketId = ls_change-ticketid ) )'),'unexpected');
  reject('EMLX-05',solution('EMLX-05').replace('request_id',"'constant'"),'expected');
  reject('EMLX-05',solution('EMLX-05').replace('Agent    = ls_ticket-agent',"Agent    = 'Other'"),'unexpected');
  reject('EMLX-05',solution('EMLX-05').replace('MAPPED DATA(ls_mapped)',''),'expected');
  reject('EMLX-05',solution('EMLX-05').replace('lines( ls_failed-ticket )','lines( ls_reported-ticket )'));
  reject('EMLX-06',solution('EMLX-06').replace('REPORTED DATA(ls_reported)',''),'expected');
  reject('EMLX-06',solution('EMLX-06').replace('SORT result BY ticketid.',''));
  reject('EMLX-06',solution('EMLX-06')+'\nCOMMIT ENTITIES.','unsupported');
});

test('empty EML batches can return early without skipping nonempty requests',()=>{
  for (const [id,table] of [['EMLX-02','lt_keys'],['EMLX-04','lt_changes'],['EMLX-06','lt_keys']]) {
    const guard = 'IF '+table+' IS INITIAL. RETURN. ENDIF.\n';
    const report = pass(id,guard+solution(id));
    const empty = tasks.get(id).cases.findIndex(c=>c.in[table].length===0);
    assert.ok(report.cases[empty].ok);
    reject(id,guard.replace('IS INITIAL','IS NOT INITIAL')+solution(id),'expected');
  }
});

test('a rejected priority leaves the previous image intact and a warning permits readback',()=>{
  const reference = solution('EMLX-03');
  const guard = 'IF ls_failed-ticket IS NOT INITIAL.\n  RETURN.\nENDIF.';
  const unguarded = reference.replace(guard,'');
  const checksMessages = reference.replace('ls_failed-ticket','ls_reported-ticket');
  const cases = tasks.get('EMLX-03').cases;
  const rejected = cases.findIndex(c=>c.in.new_priority>4);
  const warning = cases.findIndex(c=>c.in.zi_ticket.some(row=>row.ticketid===c.in.ticket_no && !row.agent));
  const previous = cases[rejected].in.zi_ticket.find(row=>row.ticketid===cases[rejected].in.ticket_no);
  assert.ok(previous && previous.priority !== cases[rejected].in.new_priority);
  const stale = reject('EMLX-03',unguarded).cases[rejected];
  assert.deepEqual(stale.actual,[previous]);
  assert.equal(stale.ok,false);
  assert.equal(reject('EMLX-03',checksMessages).cases[warning].ok,false);
  pass('EMLX-03',reference.replace(guard,'CHECK ls_failed-ticket IS INITIAL.'));
  const zi_ticket = [{ticketid:71,agent:'Sal',priority:3}];
  pass('EMLX-03',reference,[
    {in:{zi_ticket,ticket_no:71,new_priority:-1},out:[]},
    {in:{zi_ticket,ticket_no:71,new_priority:4},out:[{ticketid:71,agent:'Sal',priority:4}]}
  ]);
});

test('EML reads the same isolated buffer after updating, including explicit zero and missing keys',()=>{
  const zi_ticket = [{ticketid:61,agent:'Sal',priority:3},{ticketid:62,agent:'Sol',priority:4}];
  const fixtures = [
    {in:{zi_ticket,ticket_no:62,new_priority:0},out:[{ticketid:62,agent:'Sol',priority:0}]},
    {in:{zi_ticket,ticket_no:63,new_priority:1},out:[]}
  ];
  pass('EMLX-03',solution('EMLX-03'),fixtures);
  assert.equal(zi_ticket[1].priority,4);
  reject('EMLX-03',solution('EMLX-03').replace('ALL FIELDS','FIELDS ( TicketId Priority )'),'expected',fixtures);
  reject('EMLX-03','CLEAR zi_ticket.\n'+solution('EMLX-03'),'variable',fixtures);
  reject('EMLX-03','DO. ENDDO.\n'+solution('EMLX-03'),'budget',fixtures);
});
