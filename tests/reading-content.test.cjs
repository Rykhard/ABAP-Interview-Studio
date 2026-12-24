const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const technicalText = require('../src/shared/technical-text.js');
const {searchTokens} = require('../src/shared/search-terms.js');

function plain(markup) {
  const body = markup.replace(/<\/?(?:code|b)(?: class="(?:term|concept)")?>/gu, '');
  assert.doesNotMatch(body, /[<>]/, 'all content passes through the text encoder');
  return body.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"').replaceAll('&amp;', '&');
}

test('technical typography preserves punctuation and never turns text into executable HTML', () => {
  for (const token of ['@Consumption.valueHelpDefinition', 'additionalBinding', '#FILTER', 'IS NULL',
    'ENHANCEMENT-POINT', 'ENHANCEMENT-SECTION', 'CALL CUSTOMER-FUNCTION', 'GET BADI', 'CALL BADI',
    'CL_EXITHANDLER=>GET_INSTANCE', 'READ ENTITIES', '%cid_ref', '$expand', 'requestContexts', 'binding.requestContexts', 'model.read', 'line_exists',
    'save_modified', 'get_global_authorizations', 'RAISE ENTITY EVENT', 'use side effects', 'on modify', 'cl_abap_typedescr=>describe_by_data', 'UPDATE',
    'UI.OperationGroupingType/ChangeSet', 'sap.ui.model.type.Integer', 'CX_BADI_MULTIPLY_IMPLEMENTED']) {
    const input = 'Проверьте «' + token + '».';
    const result = technicalText(input);
    assert.ok(result.includes('<code class="term">' + token.replaceAll('>', '&gt;') + '</code>'), token);
    assert.equal(plain(result), input);
  }
  for (const text of ['<ls_item> & <script>throw 1</script>', '"><img src=x onerror=alert(1)>',
    'X@Y.com 45% of it. A regular word & a quote " \' ', 'fooRAPbar']) {
    assert.equal(plain(technicalText(text)), text);
  }
  assert.equal(technicalText('Please select one item.'), 'Please select one item.');
  assert.equal(technicalText('fooRAPbar'), 'fooRAPbar');
});

test('both complete libraries preserve every character in the reading fields', () => {
  for (const lang of ['en', 'ru']) {
    const dir = 'content/' + lang + '/questions/';
    const questions = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
      .flatMap(file => JSON.parse(fs.readFileSync(dir + file, 'utf8')).questions);
    let highlighted = 0;
    for (const q of questions) {
      for (const value of [q.question, q.answer, q.detail, q.pitfall, ...q.references.map(r => r.note),
        ...(q.followups || []), ...(q.signals || []), ...(q.evidence ? [q.evidence] : [])]) {
        assert.equal(plain(technicalText(value)), value, lang + ' ' + q.id);
      }
      if ([q.question,q.answer].some(x => technicalText(x).includes('class="'))) highlighted++;
    }
    assert.ok(highlighted >= questions.length * .9, lang + ' technical coverage');
  }
});

test('source table restores every link and listing without cross-language mutations', () => {
  const html = fs.readFileSync('public/START_HERE.html', 'utf8');
  const blocks = new Map([...html.matchAll(/<script id="([^"]*)" type="application\/json">([\s\S]*?)<\/script>/g)]
    .map(m => [m[1], {textContent:m[2]}]));
  const context = vm.createContext({document: {getElementById: key => blocks.get(key)}});
  vm.runInContext(fs.readFileSync('src/library/studio-data.js', 'utf8'), context);
  const assets = context.readStudioData('shared-data');
  assert.equal(new Set(assets.urls).size, assets.urls.length);
  assert.ok(assets.urls.every(url => /^https:\/\//.test(url)));
  const ru = context.readStudioData('ru-data');
  for (const [section, key] of [['questions','study-data'],['examples','code-data'],['lessons','lesson-data']]) {
    const records = context.readStudioData(key);
    for (const lang of ['en','ru']) {
      const byId = new Map((lang==='en'?records:ru[key]).map(row => [row.id, row]));
      const dir = 'content/' + lang + '/' + section + '/';
      const source = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
        .flatMap(file => JSON.parse(fs.readFileSync(dir + file,'utf8').replace(/^\uFEFF/,'')));
      assert.equal(source.length, byId.size, lang + ' ' + key);
      for (const row of source) {
        const restored = byId.get(row.id);
        assert.ok(restored, row.id);
        assert.deepEqual(JSON.parse(JSON.stringify(restored)), row, lang + ' ' + row.id);
      }
    }
  }
});

test('transliterated enhancements match without merging technical terms', () => {
  assert.deepEqual(searchTokens('юзер экзитов'), searchTokens('user exit'));
  assert.deepEqual(searchTokens('кастомер эксит'), searchTokens('customer exit'));
  assert.deepEqual(searchTokens('явные и неявные'), ['explicit','и','implicit']);
  assert.deepEqual(searchTokens('эксплисит имплисит'), ['explicit','implicit']);
  assert.notDeepEqual(searchTokens('RAP'), searchTokens('BAdI'));
  assert.notDeepEqual(searchTokens('CMOD'), searchTokens('SMOD'));
});

test('one application serves both languages and has a translation for each static label', () => {
  const html = fs.readFileSync('public/START_HERE.html', 'utf8');
  assert.equal((html.match(/function renderLessonLibrary\(/g) || []).length, 1);
  const labels = JSON.parse(fs.readFileSync('content/ru/ui.json', 'utf8').replace(/^\uFEFF/, ''));
  const keys = new Set();
  for (const file of fs.readdirSync('src/library').filter(name => name.endsWith('.js'))) {
    const source = fs.readFileSync('src/library/' + file, 'utf8');
    for (const [, single, double] of source.matchAll(/uiLabel\((?:'([^']*)'|"([^"]*)")\)/gu)) {
      keys.add(single || double);
    }
  }
  assert.ok(keys.size > 150);
  for (const key of keys) {
    assert.ok(Object.hasOwn(labels, key) && labels[key].trim(), key);
    assert.doesNotMatch(labels[key], /[<>"'`]/, key);
  }
});

test('each walkthrough opens on the lines that answer its linked question', () => {
  const start = {
    'sql-guard-fae': {'SQL-02': 1, 'SQL-03': 2},
    'abap-hashed-lookup': {'ABAP-02': 1},
    'http-request-response': {'HTTP-06': 1, 'HTTP-05': 2},
    'classic-arfc-callback': {'RFC-07': 1, 'RFC-06': 2},
    'read-unsaved-order': {'RAP-09': 2},
    'validation-failure-and-message': {'ADV-08': 1},
    'draft-and-two-etags': {'SRAP-09': 3},
    'abap-http-client-status': {'BTP-06': 1, 'HTTP-10': 2}
  };
  for (const lang of ['en', 'ru']) {
    const dir = 'content/' + lang + '/examples/';
    const examples = fs.readdirSync(dir).filter(name => name.endsWith('.json'))
      .flatMap(file => JSON.parse(fs.readFileSync(dir + file, 'utf8').replace(/^\uFEFF/, '')));
    assert.equal(new Set(examples.map(e => e.code)).size, examples.length);
    for (const [id, questions] of Object.entries(start)) {
      const row = examples.find(e => e.id === id);
      for (const [question, intended] of Object.entries(questions)) {
        const first = row.highlights.findIndex(s => s.questions?.includes(question));
        assert.equal(first + 1, intended, lang + ' ' + question);
      }
    }
    for (const row of examples) {
      const lines = row.code.split('\n');
      for (const step of row.highlights) {
        assert.ok(step.lines.length && step.lines.every(n => lines[n - 1]?.trim()), row.id);
        for (const key of ['label','explanation']) assert.equal(plain(technicalText(step[key])), step[key]);
      }
    }
  }
});

test('all optional practice text stays intact when technical notation is applied', () => {
  const read = folder => fs.readdirSync(folder).filter(file => file.endsWith('.json'))
    .flatMap(file => JSON.parse(fs.readFileSync(folder + '/' + file, 'utf8').replace(/^\uFEFF/, '')));
  const rapid = read('content/interview');
  assert.equal(rapid.length, 300);
  assert.equal(rapid.filter(item => item.correct).length, 150);
  for (const lang of ['en', 'ru']) {
    const quizzes = read('content/' + lang + '/quiz');
    assert.equal(quizzes.length, 160);
    for (const quiz of quizzes) {
      const fields = [quiz.prompt, ...quiz.options.flatMap(o => [o.text, o.explanation])];
      for (const value of fields) assert.equal(plain(technicalText(value)), value, lang + ' ' + quiz.id);
    }
    for (const item of rapid) {
      const values = item[lang];
      for (const value of [values.question, values.why, values.probe]) {
        assert.equal(plain(technicalText(value)), value, lang + ' ' + item.questionId);
      }
    }
  }
  assert.match(technicalText('DEFAULT FAIL'), /<code class="term">DEFAULT FAIL<\/code>/);
});
