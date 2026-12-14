/* 資工所衝刺站 — 計組、OS、離散的互動實驗：Booth 乘法、加法器、分段位址轉換
   顏色：藍＝現在看的這一步、綠＝已經確定的答案、紅＝越界／出錯（trap）。 */
'use strict';

const LP = {
  bin(x, n) { const m = 2 ** n; return (((x % m) + m) % m).toString(2).padStart(n, '0'); },
  n(x) { return x < 0 ? '−' + -x : String(x); },   // 負號用正式的減號
  sgn(u, n) { return u >= 2 ** (n - 1) ? u - 2 ** n : u; },   // n 位元無號 → 二補數有號
};

/* ============ Booth 乘法（計組：co-arith#3） ============ */
Labs.reg({
  id: 'booth', title: 'Booth 乘法：看 q₀ 和 q₋₁', subject: 'co', lessons: ['co-arith'],
  desc: '10 減 M、01 加 M、00 和 11 不動；每一輪最後把 A、Q、q₋₁ 一起算術右移',
  form: [{ id: 'm', label: '被乘數 M', type: 'number', value: '2', size: 5 }, { id: 'q', label: '乘數 Q', type: 'number', value: '-3', size: 5 }, { id: 'b', label: '位元數', type: 'select', value: '4', options: [['4', '4 位元'], ['8', '8 位元']] }],
  presets: [{ name: '2 × (−3)', v: { m: '2', q: '-3', b: '4' } }, { name: '(−5) × 7', v: { m: '-5', q: '7', b: '4' } }, { name: '一長串 1：3 × 126', v: { m: '3', q: '126', b: '8' } }],
  build(v) {
    const n = +v.b === 8 ? 8 : 4, lo = -(2 ** (n - 1)) + 1, hi = 2 ** (n - 1) - 1, M = Math.trunc(+v.m), Q0 = Math.trunc(+v.q);
    if (!(M >= lo && M <= hi) || !(Q0 >= lo - 1 && Q0 <= hi)) throw new Error(`${n} 位元：M 要在 ${lo} 到 ${hi}，Q 要在 ${lo - 1} 到 ${hi}`);
    const top = 2 ** (n - 1), mask = 2 ** n - 1, mu = M & mask;
    let A = 0, Q = Q0 & mask, q1 = 0, ops = 0;
    const rows = [['開始', '', LP.bin(A, n), LP.bin(Q, n), q1]], F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ rows: rows.map(r => r.slice()), n, A, Q, q1, ops, note }, ex));
    snap(`M = ${LP.bin(mu, n)}（${LP.n(M)}），Q = ${LP.bin(Q, n)}（${LP.n(Q0)}），A = 0，q₋₁ = 0。做 ${n} 輪。`, { look: true });
    for (let r = 1; r <= n; r++) {
      const pair = `${Q & 1}${q1}`;
      if (pair === '10') { A = (A - mu) & mask; ops++; } else if (pair === '01') { A = (A + mu) & mask; ops++; }
      const act = pair === '10' ? 'A − M' : pair === '01' ? 'A + M' : '不動';
      rows.push([`第 ${r} 輪`, `${pair}：${act}`, LP.bin(A, n), LP.bin(Q, n), q1]);
      snap(`第 ${r} 輪看 q₀ q₋₁ = ${pair}：${pair === '10' ? `一串 1 開頭，A − M = ${LP.bin(A, n)}` : pair === '01' ? `一串 1 結束，A + M = ${LP.bin(A, n)}` : '不用加減'}。`, { look: true });
      q1 = Q & 1; Q = (Q >>> 1) | ((A & 1) << (n - 1)); A = (A >>> 1) | (A & top);
      rows.push(['', '右移', LP.bin(A, n), LP.bin(Q, n), q1]);
      snap(`A、Q、q₋₁ 一起算術右移：A 的最高位 ${A & top ? 1 : 0} 複製自己。`);
    }
    const res = LP.sgn(A * 2 ** n + Q, 2 * n);
    snap(`答案 A Q = ${LP.bin(A, n)} ${LP.bin(Q, n)} = ${LP.n(res)} = ${LP.n(M)} × ${Q0 < 0 ? `(${LP.n(Q0)})` : Q0}。加減只做了 ${ops} 次。`, { end: true });
    return F;
  },
  render(f, st) {
    const last = f.rows.length - 1, n = f.n;
    const rows = f.rows.map((r, i) => {
      if (i !== last || !f.look || f.end) return r;
      return [r[0], r[1], r[2], `${r[3].slice(0, n - 1)}<b class="lf-hl">${r[3].slice(-1)}</b>`, `<b class="lf-hl">${r[4]}</b>`];
    });
    st.innerHTML = htmlTable(rows, { head: ['', '動作', 'A', 'Q', 'q₋₁'], cls: (i, j) => j >= 2 && i === last ? (f.end ? 'ok' : 'cur') : '' })
      + `<p class="lm-cap">加減 <b>${f.ops}</b> 次　藍字：這一輪要看的兩位</p>`;
  },
});

/* ============ 加法器：漣波 vs 前瞻（計組：co-arith#2） ============ */
Labs.reg({
  id: 'adder', title: '加法器：進位要不要一位一位等', subject: 'co', lessons: ['co-arith'],
  desc: '漣波：第 i 位等第 i − 1 位的進位；前瞻：先算 g = ab、p = a + b，所有進位一次算出來',
  form: [{ id: 'a', label: 'a（二進位）', value: '0111', size: 10 }, { id: 'b', label: 'b（二進位）', value: '0101', size: 10 }, { id: 'mode', label: '加法器', type: 'select', value: 'ripple', options: [['ripple', '漣波進位'], ['cla', '進位前瞻']] }],
  presets: [{ name: '漣波：0111 + 0101', v: { a: '0111', b: '0101', mode: 'ripple' } }, { name: '前瞻：0111 + 0101', v: { a: '0111', b: '0101', mode: 'cla' } }, { name: '進位一路傳：0111 + 0001', v: { a: '0111', b: '0001', mode: 'ripple' } }],
  build(v) {
    const a0 = String(v.a).trim(), b0 = String(v.b).trim();
    if (!/^[01]{1,8}$/.test(a0) || !/^[01]{1,8}$/.test(b0)) throw new Error('a、b 請輸入 1 到 8 位的 0 和 1');
    const n = Math.max(a0.length, b0.length), A = a0.padStart(n, '0'), B = b0.padStart(n, '0');
    const a = i => +A[n - 1 - i], b = i => +B[n - 1 - i];
    const g = [], p = [], c = [0], s = [];
    for (let i = 0; i < n; i++) { g[i] = a(i) & b(i); p[i] = a(i) | b(i); c[i + 1] = g[i] | (p[i] & c[i]); s[i] = a(i) ^ b(i) ^ c[i]; }
    const F = [], base = { A, B, n, g, p, c, s, cla: v.mode === 'cla' };
    if (v.mode === 'cla') {
      F.push(Object.assign({}, base, { kc: 0, ks: 0, gp: false, note: `${A} + ${B}，c₀ = 0。前瞻：先不管進位，每一位自己算 g 和 p。` }));
      F.push(Object.assign({}, base, { kc: 0, ks: 0, gp: true, note: `每一位同時算：g = a·b（自己就進位）、p = a + b（右邊來的進位會傳下去）。g = ${[...g].reverse().join('')}，p = ${[...p].reverse().join('')}。` }));
      F.push(Object.assign({}, base, { kc: n, ks: 0, gp: true, all: true, note: `所有進位一起算：c₁ = g₀ + p₀c₀、c₂ = g₁ + p₁g₀ + p₁p₀c₀……每一個都只用 g、p、c₀，不用等前一位。` }));
      F.push(Object.assign({}, base, { kc: n, ks: n, gp: true, end: true, note: `和 sᵢ = aᵢ ⊕ bᵢ ⊕ cᵢ 也一起出來：${c[n]}${[...s].reverse().join('')}。不管幾位，等的級數都一樣（位數多時再分組）。` }));
    } else {
      F.push(Object.assign({}, base, { kc: 0, ks: 0, note: `${A} + ${B}，c₀ = 0。漣波：從最右邊那一位開始。` }));
      for (let i = 0; i < n; i++) F.push(Object.assign({}, base, { kc: i + 1, ks: i + 1, cur: i, note: `第 ${i} 位：${a(i)} + ${b(i)} + 進位 ${c[i]} = ${a(i) + b(i) + c[i]}，和 s${i} = ${s[i]}，進位 c${i + 1} = ${c[i + 1]}。${i < n - 1 ? `第 ${i + 1} 位要等這個進位。` : ''}` }));
      F.push(Object.assign({}, F[F.length - 1], { cur: null, end: true, note: `答案 ${c[n]}${[...s].reverse().join('')}。最左邊那一位等了 ${n} 個全加器：位數加倍，等的時間也加倍。` }));
    }
    return F;
  },
  render(f, st) {
    const n = f.n, col = j => n - j;   // 第 j 格（0..n）對到第 n − j 位
    const row = (lab, get, hl) => LF.bits(lab, Array.from({ length: n + 1 }, (_, j) => { const x = get(col(j)); return x == null ? ' ' : String(x); }).join(''), (j) => hl(col(j)));
    const known = i => i <= f.kc, cur = i => i === f.cur;
    let h = row('a', i => i < n ? f.A[n - 1 - i] : null, i => cur(i) ? 'on m' : '')
      + row('b', i => i < n ? f.B[n - 1 - i] : null, i => cur(i) ? 'on m' : '');
    if (f.cla) h += row('g', i => i < n && f.gp ? f.g[i] : null, () => '') + row('p', i => i < n && f.gp ? f.p[i] : null, () => '');
    h += row('進位 c', i => known(i) ? f.c[i] : '·', i => (f.all || i === f.kc) && i > 0 && !f.end && known(i) ? 'on m' : '')
      + row('和 s', i => i < f.ks ? f.s[i] : i === n && f.ks === n ? f.c[n] : null, i => i < f.ks || (i === n && f.ks === n) ? 'on mid' : '');
    st.innerHTML = `<div>${h}</div><p class="lm-cap">藍：這一步算出來的　綠：已經確定的和　進位 cᵢ 對齊它要加進去的第 i 位</p>`;
  },
});

/* ============ 分段：（段號, 位移）→ 實體位址（OS：os-memory#5、#1） ============ */
Labs.reg({
  id: 'seg', title: '分段：先比 limit，再加 base', subject: 'os', lessons: ['os-memory'],
  desc: '位移 < limit 才合法，實體位址 = base + 位移；否則 trap',
  form: [{ id: 'tbl', label: '段表（每段 base limit，用 ; 分開）', value: '219 600; 2300 14; 90 100; 1327 580; 1952 96', wide: true }, { id: 'ad', label: '邏輯位址（段,位移）', value: '0,430 1,10 2,500 3,400 4,112', wide: true }],
  presets: [{ name: '課本段表', v: { tbl: '219 600; 2300 14; 90 100; 1327 580; 1952 96', ad: '0,430 1,10 2,500 3,400 4,112' } }, { name: '一組 base／limit 暫存器', v: { tbl: '14000 3000', ad: '346 2999 3000' } }],
  build(v) {
    const T = String(v.tbl).split(/[;；\n]+/).map(x => nums(x)).filter(x => x.length);
    if (!T.length || T.length > 8 || T.some(x => x.length !== 2)) throw new Error('段表每段要寫 base limit 兩個數，最多 8 段');
    const one = T.length === 1;   // 只有一組 base／limit 暫存器（還沒講分段時用）
    const AD = String(v.ad).trim().split(/\s+/).map(x => { const m = x.match(/^\(?(?:(\d+)[,，])?(\d+)\)?$/); if (!m || (!one && m[1] == null)) throw new Error('邏輯位址寫成 段,位移，例如 0,430'); return [m[1] == null ? 0 : +m[1], +m[2]]; });
    if (AD.length > 8) throw new Error('最多 8 個位址');
    const nm = (s, d) => one ? String(d) : `(${s}, ${d})`, out = [];
    const F = [{ T, one, out: [], note: one ? `base 暫存器 = ${T[0][0]}，limit 暫存器 = ${T[0][1]}。每個位址：先比 limit，合法才加 base。` : `段表有 ${T.length} 段。每個位址：先查這一段的 base 和 limit，位移 < limit 才合法。` }];
    AD.forEach(([s, d]) => {
      if (s >= T.length) { out.push([nm(s, d), 'trap', true]); F.push({ T, one, out: out.slice(), cur: null, note: `(${s}, ${d})：段表沒有第 ${s} 段，trap。` }); return; }
      const [bs, lim] = T[s];
      F.push({ T, one, out: out.slice(), cur: s, note: one ? `邏輯位址 ${d}：先比 ${d} < ${lim}？` : `(${s}, ${d})：查第 ${s} 段，base = ${bs}，limit = ${lim}。先比 ${d} < ${lim}？` });
      if (d < lim) { out.push([nm(s, d), String(bs + d), false]); F.push({ T, one, out: out.slice(), cur: s, note: `${d} < ${lim}，合法：實體位址 = ${bs} + ${d} = ${bs + d}。` }); }
      else { out.push([nm(s, d), 'trap', true]); F.push({ T, one, out: out.slice(), cur: s, bad: true, note: `${d} ≥ ${lim}，越界，trap（不會去加 base）。` }); }
    });
    F.push({ T, one, out, end: true, note: `${out.filter(x => !x[2]).length} 個合法、${out.filter(x => x[2]).length} 個 trap。` });
    return F;
  },
  render(f, st) {
    const t = htmlTable(f.T.map((r, i) => [f.one ? '暫存器' : i, r[0], r[1]]), { head: [f.one ? '' : '段', 'base', 'limit'], cls: i => i === f.cur ? (f.bad ? 'over' : 'cur') : '' });
    const o = f.out.length ? htmlTable(f.out.map(r => [r[0], r[1]]), { head: ['邏輯位址', '實體位址'], cls: (i, j) => j === 1 ? (f.out[i][2] ? 'over' : 'ok') : '' }) : '';
    st.innerHTML = `<div class="lf-row" style="align-items:flex-start;gap:16px;flex-wrap:wrap;justify-content:center">${t}${o}</div><p class="lm-cap">綠：算出來的實體位址　紅：越界，trap</p>`;
  },
});

/* ============ inode：讀第 i 塊要讀幾次磁碟（OS：os-storage#3） ============ */
Labs.reg({
  id: 'inode', title: 'inode：第 i 塊在哪一層', subject: 'os', lessons: ['os-storage'],
  desc: '先算一個間接區塊放幾個指標 K；直接 0–11、單層再 K 塊、雙層再 K² 塊；每多一層多讀一次',
  form: [{ id: 'i', label: '要讀第幾塊（從 0 算）', type: 'number', value: '500', size: 9 }, { id: 'bs', label: '區塊大小', type: 'select', value: '4096', options: [['1024', '1 KB'], ['4096', '4 KB']] }, { id: 'ptr', label: '指標大小（位元組）', type: 'select', value: '4', options: [['4', '4'], ['8', '8']] }],
  presets: [{ name: '第 5 塊', v: { i: '5' } }, { name: '第 500 塊', v: { i: '500' } }, { name: '第 100,000 塊', v: { i: '100000' } }],
  build(v) {
    const i = Math.floor(+v.i), bs = +v.bs === 1024 ? 1024 : 4096, ptr = +v.ptr === 8 ? 8 : 4, K = bs / ptr, ND = 12;
    const lv = [['直接', ND], ['單層間接', K], ['雙層間接', K * K], ['三層間接', K ** 3]];
    let st = 0; const R = lv.map(([nm, c]) => { const r = { nm, a: st, b: st + c - 1, c }; st += c; return r; });
    if (!(i >= 0 && i <= R[3].b)) throw new Error(`區塊編號要在 0 到 ${R[3].b.toLocaleString('en-US')}`);
    const L = R.findIndex(r => i <= r.b), F = [], fmt = x => x.toLocaleString('en-US');
    const base = { R, i, L: -1, chain: [] };
    F.push(Object.assign({}, base, { note: `一個間接區塊放 ${bs} ÷ ${ptr} = ${K} 個指標。各層管的區塊範圍如表。` }));
    F.push(Object.assign({}, base, { L, note: `第 ${fmt(i)} 塊落在「${R[L].nm}」（${fmt(R[L].a)} 到 ${fmt(R[L].b)}）。` }));
    const chain = [['inode', '已在記憶體']]; let off = i - R[L].a, reads = 0;
    F.push(Object.assign({}, base, { L, chain: chain.slice(), on: 0, note: `inode 已在記憶體，不用讀磁碟。` }));
    for (let d = L; d >= 1; d--) {
      const idx = Math.floor(off / K ** (d - 1)); off %= K ** (d - 1); reads++;
      chain.push([`第 ${L - d + 1} 層間接`, `第 ${idx} 個指標`]);
      F.push(Object.assign({}, base, { L, chain: chain.slice(), on: chain.length - 1, reads, note: `讀第 ${L - d + 1} 層間接區塊（第 ${reads} 次讀磁碟），裡面第 ${idx} 個指標指向下一塊。` }));
    }
    reads++; chain.push(['資料塊', L ? `第 ${fmt(i)} 塊` : `直接指標第 ${i} 個`]);
    F.push(Object.assign({}, base, { L, chain: chain.slice(), on: chain.length - 1, reads, end: true, note: `讀資料塊（第 ${reads} 次）。合計 ${reads} 次磁碟讀取${L ? `：${L} 個間接區塊 + 1 個資料塊` : ''}。` }));
    return F;
  },
  render(f, st) {
    const fmt = x => x.toLocaleString('en-US');
    const t = htmlTable(f.R.map((r, k) => [r.nm, `${fmt(r.a)} – ${fmt(r.b)}`, `${k + 1} 次`]), { head: ['層', '管第幾塊', '讀幾次'], cls: k => k === f.L ? (f.end ? 'ok' : 'cur') : '' });
    const c = f.chain.length ? `<div class="lf-chain">${f.chain.map((x, k) => `${k ? '<i>→</i>' : ''}<span class="${k === f.on ? (f.end ? 'ok' : 'on') : ''}">${x[0]}<small>${x[1]}</small></span>`).join('')}</div>` : '';
    st.innerHTML = t + c + `<p class="lm-cap">要讀第 <b>${fmt(f.i)}</b> 塊${f.reads ? `　已讀磁碟 <b>${f.reads}</b> 次` : ''}</p>`;
  },
});

/* ============ 關係的四個性質與 Warshall 遞移閉包（離散：dm-relations#1、#2） ============ */
Labs.reg({
  id: 'rel', title: '關係矩陣：四個性質、遞移閉包', subject: 'dm', lessons: ['dm-relations'],
  desc: '自反看對角線、對稱看轉置、反對稱看有沒有雙向、遞移看「走兩步」有沒有直達；Warshall 依序允許經過 k',
  form: [{ id: 'n', label: '元素個數 n（2 到 5）', type: 'number', value: '3', size: 3 }, { id: 'r', label: 'R 的有序對（a,b）', value: '1,2 2,3 1,3', wide: true }, { id: 'mode', label: '要做什麼', type: 'select', value: 'check', options: [['check', '檢查四個性質'], ['warshall', '求遞移閉包（Warshall）']] }],
  presets: [{ name: '剛剛的寫題', v: { n: '3', r: '1,2 2,3 1,3', mode: 'check' } }, { name: '等價關係', v: { n: '3', r: '1,1 1,2 2,1 2,2 3,3', mode: 'check' } }, { name: '雙向卻不遞移', v: { n: '3', r: '1,2 2,1', mode: 'check' } }, { name: 'Warshall', v: { n: '4', r: '1,2 2,3 3,1 4,3', mode: 'warshall' } }],
  build(v) {
    const n = Math.floor(+v.n); if (!(n >= 2 && n <= 5)) throw new Error('元素個數請輸入 2 到 5');
    const M = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
    String(v.r).trim().split(/\s+/).filter(Boolean).forEach(x => { const m = x.match(/^\(?(\d)[,，](\d)\)?$/); if (!m || +m[1] < 1 || +m[1] > n || +m[2] < 1 || +m[2] > n) throw new Error(`有序對寫成 a,b，a 和 b 在 1 到 ${n}`); M[+m[1]][+m[2]] = 1; });
    const cp = () => M.map(r => r.slice()), K = (a, b) => a + ',' + b, P = (a, b) => `(${a},${b})`, rng = [...Array(n)].map((_, i) => i + 1);
    const cnt = rng.reduce((s, a) => s + rng.filter(b => M[a][b]).length, 0), F = [];
    F.push({ n, M: cp(), note: `${n} 個元素，R 有 ${cnt} 對。第 a 列第 b 行是 1，代表 (a,b) 在 R 裡。` });
    if (v.mode === 'warshall') {
      for (let k = 1; k <= n; k++) {
        const add = [];
        rng.forEach(i => rng.forEach(j => { if (!M[i][j] && M[i][k] && M[k][j]) add.push([i, j]); }));
        add.forEach(([i, j]) => { M[i][j] = 1; });
        F.push({ n, M: cp(), k, add: new Set(add.map(([i, j]) => K(i, j))), note: `允許經過 ${k}：i 走得到 ${k}、${k} 走得到 j，就補 (i,j)。${add.length ? `補了 ${add.map(([i, j]) => P(i, j)).join('、')}。` : '這一輪沒有要補的。'}` });
      }
      const self = rng.filter(a => !M[a][a]);
      F.push({ n, M: cp(), end: true, note: `遞移閉包有 ${rng.reduce((s, a) => s + rng.filter(b => M[a][b]).length, 0)} 對。${self.length ? `注意 ${self.map(a => P(a, a)).join('、')} 不在：走不回自己，就不會自動變自反。` : ''}` });
      return F;
    }
    const res = [];
    const miss = rng.filter(a => !M[a][a]);
    res.push(!miss.length);
    F.push({ n, M: cp(), hl: new Set(rng.filter(a => M[a][a]).map(a => K(a, a))), miss: new Set(miss.map(a => K(a, a))), note: miss.length ? `自反 ✗：對角線少了 ${miss.map(a => P(a, a)).join('、')}。` : '自反 ✓：對角線全是 1。' });
    const asym = []; rng.forEach(a => rng.forEach(b => { if (a !== b && M[a][b] && !M[b][a]) asym.push([a, b]); }));
    res.push(!asym.length);
    F.push({ n, M: cp(), hl: new Set(asym.map(([a, b]) => K(a, b))), miss: new Set(asym.map(([a, b]) => K(b, a))), note: asym.length ? `對稱 ✗：有 ${P(...asym[0])} 卻沒有 ${P(asym[0][1], asym[0][0])}${asym.length > 1 ? `（共 ${asym.length} 處）` : ''}。` : '對稱 ✓：每個 (a,b) 的反方向都在，矩陣等於自己的轉置。' });
    const two = []; rng.forEach(a => rng.forEach(b => { if (a < b && M[a][b] && M[b][a]) two.push([a, b]); }));
    res.push(!two.length);
    F.push({ n, M: cp(), bad: new Set(two.flatMap(([a, b]) => [K(a, b), K(b, a)])), note: two.length ? `反對稱 ✗：${P(...two[0])} 和 ${P(two[0][1], two[0][0])} 兩個方向都有，而 ${two[0][0]} ≠ ${two[0][1]}。` : '反對稱 ✓：不同的兩點最多只有單向（有沒有自己指自己不影響）。' });
    const lack = []; rng.forEach(a => rng.forEach(b => rng.forEach(c => { if (M[a][b] && M[b][c] && !M[a][c] && !lack.some(x => x[0] === a && x[2] === c)) lack.push([a, b, c]); })));
    res.push(!lack.length);
    F.push({ n, M: cp(), hl: new Set(lack.length ? [K(lack[0][0], lack[0][1]), K(lack[0][1], lack[0][2])] : []), miss: new Set(lack.map(([a, , c]) => K(a, c))), note: lack.length ? `遞移 ✗：${P(lack[0][0], lack[0][1])}、${P(lack[0][1], lack[0][2])} 都在，但 ${P(lack[0][0], lack[0][2])} 不在${lack.length > 1 ? `（共缺 ${lack.length} 對）` : ''}。` : '遞移 ✓：每個「走兩步」到得了的，都有直達的那一對。' });
    const nm = ['自反', '對稱', '反對稱', '遞移'];
    F.push({ n, M: cp(), end: true, note: nm.map((x, i) => x + (res[i] ? ' ✓' : ' ✗')).join('、') + (res[0] && res[1] && res[3] ? '：自反、對稱、遞移都有，是等價關係。' : res[0] && res[2] && res[3] ? '：自反、反對稱、遞移，是偏序。' : '。') });
    return F;
  },
  render(f, st) {
    const n = f.n, w = 44, X0 = 40, Y0 = 34, K = (a, b) => a + ',' + b;
    let s = '';
    for (let a = 1; a <= n; a++) {
      s += LM.text(X0 + (a - 1) * w + (w - 6) / 2, 22, a, a === f.k ? 'cur' : 'am') + LM.text(22, Y0 + (a - 1) * w + 26, a, a === f.k ? 'cur' : 'am');
      for (let b = 1; b <= n; b++) {
        const k = K(a, b), x = X0 + (b - 1) * w, y = Y0 + (a - 1) * w;
        const c = f.add && f.add.has(k) ? 'on mid' : f.bad && f.bad.has(k) ? 'bad' : f.miss && f.miss.has(k) ? 'miss' : f.hl && f.hl.has(k) ? 'on' : '';
        s += `<g class="lm-cell ${c}"><rect x="${x}" y="${y}" width="${w - 6}" height="${w - 6}" rx="5"/>${f.M[a][b] ? `<text class="v" x="${x + (w - 6) / 2}" y="${y + 26}" style="font-size:17px">1</text>` : LM.text(x + (w - 6) / 2, y + 25, '0', 'am')}</g>`;
      }
    }
    const cap = f.k ? '藍字：這一輪允許經過的點　綠：這一輪補上的' : '藍：正在看的對　紅虛線：應該要有卻沒有　紅：兩個方向都有';
    st.innerHTML = LM.W(X0 + n * w + 10, Y0 + n * w + 6, s) + `<p class="lm-cap">${cap}</p>`;
  },
});

/* ============ 號誌：wait／signal 一步一步跑（OS：os-sync#4） ============ */
Labs.reg({
  id: 'sem', title: '號誌：誰睡著、誰叫醒誰', subject: 'os', lessons: ['os-sync'],
  desc: 'wait：值減 1，變負就去排隊睡；signal：值加 1，有人在等就叫醒一個。大家都睡著、沒人能 signal，就是死結',
  form: [{ id: 'init', label: '號誌初值', value: 'mutex=1 empty=1 full=0', wide: true }, { id: 'ops', label: '依序執行（行程 wait／signal 號誌，或行程 做的事）', value: 'P wait mutex; P wait empty; P 放入; P signal full; P signal mutex; P wait mutex; P wait empty; C wait full; C wait mutex; C 取出', wide: true }],
  presets: [{ name: '三個行程搶一個鎖', v: { init: 'S=1', ops: 'A wait S; B wait S; C wait S; A signal S; B signal S; C signal S' } }, { name: '正確順序', v: { init: 'mutex=1 empty=1 full=0', ops: 'P wait empty; P wait mutex; P 放入; P signal mutex; P signal full; P wait empty; C wait full; C wait mutex; C 取出; C signal mutex; C signal empty' } }, { name: '順序寫反：卡死', v: { init: 'mutex=1 empty=1 full=0', ops: 'P wait mutex; P wait empty; P 放入; P signal full; P signal mutex; P wait mutex; P wait empty; C wait full; C wait mutex; C 取出' } }],
  build(v) {
    const val = {}, q = {}, order = [];
    String(v.init).trim().split(/[\s,，]+/).filter(Boolean).forEach(x => { const m = x.match(/^(\w+)=(-?\d+)$/); if (!m) throw new Error('初值寫成 名字=數字，例如 mutex=1'); val[m[1]] = +m[2]; q[m[1]] = []; order.push(m[1]); });
    if (!order.length || order.length > 4) throw new Error('號誌 1 到 4 個');
    const ops = String(v.ops).split(/[;；\n]+/).map(x => x.trim()).filter(Boolean); if (!ops.length || ops.length > 14) throw new Error('操作 1 到 14 個');
    const sleep = {}, procs = [], log = [], F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ order, val: Object.assign({}, val), q: Object.fromEntries(order.map(s => [s, q[s].slice()])), sleep: Object.assign({}, sleep), procs: procs.slice(), log: log.map(r => r.slice()), note }, ex));
    snap(`初值：${order.map(s => `${s} = ${LP.n(val[s])}`).join('、')}。一步一步執行。`);
    for (const op of ops) {
      const m = op.match(/^(\S+)\s+(wait|signal)\s*\(?\s*(\w+)\s*\)?$/i), m2 = op.match(/^(\S+)\s+(.+)$/);
      if (!m2) throw new Error('看不懂：' + op);
      const p = m2[1]; if (!procs.includes(p)) { procs.push(p); sleep[p] = null; }
      if (sleep[p]) { log.push([p, m2[2], '還在睡，做不到', 'bad']); snap(`${p} 想做「${m2[2]}」，但 ${p} 睡在 ${sleep[p]} 上，動不了。`, { act: p }); continue; }
      if (m) {
        const X = m[3]; if (!(X in val)) throw new Error(`沒有號誌 ${X}`);
        if (m[2].toLowerCase() === 'wait') {
          val[X]--;
          if (val[X] < 0) { q[X].push(p); sleep[p] = X; log.push([p, `wait(${X})`, `${X} = ${LP.n(val[X])} < 0，去睡`, 'bad']); snap(`${p} wait(${X})：${X} 減 1 變 ${LP.n(val[X])}，小於 0，${p} 排進 ${X} 的佇列睡覺。`, { act: p, cs: X }); }
          else { log.push([p, `wait(${X})`, `${X} = ${LP.n(val[X])}，繼續`, '']); snap(`${p} wait(${X})：${X} 減 1 變 ${LP.n(val[X])}，不小於 0，繼續往下。`, { act: p, cs: X }); }
        } else {
          val[X]++; const w = val[X] <= 0 ? q[X].shift() : null; if (w) sleep[w] = null;
          log.push([p, `signal(${X})`, `${X} = ${LP.n(val[X])}${w ? `，叫醒 ${w}` : ''}`, '']);
          snap(`${p} signal(${X})：${X} 加 1 變 ${LP.n(val[X])}。${w ? `還有人在等，叫醒 ${w}。` : '沒人在等。'}`, { act: p, cs: X, woke: w });
        }
      } else { log.push([p, m2[2], '做完', '']); snap(`${p}：${m2[2]}。`, { act: p }); }
    }
    const zz = procs.filter(p => sleep[p]);
    snap(zz.length === procs.length ? `${zz.join('、')} 全部都在睡，沒有人能 signal 叫醒別人：死結。` : zz.length ? `還在睡：${zz.map(p => `${p}（等 ${sleep[p]}）`).join('、')}。` : '沒有人在睡。', { end: true, dead: zz.length === procs.length });
    return F;
  },
  render(f, st) {
    const sem = htmlTable(f.order.map(s => [s, LP.n(f.val[s]), f.q[s].join('、') || '—']), { head: ['號誌', '值', '在等的'], cls: (i, j) => f.order[i] === f.cs && j < 2 ? 'cur' : '' });
    const pr = `<div class="lf-chain">${f.procs.map(p => `<span class="${f.dead ? 'bad' : p === f.act ? 'on' : f.sleep[p] ? 'zz' : ''}">${esc(p)}<small>${f.sleep[p] ? `睡在 ${f.sleep[p]}` : p === f.woke ? '剛被叫醒' : '可以跑'}</small></span>`).join('')}</div>`;
    const lg = f.log.length ? htmlTable(f.log.map(r => [esc(r[0]), esc(r[1]), r[2]]), { head: ['行程', '做', '結果'], cls: (i, j) => j === 2 && f.log[i][3] === 'bad' ? 'over' : i === f.log.length - 1 && !f.end ? 'cur' : '' }) : '';
    st.innerHTML = sem + pr + lg + `<p class="lm-cap">藍：這一步　淡：睡著的行程　紅：睡下去或卡住${f.dead ? '　<b class="bad-t">死結</b>' : ''}</p>`;
  },
});

/* ============ 分支預測：1-bit vs 2-bit（計組：co-pipeline#3） ============ */
Labs.reg({
  id: 'bpred', title: '分支預測：1-bit 和 2-bit 各錯幾次', subject: 'co', lessons: ['co-pipeline'],
  desc: '1-bit 記上一次；2-bit 有四個狀態，要連錯兩次才改預測。T＝跳、N＝不跳',
  form: [{ id: 'seq', label: '分支的實際結果（T／N）', value: 'TTTTN TTTTN TTTTN', wide: true }, { id: 's2', label: '2-bit 起始狀態', type: 'select', value: '0', options: [['0', '強烈跳'], ['1', '弱跳'], ['2', '弱不跳'], ['3', '強烈不跳']] }],
  presets: [{ name: '迴圈 5 圈，跑 3 遍', v: { seq: 'TTTTN TTTTN TTTTN', s2: '0' } }, { name: '跳、不跳交替', v: { seq: 'TNTNTNTN', s2: '2' } }, { name: '偶爾一次例外', v: { seq: 'TTTTTNTTTTTT', s2: '0' } }],
  build(v) {
    const S = String(v.seq).toUpperCase().replace(/[^TN]/g, ''); if (!S.length || S.length > 16) throw new Error('請輸入 1 到 16 個 T 或 N');
    let s2 = Math.min(3, Math.max(0, Math.floor(+v.s2) || 0)), s1 = 'T', m1 = 0, m2 = 0;
    const P2 = s => s <= 1 ? 'T' : 'N', hist = [], F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ S, s1, s2, m1, m2, hist: hist.slice(), note }, ex));
    snap(`1-bit 一開始預測跳；2-bit 從「${['強烈跳', '弱跳', '弱不跳', '強烈不跳'][s2]}」開始。`);
    for (let i = 0; i < S.length; i++) {
      const a = S[i], g1 = s1, g2 = P2(s2), w1 = g1 !== a, w2 = g2 !== a, old = s2;
      if (w1) m1++; if (w2) m2++;
      s1 = a; s2 = a === 'T' ? Math.max(0, s2 - 1) : Math.min(3, s2 + 1);
      hist.push({ a, g1, g2, w1, w2 });
      const nm = ['強烈跳', '弱跳', '弱不跳', '強烈不跳'];
      snap(`第 ${i + 1} 次實際${a === 'T' ? '跳' : '不跳'}：1-bit 猜${g1 === 'T' ? '跳' : '不跳'}${w1 ? '，錯' : '，對'}；2-bit 猜${g2 === 'T' ? '跳' : '不跳'}${w2 ? '，錯' : '，對'}${old !== s2 ? `，狀態移到「${nm[s2]}」` : ''}。`, { cur: i });
    }
    snap(`1-bit 錯 ${m1} 次，2-bit 錯 ${m2} 次。${m2 < m1 ? '2-bit 不會因為一次例外就改掉預測。' : m2 > m1 ? '這種序列 2-bit 反而比較差。' : ''}`, { end: true });
    return F;
  },
  render(f, st) {
    const nm = ['強烈跳', '弱跳', '弱不跳', '強烈不跳'];
    const chain = `<div class="lf-row"><span class="lf-lab">2-bit</span><div class="lf-chain" style="margin:0">${nm.map((x, k) => `${k ? '<i>→</i>' : ''}<span class="${k === f.s2 ? 'on' : ''}">${x}<small>猜${k <= 1 ? '跳' : '不跳'}</small></span>`).join('')}</div></div>`
      + `<div class="lf-row"><span class="lf-lab">1-bit</span><div class="lf-chain" style="margin:0">${['T', 'N'].map(x => `<span class="${f.s1 === x ? 'on' : ''}">${x === 'T' ? '預測跳' : '預測不跳'}</span>`).join('')}</div></div>`;
    const H = f.hist, cols = f.S.split('').map((_, i) => i);
    const row = (lab, get, bad) => [lab, ...cols.map(i => i < H.length ? get(H[i]) : '')];
    const t = htmlTable([row('實際', h => h.a), row('1-bit', h => h.g1), row('2-bit', h => h.g2)], { head: ['', ...cols.map(i => i + 1)], cls: (r, j) => j === 0 ? '' : (j - 1 < H.length && ((r === 1 && H[j - 1].w1) || (r === 2 && H[j - 1].w2)) ? 'over' : j - 1 === f.cur ? 'cur' : '') });
    st.innerHTML = chain + `<div class="lf-tight">${t}</div>` + `<p class="lm-cap">下面兩列是猜的　錯：1-bit <b>${f.m1}</b> 次、2-bit <b>${f.m2}</b> 次　藍：現在的狀態　紅字：猜錯</p>`;
  },
});

/* ============ 行程的五種狀態（OS：os-process#1） ============ */
Labs.reg({
  id: 'pstate', title: '行程狀態：誰在跑、誰在排隊、誰在等', subject: 'os', lessons: ['os-process'],
  desc: 'new → ready → running；running 可能回 ready（時間到）、去 waiting（等 I/O）、或結束；waiting 一定先回 ready',
  form: [{ id: 'ev', label: '事件（new X、dispatch、io、tick、done X、exit、run X）', value: 'new A; new B; dispatch; io; dispatch; tick; done A; dispatch; exit; dispatch; exit', wide: true }],
  presets: [{ name: '兩個行程', v: { ev: 'new A; new B; dispatch; io; dispatch; tick; done A; dispatch; exit; dispatch; exit' } }, { name: 'waiting 直接跑？', v: { ev: 'new A; new B; dispatch; io; run A; dispatch; done A; tick; dispatch' } }],
  build(v) {
    const ev = String(v.ev).split(/[;；\n]+/).map(x => x.trim()).filter(Boolean); if (!ev.length || ev.length > 16) throw new Error('事件 1 到 16 個');
    const st = {}, ready = [], F = []; let run = null;
    const snap = (note, ex = {}) => F.push(Object.assign({ st: Object.assign({}, st), ready: ready.slice(), run, note }, ex));
    snap('一顆 CPU：running 最多一個。ready 是排隊等 CPU 的佇列。');
    for (const e of ev) {
      const m = e.match(/^(new|dispatch|io|tick|done|exit|run)\s*([A-Za-z]\w*)?$/i); if (!m) throw new Error('看不懂：' + e);
      const op = m[1].toLowerCase(), X = m[2];
      if (op === 'new') {
        if (!X || st[X]) throw new Error(`new 後面要接一個新的名字`); if (Object.keys(st).length >= 4) throw new Error('最多 4 個行程');
        st[X] = 'new'; snap(`建立 ${X}：OS 幫它準備 PCB，狀態 new。`, { mv: [null, 'new', X] });
        st[X] = 'ready'; ready.push(X); snap(`${X} 準備好了，進 ready 排隊。`, { mv: ['new', 'ready', X] });
      } else if (op === 'dispatch' || op === 'run') {
        const Y = op === 'run' ? X : ready[0];
        if (op === 'run' && st[Y] === 'waiting') { snap(`${Y} 還在 waiting：waiting 不能直接變 running，要等事件發生、先回 ready 排隊。`, { bad: true }); continue; }
        if (run) { snap(`CPU 上已經有 ${run}，一顆 CPU 一次只能跑一個。`, { bad: true }); continue; }
        if (!Y || st[Y] !== 'ready') { snap('ready 佇列是空的，CPU 閒著。', { bad: true }); continue; }
        ready.splice(ready.indexOf(Y), 1); st[Y] = 'running'; run = Y; snap(`排程器選中 ${Y}：ready → running。`, { mv: ['ready', 'running', Y] });
      } else if (op === 'done') {
        if (!X || st[X] !== 'waiting') { snap(`${X || '?'} 不在 waiting，沒有在等 I/O。`, { bad: true }); continue; }
        st[X] = 'ready'; ready.push(X); snap(`${X} 等的 I/O 好了：waiting → ready，排到佇列最後面（不是直接跑）。`, { mv: ['waiting', 'ready', X] });
      } else {
        if (!run) { snap(`現在沒有行程在 running，「${op}」沒有對象。`, { bad: true }); continue; }
        const Y = run; run = null;
        if (op === 'io') { st[Y] = 'waiting'; snap(`${Y} 要讀檔、等磁碟：running → waiting。CPU 空出來了。`, { mv: ['running', 'waiting', Y] }); }
        else if (op === 'tick') { st[Y] = 'ready'; ready.push(Y); snap(`${Y} 的時間片用完：running → ready，排到最後面。`, { mv: ['running', 'ready', Y] }); }
        else { st[Y] = 'terminated'; snap(`${Y} 執行完：running → terminated。`, { mv: ['running', 'terminated', Y] }); }
      }
    }
    snap(`最後：${Object.keys(st).map(x => `${x} ${st[x]}`).join('、')}。`, { end: true });
    return F;
  },
  render(f, st) {
    const N = { new: [60, 46, 'new'], ready: [200, 46, 'ready'], running: [350, 46, 'running'], terminated: [496, 46, 'terminated'], waiting: [275, 166, 'waiting'] }, bw = 104, bh = 58;
    const E = [['new', 'ready', 'M112 46 L148 46'], ['ready', 'running', 'M252 40 L298 40'], ['running', 'ready', 'M298 56 L252 56'], ['running', 'terminated', 'M402 46 L444 46'], ['running', 'waiting', 'M340 75 L300 137'], ['waiting', 'ready', 'M250 137 L210 75']];
    const mv = f.mv || [];
    let s = '<defs><marker id="psA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
    E.forEach(([a, b, d]) => { const on = mv[0] === a && mv[1] === b; s += `<path d="${d}" class="lm-ln${on ? ' ps-on' : ''}" marker-end="url(#psA)" style="fill:none"/>`; });
    for (const k in N) {
      const [x, y, nm] = N[k], who = k === 'ready' ? f.ready : Object.keys(f.st).filter(p => f.st[p] === k), hit = mv[1] === k;
      s += `<g class="lm-cell ${hit ? 'on' : ''}"><rect x="${x - bw / 2}" y="${y - bh / 2}" width="${bw}" height="${bh}" rx="8"/></g>` + LM.text(x, y - 8, nm, 'am') + LM.text(x, y + 16, who.length ? who.join(k === 'ready' ? ' ← ' : ' ') : '·', hit ? 'cur' : '');
    }
    st.innerHTML = LM.W(560, 206, s, 'pstate') + `<p class="lm-cap">藍：這一步移動的行程和箭頭　ready 由左到右排隊${f.bad ? '　<b class="bad-t">這一步不合法</b>' : ''}</p>`;
  },
});
