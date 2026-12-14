/* 資工所衝刺站 — 地基與入門的互動實驗：二分搜尋、進位轉換、二補數、遞迴呼叫堆疊、樹的走訪、中序轉後序
   顏色只有三種意思：藍＝現在看的這一格、綠＝確定的答案、淡掉＝已經丟掉不用看；紅只給「負的權重（二補數的最高位）」。 */
'use strict';

const LF = {
  /* 一排格子：cls(i) 回傳 'on'（現在看）／'on mid'（答案）／'off'（丟掉）；opt.idx 顯示索引、opt.lab(i) 顯示下面的標籤 */
  cells(a, cls, opt = {}) {
    const w = opt.w || 52, H = opt.lab ? 96 : opt.idx ? 76 : 60;
    let s = '';
    a.forEach((x, i) => {
      const X = 10 + i * w, c = X + (w - 6) / 2;
      s += `<g class="lm-cell ${cls(i)}"><rect x="${X}" y="10" width="${w - 6}" height="40" rx="6"/><text class="v" x="${c}" y="37" style="font-size:16px">${x}</text></g>`;
      if (opt.idx) s += LM.text(c, 68, i, 'am');
      const L = opt.lab && opt.lab(i); if (L) s += LM.text(c, 90, L, '');
    });
    return LM.W(a.length * w + 20, H, s);
  },
  /* 一列位元：hl(i, ch) 回傳 class */
  bits(lab, s, hl = () => '') {
    return `<div class="lf-row"><span class="lf-lab">${lab}</span><span class="lf-bits">${s.split('').map((c, i) => `<span class="lm-bit ${hl(i, c)}">${c}</span>`).join('')}</span></div>`;
  },
};

/* ============ 二分搜尋（地基：f-bsearch） ============ */
Labs.reg({
  id: 'bsearch', title: '二分搜尋：每次丟掉一半', subject: 'al', lessons: [],
  desc: '看中間那格，跟目標比，丟掉不可能的那一半；n 個數最多比 ⌊lg n⌋＋1 次',
  form: [{ id: 'arr', label: '排好的數（逗號分隔，最多 16 個）', value: '2,5,8,12,16,23,38,56,72', wide: true }, { id: 't', label: '要找', type: 'number', value: '23', size: 5 }],
  presets: [{ name: '找得到', v: { arr: '2,5,8,12,16,23,38,56,72', t: '23' } }, { name: '找不到', v: { arr: '2,5,8,12,16,23,38,56,72', t: '40' } }, { name: '16 個數', v: { arr: '1,3,4,6,9,11,14,17,20,22,25,28,31,33,36,40', t: '33' } }],
  build(v) {
    const a = nums(v.arr), t = +v.t;
    if (!a.length || a.length > 16) throw new Error('請輸入 1 到 16 個數');
    if (a.some((x, i) => i && x < a[i - 1])) throw new Error('要先由小到大排好');
    let lo = 0, hi = a.length - 1, k = 0, hit = false;
    const F = [{ a, lo, hi, note: `在 ${a.length} 個排好的數裡找 ${t}。一開始範圍是全部：lo = 0、hi = ${hi}。` }];
    while (lo <= hi) {
      const mid = (lo + hi) >> 1; k++;
      if (a[mid] === t) { hit = true; F.push({ a, lo, hi, mid, hit, note: `第 ${k} 次：看中間 a[${mid}] = ${a[mid]}，就是 ${t}。找到了。` }); break; }
      const right = a[mid] < t;
      F.push({ a, lo, hi, mid, note: `第 ${k} 次：看中間 a[${mid}] = ${a[mid]}。${a[mid]} ${right ? '<' : '>'} ${t}，答案只可能在${right ? '右' : '左'}邊。` });
      if (right) lo = mid + 1; else hi = mid - 1;
      F.push({ a, lo, hi, note: lo <= hi ? `丟掉${right ? '左' : '右'}半（連 ${a[mid]} 一起）。剩 a[${lo}..${hi}]，${hi - lo + 1} 個。` : `範圍空了（lo = ${lo} > hi = ${hi}）：${t} 不在裡面。` });
    }
    const last = F[F.length - 1];
    F.push(Object.assign({}, last, { end: true, note: `${hit ? '找到' : '沒找到'}，比了 ${k} 次。${a.length} 個數最多比 ⌊lg ${a.length}⌋ + 1 = ${Math.floor(Math.log2(a.length)) + 1} 次；從頭一個一個看最多要 ${a.length} 次。` }));
    return F;
  },
  render(f, st) {
    const live = f.lo <= f.hi;
    st.innerHTML = LF.cells(f.a, i => i === f.mid ? (f.hit ? 'on mid' : 'on') : (i < f.lo || i > f.hi) ? 'off' : '', { idx: true, lab: i => live ? [i === f.lo ? 'lo' : '', i === f.hi ? 'hi' : ''].filter(Boolean).join(' ') : '' })
      + `<p class="lm-cap">藍：這一次看的中間格　淡：已經丟掉的</p>`;
  },
});

/* ============ 十進位換二進位、十六進位（地基：f-binary） ============ */
Labs.reg({
  id: 'base', title: '十進位換二進位：一直除以 2', subject: 'co', lessons: [],
  desc: '每次除以 2 記下餘數，由下往上讀；再從右邊每 4 個位元一組換成十六進位',
  form: [{ id: 'n', label: '十進位（1 到 65535）', type: 'number', value: '45', size: 6 }],
  presets: [{ name: '13', v: { n: '13' } }, { name: '45', v: { n: '45' } }, { name: '200', v: { n: '200' } }],
  build(v) {
    const n0 = Math.floor(+v.n); if (!(n0 >= 1 && n0 <= 65535)) throw new Error('請輸入 1 到 65535 的整數');
    const rows = [], F = [{ rows: [], note: `把 ${n0} 換成二進位：一直除以 2，記下餘數。` }];
    for (let n = n0; n > 0; n = Math.floor(n / 2)) { rows.push([n, Math.floor(n / 2), n % 2]); F.push({ rows: rows.slice(), cur: rows.length - 1, note: `${n} ÷ 2 = ${Math.floor(n / 2)} 餘 ${n % 2}` }); }
    const bin = rows.map(x => x[2]).reverse().join(''), w = bin.split('').map((c, i) => c === '1' ? 2 ** (bin.length - 1 - i) : 0).filter(Boolean);
    F.push({ rows, up: true, bin, note: `商變成 0 就停。餘數由下往上讀：${n0} = ${bin}₂。驗算：${w.join(' + ')} = ${n0}。` });
    const pad = bin.padStart(Math.ceil(bin.length / 4) * 4, '0'), groups = pad.match(/.{4}/g), hex = groups.map(g => parseInt(g, 2).toString(16).toUpperCase());
    F.push({ rows, up: true, bin, groups, hex, end: true, note: `從右邊每 4 個位元一組（左邊不夠補 0），每組換成一個十六進位字：${groups.map((g, i) => `${g}→${hex[i]}`).join('、')}，所以 ${n0} = 0x${hex.join('')}。` });
    return F;
  },
  render(f, st) {
    const n = f.rows.length;
    let h = htmlTable(f.rows.map(r => [r[0], r[1], `<b>${r[2]}</b>`]), { head: ['被除數', '÷ 2 的商', '餘數'], cls: (i, j) => (i === f.cur ? 'cur' : '') + (f.up && j === 2 ? ' ok' : '') });
    if (f.up) h += `<p class="lm-cap">餘數由下往上讀 ↑</p>` + LF.bits('二進位', f.bin, () => 'on m');
    if (f.groups) h += `<div class="lf-row"><span class="lf-lab">十六進位</span><span class="lf-bits">${f.groups.map((g, i) => `<span class="lf-grp">${g.split('').map(c => `<span class="lm-bit">${c}</span>`).join('')}<b>${f.hex[i]}</b></span>`).join('')}</span></div>`;
    st.innerHTML = h + (n ? '' : '<p class="lm-cap">按播放開始除</p>');
  },
});

/* ============ 二補數（地基：f-twos；計組：co-arith） ============ */
Labs.reg({
  id: 'twos', title: '二補數：反過來再加 1', subject: 'co', lessons: ['co-arith'],
  desc: '正數每個位元反過來、再加 1，就是它的負數；最高位的權重是負的，所以加回去剛好是 0',
  form: [{ id: 'x', label: '正整數', type: 'number', value: '5', size: 5 }, { id: 'b', label: '位元數', type: 'select', value: '4', options: [['4', '4 位元'], ['8', '8 位元']] }],
  presets: [{ name: '4 位元：−5', v: { x: '5', b: '4' } }, { name: '8 位元：−1', v: { x: '1', b: '8' } }, { name: '8 位元：−100', v: { x: '100', b: '8' } }],
  build(v) {
    const b = +v.b === 8 ? 8 : 4, x = Math.floor(+v.x), max = 2 ** (b - 1) - 1;
    if (!(x >= 1 && x <= max)) throw new Error(`${b} 位元：請輸入 1 到 ${max}`);
    const bits = x.toString(2).padStart(b, '0'), inv = bits.split('').map(c => c === '1' ? '0' : '1').join(''), neg = (2 ** b - x).toString(2).padStart(b, '0');
    const W = Array.from({ length: b }, (_, i) => i ? 2 ** (b - 1 - i) : -(2 ** (b - 1)));
    const sum = s => s.split('').map((c, i) => c === '1' ? W[i] : 0).filter(Boolean);
    return [
      { b, W, rows: [['x', bits]], note: `${x} 寫成 ${b} 位元：${bits}。最高位是 0，所以是正數。` },
      { b, W, rows: [['x', bits], ['反過來', inv]], flip: true, note: `每一位反過來（0 變 1、1 變 0）：${inv}。` },
      { b, W, rows: [['x', bits], ['反過來', inv], ['再加 1', neg]], neg: true, note: `再加 1：${inv} + 1 = ${neg}。這就是 −${x}。` },
      { b, W, rows: [['x', bits], ['反過來', inv], ['再加 1', neg]], neg: true, chk: true, note: `驗算：最高位的權重是 −${2 ** (b - 1)}，${sum(neg).map(w => w < 0 ? '−' + -w : w).join(' + ')} = −${x}。` },
      { b, W, rows: [['x', bits], ['−x', neg], ['相加', '0'.repeat(b)]], add: true, end: true, note: `${bits} + ${neg} = 1${'0'.repeat(b)}：最左邊多出來的進位丟掉，剩下 ${b} 個 0。x + (−x) = 0，所以電路只要一個加法器。` },
    ];
  },
  render(f, st) {
    let h = `<div class="lf-row"><span class="lf-lab">權重</span><span class="lf-bits">${f.W.map((w, i) => `<span class="lf-w${i ? '' : ' s'}">${w < 0 ? '−' + -w : w}</span>`).join('')}</span></div>`;
    f.rows.forEach(([lab, s], r) => {
      const last = r === f.rows.length - 1;
      h += LF.bits(lab, s, (i, c) => i === 0 && c === '1' ? 'on s' : f.add && last ? 'on mid' : last && r > 0 ? 'on m' : '');
    });
    if (f.add) h += `<p class="lm-cap">最左邊進位出去的 1 丟掉</p>`;
    st.innerHTML = h;
  },
});

/* ============ 遞迴：呼叫堆疊（地基：f-recursion） ============ */
Labs.reg({
  id: 'callstack', title: '遞迴：呼叫一層一層疊上去', subject: 'ds', lessons: [],
  desc: '每呼叫一次就疊一層、停在那裡等；碰到終止條件才一層一層把答案傳回去',
  form: [{ id: 'f', label: '函式', type: 'select', value: 'fact', options: [['fact', 'fact(n) = n × fact(n−1)'], ['sum', 'sum(n) = n + sum(n−1)']] }, { id: 'n', label: 'n（0 到 6）', type: 'number', value: '3', size: 3 }],
  presets: [{ name: 'fact(3)', v: { f: 'fact', n: '3' } }, { name: 'fact(5)', v: { f: 'fact', n: '5' } }, { name: 'sum(4)', v: { f: 'sum', n: '4' } }],
  build(v) {
    const n = Math.floor(+v.n); if (!(n >= 0 && n <= 6)) throw new Error('n 請輸入 0 到 6');
    const fact = v.f !== 'sum', nm = k => `${fact ? 'fact' : 'sum'}(${k})`, op = fact ? '×' : '+', base = fact ? 1 : 0;
    const st = [], F = [], snap = (note, ex = {}) => F.push(Object.assign({ st: st.map(x => Object.assign({}, x)), note }, ex));
    for (let k = n; k >= 0; k--) {
      st.push({ k, nm: nm(k), ret: null });
      if (k === 0) { st[st.length - 1].ret = base; snap(`${nm(0)}：碰到終止條件 n == 0，直接回傳 ${base}，不再往下呼叫。`, { base: true }); }
      else snap(`${nm(k)} 要先知道 ${nm(k - 1)}：疊一層上去，${nm(k)} 停在這裡等。`);
    }
    let val = base;
    for (let k = 1; k <= n; k++) {
      const prev = val; st.pop(); val = fact ? k * prev : k + prev; st[st.length - 1].ret = val;
      snap(`${nm(k - 1)} 回傳 ${prev}，那一層拿掉；${nm(k)} = ${k} ${op} ${prev} = ${val}。`);
    }
    snap(`答案 ${nm(n)} = ${val}。最多同時疊了 ${n + 1} 層；遞迴太深、疊太多層，就會 stack overflow。`, { end: true });
    return F;
  },
  render(f, st) {
    const W = 300, h = 38, gap = 6, H = Math.max(1, f.st.length) * (h + gap) + 30;
    let s = '';
    f.st.forEach((x, i) => {
      const y = H - 20 - (i + 1) * (h + gap), top = i === f.st.length - 1;
      s += `<g class="lm-node ${top ? 'on' : ''} ${x.ret != null ? 'ok' : ''}"><rect x="40" y="${y}" width="${W - 80}" height="${h}" rx="6"/><text x="${W / 2}" y="${y + 24}">${x.ret != null ? `${x.nm} = ${x.ret}` : `${x.nm}：等下一層`}</text></g>`;
    });
    s += LM.line(30, H - 16, W - 30, H - 16, 'axis') + LM.text(W / 2, H - 2, '堆疊底（第一次呼叫）', 'am');
    st.innerHTML = LM.W(W, H, s) + `<p class="lm-cap">藍框：現在在跑的這一層　綠底：已經算出答案</p>`;
  },
});

/* ============ 二元樹的四種走訪（資結：ds-bst#1） ============ */
Labs.reg({
  id: 'trav', title: '二元樹走訪：根排在什麼時候', subject: 'ds', lessons: ['ds-bst'],
  desc: '前序（根左右）、中序（左根右）、後序（左右根）、層序（一層一層）；看拜訪的先後',
  form: [{ id: 'keys', label: '依序插入 BST 的數', value: '50 30 70 20 40 60 80', wide: true }, { id: 'o', label: '走訪', type: 'select', value: 'in', options: [['pre', '前序：根、左、右'], ['in', '中序：左、根、右'], ['post', '後序：左、右、根'], ['level', '層序：一層一層']] }],
  presets: [{ name: '中序（BST 會排好）', v: { o: 'in' } }, { name: '前序', v: { o: 'pre' } }, { name: '後序', v: { o: 'post' } }, { name: '層序', v: { o: 'level' } }],
  build(v) {
    const ks = nums(v.keys); if (!ks.length || ks.length > 12) throw new Error('請輸入 1 到 12 個數');
    if (new Set(ks).size !== ks.length) throw new Error('數字不要重複');
    let root = null; const ins = (n, k) => { if (!n) return { k, l: null, r: null }; if (k < n.k) n.l = ins(n.l, k); else n.r = ins(n.r, k); return n; };
    ks.forEach(k => { root = ins(root, k); });
    const seq = [], o = v.o;
    if (o === 'level') { const q = [root]; while (q.length) { const n = q.shift(); seq.push(n.k); if (n.l) q.push(n.l); if (n.r) q.push(n.r); } }
    else (function go(n) { if (!n) return; if (o === 'pre') seq.push(n.k); go(n.l); if (o === 'in') seq.push(n.k); go(n.r); if (o === 'post') seq.push(n.k); })(root);
    const name = { pre: '前序：根、左、右', in: '中序：左、根、右', post: '後序：左、右、根', level: '層序：一層一層、由左到右（用佇列）' }[o];
    const F = [{ root, seq: [], note: `${name}。` }];
    seq.forEach((k, i) => F.push({ root, seq: seq.slice(0, i + 1), cur: k, note: `第 ${i + 1} 個拜訪 ${k}。目前：${seq.slice(0, i + 1).join(' ')}` }));
    F.push({ root, seq, end: true, note: `${name.split('：')[0]}：${seq.join(' ')}${o === 'in' ? '。BST 的中序剛好由小到大。' : '。'}` });
    return F;
  },
  render(f, st) {
    const ord = new Map(f.seq.map((k, i) => [k, i + 1]));
    st.innerHTML = svgTree(f.root, { hl: f.cur != null ? [f.cur] : [], hl2: f.seq.filter(k => k !== f.cur), sub: n => ord.has(n.k) ? '#' + ord.get(n.k) : '' }) + `<p class="lm-cap">輸出：${f.seq.join(' ') || '（還沒開始）'}</p>`;
  },
});

/* ============ 中序轉後序（資結：ds-amortized#2） ============ */
Labs.reg({
  id: 'postfix', title: '中序轉後序：運算子先進堆疊等', subject: 'ds', lessons: ['ds-amortized'],
  desc: '數字直接輸出；運算子進堆疊前，先把頂端優先序比它高或一樣的彈出來（^ 是右結合，一樣的不彈）',
  form: [{ id: 'e', label: '中序式（數字或字母、+ − * / ^ 和括號）', value: 'a + b * c - d', wide: true }],
  presets: [{ name: 'a + b * c - d', v: { e: 'a + b * c - d' } }, { name: '有括號', v: { e: '( a + b ) * ( c - d )' } }, { name: '^ 右結合', v: { e: '2 ^ 3 ^ 2' } }],
  build(v) {
    const tk = String(v.e).replace(/−/g, '-').replace(/×/g, '*').match(/[A-Za-z0-9.]+|[-+*/^()]/g) || [];
    if (!tk.length || tk.length > 21) throw new Error('請輸入 1 到 21 個符號');
    const P = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }, out = [], stk = [], F = [];
    const snap = (t, note) => F.push({ t, out: out.slice(), stk: stk.slice(), note });
    snap(null, '由左往右讀。數字直接輸出；運算子先放進堆疊等。');
    for (const t of tk) {
      if (/^[A-Za-z0-9.]+$/.test(t)) { out.push(t); snap(t, `讀 ${t}：運算元，直接輸出。`); continue; }
      if (t === '(') { stk.push(t); snap(t, '讀 (：直接放進堆疊。'); continue; }
      if (t === ')') { const got = []; while (stk.length && stk[stk.length - 1] !== '(') { got.push(stk.pop()); out.push(got[got.length - 1]); } if (!stk.length) throw new Error('括號沒有配對'); stk.pop(); snap(t, `讀 )：一路彈出到 (${got.length ? `（輸出 ${got.join(' ')}）` : ''}，兩個括號都丟掉。`); continue; }
      const got = [];
      while (stk.length && stk[stk.length - 1] !== '(' && (P[stk[stk.length - 1]] > P[t] || (P[stk[stk.length - 1]] === P[t] && t !== '^'))) { got.push(stk.pop()); out.push(got[got.length - 1]); }
      stk.push(t);
      snap(t, `讀 ${t}：${got.length ? `頂端的 ${got.join(' ')} 優先序${t === '^' ? '比較高' : '比較高或一樣'}，先彈出輸出；` : `頂端沒有${t === '^' ? '比它高' : '比它高或一樣'}的，`}再把 ${t} 放進去。${t === '^' && stk.filter(x => x === '^').length > 1 ? '（^ 右結合：一樣的 ^ 不彈）' : ''}`);
    }
    const rest = []; while (stk.length) { const x = stk.pop(); if (x === '(') throw new Error('括號沒有配對'); rest.push(x); out.push(x); }
    snap(null, rest.length ? `讀完了：堆疊剩下的 ${rest.join(' ')} 依序彈出。` : '讀完了，堆疊是空的。');
    F.push(Object.assign({}, F[F.length - 1], { end: true, note: `後序式：${out.join(' ')}` }));
    return F;
  },
  render(f, st) {
    st.innerHTML = `<div class="lf-row"><span class="lf-lab">讀到</span><span class="lf-tok">${f.t == null ? '—' : f.t}</span></div>`
      + `<div class="lf-row"><span class="lf-lab">堆疊</span><span class="lf-stk">${f.stk.map((x, i) => `<span class="lm-bit${i === f.stk.length - 1 ? ' on m' : ''}">${x}</span>`).join('') || '<span class="muted small">（空）</span>'}<em>← 頂端</em></span></div>`
      + `<div class="lf-row"><span class="lf-lab">輸出</span><span class="lf-stk">${f.out.map(x => `<span class="lm-bit${f.end ? ' on mid' : ''}">${x}</span>`).join('') || '<span class="muted small">（還沒有）</span>'}</span></div>`;
  },
});
