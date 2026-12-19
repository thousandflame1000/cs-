/* 資工所衝刺站 — 地基與入門的互動實驗：二分搜尋、進位轉換、二補數、遞迴呼叫堆疊、樹的走訪、中序轉後序、
   成長速度、真值表、環狀佇列、連續配置、活動選擇、找零錢、KMP 的 π
   顏色只有三種意思：藍＝現在看的這一格、綠＝確定的答案、淡掉＝已經丟掉不用看；紅只給「負的權重（二補數的最高位）」。 */
'use strict';

const LF = {
  /* 一排格子：cls(i) 回傳 'on'（現在看）／'on mid'（答案）／'off'（丟掉）；opt.idx 顯示索引、opt.lab(i) 顯示下面的標籤 */
  cells(a, cls, opt = {}) {
    // 沒指定寬度就看格子數：最寬 52、最窄 34；總寬超過 380 才平均折成幾列（手機卡片約 324 寬，380 縮到 0.85 倍字還清楚）
    // lab 回傳陣列＝好幾個指標（lo／hi、front／rear）：每個指標固定在自己那一行，帶 data-k，移動時橫著滑過去
    const two = opt.lab && a.some((_, i) => Array.isArray(opt.lab(i)));
    const n = Math.max(1, a.length), w = opt.w || Math.max(34, Math.min(52, Math.floor(310 / n))), rows = Math.ceil((n * w + 20) / 380), per = Math.ceil(n / rows), RH = two ? 112 : opt.lab ? 96 : opt.idx ? 76 : 60;
    let s = '';
    const uk = opt.keys && new Set(a).size === a.length;   // keys：值都不一樣時用值當 key，交換位置時格子滑過去
    a.forEach((x, i) => {
      const X = 10 + (i % per) * w, Y = Math.floor(i / per) * RH, c = X + (w - 6) / 2;
      s += `<g class="lm-cell ${cls(i)}"${uk ? ` data-k="v${x}"` : ''}><rect x="${X}" y="${Y + 10}" width="${w - 6}" height="40" rx="6"/><text class="v" x="${c}" y="${Y + 37}" style="font-size:16px">${x}</text></g>`;
      if (opt.idx) s += LM.text(c, Y + 68, i, 'am');
      const L = opt.lab && opt.lab(i);
      if (Array.isArray(L)) L.forEach((t, j) => { if (t) s += `<g data-k="${t}">${LM.text(c, Y + 90 + j * 16, t, 'lf-ptr')}</g>`; });
      else if (L) s += LM.text(c, Y + 90, L, '');
    });
    return LM.W(Math.min(n, per) * w + 20, rows * RH, s);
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
  presets: [{ name: '找得到', v: { arr: '2,5,8,12,16,23,38,56,72', t: '23' } }, { name: '找不到', v: { arr: '2,5,8,12,16,23,38,56,72', t: '40' } }, { name: '16 個數', v: { arr: '1,3,4,6,9,11,14,17,20,22,25,28,31,33,36,40', t: '33' } }, { name: '例題：8 個數找 10', kp: 'f-bsearch', v: { arr: '1,3,4,7,9,11,15,20', t: '10' } }],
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
    st.innerHTML = LF.cells(f.a, i => i === f.mid ? (f.hit ? 'on mid' : 'on') : (i < f.lo || i > f.hi) ? 'off' : '', { idx: true, lab: i => live ? [i === f.lo ? 'lo' : '', i === f.hi ? 'hi' : ''] : ['', ''] })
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
  presets: [{ name: '4 位元：−5', v: { x: '5', b: '4' } }, { name: '8 位元：−1', v: { x: '1', b: '8' } }, { name: '8 位元：−100', v: { x: '100', b: '8' } }, { name: '例題：−6 的 8 位元', kp: 'f-twos', v: { x: '6', b: '8' } }],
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
    F.forEach(f => f.max = n + 1);   // 圖的高度從頭就照最深的時候留：疊上去時底下那幾層不會被往下推
    return F;
  },
  render(f, st) {
    const W = 300, h = 38, gap = 6, H = Math.max(1, f.max || f.st.length) * (h + gap) + 30;
    let s = '';
    f.st.forEach((x, i) => {
      const y = H - 20 - (i + 1) * (h + gap), top = i === f.st.length - 1;
      s += `<g class="lm-node ${top ? 'on' : ''} ${x.ret != null ? 'ok' : ''}" data-k="${x.k}"><rect x="40" y="${y}" width="${W - 80}" height="${h}" rx="6"/><text x="${W / 2}" y="${y + 24}">${x.ret != null ? `${x.nm} = ${x.ret}` : `${x.nm}：等下一層`}</text></g>`;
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
  presets: [{ name: 'a + b * c - d', v: { e: 'a + b * c - d' } }, { name: '有括號', v: { e: '( a + b ) * ( c - d )' } }, { name: '^ 右結合', v: { e: '2 ^ 3 ^ 2' } }, { name: '例題：a*(b+c)-d/e', kp: 'ds-amortized#2', v: { e: 'a * ( b + c ) - d / e' } }],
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
      + `<div class="lf-row"><span class="lf-lab">堆疊</span><span class="lf-stk">${f.stk.map((x, i) => `<span class="lm-bit${i === f.stk.length - 1 ? ' on m' : ''}" data-k="${x}">${x}</span>`).join('') || '<span class="muted small">（空）</span>'}<em>← 頂端</em></span></div>`
      + `<div class="lf-row"><span class="lf-lab">輸出</span><span class="lf-stk">${f.out.map(x => `<span class="lm-bit${f.end ? ' on mid' : ''}" data-k="${x}">${x}</span>`).join('') || '<span class="muted small">（還沒有）</span>'}</span></div>`;
  },
});

/* ============ 成長速度（地基：f-func、f-bigo；演算法：al-recurrence#1） ============ */
const LFT = {
  sec(s) {   // 每秒 10⁹ 步要跑多久
    if (s < 1e-6) return '不到 1 微秒';
    const U = [[1e-3, 1e-6, '微秒'], [1, 1e-3, '毫秒'], [60, 1, '秒'], [3600, 60, '分鐘'], [86400, 3600, '小時'], [3.156e7, 86400, '天']];
    for (const [lim, u, nm] of U) if (s < lim) return `${LM.fmt(s / u, 1)} ${nm}`;
    const y = s / 3.156e7; return y > 1.38e10 ? '比宇宙年齡還久' : y >= 1e6 ? `約 ${LFT.big(y)} 年` : `${LM.fmt(y, 1)} 年`;
  },
  big(x) { if (x < 1e6) return Math.round(x).toLocaleString('en-US'); const k = Math.floor(Math.log10(x)); return `${LM.fmt(x / 10 ** k, 1)} × 10^${k}`; },
};
Labs.reg({
  id: 'growth', title: '成長速度：n 變大時誰先跑不完', subject: 'al', lessons: [],
  desc: '假設電腦每秒做 10⁹ 步：n 從 10 長到 100，n、n lg n、n² 都還很快，2ⁿ 早就跑不完',
  form: [{ id: 'ns', label: 'n 依序是（最多 8 個）', value: '10 20 40 60 100', wide: true }],
  presets: [{ name: 'n = 10 到 100', v: { ns: '10 20 40 60 100' } }, { name: '大資料', v: { ns: '1000 100000 10000000' } }],
  build(v) {
    const ns = nums(v.ns).filter(x => x >= 1).slice(0, 8); if (!ns.length) throw new Error('請輸入至少一個 n ≥ 1');
    const fs = [['lg n', n => Math.log2(n)], ['n', n => n], ['n lg n', n => n * Math.log2(n)], ['n²', n => n * n], ['n³', n => n ** 3], ['2ⁿ', n => 2 ** n]];
    const F = [{ rows: [], note: '假設電腦每秒做 10⁹ 步（十億步）。按播放，看 n 越來越大時每種長法要跑多久。' }];
    ns.forEach(n => {
      const rows = fs.map(([nm, f]) => { const s = f(n); return [nm, LFT.big(s), LFT.sec(s / 1e9), s / 1e9 > 86400]; });
      const slow = rows.filter(r => r[3]).map(r => r[0]);
      F.push({ n, rows, note: `n = ${n.toLocaleString('en-US')}：${slow.length ? `${slow.join('、')} 已經要跑超過一天` : '全部都在一天內跑完'}${rows[3][3] ? '' : `；n² 要 ${rows[3][2]}`}。` });
    });
    F.push(Object.assign({}, F[F.length - 1], { end: true, note: '常數再大也沒用：n 夠大時，指數一定輸給多項式，次數大的多項式一定輸給次數小的。' }));
    return F;
  },
  render(f, st) {
    st.innerHTML = (f.n ? `<p class="lm-cap">n = <b>${f.n.toLocaleString('en-US')}</b></p>` : '<p class="lm-cap" style="visibility:hidden">n = <b>0</b></p>')   // 第一步也留這一行，表格才不會在下一步被推下去
      + htmlTable(f.rows.map(r => [r[0], r[1], r[2]]), { head: ['長法', '大約幾步', '要跑多久'], cls: (i, j) => j === 2 && f.rows[i][3] ? 'over' : '' })
      + `<p class="lm-cap">紅字：超過一天</p>`;
  },
});

/* ============ 真值表（離散：dm-logic#1；地基：f-gate） ============ */
const LTruth = {
  parse(src) {
    const s = String(src).replace(/<->|<=>|↔|≡/g, ' IFF ').replace(/->|=>|→/g, ' IMP ').replace(/[∧&·*]/g, ' AND ').replace(/[∨|+]/g, ' OR ').replace(/[⊕^]/g, ' XOR ').replace(/[¬!~'’]/g, ' NOT ').replace(/\(/g, ' ( ').replace(/\)/g, ' ) ');
    const tk = s.split(/\s+/).filter(Boolean).map(t => /^(and|or|not|xor|imp|iff)$/i.test(t) ? t.toUpperCase() : t); let i = 0;
    const vars = new Set(), peek = () => tk[i], eat = t => { if (tk[i] !== t) throw new Error(`這裡應該是 ${t === ')' ? '右括號' : t}`); i++; };
    const atom = () => { const t = tk[i++]; if (t === '(') { const e = iff(); eat(')'); return e; } if (t === 'NOT') return { op: 'NOT', a: atom() }; if (/^[a-z]$/.test(t || '')) { vars.add(t); return { v: t }; } throw new Error('式子看不懂：' + (t || '結尾少東西')); };
    const bin = (sub, ops) => () => { let e = sub(); while (ops.includes(peek())) { const op = tk[i++]; e = { op, a: e, b: sub() }; } return e; };
    const and = bin(atom, ['AND']), xor = bin(and, ['XOR']), or = bin(xor, ['OR']);
    const imp = () => { const a = or(); if (peek() === 'IMP') { i++; return { op: 'IMP', a, b: imp() }; } return a; };   // 右結合
    const iff = bin(imp, ['IFF']);
    const e = iff(); if (i < tk.length) throw new Error('式子後面多了：' + tk.slice(i).join(' '));
    return { e, vars };
  },
  ev(e, env) {
    if (e.v) return env[e.v]; const a = LTruth.ev(e.a, env); if (e.op === 'NOT') return !a; const b = LTruth.ev(e.b, env);
    return { AND: a && b, OR: a || b, XOR: a !== b, IMP: !a || b, IFF: a === b }[e.op];
  },
};
Labs.reg({
  id: 'truth', title: '真值表：每一種真假組合代進去', subject: 'dm', lessons: ['dm-logic'],
  desc: '把 p、q（、r）的每一種真假組合代進去；兩個式子每一列都一樣，就是等價',
  form: [{ id: 'e', label: '式子（可打 ! & | -> <-> ^）', value: 'p -> q', wide: true }, { id: 'e2', label: '跟這個比（可空白）', value: '!q -> !p', wide: true }, { id: 'bin', label: '用 1／0 表示', type: 'check', value: false }],
  presets: [{ name: '逆否：等價', v: { e: 'p -> q', e2: '!q -> !p' } }, { name: '逆命題：不等價', v: { e: 'p -> q', e2: 'q -> p' } }, { name: '笛摩根', v: { e: '!(p & q)', e2: '!p | !q' } }, { name: 'XOR 閘', v: { e: 'a ^ b', e2: '(a | b) & !(a & b)', bin: true } }, { name: '例題：¬(¬a·b)·b', kp: 'f-gate', v: { e: '!(!a * b) * b', e2: 'a * b', bin: true } }, { name: '例題：¬(p→q) 與 p∧¬q', kp: 'dm-logic#1', v: { e: '!(p -> q)', e2: 'p & !q' } }],
  build(v) {
    const A = LTruth.parse(v.e), B = String(v.e2 || '').trim() ? LTruth.parse(v.e2) : null;
    const vars = [...new Set([...A.vars, ...(B ? B.vars : [])])].sort(); if (!vars.length || vars.length > 3) throw new Error('變數要 1 到 3 個（單一字母）');
    const bin = v.bin === true || v.bin === 'true', T = x => bin ? (x ? '1' : '0') : (x ? 'T' : 'F');
    const head = [...vars, String(v.e).trim(), ...(B ? [String(v.e2).trim()] : [])], rows = [], F = [{ head, rows: [], note: `${vars.length} 個變數，共 ${2 ** vars.length} 種真假組合。一列一列代進去。` }];
    for (let m = 0; m < 2 ** vars.length; m++) {
      const env = {}; vars.forEach((x, j) => { const bit = !!((m >> (vars.length - 1 - j)) & 1); env[x] = bin ? bit : !bit; });   // 0／1 從 00 開始；T／F 照課本從 TT 開始
      const a = LTruth.ev(A.e, env), b = B ? LTruth.ev(B.e, env) : null;
      rows.push({ c: [...vars.map(x => T(env[x])), T(a), ...(B ? [T(b)] : [])], a, diff: B ? a !== b : false });
      F.push({ head, rows: rows.slice(), cur: m, note: `${vars.map(x => `${x} = ${T(env[x])}`).join('、')}：左邊 ${T(a)}${B ? `，右邊 ${T(b)}${a !== b ? '，不一樣' : ''}` : ''}。` });
    }
    const diff = rows.filter(r => r.diff).length, nt = rows.filter(r => r.a).length;
    F.push({ head, rows, end: true, note: B ? (diff ? `有 ${diff} 列不一樣（紅字），所以不等價。` : '每一列都一樣，所以兩個式子等價。') : nt === rows.length ? '每一列都是真：這是恆真式。' : nt === 0 ? '每一列都是假：這是矛盾式。' : `${rows.length} 列裡有 ${nt} 列是真。` });
    return F;
  },
  render(f, st) {
    st.innerHTML = htmlTable(f.rows.map(r => r.c), { head: f.head.map(h => esc(h)), cls: (i, j) => [i === f.cur ? 'cur' : '', f.rows[i].diff && j >= f.head.length - 2 && f.end ? 'over' : ''].join(' ') });
  },
});

/* ============ 環狀佇列（資結：ds-amortized#1；地基：f-list） ============ */
Labs.reg({
  id: 'cqueue', title: '環狀佇列：front、rear 繞一圈', subject: 'ds', lessons: ['ds-amortized'],
  desc: 'front 指第一個元素的前一格、rear 指最後一個；空：front == rear；滿：(rear + 1) % n == front，所以最多放 n − 1 個',
  form: [{ id: 'n', label: '格數 n（3 到 8）', type: 'number', value: '5', size: 3 }, { id: 'ops', label: '操作（enq 數字；deq）', value: 'enq 10; enq 20; enq 30; deq; enq 40; enq 50; enq 60', wide: true }],
  presets: [{ name: '繞回第 0 格、最後滿了', v: { n: '5', ops: 'enq 10; enq 20; enq 30; deq; enq 40; enq 50; enq 60' } }, { name: '拿到空', v: { n: '4', ops: 'enq 1; enq 2; deq; deq; deq' } }],
  build(v) {
    const n = Math.floor(+v.n); if (!(n >= 3 && n <= 8)) throw new Error('格數請輸入 3 到 8');
    const ops = String(v.ops).split(/[;；\n]+/).map(x => x.trim()).filter(Boolean); if (ops.length > 14) throw new Error('最多 14 個操作');
    const q = Array(n).fill(''), F = []; let front = 0, rear = 0;
    const cnt = () => (rear - front + n) % n, snap = (note, ex = {}) => F.push(Object.assign({ q: q.slice(), n, front, rear, cnt: cnt(), note }, ex));
    snap(`front = rear = 0：空的。最多能放 ${n} − 1 = ${n - 1} 個。`);
    for (const op of ops) {
      const m = op.match(/^(enq|deq)\s*(-?\d+)?$/i); if (!m) throw new Error('看不懂：' + op);
      if (m[1].toLowerCase() === 'enq') {
        if ((rear + 1) % n === front) { snap(`enq ${m[2]}：(rear + 1) % ${n} = ${(rear + 1) % n} = front，滿了，放不進去。`, { full: true }); continue; }
        rear = (rear + 1) % n; q[rear] = m[2] || '?'; snap(`enq ${m[2]}：rear = (rear + 1) % ${n} = ${rear}，放進第 ${rear} 格。${rear === 0 ? '繞回第 0 格了。' : ''}`, { hit: rear });
      } else {
        if (front === rear) { snap('deq：front == rear，空的，拿不出東西。', { empty: true }); continue; }
        front = (front + 1) % n; const x = q[front]; q[front] = ''; snap(`deq：front = (front + 1) % ${n} = ${front}，拿出第 ${front} 格的 ${x}。`, { hit: front, out: x });
      }
    }
    F.push(Object.assign({}, F[F.length - 1], { end: true, hit: null, note: `現在有 (rear − front + n) % n = (${rear} − ${front} + ${n}) % ${n} = ${cnt()} 個。` }));
    return F;
  },
  render(f, st) {
    const inq = i => { for (let k = 1; k <= f.cnt; k++) if ((f.front + k) % f.n === i) return true; return false; };
    st.innerHTML = LF.cells(f.q.map(x => x === '' ? '·' : x), i => i === f.hit ? 'on' : inq(i) ? '' : 'off', { idx: true, lab: i => [i === f.front ? 'front' : '', i === f.rear ? 'rear' : ''] })
      + `<p class="lm-cap">${f.full ? '<b class="bad-t">滿了</b>　' : f.empty ? '<b class="bad-t">空的</b>　' : ''}佇列裡有 ${f.cnt} 個　淡：不在佇列裡的格子</p>`;
  },
});

/* ============ 連續配置：first／best／worst fit（OS：os-memory#2） ============ */
Labs.reg({
  id: 'fit', title: 'First／Best／Worst fit：洞要選哪個', subject: 'os', lessons: ['os-memory'],
  desc: 'first 挑第一個夠大的、best 挑夠大的裡面最小的、worst 挑最大的；放不下時看外部碎片',
  form: [{ id: 'alg', label: '策略', type: 'select', value: 'first', options: [['first', 'First-fit'], ['best', 'Best-fit'], ['worst', 'Worst-fit']] }, { id: 'holes', label: '空洞大小（照位址順序，KB）', value: '100 500 200 300 600', wide: true }, { id: 'req', label: '依序要放的行程（KB）', value: '212 417 112 426', wide: true }],
  presets: [{ name: 'First-fit', v: { alg: 'first' } }, { name: 'Best-fit', v: { alg: 'best' } }, { name: 'Worst-fit', v: { alg: 'worst' } }, { name: '例題：First-fit 放四個', kp: 'os-memory#2', v: { alg: 'first', holes: '100 500 200 300 600', req: '212 417 112 426' } }],
  build(v) {
    const h = nums(v.holes), rq = nums(v.req); if (!h.length || h.length > 8 || !rq.length || rq.length > 8) throw new Error('洞和行程各 1 到 8 個');
    const nm = { first: 'First-fit', best: 'Best-fit', worst: 'Worst-fit' }[v.alg] || 'First-fit', F = [{ h: h.slice(), note: `${nm}：依序放 ${rq.join('、')} KB。` }];
    let fail = 0;
    rq.forEach(r => {
      const ok = h.map((x, i) => x >= r ? i : -1).filter(i => i >= 0);
      F.push({ h: h.slice(), r, ok, note: `要放 ${r} KB：${ok.length ? `夠大的洞有 ${ok.map(i => h[i]).join('、')}` : '沒有一個洞夠大'}。` });
      if (!ok.length) { fail++; const tot = h.reduce((a, b) => a + b, 0); F.push({ h: h.slice(), r, ok, bad: true, note: `${r} KB 放不下：洞加起來還有 ${tot} KB，但沒有一個洞連續夠大，這就是外部碎片。` }); return; }
      const pick = v.alg === 'best' ? ok.reduce((a, b) => h[b] < h[a] ? b : a) : v.alg === 'worst' ? ok.reduce((a, b) => h[b] > h[a] ? b : a) : ok[0];
      const why = v.alg === 'best' ? '夠大的裡面最小的' : v.alg === 'worst' ? '最大的' : '第一個夠大的';
      F.push({ h: h.slice(), r, ok, pick, note: `選 ${h[pick]} KB（${why}），放進去後剩 ${h[pick] - r} KB。` });
      h[pick] -= r;
    });
    F.push({ h: h.slice(), end: true, note: `${nm}：${fail ? `有 ${fail} 個放不下` : '全部放得下'}；剩下的洞 ${h.join('、')} KB。` });
    return F;
  },
  render(f, st) {
    st.innerHTML = LF.cells(f.h, i => i === f.pick ? 'on' : f.ok && f.ok.includes(i) ? '' : f.ok ? 'off' : '', { w: 64, idx: true }) + (f.r ? `<p class="lm-cap">要放 <b>${f.r}</b> KB${f.bad ? '　<b class="bad-t">放不下</b>' : ''}　淡：太小的洞</p>` : '');
  },
});

/* ============ 活動選擇（演算法：al-greedy#2） ============ */
Labs.reg({
  id: 'activity', title: '活動選擇：先挑最早結束的', subject: 'al', lessons: ['al-greedy'],
  desc: '照結束時間排序，能放就放；換成「最短的先」或「最早開始的先」，就可能排得比較少',
  form: [{ id: 'acts', label: '活動（開始-結束）', value: '1-4 3-5 0-6 5-7 3-9 5-9 6-10 8-11 8-12 2-14 12-16', wide: true }, { id: 'rule', label: '規則', type: 'select', value: 'end', options: [['end', '最早結束的先（對）'], ['short', '最短的先'], ['start', '最早開始的先']] }],
  presets: [{ name: '最早結束（課本例）', v: { rule: 'end' } }, { name: '最短的先：反例', v: { acts: '1-5 4-7 6-10', rule: 'short' } }, { name: '最早開始：反例', v: { acts: '1-10 2-3 4-5', rule: 'start' } }, { name: '例題：[0,3) 等 5 個活動', kp: 'al-greedy#2', v: { acts: '0-3 1-2 2-4 3-5 4-6', rule: 'end' } }],
  build(v) {
    const A = String(v.acts).split(/[\s,，]+/).filter(Boolean).map((x, i) => { const m = x.match(/^(\d+)\s*-\s*(\d+)$/); if (!m || +m[1] >= +m[2]) throw new Error('活動要寫成 開始-結束，例如 1-4'); return { i, s: +m[1], e: +m[2], nm: String.fromCharCode(65 + i) }; });
    if (!A.length || A.length > 12) throw new Error('活動 1 到 12 個');
    const key = { end: a => a.e, short: a => a.e - a.s, start: a => a.s }[v.rule] || (a => a.e), rn = { end: '結束時間', short: '長度', start: '開始時間' }[v.rule] || '結束時間';
    const ord = A.slice().sort((a, b) => key(a) - key(b) || a.e - b.e), pick = [], F = [{ A, pick: [], note: `照${rn}由小到大看：${ord.map(a => a.nm).join(' ')}。` }];
    const clash = a => pick.some(b => a.s < b.e && b.s < a.e);
    ord.forEach(a => {
      if (clash(a)) F.push({ A, pick: pick.slice(), cur: a.i, skip: true, note: `${a.nm}（${a.s}–${a.e}）跟已經選的重疊，跳過。` });
      else { pick.push(a); F.push({ A, pick: pick.slice(), cur: a.i, note: `${a.nm}（${a.s}–${a.e}）不衝突，選它。` }); }
    });
    let best = 0, last = -Infinity; A.slice().sort((a, b) => a.e - b.e).forEach(a => { if (a.s >= last) { best++; last = a.e; } });
    F.push({ A, pick, end: true, note: `選了 ${pick.length} 個：${pick.map(a => a.nm).join(' ')}。最多能排 ${best} 個${pick.length < best ? '，這個規則排少了' : ''}。` });
    return F;
  },
  render(f, st) {
    const mx = Math.max(...f.A.map(a => a.e)), sx = Math.min(30, 270 / mx), W = mx * sx + 60, H = f.A.length * 26 + 34, on = new Set(f.pick.map(a => a.i));
    let s = '';
    for (let t = 0; t <= mx; t += mx > 20 ? 5 : 2) s += LM.line(40 + t * sx, 8, 40 + t * sx, H - 18, 'grid') + LM.text(40 + t * sx, H - 4, t, 'am');
    f.A.forEach((a, k) => {
      const y = 12 + k * 26, cls = a.i === f.cur ? (f.skip ? 'off' : 'on') : on.has(a.i) ? 'on mid' : '';
      s += LM.text(30, y + 15, a.nm, 'am', 'end') + `<g class="lm-cell ${cls}"><rect x="${40 + a.s * sx}" y="${y}" width="${(a.e - a.s) * sx}" height="18" rx="4"/></g>`;
    });
    st.innerHTML = LM.W(W, H, s) + '<p class="lm-cap">綠：已經選的　藍：這次看的　淡：重疊、跳過</p>';
  },
});

/* ============ 找零錢：貪婪 vs DP（演算法：al-greedy#6） ============ */
Labs.reg({
  id: 'coin', title: '找零錢：貪婪會錯，DP 不會', subject: 'al', lessons: ['al-greedy', 'al-dp'],
  desc: '貪婪每次拿最大的；DP 算 M[a]＝湊 a 元最少幾枚＝1 + 最小的 M[a − 幣值]',
  form: [{ id: 'c', label: '幣值', value: '1 3 4', size: 12 }, { id: 'a', label: '金額（1 到 30）', type: 'number', value: '6', size: 4 }],
  presets: [{ name: '{1,3,4} 湊 6', v: { c: '1 3 4', a: '6' } }, { name: '{1,7,10} 湊 14', v: { c: '1 7 10', a: '14' } }, { name: '{1,5,10,25} 湊 30（貪婪對）', v: { c: '1 5 10 25', a: '30' } }, { name: '例題：{1,7,10} 湊 14', kp: 'al-greedy#6', v: { c: '1 7 10', a: '14' } }],
  build(v) {
    const C = [...new Set(nums(v.c))].filter(x => x >= 1).sort((a, b) => a - b), amt = Math.floor(+v.a);
    if (!C.includes(1)) throw new Error('幣值要有 1，才湊得出每個金額'); if (!(amt >= 1 && amt <= 30)) throw new Error('金額請輸入 1 到 30');
    const F = [], g = []; let r = amt;
    F.push({ g: [], M: [], note: `幣值 ${C.join('、')}，要湊 ${amt} 元。先用貪婪：每次拿不超過剩下金額的最大幣值。` });
    while (r > 0) { const c = C.filter(x => x <= r).pop(); g.push(c); r -= c; F.push({ g: g.slice(), M: [], note: `剩 ${r + c} 元，拿 ${c}，剩 ${r}。` }); }
    const M = [0], P = [0];
    F.push({ g, M: M.slice(), gd: true, note: `貪婪用了 ${g.length} 枚：${g.join(' + ')}。再用 DP 算真正最少幾枚：M[0] = 0。` });
    for (let a = 1; a <= amt; a++) {
      let best = Infinity, bc = 0; C.forEach(c => { if (c <= a && M[a - c] + 1 < best) { best = M[a - c] + 1; bc = c; } });
      M.push(best); P.push(bc);
      F.push({ g, M: M.slice(), gd: true, cur: a, note: `M[${a}] = 1 + min(${C.filter(c => c <= a).map(c => `M[${a - c}]`).join(', ')}) = ${best}（最後一枚拿 ${bc}）。` });
    }
    const opt = []; for (let a = amt; a > 0; a -= P[a]) opt.push(P[a]);
    F.push({ g, M, gd: true, cur: amt, end: true, note: opt.length < g.length ? `最少 ${opt.length} 枚：${opt.join(' + ')}。貪婪的 ${g.length} 枚不是最少，所以要用 DP。` : `最少 ${opt.length} 枚，跟貪婪一樣：這組幣值貪婪剛好是對的。` });
    F.forEach(x => x.amt = amt);
    return F;
  },
  render(f, st) {
    let h = `<div class="lf-row"><span class="lf-lab">貪婪</span><span class="lf-stk">${f.g.map(c => `<span class="lm-bit${f.gd ? '' : ' on m'}">${c}</span>`).join('') || '<span class="muted small">（還沒開始）</span>'}</span></div>`;
    if (f.M.length) {   // 一列 10 格，金額多就折成幾段（每段兩列：金額、M），手機上才放得下
      const P = 10, T = f.amt + 1, rows = []; for (let s = 0; s < T; s += P) { const ix = [...Array(Math.min(P, T - s))].map((_, k) => s + k); rows.push(ix, ix.map(a => f.M[a] ?? '')); }
      h += htmlTable(rows, { head: null, cls: (i, j) => ((Math.floor(i / 2) * P + j) === f.cur ? (f.end ? 'ok' : 'cur') : '') + (i % 2 === 0 ? ' kk' : '') }) + '<p class="lm-cap">淺色列：金額 a　下面那列：M[a]＝最少幾枚</p>';
    }
    st.innerHTML = h;
  },
});

/* ============ KMP 的 prefix function π（演算法：al-prob#3） ============ */
Labs.reg({
  id: 'kmp', title: 'KMP 的 π：最長的「前綴＝後綴」', subject: 'al', lessons: ['al-prob'],
  desc: 'π[q]＝前 q 個字裡，既是前綴又是後綴的最長長度；比不下去時退回 π[k]，不用從頭來',
  form: [{ id: 'p', label: '模式字串 P', value: 'ababaca', size: 16 }],
  presets: [{ name: 'ababaca', v: { p: 'ababaca' } }, { name: 'aabaaab（對答案）', v: { p: 'aabaaab' } }, { name: 'abcabcabd', v: { p: 'abcabcabd' } }],
  build(v) {
    const P = String(v.p).trim(); if (!P.length || P.length > 14 || /\s/.test(P)) throw new Error('請輸入 1 到 14 個字、不要空白');
    const m = P.length, pi = Array(m + 1).fill(null); pi[1] = 0; let k = 0;
    const F = [{ P, pi: pi.slice(), q: 1, k: 0, note: `π[1] = 0：只有 1 個字時，不能拿整段自己算。` }];
    for (let q = 2; q <= m; q++) {
      const fall = [];
      while (k > 0 && P[k] !== P[q - 1]) { fall.push(k); k = pi[k]; }
      if (P[k] === P[q - 1]) k++;
      pi[q] = k;
      F.push({ P, pi: pi.slice(), q, k, note: `前 ${q} 個字 \`${P.slice(0, q)}\`：${fall.length ? `接不下去，退回 π[${fall.join(']、π[')}]；` : ''}${k ? `開頭 \`${P.slice(0, k)}\` 和結尾 \`${P.slice(q - k, q)}\` 一樣，π[${q}] = ${k}。` : `沒有一樣的前綴和後綴，π[${q}] = 0。`}` });
    }
    F.push(Object.assign({}, F[F.length - 1], { end: true, note: `π = [${pi.slice(1).join(', ')}]。比對失敗時，模式直接往右滑到「前綴對齊後綴」的位置，文字不用往回讀。` }));
    return F;
  },
  render(f, st) {
    const w = 40, n = f.P.length, sh = f.q - f.k, H = 140;
    let s = '';
    for (let i = 0; i < n; i++) {
      const X = 60 + i * w, cls = i < f.q ? (i >= f.q - f.k ? 'on' : '') : 'off';
      s += `<g class="lm-cell ${cls}"><rect x="${X}" y="10" width="${w - 4}" height="34" rx="5"/><text class="v" x="${X + (w - 4) / 2}" y="33" style="font-size:16px">${esc(f.P[i])}</text></g>` + LM.text(X + (w - 4) / 2, 58, i + 1, 'am');
      if (f.k && i < f.k) { const Y = 66, X2 = 60 + (sh + i) * w; s += `<g class="lm-cell on mid"><rect x="${X2}" y="${Y}" width="${w - 4}" height="34" rx="5"/><text class="v" x="${X2 + (w - 4) / 2}" y="${Y + 23}" style="font-size:16px">${esc(f.P[i])}</text></g>`; }
      s += LM.text(X + (w - 4) / 2, 128, f.pi[i + 1] == null ? '' : f.pi[i + 1], i + 1 === f.q ? 'cur' : '');
    }
    s += LM.text(30, 33, 'P', 'am') + LM.text(30, 89, '前綴', 'am') + LM.text(30, 128, 'π', 'am');
    st.innerHTML = LM.W(60 + n * w + 10, H, s) + '<p class="lm-cap">藍：後綴　綠：搬下來對齊的前綴（一樣長＝π[q]）</p>';
  },
});
