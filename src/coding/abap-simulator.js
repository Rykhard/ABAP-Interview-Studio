// A bounded interpreter for the documented ABAP exercise subset.
// Input is tokenized as data. There is no host-language evaluation or host API lookup.
const AbapSimulator = (() => {
  'use strict';
  const LIMIT = Object.freeze({source: 12000, tokens: 3200, nesting: 42, rows: 1024, string: 8192, steps: 60000, units: 800000});
  const separators = new Set(['(', ')', '[', ']', '=', '+', '-', '*', '/', '<', '>', '#', ',', ':']);
  const operations = new Set(['<=', '>=', '<>', '&&', '+=', '-=', '*=', '/=', '=>', '->']);
  const scalar = new Set(['i', 'string', 'abap_bool']);
  const specials = new Set(['abap_true', 'abap_false', 'space', 'sy-subrc', 'sy-tabix', 'sy-index']);
  const isTable = type => type?.endsWith('[]');
  const rowType = type => isTable(type) ? type.slice(0, -2) : null;
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const fail = (code, line = 1, info = '') => { throw Object.assign(new Error(code), {code, line, info: String(info).slice(0, 68)}); };
  const errorOf = e => ({code: e.code || 'unsupported', line: e.line || 1, info: e.info || ''});
  const omitted = Object.freeze({kind: 'end', text: '', id: ''});

  function lex(source, fragment = false, firstLine = 1, group = '') {
    if (typeof source !== 'string' || source.length > LIMIT.source) fail('size');
    const tokens = [];
    let line = firstLine, i = 0;
    while (i < source.length) {
      let ch = source[i], start = i;
      if (ch === '\n') { i++; line++; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"' || (ch === '*' && (i === 0 || source[i - 1] === '\n'))) {
        i = source.indexOf('\n', i);
        if (i < 0) break;
        continue;
      }
      let kind = 'symbol', text;
      if (ch === "'" || ch === '`' || ch === '|') {
        kind = ch === "'" ? 'char' : ch === '|' ? 'template' : 'string';
        text = '';
        let closed = false;
        i++;
        while (i < source.length) {
          const c = source[i++];
          if (c === '\n') fail('quote', line);
          if (c === ch) {
            if (ch !== '|' && source[i] === ch) { text += ch; i++; continue; }
            closed = true; break;
          }
          if (ch === '|' && c === '\\') {
            const escaped = source[i++];
            if (!['n','t','r','|','\\'].includes(escaped)) fail('unsupported', line, 'escape');
            text += ({n:'\n',t:'\t',r:'\r'})[escaped] || escaped;
          } else text += c;
        }
        if (!closed) fail('quote', line);
        if (kind === 'template' && fragment) fail('unsupported', line, '|');
      } else {
        const word = (group === 'eml' && /^%(?:cid|(?:key|tky)-ticketid)\b/i.exec(source.slice(i))) ||
          /^(?:<[a-z_][a-z0-9_]*>|[a-z_][a-z0-9_]*)(?:-[a-z_][a-z0-9_]*)*/i.exec(source.slice(i));
        if (word) {
          text = word[0]; i += text.length; kind = 'name';
        } else if (/[0-9]/.test(ch)) {
          kind = 'integer';
          while (/[0-9]/.test(source[i] || '')) i++;
          text = source.slice(start, i);
          if (text.length > 10) fail('overflow', line);
        } else if (source.startsWith('&&=', i)) {
          text = '&&='; i += 3;
        } else if (operations.has(source.slice(i, i + 2))) {
          text = source.slice(i, i + 2); i += 2;
        } else if (separators.has(ch) || ch === '.' || (group === 'sql' && (ch === '@' || ch === '~'))) {
          text = ch; i++;
        } else fail('symbol', line, ch);
      }
      if (tokens.length >= LIMIT.tokens) fail('size', line);
      tokens.push({kind, text, line, start, end: i, id: kind === 'symbol' || kind === 'name' ? text.toLowerCase() : ''});
    }
    return tokens;
  }

  const precedence = new Map([
    ['or', 1], ['and', 2],
    ...'= <> < > <= >= eq ne lt gt le ge is between cs ns co cn ca na cp np'.split(' ').map(key => [key, 3]),
    ['&&', 4], ['+', 5], ['-', 5], ['*', 6], ['/', 6], ['div', 6], ['mod', 6]
  ]);
  const builtin = new Set(('abs sign nmin nmax strlen lines to_upper to_lower condense substring substring_before ' +
    'substring_after replace count find contains contains_any_of contains_any_not_of xsdbool line_exists line_index ' +
    'shift_left shift_right repeat reverse concat_lines_of insert translate trunc floor ceil').split(' '));
  const stopWords = new Set('else elseif endif when endcase enddo endwhile endloop'.split(' '));
  const inline = new Set(['data', 'final', 'field-symbol']);
  const assignOps = new Set(['=', '+=', '-=', '*=', '/=', '&&=']);

  class Reader {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
      this.depth = 0;
    }
    token(offset = 0) { return this.tokens[this.pos + offset] || omitted; }
    id(offset = 0) { return this.token(offset).id; }
    atEnd() { return this.pos >= this.tokens.length; }
    next() {
      if (this.atEnd()) this.error('expected', '.');
      return this.tokens[this.pos++];
    }
    error(code, info = this.token().text) { fail(code, this.token().line || this.token(-1).line || 1, info); }
    take(id) { if (this.id() !== id) return false; this.pos++; return true; }
    want(id) { if (!this.take(id)) this.error('expected', id.toUpperCase()); }
    name() {
      if (this.token().kind !== 'name') this.error('expected', 'name');
      return this.next().id;
    }
    finish() { if (!this.atEnd()) this.error('unexpected'); }
    guard(run) {
      if (++this.depth > LIMIT.nesting) this.error('nesting');
      const value = run(); this.depth--; return value;
    }
    ref() {
      const t = this.token();
      const [name, ...path] = this.name().split('-');
      let node = specials.has(t.id) ? {kind:'name', name:t.id, path:[]} : {kind:'name', name, path};
      if (this.take('[')) {
        const keys = this.id(1) === '=' ? this.bindings() : [];
        const index = keys.length ? null : this.expr();
        this.want(']');
        const field = this.id() === '-' && this.token(-1).end === this.token().start ? (this.next(), this.name()) : '';
        node = {kind:'lookup', table:node, index, keys, field};
      }
      return node;
    }
    target() {
      if (inline.has(this.id()) && this.id(1) === '(') {
        const mode = this.next().id;
        this.want('('); const name = this.name(); this.want(')');
        if (name.includes('-') || (mode === 'field-symbol') !== name.startsWith('<')) this.error('name', name);
        return {kind:'name', name, path:[], mode};
      }
      return this.ref();
    }
    bindings() {
      const fields = [];
      while (this.token().kind === 'name' && this.id(1) === '=') {
        const name = this.name(); this.want('=');
        if (fields.some(pair => pair.name === name)) this.error('duplicate', name);
        fields.push({name, value:this.expr()});
      }
      return fields;
    }
    expr(min = 1) {
      return this.guard(() => {
        let left = this.atom();
        while (true) {
          const negated = this.id() === 'not' && this.id(1) === 'between';
          const op = negated ? 'between' : this.id();
          const priority = precedence.get(op);
          if (!priority || priority < min) break;
          if (negated) this.next();
          this.next();
          if (op === 'is') {
            const not = this.take('not');
            if (!['initial', 'assigned'].includes(this.id())) this.error('expected', 'INITIAL');
            left = {kind:'test', test:this.next().id, left, not};
          } else if (op === 'between') {
            const low = this.expr(4); this.want('and');
            left = {kind:'between', left, low, high:this.expr(4), negated};
          } else left = {kind:'binary', op, left, right:this.expr(priority + 1)};
        }
        return left;
      });
    }
    atom() {
      const t = this.token();
      if (['not', '-', '+'].includes(t.id)) return {kind:'unary', op:this.next().id, arg:this.expr(t.id === 'not' ? 3 : 7)};
      if (this.take('(')) { const value = this.expr(); this.want(')'); return value; }
      if (t.kind === 'integer') { this.next(); return {kind:'literal', value:Number(t.text)}; }
      if (['char','string'].includes(t.kind)) {
        this.next();
        return {kind:'literal', value:t.kind === 'char' ? t.text.trimEnd() : t.text, char:t.kind === 'char'};
      }
      if (t.kind === 'template') {
        this.next();
        const parts = t.text.split(/(\{[^{}]*\})/g).map((part,i) => {
          if (!(i % 2)) {
            if (/[{}]/.test(part)) this.error('quote', '|');
            return part;
          }
          const nested = new Reader(lex(part.slice(1,-1), true, t.line));
          const arg = nested.expr(); nested.finish(); return arg;
        });
        return {kind:'template', parts};
      }
      if (t.kind !== 'name') this.error('expression');
      if (['cond','switch','value','conv','corresponding','reduce'].includes(t.id) && this.id(2) === '(') {
        return this.constructorExpr();
      }
      if (this.id(1) === '(' && builtin.has(t.id)) {
        const func = this.next().id;
        this.want('(');
        let args = [];
        if (this.id(1) === '=' && func !== 'xsdbool') args = this.bindings();
        else args = [{name:'val', value:this.expr()}];
        this.want(')');
        return {kind:'call', func, args};
      }
      const base = this.ref();
      // A substring uses a directly attached offset/length. Whitespace before
      // the plus sign distinguishes an ordinary addition from this operation.
      const attached = () => this.token(-1).end === this.token().start;
      const position = () => {
        if (this.token().kind === 'integer') return {kind:'literal',value:Number(this.next().text)};
        return this.ref();
      };
      let offset, length;
      if (attached() && this.take('+')) {
        if (!attached()) this.error('unexpected','+');
        offset = position();
      }
      if (attached() && this.take('(')) {
        if (!attached() || this.id()==='' && this.token().kind!=='integer') this.error('unsupported', t.text);
        if (!this.take('*')) length = position();
        this.want(')');
        if (!offset) offset = {kind:'literal',value:0};
      }
      return offset ? {kind:'slice',base,offset,length} : base;
    }
    constructorExpr() {
      const kind = this.next().id;
      const type = this.take('#') ? '' : this.name();
      this.want('(');
      const node = {kind, type};
      if (kind === 'value' && this.id(1) === '[') {
        node.lookup = this.ref();
        if (this.take('default')) node.fallback = this.expr();
        else this.want('optional');
      }
      else if (kind === 'conv' || kind === 'corresponding') node.value = this.expr();
      else if (kind === 'cond' || kind === 'switch') {
        if (kind === 'switch') node.base = this.expr();
        node.pairs = [];
        while (this.take('when')) {
          const test = this.expr(); this.want('then'); node.pairs.push({test, value:this.expr()});
        }
        if (!node.pairs.length) this.error('expected','WHEN');
        if (this.take('else')) node.otherwise = this.expr();
      } else {
        if (kind === 'reduce') {
          this.want('init'); node.init = this.bindings();
          if (!node.init.length) this.error('expected', 'INIT');
        }
        if (this.take('base')) node.base = this.ref();
        if (this.take('for')) {
          const name = this.name(); this.want('in'); const table = this.ref();
          const iter = {name, table};
          if (this.take('index')) { this.want('into'); iter.index = this.name(); }
          if (this.take('from')) iter.from = this.expr();
          if (this.take('to')) iter.to = this.expr();
          if (this.take('where')) iter.where = this.expr();
          node.iter = iter;
        }
        if (kind === 'reduce') {
          if (!node.iter) this.error('expected','FOR');
          this.want('next'); node.next = this.bindings();
          if (!node.next.length) this.error('expected','NEXT');
        } else if (this.id() === '(') {
          node.rows = [];
          while (this.take('(')) {
            const bindings = this.bindings();
            node.rows.push(bindings.length || this.id() === ')' ? {kind:'value', bindings} : this.expr());
            this.want(')');
          }
        } else node.bindings = this.bindings();
      }
      this.want(')'); return node;
    }

    declaration(kind) {
      const name = this.name();
      if (name.includes('-')) this.error('name', name);
      const like = this.take('like');
      if (!like) this.want('type');
      const line = this.take('line');
      if (line) this.want('of');
      const order = ['standard','sorted','hashed'].includes(this.id()) ? this.next().id : '';
      const table = this.take('table');
      if (order && !table) this.error('expected','TABLE');
      if (table) this.want('of');
      const type = this.name();
      let key, defaultKey = table && (!order || order === 'standard');
      if (table && this.take('with')) {
        defaultKey = false;
        if (this.take('empty')) this.want('key');
        else if (this.take('default')) { this.want('key'); defaultKey = true; }
        else {
          const unique = this.take('unique');
          if (!unique) this.want('non-unique');
          if (order === 'hashed' && !unique) this.error('expected','UNIQUE');
          if (order !== 'hashed' && order !== 'sorted' && unique) this.error('expected','NON-UNIQUE');
          this.want('key');
          const fields = [this.name()];
          while (!this.atEnd() && this.id() !== 'value') fields.push(this.name());
          key = {order:order || 'standard', unique, fields};
        }
      }
      if (!key && (order === 'hashed' || order === 'sorted')) this.error('expected','WITH ... KEY');
      const value = this.take('value') ? this.expr() : null;
      if (kind === 'constants' && !value) this.error('expected','VALUE');
      return {kind, name, like, lineType:line, table, type, value, key, defaultKey};
    }
    access(kind) {
      this.want(kind === 'loop' ? 'at' : 'table');
      const members = kind === 'loop' && this.take('group');
      const node = {kind, table:this.ref(), members};
      while (!this.atEnd()) {
        if (this.take('into')) node.target = this.target();
        else if (this.take('assigning')) { node.target = this.target(); node.alias = true; }
        else if (this.take('transporting')) { this.want('no'); this.want('fields'); node.skip = true; }
        else if (kind === 'read' && this.take('index')) node.index = this.expr();
        else if (kind === 'read' && this.take('with')) {
          this.take('table'); this.want('key'); node.keys = this.bindings();
          if (!node.keys.length) this.error('expected','key = value');
        } else if (kind === 'read' && this.take('binary')) { this.want('search'); node.binary = true; }
        else if (kind === 'loop' && this.take('from')) node.from = this.expr();
        else if (kind === 'loop' && this.take('to')) node.to = this.expr();
        else if (kind === 'loop' && this.take('where')) node.where = this.expr();
        else if (kind === 'loop' && this.take('group')) {
          this.want('by');
          node.groupBy = this.ref();
          if (this.take('ascending')) node.order = 1;
          else if (this.take('descending')) node.order = -1;
          if (!this.atEnd()) this.error('unsupported');
        }
        else this.error('unsupported');
      }
      if (!node.target && !node.skip) this.error('expected','INTO');
      if (node.target && node.skip) this.error('unexpected','TRANSPORTING');
      if (node.alias && !node.target?.name?.startsWith('<')) this.error('name','<field_symbol>');
      if (kind === 'read' && (!!node.index === !!node.keys || (node.binary && !node.keys))) this.error('expected','INDEX / WITH KEY');
      return node;
    }
    stmt() {
      const t = this.token();
      if (assignOps.has(this.id(1)) || this.id(1) === '[' || (inline.has(t.id) && this.id(1) === '(')) {
        const target = this.target();
        if (!assignOps.has(this.id())) this.error('expected','=');
        return {kind:'set', target, op:this.next().id, value:this.expr()};
      }
      const kind = this.next().id;
      if (['data','constants','field-symbols'].includes(kind)) return this.declaration(kind);
      if (['do','while','if','elseif','case','check','when'].includes(kind)) {
        if (kind === 'do') {
          if (this.atEnd()) return {kind};
          const value = this.expr(); this.want('times'); return {kind, value};
        }
        if (kind === 'when') {
          if (this.take('others')) return {kind, others:true};
          const options = [this.expr(2)];
          while (this.take('or')) options.push(this.expr(2));
          return {kind, options};
        }
        return {kind, value:this.expr()};
      }
      if (stopWords.has(kind) || ['return','continue','exit'].includes(kind)) return {kind};
      if (['clear','free','unassign'].includes(kind)) return {kind, target:this.ref()};
      if (kind === 'loop' || kind === 'read') return this.access(kind);
      if (['add','subtract','multiply','divide'].includes(kind)) {
        if (kind === 'add' || kind === 'subtract') {
          const value = this.expr(); this.want(kind === 'add' ? 'to' : 'from');
          return {kind:'set', target:this.ref(), op:kind === 'add' ? '+=' : '-=', value};
        }
        const target = this.ref(); this.want('by');
        return {kind:'set', target, op:kind === 'multiply' ? '*=' : '/=', value:this.expr()};
      }
      if (kind === 'collect') {
        const value = this.expr(); this.want('into'); return {kind,value,table:this.ref()};
      }
      if (kind === 'append' || kind === 'insert') {
        const node = {kind};
        if (this.take('lines')) {
          this.want('of'); node.lines = this.ref();
          if (this.take('from')) node.from = this.expr();
          if (this.id() === 'to' && this.tokens.slice(this.pos + 1).some(t => t.id === 'to' || t.id === 'into')) {
            this.next(); node.to = this.expr();
          }
        } else if (this.take('initial')) {
          this.want('line'); node.initial = true;
        } else node.value = this.expr();
        this.want(kind === 'append' ? 'to' : 'into');
        if (kind === 'insert') this.take('table');
        node.table = this.ref();
        if (this.take('index')) node.index = this.expr();
        if (this.take('assigning')) node.target = this.target();
        return node;
      }
      if (kind === 'sort') {
        const table = this.ref(), keys = [];
        const stable = this.take('stable');
        const direction = base => this.take('descending') ? -1 : this.take('ascending') ? 1 : base;
        const order = direction(1);
        if (this.take('by')) {
          do { keys.push({name:this.name(), order:direction(order)}); } while (!this.atEnd());
        }
        return {kind, table, keys, stable, order};
      }
      if (kind === 'delete' || kind === 'modify') {
        const adjacent = this.take('adjacent');
        if (adjacent) { this.want('duplicates'); this.want('from'); }
        const node = {kind:adjacent ? 'dedupe' : kind, table:this.ref()};
        if (kind === 'modify') { this.want('from'); node.value = this.expr(); }
        if (this.take('index')) node.index = this.expr();
        if (this.take('comparing') || this.take('transporting')) {
          node.fields = [];
          if (this.take('all')) this.want('fields');
          else while (!this.atEnd() && this.id() !== 'where') node.fields.push(this.name());
        }
        if (this.take('where')) node.where = this.expr();
        if (node.index && node.where) this.error('unexpected','WHERE');
        return node;
      }
      if (kind === 'assign') {
        const source = this.ref();
        this.want('to');
        const target = this.target();
        if (!target.name?.startsWith('<')) this.error('name','<field_symbol>');
        return {kind,source,target,alias:true};
      }
      if (kind === 'translate') {
        const target = this.ref(); this.want('to');
        const upper = this.take('upper');
        if (!upper) this.want('lower');
        this.want('case'); return {kind, target, upper};
      }
      if (kind === 'condense') return {kind, target:this.ref(), noGaps:this.take('no-gaps')};
      if (kind === 'shift') {
        const target = this.ref();
        let value;
        if (this.take('by')) { value = this.expr(); this.want('places'); }
        const right = this.take('right');
        if (!right) this.take('left');
        if (this.take('deleting')) { this.want(right ? 'trailing' : 'leading'); return {kind, target, right, mask:this.expr()}; }
        return {kind, target, right, value, circular:this.take('circular')};
      }
      if (kind === 'replace') {
        const all = this.take('all');
        if ((all || this.take('first')) && (this.take('occurrences') || this.take('occurrence'))) this.want('of');
        const sub = this.expr(); this.want('in'); const target = this.ref(); this.want('with');
        return {kind, sub, target, all, value:this.expr()};
      }
      if (kind === 'split') {
        const value = this.expr(); this.want('at'); const sep = this.expr(); this.want('into');
        if (this.take('table')) return {kind, value, sep, table:this.ref()};
        const targets = [];
        while (!this.atEnd()) targets.push(this.target());
        if (!targets.length) this.error('expected','INTO');
        return {kind, value, sep, targets};
      }
      if (kind === 'concatenate') {
        const parts = [];
        let lines;
        if (this.take('lines')) { this.want('of'); lines = this.ref(); }
        else while (!this.atEnd() && this.id() !== 'into') parts.push(this.expr());
        this.want('into'); const target = this.target();
        let sep;
        if (this.take('separated')) { this.want('by'); sep = this.expr(); }
        return {kind, lines, parts, target, sep};
      }
      this.error('unsupported', t.text);
    }
  }

  // The SQL and EML grammars are enabled only for exercises with mock sources.
  // A database identifier cannot be used to address a local ABAP variable.
  class SqlReader extends Reader {
    identifier() {
      const name = this.name();
      if (!/^[a-z][a-z0-9_]{0,29}$/.test(name)) this.error('name',name);
      return name;
    }
    column() {
      const first = this.identifier();
      return this.take('~') ? {alias:first,field:this.identifier()} : {field:first};
    }
    source() {
      const table = this.identifier();
      return {table,alias:this.take('as') ? this.identifier() : table};
    }
    columns() {
      const list = [];
      do {
        const col = this.column();
        col.named = this.take('as');
        col.label = col.named ? this.identifier() : col.field;
        if (list.some(item => item.label === col.label)) this.error('duplicate',col.label);
        list.push(col);
      } while (this.take(','));
      return list;
    }
    conditions() {
      const predicates = [];
      do {
        const left = this.column();
        if (this.take('is')) {
          const not = this.take('not');
          this.want('null');
          predicates.push({left,op:not ? 'not null' : 'null'});
          continue;
        }
        const op = aliases.get(this.id()) || this.id();
        if (!['=','<>','<=','>=','<','>'].includes(op)) this.error('expected','comparison');
        this.next();
        let right;
        if (this.take('@')) right = {host:this.ref()};
        else if (['integer','char'].includes(this.token().kind)) right = {host:this.atom()};
        else {
          right = this.column();
          if (!right.alias) this.error('expected','@host or alias~'+right.field);
        }
        predicates.push({left,op,right});
      } while (this.take('and'));
      return predicates;
    }
    stmt() {
      if (!this.take('select')) return super.stmt();
      const node = {kind:'select',sources:[],where:[],order:[]};
      if (this.id() !== 'from') node.columns = this.columns();
      this.want('from');
      node.sources.push(this.source());
      if (['left','inner','join'].includes(this.id())) {
        node.left = this.take('left');
        if (node.left) this.take('outer');
        else this.take('inner');
        this.want('join');
        node.sources.push(this.source());
        this.want('on');
        node.on = this.conditions();
      }
      if (!node.columns) { this.want('fields'); node.columns = this.columns(); }
      if (this.take('where')) node.where = this.conditions();
      if (this.take('order')) {
        this.want('by');
        do {
          const col = this.column();
          col.direction = this.take('descending') ? -1 : 1;
          if (col.direction === 1) this.take('ascending');
          node.order.push(col);
        } while (this.take(','));
      }
      this.want('into');
      if (this.take('corresponding')) {
        this.want('fields'); this.want('of'); node.corresponding = true;
      }
      this.want('table'); this.want('@');
      node.target = this.target();
      if (node.target.kind !== 'name' || node.target.mode === 'field-symbol' || node.target.path.length ||
          (node.corresponding && node.target.mode)) this.error('expected','@result');
      return node;
    }
  }

  class EmlReader extends Reader {
    // The sample BO has a single external key, no draft and no late numbering.
    bindings() {
      const fields = super.bindings();
      for (const pair of fields) {
        if (pair.name === '%key-ticketid' || pair.name === '%tky-ticketid') pair.name = 'ticketid';
      }
      if (new Set(fields.map(pair => pair.name)).size !== fields.length) this.error('duplicate','TicketId');
      return fields;
    }
    stmt() {
      if (!['read','modify'].includes(this.id()) || this.id(1) !== 'entities') return super.stmt();
      const read = this.next().id === 'read';
      this.want('entities'); this.want('of'); this.want('zi_ticket');
      this.want('entity'); this.want('ticket');
      const op = read ? 'read' : this.name();
      if (!read && !['update','create','delete'].includes(op)) this.error('unsupported',op);
      const node = {kind:'eml',op,fields:[],targets:[],responses:new Map()};
      if (op === 'delete') this.want('from');
      else {
        const all = read && this.take('all');
        this.want('fields');
        if (all) node.fields = ['ticketid','agent','priority'];
        else {
          this.want('(');
          do {
            const field = this.name();
            if (!['ticketid','agent','priority'].includes(field)) this.error('field',field);
            if (node.fields.includes(field)) this.error('duplicate',field);
            if (op === 'update' && field === 'ticketid') this.error('constant','TicketId');
            node.fields.push(field);
          } while (!this.take(')'));
        }
        this.want('with');
      }
      if (!['value','corresponding'].includes(this.id()) || this.id(1) !== '#') this.error('expected','VALUE # / CORRESPONDING #');
      node.request = this.constructorExpr();
      if (read && this.id() !== 'result') this.error('expected','RESULT');
      while (!this.atEnd()) {
        const name = this.name();
        if (!['failed','reported',read ? 'result' : 'mapped'].includes(name)) this.error('unexpected',name);
        if (node.responses.has(name)) this.error('duplicate',name);
        const target = this.target();
        if (!['data','final'].includes(target.mode) || target.name.startsWith('%')) this.error('expected','DATA(...)');
        node.responses.set(name,target);
        node.targets.push(target);
      }
      return node;
    }
  }

  function compile(source,group) {
    const flat = [], declared = new Set();
    const Parser = group === 'sql' ? SqlReader : group === 'eml' ? EmlReader : Reader;
    function parse(tokens) {
      const reader = new Parser(tokens);
      const node = reader.stmt();
      reader.finish();
      node.line = tokens[0].line;
      const names = [node.name, ...[node.target,...(node.targets||[])].filter(item=>item?.mode).map(item=>item.name)];
      for (const name of names.filter(Boolean)) {
        if (declared.has(name) || specials.has(name) || name==='result') fail('duplicate',node.line,name);
        declared.add(name);
      }
      if (node.target?.mode && node.kind==='set' && node.op!=='=') fail('expected',node.line,'=');
      flat.push(node);
    }
    let current = [], head;
    for (const token of lex(source,false,1,group)) {
      if (token.id === ':') {
        if (head || current.length!==1 || !['data','constants','field-symbols','clear','free'].includes(current[0].id))
          fail('unsupported',token.line,':');
        head=current[0]; current=[]; continue;
      }
      if (token.id !== '.' && !(head && token.id === ',')) { current.push(token); continue; }
      if (!current.length && head) fail('expected',token.line,'name');
      if (current.length) parse(head ? [{...head,line:current[0].line},...current] : current);
      if (token.id === '.') head=undefined;
      current=[];
    }
    if (head) fail('period',head.line);
    if (current.length) fail('period', current[current.length - 1].line);
    if (!flat.length) fail('empty');
    let pos = 0;
    let loopDepth = 0;
    function block(depth, closing = []) {
      if (depth > LIMIT.nesting) fail('nesting', flat[pos]?.line);
      const body = [];
      while (pos < flat.length) {
        const item = flat[pos];
        if (stopWords.has(item.kind)) {
          if (closing.includes(item.kind)) break;
          fail('unexpected', item.line, item.kind.toUpperCase());
        }
        pos++;
        if (item.kind==='continue' && !loopDepth) fail('unexpected',item.line,'CONTINUE');
        if (['if','case','loop','do','while'].includes(item.kind)) {
          const end = 'end' + item.kind;
          if (item.kind === 'if') {
            item.branches = [];
            let test = item.value;
            while (true) {
              item.branches.push({test, body:block(depth + 1, ['elseif','else',end])});
              if (flat[pos]?.kind !== 'elseif') break;
              test = flat[pos++].value;
            }
            if (flat[pos]?.kind === 'else') { pos++; item.branches.push({body:block(depth + 1,[end])}); }
          } else if (item.kind === 'case') {
            item.branches = [];
            while (flat[pos]?.kind === 'when') {
              const {options, others} = flat[pos++];
              item.branches.push({options, body:block(depth + 1, others ? [end] : ['when',end])});
            }
          } else {
            loopDepth++;
            item.body = block(depth + 1,[end]);
            loopDepth--;
          }
          if (flat[pos]?.kind !== end) fail('expected', item.line, end.toUpperCase());
          pos++;
        }
        body.push(item);
      }
      return body;
    }
    return {body:block(0),flat};
  }

  function equal(a,b) {
    if (a === b) return true;
    if (typeof a === 'boolean' || typeof b === 'boolean') {
      return (a === true && b === 'X') || (b === true && a === 'X') ||
        (a === false && (b === '' || b === ' ')) || (b === false && (a === '' || a === ' '));
    }
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => has(b,k) && equal(a[k],b[k]));
  }
  function initial(value) {
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === 'object') return Object.values(value).every(initial);
    return value === false || value === 0 || value === '';
  }
  const bool = value => value === true || value === 'X' || (typeof value === 'number' && value !== 0);
  const text = value => typeof value === 'boolean' ? (value ? 'X' : '') : String(value);
  function compare(a,b) {
    if (equal(a,b)) return 0;
    if (typeof a === 'number' || typeof b === 'number') return Number(a) - Number(b);
    return text(a) < text(b) ? -1 : 1;
  }
  const aliases = new Map(Object.entries({eq:'=', ne:'<>', ge:'>=', gt:'>', le:'<=', lt:'<'}));

  class Machine {
    constructor(task, input, reverseTies = false) {
      this.reverseTies = reverseTies;
      this.types = task.types || {};
      this.vars = new Map();
      this.fields = new Map();
      this.groups = new Map();
      this.line = 1; this.steps = 0; this.units = 0; this.loops = [];
      for (const [name,type] of Object.entries(task.inputs)) this.vars.set(name, {type, value:this.cast(input[name],type)});
      this.vars.set('result', {type:task.output, value:this.zero(task.output)});
      for (const [name,value] of [['abap_true',true],['abap_false',false],['space',' '],['sy-subrc',0],['sy-tabix',0],['sy-index',0]]) {
        this.vars.set(name, {type:this.guess(value), value, fixed:true});
      }
    }
    fail(code, info) { fail(code, this.line, info); }
    tick(cost = 1, units = 0) {
      this.steps += cost; this.units += units;
      if (this.steps > LIMIT.steps || this.units > LIMIT.units) this.fail('budget');
    }
    str(value) {
      if (typeof value === 'object') this.fail('type','string');
      const result = text(value);
      if (result.length > LIMIT.string) this.fail('size');
      this.tick(0, result.length + 1);
      return result;
    }
    num(value) {
      if (typeof value === 'string' && !/^[+-]?\d*(?:\.\d+)?$/.test(value.trim())) this.fail('type','i');
      if (!['number','string'].includes(typeof value) || !Number.isFinite(Number(value))) this.fail('type','i');
      return Number(value);
    }
    int(value) {
      const n = this.num(value);
      const rounded = n < 0 ? -Math.round(-n) : Math.round(n);
      if (rounded < -2147483648 || rounded > 2147483647) this.fail('overflow');
      return rounded || 0;
    }
    zero(type) {
      if (isTable(type)) return [];
      if (type === 'string') return '';
      if (type === 'i') return 0;
      if (type === 'abap_bool') return false;
      if (!has(this.types, type)) this.fail('type',type || '#');
      return Object.fromEntries(Object.entries(this.types[type]).map(([k,t]) => [k,this.zero(t)]));
    }
    checkType(type) {
      const name = rowType(type) || type;
      if (!scalar.has(name) && !has(this.types,name)) this.fail('type',name);
      return type;
    }
    guess(value) {
      if (typeof value === 'boolean') return 'abap_bool';
      if (typeof value === 'number') return 'i';
      if (typeof value === 'string') return 'string';
      if (Array.isArray(value)) return value.length ? this.guess(value[0]) + '[]' : null;
      return Object.keys(this.types).find(t => Object.keys(this.types[t]).every(k => has(value,k)) && Object.keys(value).length === Object.keys(this.types[t]).length);
    }
    cast(value, type) {
      this.tick(0,1);
      if (isTable(type)) {
        if (!Array.isArray(value)) this.fail('type',type);
        if (value.length > LIMIT.rows) this.fail('size');
        return value.map(item => this.cast(item,rowType(type)));
      }
      if (type === 'i') return this.int(value);
      if (type === 'string') return this.str(value);
      if (type === 'abap_bool') {
        if (![true,false,'X','',' '].includes(value)) this.fail('type','abap_bool');
        return bool(value);
      }
      if (has(this.types,type) && value && !Array.isArray(value) && typeof value === 'object') {
        const out = this.zero(type);
        for (const [key,fieldType] of Object.entries(this.types[type])) {
          if (!has(value,key)) this.fail('field',key);
          out[key] = this.cast(value[key],fieldType);
        }
        return out;
      }
      this.fail('type',type || '#');
    }
    field(row,key) {
      if (key === 'table_line') return row;
      if (typeof row !== 'object' || !has(row,key)) this.fail('field', key);
      return row[key];
    }
    address(node, writable = false) {
      if (node.kind === 'lookup') {
        const looked = this.lookup(node);
        if (looked.index < 0) this.fail('missing');
        const base = this.address(node.table, writable);
        return this.component(this.rowSlot(base, looked.index),node.field);
      }
      if (node.kind !== 'name') this.fail('variable',node.name);
      const slot = this.fields.get(node.name) || this.vars.get(node.name);
      if (!slot) this.fail('variable',node.name);
      if (slot.unassigned) this.fail('unassigned',node.name);
      if (writable && slot.fixed) this.fail('constant',node.name);
      let ref = slot;
      for (const field of node.path) ref = this.component(ref,field);
      return ref;
    }
    component(slot, key) {
      if (!key || key === 'table_line') return slot;
      if (!has(this.types,slot.type) || !has(this.types[slot.type],key)) this.fail('field',key);
      const machine=this;
      return {type:this.types[slot.type][key],fixed:slot.fixed,get value(){return slot.value[key];},set value(v){
        if (slot.locked?.includes(key) && !equal(v,slot.value[key])) machine.fail('constant',key);
        slot.value[key]=v;
      }};
    }
    rowSlot(slot,index) {
      const value = slot.value;
      if (!Array.isArray(value) || index < 0 || index >= value.length) this.fail('missing');
      const locked=slot.key && slot.key.order!=='standard' ? slot.key.fields : null;
      const machine=this;
      return {type:rowType(slot.type),fixed:slot.fixed,locked,get value(){return value[index];},set value(v){
        if (locked && locked.some(k=>!equal(machine.field(value[index],k),machine.field(v,k)))) machine.fail('constant','KEY');
        value[index]=v;
      }};
    }
    declare(name,type,value,fixed = false) {
      const prior = this.vars.get(name);
      if (prior && prior.declared !== this.line) this.fail('duplicate',name);
      this.checkType(type);
      this.vars.set(name, {type, value:this.cast(value,type), fixed, declared:this.line});
    }
    set(target,value,type) {
      if (target.mode) {
        if (target.mode === 'field-symbol') this.fail('unsupported','FIELD-SYMBOL');
        this.declare(target.name,type || this.guess(value),value,target.mode === 'final');
      } else {
        const slot = this.address(target,true);
        slot.value = this.cast(value,slot.type);
        if (slot.key) this.indexRows(slot);
      }
    }
    setAlias(target,slot) {
      if (!target.name.startsWith('<')) this.fail('type','FIELD-SYMBOL');
      if (!target.mode && !this.vars.has(target.name)) this.fail('variable',target.name);
      this.vars.set(target.name,slot);
    }
    sys(name,value) { this.vars.get(name).value = value; }
    table(node,write = false) {
      const slot = this.address(node,write);
      if (!isTable(slot.type)) this.fail('type', 'TABLE');
      return slot;
    }
    range(node,length) {
      const start = node.from ? Math.max(this.int(this.value(node.from)) - 1,0) : 0;
      const end = node.to ? Math.min(this.int(this.value(node.to)),length) : length;
      return [start, Math.max(start,end)];
    }
    withLocal(entries,action) {
      const saved = new Map();
      for (const [name,slot] of entries) {
        if (specials.has(name)) this.fail('name',name);
        saved.set(name,this.vars.get(name)); this.vars.set(name,slot);
      }
      const result = action();
      for (const [key,prior] of saved) {
        if (!prior) this.vars.delete(key); else this.vars.set(key,prior);
      }
      return result;
    }
    testRow(where,value,type) {
      if (!where) return true;
      const saved = this.fields;
      this.fields = new Map([['table_line',{type,value}]]);
      if (has(this.types,type)) for (const [key,t] of Object.entries(this.types[type])) this.fields.set(key,{type:t,value:value[key]});
      const result = bool(this.value(where));
      this.fields = saved;
      return result;
    }
    keyOf(slot,row) {
      return JSON.stringify(slot.key.fields.map(key => this.field(row,key)));
    }
    byKey(slot,a,b) {
      this.tick();
      for (const k of slot.key.fields) {
        const cmp = compare(this.field(a,k),this.field(b,k));
        if (cmp) return cmp;
      }
      return 0;
    }
    indexRows(slot) {
      if (slot.key.order === 'standard') return;
      if (slot.key.order === 'sorted') slot.value.sort((a,b) => this.byKey(slot,a,b));
      slot.index = new Map();
      slot.value.forEach((row,i) => {
        this.tick();
        const key = this.keyOf(slot,row);
        if (!slot.index.has(key)) slot.index.set(key,i);
        else if (slot.key.unique) this.fail('duplicate',key);
      });
    }
    lookup(node) {
      const slot = this.table(node.table);
      const table = slot.value;
      if (node.index) {
        if (slot.key?.order === 'hashed') this.fail('index','HASHED');
        const key = this.int(this.value(node.index));
        if (key <= 0) this.fail('index',key);
        return {slot,index:key <= table.length ? key-1 : -1};
      }
      const terms = node.keys.map(({name,value}) => [name,this.value(value)]);
      for (const [name] of terms) this.field(this.zero(rowType(slot.type)),name);
      if (slot.index && slot.key.fields.length === terms.length && slot.key.fields.every(key => terms.some(([k]) => k === key))) {
        const key = JSON.stringify(slot.key.fields.map(key => {
          const value=terms.find(([k]) => k === key)[1];
          const type=rowType(slot.type);
          return this.cast(value,key==='table_line'?type:this.types[type][key]);
        }));
        return {slot,index:slot.index.get(key) ?? -1};
      }
      const comparator = item => {
        this.tick();
        for (const [key,expect] of terms) {
          const order = compare(this.field(item,key),expect);
          if (order) return order;
        }
        return 0;
      };
      if (node.binary) {
        let start = 0, end = table.length;
        while (start < end) {
          const middle = Math.floor((start+end)/2);
          if (comparator(table[middle]) < 0) start = middle+1; else end = middle;
        }
        return {slot,index:start < table.length && !comparator(table[start]) ? start : -1, pos:start};
      }
      return {slot,index:table.findIndex(item => comparator(item) === 0)};
    }
    calculate(op,a,b) {
      op = aliases.get(op) || op;
      if (op === '&&') return this.str(this.str(a) + this.str(b));
      if (op === '=' || op === '<>') {
        const result = typeof a === 'number' || typeof b === 'number' ? this.num(a) === this.num(b) : equal(a,b);
        return op === '=' ? result : !result;
      }
      if (['<','>','<=','>='].includes(op)) {
        const cmp = compare(a,b);
        return op === '<' ? cmp < 0 : op === '>' ? cmp > 0 : op === '<=' ? cmp <= 0 : cmp >= 0;
      }
      if (['cs','ns','co','cn','ca','na','cp','np'].includes(op)) {
        const left = this.str(a), right = this.str(b);
        if (op === 'cs' || op === 'ns') return left.toUpperCase().includes(right.toUpperCase()) === (op === 'cs');
        if (op === 'cp' || op === 'np') return this.pattern(left,right) === (op === 'cp');
        const chars = new Set(right);
        const test = op === 'co' || op === 'cn' ? [...left].every(c => chars.has(c)) : [...left].some(c => chars.has(c));
        return test === (op === 'co' || op === 'ca');
      }
      const x = this.num(a), y = this.num(b);
      if (op === '+') return x+y;
      if (op === '-') return x-y;
      if (op === '*') return x*y;
      if (!y) {
        if (!x) return 0;
        this.fail('zero');
      }
      if (op === '/') return x/y;
      const mod = ((x % Math.abs(y)) + Math.abs(y)) % Math.abs(y);
      return op === 'mod' ? mod : (x-mod)/y;
    }
    pattern(value,pattern) {
      // ABAP CP uses * for a sequence and + for a single character. No regex construction.
      if (pattern.includes('#')) this.fail('unsupported','CP #');
      let i = 0, j = 0, star = -1, next = 0;
      value = value.toUpperCase(); pattern = pattern.toUpperCase();
      while (i < value.length) {
        this.tick();
        if (pattern[j] === '*') { star = j++; next = i; }
        else if (pattern[j] === '+' || pattern[j] === value[i]) { i++; j++; }
        else if (star >= 0) { j = star+1; i = ++next; }
        else return false;
      }
      while (pattern[j] === '*') j++;
      return j === pattern.length;
    }

    builtin(node) {
      const fn = node.func;
      if (fn === 'line_exists' || fn === 'line_index') {
        const lookup = node.args[0].value;
        if (lookup.kind !== 'lookup') this.fail('expected','itab[ ... ]');
        const {index,slot} = this.lookup(lookup);
        return fn === 'line_exists' ? index >= 0 : index >= 0 && slot.key?.order === 'hashed' ? -1 : index + 1;
      }
      const args = Object.create(null);
      for (const {name,value} of node.args) args[name] = this.value(value);
      const arg = (key = 'val') => {
        if (!has(args,key)) this.fail('expected',key);
        return args[key];
      };
      if (fn === 'xsdbool') return bool(arg());
      if (fn === 'lines' || fn === 'concat_lines_of') {
        const rows = fn === 'lines' ? arg() : arg('table');
        if (!Array.isArray(rows)) this.fail('type','TABLE');
        if (fn === 'lines') return rows.length;
        return this.join(rows,args.sep ?? '');
      }
      if (fn === 'nmin' || fn === 'nmax') {
        arg('val1'); arg('val2');
        const values = Object.values(args).map(n => this.num(n));
        return fn === 'nmin' ? Math.min(...values) : Math.max(...values);
      }
      if (['abs','sign','trunc','floor','ceil'].includes(fn)) return Math[fn](this.num(arg()));
      const val = this.str(arg());
      if (fn === 'strlen') return val.length;
      if (fn === 'to_lower') return val.toLowerCase();
      if (fn === 'to_upper') return val.toUpperCase();
      if (fn === 'reverse') return [...val].reverse().join('');
      if (fn === 'condense') {
        if (has(args,'del') || has(args,'from')) this.fail('unsupported', 'CONDENSE DEL/FROM');
        const sep = this.str(args.to ?? ' ');
        return this.join(val.replace(/^ +| +$/g,'').split(/ +/),sep);
      }
      if (fn === 'repeat') {
        const count = this.int(arg('occ'));
        if (count < 0 || count > LIMIT.string || val.length * count > LIMIT.string) this.fail('size');
        return this.str(val.repeat(count));
      }
      const off = this.int(args.off ?? 0), len = this.int(args.len ?? (val.length-off));
      if (fn === 'substring') {
        if (off < 0 || len < 0 || off+len > val.length) this.fail('bounds');
        return val.slice(off,off+len);
      }
      if (fn === 'insert') {
        if (off < 0 || off > val.length) this.fail('bounds');
        return this.str(val.slice(0,off)+this.str(arg('sub'))+val.slice(off));
      }
      if (fn === 'shift_left' || fn === 'shift_right') {
        const right = fn === 'shift_right';
        if (has(args,'places')) return this.shift(val,this.int(args.places),right,false);
        const mask = this.str(args.sub ?? ' ');
        if (!mask) this.fail('bounds');
        let out = val;
        while (right ? out.endsWith(mask) : out.startsWith(mask)) {
          this.tick();
          out = right ? out.slice(0,-mask.length) : out.slice(mask.length);
        }
        return out;
      }
      if (fn === 'translate') {
        const from = this.str(arg('from')), to = this.str(arg('to'));
        return [...val].map(c => from.includes(c) ? to[from.indexOf(c)] || '' : c).join('');
      }
      if (fn === 'contains_any_of' || fn === 'contains_any_not_of') {
        const chars = new Set(this.str(arg('sub')));
        return [...val].some(c => chars.has(c) === (fn === 'contains_any_of'));
      }
      if (fn === 'replace' && has(args,'off') && !has(args,'sub')) {
        if (off < 0 || len < 0 || off+len > val.length) this.fail('bounds');
        return this.str(val.slice(0,off) + this.str(arg('with')) + val.slice(off+len));
      }
      const sub = this.str(arg('sub'));
      if (!sub) this.fail('emptyNeedle');
      if (off < 0 || len < 0 || off+len > val.length) this.fail('bounds');
      const occ = this.int(args.occ ?? 1);
      const subject = val.slice(off,off+len);
      const [hay,needle] = args.case === false ? [subject.toUpperCase(),sub.toUpperCase()] : [subject,sub];
      const positions = [];
      for (let index = hay.indexOf(needle); index >= 0; index = hay.indexOf(needle,index+needle.length)) {
        this.tick(); positions.push(index+off);
      }
      const where = positions[occ < 0 ? positions.length+occ : occ-1] ?? -1;
      if (fn === 'count') return positions.length;
      if (fn === 'contains') return where >= 0;
      if (fn === 'find') return where;
      if (fn === 'substring_before') return where < 0 ? '' : val.slice(0,where);
      if (fn === 'substring_after') return where < 0 ? '' : val.slice(where+sub.length);
      if (fn === 'replace') {
        const replacement = this.str(arg('with'));
        return this.replaced(val,sub,replacement,occ === 0 ? positions : (where >= 0 ? [where] : []));
      }
      this.fail('unsupported',fn);
    }
    join(items,sep) {
      const gap = this.str(sep), parts = items.map(s => this.str(s));
      if (parts.reduce((n,s) => n+s.length,0) + gap.length*Math.max(0,parts.length-1) > LIMIT.string) this.fail('size');
      return this.str(parts.join(gap));
    }
    shift(val,n,right,circular) {
      if (n < 0 || n > LIMIT.string) this.fail('bounds');
      if (!n || !val.length) return val;
      if (!circular) return right ? this.str(' '.repeat(n) + val) : val.slice(n);
      const cut = (right ? -n : n) % val.length;
      return val.slice(cut)+val.slice(0,cut);
    }
    replaced(val,sub,replacement,positions) {
      if (val.length + (replacement.length-sub.length)*positions.length > LIMIT.string) this.fail('size');
      let result = '', last = 0;
      for (const i of positions) { result += val.slice(last,i)+replacement; last = i+sub.length; }
      return this.str(result + val.slice(last));
    }
    construct(node,type) {
      if (node.lookup) {
        const {slot,index}=this.lookup(node.lookup);
        const row=rowType(slot.type), field=node.lookup.field;
        const actual=this.checkType(field?this.types[row]?.[field]:row);
        if (node.type && node.type!==actual) this.fail('type',actual);
        if (index<0) return node.fallback ? this.cast(this.value(node.fallback,actual),actual) : this.zero(actual);
        return this.cast(field?this.field(slot.value[index],field):slot.value[index],actual);
      }
      type = this.checkType(node.type || type);
      if (node.kind === 'conv') return this.cast(this.value(node.value),type);
      if (node.kind === 'corresponding') {
        const input = this.value(node.value);
        const convert = (row,t) => {
          if (!has(this.types,t)) this.fail('type',t);
          const out = this.zero(t);
          for (const [k,v] of Object.entries(this.types[t])) if (has(row,k)) out[k] = this.cast(row[k],v);
          return out;
        };
        return isTable(type) ? input.map(row => convert(row,rowType(type))) : convert(input,type);
      }
      if (node.kind === 'cond' || node.kind === 'switch') {
        const base = node.base ? this.value(node.base) : null;
        for (const pair of node.pairs) {
          const test = this.value(pair.test);
          if (node.base ? equal(base,test) : bool(test)) return this.cast(this.value(pair.value,type),type);
        }
        return node.otherwise ? this.cast(this.value(node.otherwise,type),type) : this.zero(type);
      }
      let out = node.base ? this.cast(this.value(node.base),type) : this.zero(type);
      const addRows = () => {
        if (!node.rows) this.fail('expected','( ... )');
        for (const row of node.rows) {
          if (out.length >= LIMIT.rows) this.fail('size');
          out.push(this.cast(this.value(row,rowType(type)),rowType(type)));
        }
      };
      if (node.iter) {
        const {name,table,where} = node.iter;
        const slot = this.table(table), row = {type:rowType(slot.type)};
        const locals = new Map([[name,row]]);
        const [start,end]=this.range(node.iter,slot.value.length);
        if (node.iter.index) locals.set(node.iter.index,{type:'i',value:0});
        for (const item of node.init || []) {
          const v = this.value(item.value,type);
          locals.set(item.name,{type:this.guess(v),value:v});
        }
        return this.withLocal(locals,() => {
          for (let at=start;at<end;at++) {
            this.tick();
            const item=slot.value[at];
            if (!this.testRow(where,item,row.type)) continue;
            if (node.iter.index) locals.get(node.iter.index).value=slot.key?.order==='hashed'?0:at+1;
            row.value = item;
            if (node.kind === 'reduce') {
              for (const pair of node.next) {
                if (pair.name === name || !locals.has(pair.name)) this.fail('variable',pair.name);
                const acc = locals.get(pair.name);
                acc.value = this.cast(this.value(pair.value,acc.type),acc.type);
              }
            } else addRows();
          }
          return node.kind === 'reduce' ? this.cast(locals.get(node.init[0].name).value,type) : out;
        });
      }
      if (node.rows) {
        if (!isTable(type)) this.fail('type','TABLE');
        addRows();
      }
      for (const {name,value} of node.bindings || []) {
        if (!has(this.types,type) || !has(this.types[type],name)) this.fail('field',name);
        const component = this.types[type][name];
        out[name] = this.cast(this.value(value,component),component);
      }
      return out;
    }
    value(node,type) {
      this.tick();
      switch (node.kind) {
        case 'literal': return node.value;
        case 'template': return this.join(node.parts.map(p => typeof p === 'string' ? p : this.value(p)),'');
        case 'name': case 'lookup': return this.address(node).value;
        case 'slice': {
          const source=this.value(node.base);
          if (typeof source!=='string') this.fail('type','string');
          const start=this.int(this.value(node.offset));
          const length=node.length ? this.int(this.value(node.length)) : source.length-start;
          if (start<0 || length<0 || start+length>source.length) this.fail('bounds');
          return source.slice(start,start+length);
        }
        case 'call': return this.builtin(node);
        case 'unary': {
          const v = this.value(node.arg);
          return node.op === 'not' ? !bool(v) : node.op === '-' ? -this.num(v) : this.num(v);
        }
        case 'test': {
          const test = node.test === 'initial' ? initial(this.value(node.left)) :
            this.vars.has(node.left.name) && !this.vars.get(node.left.name).unassigned;
          return node.not ? !test : test;
        }
        case 'between': {
          const left = this.value(node.left);
          return (compare(left,this.value(node.low)) >= 0 && compare(left,this.value(node.high)) <= 0) !== node.negated;
        }
        case 'binary': {
          const a = this.value(node.left);
          if (node.op === 'and') return bool(a) && bool(this.value(node.right));
          if (node.op === 'or') return bool(a) || bool(this.value(node.right));
          return this.calculate(node.op,a,this.value(node.right));
        }
        default: return this.construct(node,type);
      }
    }

    prepare(node) {
      const row = rowType(this.table(node.table).type);
      const target = node.target;
      if (target?.mode && !this.vars.has(target.name)) {
        if (node.alias) this.vars.set(target.name,{unassigned:true,type:row});
        else this.declare(target.name,row,this.zero(row));
      }
    }
    moveRow(node,slot,index) {
      this.sys('sy-tabix',slot.key?.order === 'hashed' ? 0 : index+1);
      if (node.skip || !node.target) return;
      if (node.alias || node.kind === 'append' || node.kind === 'insert') {
        this.setAlias(node.target,this.rowSlot(slot,index));
      } else this.set(node.target,slot.value[index],rowType(slot.type));
    }
    grouped(node) {
      if (!node.target || node.alias || node.groupBy.name !== node.target.name) this.fail('unsupported','GROUP BY');
      this.prepare(node);
      const slot = this.table(node.table), type = rowType(slot.type);
      const groups = new Map();
      for (let i=0;i<slot.value.length;i++) {
        const item = slot.value[i];
        this.tick();
        if (!this.testRow(node.where,item,type)) continue;
        const key = this.field(item,node.groupBy.path[0] || 'table_line');
        if (!groups.has(key)) groups.set(key,{key,index:i,value:[],type:slot.type});
        groups.get(key).value.push(item);
      }
      const sorted = [...groups.values()];
      if (node.order) sorted.sort((a,b) => compare(a.key,b.key)*node.order);
      const tabix = this.vars.get('sy-tabix').value;
      let signal;
      for (const group of sorted) {
        this.line = node.line;
        this.moveRow(node,slot,group.index);
        this.groups.set(node.target.name,group);
        signal = this.block(node.body);
        this.groups.delete(node.target.name);
        if (signal === 'return' || signal === 'exit') break;
      }
      this.sys('sy-tabix',tabix); this.sys('sy-subrc',groups.size ? 0 : 4);
      if (signal === 'return') return signal;
    }
    loop(node) {
      if (node.groupBy) return this.grouped(node);
      if (node.members) {
        const slot = this.groups.get(node.table.name);
        if (!slot) this.fail('unsupported','LOOP AT GROUP');
        const alias = '$members' + this.loops.length;
        return this.withLocal([[alias,slot]],() => this.loop({...node,members:false,table:{kind:'name',name:alias,path:[]}}));
      }
      const tabix = this.vars.get('sy-tabix').value;
      const syIndex = this.vars.get('sy-index').value;
      let signal;
      if (node.kind === 'loop') {
        this.prepare(node);
        const slot = this.table(node.table);
        const [start,end] = this.range(node,slot.value.length);
        const cursor = {slot,index:start};
        this.loops.push(cursor);
        let found = false;
        for (;cursor.index < end;cursor.index++) {
          this.tick();
          if (!this.testRow(node.where,slot.value[cursor.index],rowType(slot.type))) continue;
          found = true; this.line = node.line;
          this.moveRow(node,slot,cursor.index);
          signal = this.block(node.body);
          if (signal === 'return' || signal === 'exit') break;
        }
        this.loops.pop();
        this.sys('sy-tabix',tabix); this.sys('sy-subrc',found ? 0 : 4);
      } else {
        const times = node.kind === 'do' && node.value ? this.int(this.value(node.value)) : Infinity;
        for (let i=1;i<=times;i++) {
          this.line = node.line; this.tick();
          this.sys('sy-index',i);
          if (node.kind === 'while' && !bool(this.value(node.value))) break;
          signal = this.block(node.body);
          if (signal === 'return' || signal === 'exit') break;
        }
        this.sys('sy-index',syIndex);
      }
      if (signal === 'return') return signal;
    }
    tableCommand(node) {
      if (node.kind === 'read') {
        this.prepare(node);
        const {slot,index,pos} = this.lookup(node);
        this.sys('sy-subrc',index >= 0 ? 0 : node.binary && pos === slot.value.length ? 8 : 4);
        if (index >= 0) this.moveRow(node,slot,index);
        else this.sys('sy-tabix',pos === undefined ? 0 : pos+1);
        return;
      }
      const slot = this.table(node.table,true), rows = slot.value;
      const type = rowType(slot.type);
      if (node.kind !== 'modify' && this.loops.some(loop => loop.slot === slot)) this.fail('unsupported','change during LOOP');
      if (node.kind === 'collect') {
        const item = this.cast(this.value(node.value,type),type);
        const previous=slot.key && !slot.index ? rows.findIndex(row=>this.byKey(slot,row,item)===0) : -1;
        const index = slot.index ? slot.index.get(this.keyOf(slot,item)) :
          slot.key ? (previous<0?undefined:previous) : (rows.length ? 0 : undefined);
        if (index === undefined) {
          if (rows.length >= LIMIT.rows) this.fail('size');
          rows.push(item);
          if (slot.key) this.indexRows(slot);
        } else if (type === 'i') rows[index] = this.int(rows[index] + item);
        else {
          if (!has(this.types,type)) this.fail('type','COLLECT');
          for (const [k,t] of Object.entries(this.types[type])) {
            if (slot.key?.fields.includes(k)) continue;
            if (t !== 'i') this.fail('type',k);
            rows[index][k] = this.int(rows[index][k] + item[k]);
          }
        }
        this.sys('sy-tabix',slot.key?.order === 'hashed' ? 0 : (index ?? rows.length-1)+1);
        return;
      }
      if (node.kind === 'append' || node.kind === 'insert') {
        if (slot.key?.order === 'hashed' && (node.kind === 'append' || node.index)) this.fail('index','HASHED');
        const index = node.index ? this.int(this.value(node.index))-1 : rows.length;
        if (index < 0) this.fail('index',index+1);
        if (index > rows.length) { this.sys('sy-subrc',4); return; }
        let items;
        if (node.lines) {
          const values = this.table(node.lines).value;
          const [start,end] = this.range(node,values.length);
          items = values.slice(start,end);
        } else items = [node.initial ? this.zero(type) : this.value(node.value,type)];
        if (items.length + rows.length > LIMIT.rows) this.fail('size');
        const typed = items.map(v => this.cast(v,type));
        if (slot.key?.unique && typed.length === 1 && slot.index.has(this.keyOf(slot,typed[0]))) {
          if (node.kind === 'append') this.fail('duplicate');
          this.sys('sy-subrc',4); return;
        }
        rows.splice(index,0,...typed);
        if (slot.key) this.indexRows(slot);
        if (node.kind === 'insert') this.sys('sy-subrc',0);
        if (items.length) this.moveRow(node,slot,slot.index ? rows.indexOf(typed.at(-1)) : index + items.length-1);
        return;
      }
      if (node.kind === 'sort') {
        if (slot.key?.order === 'sorted') this.fail('unsupported','SORT');
        // The predeclared exercise tables have EMPTY KEY. Local declarations
        // may instead supply an explicit or default primary key.
        const keys=node.keys.length ? node.keys : (slot.key?.fields || []).map(name=>({name,order:node.order}));
        if (!keys.length) return;
        for (const key of keys) this.field(this.zero(type),key.name);
        // SAP leaves the order of tied rows unspecified without STABLE. Verify
        // answers against a second legal ordering instead of relying on JS stability.
        if (!node.stable) {
          this.hasUnstableSort = true;
          if (this.reverseTies) rows.reverse();
        }
        rows.sort((a,b) => {
          this.tick();
          for (const {name,order} of keys) {
            const c = compare(this.field(a,name),this.field(b,name));
            if (c) return order*c;
          }
          return 0;
        });
        if (slot.key) this.indexRows(slot);
        return;
      }
      const changes = [];
      if (node.kind === 'dedupe') {
        const fields=node.fields ?? slot.key?.fields;
        if (!fields) { this.sys('sy-subrc',4); return; }
        for (const k of fields) this.field(this.zero(type),k);
        for (let i=1;i<rows.length;i++) {
          this.tick();
          const duplicate = fields.length ?
            fields.every(key => equal(this.field(rows[i-1],key),this.field(rows[i],key))) : equal(rows[i-1],rows[i]);
          if (duplicate) changes.push(i);
        }
      } else if (node.where) {
        for (let i=0;i<rows.length;i++) if (this.testRow(node.where,rows[i],type)) changes.push(i);
      } else {
        const cursor = this.loops.slice().reverse().find(item => item.slot === slot);
        const index = node.index ? this.int(this.value(node.index))-1 : cursor?.index;
        if (index === undefined || index < 0) this.fail('index');
        if (index < rows.length) changes.push(index);
      }
      if (node.kind === 'modify') {
        const value = this.cast(this.value(node.value,type),type);
        for (const index of changes) {
          if (node.fields?.length) {
            for (const field of node.fields) rows[index][field] = this.field(value,field);
          } else rows[index] = this.cast(value,type);
        }
      } else for (const index of changes.reverse()) rows.splice(index,1);
      if (slot.key) this.indexRows(slot);
      this.sys('sy-subrc',changes.length ? 0 : 4);
    }
    textCommand(node) {
      if (node.kind === 'concatenate') {
        const values = node.lines ? this.table(node.lines).value : node.parts.map(part => this.value(part));
        this.set(node.target,this.join(values,node.sep ? this.value(node.sep) : ''),'string');
        return;
      }
      if (node.kind === 'split') {
        const source = this.str(this.value(node.value)), sep = this.str(this.value(node.sep));
        if (!sep) this.fail('emptyNeedle');
        const parts = source ? source.split(sep) : [];
        if (node.table) {
          if (parts.at(-1) === '') parts.pop();
          this.set(node.table,parts,'string[]');
        } else {
          for (let i=0;i<node.targets.length;i++) {
            const part = i+1 === node.targets.length ? parts.slice(i).join(sep) : parts[i] ?? '';
            this.set(node.targets[i],part,'string');
          }
        }
        this.sys('sy-subrc',0); return;
      }
      const target = this.address(node.target,true);
      if (target.type !== 'string') this.fail('type','string');
      let val = target.value;
      if (node.kind === 'translate') val = node.upper ? val.toUpperCase() : val.toLowerCase();
      if (node.kind === 'condense') val = val.replace(/^ +| +$/g,'').replace(/ +/g,node.noGaps ? '' : ' ');
      if (node.kind === 'shift') {
        if (node.mask) {
          const mask = new Set(this.str(this.value(node.mask)));
          if (node.right) {
            let count = 0;
            while (count < val.length && mask.has(val[val.length-count-1])) count++;
            val = ' '.repeat(count)+val.slice(0,val.length-count);
          } else {
            let index = 0;
            while (index < val.length && mask.has(val[index])) index++;
            val = val.slice(index);
          }
        } else val = this.shift(val,node.value ? this.int(this.value(node.value)) : 1,node.right,node.circular);
      }
      if (node.kind === 'replace') {
        const sub = this.str(this.value(node.sub)), replacement = this.str(this.value(node.value));
        if (!sub) this.fail('emptyNeedle');
        const positions = [];
        for (let i=val.indexOf(sub);i>=0;i=val.indexOf(sub,i+sub.length)) {
          positions.push(i); this.tick(); if (!node.all) break;
        }
        this.sys('sy-subrc',positions.length ? 0 : 4);
        val = this.replaced(val,sub,replacement,positions);
      }
      target.value = this.str(val);
    }
    execute(node) {
      switch (node.kind) {
        case 'data': case 'constants': case 'field-symbols': {
          if (this.vars.get(node.name)?.declared === node.line) return;
          let type = node.like ? this.vars.get(node.type)?.type : node.type;
          if (!type) this.fail('type',node.type);
          if (node.lineType) type = rowType(type);
          if (node.table) type += '[]';
          this.checkType(type);
          this.declare(node.name,type,node.value ? this.value(node.value,type) : this.zero(type),node.kind === 'constants');
          if (node.kind === 'field-symbols') this.vars.get(node.name).unassigned = true;
          const slot=this.vars.get(node.name);
          if (node.key) slot.key=node.key;
          else if (node.defaultKey) {
            const row=rowType(type);
            const fields=has(this.types,row)?Object.keys(this.types[row]).filter(k=>this.types[row][k]!=='i'):['table_line'];
            if (fields.length) slot.key={order:'standard',unique:false,fields};
          } else if (node.like && !node.lineType && !node.table) slot.key=this.vars.get(node.type)?.key;
          if (slot.key) {
            for (const field of slot.key.fields) this.field(this.zero(rowType(type)),field);
            this.indexRows(slot);
          }
          return;
        }
        case 'set': {
          const type = node.target.mode ? undefined : this.address(node.target,true).type;
          const value = this.value(node.value,type);
          if (node.op === '=') {
            const original=node.target.mode && ['name','lookup'].includes(node.value.kind) ? this.address(node.value) : null;
            this.set(node.target,value,original?.type || node.value.type);
            if (original?.key) {
              const copy=this.vars.get(node.target.name);
              copy.key=original.key; this.indexRows(copy);
            }
          } else this.set(node.target,this.calculate(node.op.slice(0,-1),this.address(node.target).value,value));
          return;
        }
        case 'clear': case 'free': {
          const slot = this.address(node.target,true);
          slot.value = this.zero(slot.type);
          if (slot.key) this.indexRows(slot);
          return;
        }
        case 'assign': {
          if (node.source.kind==='lookup' && this.lookup(node.source).index<0) {
            this.sys('sy-subrc',4); return;
          }
          this.setAlias(node.target,this.address(node.source));
          this.sys('sy-subrc',0);return;
        }
        case 'unassign': {
          const name = node.target.name;
          if (!name.startsWith('<')) this.fail('type','FIELD-SYMBOL');
          this.vars.set(name,{unassigned:true}); return;
        }
        case 'if': {
          for (const branch of node.branches) if (!branch.test || bool(this.value(branch.test))) return this.block(branch.body);
          return;
        }
        case 'case': {
          const value = this.value(node.value);
          for (const branch of node.branches) {
            if (!branch.options || branch.options.some(item => equal(this.value(item),value))) return this.block(branch.body);
          }
          return;
        }
        case 'return': case 'exit': case 'continue': return node.kind;
        case 'check': return bool(this.value(node.value)) ? undefined : 'continue';
        case 'loop': case 'do': case 'while': return this.loop(node);
        case 'read': case 'collect': case 'append': case 'insert': case 'sort': case 'dedupe': case 'delete': case 'modify':
          this.tableCommand(node); return;
        default: this.textCommand(node);
      }
    }
    block(nodes) {
      for (const node of nodes) {
        this.line = node.line; this.tick();
        const signal = this.execute(node);
        if (signal) return signal;
      }
    }
    declaredType(node) {
      if (!node) return;
      if (node.type) return node.type;
      if (node.kind==='name') {
        let type=this.vars.get(node.name)?.type;
        for (const field of node.path) type=this.types[type]?.[field];
        return type;
      }
      if (node.kind==='lookup' || node.lookup) {
        const lookup=node.lookup || node;
        const row=rowType(this.declaredType(lookup.table));
        return lookup.field ? this.types[row]?.[lookup.field] : row;
      }
      if (node.kind==='literal') return this.guess(node.value);
      if (node.kind==='template' || node.kind==='slice') return 'string';
      if (node.kind==='binary' && node.op==='&&') return 'string';
      if (node.kind==='binary' || node.kind==='unary') return 'i';
      if (node.kind==='call') {
        if (['xsdbool','line_exists','contains','contains_any_of','contains_any_not_of'].includes(node.func)) return 'abap_bool';
        if (['abs','sign','nmin','nmax','strlen','lines','count','find','line_index','floor','ceil','trunc'].includes(node.func)) return 'i';
        return 'string';
      }
    }
    initialize(nodes) {
      // Declarations have procedure scope, including a target introduced
      // by a READ or LOOP that is never reached for this input.
      for (const node of nodes) {
        this.line=node.line;
        if (['data','constants','field-symbols'].includes(node.kind)) {
          this.execute(node);
          continue;
        }
        for (const target of [node.target,...(node.targets||[])]) {
          if (!target?.mode) continue;
          if (this.vars.has(target.name)) this.fail('duplicate',target.name);
          const type=node.members ? this.declaredType(node.table) :
            node.table ? rowType(this.declaredType(node.table)) :
            node.kind==='split'||node.kind==='concatenate' ? 'string' : this.declaredType(node.value || node.source);
          if (target.mode==='field-symbol') {
            if (!(node.alias || ['append','insert'].includes(node.kind))) this.fail('type','FIELD-SYMBOL');
            this.vars.set(target.name,{unassigned:true,type});
          } else if (type) this.declare(target.name,type,this.zero(type),target.mode==='final');
        }
      }
    }
    run(program) {
      this.initialize(program.flat);
      this.block(program.body);
      return this.vars.get('result').value;
    }
  }

  class SourceMachine extends Machine {
    constructor(task,input,reverseTies) {
      const entries = Object.entries(task.inputs);
      const locals = entries.filter(([name]) => !name.startsWith('z'));
      super({...task,inputs:Object.fromEntries(locals),types:{...task.types}},input,reverseTies);
      this.derivedRows = new WeakMap();
      this.sources = new Map();
      for (const [name,type] of entries) {
        if (!name.startsWith('z')) continue;
        const fields = this.types[rowType(type)];
        if (!isTable(type) || !fields) this.fail('type',name);
        this.sources.set(name,{fields,rows:this.cast(input[name],type)});
      }
    }
    cast(value,type) {
      // Plain assignment transfers compatible structured rows by position.
      // CORRESPONDING creates fresh rows by name before this conversion runs.
      const source = this.derivedRows?.get(value);
      const target = rowType(type) || type;
      if (source && source !== target) {
        const from = Object.keys(this.types[source]);
        const to = Object.keys(this.types[target] || {});
        if (Array.isArray(value) !== isTable(type) || from.length !== to.length ||
            from.some((field,i) => this.types[source][field] !== this.types[target][to[i]])) {
          this.fail('type','row components');
        }
        if (!isTable(type)) value = Object.fromEntries(to.map((field,i)=>[field,value[from[i]]]));
      }
      const result = super.cast(value,type);
      // Keep the derived layout on both the table (including empty results)
      // and its rows, without adding mock metadata to the learner's data.
      if (target === '%selection' || target === '%ticket') this.derivedRows.set(result,target);
      return result;
    }
  }

  class SqlMachine extends SourceMachine {
    execute(node) {
      if (node.kind !== 'select') return super.execute(node);
      if (this.selected) this.fail('unexpected','SELECT');
      this.selected = true;
      const sources = node.sources.map(({table,alias}) => {
        if (!this.sources.has(table)) this.fail('variable',table);
        return {...this.sources.get(table),alias};
      });
      if (sources.length === 2 && sources[0].alias === sources[1].alias) this.fail('duplicate',sources[0].alias);
      if (new Set(node.sources.map(s=>s.table)).size !== this.sources.size) this.fail('expected','JOIN');
      if (!node.order.length) this.fail('expected','ORDER BY');

      // Bind against the schema even on empty fixtures. A null-extended join row
      // remains NULL in ON and WHERE, becoming initial only on transfer to ABAP.
      const bind = ({alias,field,host}) => {
        this.tick();
        if (host) {
          const value = this.value(host);
          if (typeof value === 'object') this.fail('type','scalar');
          return {type:this.guess(value),get:()=>value};
        }
        const matches = sources.filter(s => (!alias || s.alias === alias) && has(s.fields,field));
        if (matches.length !== 1) this.fail('field',alias ? alias+'~'+field : field);
        const source = sources.indexOf(matches[0]);
        return {source,field,type:matches[0].fields[field],get:row=>row[source]?.[field] ?? null};
      };
      const predicate = ({left,op,right}) => {
        const a = bind(left);
        if (!right) return {test:row=>(a.get(row) === null) === (op === 'null')};
        const b = bind(right);
        if (a.type !== b.type) this.fail('type',left.field);
        const test = row => {
          const x = a.get(row), y = b.get(row);
          return x !== null && y !== null && this.calculate(op,x,y);
        };
        const key = op === '=' && b.source !== undefined && a.source !== b.source;
        return {test,keys:key ? (a.source === 0 ? [a.field,b.field] : [b.field,a.field]) : null};
      };
      const columns = node.columns.map(col=>({...bind(col),label:col.label}));
      const order = node.order.map(col => {
        const projected = !col.alias && node.columns.find(c => c.named && c.label === col.field);
        return {...bind(projected || col),direction:col.direction};
      });
      const on = (node.on || []).map(predicate), where = node.where.map(predicate);
      const matches = (tests,row) => tests.every(p=>{ this.tick(); return p.test(row); });
      const rows = [];
      const append = row => {
        if (!matches(where,row)) return;
        if (rows.length >= LIMIT.rows) this.fail('size');
        rows.push(row);
      };
      if (sources.length === 1) {
        for (const row of sources[0].rows) { this.tick(); append([row]); }
      } else {
        const key = on.find(p=>p.keys)?.keys;
        if (!key) this.fail('expected','ON a~key = b~key');
        const right = new Map();
        for (const row of sources[1].rows) {
          this.tick();
          const value = row[key[1]];
          if (!right.has(value)) right.set(value,[]);
          right.get(value).push(row);
        }
        for (const left of sources[0].rows) {
          this.tick();
          let found = false;
          for (const candidate of right.get(left[key[0]]) || []) {
            const pair = [left,candidate];
            if (!matches(on,pair)) continue;
            found = true;
            append(pair);
          }
          if (node.left && !found) append([left,null]);
        }
      }
      if (rows.length > 1) this.hasUnstableSort = true;
      if (this.reverseTies) rows.reverse();
      rows.sort((a,b) => {
        for (const key of order) {
          this.tick();
          const x = key.get(a), y = key.get(b);
          const cmp = x === y ? 0 : x === null ? -1 : y === null ? 1 : compare(x,y);
          if (cmp) return key.direction * cmp;
        }
        return 0;
      });

      if (node.target.mode) this.types['%selection'] = Object.fromEntries(columns.map(c=>[c.label,c.type]));
      const type = node.target.mode ? '%selection[]' : this.table(node.target,true).type;
      const target = this.types[rowType(type)];
      if (!target) this.fail('type','structured table');
      const names = Object.keys(target);
      if (!node.corresponding && names.length !== columns.length) this.fail('type','column count');
      const mapping = columns.map((col,i) => ({...col,name:node.corresponding ? col.label : names[i]}));
      for (const col of mapping) {
        if (!has(target,col.name)) this.fail('field',col.name);
        if (target[col.name] !== col.type) this.fail('type',col.name);
      }
      const output = rows.map(row => {
        const projected = this.zero(rowType(type));
        for (const col of mapping) {
          this.tick();
          projected[col.name] = col.get(row) ?? this.zero(col.type);
        }
        return projected;
      });
      this.set(node.target,output,type);
      this.sys('sy-subrc',rows.length ? 0 : 4);
    }
    run(program) {
      const result = super.run(program);
      if (!this.selected) this.fail('expected','SELECT');
      return result;
    }
  }

  // The exercise contract specifies the observable requests as well as result.
  // Counting successful requests alone would accept writes to the wrong field.
  const ticketOperations = new Map([
    ['EMLX-01',[{op:'read',fields:['agent']}]],
    ['EMLX-02',[{op:'read'}]],
    ['EMLX-03',[{op:'update',fields:['priority']},{op:'read',fields:['agent','priority']}]],
    ['EMLX-04',[{op:'update',fields:['agent']}]],
    ['EMLX-05',[{op:'create',fields:['ticketid','agent','priority']}]],
    ['EMLX-06',[{op:'delete'}]]
  ]);
  class EmlMachine extends SourceMachine {
    constructor(task,input,reverseTies) {
      super(task,input,reverseTies);
      this.operations = ticketOperations.get(task.id);
      if (!this.operations || !this.sources.has('zi_ticket')) this.fail('unsupported','zi_ticket');
      this.phase = 0;
      this.buffer = new Map();
      const {fields,rows} = this.sources.get('zi_ticket');
      for (const ticket of rows) {
        this.tick();
        if (this.buffer.has(ticket.ticketid)) this.fail('duplicate','TicketId');
        this.buffer.set(ticket.ticketid,ticket);
      }
      this.types['%ticket'] = fields;
      this.types['%key'] = {ticketid:'i'};
      this.types['%creation'] = {...fields,'%cid':'string'};
      this.types['%mapping'] = {ticketid:'i','%cid':'string'};
      this.types['%mapped'] = {ticket:'%mapping[]'};
      this.types['%failed'] = {ticket:this.operations[0].op === 'create' ? '%mapping[]' : '%key[]'};
      this.types['%reported'] = {ticket:'%key[]'};
      this.expected = input.lt_keys || input.lt_changes ||
        (input.ls_ticket ? [{...input.ls_ticket,'%cid':input.request_id}] : [{ticketid:input.ticket_no,priority:input.new_priority}]);
    }
    verifyRequest(node,requests) {
      const {op,fields,responses} = node;
      const expected = this.operations[this.phase];
      if (op !== expected?.op) this.fail(expected ? 'expected' : 'unexpected',(expected?.op || op).toUpperCase());
      for (const response of ['failed','reported',...(op === 'create' ? ['mapped'] : [])]) {
        if (!responses.has(response)) this.fail('expected',response.toUpperCase());
      }
      const write = op === 'create' || op === 'update';
      const mask = expected.fields || [];
      if ((write && fields.length !== mask.length) || mask.some(f=>!fields.includes(f))) {
        this.fail('expected','FIELDS ( '+mask.join(' ')+' )');
      }
      if (requests.length !== this.expected.length) this.fail('expected','TicketId × '+this.expected.length);
      const pending = new Map(this.expected.map(row=>[row.ticketid,row]));
      for (const request of requests) {
        this.tick();
        const row = pending.get(request.ticketid);
        if (!row) this.fail('unexpected','TicketId '+request.ticketid);
        pending.delete(request.ticketid);
        if (op === 'create' && (!request['%cid'] || request['%cid'] !== row['%cid'])) this.fail('expected','%cid = request_id');
        if (write) for (const field of fields) {
          if (request[field] !== row[field]) this.fail('unexpected',field+' / TicketId '+request.ticketid);
        }
      }
    }
    execute(node) {
      if (node.kind !== 'eml') return super.execute(node);
      const {op,fields} = node;
      const requestType = op === 'update' ? '%ticket[]' : op === 'create' ? '%creation[]' : '%key[]';
      const requests = this.value(node.request,requestType);
      this.verifyRequest(node,requests);
      this.phase++;
      const result = [], mapped = [], failed = [], reported = [];
      for (const request of requests) {
        this.tick();
        const {ticketid} = request;
        const current = this.buffer.get(ticketid);
        if (op === 'create') {
          const key = {ticketid,'%cid':request['%cid']};
          if (current) {
            failed.push(key);
            // This BO reports one transition message for each duplicate create.
            reported.push({ticketid});
          } else {
            if (this.buffer.size >= LIMIT.rows) this.fail('size');
            this.buffer.set(ticketid,this.cast(request,'%ticket'));
            mapped.push(key);
            // An unassigned ticket is accepted with a warning.
            if (!request.agent) reported.push({ticketid});
          }
        } else if (!current) {
          failed.push({ticketid});
        } else if (op === 'read') {
          const row = {...this.zero('%ticket'),ticketid};
          for (const field of fields) row[field] = current[field];
          result.push(row);
        } else if (op === 'update') {
          const changePriority = fields.includes('priority');
          if (changePriority && (request.priority < 0 || request.priority > 4)) {
            failed.push({ticketid});
            reported.push({ticketid});
          } else {
            for (const field of fields) current[field] = request[field];
            if (changePriority && !current.agent) reported.push({ticketid});
          }
        } else this.buffer.delete(ticketid);
      }
      // The order of RAP responses is not a correlation guarantee.
      if (requests.length > 1) {
        this.hasUnstableSort = true;
        if (this.reverseTies) for (const rows of [result,mapped,failed,reported]) rows.reverse();
      }
      const values = {result,mapped:{ticket:mapped},failed:{ticket:failed},reported:{ticket:reported}};
      this.updateRejected = op === 'update' && failed.length === requests.length;
      for (const [name,target] of node.responses) {
        this.set(target,values[name],name === 'result' ? '%ticket[]' : '%'+name);
      }
    }
    run(program) {
      const result = super.run(program);
      const emptyBatch = !this.expected.length && this.phase === 0;
      if (this.phase !== this.operations.length && !this.updateRejected && !emptyBatch) {
        this.fail('expected',this.operations[this.phase].op === 'read' ? 'READ ENTITIES' : 'MODIFY ENTITIES');
      }
      return result;
    }
  }

  function check(task,source) {
    let program;
    try { program = compile(source,task.group); }
    catch (e) { return {error:errorOf(e),passed:0,total:task.cases.length,cases:[]}; }
    const Runner = task.group === 'sql' ? SqlMachine : task.group === 'eml' ? EmlMachine : Machine;
    const cases = [];
    for (const test of task.cases) {
      try {
        const machine = new Runner(task,test.in);
        const actual = machine.run(program);
        const ok = equal(actual,test.out);
        if (ok && machine.hasUnstableSort) {
          const second = new Runner(task,test.in,true).run(program);
          if (!equal(second,test.out)) {
            cases.push({ok:false,actual:second,error:{code:'unstable'}});
            continue;
          }
        }
        cases.push({ok,actual,steps:machine.steps});
      } catch (e) { cases.push({ok:false,error:errorOf(e)}); }
    }
    return {cases,passed:cases.filter(test => test.ok).length,total:cases.length};
  }
  return Object.freeze({check,limits:LIMIT});
})();

if (typeof module !== 'undefined' && module.exports) module.exports = AbapSimulator;
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({data}) => self.postMessage(AbapSimulator.check(data.task,data.source));
}
