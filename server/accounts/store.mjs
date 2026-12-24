// Parameter order matters. Only a verified session supplies "owner" to this module.
export const bytes = text => new TextEncoder().encode(text).byteLength;
export class AccountError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
export function check(condition, status = 400, code = 'invalid') {
  if (!condition) throw new AccountError(status, code);
}
export async function digest(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

// Fixed windows are shared across isolates. Avoid another write for a denied request.
// The window key (including the IP address, when relevant) is never stored in clear text.
export async function limit(env, group, subject, max, seconds = 60) {
  const now = Math.floor(Date.now() / 1000);
  const window = Math.floor(now / seconds);
  const bucket = await digest([env.BETTER_AUTH_SECRET, group, window, subject].join('|'));
  const accepted = await env.USER_DB.prepare(
    'INSERT INTO request_window(bucket,hits,expires) VALUES(?,1,?) ' +
    'ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits'
  ).bind(bucket, (window + 1) * seconds, max).first();
  check(accepted, 429, 'slow_down');
}

export async function prune(db) {
  // Bound maintenance work, including expired shares that might never be opened again.
  await db.batch([
    db.prepare('DELETE FROM request_window WHERE rowid IN (SELECT rowid FROM request_window WHERE expires<=unixepoch() LIMIT 128)'),
    db.prepare('DELETE FROM shared_list WHERE rowid IN (SELECT rowid FROM shared_list WHERE expires<=unixepoch() LIMIT 32)'),
    db.prepare('DELETE FROM session WHERE rowid IN (SELECT rowid FROM session WHERE expiresAt<? LIMIT 32)').bind(new Date().toISOString()),
  ]);
}

export async function readWorkspace(db, owner) {
  const row = await db.prepare('SELECT revision,data FROM workspace WHERE owner=?').bind(owner).first();
  return row ? { revision: row.revision, data: JSON.parse(row.data) } : { revision: 0, data: {} };
}

export async function updateWorkspace(db, owner, base, data) {
  const body = JSON.stringify(data);
  check(bytes(body) <= 196608, 413, 'large');
  // Do not upsert a missing row from a stale revision.
  const row = base === 0
    ? await db.prepare('INSERT INTO workspace(owner,revision,data,updated) VALUES(?,1,?,unixepoch()) ' +
        'ON CONFLICT(owner) DO NOTHING RETURNING revision').bind(owner, body).first()
    : await db.prepare('UPDATE workspace SET revision=revision+1,data=?,updated=unixepoch() ' +
        'WHERE owner=? AND revision=? RETURNING revision').bind(body, owner, base).first();
  check(row, 409, 'changed');
  return row;
}

export async function getDraft(db, owner, id) {
  return await db.prepare('SELECT revision,source,updated FROM draft WHERE owner=? AND exercise=?')
    .bind(owner, id).first() || { revision: 0 };
}

export async function writeDraft(db, owner, id, revision, source) {
  let row;
  if (source === null) {
    row = await db.prepare('DELETE FROM draft WHERE owner=? AND exercise=? AND revision=? RETURNING 0 AS revision')
      .bind(owner, id, revision).first();
  } else {
    check(typeof source === 'string' && source.trim() && !source.includes('\0'));
    check(bytes(source) <= 12288, 413, 'large');
    // A re-created draft must not reuse a version held by a tab opened before deletion.
    const version = revision === 0 ? crypto.getRandomValues(new Uint32Array(1))[0] + 1 : revision + 1;
    row = revision === 0
      ? await db.prepare('INSERT INTO draft(owner,exercise,source,revision,updated) VALUES(?,?,?,?,unixepoch()) ' +
          'ON CONFLICT(owner,exercise) DO NOTHING RETURNING revision,updated').bind(owner, id, source, version).first()
      : await db.prepare('UPDATE draft SET source=?,revision=?,updated=unixepoch() ' +
          'WHERE owner=? AND exercise=? AND revision=? RETURNING revision,updated').bind(source, version, owner, id, revision).first();
  }
  check(row, 409, 'changed');
  return row;
}

export async function publishList(db, owner, collectionId) {
  const { data } = await readWorkspace(db, owner);
  const collection = data.collections?.collections.find(item => item.id === collectionId);
  check(collection, 404, 'missing');
  const id = crypto.randomUUID();
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
  const record = await db.prepare(
    'INSERT INTO shared_list(id,owner,digest,questions,created,expires) ' +
    'SELECT ?,?,?,?,unixepoch(),unixepoch()+604800 ' +
    'WHERE (SELECT count(*) FROM shared_list WHERE owner=? AND expires>unixepoch())<20 RETURNING id,expires'
  ).bind(id, owner, await digest(token), JSON.stringify(collection.questionIds), owner).first();
  check(record, 409, 'link_limit');
  return { ...record, token };
}

export async function openList(db, token) {
  check(typeof token === 'string' && /^[a-f0-9]{64}$/.test(token), 404, 'missing');
  const row = await db.prepare('SELECT questions,expires FROM shared_list WHERE digest=? AND expires>unixepoch()')
    .bind(await digest(token)).first();
  check(row, 404, 'missing');
  return { questionIds: JSON.parse(row.questions), expires: row.expires };
}

export async function listShares(db, owner) {
  const { results } = await db.prepare('SELECT id,questions,created,expires FROM shared_list ' +
    'WHERE owner=? AND expires>unixepoch() ORDER BY created DESC').bind(owner).all();
  return results.map(({ questions, ...row }) => ({ ...row, questionIds: JSON.parse(questions) }));
}

export async function privateExport(db, user) {
  const owner = user.id;
  const [workspace, links, drafts, accounts] = await Promise.all([
    readWorkspace(db, owner), listShares(db, owner),
    db.prepare('SELECT exercise,source,updated FROM draft WHERE owner=? ORDER BY exercise').bind(owner).all(),
    db.prepare('SELECT providerId,createdAt FROM account WHERE userId=? ORDER BY providerId').bind(owner).all()
  ]);
  return { version: 1, exported: new Date().toISOString(), profile: { name: user.name, email: user.email },
    identities: accounts.results, data: workspace.data, drafts: drafts.results, links };
}
