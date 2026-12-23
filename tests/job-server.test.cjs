const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const modules = Promise.all([import('../server/job-matching.mjs'), import('../server/job-service.mjs')]);
const catalog = [
  { id: 'RAP-01', title: 'How does RAP save an order?', title_ru: 'Как RAP сохраняет заказ?', topic: 'RAP', section: 'Transactions', level: 'core' },
  { id: 'ABAP-01', title: 'When do you use hashed internal tables?', title_ru: 'Когда использовать хешированные таблицы?', topic: 'ABAP', section: 'Tables', level: 'core' },
  { id: 'AUTH-01', title: 'How do authorization checks protect data?', title_ru: 'Как проверять полномочия?', topic: 'Security', section: 'Authorization', level: 'core' }
];
const input = { description: 'We require RAP development and transaction handling. Authorization checks are preferred.', count: 5, language: 'en' };
const match = { id: 'RAP-01', requirement_evidence: 'We require RAP development and transaction handling.', relevance_reason: 'Explains the requested RAP transaction behavior.', requirement_type: 'required' };
function request(body = input, extraHeaders = {}) {
  return new Request('https://studio.example/api/prepare-job', { method: 'POST', headers: { Origin: 'https://studio.example', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', ...extraHeaders }, body: typeof body === 'string' ? body : JSON.stringify(body) });
}
function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync(path.join(__dirname, '../server/migrations/0001_job_guard.sql'), 'utf8'));
  return { sqlite, prepare(sql) { return { bind(...args) { return { async first() { return sqlite.prepare(sql).get(...args); }, async run() { return { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }; } }; } }; } };
}
function environment(db, run = async () => ({ response: { matches: [match] } })) {
  return { JOB_PREP_ENABLED: 'true', JOB_RATE_SECRET: 'test-secret-'.repeat(4), JOB_DB: db, AI: { run: async (model, request) => {
    const result = await run(model, request);
    if (Array.isArray(result?.response?.matches)) {
      const evidence = JSON.parse(request.messages[1].content).evidence;
      result.response.matches = result.response.matches.map(({requirement_evidence, requirement_type, ...rest}) => ({selection: `${rest.id}@${evidence.findIndex(item => item[2] === requirement_evidence)}`}));
    }
    return result;
  } } };
}

test('public quota reflects reservations and usage exposes only valid provider token counts', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close());
  const handler = service.createJobHandler(catalog, { log: () => {} });
  const env = environment(db, async () => ({ response: { matches: [match] }, usage: { prompt_tokens: 200, completion_tokens: -3, total_tokens: '240', secret: 'private' } }));
  const get = () => handler(new Request('https://studio.example/api/prepare-job'), env);
  assert.equal((await (await get()).json()).quota.remaining, 50);
  const result = await (await handler(request(), env)).json();
  assert.deepEqual(result.usage, { prompt_tokens: 200 });
  assert.equal(result.quota.remaining, 49); assert.equal(result.quota.used, 1);
  assert.match(result.quota.resetAt, /T00:00:00\.000Z$/);
  assert.equal((await (await get()).json()).quota.remaining, 49);
  env.AI.run = async () => { throw new Error('provider failure'); };
  const failed = await (await handler(request(), env)).json();
  assert.equal(failed.quota.remaining, 48); assert.equal(failed.usage, undefined);
});

test('strict input and output validation rejects coercion, extra fields, invented evidence and duplicate IDs/keys', async () => {
  const [matching] = await modules;
  assert.deepEqual(matching.words('constructor __proto__'), ['constructor', '__proto__']);
  assert.deepEqual(matching.validateInput(input), input);
  for (const invalid of [{ ...input, count: '5' }, { ...input, count: 61 }, { ...input, count: 0 }, { ...input, language: 'de' }, { ...input, description: 'short' }, { ...input, description: 'я'.repeat(6000) }, { ...input, catalog }]) assert.throws(() => matching.validateInput(invalid));
  assert.deepEqual(matching.validateMatches({ matches: [match] }, input, catalog), { matches: [match] });
  for (const invalid of [{ matches: [match, match] }, { matches: [{ ...match, id: 'UNKNOWN' }] }, { matches: [{ ...match, requirement_evidence: 'RAP skills' }] }, { matches: [{ ...match, extra: true }] }, { matches: [], coverage: 1 }]) assert.throws(() => matching.validateMatches(invalid, input, catalog));
  for (const text of ['{"matches":[],"matches":[]}', '{"matches":[{"id":"x","id":"y"}]}', '```json\n{}\n```', '{} trailing', '{"x":NaN}', '{"x":1,}', '{"x":01}']) assert.throws(() => matching.parseStrictJSON(text));
  assert.deepEqual(matching.parseStrictJSON('{"x":"escaped \\" quote","array":[1,true,null]}'), { x: 'escaped " quote', array: [1, true, null] });
});

test('automatic count permits relevant matches beyond ten while bounding schema and complete context', async () => {
  const [matching] = await modules;
  const canonical = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const automatic = {...input, count: null};
  assert.equal(matching.validateInput(automatic).count, null);
  const built = matching.buildInference(canonical, automatic);
  assert.ok(built.candidates.length > 10);
  assert.equal(built.request.max_tokens, 2300);
  assert.equal(built.request.response_format.json_schema.properties.matches.maxItems, Math.min(60, built.candidates.length));
  assert.ok(built.contextUpperBound <= matching.LIMITS.contextTokens);
  const matches = built.candidates.slice(0,12).map(item => ({...match,id:item.id}));
  assert.equal(matching.validateMatches({matches},automatic,built.candidates).matches.length,12);
  assert.throws(()=>matching.validateMatches({matches},{...input,count:5},built.candidates));
});

test('retrieval supports Russian titles and bounds complete prompts conservatively', async () => {
  const [matching] = await modules;
  assert.equal(matching.retrieveCandidates(catalog, 'Нужна проверка полномочий')[0].id, 'AUTH-01');
  assert.deepEqual(matching.retrieveCandidates(catalog, 'We need a chef cooking pastries daily'), []);
  const large = Array.from({ length: 200 }, (_, index) => ({ ...catalog[0], id: `RAP-${index}`, title: `RAP transaction ${'detail '.repeat(100)}` }));
  const built = matching.buildInference(large, input);
  assert.ok(built.candidates.length > 0 && built.candidates.length < 60);
  assert.ok(built.contextUpperBound <= 24000);
  assert.equal(built.request.temperature, 0);
  assert.equal(built.request.stream, false);
  assert.equal(built.request.max_tokens, 2300);
  assert.deepEqual(built.request.response_format.json_schema.properties.matches.items.properties.selection.enum, built.selections);
});

test('preparation plans widen foundations without inventing technologies or employer requirements', async () => {
  const [matching] = await modules;
  const canonical = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const question = id => canonical.find(item => item.id === id);
  assert.equal(matching.preparationSupport(question('ABAP-02'), 'Strong ABAP development expertise.').relationship, 'foundation');
  assert.equal(matching.preparationSupport(question('ABAP-01'), 'Choose standard, sorted and hashed internal tables in ABAP.').relationship, 'direct');
  for (const id of ['OO-15','INTF-03','RAP-01']) assert.equal(matching.preparationSupport(question(id), 'Strong ABAP development expertise.'), null, id);
  assert.equal(matching.preparationSupport(question('RAP-01'), 'RAP is explicitly outside this role.'), null);
  for (const id of ['TEST-03','TEST-04']) assert.equal(matching.preparationSupport(question(id), 'Design, develop, test and deploy logistics solutions.'), null, id);
  assert.equal(matching.preparationSupport(question('OPS-17'), 'Logistics processes are integrated in SAP S/4HANA solutions.'), null);
  assert.equal(matching.preparationSupport(question('OPS-08'), 'Estimate custom development scope and costs.'), null);
  assert.equal(matching.preparationSupport(question('RICEFW-03'), 'Analyze customer logistics requirements.'), null);
  assert.equal(matching.preparationSupport(question('OPS-04'), 'Design, develop, test and deploy logistics solutions.'), null);
  assert.equal(matching.preparationSupport(question('OO-17'), 'Create and review comprehensive solution concepts.'), null);
  assert.equal(matching.preparationSupport(question('OO-17'), 'Strong ABAP development expertise.').relationship, 'foundation');
  const description = 'Required:\nStrong ABAP development expertise, testing and code review.\nNice to have:\nRAP and CDS.';
  const automatic = {description,count:null,language:'en'};
  const built = matching.buildInference(canonical, automatic);
  assert.ok(built.candidates.length > 60);
  const pair = built.selections.find(pair => pair.startsWith('ABAP-02@'));
  assert.ok(pair);
  const decoded = matching.decodeMatches({matches:[{selection:pair}]}, automatic,built).matches[0];
  assert.equal(decoded.relationship,'foundation');
  assert.equal(decoded.requirement_type,'required');
  assert.equal(decoded.requirement_evidence,'Strong ABAP development expertise, testing and code review.');
  const optional = built.selections.filter(pair=>pair.startsWith('RAP-'));
  assert.ok(optional.length > 3);
  assert.ok(optional.every(pair=>built.evidence[Number(pair.split('@')[1])].priority==='preferred'));
  assert.equal(built.request.response_format.json_schema.properties.matches.maxItems,60);
  assert.equal(matching.buildInference(canonical,{...automatic,count:7}).request.response_format.json_schema.properties.matches.maxItems,7);
  const narrow = matching.buildInference(canonical,{description:'Required: choose hashed internal tables.',count:null,language:'en'});
  assert.ok(narrow.candidates.length < 40);
});

test('foundation density favors Core concepts without dropping direct requirements', async () => {
  const [matching] = await modules;
  const candidates = Array.from({length:9},(_,index)=>({...catalog[0],id:`RAP-${index}`,level:index<6?'Applied':'Core'}));
  const evidence = [{text:input.description,priority:'required'}];
  const selections = candidates.map(q=>`${q.id}@0`);
  const inference = {candidates,evidence,selections,relationships:new Map(selections.map(pair=>[pair,'foundation']))};
  const automatic = {...input,count:null};
  const wire = {matches:selections.map(selection=>({selection}))};
  const result = matching.decodeMatches(wire,automatic,inference);
  assert.equal(result.matches.length,6);
  for (const id of ['RAP-6','RAP-7','RAP-8']) assert.ok(result.matches.some(match=>match.id===id));
  inference.relationships = new Map(selections.map(pair=>[pair,'direct']));
  assert.equal(matching.decodeMatches(wire,automatic,inference).matches.length,9);
});

test('long vacancies retain skill coverage without duplicate evidence or metadata', async () => {
  const [matching] = await modules;
  const canonical = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'evals/job-preparation.json'), 'utf8')).find(item => item.name === 'logistics-lead-en');
  const description = fixture.description + '\n' + 'Work with colleagues across international locations and explain decisions clearly. '.repeat(24);
  const built = matching.buildInference(canonical, {description, count:null, language:'en'});
  const ids = new Set(built.candidates.map(item => item.id));
  for (const id of fixture.must_include) assert.ok(ids.has(id), `${id} survives the context bound`);
  assert.ok(built.candidates.length >= 30);
  assert.ok(built.contextUpperBound <= matching.LIMITS.contextTokens);
  const user = JSON.parse(built.request.messages[1].content);
  assert.equal(user.job_description, description);
  assert.ok(user.catalog.every(item => Array.isArray(item) && item.length === 4));
  assert.equal(user.evidence_excerpts, undefined);
  const evidence = built.evidence.map(item => item.text);
  assert.ok(!evidence.includes('Nice to have:'));
  assert.ok(evidence.every(text => description.includes(text)));
});

test('catalog indexing runs once before requests and cached question snapshots stay immutable', async () => {
  const [matching, service] = await modules; let reads = 0;
  const source = [{ ...catalog[0], get title() { reads++; return catalog[0].title; } }];
  service.createJobHandler(source, { log: () => {} });
  const startupReads = reads; assert.ok(startupReads > 0);
  for (let index = 0; index < 20; index++) matching.buildInference(source, input);
  assert.equal(reads, startupReads);
  const first = matching.retrieveCandidates(source, input.description)[0];
  assert.ok(Object.isFrozen(first));
  assert.equal(first.title, catalog[0].title);
});

test('indexed evidence restores exact quotations and derives priority from job scope', async () => {
  const [matching] = await modules;
  const description = 'Required:\nImplement ABAP authorization checks.\nNice to have:\nRAP business objects and CDS.\nWorking style:\nExplain decisions clearly.';
  const input = {description, count:null, language:'en'};
  const built = matching.buildInference(catalog, input);
  const index = built.evidence.findIndex(item => item.text === 'RAP business objects and CDS.');
  const wire = {selection:`RAP-01@${index}`};
  const decoded = matching.decodeMatches({matches:[wire]},input,built).matches[0];
  assert.equal(decoded.requirement_evidence, 'RAP business objects and CDS.');
  assert.equal(decoded.requirement_type, 'preferred');
  assert.equal(decoded.relevance_reason, 'Preparation foundation: Transactions.');
  assert.throws(()=>matching.decodeMatches({matches:[{...wire,relevance_reason:'Invented model answer'}]},input,built));
  assert.equal(matching.evidencePriority(description,'Explain decisions clearly.'),'required');
  for (const evidence_index of [-1, 999, '01', 1.5]) assert.throws(()=>matching.decodeMatches({matches:[{...wire,selection:`RAP-01@${evidence_index}`}]},input,built));
  assert.throws(()=>matching.decodeMatches({matches:[{...wire,selection:'RAP-01@0'}]},input,built));
  assert.throws(()=>matching.decodeMatches({matches:[{...wire,requirement_type:'required'}]},input,built));
  assert.equal(matching.decodeMatches({matches:[wire,wire]},input,built).matches.length,1);
});

test('logistics and general development cannot authorize unrelated technology evidence pairs', async () => {
  const [matching] = await modules;
  const canonical = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const description = 'Required:\nAnalyze inbound and outbound logistics. Solid understanding of Agile delivery. Strong expertise in ABAP development. Estimate custom development scope.\nNice to have:\nRAP, CDS, OData, BTP and Key User Extensibility.';
  const built = matching.buildInference(canonical,{description,count:null,language:'en'});
  assert.ok(!built.selections.some(item => item.startsWith('INTF-03@')));
  for (const pair of built.selections.filter(item => item.startsWith('OO-08@'))) {
    assert.equal(built.relationships.get(pair), 'foundation');
    assert.match(built.evidence[Number(pair.split('@')[1])].text, /ABAP/);
  }
  assert.ok(!built.selections.some(item => item.startsWith('OO-15@')));
  assert.ok(!built.selections.some(item => item.startsWith('CLOUD-08@')));
  const rap = built.selections.filter(item => item.startsWith('RAP-01@'));
  assert.ok(rap.length > 0);
  assert.ok(rap.every(item => built.evidence[Number(item.split('@')[1])].priority === 'preferred'));
  for (const pair of built.selections.filter(item => /^(RAP|SRAP|CDS|ODATA|BTP|CORE)-/.test(item))) {
    assert.equal(built.evidence[Number(pair.split('@')[1])].priority, 'preferred', pair);
  }
  assert.ok(!canonical.some(q=>q.id.startsWith('STORY-')));
  assert.ok(!built.selections.some(item=>item.startsWith('STORY-')));
  const odata = built.selections.filter(item => item.startsWith('ODATA-01@'));
  assert.ok(odata.length > 0);
  assert.ok(odata.every(item => built.evidence[Number(item.split('@')[1])].text.includes('OData')));
  const support = (id,text)=>matching.evidenceSupport(canonical.find(item=>item.id===id),text);
  assert.equal(support('ABAP-04','Analyze customer requirements in the areas of inbound and outbound logistics.'),0);
  assert.equal(support('OPS-03','Design, develop, test and deploy SAP logistics modules.'),0);
  assert.equal(support('OODEEP-11','Turn complex requirements into scalable solutions while shaping technical direction.'),0);
  assert.equal(support('BASE-04',"Bachelor's degree in Computer Science or a comparable field."),0);
  assert.equal(support('OPS-13','A pragmatic approach balances delivery speed and long-term sustainability.'),0);
  assert.equal(support('SQL-09','Support continuous improvement of development practices and solution quality.'),0);
});

test('evidence schema offers bounded exact excerpts without rewriting language or punctuation', async () => {
  const [matching] = await modules;
  const description = 'Required: RAP development; diagnose stale ETags.\nPreferred experience\nCDS view entities are useful but not required.\nОбязательно: проверять global и instance authorization в RAP.';
  const built = matching.buildInference(catalog, { ...input, description });
  const evidence = built.evidence.map(item => item.text);
  assert.ok(evidence.includes('Required: RAP development;'));
  assert.ok(evidence.includes('CDS view entities are useful but not required.'));
  assert.ok(evidence.includes('Обязательно: проверять global и instance authorization в RAP.'));
  assert.ok(evidence.every(excerpt => description.includes(excerpt) && excerpt.length <= 300));
  assert.equal(JSON.parse(built.request.messages[1].content).job_description, description);
  assert.equal(JSON.parse(built.request.messages[1].content).evidence_excerpts, undefined);
  assert.ok(!evidence.includes('Required'));
  const long = 'RAP ' + 'long responsibility requiring authorization checks '.repeat(100);
  const choices = matching.evidenceChoices(long, catalog);
  assert.ok(choices.length > 0);
  assert.ok(choices.every(excerpt => long.includes(excerpt) && excerpt.length >= 3 && excerpt.length <= 300));
  assert.ok(choices.reduce((sum, excerpt) => sum + Buffer.byteLength(JSON.stringify(excerpt)), 0) <= 4000);
});

test('feature is disabled without complete server configuration and rejects cross-origin/oversized/invalid requests before inference', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close()); let calls = 0;
  const env = environment(db, async () => { calls++; return { response: { matches: [] } }; }); const handler = service.createJobHandler(catalog);
  assert.equal((await (await handler(request(), {})).json()).error.code, 'disabled');
  for (const req of [request(input, { Origin: 'https://attacker.example' }), request('x'.repeat(17000)), request('{"description":"bad json"'), request(input, { 'Content-Type': 'text/plain' })]) assert.equal((await (await handler(req, env)).json()).error.code, 'invalid_input');
  assert.equal(calls, 0);
  assert.equal((await handler(request(), env)).headers.get('Cache-Control'), 'no-store');
  assert.equal(calls, 1);
  const rows = db.sqlite.prepare('SELECT * FROM job_requests').all();
  assert.equal(rows.length, 1); assert.equal(rows[0].client_hash.length, 64); assert.equal(rows[0].lease_until, 0);
  assert.ok(!JSON.stringify(rows).includes('192.0.2.1')); assert.ok(!JSON.stringify(rows).includes(input.description));
});

test('invalid requests spend no database quota and every response has restrictive headers', async () => {
  const [, service] = await modules; let databaseCalls = 0;
  const db = { prepare() { databaseCalls++; throw new Error('Database must not be touched'); } };
  const env = environment(db, async () => { throw new Error('AI must not be called'); });
  const handler = service.createJobHandler(catalog, { log: () => {} });
  const cases = [
    [request(input, { Origin: 'https://attacker.example' }), 400],
    [request(input, { 'Sec-Fetch-Site': 'cross-site' }), 400],
    [request('x'.repeat(17000)), 400],
    [request('{"description":"broken'), 400],
    [request(input, { 'Content-Type': 'text/plain' }), 400],
    [new Request('https://studio.example/api/prepare-job', { method: 'OPTIONS' }), 405]
  ];
  for (const [req, status] of cases) {
    const result = await handler(req, env);
    assert.equal(result.status, status);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.equal(result.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(result.headers.get('Referrer-Policy'), 'no-referrer');
    assert.equal(result.headers.get('Cross-Origin-Resource-Policy'), 'same-origin');
    assert.equal(result.headers.get('X-Frame-Options'), 'DENY');
    assert.match(result.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
    assert.equal(result.headers.get('Access-Control-Allow-Origin'), null);
  }
  assert.equal(databaseCalls, 0);
});

test('foreign browser origins and a blank secret cannot reach the database or model', async () => {
  const [, service] = await modules;
  const handler = service.createJobHandler(catalog, { log() {} });
  let calls = 0;
  const env = environment({ prepare() { calls++; } }, async () => { calls++; });
  const url = 'https://studio.example/api/prepare-job';
  for (const headers of [{ Origin: 'https://external.example' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await handler(new Request(url, { headers }), env)).status, 400);
  }
  assert.equal((await handler(request(), { ...env, JOB_RATE_SECRET: ' '.repeat(64) })).status, 503);
  assert.equal(calls, 0);
});

test('rolling client cap protects shared slots across midnight and expires independently', async t => {
  const [, service] = await modules;
  const db = database();
  t.after(() => db.sqlite.close());
  const start = Date.UTC(2026, 11, 23, 23, 59);
  let clock = start, calls = 0;
  const handler = service.createJobHandler(catalog, { now: () => clock, log() {} });
  const env = environment(db, async () => { calls++; return { response: { matches: [] } }; });
  for (let i = 0; i < 6; i++) {
    assert.equal((await handler(request(), env)).status, 200);
    clock += 15000;
  }
  const blocked = await handler(request(), env);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('Retry-After'), new Date(start + 600000).toUTCString());
  const body = await blocked.json();
  assert.equal(body.error.code, 'rate_limited');
  assert.equal(body.quota.used, 2);
  assert.equal(calls, 6);
  assert.equal((await handler(request(input, { 'CF-Connecting-IP': '192.0.2.2' }), env)).status, 200);
  clock = start + 600000;
  assert.equal((await handler(request(), env)).status, 200);
  assert.equal((await handler(request(), env)).status, 429);
  assert.equal(calls, 8);
});

test('provider errors never expose secrets or job descriptions in responses and logs', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close());
  const secretMarker = 'synthetic-provider-secret-for-leak-test'; const logs = [];
  const handler = service.createJobHandler(catalog, { log: entry => logs.push(entry) });
  const env = environment(db, async () => { throw new Error(`${secretMarker}: ${input.description}`); });
  const result = await handler(request(), env);
  assert.equal(result.status, 503);
  const output = await result.text();
  assert.deepEqual(JSON.parse(output).error, { code: 'unavailable' });
  for (const captured of [output, JSON.stringify(logs)]) {
    assert.ok(!captured.includes(secretMarker));
    assert.ok(!captured.includes(input.description));
    assert.ok(!captured.includes(env.JOB_RATE_SECRET));
    assert.ok(!captured.includes('192.0.2.1'));
  }
});

test('retrieval preserves a short separate requirement alongside a dense topic', async () => {
  const [matching] = await modules;
  const canonical = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const description = 'Обязательно: разработка RAP business objects, EML READ ENTITIES и MODIFY ENTITIES. Нужен опыт обработки FAILED и REPORTED. Желательно: использование ABAP Unit.';
  const built = matching.buildInference(canonical, { description, count: 3, language: 'ru' });
  const ids = new Set(built.candidates.map(item => item.id));
  for (const id of ['RAP-07', 'RAP-08', 'TEST-01']) assert.ok(ids.has(id), `${id} is available to the model`);
  assert.ok(built.candidates.length <= 96);
  assert.ok(built.contextUpperBound <= matching.LIMITS.contextTokens);
});

test('concurrent duplicate requests consume only one reservation and one model call', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close()); let calls = 0; let release;
  const env = environment(db, () => { calls++; return new Promise(resolve => { release = resolve; }); }); const handler = service.createJobHandler(catalog);
  const first = handler(request(), env);
  while (!release) await new Promise(resolve => setImmediate(resolve));
  const second = await handler(request(), env);
  assert.equal((await second.json()).error.code, 'busy'); assert.equal(calls, 1);
  release({ response: { matches: [match] } }); assert.equal((await first).status, 200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS total FROM job_requests').get().total, 1);
});

test('atomic SQLite guard keeps the daily cap but allows more than three sequential client requests', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close()); let calls = 0;
  const handler = service.createJobHandler(catalog); const env = environment(db, async () => { calls++; return { response: { matches: [] } }; });
  for (let index = 0; index < 4; index++) assert.equal((await handler(request(), env)).status, 200);
  const results = await Promise.all(Array.from({ length: 60 }, (_, index) => handler(request(input, { 'CF-Connecting-IP': `192.0.2.${index + 10}` }), env)));
  assert.equal(results.filter(result => result.status === 200).length, 46); assert.equal(calls, 50);
  const status = await handler(new Request('https://studio.example/api/prepare-job'), env);
  const body = await status.json(); assert.equal(body.error.code, 'daily_limit'); assert.match(body.error.retryAt, /T00:00:00\.000Z$/);
});

test('configured caps stay bounded and increasing the cap preserves attempts already spent', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close());
  const handler = service.createJobHandler(catalog, { log: () => {} }); const env = environment(db);
  env.JOB_DAILY_LIMIT = '1';
  assert.equal((await handler(request(), env)).status, 200);
  assert.equal((await handler(request(), env)).status, 429);
  env.JOB_DAILY_LIMIT = '50';
  const result = await (await handler(request(), env)).json();
  assert.equal(result.quota.used, 2); assert.equal(result.quota.remaining, 48);
  env.JOB_DAILY_LIMIT = '999';
  assert.equal((await (await handler(new Request('https://studio.example/api/prepare-job'), env)).json()).quota.limit, 50);
});

test('provider daily exhaustion opens shared circuit; capacity and invalid output remain distinct', async t => {
  const [, service] = await modules;
  for (const [provider, expected] of [
    [async () => { throw Object.assign(new Error('Account limited'), { code: 3036 }); }, 'daily_limit'],
    [async () => { throw Object.assign(new Error('Capacity'), { code: 3040 }); }, 'unavailable'],
    [async () => ({ response: '```json\n{"matches":[]}\n```' }), 'invalid_output'],
    [async () => ({ response: { matches: [{ ...match, requirement_evidence: 'Invented requirement' }] } }), 'invalid_output']
  ]) {
    const db = database(); t.after(() => db.sqlite.close()); let calls = 0;
    const handler = service.createJobHandler(catalog); const env = environment(db, async () => { calls++; return provider(); });
    assert.equal((await (await handler(request(), env)).json()).error.code, expected);
    if (expected === 'daily_limit') { assert.equal((await (await handler(request(input, { 'CF-Connecting-IP': '192.0.2.99' }), env)).json()).error.code, 'daily_limit'); assert.equal(calls, 1); }
    assert.equal(db.sqlite.prepare('SELECT lease_until FROM job_requests').get().lease_until, 0);
  }
});

test('local timeout keeps bounded lease and reservation while provider may still run', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close());
  const handler = service.createJobHandler(catalog, { timeoutMs: 5 }); const env = environment(db, () => new Promise(() => {}));
  assert.equal((await (await handler(request(), env)).json()).error.code, 'timeout');
  assert.ok(db.sqlite.prepare('SELECT lease_until FROM job_requests').get().lease_until > Date.now());
  assert.equal((await (await handler(request(), env)).json()).error.code, 'busy');
});

test('inflight lease survives the UTC daily reset without imposing an hourly client limit', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close());
  let time = Date.parse('2026-10-13T23:59:58Z'); let release;
  const handler = service.createJobHandler(catalog, { now: () => time, log: () => {} });
  const env = environment(db, () => new Promise(resolve => { release = resolve; }));
  const first = handler(request(), env);
  while (!release) await new Promise(resolve => setImmediate(resolve));
  time += 3000;
  assert.equal((await (await handler(request(), env)).json()).error.code, 'busy');
  release({ response: { matches: [] } }); await first;
  env.AI.run = async () => ({ response: { matches: [] } });
  for (let index = 0; index < 2; index++) assert.equal((await handler(request(), env)).status, 200);
  assert.equal((await handler(request(), env)).status, 200);
});

test('body deadline is bounded and operational telemetry excludes private content and provider details', async t => {
  const [, service] = await modules; const db = database(); t.after(() => db.sqlite.close()); const logs = [];
  const handler = service.createJobHandler(catalog, { bodyTimeoutMs: 5, log: entry => logs.push(entry) });
  const env = environment(db, async () => ({ response: { matches: [match] }, usage: { total_tokens: 500, prompt_tokens: 400, completion_tokens: 100, secret: input.description } }));
  const slow = new Request('https://studio.example/api/prepare-job', { method: 'POST', duplex: 'half', headers: { Origin: 'https://studio.example', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' }, body: new ReadableStream({ start() {} }) });
  assert.equal((await (await handler(slow, env)).json()).error.code, 'timeout');
  assert.equal((await handler(request(), env)).status, 200);
  assert.equal(logs[1].matchCount, 1); assert.equal(logs[1].usage.total_tokens, 500);
  for (const privateValue of [input.description, '192.0.2.1', env.JOB_RATE_SECRET, match.relevance_reason]) assert.ok(!JSON.stringify(logs).includes(privateValue));
  assert.deepEqual(Object.keys(logs[1]).sort(), ['candidateCount', 'event', 'latencyMs', 'matchCount', 'status', 'usage']);
});

test('vacancy retrieval keeps Fiori, OData vs RFC and architecture scenarios available', async () => {
  const [matching] = await modules;
  const bank = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/catalog.json'), 'utf8'));
  const picks = description => new Set(matching.buildInference(bank, {
    description, language: 'en', count: null
  }).candidates.map(q => q.id));
  const ui = picks('SAP Fiori SAPUI5 MVC in an ABAP project. OData and RFC are required.');
  for (const id of ['FIORI-01', 'FIORI-08', 'ODATA-13', 'RFC-03']) assert.ok(ui.has(id), id);
  const design = picks('SAP Architect. Define RTO and RPO. Own S/4HANA migration, resilience and cutover.');
  assert.ok(design.has('ARCH-12'));
});
