// The client applies this contract before an explicit device import. The server always checks again.
export function accountSchema(catalog) {
  const known = Object.fromEntries(Object.entries(catalog).map(([field, ids]) => [field, new Set(ids)]));
  const unique = values => new Set(values).size === values.length;
  const oneOf = (...choices) => value => choices.includes(value);
  const boolean = value => typeof value === 'boolean';
  const isId = group => value => known[group].has(value);
  const question = isId('questions');
  const exercise = isId('exercises');
  const object = row => !!row && typeof row === 'object' && !Array.isArray(row);
  const keys = (row, fields) => object(row) && Object.keys(row).length === fields.length &&
    fields.every(key => Object.hasOwn(row, key));
  const revision = n => Number.isSafeInteger(n) && n >= 0;
  const list = (value, allowed, max, min = 0) => Array.isArray(value) && value.length >= min &&
    value.length <= max && value.every(allowed) && unique(value);
  const questions = value => list(value, question, 60, 1);
  const topics = value => list(value, isId('topics'), known.topics.size);
  const dictionary = (values, id, valid) => object(values) &&
    Object.entries(values).every(([key, value]) => id(key) && valid(value));
  const readings = oneOf('calm', 'developer');
  const level = oneOf('Core', 'Applied', 'Advanced', 'all');
  const role = oneOf('junior', 'middle', 'senior', 'architect');
  const profile = oneOf('general', 'classic', 'cloud', 'integration', 'fiori', 'modernization');
  const label = (value, max = 60) => typeof value === 'string' && value.trim().length > 0 &&
    value.length <= max && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value);

  function namedLists(rows, check) {
    return Array.isArray(rows) && rows.length <= 50 && rows.every(item => object(item) &&
      label(item.name) && !/[<>\p{Cf}]/u.test(item.name) && check(item)) &&
      unique(rows.map(item => item.name.toLowerCase()));
  }

  function collections(value) {
    if (!keys(value, ['version', 'collections']) || value.version !== 1) return false;
    const rows = value.collections;
    return Array.isArray(rows) && rows.length <= 50 && rows.every(row =>
      keys(row, ['id', 'title', 'createdAt', 'questionIds']) && typeof row.id === 'string' &&
      /^[\w-]{1,80}$/.test(row.id) && label(row.title, 80) && questions(row.questionIds) &&
      typeof row.createdAt === 'string' && (row.createdAt === '' ||
        /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(row.createdAt))) && unique(rows.map(row => row.id));
  }

  const types = {
    language: oneOf('en', 'ru'),
    order: oneOf('subject', 'count', 'title'),
    theme: oneOf('light', 'dark', 'system'),
    answerView: oneOf('questions', 'summary', 'answers'),
    reading: v => keys(v, ['size', 'layout', 'focus', 'format']) &&
      oneOf('17', '19', '21')(v.size) && oneOf('workspace', 'balanced')(v.layout) &&
      boolean(v.focus) && readings(v.format),
    learning: v => keys(v, ['level', 'sort']) && level(v.level) && oneOf('id', 'recommended')(v.sort),
    lastQuestion: question,
    bookmarks: v => list(v, question, known.questions.size),
    visited: v => list(v, question, known.questions.size),
    progress: v => dictionary(v, question, boolean),
    ratings: v => dictionary(v, question, oneOf(0, 1, 2, 3)),
    views: v => dictionary(v, question, oneOf('calm', 'developer', 'guided')),
    quiz: v => keys(v, ['mastered', 'attempts']) && list(v.mastered, isId('quizzes'), known.quizzes.size) &&
      dictionary(v.attempts, isId('quizzes'), a => keys(a, ['tries', 'correct', 'lastCorrect']) &&
        revision(a.tries) && revision(a.correct) && a.correct <= a.tries && boolean(a.lastCorrect)),
    coding: v => Array.isArray(v) && v.length <= known.exercises.size && v.every(row =>
      Array.isArray(row) && row.length === 2 && exercise(row[0]) &&
      oneOf('seen', 'pass', 'reviewed')(row[1])) && unique(v.map(([key]) => key)),
    collections,
    rapid: v => namedLists(v, row => keys(row, ['name', 'ids']) && list(row.ids, isId('rapid'), known.rapid.size, 1)),
    templates: v => namedLists(v, row => keys(row, ['name', 'role', 'profile', 'topics', 'ids', 'exercise']) &&
      role(row.role) && profile(row.profile) && topics(row.topics) && list(row.ids, question, 20, 1) &&
      (row.exercise === '' || exercise(row.exercise))),
    plan: v => keys(v, ['topics', 'role', 'count']) && topics(v.topics) && role(v.role) && oneOf(5, 10, 15, 20)(v.count)
  };

  function validData(data) {
    return object(data) && Object.entries(data).every(([key, value]) =>
      Object.hasOwn(types, key) && types[key](value));
  }

  return { exercise, object, keys, revision, validData };
}
