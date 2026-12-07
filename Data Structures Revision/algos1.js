/* Step generators, part 1: shared helpers, Big-O, stack, queue, recursion, linked list.
   No DOM here. Each generator returns {steps:[{msg,code,hl,vars,n,e,w,major}], work:{head,rows}, result}. */
const DSA = {};
{
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b = s => '<b>' + esc(s) + '</b>';
let uid = 0;
const nid = p => (p || 'n') + (++uid);
const vals = (str, max) => {
  const t = (Array.isArray(str) ? str : String(str).split(/[\s,;]+/)).filter(x => x !== '').slice(0, max || 99).map(String);
  const num = t.length > 0 && t.every(x => /^-?\d+(\.\d+)?$/.test(x));
  return t.map(x => ({id: nid('v'), t: x.slice(0, 5), v: num ? Number(x) : x}));
};
class Rec {
  constructor(head) { this.steps = []; this.rows = []; this.head = head || null; }
  row(...c) { this.rows.push(c.map(String)); }
  add(msg, o) { this.steps.push(Object.assign({msg, n: [], e: [], w: this.rows.length}, o)); return this; }
  out(result) { return {steps: this.steps, work: this.head ? {head: this.head, rows: this.rows} : null, result}; }
}
const P = 46; // pitch between array tiles
const tile = (id, x, y, t, s, o) => Object.assign({id, k: 'box', x, y, t, s: s || ''}, o);
const ptr = (name, x, y, dir) => ({id: 'p_' + name, k: 'ptr', x, y, t: name, dir: dir || 'up'});
const txt = (id, x, y, t, c, anchor) => ({id, k: 'txt', x, y, t, c: c || '', anchor: anchor || 'middle'});
const slots = (n, y, pre, o) => Array.from({length: n}, (_, i) => Object.assign({id: (pre || 's') + i, k: 'slot', x: i * P, y, sub: i}, o));
const join = a => a.map(x => x.t).join(' ');
Object.assign(DSA, {esc, b, nid, vals, Rec, P, tile, ptr, txt, slots, join});

/* ---------- Big-O: loops ---------- */
DSA.loops = ({type, n}) => {
  n = Math.max(1, Math.floor(Number(n) || 10));
  const caps = {linear: 20, linear2: 40, mult: 100000, div: 100000, nlogn: 12, dep: 10, quad: 10};
  n = Math.min(n, caps[type] || 10);
  const r = new Rec(type === 'nlogn' || type === 'dep' || type === 'quad' ? ['i', 'Inner loop runs', 'Total so far'] : ['Iteration', 'Value of i']);
  let count = 0; const N = [], G = 26;
  const cell = (c, row, s) => ({id: 'd' + row + '_' + c, k: 'dot', x: c * G, y: row * G, s});
  if (['linear', 'linear2', 'mult', 'div'].includes(type)) {
    const lim = n; let i = type === 'div' ? lim : 1;
    const ok = () => type === 'div' ? i >= 1 : type === 'mult' ? i < lim : i <= lim;
    r.add(`Start: i = ${b(i)}. The loop has not run yet.`, {code: 'L_' + type, hl: ['init'], vars: {n: lim, i, count}, n: []});
    while (ok()) {
      count++; r.row(count, i);
      N.forEach(d => d.s = ''); N.push(cell((count - 1) % 10, Math.floor((count - 1) / 10), 'on'));
      r.add(`Iteration ${b(count)}: the body runs with i = ${b(i)}.`, {code: 'L_' + type, hl: ['body'], vars: {n: lim, i, count}, n: N.map(d => ({...d}))});
      i = type === 'linear' ? i + 1 : type === 'linear2' ? i + 2 : type === 'mult' ? i * 2 : Math.floor(i / 2);
    }
    r.row('(exit)', i); N.forEach(d => d.s = 'done');
    const f = {linear: 'f(n) = n, so O(n)', linear2: 'f(n) = n/2. Drop the ½ and it is still O(n)', mult: 'f(n) = log₂n, so O(log₂n)', div: 'f(n) = log₂n, so O(log₂n)'}[type];
    r.add(`i is now ${b(i)}, the test fails and the loop stops. It ran ${b(count)} times for n = ${b(lim)}. ${f}.`, {code: 'L_' + type, hl: ['test'], vars: {n: lim, i, count}, n: N.map(d => ({...d}))});
    return r.out(count);
  }
  r.add(`Two loops, one inside the other. Each row below is one turn of the outer loop; each dot is one run of the body.`, {code: 'L_' + type, hl: ['outer'], vars: {n, i: 1, count}, n: []});
  for (let i = 1; i <= n; i++) {
    let c = 0; N.forEach(d => d.s = '');
    const lim = type === 'dep' ? i : n;
    for (let j = 1; j <= lim; j = type === 'nlogn' ? j * 2 : j + 1) { N.push(cell(c, i - 1, 'on')); c++; count++; }
    r.row(i, c, count);
    r.add(`Outer loop i = ${b(i)}: the inner loop runs ${b(c)} time${c > 1 ? 's' : ''}. Total so far ${b(count)}.`, {code: 'L_' + type, hl: ['inner', 'body'], vars: {n, i, count}, n: N.map(d => ({...d}))});
  }
  N.forEach(d => d.s = 'done');
  const f = {nlogn: 'Outer loop n times, inner loop about log₂n times: f(n) = n log₂n, so O(n log₂n)', dep: `1 + 2 + … + ${n} = n(n+1)/2 = ${n * (n + 1) / 2}. Keep the largest term: O(n²)`, quad: 'n × n: f(n) = n², so O(n²)'}[type];
  r.add(`The body ran ${b(count)} times in total. ${f}.`, {code: 'L_' + type, hl: ['outer'], vars: {n, count}, n: N.map(d => ({...d}))});
  return r.out(count);
};
DSA.stepCount = ({n}) => {
  n = Math.min(6, Math.max(1, Math.floor(Number(n) || 4)));
  const x = [4, 9, 2, 7, 5, 3].slice(0, n), r = new Rec(['Statement', 'Times run', 'In terms of n']);
  const c = {s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0}; let sum = 0, i = 0;
  const view = cur => [...slots(n, 0), ...x.map((v, k) => tile('x' + k, k * P, 0, v, k === cur ? 'on' : k < i ? 'done' : ''))]
    .concat(['s1', 's2', 's3', 's4', 's5', 's6'].flatMap((k, q) => [txt('l' + k, q * P + (n - 6) * P / 2, 92, c[k], 'big'), txt('m' + k, q * P + (n - 6) * P / 2, 116, 'line ' + (q + 1), 'lbl')]));
  const st = (k, m, cur) => { c[k]++; r.add(m, {code: 'meanCode', hl: [k], vars: {n, i, sum, 'steps so far': Object.values(c).reduce((a, z) => a + z)}, n: view(cur)}); };
  st('s1', 'Line 1 runs once: sum = 0.'); st('s2', 'Line 2 runs once: i = 0.');
  for (;;) {
    st('s3', i < n ? `Test ${b(i + ' < ' + n)}: true, so the body runs.` : `Test ${b(i + ' < ' + n)}: false. This last failed test still counts, which is why the while line runs n + 1 times.`);
    if (i >= n) break;
    sum += x[i]; st('s4', `Add x[${i}] = ${b(x[i])} to sum.`, i); i++; st('s5', `Add 1 to i. Now i = ${b(i)}.`);
  }
  [['1. sum = 0', 1, '1'], ['2. i = 0', 1, '1'], ['3. while test', n + 1, 'n + 1'], ['4. add x[i]', n, 'n'], ['5. i++', n, 'n'], ['6. return mean', 1, '1'], ['Total', 3 * n + 4, '3n + 4']].forEach(a => r.row(...a));
  st('s6', `Line 6 runs once. Add every count: f(n) = 3n + 4. Set the coefficient to 1 and keep the largest term: ${b('O(n)')}.`);
  return r.out(3 * n + 4);
};
DSA.linearSearch = ({list, target}) => {
  const a = vals(list, 12), T = vals(target, 1)[0] || {t: '?', v: NaN}, r = new Rec(['Index', 'Compare', 'Result']);
  const view = (i, f) => [...slots(a.length, 0), ...a.map((x, k) => tile(x.id, k * P, 0, x.t, f && k === i ? 'done' : k === i ? 'on' : k < i ? 'dim' : ''))].concat(i < a.length ? [ptr('i', i * P, 46)] : []);
  let found = -1;
  for (let i = 0; i < a.length; i++) {
    const ok = a[i].v === T.v; r.row(i, `${a[i].t} = ${T.t}?`, ok ? 'Yes, return ' + i : 'No');
    r.add(`Compare a[${i}] = ${b(a[i].t)} with ${b(T.t)}. ${ok ? 'Equal: return ' + i + ' after ' + (i + 1) + ' comparison' + (i ? 's' : '') + '.' : 'Not equal, move on.'}`, {code: 'linearSearch', hl: [ok ? 'found' : 'cmp'], vars: {i, target: T.t, comparisons: i + 1}, n: view(i, ok)});
    if (ok) { found = i; break; }
  }
  if (found < 0) r.add(`The end is reached without a match after ${b(a.length)} comparisons: return −1. This is the worst case, f(n) = n.`, {code: 'linearSearch', hl: ['none'], vars: {target: T.t, comparisons: a.length}, n: view(a.length)});
  return r.out(found);
};

/* ---------- Stack ---------- */
const V = 40;
const stackCol = (cap, a, x, hot, hotS) => {
  const n = [];
  for (let i = 0; i < cap; i++) n.push({id: 'sl' + i, k: 'slot', x, y: -i * V, w: 112, h: 36, side: i});
  a.forEach((o, i) => n.push(tile(o.id, x, -i * V, o.t, i === hot ? hotS || 'on' : '', {w: 104, h: 30})));
  return n;
};
DSA.stackOps = ({cap, ops}) => {
  cap = Math.min(8, Math.max(1, Number(cap) || 4));
  const r = new Rec(['Operation', 'Stack (bottom → top)', 'Returned']);
  let a = [], C = cap;
  const show = () => a.length ? a.map(o => o.t).join(' ') : 'empty';
  const view = (hot, s, extra) => { const n = stackCol(C, a, 0, hot, s); if (a.length) n.push({id: 'p_top', k: 'ptr', x: 64, y: -(a.length - 1) * V, t: 'top', dir: 'left'}); return n.concat(extra || []); };
  const V0 = () => ({size: a.length, 'a.length': C});
  r.add(`An empty stack built on an array of ${b(C)} cells. size = 0 means nothing is stored yet.`, {code: 'stackNew', hl: ['new'], vars: V0(), n: view(-1), op: -1});
  (ops || []).forEach((o, oi) => {
    const name = o.op + '(' + (o.op === 'push' ? o.val : '') + ')', add = (m, x) => r.add(m, Object.assign({op: oi}, x));
    if (o.op === 'push') {
      if (a.length >= 8) { add('This walkthrough stops at 8 elements so the drawing stays readable. Pop something first.', {code: 'stackPush', hl: [], vars: V0(), n: view(-1)}); return; }
      const it = {id: nid('k'), t: String(o.val).slice(0, 9)};
      add(`${b(name)}. First test: is size (${a.length}) equal to a.length (${C})? ${a.length === C ? 'Yes, the array is full (overflow), so resize.' : 'No, there is room.'}`, {code: 'stackPush', hl: ['full'], vars: V0(), n: view(-1, '', [tile(it.id, 180, -(a.length) * V, it.t, 'on', {w: 104, h: 30})])});
      if (a.length === C) { C *= 2; add(`Make a new array of double the size (${b(C)}) and copy the ${a.length} elements across.`, {code: 'stackPush', hl: ['old', 'double', 'copy'], vars: V0(), n: view(-1, '', [tile(it.id, 180, -(a.length) * V, it.t, 'on', {w: 104, h: 30})])}); }
      a.push(it); r.row(name, show(), '–');
      add(`Put ${b(it.t)} at index ${b(a.length - 1)}, then size++ makes size ${b(a.length)}. ${esc(it.t)} is the new top.`, {code: 'stackPush', hl: ['put'], vars: V0(), n: view(a.length - 1), major: 1});
    } else if (o.op === 'pop' || o.op === 'peek') {
      const C2 = o.op === 'pop' ? 'stackPop' : 'stackPeek';
      if (!a.length) { r.row(name, 'empty', 'IllegalStateException'); add(`${b(name)} on an empty stack. size == 0, so Java throws ${b('IllegalStateException: stack is empty')} (underflow).`, {code: C2, hl: ['under'], vars: V0(), n: view(-1), major: 1}); return; }
      const t = a[a.length - 1];
      if (o.op === 'peek') { r.row(name, show(), t.t); add(`${b(name)} returns ${b(t.t)} from a[size − 1]. Nothing is removed and size stays ${b(a.length)}.`, {code: C2, hl: ['ret'], vars: V0(), n: view(a.length - 1, 'done'), major: 1}); return; }
      add(`${b(name)}. The stack is not empty. --size gives ${b(a.length - 1)} first, then a[${a.length - 1}] = ${b(t.t)} is taken.`, {code: C2, hl: ['take'], vars: {size: a.length - 1, 'a.length': C}, n: view(a.length - 1)});
      a.pop(); r.row(name, show(), t.t);
      add(`Set that cell to null and return ${b(t.t)}. ${a.length ? 'The top is now ' + b(a[a.length - 1].t) + '.' : 'The stack is empty again.'}`, {code: C2, hl: ['clear', 'ret'], vars: V0(), n: view(-1, '', [tile(t.id, 180, -(a.length) * V, t.t, 'done', {w: 104, h: 30})]), major: 1});
    } else { const v = o.op === 'size' ? a.length : a.length === 0; r.row(name, show(), v); add(`${b(name)} returns ${b(v)}. Nothing changes.`, {code: 'stackEmpty', hl: [o.op === 'size' ? 'size' : 'empty'], vars: V0(), n: view(-1), major: 1}); }
  });
  return r.out(a.map(o => o.t));
};
/* expressions */
const prec = o => o === '*' || o === '/' ? 2 : o === '+' || o === '-' ? 1 : 0;
const isOp = t => ['+', '-', '*', '/'].includes(t);
const tokens = s => (String(s).replace(/[–−—]/g, '-').replace(/[×xX](?=\s*[\d(])/g, m => m === '×' ? '*' : m).replace(/÷/g, '/').match(/\d+(?:\.\d+)?|[A-Za-z]|[-+*/()]/g) || []);
DSA.tokens = tokens; DSA.isOp = isOp;
/* parse to a tree; throws a readable Error */
DSA.parse = s => {
  const bad = String(s).replace(/[\s\dA-Za-z.+\-*/()–−—×÷]/g, ''); if (bad) throw Error(`“${bad[0]}” is not allowed. Use letters, numbers, + - * / and ( ).`);
  const tk = tokens(s); let i = 0; if (!tk.length) throw Error('Type an expression first.'); if (tk.length > 25) throw Error('Keep it to 25 symbols or fewer.');
  const mk = (t, l, r) => ({id: nid('e'), t, l, r});
  const atom = () => { const p = i, t = tk[i++]; if (t === undefined) throw Error('The expression ends too early.'); if (t === '(') { const e = ex(1); if (tk[i++] !== ')') throw Error('A ) is missing.'); return e; } if (t === '-') { const o = atom(), e = mk('-', null, o); e.pos = p; e.un = 1; return e; } if (isOp(t) || t === ')') throw Error(`“${t}” is in the wrong place.`); const e = mk(t); e.pos = p; return e; };
  const ex = m => { let l = atom(); while (i < tk.length && isOp(tk[i]) && prec(tk[i]) >= m) { const p = i, o = tk[i++], r = ex(prec(o) + 1); l = mk(o, l, r); l.pos = p; } return l; };
  const t = ex(1); if (i < tk.length) throw Error(tk[i] === ')' ? 'There is a ) without a (.' : `An operator is missing before “${tk[i]}”.`); return t;
};
const hasUnary = t => !!t && (t.un || hasUnary(t.l) || hasUnary(t.r));
const checkBin = s => { if (hasUnary(DSA.parse(s))) throw Error('Negative signs like -D are not handled by this algorithm. Use two-operand operators only.'); return tokens(s); };
const exprView = (inp, at, stack, out, outLabel) => {
  const n = [], w = 34; n.push(txt('lin', -20, 0, 'Input', 'lbl', 'end'));
  inp.forEach((t, i) => n.push(tile('in' + i, i * w, 0, t, i === at ? 'on' : i < at ? 'dim' : '', {w: 30, h: 34})));
  n.push(txt('lst', -20, 64, 'Stack', 'lbl', 'end'));
  n.push({id: 'sbox', k: 'frame', x: (Math.max(5, Math.ceil(inp.length / 2)) - 1) * w / 2, y: 64, w: Math.max(5, Math.ceil(inp.length / 2)) * w + 10, h: 44});
  stack.forEach((o, i) => n.push(tile(o.id, i * w, 64, o.t, o.s || '', {w: 30, h: 34})));
  if (stack.length) n.push({id: 'p_top', k: 'ptr', x: (stack.length - 1) * w, y: 90, t: 'top', dir: 'up'});
  if (out) { n.push(txt('lout', -20, 142, outLabel || 'Output', 'lbl', 'end')); out.forEach((o, i) => n.push(tile(o.id, i * w, 142, o.t, o.s || 'done', {w: 30, h: 34}))); }
  return n;
};
const convert = (expr, pre) => {
  let tk = checkBin(expr); const r = new Rec(['Read', 'Stack (top on right)', pre ? 'Output (right to left)' : 'Postfix output', 'Why']);
  const code = pre ? 'toPrefix' : 'toPostfix', open = pre ? ')' : '(', close = pre ? '(' : ')';
  if (pre) { r.add(`Write the expression down: ${b(tk.join(' '))}.`, {code, hl: ['rev'], n: exprView(tk, -1, [], [])}); tk = tk.slice().reverse(); r.add(`Reverse it: ${b(tk.join(' '))}. Because it is reversed, a ) now comes first and opens each group.`, {code, hl: ['rev'], n: exprView(tk, -1, [], []), major: 1}); }
  else r.add(`Start with an empty stack and an empty output. Read ${b(tk.join(' '))} from left to right.`, {code, hl: ['init'], n: exprView(tk, -1, [], [])});
  let st = [], out = []; const S = () => st.map(o => o.t).join(' ') || 'empty', O = () => out.map(o => o.t).join(' ') || '–';
  const add = (i, m, hl, o) => r.add(m, Object.assign({code, hl, n: exprView(tk, i, st.map(x => ({...x})), out.map(x => ({...x})))}, o));
  tk.forEach((t, i) => {
    st.forEach(o => o.s = ''); out.forEach(o => o.s = 'done');
    if (!isOp(t) && t !== '(' && t !== ')') { out.push({id: 'o' + i, t, s: 'on'}); r.row(t, S(), O(), 'operand goes to output'); add(i, `${b(t)} is an operand. Copy it straight to the output.`, ['operand'], {major: 1}); }
    else if (t === open) { st.push({id: 'o' + i, t, s: 'on'}); r.row(t, S(), O(), 'push ' + t); add(i, `${b(t)} opens a group. Push it and wait.`, ['open'], {major: 1}); }
    else if (t === close) {
      while (st.length && st[st.length - 1].t !== open) { const o = st.pop(); o.s = 'on'; out.push(o); add(i, `${b(t)} closes the group. Pop ${b(o.t)} to the output.`, ['close', 'until']); o.s = 'done'; }
      st.pop(); r.row(t, S(), O(), `pop until ${open}, drop both`); add(i, `The matching ${b(open)} is on top. Remove it without writing it. Parentheses never reach the output.`, ['drop'], {major: 1});
    } else {
      const pops = []; const go = () => st.length && (pre ? prec(st[st.length - 1].t) > prec(t) : prec(st[st.length - 1].t) >= prec(t));
      while (go()) { const o = st.pop(); pops.push(o.t); o.s = 'on'; out.push(o); add(i, `Read ${b(t)}. The top ${b(o.t)} has ${prec(o.t) > prec(t) ? 'higher' : 'equal'} priority, so it must be done first: pop it to the output.`, ['higher']); o.s = 'done'; }
      const top = st[st.length - 1]; st.push({id: 'o' + i, t, s: 'on'}); r.row(t, S(), O(), (pops.length ? 'pop ' + pops.join(' ') + ', then ' : '') + 'push ' + t);
      add(i, `${!top ? 'The stack is empty' : top.t === open ? `The top is ${b(open)}` : `The top ${b(top.t)} has ${prec(top.t) < prec(t) ? 'lower' : 'equal'} priority${pre && prec(top.t) === prec(t) ? ', and in this reversed method equal priority stays' : ''}`}. Push ${b(t)}.`, ['push'], {major: 1});
    }
  });
  if (st.length) { while (st.length) { const o = st.pop(); o.s = 'on'; out.push(o); add(tk.length, `No more input. Pop ${b(o.t)} to the output.`, ['flush']); o.s = 'done'; } r.row('end', 'empty', O(), 'pop everything left'); }
  if (pre) { const f = out.slice().reverse(); r.row('reverse', '', f.map(o => o.t).join(' '), 'final prefix'); out = f; add(tk.length, `Reverse the output to get the prefix expression: ${b(f.map(o => o.t).join(' '))}.`, ['back'], {major: 1}); return r.out(f.map(o => o.t).join(' ')); }
  add(tk.length, `Done. The postfix expression is ${b(O())}. It needs no parentheses.`, ['flush'], {major: 1});
  return r.out(O());
};
DSA.toPostfix = ({expr}) => convert(expr, false);
DSA.toPrefix = ({expr}) => convert(expr, true);
const num = x => String(Math.round(x * 100) / 100);
DSA.evalPostfix = ({expr, vars}) => {
  const bad = String(expr).replace(/[\s\dA-Za-z.+\-*/–−—×÷]/g, ''); if (bad) throw Error(`“${bad[0]}” does not belong in a postfix expression.`);
  let tk = /[\s]/.test(String(expr).trim()) ? tokens(expr) : (String(expr).replace(/[–−—]/g, '-').match(/[\dA-Za-z]|[-+*/]/g) || []);
  if (!tk.length) throw Error('Type a postfix expression first.'); if (tk.length > 21) throw Error('Keep it to 21 symbols or fewer.');
  const env = {}; String(vars || '').replace(/([A-Za-z])\s*(?:=|is)\s*(-?\d+(?:\.\d+)?)/g, (m, k, v) => env[k] = Number(v));
  const r = new Rec(['Read', 'Action', 'Stack (top on right)']); let st = [];
  const S = () => st.map(o => o.t).join('  ') || 'empty', add = (i, m, hl, o) => r.add(m, Object.assign({code: 'evalPostfix', hl, n: exprView(tk, i, st.map(x => ({...x})), null)}, o));
  add(-1, 'Start with an empty stack. This time the stack holds numbers, not operators.', ['init']);
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i]; st.forEach(o => o.s = '');
    if (!isOp(t)) {
      const v = /[A-Za-z]/.test(t) ? env[t] : Number(t); if (v === undefined) throw Error(`Give a value for ${t}, for example ${t}=2.`);
      st.push({id: 'r' + i, t: num(v), v, s: 'on'}); r.row(t, 'push ' + num(v), S()); add(i, `${b(t)}${/[A-Za-z]/.test(t) ? ' is ' + b(num(v)) + ', an' : ' is an'} operand. Push it.`, ['operand'], {major: 1});
    } else {
      if (st.length < 2) { r.row(t, 'error', S()); add(i, `${b(t)} needs two values but the stack has ${st.length}. This postfix expression is malformed, so evaluation stops.`, ['pop2'], {major: 1}); return r.out(null); }
      const y = st.pop(), x = st.pop(); if (t === '/' && y.v === 0) { r.row(t, 'divide by 0', S()); add(i, 'The right operand is 0, so this division has no answer.', ['d'], {major: 1}); return r.out(null); }
      add(i, `${b(t)} is an operator. Pop ${b(y.t)} (the right operand), then pop ${b(x.t)} (the left operand).`, ['pop2', 'pop1']);
      const v = t === '+' ? x.v + y.v : t === '-' ? x.v - y.v : t === '*' ? x.v * y.v : x.v / y.v;
      st.push({id: 'r' + i, t: num(v), v, s: 'on'}); r.row(t, `${x.t} ${t} ${y.t} = ${num(v)}, push`, S());
      add(i, `Work out ${b(`${x.t} ${t} ${y.t} = ${num(v)}`)} and push the result. The first value popped always goes on the right.`, [{'+': 'p', '-': 'm', '*': 't', '/': 'd'}[t]], {major: 1});
    }
  }
  if (st.length > 1) { add(tk.length, `The input has ended but ${b(st.length)} values are left. A correct postfix expression leaves exactly one.`, ['result'], {major: 1}); return r.out(null); }
  st[0].s = 'done'; add(tk.length, `The input has ended and one value is left on the stack. The answer is ${b(st[0].t)}.`, ['result'], {major: 1}); return r.out(st[0].v);
};
/* hand method: fully parenthesise, move operators, remove brackets */
DSA.byHand = ({expr, to}) => {
  const t = DSA.parse(expr); if (hasUnary(t)) throw Error('Use two-operand operators only here.');
  const r = new Rec(['Stage', 'Expression']); const done = new Set();
  const str = (x, raw) => !x.l ? x.t : done.has(x.id) ? (to === 'prefix' ? `(${x.t}${raw ? '' : ' '}${str(x.l)} ${str(x.r)})` : `(${str(x.l)} ${str(x.r)} ${x.t})`) : `(${str(x.l)} ${x.t} ${str(x.r)})`;
  const ops = []; const walk = x => { if (x.l) { walk(x.l); walk(x.r); ops.push(x); } }; walk(t);
  const lines = []; const push = (stage, s, m, o) => { lines.push({stage, s}); r.row(stage, s); r.add(m, Object.assign({n: lines.slice(-7).flatMap((l, i, A) => [txt('st' + (lines.length - A.length + i), 0, i * 38, l.s, 'expr' + (i === A.length - 1 ? ' hot' : ''), 'start')])}, o)); };
  push('Infix', tokens(expr).join(' '), 'Copy the infix expression.');
  push('1. Parenthesise', str(t), `Put brackets round every operation, * and / before + and −. There ${ops.length === 1 ? 'is 1 operator, so 1 pair' : 'are ' + ops.length + ' operators, so ' + ops.length + ' pairs'} of brackets.`, {major: 1});
  const depth = x => x.l ? 1 + Math.max(depth(x.l), depth(x.r)) : 0; ops.sort((p, q) => depth(p) - depth(q));
  ops.forEach(o => { done.add(o.id); push('2. Move operator', str(t), `Start from the innermost bracket. Move ${b(o.t)} to the ${to === 'prefix' ? 'front (its opening' : 'end (its closing'} bracket) of its own pair.`, {major: 1}); });
  const f = str(t).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim(); push('3. Remove brackets', f, `Remove all the brackets. The ${to} form is ${b(f)}. The operands stay in their original order.`, {major: 1});
  return r.out(f);
};
DSA.toBinary = ({n}) => {
  n = Math.min(255, Math.max(1, Math.floor(Number(n) || 26))); const n0 = n, r = new Rec(['Divide', 'Remainder', 'Stack (bottom → top)']); const st = []; let out = '';
  const view = () => [...stackCol(8, st, 0, -1), txt('o', 150, -80, out || ' ', 'big'), txt('ol', 150, -52, 'output', 'lbl')];
  r.add(`Convert ${b(n)} to binary. Keep dividing by 2 and push each remainder.`, {code: 'toBinary', hl: [], vars: {n}, n: view()});
  while (n > 0) { const m = n % 2, q = Math.floor(n / 2); st.push({id: nid('b'), t: String(m)}); r.row(`${n} ÷ 2 = ${q}`, m, st.map(o => o.t).join(' ')); r.add(`${b(`${n} ÷ 2 = ${q} remainder ${m}`)}. Push ${m}.`, {code: 'toBinary', hl: ['push', 'div'], vars: {n: q}, n: view(), major: 1}); n = q; }
  while (st.length) { const o = st.pop(); out += o.t; r.add(`Pop ${b(o.t)}. The last remainder pushed is the first one out, which is exactly the order binary needs.`, {code: 'toBinary', hl: ['pop'], vars: {n: 0, bits: out}, n: view()}); }
  r.steps[r.steps.length - 1].msg = `The stack is empty. ${b(n0 + ' in decimal is ' + out + ' in binary')}.`; r.steps[r.steps.length - 1].major = 1; return r.out(out);
};

/* ---------- Queue ---------- */
DSA.queueIdea = ({ops}) => {
  const r = new Rec(['Operation', 'Queue (front → rear)', 'Returned']); const q = []; const W = 78;
  const view = (hot, s, ex) => { const n = [{id: 'lane', k: 'frame', x: 2.5 * W, y: 0, w: 6 * W + 8, h: 50}]; q.forEach((o, i) => n.push(tile(o.id, i * W, 0, o.t, i === hot ? s : '', {w: 72, h: 38}))); if (q.length) { n.push(ptr('front', 0, 34)); n.push(Object.assign(ptr('rear', (q.length - 1) * W, q.length === 1 ? 58 : 34), {})); } return n.concat(ex || []); };
  const S = () => q.map(o => o.t).join(' ') || 'empty';
  r.add('An empty queue. New items join at the rear; items leave from the front.', {n: view(), op: -1, vars: {size: 0}});
  (ops || []).forEach((o, oi) => {
    const nm = o.op + '(' + (o.op === 'enqueue' ? o.val : '') + ')', add = (m, n) => r.add(m, {n, op: oi, major: 1, vars: {size: q.length}});
    if (o.op === 'enqueue') { if (q.length >= 6) { add('This lane holds 6 items. Dequeue one first.', view()); return; } q.push({id: nid('q'), t: String(o.val).slice(0, 7)}); r.row(nm, S(), '–'); add(`${b(nm)}: ${b(o.val)} joins at the rear.`, view(q.length - 1, 'on')); }
    else if (!q.length) { r.row(nm, 'empty', 'IllegalStateException'); add(`${b(nm)} on an empty queue throws ${b('IllegalStateException: queue is empty')}.`, view()); }
    else if (o.op === 'dequeue') { const x = q.shift(); r.row(nm, S(), x.t); add(`${b(nm)}: ${b(x.t)} has waited longest, so it leaves from the front and is returned.`, view(-1, '', [tile(x.id, -W * 1.15, 0, x.t, 'done', {w: 72, h: 38})])); }
    else { const i = o.op === 'getFront' ? 0 : q.length - 1; r.row(nm, S(), q[i].t); add(`${b(nm)} returns ${b(q[i].t)} without removing it.`, view(i, 'done')); }
  });
  return r.out(q.map(o => o.t));
};
DSA.queueOps = ({cap, ops}) => {
  let C = Math.min(8, Math.max(2, Number(cap) || 6)); const r = new Rec(['Operation', 'front', 'rear', 'size', 'Array', 'Returned']);
  let A = Array(C).fill(null), front = 0, rear = C - 1, size = 0;
  const vv = () => ({front, rear, size, 'objQ.length': C});
  const arr = () => A.map(x => x ? x.t : '_').join(' ');
  const view = (hot, s, ex) => {
    const n = [...slots(C, 0)]; const cx = (C - 1) * P / 2, R = C > 8 ? 96 : 78, cy = 78 + R + 24;
    A.forEach((o, i) => { if (o) n.push(tile(o.id, i * P, 0, o.t, i === hot ? s || 'on' : '')); });
    const same = front === rear; n.push(ptr('front', front * P, 38)); n.push(ptr('rear', rear * P, same ? 60 : 38));
    for (let i = 0; i < C; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / C, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); n.push({id: 'rs' + i, k: 'ring', x, y, t: A[i] ? A[i].t : '', s: i === hot ? s || 'on' : A[i] ? 'full' : ''}); n.push(txt('ri' + i, cx + (R - 32) * Math.cos(a), cy + (R - 32) * Math.sin(a) + 4, i, 'lbl')); }
    const lab = (nm, i, off) => { const a = -Math.PI / 2 + i * 2 * Math.PI / C; n.push(txt('rl' + nm, cx + (R + 44) * Math.cos(a), cy + (R + 34) * Math.sin(a) + 4 + off, nm, 'ptrt')); }; lab('front', front, same ? -8 : 0); lab('rear', rear, same ? 8 : 0);
    return n.concat(ex || []);
  };
  r.add(`A new queue: front = 0, size = 0, and rear = capacity − 1 = ${b(rear)}. Starting rear one step “behind” 0 means the first enqueue wraps it to index 0.`, {code: 'queueNew', hl: ['new'], vars: vv(), n: view(), op: -1});
  (ops || []).forEach((o, oi) => {
    const nm = o.op + '(' + (o.op === 'enqueue' ? o.val : '') + ')', add = (m, x) => r.add(m, Object.assign({op: oi, vars: vv()}, x));
    if (o.op === 'enqueue') {
      if (size >= 12 || (size === C && C * 2 > 16)) { add('This walkthrough stops here so the drawing stays readable. Dequeue something first.', {code: 'queueEnq', hl: [], n: view()}); return; }
      const it = {id: nid('q'), t: String(o.val).slice(0, 4)};
      if (size === C) {
        add(`${b(nm)}: size = objQ.length = ${C}, so the queue is full. ensureCapacity() must make room first.`, {code: 'queueGrow', hl: ['full'], n: view()});
        const old = A, B = Array(2 * C).fill(null); for (let i = 0; i < C; i++) { B[i] = old[front]; front = (front + 1) % C; } A = B; front = 0; rear = C - 1; C *= 2;
        add(`Create an array of ${b(C)} cells and copy from the ${b('front')} item onwards. The queue is now in order from index 0: front = 0, rear = ${rear}.`, {code: 'queueGrow', hl: ['double', 'copy', 'reset'], n: view()});
      }
      const pr = rear; rear = (rear + 1) % C; add(`${b(nm)}: move rear. (${pr} + 1) % ${C} = ${b(rear)}${rear < pr ? '. It wrapped round to the start of the array' : ''}.`, {code: 'queueEnq', hl: ['rear'], n: view()});
      A[rear] = it; size++; r.row(nm, front, rear, size, arr(), '–'); add(`Store ${b(it.t)} at index ${b(rear)} and add 1 to size.`, {code: 'queueEnq', hl: ['put', 'size'], n: view(rear), major: 1});
    } else if (!size) { r.row(nm, front, rear, size, arr(), 'exception'); add(`${b(nm)}: size is 0, so Java throws ${b('IllegalStateException: queue is empty')}.`, {code: o.op === 'dequeue' ? 'queueDeq' : 'queueFront', hl: ['under'], n: view(), major: 1}); }
    else if (o.op === 'dequeue') {
      const x = A[front], pf = front; add(`${b(nm)}: copy the front item, objQ[${front}] = ${b(x.t)}.`, {code: 'queueDeq', hl: ['take'], n: view(front)});
      A[front] = null; front = (front + 1) % C; size--; r.row(nm, front, rear, size, arr(), x.t); add(`Clear the cell, then move front: (${pf} + 1) % ${C} = ${b(front)}. Return ${b(x.t)}. No other item was moved.`, {code: 'queueDeq', hl: ['clear', 'front', 'size', 'ret'], n: view(), major: 1});
    } else { r.row(nm, front, rear, size, arr(), A[front].t); add(`${b(nm)} returns objQ[${front}] = ${b(A[front].t)}. Nothing moves.`, {code: 'queueFront', hl: ['ret'], n: view(front, 'done'), major: 1}); }
  });
  return r.out({front, rear, size, arr: A.map(x => x ? x.t : null)});
};
DSA.simulate = ({servers, arrivals, service}) => {
  const ar = vals(arrivals, 10).map(x => Number(x.v)), sv = vals(service, 10).map(x => Number(x.v)), K = Math.min(3, Math.max(1, Number(servers) || 2));
  if (ar.some(isNaN) || sv.some(isNaN)) throw Error('Use whole numbers only.'); if (!ar.length) throw Error('Give at least one arrival time.'); if (sv.length < ar.length) throw Error(`There are ${ar.length} clients but only ${sv.length} service times.`);
  if (ar.some((x, i) => x < 0 || (i && x < ar[i - 1]))) throw Error('Arrival times must go up.'); if (sv.some(x => x < 1)) throw Error('Service times must be at least 1.');
  const r = new Rec(['Time', 'Event', 'Queue']); const q = [], S = Array.from({length: K}, (_, i) => ({n: 'ABC'[i], c: null, stop: -1})), wait = []; let next = 0, served = 0;
  const W = 60; const view = hot => {
    const n = [{id: 'lane', k: 'frame', x: 2 * W, y: 0, w: 5 * W + 10, h: 48}, txt('ql', -34, -34, 'Queue', 'lbl', 'start')];
    q.forEach((c, i) => n.push(tile('c' + c, i * W, 0, c + 1, hot === c ? 'on' : '', {w: 52, h: 36})));
    S.forEach((s, i) => { const x = i * 108 + (4 * W - (K - 1) * 108) / 2; n.push({id: 'sv' + i, k: 'frame', x, y: 104, w: 92, h: 64}); n.push(txt('sn' + i, x, 156, 'Server ' + s.n, 'lbl')); n.push(txt('se' + i, x, 174, s.c === null ? 'idle' : 'until t = ' + s.stop, 'lbl')); if (s.c !== null) n.push(tile('c' + s.c, x, 104, s.c + 1, hot === s.c ? 'on' : '', {w: 52, h: 36})); });
    return n;
  };
  const Q = () => q.map(c => c + 1).join(' ') || 'empty'; let t = 0; const add = (m, hl, hot) => r.add(`Time ${b(t)}. ${m}`, {code: 'simLoop', hl, vars: {t, 'in queue': q.length, finished: served}, n: view(hot), major: 1});
  r.add(`${b(ar.length)} clients, ${b(K)} server${K > 1 ? 's' : ''}. Each tick: first check for an arrival, then check every server in turn.`, {code: 'simLoop', hl: ['t'], vars: {t: 0}, n: view()});
  for (; t < 500 && served < ar.length; t++) {
    while (next < ar.length && ar[next] === t) { q.push(next); r.row(t, `Client ${next + 1} arrives`, Q()); add(`Client ${b(next + 1)} arrives and joins the rear of the queue.`, ['arr', 'add'], next); next++; }
    S.forEach(s => {
      if (s.c !== null && s.stop === t) { const c = s.c; s.c = null; served++; r.row(t, `Server ${s.n} finishes client ${c + 1}`, Q()); add(`Server ${b(s.n)} finishes client ${b(c + 1)} and becomes idle.`, ['stop']); }
      if (s.c === null && q.length) { const c = q.shift(); s.c = c; s.stop = t + sv[c]; wait[c] = t - ar[c]; r.row(t, `Server ${s.n} starts client ${c + 1} (until ${s.stop})`, Q()); add(`Server ${b(s.n)} is idle and the queue is not empty. Dequeue client ${b(c + 1)}; service takes ${sv[c]}, so it ends at ${b(s.stop)}. It waited ${b(wait[c])}.`, ['idle', 'deq', 'start'], c); }
    });
  }
  const avg = wait.reduce((x, y) => x + y, 0) / wait.length; r.add(`All clients are served. Waiting times: ${wait.map((w, i) => `client ${i + 1} = ${w}`).join(', ')}. ${b('Average wait = ' + num(avg))}. This is the kind of statistic a queue simulation is for.`, {code: 'simLoop', hl: [], vars: {t: t - 1, finished: served}, n: view(), major: 1});
  return r.out(avg);
};

/* ---------- Recursion ---------- */
DSA.recur = ({fn, x, n}) => {
  x = Math.floor(Number(x)); n = Math.floor(Number(n)); const r = new Rec(fn === 'fib' ? ['Call', 'Returns'] : ['Line', 'Working']);
  if (isNaN(n)) throw Error('Type a whole number.'); if (n < 0) throw Error('n must be 0 or more, or the base case is never reached.');
  if (fn === 'fib') {
    n = Math.min(6, n); const mk = k => { const o = {id: nid('f'), k, l: null, r: null}; if (k > 2) { o.l = mk(k - 1); o.r = mk(k - 2); } return o; }; const root = mk(n); let X = 0; (function lay(o, d) { if (o.l) lay(o.l, d + 1); if (!o.l) { o.x = X * 66; X++; } if (o.r) lay(o.r, d + 1); if (o.l) o.x = (o.l.x + o.r.x) / 2; o.y = d * 66; })(root, 0);
    let calls = 0; const st = {}, seen = []; const view = cur => { const N = [], E = []; seen.forEach(o => { N.push({id: o.id, k: 'pill', x: o.x, y: o.y, t: `fib(${o.k})`, s: o === cur ? 'on' : o.v !== undefined ? 'done' : '', sub: o.v !== undefined ? '= ' + o.v : ''}); if (o.l && seen.includes(o.l)) E.push({a: o.id, b: o.l.id}); if (o.r && seen.includes(o.r)) E.push({a: o.id, b: o.r.id}); }); return {n: N, e: E}; };
    const go = o => { calls++; seen.push(o); if (!o.l) { r.add(`Call ${b(`fib(${o.k})`)}. This is a base case.`, Object.assign({code: 'fib', hl: [o.k ? 'test1' : 'test0'], vars: {n: o.k, 'calls so far': calls}}, view(o))); o.v = o.k ? 1 : 0; r.row(`fib(${o.k})`, `${o.v}  (base case)`); r.add(`It returns ${b(o.v)} at once.`, Object.assign({code: 'fib', hl: [o.k ? 'base1' : 'base0'], vars: {n: o.k, 'calls so far': calls}}, view(o))); return o.v; }
      r.add(`Call ${b(`fib(${o.k})`)}. It needs fib(${o.k - 1}) first, then fib(${o.k - 2}).`, Object.assign({code: 'fib', hl: ['rec'], vars: {n: o.k, 'calls so far': calls}}, view(o))); const p = go(o.l), q = go(o.r); o.v = p + q; r.row(`fib(${o.k})`, `${p} + ${q} = ${o.v}`); r.add(`Both parts are back: ${b(`fib(${o.k}) = ${p} + ${q} = ${o.v}`)}.`, Object.assign({code: 'fib', hl: ['rec'], vars: {n: o.k, 'calls so far': calls}, major: 1}, view(o))); return o.v; };
    const v = go(root); r.steps[r.steps.length - 1].msg += ` It took ${b(calls)} calls; the same values were worked out again and again.`; return r.out(v);
  }
  const F = {sum: {code: 'sumSquares', call: k => `jumlahKuasaDua(${k}, ${n})`}, fact: {code: 'fact', call: k => `fact(${k})`}, power: {code: 'power2', call: k => `power2(${x}, ${k})`}}[fn];
  let ks = []; if (fn === 'sum') { if (isNaN(x)) throw Error('Type a whole number for m.'); if (x > n) throw Error('m must not be bigger than n.'); if (n - x > 7) throw Error('Keep n − m at 7 or less so the diagram fits.'); for (let k = x; k <= n; k++) ks.push(k); } else { if (n > 7) throw Error('Keep n at 7 or less so the diagram fits.'); if (fn === 'power' && isNaN(x)) throw Error('Type a whole number for x.'); for (let k = n; k >= 0; k--) ks.push(k); }
  const base = fn === 'sum' ? n * n : 1, L = ks.length; const body = (k, i) => i === L - 1 ? (fn === 'sum' ? `${k} * ${k}` : 'return 1') : fn === 'sum' ? `${k} * ${k} + ${F.call(k + 1)}` : fn === 'fact' ? `fact(${k - 1}) * ${k}` : `${x} * ${F.call(k - 1)}`;
  const ret = []; const bw = fn === 'sum' ? 266 : 178; const view = (up, cur) => { const N = [], E = []; for (let i = 0; i <= up; i++) { const X = i * 40, Y = i * 62; N.push({id: 'c' + i, k: 'call', x: X, y: Y, w: bw, h: 34, t: body(ks[i], i), s: i === cur ? 'on' : ret[i] !== undefined ? 'done' : ''}); if (i) { E.push({a: 'c' + (i - 1), b: 'c' + i, ax: 30, ay: 17, bx: -10, by: -17, arrow: 1}); N.push(txt('a' + i, X + 6, Y - 27, fn === 'sum' ? 'm = ' + ks[i] : 'n = ' + ks[i], 'lbl', 'start')); } if (ret[i] !== undefined) { N.push(txt('r' + i, X - bw / 2 - (i ? 34 : 0), Y - (i ? 12 : 26), (i ? '' : 'answer: ') + ret[i], 'retv', i ? 'end' : 'start')); if (i) E.push({a: 'c' + i, b: 'c' + (i - 1), ax: -bw / 2, ay: 0, bx: -bw / 2 + 14, by: 17, arrow: 1, elbow: 1, s: 'ret'}); } } return {n: N, e: E}; };
  r.row('Call', F.call(ks[0])); let pre = '', post = '';
  for (let i = 0; i < L; i++) { const last = i === L - 1; if (!last) { if (fn === 'sum') pre += `${ks[i] ** 2} + `; else if (fn === 'fact') post = ` × ${ks[i]}` + post; else pre += `${x} × `; r.row('=', pre + (fn === 'sum' ? F.call(ks[i + 1]) : F.call(ks[i + 1])) + post); } else r.row('base', pre + base + post);
    r.add(last ? `${b(F.call(ks[i]))} reaches the ${b('base case')}. No more calls: it can answer by itself.` : `${b(F.call(ks[i]))} is not the base case. It stops and waits for ${b(F.call(ks[i + 1]))}.`, Object.assign({code: F.code, hl: [last ? 'base' : 'rec'], vars: {[fn === 'sum' ? 'm' : 'n']: ks[i], 'calls waiting': i}, major: last ? 1 : 0}, view(i, i))); }
  let v = base; ret[L - 1] = v; r.add(`The base case returns ${b(v)} to the call above it. Now the answers come back in reverse order.`, Object.assign({code: F.code, hl: ['base'], vars: {'calls waiting': L - 1}}, view(L - 1, L - 1)));
  for (let i = L - 2; i >= 0; i--) { const p = v; v = fn === 'sum' ? ks[i] ** 2 + v : fn === 'fact' ? v * ks[i] : x * v; ret[i] = v; const w = fn === 'sum' ? `${ks[i] ** 2} + ${p} = ${v}` : fn === 'fact' ? `${p} × ${ks[i]} = ${v}` : `${x} × ${p} = ${v}`; r.row('return', w); r.add(`${b(F.call(ks[i]))} wakes up: ${b(w)}. ${i ? 'It returns this to its caller.' : 'This is the final answer.'}`, Object.assign({code: F.code, hl: ['rec'], vars: {[fn === 'sum' ? 'm' : 'n']: ks[i], 'calls waiting': i}, major: 1}, view(L - 1, i))); }
  return r.out(v);
};

/* ---------- Linked list ---------- */
const LW = 108;
const listScene = (nodes, ptrs, o) => { // nodes: [{id,t,next,x,y,s}]
  o = o || {}; const N = [], E = [], by = {}; nodes.forEach(n => by[n.id] = n);
  nodes.forEach(n => { N.push({id: n.id, k: 'lnode', x: n.x, y: n.y, t: n.t, s: n.s || '', nul: !n.next}); if (n.next && by[n.next]) { const m = by[n.next], near = m.y === n.y && m.x - n.x > 0 && m.x - n.x <= LW + 1; E.push({a: n.id, b: m.id, ax: 26, ay: 0, bx: m.y !== n.y ? (m.y < n.y ? -20 : -20) : near ? -38 : -14, by: m.y < n.y ? 19 : m.y > n.y ? -19 : near ? 0 : 19, arrow: 1, curve: near || m.y !== n.y ? 0 : 46, s: n.hot || ''}); } });
  const used = {}; Object.entries(ptrs).forEach(([k, id]) => { if (!id || !by[id]) return; const m = by[id], up = k === 'first' || k === 'last' || k === 'top' || k === 'front'; const key = id + up; used[key] = (used[key] || 0) + 1; N.push({id: 'p_' + k, k: 'ptr', x: m.x - 12, y: m.y + (up ? -24 - (used[key] - 1) * 22 : 24 + (used[key] - 1) * 22), t: k, dir: up ? 'down' : 'up'}); });
  return {n: N, e: E};
};
DSA.listScene = listScene;
DSA.listOps = ({init, ops}) => {
  const r = new Rec(['Operation', 'List', 'size', 'Returned']); let L = vals(init || '', 7).map(v => ({id: v.id, t: v.t.slice(0, 5)}));
  const S = () => '[' + L.map(x => x.t).join(', ') + ']', LIM = 7;
  const scene = (o) => { o = o || {}; const ns = L.map((x, i) => ({id: x.id, t: x.t, next: L[i + 1] ? L[i + 1].id : null, x: i * LW, y: 0, s: o.s && o.s[x.id] || ''})).concat(o.extra || []); if (o.fix) o.fix(Object.fromEntries(ns.map(n => [n.id, n]))); const p = {first: L[0] && L[0].id, last: L.length ? L[L.length - 1].id : null, ...(o.p || {})}; return listScene(ns, p); };
  r.add(L.length ? `The list is ${b(S())}. ${b('first')} points to the first node and ${b('last')} to the last. A crossed link is null.` : 'An empty list: first and last are both null.', Object.assign({code: 'llFields', hl: [], vars: {size: L.length}, op: -1}, scene()));
  (ops || []).forEach((o, oi) => {
    const add = (m, code, hl, sc, x) => r.add(m, Object.assign({code, hl, op: oi, vars: {size: L.length}}, sc, x)); let i = Math.floor(Number(o.i)); const v = String(o.val === undefined ? '' : o.val).slice(0, 5); let op = o.op;
    const nm = `${op}(${op === 'add' ? i + ', ' + v : op === 'remove' ? i : op === 'addFirst' || op === 'addLast' || op === 'indexOf' ? v : ''})`;
    if (['addFirst', 'addLast', 'add'].includes(op) && L.length >= LIM) { add('The drawing holds 7 nodes. Remove one first.', 'llFields', [], scene()); return; }
    if (op === 'add') { if (isNaN(i) || i < 0) i = 0; if (i === 0) { add(`${b(nm)}: index 0 is the front, so this is just addFirst.`, 'llAdd', ['edge'], scene()); op = 'addFirst'; } else if (i >= L.length) { add(`${b(nm)}: the index is past the last node, so this is just addLast.`, 'llAdd', ['edge'], scene()); op = 'addLast'; } }
    if (op === 'remove') { if (isNaN(i) || i < 0 || i >= L.length) { r.row(nm, S(), L.length, 'null'); add(`${b(nm)}: that index is outside 0 to ${L.length - 1}, so return null.`, 'llRemove', ['range'], scene(), {major: 1}); return; } if (i === 0) { add(`${b(nm)}: index 0 means removeFirst.`, 'llRemove', ['edge'], scene()); op = 'removeFirst'; } else if (i === L.length - 1) { add(`${b(nm)}: that is the last index, so use removeLast.`, 'llRemove', ['edge'], scene()); op = 'removeLast'; } }
    const nw = {id: nid('l'), t: v}; const ex = (x, next, hot) => ({id: nw.id, t: v, next, x, y: 84, s: 'on', hot});
    if (op === 'addFirst') {
      const old = L[0] && L[0].id; add(`${b(nm)}: create the new node. Its next is still null.`, 'llAddFirst', ['new'], scene({extra: [ex(0, null)], p: {newNode: nw.id}}));
      add(old ? `${b('newNode.next = first')}. Link the new node to the old first node ${b('before')} moving first, or the rest of the list is lost.` : `${b('newNode.next = first')}. first is null, so next stays null.`, 'llAddFirst', ['link'], scene({extra: [ex(0, old || null, 'on')], p: {newNode: nw.id}}));
      L.unshift(nw); r.row(nm, S(), L.length, '–'); add(`${b('first = newNode')} and size++.${L.length === 1 ? ' last was null, so last = first too.' : ''} The list is ${b(S())}.`, 'llAddFirst', L.length === 1 ? ['first', 'size', 'last'] : ['first', 'size'], scene({s: {[nw.id]: 'on'}}), {major: 1});
    } else if (op === 'addLast') {
      if (!L.length) { L.push(nw); r.row(nm, S(), 1, '–'); add(`${b(nm)}: the list is empty, so the new node is both first and last.`, 'llAddLast', ['empty', 'only', 'size'], scene({s: {[nw.id]: 'on'}}), {major: 1}); return; }
      const lst = L[L.length - 1], px = L.length * LW; add(`${b(nm)}: create the node and link it: ${b('last.next = new Node(o)')}. No walking is needed because we keep last.`, 'llAddLast', ['link'], scene({extra: [{...ex(px, null), y: 0}], fix: m => { m[lst.id].next = nw.id; m[lst.id].hot = 'on'; }}));
      L.push(nw); r.row(nm, S(), L.length, '–'); add(`${b('last = last.next')} moves last onto the new node, then size++.`, 'llAddLast', ['last', 'size'], scene({s: {[nw.id]: 'on'}}), {major: 1});
    } else if (op === 'add') {
      let c = 0; add(`${b(nm)}: start at the first node. We need the node just ${b('before')} index ${i}.`, 'llAdd', ['start'], scene({p: {current: L[0].id}, s: {[L[0].id]: 'cmp'}}));
      for (let k = 1; k < i; k++) { c++; add(`Walk: current = current.next. current is now index ${b(c)}.`, 'llAdd', ['walk'], scene({p: {current: L[c].id}, s: {[L[c].id]: 'cmp'}})); }
      const cur = L[c], tm = L[c + 1], X = (c + .5) * LW; add(`${b('temp = current.next')} remembers the rest of the list.`, 'llAdd', ['temp'], scene({p: {current: cur.id, temp: tm.id}, s: {[cur.id]: 'cmp'}}));
      add(`${b('current.next = new Node(o)')}. Only temp is holding the rest now.`, 'llAdd', ['link1'], scene({extra: [ex(X, null)], p: {current: cur.id, temp: tm.id}, s: {[cur.id]: 'cmp'}, fix: m => { m[cur.id].next = nw.id; m[cur.id].hot = 'on'; }}));
      add(`${b('(current.next).next = temp')} joins the new node to the rest.`, 'llAdd', ['link2'], scene({extra: [ex(X, tm.id, 'on')], p: {current: cur.id, temp: tm.id}, s: {[cur.id]: 'cmp'}, fix: m => { m[cur.id].next = nw.id; }}));
      L.splice(i, 0, nw); r.row(nm, S(), L.length, '–'); add(`size++. ${b(v)} is now at index ${b(i)}, and no other element was shifted.`, 'llAdd', ['size'], scene({s: {[nw.id]: 'on'}}), {major: 1});
    } else if (op === 'removeFirst') {
      if (!L.length) { r.row(nm, '[]', 0, 'null'); add(`${b(nm)}: the list is empty, return null.`, 'llRemoveFirst', ['empty'], scene(), {major: 1}); return; }
      const x = L[0]; add(`${b(nm)}: ${b('temp = first')} keeps hold of ${b(x.t)} so we can return it.`, 'llRemoveFirst', ['temp'], scene({p: {temp: x.id}, s: {[x.id]: 'on'}}));
      L.shift(); r.row(nm, S(), L.length, x.t); add(`${b('first = first.next')} and size--. ${L.length ? 'Nothing points to the old node any more, so Java’s garbage collector frees it.' : 'first is null now, so last must be set to null too.'} Return ${b(x.t)}.`, 'llRemoveFirst', L.length ? ['first', 'size', 'ret'] : ['first', 'size', 'last', 'ret'], scene({extra: [{id: x.id, t: x.t, next: null, x: 0, y: 84, s: 'dim'}], p: {temp: x.id}}), {major: 1});
    } else if (op === 'removeLast') {
      if (!L.length) { r.row(nm, '[]', 0, 'null'); add(`${b(nm)}: the list is empty, return null.`, 'llRemoveLast', ['empty'], scene(), {major: 1}); return; }
      if (L.length === 1) { const x = L.pop(); r.row(nm, S(), 0, x.t); add(`${b(nm)}: only one node, so removeFirst() does the job. first and last are both null.`, 'llRemoveLast', ['one'], scene(), {major: 1}); return; }
      let c = 0; add(`${b(nm)}: a singly linked list cannot step backwards, so walk from first to find the node before last.`, 'llRemoveLast', ['start'], scene({p: {current: L[0].id}, s: {[L[0].id]: 'cmp'}}));
      while (c < L.length - 2) { c++; add(`current.next is not last yet. Move current to index ${b(c)}.`, 'llRemoveLast', ['walk'], scene({p: {current: L[c].id}, s: {[L[c].id]: 'cmp'}})); }
      const x = L[L.length - 1]; add(`current.next is last. Keep the old last node in temp.`, 'llRemoveLast', ['temp'], scene({p: {current: L[c].id, temp: x.id}, s: {[L[c].id]: 'cmp', [x.id]: 'on'}}));
      L.pop(); r.row(nm, S(), L.length, x.t); add(`${b('last = current')} and ${b('last.next = null')}. Return ${b(x.t)}. The walk makes this O(n).`, 'llRemoveLast', ['last', 'cut', 'size', 'ret'], scene({extra: [{id: x.id, t: x.t, next: null, x: (c + 1) * LW, y: 84, s: 'dim'}], p: {temp: x.id}}), {major: 1});
    } else if (op === 'remove') {
      let c = 0; add(`${b(nm)}: start at first and find the node before index ${i}.`, 'llRemove', ['start'], scene({p: {previous: L[0].id}, s: {[L[0].id]: 'cmp'}}));
      for (let k = 1; k < i; k++) { c++; add(`Walk: previous is now index ${b(c)}.`, 'llRemove', ['walk'], scene({p: {previous: L[c].id}, s: {[L[c].id]: 'cmp'}})); }
      const x = L[i]; add(`${b('current = previous.next')} is the node to remove: ${b(x.t)}.`, 'llRemove', ['cur'], scene({p: {previous: L[c].id, current: x.id}, s: {[x.id]: 'on', [L[c].id]: 'cmp'}}));
      const nx = L[i + 1].id; add(`${b('previous.next = current.next')} makes the link jump over ${b(x.t)}.`, 'llRemove', ['skip'], scene({p: {previous: L[c].id, current: x.id}, s: {[x.id]: 'on', [L[c].id]: 'cmp'}, fix: m => { m[L[c].id].next = nx; m[L[c].id].hot = 'on'; }}));
      L.splice(i, 1); r.row(nm, S(), L.length, x.t); add(`size-- and return ${b(x.t)}. The list is ${b(S())}.`, 'llRemove', ['size', 'ret'], scene(), {major: 1});
    } else if (op === 'indexOf') {
      let f = -1; for (let k = 0; k < L.length; k++) { const ok = L[k].t === v; if (ok) { f = k; r.row(nm, S(), L.length, k); } add(`Index ${b(k)}: is ${b(L[k].t)} equal to ${b(v)}? ${ok ? 'Yes. Return ' + b(k) + '.' : 'No, follow the link.'}`, 'llIndexOf', ok ? ['found'] : ['cmp', 'next'], scene({p: {current: L[k].id}, s: {[L[k].id]: ok ? 'done' : 'cmp'}}), {major: ok ? 1 : 0}); if (ok) break; }
      if (f < 0) { r.row(nm, S(), L.length, -1); add(`No match in the whole list. Return ${b('-1')}.`, 'llIndexOf', ['none'], scene(), {major: 1}); }
    }
  });
  return r.out(L.map(x => x.t));
};
DSA.lstackOps = ({ops}) => {
  const r = new Rec(['Operation', 'From top', 'Returned']); let L = []; const S = () => L.map(x => x.t).join(' → ') || 'empty';
  const scene = o => { o = o || {}; const ns = L.map((x, i) => ({id: x.id, t: x.t, next: L[i + 1] ? L[i + 1].id : null, x: i * LW, y: 0, s: o.s && o.s[x.id] || ''})).concat(o.extra || []); return listScene(ns, {top: L[0] && L[0].id, ...(o.p || {})}); };
  r.add('An empty linked stack: top is null. There is no array, so it can never be “full”.', Object.assign({code: 'lsNode', hl: [], vars: {size: 0}, op: -1}, scene()));
  (ops || []).forEach((o, oi) => { const nm = `${o.op}(${o.op === 'push' ? o.val : ''})`, add = (m, code, hl, sc, x) => r.add(m, Object.assign({code, hl, op: oi, vars: {size: L.length}}, sc, x));
    if (o.op === 'push') { if (L.length >= 6) { add('The drawing holds 6 nodes. Pop one first.', 'lsPush', [], scene()); return; } const nw = {id: nid('s'), t: String(o.val).slice(0, 5)}; add(`${b(nm)}: new Node(object, top). The new node’s next is set to the current top straight away.`, 'lsPush', ['push'], scene({extra: [{id: nw.id, t: nw.t, next: L[0] ? L[0].id : null, x: 0, y: 84, s: 'on', hot: 'on'}]})); L.unshift(nw); r.row(nm, S(), '–'); add(`top now refers to the new node, and size is ${b(L.length)}. Push at the front of the list is O(1).`, 'lsPush', ['push', 'size'], scene({s: {[nw.id]: 'on'}}), {major: 1}); }
    else if (!L.length) { r.row(nm, 'empty', 'NoSuchElementException'); add(`${b(nm)}: size is 0, so it throws ${b('NoSuchElementException')}.`, o.op === 'pop' ? 'lsPop' : 'lsPeek', ['under'], scene(), {major: 1}); }
    else if (o.op === 'peek') { r.row(nm, S(), L[0].t); add(`${b(nm)} returns top.object = ${b(L[0].t)}.`, 'lsPeek', ['ret'], scene({s: {[L[0].id]: 'done'}}), {major: 1}); }
    else { const x = L[0]; add(`${b(nm)}: save the value ${b(x.t)} in oldTop.`, 'lsPop', ['old'], scene({s: {[x.id]: 'on'}})); L.shift(); r.row(nm, S(), x.t); add(`${b('top = top.next')} drops the old node. Return ${b(x.t)}.`, 'lsPop', ['move', 'size', 'ret'], scene({extra: [{id: x.id, t: x.t, next: null, x: 0, y: 84, s: 'dim'}]}), {major: 1}); } });
  return r.out(L.map(x => x.t));
};
DSA.lqueueOps = ({ops}) => {
  const r = new Rec(['Operation', 'Queue (front → rear)', 'Returned']); let L = []; const W = 124, S = () => L.map(x => x.t).join(' ') || 'empty';
  const scene = (o) => { o = o || {}; const all = [{id: 'head', t: 'head', dummy: 1}, ...L], N = [], E = []; const X = i => i * W; all.forEach((x, i) => N.push({id: x.id, k: 'dnode', x: X(i), y: 0, t: x.t, s: x.dummy ? 'dim' : o.s && o.s[x.id] || ''})); (o.extra || []).forEach(x => N.push(x)); const k = all.length;
    if (!o.noLinks) { for (let i = 0; i < k - 1; i++) { E.push({a: all[i].id, b: all[i + 1].id, ax: 36, ay: -7, bx: -48, by: -7, arrow: 1}); E.push({a: all[i + 1].id, b: all[i].id, ax: -36, ay: 7, bx: 48, by: 7, arrow: 1}); } if (k > 1) { E.push({a: all[k - 1].id, b: 'head', ax: 36, ay: -19, bx: -20, by: -19, arrow: 1, curve: -44}); E.push({a: 'head', b: all[k - 1].id, ax: -36, ay: 19, bx: 20, by: 19, arrow: 1, curve: 44}); } }
    (o.edges || []).forEach(e => E.push(e)); if (L.length) { N.push({id: 'p_front', k: 'ptr', x: W, y: 72, t: 'front', dir: 'none'}); N.push({id: 'p_rear', k: 'ptr', x: L.length * W, y: L.length === 1 ? 94 : 72, t: 'rear', dir: 'none'}); } return {n: N, e: E}; };
  r.add('An empty linked queue. The dummy node head holds no data, and both its links point back to itself. After this, head.next is always the front and head.prev is always the rear.', Object.assign({code: 'lqFields', hl: [], vars: {size: 0}, op: -1}, scene()));
  (ops || []).forEach((o, oi) => { const nm = `${o.op}(${o.op === 'enqueue' ? o.val : ''})`, add = (m, code, hl, sc, x) => r.add(m, Object.assign({code, hl, op: oi, vars: {size: L.length}}, sc, x));
    if (o.op === 'enqueue') { if (L.length >= 5) { add('The drawing holds 5 nodes. Dequeue one first.', 'lqEnq', [], scene()); return; } const nw = {id: nid('q'), t: String(o.val).slice(0, 5)}, rear = L.length ? L[L.length - 1].id : 'head'; const nn = {id: nw.id, k: 'dnode', x: (L.length + 1) * W, y: 0, t: nw.t, s: 'on'};
      add(`${b(nm)}: make the node with prev = head.prev (${L.length ? 'the old rear, ' + b(L[L.length - 1].t) : 'head itself'}) and next = head. The rest of the list has not changed yet.`, 'lqEnq', ['enq'], scene({extra: [{...nn, y: 110}], edges: [{a: nw.id, b: rear, ax: -36, ay: 0, bx: 20, by: 19, arrow: 1, s: 'on'}]})); L.push(nw); r.row(nm, S(), '–'); add(`Then ${b('head.prev.next')} (the old rear’s next) and ${b('head.prev')} are both set to the new node. It is now the rear.`, 'lqEnq', ['enq', 'size'], scene({s: {[nw.id]: 'on'}}), {major: 1}); }
    else if (!L.length) { r.row(nm, 'empty', 'IllegalStateException'); add(`${b(nm)}: size is 0, so it throws ${b('IllegalStateException: the queue is empty')}.`, o.op === 'dequeue' ? 'lqDeq' : 'lqFront', ['under'], scene(), {major: 1}); }
    else if (o.op === 'dequeue') { const x = L[0]; add(`${b(nm)}: the front is head.next, so take ${b(x.t)}.`, 'lqDeq', ['take'], scene({s: {[x.id]: 'on'}})); L.shift(); r.row(nm, S(), x.t); add(`${b('head.next = head.next.next')} skips it going forwards; ${b('head.next.prev = head')} fixes the link going back. Return ${b(x.t)}.`, 'lqDeq', ['skip', 'back', 'size', 'ret'], scene(), {major: 1}); }
    else { r.row(nm, S(), L[0].t); add(`${b(nm)} returns head.next.object = ${b(L[0].t)}.`, 'lqFront', ['ret'], scene({s: {[L[0].id]: 'done'}}), {major: 1}); } });
  return r.out(L.map(x => x.t));
};
DSA.memory = () => {
  const data = {1: 'S', 3: 'K', 4: 'U', 5: 'U', 6: 'R', 7: 'S'}, link = {1: 4, 3: 5, 4: 7, 5: 6, 6: 1, 7: 0}, r = new Rec(['Location', 'data', 'link', 'Word so far']); let at = 3, w = '';
  const view = cur => { const N = [txt('h1', 0, -30, 'data', 'lbl'), txt('h2', 96, -30, 'link', 'lbl'), txt('bg', -150, 60, 'begin', 'lbl'), tile('bgv', -150, 84, 3, '', {w: 44, h: 30})]; for (let i = 1; i <= 8; i++) { const y = (i - 1) * 32; N.push(txt('ix' + i, -40, y + 5, i, 'lbl')); N.push({id: 'd' + i, k: 'slot', x: 0, y, w: 56, h: 30}); N.push({id: 'k' + i, k: 'slot', x: 96, y, w: 56, h: 30}); if (data[i]) { N.push(tile('td' + i, 0, y, data[i], i === cur ? 'on' : '', {w: 52, h: 26})); N.push(tile('tk' + i, 96, y, link[i], i === cur ? 'cmp' : '', {w: 52, h: 26})); } } N.push(txt('ww', -150, 190, w || ' ', 'big')); return N; };
  r.add('One list stored in two arrays. begin = 3 says the list starts at location 3. The items are not in order in memory.', {n: view(0), vars: {begin: 3}});
  while (at) { w += data[at]; r.row(at, data[at], link[at] || '0 (NULL)', w); r.add(`Location ${b(at)}: data is ${b(data[at])}. ${link[at] ? `link says the next item is at location ${b(link[at])}.` : `link is ${b(0)}, which means NULL, so the list ends. It spells ${b(w)}.`}`, {n: view(at), vars: {location: at}, major: 1}); at = link[at]; }
  return r.out(w);
};
}
if (typeof module !== 'undefined') module.exports = DSA;
