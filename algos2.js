/* Step generators, part 2: trees and sorting. */
{
const D = typeof DSA !== 'undefined' ? DSA : require('./algos1.js');
const {esc, b, nid, vals, Rec, P, tile, ptr, txt, slots, join} = D;
const X = 46, Y = 62;
/* in-order layout: never overlaps, keeps left/right obvious */
const layout = root => { let i = 0; (function go(t, d) { if (!t) return; go(t.l, d + 1); t.x = i++ * X; t.y = d * Y; go(t.r, d + 1); })(root, 0); return i; };
const each = (t, f) => { if (t) { each(t.l, f); f(t); each(t.r, f); } };
const treeScene = (root, st, extra, subs) => { layout(root); const n = [], e = []; each(root, t => { n.push({id: t.id, k: 'circ', x: t.x, y: t.y, t: t.t, s: st && st[t.id] || '', sub: subs ? subs(t) : ''}); [t.l, t.r].forEach(c => c && e.push({a: t.id, b: c.id, s: st && st[t.id + c.id] || ''})); }); return {n: n.concat(extra || []), e}; };
const orders = {pre: (t, o) => { if (t) { o.push(t.t); orders.pre(t.l, o); orders.pre(t.r, o); } return o; }, in: (t, o) => { if (t) { orders.in(t.l, o); o.push(t.t); orders.in(t.r, o); } return o; }, post: (t, o) => { if (t) { orders.post(t.l, o); orders.post(t.r, o); o.push(t.t); } return o; }};
D.order = (root, k) => orders[k](root, []);
const clone = t => t ? {...t, l: clone(t.l), r: clone(t.r)} : null;
const mkBST = list => { let root = null; list.forEach(v => { const n = {id: v.id, t: v.t, v: v.v, l: null, r: null}; if (!root) { root = n; return; } let p = root; for (;;) { if (v.v === p.v) return; const s = v.v < p.v ? 'l' : 'r'; if (p[s]) p = p[s]; else { p[s] = n; return; } } }); return root; };
D.mkBST = mkBST; D.treeScene = treeScene; D.eachNode = each;
const pathSt = path => { const s = {}; path.forEach((p, i) => { s[p.id] = i === path.length - 1 ? 'on' : 'cmp'; if (i) s[path[i - 1].id + p.id] = 'on'; }); return s; };
const key = (it, at) => [tile('key', at ? at.x : 0, -64, it.t, 'on', {w: 40, h: 32})];

/* BST: a list of operations on one tree */
D.bstOps = ({init, ops, repl}) => {
  const r = new Rec(['Operation', 'Path / what happens', 'Preorder after']); let root = mkBST(vals(init || '', 15)); const pr = () => D.order(root, 'pre').join(' ') || 'empty';
  r.add(root ? `The starting tree. In every node, smaller keys are on the left and larger keys are on the right.` : 'An empty tree: root is null.', Object.assign({code: 'bstNode', hl: [], op: -1}, treeScene(root)));
  (ops || []).forEach((o, oi) => {
    const it = vals(o.val, 1)[0]; if (!it) return; if (root && typeof it.v !== typeof root.v) { r.add(`${b(it.t)} cannot be compared with this tree’s keys. Use only numbers or only letters.`, Object.assign({op: oi}, treeScene(root))); return; }
    const add = (m, x) => r.add(m, Object.assign({op: oi}, x)), path = [], why = []; let p = root, par = null;
    if (o.op === 'insert') {
      let cnt = 0; each(root, () => cnt++); if (cnt >= 15) { add('The drawing holds 15 nodes. Delete one first.', treeScene(root)); return; }
      if (!root) { root = {id: it.id, t: it.t, v: it.v, l: null, r: null}; r.row('insert ' + it.t, 'tree is empty, becomes the root', pr()); add(`Insert ${b(it.t)}. The tree is empty, so it becomes the ${b('root')}.`, {code: 'bstInsert', hl: ['new', 'root'], ...treeScene(root, {[it.id]: 'on'}), major: 1}); return; }
      layout(root);
      while (p) { path.push(p); par = p; if (it.v === p.v) { r.row('insert ' + it.t, 'already in the tree', pr()); add(`${b(it.t)} is already in the tree, so nothing is inserted.`, {code: 'bstInsert', hl: ['dup'], ...treeScene(root, pathSt(path), key(it, p)), major: 1}); return; }
        const L = it.v < p.v; why.push(`${it.t} ${L ? '<' : '>'} ${p.t} → ${L ? 'left' : 'right'}`); add(`Insert ${b(it.t)}. ${b(`${it.t} ${L ? '<' : '>'} ${p.t}`)}, so go ${b(L ? 'left' : 'right')}.${(L ? p.l : p.r) ? '' : ' That side is empty: this is the place.'}`, {code: 'bstInsert', hl: ['parent', L ? 'left' : 'right'], ...treeScene(root, pathSt(path), key(it, p))}); p = L ? p.l : p.r; }
      const L = it.v < par.v; par[L ? 'l' : 'r'] = {id: 'key' + oi, t: it.t, v: it.v, l: null, r: null}; r.row('insert ' + it.t, why.join(', '), pr());
      add(`Hang ${b(it.t)} as the ${b(L ? 'left' : 'right')} child of ${b(par.t)}. A new key always enters a BST as a leaf.`, {code: 'bstInsert', hl: ['new', L ? 'hangL' : 'hangR'], ...treeScene(root, {['key' + oi]: 'on', [par.id + 'key' + oi]: 'on'}), major: 1});
    } else if (o.op === 'search') {
      let c = 0; while (p) { path.push(p); c++; const eq = it.v === p.v, L = it.v < p.v; if (eq) { r.row('search ' + it.t, `found after ${c} comparison${c > 1 ? 's' : ''}`, pr()); add(`${b(it.t)} equals this node. Found after ${b(c)} comparison${c > 1 ? 's' : ''}: return true.`, {code: 'bstSearch', hl: ['found'], ...treeScene(root, {...pathSt(path), [p.id]: 'done'}), major: 1}); return; } add(`Search ${b(it.t)}. ${b(`${it.t} ${L ? '<' : '>'} ${p.t}`)}, go ${b(L ? 'left' : 'right')}. The whole ${L ? 'right' : 'left'} side can be ignored.`, {code: 'bstSearch', hl: [L ? 'left' : 'right'], ...treeScene(root, pathSt(path))}); p = L ? p.l : p.r; }
      r.row('search ' + it.t, 'not found', pr()); add(`The link is null, so ${b(it.t)} is not in the tree: return false.`, {code: 'bstSearch', hl: ['none'], ...treeScene(root, pathSt(path)), major: 1});
    } else if (o.op === 'delete') {
      const cd = repl === 'succ' ? 'bstDelete' : 'bstDeletePred'; while (p && p.v !== it.v) { path.push(p); par = p; p = it.v < p.v ? p.l : p.r; }
      if (!p) { r.row('delete ' + it.t, 'not in the tree', pr()); add(`${b(it.t)} is not in the tree.`, {code: cd, hl: ['none'], ...treeScene(root, pathSt(path)), major: 1}); return; }
      path.push(p); const two = p.l && p.r, cs = two ? 'two subtrees (case 4)' : p.r ? 'only a right subtree (case 2)' : p.l ? 'only a left subtree (case 3)' : 'no children (case 1)';
      add(`Delete ${b(it.t)}. First find it, remembering its parent. It has ${b(cs)}.`, {code: cd, hl: ['find'], ...treeScene(root, pathSt(path))}); let x = p, note;
      if (two) {
        const A = repl === 'succ' ? 'r' : 'l', B = repl === 'succ' ? 'l' : 'r'; par = p; x = p[A]; const tr = [x]; while (x[B]) { par = x; x = x[B]; tr.push(x); }
        add(`It cannot simply be removed. Find the ${b(repl === 'succ' ? 'smallest key in its right subtree (inorder successor)' : 'largest key in its left subtree (inorder predecessor)')}: go ${repl === 'succ' ? 'right once, then left' : 'left once, then right'} as far as possible. It is ${b(x.t)}.`, {code: cd, hl: ['two', 'succ', 'succWalk'], ...treeScene(root, {[p.id]: 'on', ...Object.fromEntries(tr.map(q => [q.id, 'cmp'])), [x.id]: 'done'})});
        note = `two children: ${x.t} (inorder ${repl === 'succ' ? 'successor' : 'predecessor'}) replaces ${it.t}`; p.t = x.t; p.v = x.v; add(`Copy ${b(x.t)} into the node that held ${b(it.t)}. Now ${b(x.t)} appears twice, so the lower one is the node to remove. It has at most one child.`, {code: cd, hl: ['copy'], ...treeScene(root, {[p.id]: 'done', [x.id]: 'on'})});
      }
      const sub = x.l || x.r; if (par) par[par.l === x ? 'l' : 'r'] = sub; else root = sub; note = note || (sub ? `one child: ${sub.t} moves up to ${par ? par.t : 'the root'}` : 'leaf: parent link becomes null'); r.row('delete ' + it.t, note, pr());
      add(`${sub ? `Connect its only child ${b(sub.t)} to ${par ? 'the parent ' + b(par.t) : 'the root position'}.` : par ? `It has no child, so the parent’s link becomes ${b('null')}.` : 'The tree is now empty.'} ${root ? 'The tree is still a valid BST.' : ''}`, {code: cd, hl: ['sub', 'relink'], ...treeScene(root, two ? {[p.id]: 'done'} : sub ? {[sub.id]: 'done'} : {}), major: 1});
    }
  });
  const z = r.out(D.order(root, 'pre')); z.root = root; return z;
};
D.traverse = ({init, kind}) => {
  const root = mkBST(vals(init, 15)); if (!root) throw Error('Type at least one key.'); const r = new Rec(['Visit', 'Output so far']); const out = [], seen = {}, stk = []; const code = {pre: 'preOrder', in: 'inOrder', post: 'postOrder'}[kind]; layout(root); let D0 = 0; each(root, t => D0 = Math.max(D0, t.y));
  const sc = (cur) => { const s = {}; stk.forEach((q, i) => { s[q.id] = 'cmp'; if (i) s[stk[i - 1].id + q.id] = 'on'; }); Object.keys(seen).forEach(k => s[k] = 'done'); if (cur) s[cur.id] = 'on'; return treeScene(root, s, out.map((o, i) => tile('o' + o.id, i * 38, D0 + 70, o.t, i === out.length - 1 && seen[o.id] === 2 ? 'on' : 'done', {w: 34, h: 30}))); };
  const name = {pre: 'root → left → right', in: 'left → root → right', post: 'left → right → root'}[kind];
  r.add(`${b({pre: 'Preorder', in: 'Inorder', post: 'Postorder'}[kind])}: ${name}. The same rule is applied again inside every subtree.`, {code, hl: [], ...sc()});
  const visit = t => { out.push(t); Object.keys(seen).forEach(k => seen[k] = 1); seen[t.id] = 2; r.row(t.t, out.map(o => o.t).join(' ')); r.add(`Visit ${b(t.t)}: print it. ${kind === 'in' ? 'Its left subtree is finished.' : kind === 'post' ? 'Both its subtrees are finished.' : 'In preorder the root is printed before its subtrees.'}`, {code, hl: ['visit'], vars: {'calls open': stk.length}, ...sc(t), major: 1}); };
  const go = t => { stk.push(t); if (kind === 'pre') visit(t); if (t.l) { if (kind !== 'pre') r.add(`At ${b(t.t)}. Do not print it yet: go to its left subtree first.`, {code, hl: ['left'], vars: {'calls open': stk.length}, ...sc(t)}); go(t.l); } if (kind === 'in') visit(t); if (t.r) { if (kind === 'post') r.add(`Back at ${b(t.t)}. The left side is done; now its right subtree.`, {code, hl: ['right'], vars: {'calls open': stk.length}, ...sc(t)}); go(t.r); } if (kind === 'post') visit(t); stk.pop(); };
  go(root); r.add(`Finished: ${b(out.map(o => o.t).join(' '))}.${kind === 'in' ? ' Inorder on a BST always comes out sorted.' : kind === 'pre' ? ' The root is always the first item.' : ' The root is always the last item.'}`, {code, hl: [], ...sc(), major: 1}); return r.out(out.map(o => o.t));
};
D.exprTree = ({expr}) => {
  const root = D.parse(expr), tk = D.tokens(expr), r = new Rec(['Read', 'What is built']); const all = []; each(root, t => all.push(t)); all.sort((p, q) => p.pos - q.pos); const par = {}; all.forEach(t => [t.l, t.r].forEach(c => c && (par[c.id] = t))); layout(root); const shown = new Set(); const full = treeScene(root);
  const sc = cur => ({n: full.n.filter(n => shown.has(n.id)).map(n => ({...n, s: cur && n.id === cur.id ? 'on' : ''})), e: full.e.filter(x => shown.has(x.a) && shown.has(x.b))});
  r.add(`Read ${b(tk.join(' '))} from left to right. Operands become leaves; operators become the nodes above them.`, {n: full.n.map(n => ({...n, s: 'ghost', t: ''})), e: []});
  all.forEach(t => { shown.add(t.id); const p = par[t.id]; let m; if (!t.l && !t.r) m = p && shown.has(p.id) ? `${b(t.t)} is an operand: a leaf, the ${p.l === t ? 'left' : 'right'} child of ${b(p.t)}.` : `${b(t.t)} is an operand: a leaf. Its parent operator has not been read yet.`; else if (t.un) m = `${b('-')} here is a sign, not a subtraction. It has only one child.`; else m = `${b(t.t)} takes ${t.l.l || t.l.r ? 'the finished subtree under ' : ''}${b(t.l.t)} as its left child.${p && shown.has(p.id) ? ` It must be done before ${b(p.t)}, so it sits below it.` : p ? '' : ' It is the last operation to be done, so it ends up as the root.'}`; r.row(t.t, !t.l && !t.r ? 'leaf' : t.un ? 'one child (sign)' : `left child ${t.l.t}`); r.add(m, {...sc(t), major: 1}); });
  const pre = D.order(root, 'pre').join(' '), post = D.order(root, 'post').join(' '); r.row('tree', 'prefix: ' + pre); r.row('tree', 'postfix: ' + post); r.add(`The tree is complete and needs no brackets. Preorder gives the prefix form ${b(pre)}; postorder gives the postfix form ${b(post)}.`, {...sc(), major: 1}); const z = r.out({pre, post}); z.root = root; return z;
};

/* ---------- AVL ---------- */
const H = t => t ? 1 + Math.max(H(t.l), H(t.r)) : 0, BF = t => H(t.l) - H(t.r);
const bfs = t => { const v = BF(t); return v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'; };
D.avl = ({list}) => {
  const L = vals(list, 12), r = new Rec(['Insert', 'Out of balance?', 'Rotation', 'Preorder after']); let root = null; const cut = {};
  if (!L.length) throw Error('Type at least one key.');
  r.add('An empty AVL tree. The small number under each node will be its balance factor, H<sub>L</sub> − H<sub>R</sub>. It must stay at +1, 0 or −1.', {code: 'avlNode', hl: [], n: [], e: []});
  const sc = (s, ex) => treeScene(root, s, ex, bfs);
  for (const it of L) {
    const path = []; let p = root, dup = false; const pre0 = () => D.order(root, 'pre').join(' '); const nn = {id: it.id, t: it.t, v: it.v, l: null, r: null};
    while (p) { path.push(p); if (p.v === it.v) { dup = true; break; } p = it.v < p.v ? p.l : p.r; }
    if (dup) { r.add(`${b(it.t)} is already in the tree. Skip it.`, {code: 'avlInsert', hl: ['dup'], ...sc()}); continue; }
    if (!path.length) root = nn; else path[path.length - 1][it.v < path[path.length - 1].v ? 'l' : 'r'] = nn;
    let bad = null, bi = -1; for (let i = path.length - 1; i >= 0; i--) if (Math.abs(BF(path[i])) > 1) { bad = path[i]; bi = i; break; }
    r.add(`Insert ${b(it.t)} like in a normal BST${path.length ? ': ' + path.map(q => `${esc(it.t)} ${it.v < q.v ? '<' : '>'} ${esc(q.t)}`).join(', ') : ''}. Then update the balance factors from the new leaf up to the root.`, {code: 'avlInsert', hl: ['new', 'bal'], ...sc({...pathSt(path.concat(nn)), ...(bad ? {[bad.id]: 'bad'} : {})})});
    if (!bad) { r.row(it.t, 'no', '–', pre0()); r.steps[r.steps.length - 1].msg += ' Every one is still +1, 0 or −1, so no rotation.'; r.steps[r.steps.length - 1].major = 1; r.steps[r.steps.length - 1].w = r.rows.length; continue; }
    const par = bi ? path[bi - 1] : null, up = t => { if (!par) root = t; else if (par.l === bad) par.l = t; else par.r = t; };
    const rotR = t => { const u = t.l; t.l = u.r; u.r = t; return u; }, rotL = t => { const u = t.r; t.r = u.l; u.l = t; return u; };
    const left = BF(bad) > 1, ch = left ? bad.l : bad.r, inner = left ? it.v > ch.v : it.v < ch.v; const nm = left ? (inner ? 'Right of left' : 'Left of left') : (inner ? 'Left of right' : 'Right of right');
    const fix = left ? (inner ? `rotate ${ch.t} left, then ${bad.t} right` : `single rotation right at ${bad.t}`) : (inner ? `rotate ${ch.t} right, then ${bad.t} left` : `single rotation left at ${bad.t}`);
    r.add(`Going up from ${b(it.t)}, the first node out of balance is ${b(bad.t)} (${bfs(bad)}). The ${left ? 'left' : 'right'} side is too high, and ${b(it.t)} went into the ${b(inner ? (left ? 'right' : 'left') : (left ? 'left' : 'right'))} of ${b(ch.t)}. This is ${b(nm)}: ${fix}.`, {code: 'avlInsert', hl: left ? (inner ? ['RL1'] : ['LL']) : (inner ? ['LR1'] : ['RR']), ...sc({[bad.id]: 'bad', [ch.id]: 'cmp', [it.id]: 'on', [bad.id + ch.id]: 'on'})});
    if (inner) { if (left) bad.l = rotL(ch); else bad.r = rotR(ch); const mid = left ? bad.l : bad.r; r.add(`First rotation: ${b(ch.t)} turns ${b(left ? 'left' : 'right')} and ${b(mid.t)} moves up. Now the bend is straight, but ${b(bad.t)} is still out of balance.`, {code: 'avlRotate', hl: [], ...sc({[bad.id]: 'bad', [mid.id]: 'on', [ch.id]: 'cmp'})}); }
    const nt = left ? rotR(bad) : rotL(bad); up(nt); r.row(it.t, `yes, at ${bad.t} (${nm})`, fix, pre0()); const moved = left ? bad.l : bad.r;
    r.add(`${inner ? 'Second rotation' : 'Rotate'}: ${b(bad.t)} turns ${b(left ? 'right' : 'left')} and ${b(nt.t)} becomes the top of this part.${moved ? ` ${b(moved.t)} was between them in value, so it changes parent to ${b(bad.t)}.` : ''} The tree is balanced again.`, {code: 'avlRotate', hl: [], ...sc({[nt.id]: 'done', [bad.id]: 'done'}), major: 1});
  }
  r.add(`Finished. Every balance factor is +1, 0 or −1. Preorder: ${b(D.order(root, 'pre').join(' '))}.`, {code: 'avlInsert', hl: ['ok'], ...sc(), major: 1}); const z = r.out(D.order(root, 'pre')); z.root = root; return z;
};

/* ---------- B-tree ---------- */
const KW = 34;
const bScene = (root, st, ex) => {
  const n = [], e = []; if (!root) return {n: ex || [], e}; const w = t => Math.max(1, t.k.length) * KW + 8; let cur = 0;
  (function lay(t, d) { t.y = d * 78; if (!t.c.length) { t.x = cur + w(t) / 2; cur += w(t) + 14; } else { t.c.forEach(c => lay(c, d + 1)); t.x = (t.c[0].x + t.c[t.c.length - 1].x) / 2; } })(root, 0);
  (function dr(t) { n.push({id: t.id, k: 'bnode', x: t.x, y: t.y, w: w(t), h: 36, s: st && st[t.id] || ''}); t.k.forEach((k, i) => n.push(tile(k.id, t.x + (i - (t.k.length - 1) / 2) * KW, t.y, k.t, st && st[k.id] || '', {w: KW - 3, h: 30}))); t.c.forEach((c, i) => { e.push({a: t.id, b: c.id, ax: (i - t.k.length / 2) * KW, ay: 18, bx: 0, by: -18}); dr(c); }); })(root);
  return {n: n.concat(ex || []), e};
};
const bStr = t => !t ? 'empty' : (() => { const L = []; (function go(q, d) { (L[d] = L[d] || []).push('[' + q.k.map(k => k.t).join(' ') + ']'); q.c.forEach(c => go(c, d + 1)); })(t, 0); return L.map(x => x.join(' ')).join('  /  '); })();
D.bStr = bStr;
const bLit = s => { const mk = a => ({id: nid('B'), k: vals(a.k), c: (a.c || []).map(mk)}); return mk(s); };
D.slideB5 = {k: '21 78', c: [{k: '11 14'}, {k: '42 45 63 74'}, {k: '85 97'}]};
D.slideB3 = {k: '60 80', c: [{k: '40 47', c: [{k: '14 27'}, {k: '41 43'}, {k: '51'}]}, {k: '70', c: [{k: '63'}, {k: '73 75'}]}, {k: '85 96', c: [{k: '82'}, {k: '87 90'}, {k: '99'}]}]};
D.btree = ({m, init, ops, lit, mid}) => {
  m = Math.min(6, Math.max(3, Number(m) || 5)); const MAX = m - 1, MIN = Math.ceil(m / 2) - 1; const r = new Rec(['Operation', 'What happens', 'Tree, level by level']); let root = lit ? bLit(lit) : null;
  const med = mid === 'right' ? Math.floor(m / 2) : Math.floor((m - 1) / 2); let quiet = false;
  const add = (msg, st, o) => { if (!quiet) r.add(msg, Object.assign({}, bScene(root, st), o)); }; const ins = (it, oi) => {
    const O = {op: oi}; if (!root) { root = {id: nid('B'), k: [it], c: []}; r.row('insert ' + it.t, 'first key', bStr(root)); add(`Insert ${b(it.t)} as the first key. The root is also a leaf for now.`, {[it.id]: 'on'}, {...O, major: 1}); return; }
    const path = []; let t = root; for (;;) { let i = 0; while (i < t.k.length && it.v >= t.k[i].v) i++; path.push([t, i]); if (!t.c.length) break; t = t.c[i]; }
    const [leaf, pos] = path[path.length - 1]; leaf.k.splice(pos, 0, it); const over = leaf.k.length > MAX; const notes = [];
    add(`Insert ${b(it.t)}. Follow the keys down to the right ${b('leaf')} and put it in sorted order. ${over ? `The leaf now has ${b(leaf.k.length)} keys but the maximum is ${MAX}: ${b('overflow')}.` : `The leaf has ${leaf.k.length} key${leaf.k.length > 1 ? 's' : ''}; the maximum is ${MAX}. No split needed.`}`, {[it.id]: 'on', [leaf.id]: over ? 'bad' : 'cmp'}, {...O, major: over ? 0 : 1});
    let d = path.length - 1; while (d >= 0 && path[d][0].k.length > MAX) {
      const [q] = path[d], k = q.k[med]; const right = {id: nid('B'), k: q.k.slice(med + 1), c: q.c.slice(med + 1)}; q.k = q.k.slice(0, med); q.c = q.c.slice(0, med + 1); notes.push(`split, ${k.t} moves up`);
      if (d === 0) { root = {id: nid('B'), k: [k], c: [q, right]}; add(`The middle key ${b(k.t)} moves up. There is no parent, so it becomes a ${b('new root')} and the tree grows one level taller.`, {[k.id]: 'on', [q.id]: 'cmp', [right.id]: 'cmp'}, {...O, major: 1}); }
      else { const [pp, pi] = path[d - 1]; pp.k.splice(pi, 0, k); pp.c.splice(pi + 1, 0, right); const o2 = pp.k.length > MAX; add(`Split at the middle key. ${b(k.t)} moves up into the parent; smaller keys stay left, larger keys go right.${o2 ? ` Now the ${b('parent')} has ${pp.k.length} keys, so it overflows too.` : ''}`, {[k.id]: 'on', [q.id]: 'cmp', [right.id]: 'cmp', ...(o2 ? {[pp.id]: 'bad'} : {})}, {...O, major: o2 ? 0 : 1}); } d--; }
    r.row('insert ' + it.t, notes.join('; ') || 'fits in the leaf', bStr(root)); if (!quiet) r.steps[r.steps.length - 1].w = r.rows.length;
  };
  const del = (it, oi) => {
    const O = {op: oi}, path = []; let t = root, f = null; while (t) { let i = 0; while (i < t.k.length && it.v > t.k[i].v) i++; if (i < t.k.length && t.k[i].v === it.v) { f = [t, i]; break; } path.push([t, i]); t = t.c[i]; }
    if (!f) { r.row('delete ' + it.t, 'not found', bStr(root)); add(`${b(it.t)} is not in the tree.`, {}, {...O, major: 1}); return; } const notes = []; let [q, i] = f;
    if (q.c.length) { path.push([q, i]); let u = q.c[i]; while (u.c.length) { path.push([u, u.c.length - 1]); u = u.c[u.c.length - 1]; } const pk = u.k[u.k.length - 1]; add(`Delete ${b(it.t)}. It is in an ${b('internal node')}, so it cannot just be taken out. Use its inorder predecessor, the largest key on its left: ${b(pk.t)}.`, {[q.k[i].id]: 'on', [pk.id]: 'done'}, O); u.k.pop(); q.k[i] = pk; notes.push(`replace with ${pk.t}`); add(`Move ${b(pk.t)} up into that place. What is left to check is the leaf it came from, which now has ${b(u.k.length)} key${u.k.length === 1 ? '' : 's'}.`, {[pk.id]: 'done', [u.id]: u.k.length < MIN ? 'bad' : 'cmp'}, {...O, major: u.k.length >= MIN || path.length < 1 ? 1 : 0}); q = u; }
    else { const root1 = q === root; add(`Delete ${b(it.t)}. It is in a leaf.`, {[q.k[i].id]: 'on'}, O); q.k.splice(i, 1); if (root1 && !q.k.length) root = null; add(`Take it out. The leaf has ${b(q.k.length)} key${q.k.length === 1 ? '' : 's'} left; the minimum is ${MIN}.${!root1 && q.k.length < MIN ? ' ' + b('Underflow') + ', so it must be fixed.' : ' That is allowed.'}`, {[q.id]: !root1 && q.k.length < MIN ? 'bad' : 'cmp'}, {...O, major: root1 || q.k.length >= MIN ? 1 : 0}); if (root1 || q.k.length >= MIN) notes.push('leaf still has enough'); }
    while (path.length && q.k.length < MIN) {
      const [p, ci] = path.pop(), R = p.c[ci + 1], L = p.c[ci - 1];
      if (R && R.k.length > MIN) { const dn = p.k[ci], up = R.k.shift(); q.k.push(dn); p.k[ci] = up; if (R.c.length) q.c.push(R.c.shift()); notes.push(`borrow right: ${dn.t} down, ${up.t} up`); add(`${b('Borrow right')}. The right sibling has a key to spare. Parent key ${b(dn.t)} comes down, and ${b(up.t)} goes up to replace it.`, {[dn.id]: 'on', [up.id]: 'done'}, {...O, major: 1}); }
      else if (L && L.k.length > MIN) { const dn = p.k[ci - 1], up = L.k.pop(); q.k.unshift(dn); p.k[ci - 1] = up; if (L.c.length) q.c.unshift(L.c.pop()); notes.push(`borrow left: ${dn.t} down, ${up.t} up`); add(`${b('Borrow left')}. ${R ? 'The right sibling has none to spare, but the left one does' : 'There is no right sibling, but the left one has a key to spare'}. Parent key ${b(dn.t)} comes down, and ${b(up.t)} goes up.`, {[dn.id]: 'on', [up.id]: 'done'}, {...O, major: 1}); }
      else { const a = R ? q : L, c = R ? R : q, si = R ? ci : ci - 1, dn = p.k.splice(si, 1)[0]; a.k.push(dn, ...c.k); a.c.push(...c.c); p.c.splice(si + 1, 1); notes.push(`combine with ${dn.t}`); const rt = p === root, em = rt && !p.k.length; if (em) { root = a; } const un = !rt && p.k.length < MIN; add(`${b('Combine')}. No sibling has a key to spare. Join the two nodes and bring the parent key ${b(dn.t)} down between them.${em ? ' The old root is now empty, so it is deleted and the tree becomes one level shorter.' : un ? ' Now the parent has too few keys, so the same check moves up one level.' : ''}`, {[dn.id]: 'on', [a.id]: 'cmp', ...(un ? {[p.id]: 'bad'} : {})}, {...O, major: un ? 0 : 1}); if (em) break; q = p; if (rt) break; continue; }
      break;
    }
    r.row('delete ' + it.t, notes.join('; '), bStr(root)); r.steps[r.steps.length - 1].w = r.rows.length;
  };
  if (init) { quiet = true; vals(init, 24).forEach(v => ins(v)); quiet = false; r.rows.length = 0; }
  r.steps.unshift(Object.assign({msg: `Order ${b(m)}: a node holds at most ${b(MAX)} keys and has at most ${m} subtrees. Every node except the root holds at least ${b(MIN)} key${MIN > 1 ? 's' : ''}.`, w: 0, op: -1}, bScene(root)));
  (ops || []).forEach((o, oi) => vals(o.val, 24).forEach(v => { let c = 0; (function q(t) { if (t) { c += t.k.length; t.c.forEach(q); } })(root); if (o.op === 'insert') { if (c >= 24) add('The drawing holds 24 keys. Delete some first.', {}, {op: oi}); else ins(v, oi); } else if (root) del(v, oi); }));
  const z = r.out(bStr(root)); z.root = root; return z;
};

/* ---------- Sorting ---------- */
const arrN = (a, st, ps, o) => { o = o || {}; const n = slots(a.length, 0); a.forEach((x, i) => x && n.push(tile(x.id, i * P, o.y && o.y[i] || 0, x.t, st[i] || ''))); const u = {}; Object.entries(ps || {}).forEach(([k, i]) => { if (i === null || i === undefined || i < 0 || i >= a.length) return; u[i] = (u[i] || 0) + 1; n.push(ptr(k, i * P, 38 + (u[i] - 1) * 22)); }); return n; };
const need = (list, max) => { const a = vals(list, max || 13); if (a.length < 2) throw Error('Type at least two values.'); return a; };
D.selection = ({list}) => {
  const a = need(list), N = a.length, r = new Rec(['Pass', 'Array after the pass', 'Swapped']); const S = (i, o) => { const s = {}; for (let k = 0; k < i; k++) s[k] = 'done'; return Object.assign(s, o); };
  r.add('The white tiles on the left will be the sorted part. Everything is unsorted at the start.', {code: 'selection', hl: [], n: arrN(a, {})});
  for (let i = 0; i < N - 1; i++) { let m = i; r.add(`Pass ${b(i + 1)}. Assume a[${i}] = ${b(a[i].t)} is the smallest.`, {code: 'selection', hl: ['outer', 'init'], vars: {i, smallPos: m}, n: arrN(a, S(i, {[i]: 'on'}), {i, smallPos: m})});
    for (let j = i + 1; j < N; j++) { const lt = a[j].v < a[m].v, pm = m; if (lt) m = j; r.add(`${b(a[j].t)} < ${b(a[pm].t)}? ${lt ? `Yes. smallPos = ${j}.` : 'No.'}`, {code: 'selection', hl: lt ? ['cmp', 'small'] : ['cmp'], vars: {i, j, smallPos: m}, n: arrN(a, S(i, {[j]: 'cmp', [m]: 'on'}), {i, j, smallPos: m})}); }
    const x = a[i], y = a[m]; [a[i], a[m]] = [a[m], a[i]]; r.row(i + 1, join(a), m === i ? 'none' : `${x.t} ↔ ${y.t}`); r.add(`End of pass ${b(i + 1)}: the smallest is ${b(y.t)}. ${m === i ? 'It is already in place.' : `Swap it with ${b(x.t)}.`} The first ${i + 1} ${i ? 'are' : 'is'} now final.`, {code: 'selection', hl: ['swap'], vars: {i, smallPos: m}, n: arrN(a, S(i + 1, m !== i ? {[m]: 'cmp'} : {})), major: 1}); }
  r.add(`Sorted. One item is left and it must be the largest. ${N} items took N(N − 1)/2 = ${b(N * (N - 1) / 2)} comparisons, and it would be the same even if the list was already sorted.`, {code: 'selection', hl: [], n: arrN(a, S(N))}); return r.out(a.map(x => x.t));
};
D.insertion = ({list}) => {
  const a = need(list), N = a.length, r = new Rec(['Pass', 'Sorted part | unsorted part']); const S = (k, o) => { const s = {}; for (let q = 0; q < k; q++) s[q] = 'done'; return Object.assign(s, o); }; let cmp = 0;
  r.add(`The first item alone counts as sorted. Each pass takes the next item and inserts it into the sorted part.`, {code: 'insertion', hl: [], n: arrN(a, S(1))});
  for (let i = 1; i < N; i++) { const x = a[i]; let j = i; const B = a.slice(); const lift = () => { const n = arrN(B.map((q, k) => k === j ? null : q), S(i + 1), {j}); n.push(tile(x.id, j * P, -52, x.t, 'on')); return n; };
    B[i] = null; r.add(`Pass ${b(i)}. Lift out a[${i}] = ${b(x.t)}.`, {code: 'insertion', hl: ['outer', 'lift'], vars: {i, j, ai: x.t}, n: lift()});
    while (j > 0) { cmp++; if (!(B[j - 1].v > x.v)) { r.add(`${b(B[j - 1].t)} > ${b(x.t)}? No. Stop here.`, {code: 'insertion', hl: ['cmp'], vars: {i, j, ai: x.t}, n: lift()}); break; } const y = B[j - 1]; B[j] = y; B[j - 1] = null; j--; r.add(`${b(y.t)} > ${b(x.t)}? Yes. Shift ${b(y.t)} one place right.`, {code: 'insertion', hl: ['cmp', 'shift'], vars: {i, j, ai: x.t}, n: lift()}); }
    B[j] = x; for (let k = 0; k < N; k++) a[k] = B[k]; r.row(i, join(a.slice(0, i + 1)) + (i + 1 < N ? ' | ' + join(a.slice(i + 1)) : '')); r.add(`Drop ${b(x.t)} into index ${b(j)}. The first ${i + 1} items are sorted among themselves.`, {code: 'insertion', hl: ['drop'], vars: {i, j, ai: x.t}, n: arrN(a, S(i + 1, {[j]: 'on'})), major: 1}); }
  r.add(`Sorted in ${b(N - 1)} passes and ${b(cmp)} comparisons. If the list is already sorted, each pass makes only one comparison, so the best case is O(n).`, {code: 'insertion', hl: [], n: arrN(a, S(N))}); return r.out(a.map(x => x.t));
};
D.heap = ({list, mode}) => {
  const src = need(list), N = src.length, r = new Rec(['Step', 'Array']); let a = []; const lev = Math.ceil(Math.log2(N + 1)), W = Math.max(N * P, 2 ** (lev - 1) * 48);
  const pos = i => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return {x: (k + .5) * W / 2 ** d, y: d * 58}; }; const ay = lev * 58 + 22, ax = (W - (N - 1) * P) / 2;
  const view = (st, end, wait) => { const n = [], e = []; a.forEach((x, i) => { const p = pos(i); n.push({id: x.id, k: 'circ', x: p.x, y: p.y, t: x.t, s: st[i] || (end !== undefined && i >= end ? 'done' : '')}); if (i && !(end !== undefined && i >= end)) e.push({a: a[(i - 1) >> 1].id, b: x.id, s: st[i] && st[(i - 1) >> 1] ? 'on' : ''}); }); for (let i = 0; i < N; i++) { n.push({id: 's' + i, k: 'slot', x: ax + i * P, y: ay, sub: i}); const q = a[i] || (wait && src[i]); if (q) n.push(tile('A' + q.id, ax + i * P, ay, q.t, a[i] ? st[i] || (end !== undefined && i >= end ? 'done' : '') : 'dim')); } return {n, e}; };
  const sw = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
  const down = (i, n, lab, end) => { const top = a[i]; let moved = false; for (;;) { let j = 2 * i + 1; if (j >= n) break; const two = j + 1 < n; if (two && a[j + 1].v > a[j].v) j++; if (a[j].v <= a[i].v) { if (lab) r.add(`Larger child of ${b(a[i].t)} is ${b(a[j].t)}. Parent ≥ child, so stop.`, {code: 'heapify', hl: ['child', 'ok'], vars: {i, n}, ...view({[i]: 'on', [j]: 'cmp'}, end)}); break; } const c = a[j]; sw(i, j); moved = true; r.add(`${two ? 'The larger child' : 'The only child'} ${b(c.t)} is bigger than ${b(top.t)}, so ${b(c.t)} moves up and ${b(top.t)} moves down.`, {code: 'heapify', hl: ['child', 'promote'], vars: {i, j, n}, ...view({[i]: 'cmp', [j]: 'on'}, end)}); i = j; } return moved; };
  if (mode === 'heapify') {
    a = src.slice(); r.add('Put the whole list into the tree level by level. It is nearly complete, but not yet a heap. Fix it from the last parent back to the root.', {code: 'heapSort', hl: ['build'], ...view({})});
    for (let i = (N - 1) >> 1; i >= 0; i--) { if (2 * i + 1 >= N) continue; const x = a[i].t; r.add(`heapify at index ${b(i)}, value ${b(x)}.`, {code: 'heapSort', hl: ['build'], vars: {i, n: N}, ...view({[i]: 'on'})}); down(i, N, 1); r.row(`heapify(${i})`, join(a)); r.add(`The subtree under index ${i} is now a heap.`, {code: 'heapify', hl: [], ...view({[i]: 'done'}), major: 1}); }
  } else {
    r.add('Build the heap by inserting one item at a time. Each new item goes into the next free leaf position, left to right.', {code: 'heapInsert', hl: [], ...view({}, undefined, 1)});
    src.forEach((x, q) => { a.push(x); let i = q; const pre = i && a[(i - 1) >> 1].v < x.v; r.add(`Insert ${b(x.t)} at index ${b(i)}. ${i ? (pre ? `Its parent ${b(a[(i - 1) >> 1].t)} is smaller. Not a heap yet.` : `Its parent ${b(a[(i - 1) >> 1].t)} is not smaller. Still a heap.`) : 'It is the root.'}`, {code: 'heapInsert', hl: ['put', 'cmp'], vars: {i, parent: i ? (i - 1) >> 1 : '–'}, ...view(i ? {[i]: 'on', [(i - 1) >> 1]: 'cmp'} : {0: 'on'}, undefined, 1)}); while (i && a[(i - 1) >> 1].v < x.v) { const p = (i - 1) >> 1, y = a[p].t; sw(i, p); r.add(`Swap ${b(x.t)} with its parent ${b(y)}.`, {code: 'heapInsert', hl: ['up'], vars: {i: p}, ...view({[p]: 'on', [i]: 'cmp'}, undefined, 1)}); i = p; } r.row('insert ' + x.t, join(a)); const l = r.steps[r.steps.length - 1]; l.major = 1; l.w = r.rows.length; });
  }
  const heap = a.map(x => x.t); r.row('heap built', join(a)); r.add(`The heap is built: every parent ≥ its children, and the largest value ${b(a[0].t)} is at the root. Notice the array is ${b('not')} sorted yet.`, {code: 'heapSort', hl: ['loop'], ...view({0: 'on'}), major: 1});
  for (let j = N - 1; j > 0; j--) { const x = a[0], y = a[j]; sw(0, j); r.add(`Exchange the root ${b(x.t)} with the last leaf ${b(y.t)}. ${b(x.t)} is now in its final place and leaves the heap.`, {code: 'heapSort', hl: ['swap'], vars: {j}, ...view({0: 'on', [j]: 'done'}, j)}); down(0, j, 0, j); r.row(`${x.t} to index ${j}`, join(a.slice(0, j)) + ' | ' + join(a.slice(j))); r.add(`The remaining ${b(j)} item${j > 1 ? 's form' : ' forms'} a heap again.`, {code: 'heapSort', hl: ['down'], vars: {j}, ...view({}, j), major: 1}); }
  r.add(`Sorted: ${b(join(a))}. Each of the n exchanges costs at most log₂n moves down, so heap sort is O(n log₂n).`, {code: 'heapSort', hl: [], ...view({}, 0), major: 1}); const z = r.out(a.map(x => x.t)); z.heap = heap; return z;
};
D.quick = ({list, mode}) => {
  const a = need(list), N = a.length, r = new Rec(['Pivot', 'Array after partition', 'Sublists']); const fin = new Set(); const C = mode === 'code' ? 'partition' : 'partitionSwap';
  const S = (p, q, o) => { const s = {}; for (let k = 0; k < N; k++) s[k] = fin.has(k) ? 'done' : k < p || k >= q ? 'dim' : ''; return Object.assign(s, o); };
  r.add('Choose the first item as the pivot. Put smaller items on its left and larger items on its right, then do the same to each side.', {code: 'quickSort', hl: [], n: arrN(a, {})});
  const part = (p, q) => {
    const pv = a[p]; let i = p, j = q; r.add(`Sublist from index ${p} to ${q - 1}. The pivot is ${b(pv.t)}.`, {code: C, hl: ['pivot'], vars: {p, q, pivot: pv.t}, n: arrN(a, S(p, q, {[p]: 'on'}), {pivot: p})});
    if (mode === 'code') {
      const B = a.slice(); B[p] = null; const v = (st, ps) => { const n = arrN(B, S(p, q, st), ps); n.push(tile(pv.id, p * P, -52, pv.t, 'on')); return n; };
      while (i < j) { while (j > i) { j--; if (j === i || !B[j] || !(B[j].v >= pv.v)) break; } if (j > i) { const x = B[j]; r.add(`j scans left and stops at ${b(x.t)}, which is smaller than ${b(pv.t)}. Copy it into the gap at index ${i}.`, {code: C, hl: ['jscan', 'jmove'], vars: {i, j, pivot: pv.t}, n: v({[j]: 'cmp'}, {i, j})}); B[i] = x; B[j] = null; } while (i < j) { i++; if (i === j || !B[i] || !(B[i].v <= pv.v)) break; } if (i < j) { const x = B[i]; r.add(`i scans right and stops at ${b(x.t)}, which is larger than ${b(pv.t)}. Copy it into the gap at index ${j}.`, {code: C, hl: ['iscan', 'imove'], vars: {i, j, pivot: pv.t}, n: v({[i]: 'cmp'}, {i, j})}); B[j] = x; B[i] = null; } }
      B[j] = pv; for (let k = 0; k < N; k++) a[k] = B[k];
    } else {
      for (;;) { do i++; while (i < q && a[i].v < pv.v); do j--; while (a[j].v > pv.v); if (i >= j) { r.add(`i stops at ${i < q ? b(a[i].t) : 'the end'}, j stops at ${b(a[j].t)}. They have met or crossed, so the scan is over.`, {code: C, hl: ['iscan', 'jscan', 'cross'], vars: {i, j, pivot: pv.t}, n: arrN(a, S(p, q, {[p]: 'on', [j]: 'cmp'}), {i, j})}); break; }
        r.add(`i moves right to the first item not smaller than the pivot: ${b(a[i].t)}. j moves left to the first item not larger: ${b(a[j].t)}.`, {code: C, hl: ['iscan', 'jscan'], vars: {i, j, pivot: pv.t}, n: arrN(a, S(p, q, {[p]: 'on', [i]: 'cmp', [j]: 'cmp'}), {i, j})}); const x = a[i], y = a[j]; a[i] = y; a[j] = x; r.add(`Exchange ${b(x.t)} and ${b(y.t)}.`, {code: C, hl: ['swap'], vars: {i, j, pivot: pv.t}, n: arrN(a, S(p, q, {[p]: 'on', [i]: 'cmp', [j]: 'cmp'}), {i, j})}); }
      [a[p], a[j]] = [a[j], a[p]];
    }
    fin.add(j); const L = join(a.slice(p, j)) || 'none', R = join(a.slice(j + 1, q)) || 'none'; r.row(pv.t, a.map((x, k) => fin.has(k) ? `[${x.t}]` : x.t).join(' '), `left: ${L}; right: ${R}`);
    r.add(`Put the pivot ${b(pv.t)} at index ${b(j)}. It will never move again. Left of it: ${b(L)}. Right of it: ${b(R)}.`, {code: C, hl: ['place'], vars: {j, pivot: pv.t}, n: arrN(a, S(p, q)), major: 1}); return j;
  };
  const sort = (p, q) => { if (q - p < 1) return; if (q - p === 1) { fin.add(p); r.add(`The sublist ${b(a[p].t)} has one item, so it is already in place.`, {code: 'quickSort', hl: ['base'], n: arrN(a, S(p, q))}); return; } const j = part(p, q); sort(p, j); sort(j + 1, q); };
  sort(0, N); r.add(`Sorted: ${b(join(a))}. The left side is always finished before the right side starts.`, {code: 'quickSort', hl: [], n: arrN(a, S(0, N)), major: 1}); const z = r.out(a.map(x => x.t)); z.first = r.rows[0][1].replace(/[\[\]]/g, ''); return z;
};
D.merge = ({list}) => {
  const a = need(list), N = a.length, r = new Rec(['Step', 'Sublists']); const dep = Array(N).fill(0), fin = {}; const RW = 58, gaps = new Set(); const x = i => { let g = 0; for (const q of gaps) if (q <= i) g++; return i * P + g * 10; }; const DM = Math.ceil(Math.log2(N));
  const view = (st) => a.map((o, i) => tile(o.id, x(i), dep[i] * RW, o.t, st && st[i] || fin[o.id] || ''));
  const groups = () => { let s = a[0].t; for (let i = 1; i < N; i++) s += (gaps.has(i) ? ' | ' : ' ') + a[i].t; return s; };
  r.add('Merge sort splits the list in half again and again until each part has one item, then merges the parts back in order.', {code: 'mergeSort', hl: [], n: view()});
  const sort = (p, q, d) => { if (q - p < 2) return; const m = (p + q) >> 1; gaps.add(m); for (let i = p; i < q; i++) dep[i] = d + 1; r.row('split', groups()); r.add(`Split ${b(join(a.slice(p, q)))} at m = (${p} + ${q}) / 2 = ${b(m)}: left ${b(join(a.slice(p, m)))}, right ${b(join(a.slice(m, q)))}.`, {code: 'mergeSort', hl: ['mid'], vars: {p, m, q}, n: view(Object.fromEntries(Array.from({length: q - p}, (_, k) => [p + k, k + p < m ? 'on' : 'cmp'])))}); sort(p, m, d + 1); sort(m, q, d + 1); mrg(p, m, q, d); };
  const mrg = (p, m, q, d) => { const L = a.slice(p, m), R = a.slice(m, q), o = []; let i = 0, j = 0; const A = a.slice(); const gx = x(p); const mv = (cur) => { const n = []; A.forEach((t, k) => { if (k < p || k >= q) n.push(tile(t.id, x(k), dep[k] * RW, t.t, 'dim')); }); L.forEach((t, k) => { if (k >= i) n.push(tile(t.id, x(p + k), (d + 1) * RW, t.t, k === i ? 'cmp' : '')); }); R.forEach((t, k) => { if (k >= j) n.push(tile(t.id, x(m + k), (d + 1) * RW, t.t, k === j ? 'cmp' : '')); }); o.forEach((t, k) => n.push(tile(t.id, gx + k * P, d * RW, t.t, t === cur ? 'on' : 'done'))); return n; };
    while (i < L.length || j < R.length) { let t, msg, hl; if (i < L.length && j < R.length) { const l = L[i], rr = R[j]; if (l.v < rr.v) { t = l; i++; hl = 'takeL'; } else { t = rr; j++; hl = 'takeR'; } msg = `Merging. Compare the two front items ${b(l.t)} and ${b(rr.t)}. Take the smaller: ${b(t.t)}.`; } else { t = i < L.length ? L[i++] : R[j++]; hl = i <= L.length && j >= R.length ? 'rest' : 'copy'; msg = `The other side is empty. Bring down ${b(t.t)}.`; } o.push(t); r.add(msg, {code: 'merge', hl: [hl], vars: {p, m, q}, n: mv(t)}); }
    for (let k = p; k < q; k++) { a[k] = o[k - p]; dep[k] = d; } gaps.delete(m); for (let k = p + 1; k < q; k++) gaps.delete(k); r.row('merge', groups()); r.add(`${b(join(a.slice(p, q)))} is merged and sorted.`, {code: 'mergeSort', hl: ['merge'], vars: {p, m, q}, n: view(Object.fromEntries(Array.from({length: q - p}, (_, k) => [p + k, 'done']))), major: 1}); };
  sort(0, N, 0); r.add(`Sorted. There are about log₂n levels and each level moves n items: O(n log₂n) in every case. The price is the extra array aa.`, {code: 'mergeSort', hl: [], n: view(Object.fromEntries(a.map((_, k) => [k, 'done']))), major: 1}); return r.out(a.map(x => x.t));
};
D.mergeFiles = ({list}) => {
  const a = need(list, 16), N = a.length, r = new Rec(['File', 'Contents ( | separates the runs)']); let runs = a.map(x => [x]); const W = 38, row = (nm, y, rs, s) => { const n = [txt('L' + nm, -32, y + 5, nm, 'lbl', 'end')]; let i = 0; rs.forEach((run, g) => { run.forEach(x => { n.push(tile(x.id, i * W + g * 6, y, x.t, typeof s === 'function' ? s(g) : s || '', {w: 34, h: 32})); i++; }); }); return n; }; const sh = rs => rs.map(q => join(q)).join(' | ') || '–';
  r.row('F', join(a)); r.add('External merge sort uses three files. F1 and F2 are inputs, F3 is the output. Every single item starts as a sorted run of length 1.', {n: [...row('F', 0, runs), ...row('F1', 62, []), ...row('F2', 112, []), ...row('F3', 174, [])]}); let size = 1;
  while (runs.length > 1) { const f1 = runs.filter((_, i) => !(i % 2)), f2 = runs.filter((_, i) => i % 2); const col = s => g => g % 2 ? 'cmp' : ''; r.row('F1', sh(f1)); r.row('F2', sh(f2)); r.add(`Distribute the runs in turn: first run to F1, second to F2, third to F1, and so on. Run length is ${b(size)}.`, {n: [...row('F', 0, []), ...row('F1', 62, f1, col()), ...row('F2', 112, f2, col()), ...row('F3', 174, [])], vars: {'run length': size}});
    const out = []; for (let i = 0; i < f1.length; i++) { const L = f1[i].slice(), R = (f2[i] || []).slice(), o = []; while (L.length || R.length) o.push(!R.length || (L.length && L[0].v <= R[0].v) ? L.shift() : R.shift()); out.push(o); if (f1.length <= 4) r.add(`Merge run ${b(i + 1)} of F1 (${esc(join(f1[i]))}) with run ${i + 1} of F2 (${f2[i] ? esc(join(f2[i])) : 'nothing left'}) into F3: ${b(join(o))}.`, {n: [...row('F', 0, []), ...row('F1', 62, f1.map((q, k) => k <= i ? [] : q)), ...row('F2', 112, f2.map((q, k) => k <= i ? [] : q)), ...row('F3', 174, out, g => g === i ? 'on' : 'done')]}); }
    runs = out; size *= 2; r.row('F3', sh(runs)); r.add(`One cycle is complete. F3 holds sorted runs of up to ${b(size)} items.${runs.length > 1 ? ' Distribute F3 again.' : ''}`, {n: [...row('F', 0, []), ...row('F1', 62, []), ...row('F2', 112, []), ...row('F3', 174, runs, g => g % 2 ? 'cmp' : 'done')], vars: {'run length': size}, major: 1}); }
  r.steps[r.steps.length - 1].msg = `Only one run is left, so F3 is fully sorted: ${b(join(runs[0]))}.`; return r.out(runs[0].map(x => x.t));
};
D.shell = ({list, gaps}) => {
  const a = need(list), N = a.length, r = new Rec(['Gap', 'Subfile', 'Array after']); let G = vals(gaps || '').map(x => Math.floor(Number(x.v))); if (!G.length) for (let d = N >> 1; d > 0; d >>= 1) G.push(d); if (G.some(g => isNaN(g) || g < 1) || G.some((g, i) => i && g >= G[i - 1])) throw Error('Gaps must go down, for example 5 2 1.'); if (G[G.length - 1] !== 1) throw Error('The last gap must be 1, or the list may not end up sorted.');
  r.add(`Shell sort is insertion sort on items that are far apart, then closer, then next to each other. The gaps here are ${b(G.join(', '))}.`, {code: 'shellSort', hl: ['gap'], n: arrN(a, {})});
  G.forEach(d => { for (let c = 0; c < Math.min(d, N); c++) { const ix = []; for (let i = c; i < N; i += d) ix.push(i); const bef = ix.map(i => a[i].t); if (ix.length < 2) continue; const yy = {}; ix.forEach(i => yy[i] = -52); const st = s => { const o = {}; a.forEach((_, k) => o[k] = ix.includes(k) ? s || '' : 'dim'); return o; }; const V = (o, p) => { const n = arrN(a, Object.assign(st(), o), p, {y: d > 1 ? yy : {}}); return n; };
    r.add(`Gap ${b(d)}, subfile starting at index ${c}: ${b(bef.join(', '))}.`, {code: 'shellSort', hl: ['sub'], vars: {d, c}, n: V()});
    for (let i = c + d; i < N; i += d) { const x = a[i]; let j = i; while (j > c && a[j - d].v > x.v) { const y = a[j - d]; a[j] = y; a[j - d] = x; j -= d; r.add(`${b(y.t)} > ${b(x.t)}, so ${b(y.t)} moves ${d} place${d > 1 ? 's' : ''} right and ${b(x.t)} moves left.`, {code: 'iSort', hl: ['cmp', 'shift'], vars: {d, c, i, j}, n: V({[j]: 'on', [j + d]: 'cmp'})}); } if (d === 1) { r.row(`1, pass ${i}`, '–', join(a)); } }
    const aft = ix.map(i => a[i].t); if (d > 1) r.row(d, `(${bef.join(', ')})`, aft.join() === bef.join() ? 'no change' : join(a)); r.add(`${aft.join() === bef.join() ? 'This subfile was already in order.' : `The subfile becomes ${b(aft.join(', '))}.`}`, {code: 'iSort', hl: ['drop'], vars: {d, c}, n: V(Object.fromEntries(ix.map(i => [i, 'done']))), major: 1}); } });
  r.add(`Sorted: ${b(join(a))}. By the last pass (gap 1) most items were already near their place, so it had little to do.`, {code: 'shellSort', hl: [], n: arrN(a, Object.fromEntries(a.map((_, k) => [k, 'done']))), major: 1}); return r.out(a.map(x => x.t));
};
D.treeSort = ({list}) => { const L = vals(list, 13); if (L.length < 2) throw Error('Type at least two values.'); const A = D.bstOps({ops: L.map(x => ({op: 'insert', val: x.t}))}), B = D.traverse({init: L.map(x => x.t), kind: 'in'}); B.steps[0].msg = 'All keys are in the BST. Now do an inorder traversal and write each key down as it is visited.'; const w = A.work.rows.length; B.steps.forEach(s => { s.w += w; delete s.op; }); A.steps.forEach(s => delete s.op); return {steps: A.steps.concat(B.steps), work: {head: ['Step', 'What happens', 'Result'], rows: A.work.rows.map(r => [r[0], r[1], '']).concat(B.work.rows.map(r => ['visit ' + r[0], 'inorder', r[1]]))}, result: B.result}; };
}
if (typeof module !== 'undefined') module.exports = typeof DSA !== 'undefined' ? DSA : require('./algos1.js');
