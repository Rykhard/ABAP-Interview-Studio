const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const simulator = require('../src/coding/abap-simulator.js');

const exercises = fs.readdirSync('content/coding').filter(file=>file.endsWith('.json'))
  .flatMap(file=>JSON.parse(fs.readFileSync('content/coding/'+file,'utf8')));
const tasks = new Map(exercises.map(x=>[x.id,x]));
const run = (id,source) => simulator.check(tasks.get(id),source);
function pass(id,source) {
  const report=run(id,source);
  assert.equal(report.passed,report.total,id+' '+JSON.stringify(report.error || report.cases.filter(c=>!c.ok).slice(0,2)));
}
function unit(source,out,output='i',extra={}) {
  const {input={},...rest}=extra;
  const report=simulator.check({inputs:{},output,cases:[{in:input,out}],...rest},source);
  assert.equal(report.passed,1,source+' '+JSON.stringify(report.error || report.cases));
}
function error(id,source,code) {
  const report=run(id,source);
  assert.equal(report.passed,0);
  assert.equal((report.error || report.cases[0].error)?.code,code,JSON.stringify(report.error || report.cases[0]));
}

test('every reviewed solution passes, fixtures stay immutable and constant results cannot earn a pass',()=>{
  assert.equal(tasks.size,exercises.length);
  assert.ok(tasks.size>=100);
  const snapshot=JSON.stringify(exercises);
  let count=0;
  for (const task of exercises) {
    pass(task.id,task.solution);
    assert.ok(run(task.id,'CLEAR result.').passed < task.cases.length,task.id);
    assert.ok(task.cases.length>=5);
    count+=task.cases.length;
  }
  assert.ok(count>=975);
  assert.equal(JSON.stringify(exercises),snapshot);
});

test('different algorithms, casing, comments and classic chains all work',()=>{
  pass('TAB-01',`* comment
DATA: counter TYPE i, code TYPE string.
loop at lt_codes into code.
  ADD 1 TO counter. " keep the first duplicate
  CHECK code = wanted.
  result = counter.
  EXIT.
ENDLOOP.`);
  pass('TAB-01',`READ TABLE lt_codes WITH KEY table_line = wanted TRANSPORTING NO FIELDS.
IF sy-subrc = 0.
  result = sy-tabix.
ENDIF.`);
  pass('TAB-01',`LOOP AT lt_codes TRANSPORTING NO FIELDS WHERE table_line = wanted.
  result = sy-tabix.
  RETURN.
ENDLOOP.`);
  pass('AGG-01',`LOOP AT lt_postings INTO DATA(amount).
  result += amount.
ENDLOOP.`);
  pass('AGG-01','result = REDUCE #( INIT total = 0 FOR entry IN lt_postings NEXT total = total + entry ).');
  pass('BIZ-01',`result = nmin( val1 = requested_qty
  val2 = nmax( val1 = 0 val2 = on_hand - reserved_qty - safety_qty ) ).`);
});

test('optional and default row lookups preserve a valid zero and support structures',()=>{
  pass('TAB-02',`result = fallback.
CHECK from_end BETWEEN 1 AND lines( lt_readings ).
result = VALUE #( lt_readings[ lines( lt_readings ) - from_end + 1 ] DEFAULT fallback ).`);
  unit('result = VALUE #( lt_list[ 3 ] DEFAULT 77 ).',77,'i',{inputs:{lt_list:'i[]'},input:{lt_list:[2]}});
  unit('result = VALUE i( lt_list[ 1 ] OPTIONAL ).',0,'i',{inputs:{lt_list:'i[]'},input:{lt_list:[]}});
  pass('ROW-01',`ASSIGN lt_stock[ plant = wanted_plant sku = wanted_sku ] TO FIELD-SYMBOL(<ls_stock>).
IF sy-subrc = 0.
  result = VALUE #( found = abap_true qty = <ls_stock>-qty ).
ENDIF.`);
  pass('ROW-01',`DATA(ls_stock) = VALUE ty_stock( lt_stock[ plant = wanted_plant sku = wanted_sku ] OPTIONAL ).
result-found = xsdbool( line_exists( lt_stock[ plant = wanted_plant sku = wanted_sku ] ) ).
result-qty = ls_stock-qty.`);
});

test('iteration, table ranges, indexes and filters agree with explicit loops',()=>{
  pass('ROW-02',`result = VALUE #( FOR ls_order IN lt_orders
  WHERE ( status = 'OPEN' AND blocked = abap_false AND qty >= min_qty )
  ( ls_order-id ) ).`);
  pass('TAB-03',`DATA(first_row) = nmax( val1 = first_pos val2 = 1 ).
DATA(last_row) = nmin( val1 = last_pos val2 = lines( lt_stops ) ).
CHECK last_row >= first_row.
result = VALUE #( FOR stop IN lt_stops FROM first_row TO last_row ( stop ) ).`);
  unit('result = VALUE #( FOR number IN lt_list INDEX INTO pos ( number * pos ) ).',
    [4,10,18],'i[]',{inputs:{lt_list:'i[]'},input:{lt_list:[4,5,6]}});
  unit('result = VALUE #( ( 1 ) ). result = VALUE #( BASE result ( 3 ) ).',[1,3],'i[]');
});

test('unexecuted loops still declare their inline targets',()=>{
  unit(`DATA lt_numbers TYPE TABLE OF i WITH EMPTY KEY.
LOOP AT lt_numbers INTO DATA(number).
  EXIT.
ENDLOOP.
result = number.`,0);
  unit(`IF 1 = 2.
  DATA(index) = 4.
ENDIF.
result = index.`,0);
  unit(`DATA lt_numbers TYPE TABLE OF i WITH EMPTY KEY.
IF 1 = 2.
  READ TABLE lt_numbers INDEX 1 ASSIGNING FIELD-SYMBOL(<number>).
ENDIF.
IF <number> IS NOT ASSIGNED.
  result = 1.
ENDIF.`,1);
});

test('empty, default, explicit and hashed keys keep distinct semantics',()=>{
  const empty=`result = VALUE #( ( 2 ) ( 2 ) ( 1 ) ).
SORT result.
DELETE ADJACENT DUPLICATES FROM result.`;
  unit(empty,[2,2,1],'i[]');
  unit(empty+' DELETE ADJACENT DUPLICATES FROM result COMPARING ALL FIELDS.',[2,1],'i[]');
  pass('TAB-05',`DATA lt_valid TYPE TABLE OF i WITH DEFAULT KEY.
lt_valid = lt_ids.
DELETE lt_valid WHERE table_line <= 0.
SORT lt_valid.
DELETE ADJACENT DUPLICATES FROM lt_valid.
result = lt_valid.`);
  unit(`DATA lt_hash TYPE HASHED TABLE OF i WITH UNIQUE KEY table_line.
INSERT 9 INTO TABLE lt_hash.
INSERT 9 INTO TABLE lt_hash.
IF sy-subrc = 4.
  result = line_index( lt_hash[ table_line = 9 ] ).
ENDIF.`,-1);
  unit(`DATA lt_hash TYPE HASHED TABLE OF i WITH UNIQUE KEY table_line.
INSERT 9 INTO TABLE lt_hash.
CLEAR lt_hash.
result = line_index( lt_hash[ table_line = 9 ] ).`,0);
  error('TAB-01',`DATA lt_hash TYPE HASHED TABLE OF i WITH UNIQUE KEY table_line.
INSERT 9 INTO TABLE lt_hash ASSIGNING FIELD-SYMBOL(<number>).
<number> = 8.`,'constant');
});

test('text offsets, whitespace and quotation marks survive evaluation',()=>{
  pass('TXT-06',`CHECK start_col > 0 AND width > 0 AND start_col <= strlen( record_text ).
DATA(off) = start_col - 1.
DATA(len) = nmin( val1 = width val2 = strlen( record_text ) - off ).
result = record_text+off(len).`);
  unit("DATA(word) = 'ABC'. result = word(2) && word+2.",'ABC','string');
  unit("DATA(word) = 'ABC'. result = word+1(*).",'BC','string');
  unit("result = 'it''s' && | { 2 + 3 } |.", "it's 5 ",'string');
  for (const id of ['TXT-03','TXT-06','TXT-14','TXT-15']) {
    const task=tasks.get(id);
    const draft=id==='TXT-15' ? task.solution+'\nCONDENSE result.' :
      'CONDENSE '+Object.keys(task.inputs)[0]+'.\n'+task.solution;
    const report=run(id,draft);
    assert.ok(report.passed<report.total,id);
  }
  const changed=run('TXT-09','CONDENSE target_code.\n'+tasks.get('TXT-09').solution);
  assert.ok(changed.passed<changed.total);
});

test('ordering and boundary checks distinguish subtly incorrect programs',()=>{
  const stable=exercises.filter(t=>/\bSORT .* STABLE\b/.test(t.solution));
  assert.ok(stable.length>=4);
  for (const task of stable) {
    const mutated=run(task.id,task.solution.replaceAll(' STABLE',''));
    assert.ok(mutated.cases.some(test=>test.error?.code==='unstable'),task.id);
  }
  const repeated=run('TAB-01','result = 2.');
  assert.equal(repeated.cases[0].ok,true);
  assert.ok(repeated.passed<repeated.total);
  unit(`DATA lt_values TYPE TABLE OF i WITH EMPTY KEY.
lt_values = VALUE #( ( 2 ) ( 3 ) ).
READ TABLE lt_values WITH KEY table_line = 4 TRANSPORTING NO FIELDS BINARY SEARCH.
result = sy-subrc * 10 + sy-tabix.`,83);
  unit('result = -7 MOD 3.',2);
  unit('result = -7 DIV 3.',-3);
});

test('syntax failures include actionable lines, and unsupported operations do not run',()=>{
  const bad=run('TAB-01','" Only a fragment\nresult = 1');
  assert.equal(bad.error.line,2);
  assert.equal(bad.error.code,'period');
  error('TAB-01','IF 1 = 2. result = 1.','expected');
  error('TAB-01','" No instructions','empty');
  error('TAB-01','DATA(a) = 2. DATA(a) = 3.','duplicate');
  error('TAB-01','DATA result TYPE i.','duplicate');
  error('TAB-01','DATA wanted TYPE string.','duplicate');
  error('TAB-01','CONTINUE.','unexpected');
  error('TAB-01','SELECT * FROM table INTO TABLE lt_codes.','unsupported');
  error('TAB-01','WRITE: / wanted.','unsupported');
  error('TAB-01','result = never_declared.','variable');
  error('TAB-01',"result = 'unterminated.",'quote');
  error('TAB-01','result = 1 / 0.','zero');
  error('TAB-01','result = 2147483647 + 1.','overflow');
  error('TXT-06','result = record_text+500(2).','bounds');
  error('TAB-01','FINAL(a) = 2. a += 1.','constant');
});

test('bounded execution stops nonterminating and oversized drafts',()=>{
  error('BIZ-01','DO. ENDDO.','budget');
  error('BIZ-01','WHILE abap_true = abap_true. ENDWHILE.','budget');
  error('BIZ-01','IF abap_true = abap_true. '.repeat(60)+'ENDIF. '.repeat(60),'nesting');
  error('TAB-01',' '.repeat(12001),'size');
  error('TXT-06',"result = repeat( val = 'x' occ = 99999 ).",'size');
  error('TAB-05','DO 1025 TIMES. APPEND 1 TO result. ENDDO.','size');
});
