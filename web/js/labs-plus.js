/* 資工所衝刺站 — 計組、OS、離散的互動實驗：Booth 乘法、加法器、分段位址轉換
   顏色：藍＝現在看的這一步、綠＝已經確定的答案、紅＝越界／出錯（trap）。 */
'use strict';

const LP = {
  bin(x, n) { const m = 2 ** n; return (((x % m) + m) % m).toString(2).padStart(n, '0'); },
  n(x) { return x < 0 ? '−' + -x : String(x); },   // 負號用正式的減號
  sgn(u, n) { return u >= 2 ** (n - 1) ? u - 2 ** n : u; },   // n 位元無號 → 二補數有號
  // 箭頭尖端要跟線同色：SVG 的 marker 不會繼承線的顏色，所以每種狀態各做一個（灰／藍／綠／紅）
  mk(id) { return '<defs>' + ['b', 'on', 'ok', 'bad'].map(k => `<marker id="${id}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="mk-${k}"/></marker>`).join('') + '</defs>'; },
  me(id, cls = '') { const k = /\b(ps-on|eu-on|mc-arc|on)\b/.test(cls) ? 'on' : /\b(rl|eu-ok|good)\b/.test(cls) ? 'ok' : /\bbad\b/.test(cls) ? 'bad' : 'b'; return `marker-end="url(#${id}-${k})"`; },
};

/* ============ Booth 乘法（計組：co-arith#3） ============ */
Labs.reg({
  id: 'booth', title: 'Booth 乘法：看 q₀ 和 q₋₁', subject: 'co', lessons: ['co-arith'],
  desc: '10 減 M、01 加 M、00 和 11 不動；每一輪最後把 A、Q、q₋₁ 一起算術右移',
  form: [{ id: 'm', label: '被乘數 M', type: 'number', value: '2', size: 5 }, { id: 'q', label: '乘數 Q', type: 'number', value: '-3', size: 5 }, { id: 'b', label: '位元數', type: 'select', value: '4', options: [['4', '4 位元'], ['8', '8 位元']] }],
  presets: [{ name: '2 × (−3)', v: { m: '2', q: '-3', b: '4' } }, { name: '(−5) × 7', v: { m: '-5', q: '7', b: '4' } }, { name: '一長串 1：3 × 126', v: { m: '3', q: '126', b: '8' } }, { name: '例題：3 × (−2) 4 位元', kp: 'co-arith#3', v: { m: '3', q: '-2', b: '4' } }],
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
  presets: [{ name: '漣波：0111 + 0101', v: { a: '0111', b: '0101', mode: 'ripple' } }, { name: '前瞻：0111 + 0101', v: { a: '0111', b: '0101', mode: 'cla' } }, { name: '進位一路傳：0111 + 0001', v: { a: '0111', b: '0001', mode: 'ripple' } }, { name: '例題：前瞻 1011+0110', kp: 'co-arith#2', v: { a: '1011', b: '0110', mode: 'cla' } }],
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
  presets: [{ name: '課本段表', v: { tbl: '219 600; 2300 14; 90 100; 1327 580; 1952 96', ad: '0,430 1,10 2,500 3,400 4,112' } }, { name: '一組 base／limit 暫存器', v: { tbl: '14000 3000', ad: '346 2999 3000' } }, { name: '例題：A base 5000', kp: 'os-memory#1', v: { tbl: '5000 2000', ad: '2500' } }, { name: '例題：B base 7000', kp: 'os-memory#1', v: { tbl: '7000 3000', ad: '2500' } }],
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
    // 右邊的表一開始就畫（只有表頭），左邊的表才不會在第一筆結果出來時被擠過去
    const o = htmlTable(f.out.map(r => [r[0], r[1]]), { head: ['邏輯位址', '實體位址'], cls: (i, j) => j === 1 ? (f.out[i][2] ? 'over' : 'ok') : '' });
    st.innerHTML = `<div class="lf-row" style="align-items:flex-start;gap:16px;flex-wrap:wrap;justify-content:center">${t}${o}</div><p class="lm-cap">綠：算出來的實體位址　紅：越界，trap</p>`;
  },
});

/* ============ inode：讀第 i 塊要讀幾次磁碟（OS：os-storage#3） ============ */
Labs.reg({
  id: 'inode', title: 'inode：第 i 塊在哪一層', subject: 'os', lessons: ['os-storage'],
  desc: '先算一個間接區塊放幾個指標 K；直接 0–11、單層再 K 塊、雙層再 K² 塊；每多一層多讀一次',
  form: [{ id: 'i', label: '要讀第幾塊（從 0 算）', type: 'number', value: '500', size: 9 }, { id: 'bs', label: '區塊大小', type: 'select', value: '4096', options: [['1024', '1 KB'], ['4096', '4 KB']] }, { id: 'ptr', label: '指標大小（位元組）', type: 'select', value: '4', options: [['4', '4'], ['8', '8']] }],
  presets: [{ name: '第 5 塊', v: { i: '5' } }, { name: '第 500 塊', v: { i: '500' } }, { name: '第 100,000 塊', v: { i: '100000' } }, { name: '例題：讀第 5000 塊', kp: 'os-storage#3', v: { i: '5000', bs: '4096', ptr: '4' } }],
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
  presets: [{ name: '剛剛的寫題', v: { n: '3', r: '1,2 2,3 1,3', mode: 'check' } }, { name: '等價關係', v: { n: '3', r: '1,1 1,2 2,1 2,2 3,3', mode: 'check' } }, { name: '雙向卻不遞移', v: { n: '3', r: '1,2 2,1', mode: 'check' } }, { name: 'Warshall', v: { n: '4', r: '1,2 2,3 3,1 4,3', mode: 'warshall' } }, { name: '例題：1～4 的整除', kp: 'dm-relations#1', v: { n: '4', r: '1,1 1,2 1,3 1,4 2,2 2,4 3,3 4,4', mode: 'check' } }, { name: '例題：1→2、2→1、2→3', kp: 'dm-relations#2', v: { n: '3', r: '1,2 2,1 2,3', mode: 'warshall' } }, { name: '例題：分割 {1,2}{3,4}', kp: 'dm-relations#3', v: { n: '4', r: '1,1 1,2 2,1 2,2 3,3 3,4 4,3 4,4', mode: 'check' } }],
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
    F.push({ n, M: cp(), end: true, note: nm.map((x, i) => x + (res[i] ? ' ✓' : ' ✗')).join('、') + (res[0] && res[1] && res[3] ? `：是等價關係。等價類：${(() => { const seen = new Set(), cl = []; rng.forEach(a => { if (seen.has(a)) return; const c = rng.filter(b => M[a][b]); c.forEach(x => seen.add(x)); cl.push(`{${c.join(', ')}}`); }); return cl.join('、'); })()}。` : res[0] && res[2] && res[3] ? '：自反、反對稱、遞移，是偏序。' : '。') });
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
  presets: [{ name: '三個行程搶一個鎖', v: { init: 'S=1', ops: 'A wait S; B wait S; C wait S; A signal S; B signal S; C signal S' } }, { name: '正確順序', v: { init: 'mutex=1 empty=1 full=0', ops: 'P wait empty; P wait mutex; P 放入; P signal mutex; P signal full; P wait empty; C wait full; C wait mutex; C 取出; C signal mutex; C signal empty' } }, { name: '順序寫反：卡死', v: { init: 'mutex=1 empty=1 full=0', ops: 'P wait mutex; P wait empty; P 放入; P signal full; P signal mutex; P wait mutex; P wait empty; C wait full; C wait mutex; C 取出' } }, { name: '例題：A→B→C 依序做', kp: 'os-sync#4', v: { init: 's1=0 s2=0', ops: 'C wait s2; B wait s1; A 做事; A signal s1; B 做事; B signal s2; C 做事' } }],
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
  presets: [{ name: '迴圈 5 圈，跑 3 遍', v: { seq: 'TTTTN TTTTN TTTTN', s2: '0' } }, { name: '跳、不跳交替', v: { seq: 'TNTNTNTN', s2: '2' } }, { name: '偶爾一次例外', v: { seq: 'TTTTTNTTTTTT', s2: '0' } }, { name: '例題：TTTN TTTN', kp: 'co-pipeline#3', v: { seq: 'TTTN TTTN', s2: '0' } }],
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
  presets: [{ name: '兩個行程', v: { ev: 'new A; new B; dispatch; io; dispatch; tick; done A; dispatch; exit; dispatch; exit' } }, { name: 'waiting 直接跑？', v: { ev: 'new A; new B; dispatch; io; run A; dispatch; done A; tick; dispatch' } }, { name: '例題：三個行程 A、B、C', kp: 'os-process#1', v: { ev: 'new C; dispatch; io; new A; new B; dispatch; io; done C; dispatch' } }],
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
    // 340 寬：上排 new → ready ⇄ running，下排 waiting、terminated（手機卡片放得下，不用縮）
    const N = { new: [50, 42, 'new'], ready: [166, 42, 'ready'], running: [286, 42, 'running'], terminated: [286, 172, 'terminated'], waiting: [130, 172, 'waiting'] }, bw = 96, bh = 56;
    const E = [['new', 'ready', 'M99 42 L116 42'], ['ready', 'running', 'M215 34 L236 34'], ['running', 'ready', 'M236 52 L215 52'], ['running', 'terminated', 'M286 71 L286 142'], ['running', 'waiting', 'M262 71 L170 142'], ['waiting', 'ready', 'M132 143 L150 72']];
    const mv = f.mv || [];
    let s = LP.mk('psA');
    E.forEach(([a, b, d]) => { const on = mv[0] === a && mv[1] === b; s += `<path d="${d}" class="lm-ln${on ? ' ps-on' : ''}" ${LP.me('psA', on ? 'ps-on' : '')} style="fill:none"/>`; });
    for (const k in N) {
      const [x, y, nm] = N[k], who = k === 'ready' ? f.ready : Object.keys(f.st).filter(p => f.st[p] === k), hit = mv[1] === k;
      s += `<g class="lm-cell ${hit ? 'on' : ''}"><rect x="${x - bw / 2}" y="${y - bh / 2}" width="${bw}" height="${bh}" rx="8"/></g>` + LM.text(x, y - 8, nm, 'am');
      // 每個行程是自己的一個字（data-k＝名字）：換狀態時從這一格滑到那一格；ready 裡用 ← 隔開表示排隊順序
      if (!who.length) s += LM.text(x, y + 16, '·', '');
      const gap = Math.min(30, (bw - 12) / Math.max(1, who.length));
      who.forEach((p, i) => { const px = x + (i - (who.length - 1) / 2) * gap; if (i && k === 'ready') s += LM.text(px - gap / 2, y + 16, '←', 'am'); s += `<g data-k="${p}">${LM.text(px, y + 16, p, hit && mv[2] === p ? 'cur' : hit && !mv[2] ? 'cur' : '')}</g>`; });
    }
    st.innerHTML = LM.W(340, 206, s, 'pstate') + `<p class="lm-cap">藍：這一步移動的行程和箭頭　ready 由左到右排隊${f.bad ? '　<b class="bad-t">這一步不合法</b>' : ''}</p>`;
  },
});

/* ============ 星與槓：把所有分法列出來（離散：dm-counting#1） ============ */
Labs.reg({
  id: 'stars', title: '星與槓：n 顆星、k − 1 根槓', subject: 'dm', lessons: ['dm-counting'],
  desc: 'x₁ + … + xₖ = n 的非負整數解，一組解就是一種「星和槓的排法」：n + k − 1 個位置挑 k − 1 個放槓',
  form: [{ id: 'n', label: '總和 n（1 到 7）', type: 'number', value: '5', size: 3 }, { id: 'k', label: '變數個數 k（2 到 4）', type: 'number', value: '3', size: 3 }, { id: 'min1', label: '每個至少 1', type: 'check', value: false }],
  presets: [{ name: '3 種口味選 5 球', v: { n: '5', k: '3', min1: false } }, { name: '每個至少 1', v: { n: '7', k: '3', min1: true } }, { name: '兩個變數', v: { n: '4', k: '2', min1: false } }],
  build(v) {
    const n = Math.floor(+v.n), k = Math.floor(+v.k), m1 = v.min1 === true || v.min1 === 'true';
    if (!(n >= 1 && n <= 7) || !(k >= 2 && k <= 4)) throw new Error('n 請輸入 1 到 7、k 請輸入 2 到 4');
    if (m1 && n < k) throw new Error('每個至少 1 時，n 至少要等於 k');
    const r = m1 ? n - k : n, sols = [];
    const rec = (i, left, cur) => { if (i === k - 1) { sols.push([...cur, left]); return; } for (let x = 0; x <= left; x++) rec(i + 1, left - x, [...cur, x]); };
    rec(0, r, []);
    const C = (a, b) => { let x = 1; for (let i = 1; i <= b; i++) x = x * (a - b + i) / i; return Math.round(x); };
    const F = [], base = { k, m1, sols };
    if (m1) F.push(Object.assign({}, base, { note: `每個 xᵢ 至少 1：先每個發 1 顆，剩 ${n} − ${k} = ${r} 顆自由分。` }));
    F.push(Object.assign({}, base, { note: `${r} 顆星、${k - 1} 根槓，一共 ${r + k - 1} 個位置。槓把星切成 ${k} 段，每段的星數就是一個 xᵢ。` }));
    const L = sols.length, bal = sols.reduce((b, s, i) => Math.max(...s) - Math.min(...s) < Math.max(...sols[b]) - Math.min(...sols[b]) ? i : b, 0);
    const pick = [...new Set([bal, 0, L - 1, Math.floor(L / 2)])].slice(0, Math.min(4, L));
    pick.map(i => [sols[i], i]).forEach(([s, i]) => F.push(Object.assign({}, base, { cur: s, idx: i, note: `${s.map((x, j) => `x${'₁₂₃₄'[j]} = ${x + (m1 ? 1 : 0)}`).join('、')}：槓放在第 ${s.slice(0, -1).map((_, j) => s.slice(0, j + 1).reduce((a, b) => a + b, 0) + j + 1).join('、')} 個位置。` })));
    F.push(Object.assign({}, base, { all: true, end: true, note: `全部 ${sols.length} 種 = C(${r + k - 1}, ${k - 1})：${r + k - 1} 個位置挑 ${k - 1} 個放槓。` }));
    F.forEach(f => { f.total = C(r + k - 1, k - 1); });
    return F;
  },
  render(f, st) {
    const str = s => s.map(x => '●'.repeat(x)).join('|');
    let h = '';
    if (f.cur) {
      const t = str(f.cur), w = 40; let s = '';
      t.split('').forEach((c, i) => { s += `<g class="lm-cell ${c === '|' ? 'on' : ''}"><rect x="${10 + i * w}" y="8" width="${w - 6}" height="40" rx="6"/><text class="v" x="${10 + i * w + (w - 6) / 2}" y="35" style="font-size:${c === '|' ? 22 : 16}px">${c}</text></g>` + LM.text(10 + i * w + (w - 6) / 2, 66, i + 1, 'am'); });
      h += LM.W(t.length * w + 20, 76, s);
      if (f.m1) h += `<p class="lm-cap">每一段再加上先發的 1 顆</p>`;
    }
    if (f.all) h += `<div class="lf-all">${f.sols.map(s => `<code>${str(s) || '|'}</code>`).join('')}</div>`;
    st.innerHTML = h + `<p class="lm-cap">${f.all ? `共 <b>${f.sols.length}</b> 種` : '藍：槓'}${f.idx != null ? `　第 ${f.idx + 1} 種，共 ${f.total} 種` : ''}</p>`;
  },
});

/* ============ 資源配置圖：化簡看誰卡死（OS：os-deadlock#2） ============ */
Labs.reg({
  id: 'rag', title: '資源配置圖：能跑完的先跑完', subject: 'os', lessons: ['os-deadlock'],
  desc: 'P → R 是請求、R → P 是分配。找一個請求都拿得到的行程，讓它跑完、放掉資源；重複到沒得選，剩下的就是死結。填了終止成本，就一次終止一個成本最小的，再重新偵測',
  form: [{ id: 'res', label: '資源和實例數', value: 'R1=1 R2=1', wide: true }, { id: 'e', label: '邊（P1>R2 是請求，R1>P1 是分配）', value: 'R1>P1 P1>R2 R2>P2 P2>R1', wide: true },
    { id: 'cost', label: '終止成本（選填，如 P1=120 P2=5；填了就會復原）', value: '', wide: true }],
  presets: [{ name: '單一實例的環', v: { res: 'R1=1 R2=1', e: 'R1>P1 P1>R2 R2>P2 P2>R1', cost: '' } }, { name: '有環卻沒死結', v: { res: 'R1=2 R2=2', e: 'P1>R1 R1>P2 R1>P3 P3>R2 R2>P1 R2>P4', cost: '' } }, { name: '多實例也會死結', v: { res: 'R1=1 R2=2 R3=1', e: 'P1>R1 R1>P2 P2>R3 R3>P3 P3>R2 R2>P1 R2>P2', cost: '' } },
    { name: '例題：成本 120、5、30', kp: 'os-deadlock#4', v: { res: 'R1=1 R2=1 R3=1', e: 'R1>P1 P1>R2 R2>P2 P2>R3 R3>P3 P3>R1', cost: 'P1=120 P2=5 P3=30' } },
    { name: '復原：兩個環，終止一個要重新偵測', v: { res: 'R1=1 R2=1 R3=1 R4=1', e: 'R1>P1 P1>R2 R2>P2 P2>R1 R3>P3 P3>R4 R4>P4 P4>R3', cost: 'P1=10 P2=50 P3=40 P4=20' } }],
  build(v) {
    const R = {}, ro = [];
    String(v.res).trim().split(/[\s,，]+/).filter(Boolean).forEach(x => { const m = x.match(/^(R\d+)=(\d)$/i); if (!m) throw new Error('資源寫成 R1=2（實例數 1 到 9）'); R[m[1].toUpperCase()] = +m[2]; ro.push(m[1].toUpperCase()); });
    if (!ro.length || ro.length > 4) throw new Error('資源 1 到 4 類');
    const req = [], alloc = [], po = [];
    String(v.e).trim().split(/[\s,，]+/).filter(Boolean).forEach(x => {
      const m = x.toUpperCase().match(/^(P\d+|R\d+)>(P\d+|R\d+)$/); if (!m || m[1][0] === m[2][0]) throw new Error('邊寫成 P1>R2 或 R1>P1：' + x);
      const [p, r] = m[1][0] === 'P' ? [m[1], m[2]] : [m[2], m[1]]; if (!(r in R)) throw new Error(`沒有資源 ${r}`);
      if (!po.includes(p)) po.push(p); (m[1][0] === 'P' ? req : alloc).push([p, r]);
    });
    if (po.length > 5) throw new Error('行程最多 5 個'); po.sort((a, b) => +a.slice(1) - +b.slice(1));
    for (const r of ro) if (alloc.filter(e => e[1] === r).length > R[r]) throw new Error(`${r} 只有 ${R[r]} 個實例，分配不了那麼多`);
    const cost = {}; String(v.cost || '').trim().split(/[\s,，]+/).filter(Boolean).forEach(x => { const m = x.toUpperCase().match(/^(P\d+)=(\d+(?:\.\d+)?)$/); if (!m) throw new Error('終止成本寫成 P1=120'); cost[m[1]] = +m[2]; });
    const done = new Set(), killed = new Set(), avail = r => R[r] - alloc.filter(e => e[1] === r && !done.has(e[0])).length, F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ R, ro, po, req, alloc, cost, done: new Set(done), killed: new Set(killed), av: Object.fromEntries(ro.map(r => [r, avail(r)])), note }, ex));
    snap(`現在可用：${ro.map(r => `${r} 剩 ${avail(r)} 個`).join('、')}。找一個「要的東西都拿得到」的行程。`);
    const reduce = () => { for (;;) {
      const p = po.find(p => !done.has(p) && ro.every(r => req.filter(e => e[0] === p && e[1] === r).length <= avail(r)));
      if (!p) break;
      const need = req.filter(e => e[0] === p).map(e => e[1]);
      snap(`${p} ${need.length ? `要 ${need.join('、')}，拿得到` : '沒有在等任何資源'}：讓它跑完。`, { cur: p });
      done.add(p);
      snap(`${p} 跑完，放掉手上的資源。可用：${ro.map(r => `${r} 剩 ${avail(r)}`).join('、')}。`, { cur: p, rel: true });
    } return po.filter(p => !done.has(p)); };
    let dl = reduce();
    while (dl.length && Object.keys(cost).length) {
      const vic = dl.reduce((a, b) => (cost[b] ?? Infinity) < (cost[a] ?? Infinity) ? b : a), held = alloc.filter(e => e[0] === vic).map(e => e[1]);
      snap(`偵測到死結：${dl.join('、')}。終止成本 ${dl.map(p => `${p} ${cost[p] ?? '?'}`).join('、')} → 選最小的 ${vic} 當犧牲者。`, { dl: new Set(dl), vic });
      killed.add(vic); done.add(vic);
      snap(`終止 ${vic}，它手上的 ${held.length ? held.join('、') : '資源（沒有）'} 放出來。每終止一個，都要重新偵測一次：`, { cur: vic, rel: true });
      dl = reduce();
    }
    if (killed.size) { snap(dl.length ? `還有 ${dl.join('、')} 卡住，但沒填它們的成本。` : `終止 ${[...killed].join('、')} 之後，其他行程都跑得完：死結解開。${killed.size > 1 ? '終止一個還不夠，所以偵測跑了 ' + (killed.size + 1) + ' 次。' : ''}`, { end: true, dl: new Set(dl) }); return F; }
    if (dl.length) snap(dl.map(p => { const lack = ro.filter(r => req.filter(e => e[0] === p && e[1] === r).length > avail(r)); return `${p} 要 ${lack.join('、')}，但 ${lack.map(r => `${r} 剩 ${avail(r)}`).join('、')}`; }).join('；') + '。沒有人能先跑完。', { stuck: true });
    // 等待圖：p 要的資源在 q 手上 → p 等 q。在環上的才是互相等；不在環上的只是等著死結裡的人放資源，跟著卡住
    const wf = p => dl.filter(q => q !== p && req.some(e => e[0] === p && alloc.some(f => f[0] === q && f[1] === e[1])));
    const onCyc = p => { const seen = new Set(), st = [...wf(p)]; while (st.length) { const q = st.pop(); if (q === p) return true; if (seen.has(q)) continue; seen.add(q); st.push(...wf(q)); } return false; };
    const cyc = dl.filter(onCyc), tail = dl.filter(p => !cyc.includes(p));
    snap(!dl.length ? '每個行程都跑得完：沒有死結。' : cyc.length && tail.length ? `${cyc.join('、')} 互相等，誰都拿不到：死結。${tail.join('、')} 不在環上，只是要的資源在死結裡的行程手上，也跟著卡住（偵測演算法一樣把它算成沒做完）。` : `${dl.join('、')} 互相等，誰都拿不到：死結。`, { end: true, dl: new Set(dl) });
    return F;
  },
  render(f, st) {
    const W = 350, Y1 = 44, Y2 = 176, px = i => W / (f.po.length + 1) * (i + 1), rx = i => W / (f.ro.length + 1) * (i + 1);
    const P = Object.fromEntries(f.po.map((p, i) => [p, px(i)])), RX = Object.fromEntries(f.ro.map((r, i) => [r, rx(i)]));
    let s = LP.mk('ragA');
    const edge = (x1, y1, x2, y2, off, cls) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ox = -uy * off, oy = ux * off; return `<line class="lm-ln ${cls}" x1="${x1 + ux * 24 + ox}" y1="${y1 + uy * 24 + oy}" x2="${x2 - ux * 26 + ox}" y2="${y2 - uy * 26 + oy}" ${LP.me('ragA', cls)}/>`; };
    const live = p => !f.done.has(p);
    f.req.filter(e => live(e[0])).forEach(([p, r]) => { s += edge(P[p], Y1, RX[r], Y2, f.alloc.some(a => a[0] === p && a[1] === r) ? 5 : 0, 'rq'); });
    const seen = {}; f.alloc.filter(e => live(e[0]) || (f.rel && e[0] === f.cur)).forEach(([p, r]) => { const k = p + r; seen[k] = (seen[k] || 0) + 1; s += edge(RX[r], Y2, P[p], Y1, (f.req.some(q => q[0] === p && q[1] === r) ? 5 : 0) + (seen[k] - 1) * 8, f.rel && p === f.cur ? 'rl' : ''); });
    f.po.forEach(p => { const k = f.killed && f.killed.has(p), c = p === f.vic ? 'on' : f.dl && f.dl.has(p) ? 'bad' : p === f.cur ? (f.rel ? 'on mid' : 'on') : f.done.has(p) ? 'off' : ''; s += `<g class="lm-cell ${c}"><circle cx="${P[p]}" cy="${Y1}" r="22"/></g>` + LM.text(P[p], Y1 + 5, p, '') + (k ? LM.text(P[p], Y1 - 28, '終止', 'am') : f.cost && f.cost[p] != null ? LM.text(P[p], Y1 - 28, '成本 ' + f.cost[p], 'am') : ''); });
    f.ro.forEach(r => { const x = RX[r], n = f.R[r]; const bw = Math.max(48, n * 11 + 14); s += `<g class="lm-cell"><rect x="${x - bw / 2}" y="${Y2 - 22}" width="${bw}" height="44" rx="4"/></g>` + LM.text(x, Y2 + 40, `${r} 剩 ${f.av[r]}`, 'am'); for (let i = 0; i < n; i++) s += `<circle cx="${x - (n - 1) * 5.5 + i * 11}" cy="${Y2}" r="4" class="rag-dot"/>`; });
    st.innerHTML = LM.W(W, Y2 + 50, s, 'rag') + `<p class="lm-cap">虛線：請求（P → R）　實線：分配（R → P）　方框裡的點＝實例數　藍：這一步　淡：已跑完${f.killed && f.killed.size ? '或被終止' : ''}${f.dl && f.dl.size ? '　紅：死結' : ''}</p>`;
  },
});

/* ============ 堆疊 vs 佇列：同一串操作，拿出來的不一樣（地基：f-list） ============ */
Labs.reg({
  id: 'sq', title: '堆疊和佇列：誰先出來', subject: 'ds', lessons: [],
  desc: '同一串「放、拿」：堆疊從頂端拿（後進先出），佇列從前面拿（先進先出）',
  form: [{ id: 'ops', label: '操作（數字＝放進去，x＝拿一個）', value: '1 2 3 x 4 x x', wide: true }],
  presets: [{ name: '放三個拿三個', v: { ops: '1 2 3 x x x' } }, { name: '邊放邊拿', v: { ops: '1 2 3 x 4 x x' } }, { name: '拿到空', v: { ops: '5 x x' } }],
  build(v) {
    const ops = String(v.ops).trim().split(/[\s,，]+/).filter(Boolean); if (!ops.length || ops.length > 12) throw new Error('操作 1 到 12 個');
    const S = [], Q = [], outS = [], outQ = [], F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ S: S.slice(), Q: Q.slice(), outS: outS.slice(), outQ: outQ.slice(), note }, ex));
    snap('左邊是堆疊（從上面放、從上面拿），右邊是佇列（從後面排、從前面走）。');
    for (const o of ops) {
      if (/^x$/i.test(o)) {
        if (!S.length) { snap('兩個都空了，拿不出東西。', { bad: true }); continue; }
        const a = S.pop(), b = Q.shift(); outS.push(a); outQ.push(b);
        snap(`拿一個：堆疊拿走最上面的 ${a}（最後放的），佇列拿走最前面的 ${b}（最早來的）。`, { got: [a, b] });
      } else {
        if (!/^-?\d+$/.test(o)) throw new Error('看不懂：' + o + '（數字或 x）');
        S.push(o); Q.push(o); snap(`放 ${o}：堆疊疊在最上面，佇列排到最後面。`, { put: o });
      }
    }
    snap(`拿出來的順序：堆疊 ${outS.join('、') || '（沒有）'}；佇列 ${outQ.join('、') || '（沒有）'}。`, { end: true });
    return F;
  },
  render(f, st) {
    const col = (lab, arr, top, side) => {
      const w = 46, h = 34, n = Math.max(arr.length, 1); let s = '';
      if (side === 's') { const cap = Math.max(5, arr.length); arr.forEach((x, i) => { const y = 10 + (cap - 1 - i) * (h + 4); s += `<g class="lm-cell ${i === arr.length - 1 && f.put ? 'on' : ''}"><rect x="40" y="${y}" width="${w}" height="${h}" rx="5"/><text class="v" x="${40 + w / 2}" y="${y + 23}" style="font-size:16px">${x}</text></g>`; }); const B = cap * (h + 4) + 8; s += LM.line(34, 10, 34, B, '') + LM.line(92, 10, 92, B, '') + LM.line(34, B, 92, B, '') + LM.text(63, B + 20, '堆疊（上面進出）', 'am'); return LM.W(130, B + 28, s); }
      arr.forEach((x, i) => { const X = 10 + i * (w + 4); s += `<g class="lm-cell ${i === arr.length - 1 && f.put ? 'on' : ''}"><rect x="${X}" y="40" width="${w}" height="${h}" rx="5"/><text class="v" x="${X + w / 2}" y="63" style="font-size:16px">${x}</text></g>`; });
      s += LM.text(10, 26, '← 前面（從這裡走）', 'am', 'start') + LM.text(10, 98, '後面排進來 →', 'am', 'start');
      return LM.W(Math.max(10 + n * (w + 4) + 10, 200), 108, s);
    };
    const out = (lab, arr, last) => `<div class="lf-row"><span class="lf-lab">${lab}拿出</span><span class="lf-stk">${arr.map((x, i) => `<span class="lm-bit${i === arr.length - 1 && f.got ? ' on mid' : ''}">${x}</span>`).join('') || '<span class="muted small">—</span>'}</span></div>`;
    st.innerHTML = `<div class="lf-row" style="justify-content:center;align-items:flex-end;gap:24px">${col('堆疊', f.S, 0, 's')}${col('佇列', f.Q, 0, 'q')}</div>` + out('堆疊', f.outS) + out('佇列', f.outQ) + `<p class="lm-cap">藍：剛放進去的　綠：剛拿出來的${f.bad ? '　<b class="bad-t">空了</b>' : ''}</p>`;
  },
});

/* ============ 歐拉路徑：先看度數，再用 Hierholzer 走（離散：dm-graph#2；資結：ds-graph#7） ============ */
Labs.reg({
  id: 'euler', title: '歐拉路徑：一筆畫怎麼畫', subject: 'ds', lessons: ['ds-graph', 'dm-graph'],
  desc: '先數度數（有向圖看入度、出度）判斷有沒有；有的話用 Hierholzer：一直走到卡住，再從還有邊的點繞一圈接進去',
  form: [{ id: 'e', label: '邊（A-B 無向，A>B 有向）', value: '1-2 2-3 4-5 5-6 1-4 2-5 3-6', wide: true }],
  presets: [{ name: '格子圖', v: { e: '1-2 2-3 4-5 5-6 1-4 2-5 3-6' } }, { name: 'K₄', v: { e: 'A-B A-C A-D B-C B-D C-D' } }, { name: '兩個三角形', v: { e: '1-2 2-3 3-1 3-4 4-5 5-3' } }, { name: '有向圖', v: { e: 'A>B B>C C>A A>D D>A' } }, { name: '有向：要接一圈', v: { e: '1>2 2>3 3>1 2>4 4>5 5>2' } }, { name: '例題：4 點 5 邊（ABCD）', kp: 'dm-graph#2', v: { e: 'A-B A-C A-D B-C C-D' } }, { name: '例題：有向 3 點 4 邊', kp: 'ds-graph#7', v: { e: '1>2 2>3 3>1 1>3' } }],
  build(v) {
    const toks = String(v.e).trim().split(/[\s,，]+/).filter(Boolean); if (!toks.length || toks.length > 14) throw new Error('邊 1 到 14 條');
    const E = [], V = []; let dir = null;
    toks.forEach(t => { const m = t.match(/^(\w{1,3})(-|->|>|→)(\w{1,3})$/); if (!m) throw new Error('邊寫成 A-B 或 A>B：' + t); const d = m[2] !== '-'; if (dir === null) dir = d; else if (dir !== d) throw new Error('同一張圖不要混用 - 和 >'); [m[1], m[3]].forEach(x => { if (!V.includes(x)) V.push(x); }); E.push([m[1], m[3]]); });
    if (V.length > 8) throw new Error('點最多 8 個');
    const deg = Object.fromEntries(V.map(x => [x, { d: 0, i: 0, o: 0 }]));
    E.forEach(([a, b]) => { deg[a].d++; deg[b].d++; deg[a].o++; deg[b].i++; });
    const F = [], used = new Set(), base = { V, E, dir, deg };
    const snap = (note, ex = {}) => F.push(Object.assign({}, base, { used: new Set(used), note }, ex));
    // 連通（只看有邊的點，有向圖當無向看）
    const adjU = Object.fromEntries(V.map(x => [x, []])); E.forEach(([a, b]) => { adjU[a].push(b); adjU[b].push(a); });
    const seen = new Set([V[0]]), stk = [V[0]]; while (stk.length) { const x = stk.pop(); adjU[x].forEach(y => { if (!seen.has(y)) { seen.add(y); stk.push(y); } }); }
    let start, ok = true, kind;
    if (!dir) {
      const odd = V.filter(x => deg[x].d % 2);
      snap(`數度數：${V.map(x => `${x}:${deg[x].d}`).join('、')}。奇度點 ${odd.length ? odd.join('、') : '沒有'}（${odd.length} 個）。`, { focus: new Set(odd), showDeg: true });
      if (seen.size < V.length) { ok = false; snap('圖不連通：不可能一筆畫完。', { end: true, bad: true }); }
      else if (odd.length === 0) { kind = '迴路'; start = V[0]; snap(`奇度點 0 個：有歐拉迴路，從哪裡出發都可以，從 ${start} 開始。`, { focus: new Set([start]), showDeg: true }); }
      else if (odd.length === 2) { kind = '路徑'; start = odd[0]; snap(`奇度點剛好 2 個：有歐拉路徑（沒有迴路），從 ${odd[0]} 出發、在 ${odd[1]} 結束。`, { focus: new Set([start]), showDeg: true }); }
      else { ok = false; snap(`奇度點 ${odd.length} 個：沒有歐拉路徑，至少要 ${odd.length / 2} 筆才畫得完。`, { end: true, bad: true, focus: new Set(odd), showDeg: true }); }
    } else {
      const dif = x => deg[x].o - deg[x].i, s = V.filter(x => dif(x) === 1), t = V.filter(x => dif(x) === -1), bad = V.filter(x => Math.abs(dif(x)) > 1);
      snap(`出度、入度：${V.map(x => `${x} 出${deg[x].o} 入${deg[x].i}`).join('、')}。`, { focus: new Set(V.filter(x => dif(x))), showDeg: true });
      if (seen.size < V.length) { ok = false; snap('圖不連通：不可能一次走完。', { end: true, bad: true }); }
      else if (!s.length && !t.length && !bad.length) { kind = '迴路'; start = V[0]; snap(`每個點入度 = 出度：有歐拉迴路，從 ${start} 開始。`, { focus: new Set([start]), showDeg: true }); }
      else if (s.length === 1 && t.length === 1 && !bad.length) { kind = '路徑'; start = s[0]; snap(`${s[0]} 出度多 1、${t[0]} 入度多 1：有從 ${s[0]} 到 ${t[0]} 的歐拉路徑。`, { focus: new Set([s[0], t[0]]), showDeg: true }); }
      else { ok = false; snap('入度、出度對不起來：沒有歐拉路徑。', { end: true, bad: true, focus: new Set(V.filter(x => dif(x))), showDeg: true }); }
    }
    if (!ok) return F;
    const nextEdge = u => E.findIndex((e, i) => !used.has(i) && (e[0] === u || (!dir && e[1] === u)));
    const walk = (from, pre) => {
      const path = [from]; let cur = from;
      for (;;) {
        const i = nextEdge(cur); if (i < 0) break;
        used.add(i); const nx = E[i][0] === cur ? E[i][1] : E[i][0]; path.push(nx);
        snap(`${cur} ${dir ? '→' : '–'} ${nx}：走這條沒走過的邊。${pre}${path.join(dir ? ' → ' : ' – ')}`, { cur: nx, ce: i, txt: true });
        cur = nx;
      }
      return path;
    };
    let C = walk(start, '目前：');
    snap(`走到 ${C[C.length - 1]} 卡住了（沒有沒走過的邊）。${used.size < E.length ? '還有邊沒走，回頭找。' : ''}`, { cur: C[C.length - 1] });
    while (used.size < E.length) {
      const j = C.findIndex(x => nextEdge(x) >= 0), x = C[j];
      snap(`沿著目前的路線找：${x} 還有沒走過的邊，從 ${x} 繞一圈。`, { cur: x });
      const sub = walk(x, '繞圈：');
      C = [...C.slice(0, j), ...sub, ...C.slice(j + 1)];
      snap(`把這一圈接進 ${x} 的位置：${C.join(dir ? ' → ' : ' – ')}。`, { cur: x });
    }
    snap(`歐拉${kind}：${C.join(dir ? ' → ' : ' – ')}。${E.length} 條邊每條剛好一次，每條邊只處理一次，O(E)。`, { end: true });
    return F;
  },
  render(f, st) {
    const n = f.V.length, cx = 170, cy = 120, R = 92, P = {};
    f.V.forEach((x, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; P[x] = [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
    let s = LP.mk('euA');
    const cnt = {};
    f.E.forEach(([a, b], i) => {
      const [x1, y1] = P[a], [x2, y2] = P[b], key = [a, b].sort().join(), k = cnt[key] = (cnt[key] || 0) + 1, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, bend = (k - 1) * 22 * (k % 2 ? 1 : -1);
      const mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend, cls = i === f.ce ? 'eu-on' : f.used.has(i) ? 'eu-ok' : '';
      s += `<path class="lm-ln ${cls}" d="M${x1 + ux * 20} ${y1 + uy * 20} Q${mx} ${my} ${x2 - ux * 22} ${y2 - uy * 22}" style="fill:none"${f.dir ? ' ' + LP.me('euA', cls) : ''}/>`;
    });
    f.V.forEach(x => {
      const [X, Y] = P[x], c = x === f.cur ? 'on' : f.focus && f.focus.has(x) ? (f.bad ? 'bad' : 'on') : '';
      s += `<g class="lm-cell ${c}"><circle cx="${X}" cy="${Y}" r="18"/></g>` + LM.text(X, Y + 5, x, '');
      if (f.showDeg) { const d = f.deg[x], ox = X + (X - cx) * 0.36, oy = Y + (Y - cy) * 0.36 + 4; s += LM.text(ox, oy, f.dir ? `${d.o}/${d.i}` : d.d, d.d % 2 && !f.dir ? 'cur' : 'am'); }
    });
    st.innerHTML = LM.W(340, 244, s, 'euler') + `<p class="lm-cap">${f.showDeg ? (f.dir ? '點旁的數字：出度／入度' : '點旁的數字：度數（藍＝奇數）') : '藍：現在走的邊和所在的點　綠：走過的邊'}</p>`;
  },
});

/* ============ 量詞的順序：∀x∃y vs ∃y∀x（離散：dm-logic#2） ============ */
Labs.reg({
  id: 'quant', title: '量詞順序：每列找一個 vs 一整行都要', subject: 'dm', lessons: ['dm-logic'],
  desc: '∀x∃y：每一列都找得到 T 就好，y 可以跟著 x 變；∃y∀x：要有一整行全是 T，同一個 y 對所有 x 都成立',
  form: [{ id: 'p', label: 'P(x, y)', type: 'select', value: 'ne', options: [['ne', 'y ≠ x'], ['gt', 'y > x'], ['ge', 'y ≥ x'], ['par', 'x + y 是偶數'], ['div', 'x 整除 y']] }, { id: 'n', label: '論域 {1, …, n}，n =', type: 'number', value: '4', size: 3 }],
  presets: [{ name: 'y ≠ x', v: { p: 'ne' } }, { name: 'y > x', v: { p: 'gt' } }, { name: 'y ≥ x', v: { p: 'ge' } }],
  build(v) {
    const n = Math.floor(+v.n); if (!(n >= 2 && n <= 6)) throw new Error('n 請輸入 2 到 6');
    const P = { ne: (x, y) => y !== x, gt: (x, y) => y > x, ge: (x, y) => y >= x, par: (x, y) => (x + y) % 2 === 0, div: (x, y) => y % x === 0 }[v.p] || ((x, y) => y !== x);
    const nm = { ne: 'y ≠ x', gt: 'y > x', ge: 'y ≥ x', par: 'x + y 是偶數', div: 'x 整除 y' }[v.p] || 'y ≠ x', D = [...Array(n)].map((_, i) => i + 1);
    const T = D.map(x => D.map(y => P(x, y))), F = [], base = { n, T, nm };
    F.push(Object.assign({}, base, { note: `論域 {1, …, ${n}}，P(x, y)：${nm}。第 x 列第 y 行是 P(x, y)。` }));
    const wit = {}; let A = true;
    D.forEach(x => { const y = D.find(y => T[x - 1][y - 1]); if (y) wit[x] = y; else A = false; F.push(Object.assign({}, base, { row: x, wit: Object.assign({}, wit), note: y ? `∀x∃y：x = ${x} 這一列，找到 y = ${y} 讓 P 成立。` : `∀x∃y：x = ${x} 這一列全是 F，找不到 y。` })); });
    F.push(Object.assign({}, base, { wit: Object.assign({}, wit), note: `∀x ∃y P(x, y) 是${A ? '真' : '假'}：${A ? '每一列都找到了，而且 y 可以每列不一樣。' : '有一列找不到。'}`, A }));
    let B = null;
    for (const y of D) { const bad = D.find(x => !T[x - 1][y - 1]); F.push(Object.assign({}, base, { col: y, bad, A, note: bad ? `∃y∀x：試 y = ${y}，x = ${bad} 時 P 是 F，這一行不行。` : `∃y∀x：y = ${y} 這一整行都是 T。` })); if (!bad) { B = y; break; } }
    F.push(Object.assign({}, base, { col: B, A, B: B !== null, end: true, note: `∃y ∀x P(x, y) 是${B !== null ? `真（y = ${B}）` : '假：沒有一個 y 對所有 x 都成立'}。${A && B === null ? '順序一換，真假就變了。' : ''}` }));
    return F;
  },
  render(f, st) {
    const D = [...Array(f.n)].map((_, i) => i + 1);
    const rows = D.map(x => [`x = ${x}`, ...D.map(y => f.T[x - 1][y - 1] ? 'T' : 'F')]);
    const t = htmlTable(rows, { head: ['', ...D.map(y => `y = ${y}`)], cls: (i, j) => {
      const x = i + 1, y = j, v = j ? f.T[x - 1][y - 1] : null; if (!j) return x === f.row ? 'cur' : '';
      if (f.col != null) { if (f.col !== y) return ''; if (!f.bad) return 'ok'; return x === f.bad ? 'over' : x < f.bad ? 'cur' : ''; }
      if (f.row != null && x > f.row) return '';
      if (f.wit && f.wit[x] === y) return 'ok';
      if (f.wit && !f.wit[x] && (f.row == null || x <= f.row) && !v) return 'over';
      return '';
    } });
    st.innerHTML = `<div class="lf-tight">${t}</div><p class="lm-cap">P(x, y)：<b>${esc(f.nm)}</b>　綠：找到的 T　紅：讓它失敗的 F　${f.A != null ? `∀x∃y <b>${f.A ? '真' : '假'}</b>` : '<span style="visibility:hidden">∀x∃y <b>假</b></span>'}${f.end ? `　∃y∀x <b>${f.B ? '真' : '假'}</b>` : '<span style="visibility:hidden">　∃y∀x <b>假</b></span>'}</p>`;
  },
});

/* ============ Markov：一直乘同一個矩陣，收斂到穩態（線代：la-eigen#3） ============ */
Labs.reg({
  id: 'markov', title: 'Markov：一直乘 M，比例會停下來', subject: 'la', lessons: ['la-eigen'],
  desc: '每一行加起來是 1。uₖ₊₁ = M uₖ；穩態是 λ = 1 的特徵向量，離穩態的差距每一步乘上另一個特徵值',
  form: [{ id: 'm', label: 'M（a b / c d，每一行加起來是 1）', value: '0.9 0.2 0.1 0.8', size: 18 }, { id: 'u', label: '一開始（A 城、B 城的比例）', value: '1 0', size: 10 }, { id: 'k', label: '走幾步（1 到 12）', type: 'number', value: '10', size: 3 }],
  presets: [{ name: '兩個城市', v: { m: '0.9 0.2 0.1 0.8', u: '1 0' } }, { name: '收斂比較快', v: { m: '0.5 0.4 0.5 0.6', u: '1 0' } }, { name: '來回跳', v: { m: '0 1 1 0', u: '1 0', k: '6' } }],
  build(v) {
    const m = nums(v.m), u0 = nums(v.u), K = Math.floor(+v.k);
    if (m.length !== 4 || m.some(x => x < 0)) throw new Error('M 要 4 個不是負的數');
    const [a, b, c, d] = m; if (Math.abs(a + c - 1) > 1e-9 || Math.abs(b + d - 1) > 1e-9) throw new Error('每一行加起來要是 1（a + c = 1、b + d = 1）');
    if (u0.length !== 2 || Math.abs(u0[0] + u0[1] - 1) > 1e-9 || u0.some(x => x < 0)) throw new Error('一開始的比例要兩個數、加起來是 1');
    if (!(K >= 1 && K <= 12)) throw new Error('步數請輸入 1 到 12');
    const l2 = a + d - 1, sA = b + c > 0 ? b / (b + c) : null, fx = x => LP.n(Math.round(x * 1000) / 1000 || 0);
    let u = u0.slice(); const hist = [[0, u[0], u[1]]], F = [], base = { sA, l2 };
    F.push(Object.assign({}, base, { hist: hist.slice(), note: `u₀ = (${fx(u[0])}, ${fx(u[1])})。M 的特徵值是 1 和 ${fx(l2)}（另一個 = a + d − 1）。` }));
    for (let k = 1; k <= K; k++) {
      const p = sA == null ? 0 : u[0] - sA; u = [a * u[0] + b * u[1], c * u[0] + d * u[1]]; hist.push([k, u[0], u[1]]);
      const q = sA == null ? 0 : u[0] - sA, done = sA != null && fx(u[0]) === fx(sA) && fx(u[1]) === fx(1 - sA);
      F.push(Object.assign({}, base, { hist: hist.slice(), note: `u${k} = M u${k - 1} = (${fx(u[0])}, ${fx(u[1])})。${sA != null && Math.abs(p) > 1e-12 ? (done ? `和穩態只差不到 0.001，三位小數看不出差別了。` : `A 離穩態 ${fx(p)} → ${fx(q)}（乘上 ${fx(l2)}）。`) : ''}` }));
      if (done) break;
    }
    F.push(Object.assign({}, base, { hist, end: true, note: Math.abs(l2) < 1 ? `收斂到穩態 (${fx(sA)}, ${fx(1 - sA)})：M 乘它還是它自己，就是 λ = 1 的特徵向量。|${fx(l2)}| < 1，差距每步縮小。` : `另一個特徵值是 ${fx(l2)}，絕對值 = 1：差距不會縮小，一直來回跳，不收斂。所以要求元素都大於 0。` }));
    return F;
  },
  render(f, st) {
    const fx = x => (Math.round(x * 1000) / 1000).toFixed(3), last = f.hist[f.hist.length - 1], W = 300;
    let s = '';
    [['A', last[1]], ['B', last[2]]].forEach(([nm, x], i) => {
      const y = 14 + i * 40, sv = i ? 1 - f.sA : f.sA;
      s += LM.text(16, y + 19, nm, 'am') + `<rect x="30" y="${y}" width="${W}" height="26" rx="4" class="mk-bg"/><rect x="30" y="${y}" width="${Math.max(0, x) * W}" height="26" rx="4" class="mk-fg"/>` + LM.text(40 + W, y + 19, fx(x), '', 'start');
      if (f.sA != null) s += `<line x1="${30 + sv * W}" y1="${y - 4}" x2="${30 + sv * W}" y2="${y + 30}" class="mk-st"/>`;
    });
    const H = f.hist.length > 6 ? [f.hist[0], null, ...f.hist.slice(-4)] : f.hist;   // 太長就只留開頭和最後 4 步，最新的一列永遠看得到
    const t = htmlTable(H.map(r => r ? [r[0], fx(r[1]), fx(r[2])] : ['⋮', '', '']), { head: ['k', 'A', 'B'], rowk: i => H[i] ? 'k' + H[i][0] : 'gap', cls: i => i === H.length - 1 ? (f.end ? 'ok' : 'cur') : '' });
    st.innerHTML = LM.W(400, 96, s, 'markov') + `<div class="lf-tight">${t}</div><p class="lm-cap">藍條：現在的比例　虛線：穩態　λ₂ = <b>${LP.n(Math.round(f.l2 * 1000) / 1000 || 0)}</b></p>`;
  },
});

/* ============ 相鄰矩陣 vs 相鄰串列（資結：ds-graph#1） ============ */
Labs.reg({
  id: 'adj', title: '圖的存法：矩陣和串列一起填', subject: 'ds', lessons: ['ds-graph'],
  desc: '每加一條邊：矩陣填 1 格（無向圖填 2 格）、串列多 1 個節點（無向圖多 2 個）。矩陣固定 V² 格，串列只要 V + E（或 V + 2E）',
  form: [{ id: 'e', label: '邊（1-2 無向，1>2 有向）', value: '1-2 1-3 2-3 3-4', wide: true }],
  presets: [{ name: '無向圖', v: { e: '1-2 1-3 2-3 3-4' } }, { name: '有向圖（剛剛的寫題）', v: { e: '1>2 1>3 3>2' } }, { name: '稀疏：一條線', v: { e: '1-2 2-3 3-4 4-5 5-6' } }],
  build(v) {
    const toks = String(v.e).trim().split(/[\s,，]+/).filter(Boolean); if (!toks.length || toks.length > 12) throw new Error('邊 1 到 12 條');
    let dir = null; const E = toks.map(t => { const m = t.match(/^(\d)(-|>)(\d)$/); if (!m) throw new Error('邊寫成 1-2 或 1>2（點用 1 到 9）：' + t); const d = m[2] === '>'; if (dir === null) dir = d; else if (dir !== d) throw new Error('同一張圖不要混用 - 和 >'); return [+m[1], +m[3]]; });
    const n = Math.max(...E.flat()); if (n > 7) throw new Error('點用 1 到 7');
    const M = [...Array(n + 1)].map(() => Array(n + 1).fill(0)), L = [...Array(n + 1)].map(() => []), F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ n, dir, M: M.map(r => r.slice()), L: L.map(r => r.slice()), note }, ex));
    snap(`${n} 個點。矩陣先準備 ${n} × ${n} = ${n * n} 格（全是 0）；串列先準備 ${n} 個頭（全是空的）。`);
    E.forEach(([a, b]) => {
      M[a][b] = 1; L[a].push(b); const hl = [[a, b]], hn = [[a, L[a].length - 1]];
      if (!dir && a !== b) { M[b][a] = 1; L[b].push(a); hl.push([b, a]); hn.push([b, L[b].length - 1]); }
      snap(dir ? `加 ${a} → ${b}：矩陣第 ${a} 列第 ${b} 行填 1；${a} 的串列多一個 ${b}。` : `加 ${a} – ${b}：矩陣 (${a},${b}) 和 (${b},${a}) 都填 1；${a} 的串列多 ${b}、${b} 的串列多 ${a}。`, { hl, hn });
    });
    const nodes = L.reduce((s, r) => s + r.length, 0);
    snap(`矩陣用 ${n * n} 格（其中 ${nodes} 格是 1）；串列用 ${n} 個頭 + ${nodes} 個節點 = ${n + nodes}。${dir ? '有向圖每條邊只出現一次。' : '無向圖每條邊出現兩次。'}`, { end: true });
    const [qa, qb] = E[E.length - 1];
    snap(`問「${dir ? `有沒有 ${qa} → ${qb}` : `${qa}、${qb} 之間有沒有邊`}」：矩陣直接看 (${qa},${qb}) 一格，O(1)；串列要沿著 ${qa} 的串列走，最多 ${L[qa].length} 個（${qa} 的${dir ? '出度' : '度數'}）。`, { end: true, q: [qa, qb] });
    return F;
  },
  render(f, st) {
    const n = f.n, w = 34, X0 = 30, Y0 = 26, on = (a, b) => (f.hl || []).some(([x, y]) => x === a && y === b) || (f.q && f.q[0] === a && f.q[1] === b);
    let s = '';
    for (let a = 1; a <= n; a++) {
      s += LM.text(X0 + (a - 1) * w + (w - 4) / 2, 18, a, 'am') + LM.text(16, Y0 + (a - 1) * w + 21, a, 'am');
      for (let b = 1; b <= n; b++) { const x = X0 + (b - 1) * w, y = Y0 + (a - 1) * w; s += `<g class="lm-cell ${on(a, b) ? 'on' : ''}"><rect x="${x}" y="${y}" width="${w - 4}" height="${w - 4}" rx="4"/></g>` + (f.M[a][b] ? `<text class="lm-t" x="${x + (w - 4) / 2}" y="${y + 21}" text-anchor="middle" style="font-weight:800">1</text>` : LM.text(x + (w - 4) / 2, y + 20, '0', 'am')); }
    }
    const mat = LM.W(X0 + n * w + 6, Y0 + n * w + 6, s);
    const lst = `<div class="adj-list">${[...Array(n)].map((_, i) => { const a = i + 1; return `<div class="lf-row"><span class="lm-bit adj-h${f.q && f.q[0] === a ? ' on m' : ''}">${a}</span>${f.L[a].map((b, j) => `<i>→</i><span class="lm-bit${(f.hn || []).some(([x, y]) => x === a && y === j) ? ' on m' : ''}">${b}</span>`).join('')}<i>→</i><span class="muted small">NULL</span></div>`; }).join('')}</div>`;
    st.innerHTML = `<div class="lf-row" style="justify-content:center;align-items:flex-start;gap:28px">${mat}${lst}</div><p class="lm-cap">左：相鄰矩陣　右：相鄰串列　藍：這一步動到的</p>`;
  },
});

/* ============ C 記憶體追蹤：變數住哪、指標指誰（基礎：f-c-array、f-c-pointer） ============
   只認 int、int*、int 陣列。變數照宣告順序從位址 1000 一格一格往下放，每格 4 位元組（指標也當 4 位元組）。 */
const CM = {
  tok(s) {
    const re = /\s*(\d+|[A-Za-z]\w*|\+\+|--|\+=|-=|[-+*/%&=\[\](){},])\s*/y, out = []; re.lastIndex = 0;
    while (re.lastIndex < s.length) { const p = re.lastIndex, m = re.exec(s); if (!m) throw new Error('看不懂：' + s.slice(p, p + 8)); out.push(m[1]); }
    return out;
  },
  parse(ts) {
    let i = 0; const pk = () => ts[i], eat = t => ts[i] === t ? (i++, true) : false, need = t => { if (!eat(t)) throw new Error(`這裡要有「${t}」：${ts.join(' ')}`); };
    const prim = () => {
      const t = ts[i++]; if (t == null) throw new Error('式子沒寫完');
      if (/^\d+$/.test(t)) return { k: 'num', v: +t };
      if (t === 'NULL') return { k: 'null' };
      if (/^[A-Za-z]\w*$/.test(t)) return { k: 'var', name: t };
      if (t === '(') { const e = add(); need(')'); return { k: 'par', e }; }
      throw new Error('看不懂「' + t + '」');
    };
    const post = () => { let e = prim(); for (;;) { if (eat('[')) { const x = add(); need(']'); e = { k: 'idx', a: e, i: x }; } else if (pk() === '++' || pk() === '--') e = { k: 'post', op: ts[i++], e }; else return e; } };
    const un = () => { if (eat('*')) return { k: 'deref', e: un() }; if (eat('&')) return { k: 'addr', e: un() }; if (eat('-')) return { k: 'neg', e: un() }; return post(); };
    const mul = () => { let e = un(); while (['*', '/', '%'].includes(pk())) { const op = ts[i++]; e = { k: 'bin', op, l: e, r: un() }; } return e; };
    const add = () => { let e = mul(); while (pk() === '+' || pk() === '-') { const op = ts[i++]; e = { k: 'bin', op, l: e, r: mul() }; } return e; };
    if (eat('int')) {
      const ds = [];
      do {
        const ptr = eat('*'), name = ts[i++]; if (!/^[A-Za-z]\w*$/.test(name || '')) throw new Error('宣告要有名字');
        let n = 0; if (eat('[')) { n = +ts[i++]; need(']'); if (!(n >= 1 && n <= 8)) throw new Error('陣列 1 到 8 格'); }
        let init = null; if (eat('=')) { if (eat('{')) { init = []; if (!eat('}')) { do init.push(add()); while (eat(',')); need('}'); } } else init = add(); }
        ds.push({ ptr, name, n, init });
      } while (eat(','));
      if (i < ts.length) throw new Error('多了「' + ts[i] + '」');
      return { k: 'decl', ds };
    }
    const l = un(); let st;
    if (eat('=')) st = { k: 'set', l, r: add() };
    else if (pk() === '+=' || pk() === '-=') { const op = ts[i++][0]; st = { k: 'set', l, r: { k: 'bin', op, l, r: add() }, op }; }
    else if (l.k === 'post') st = { k: 'expr', e: l };
    else throw new Error('這一行沒有做事：' + ts.join(' '));
    if (i < ts.length) throw new Error('多了「' + ts[i] + '」');
    return st;
  },
  src(e) {
    const s = CM.src;
    switch (e.k) {
      case 'num': return String(e.v); case 'null': return 'NULL'; case 'var': return e.name; case 'par': return `(${s(e.e)})`;
      case 'idx': return `${s(e.a)}[${s(e.i)}]`; case 'post': return s(e.e) + e.op; case 'deref': return '*' + s(e.e); case 'addr': return '&' + s(e.e); case 'neg': return '-' + s(e.e);
      case 'bin': return `${s(e.l)} ${e.op} ${s(e.r)}`;
    }
  },
};

Labs.reg({
  id: 'mem', title: 'C 記憶體：變數住哪、指標指誰', subject: 'ds', lessons: ['f-c-array', 'f-c-pointer'],
  desc: '每個變數占一格、有一個位址；陣列是連在一起的格子；指標也是一格，裡面放的是別人的位址',
  form: [{ id: 'code', label: 'C 程式（只認 int、int*、int 陣列；一行一句，或用 ; 分開）', type: 'area', rows: 6, wide: true,
    value: 'int x = 5;\nint *p = &x;\n*p = 9;\nint a[3] = {7, 3, 9};\np = a + 1;\n*(p + 1) = 0;' }],
  presets: [
    { name: '指標入門', v: { code: 'int x = 5;\nint *p = &x;\n*p = 9;\nint a[3] = {7, 3, 9};\np = a + 1;\n*(p + 1) = 0;' } },
    { name: '陣列名字就是位址', v: { code: 'int a[4] = {7, 3, 9, 4};\nint *p = a;\np++;\n*(p + 2) = 0;\nint k = p - a;' } },
    { name: '對答案：例題', v: { code: 'int a = 1, b = 2;\nint *p = &a, *q = &b;\n*p = *q;\nq = p;\n*q = 7;' } },
    { name: 'NULL：當掉', v: { code: 'int x = 3;\nint *p = NULL;\n*p = 5;' } },
    { name: '超出範圍', v: { code: 'int a[3] = {1, 2, 3};\nint b = 9;\na[3] = 0;' } },
    { name: '例題：*p = *q、q = p', kp: 'f-c-pointer', v: { code: 'int a = 1, b = 2;\nint *p = &a, *q = &b;\n*p = *q;\nq = p;\n*q = 7;' } },
  ],
  build(v) {
    const lines = String(v.code).split(/[;\n]+/).map(s => s.trim()).filter(Boolean);
    if (!lines.length || lines.length > 12) throw new Error('1 到 12 句');
    const prog = lines.map(l => CM.parse(CM.tok(l)));
    const cells = [], vars = {}, F = [], A0 = 1000;
    const at = a => cells.find(c => c.addr === a), lb = c => c ? c.label : '';
    const ptrTxt = a => a === 0 ? 'NULL' : at(a) ? `${a}（指向 \`${at(a).label}\`）` : `${a}（那裡沒有變數）`;
    let why, wr, rd, bad, crash;
    const fail = (msg, a) => { crash = msg; if (a != null) bad.push(a); throw { cm: 1 }; };
    const lv = (e, say) => {   // 回傳那一格；say：要寫進去時，順便說「沿著指標找到誰」
      if (e.k === 'par') return lv(e.e, say);
      if (e.k === 'var') { const x = vars[e.name]; if (!x) throw new Error(`\`${e.name}\` 還沒宣告`); if (x.n) throw new Error(`陣列名字 \`${e.name}\` 不能被指定`); return at(x.addr); }
      if (e.k === 'deref' || e.k === 'idx') {
        let p;
        if (e.k === 'idx') { const b = rv(e.a), k = rv(e.i); if (b.t !== 'ptr' || k.t !== 'int') throw new Error(`\`${CM.src(e)}\`：中括號前面要是陣列或指標`); p = { t: 'ptr', v: b.v + 4 * k.v, obj: b.obj }; why.push(`\`${CM.src(e)}\` 在 ${b.v} + ${LP.n(k.v)} × 4 = ${p.v}`); }
        else { p = rv(e.e); if (p.t !== 'ptr') throw new Error(`\`${CM.src(e)}\`：只有指標可以用 *`); }
        if (p.v === 0) fail(`\`${CM.src(e)}\`：指標是 NULL，什麼都沒指，程式當掉（segmentation fault）。`);
        const c = at(p.v); if (!c) fail(`\`${CM.src(e)}\`：位址 ${p.v} 不屬於任何變數，程式可能當掉。`);
        if (c.kind !== 'int') { if (p.obj && c.owner !== p.obj) fail(`超出 \`${p.obj}\` 的範圍：${p.v} 是指標 \`${c.label}\` 自己的格子，寫進去會把它弄壞。`, c.addr); throw new Error('這裡只認 int 和 int*，不認指標的指標'); }
        if (say && e.k === 'deref') why.push(`\`${CM.src(e)}\` 到 ${p.v} 找到 \`${c.label}\``);
        if (p.obj && c.owner !== p.obj) { bad.push(c.addr); why.push(`超出 \`${p.obj}\` 的範圍：${p.v} 其實是 \`${c.label}\` 的格子，C 不會擋你`); }
        return c;
      }
      throw new Error(`\`${CM.src(e)}\` 不能放在等號左邊`);
    };
    const rv = e => {
      switch (e.k) {
        case 'num': return { t: 'int', v: e.v };
        case 'null': return { t: 'ptr', v: 0 };
        case 'par': return rv(e.e);
        case 'neg': { const x = rv(e.e); if (x.t !== 'int') throw new Error('指標不能加負號'); return { t: 'int', v: -x.v }; }
        case 'var': {
          const x = vars[e.name]; if (!x) throw new Error(`\`${e.name}\` 還沒宣告`);
          if (x.n) return { t: 'ptr', v: x.addr, obj: e.name };
          const c = at(x.addr); if (c.val == null) fail(c.kind === 'ptr' ? `指標 \`${e.name}\` 還沒指向任何地方（野指標），沿著它走會走到不知道哪裡。` : `\`${e.name}\` 還沒放東西就拿來用：C 會讀到垃圾值。`, c.addr);
          return c.kind === 'ptr' ? { t: 'ptr', v: c.val, obj: c.obj } : { t: 'int', v: c.val };
        }
        case 'addr': { if (e.e.k === 'var' && vars[e.e.name] && vars[e.e.name].n) { why.push(`\`${CM.src(e)}\` = ${vars[e.e.name].addr}`); return { t: 'ptr', v: vars[e.e.name].addr, obj: e.e.name }; } const n0 = why.length, c = lv(e.e); why.splice(n0); why.push(`\`${CM.src(e)}\` = ${c.addr}（\`${c.label}\` 住的位址）`); return { t: 'ptr', v: c.addr, obj: c.owner }; }
        case 'deref': case 'idx': { const c = lv(e); if (c.val == null) fail(`\`${c.label}\` 還沒放東西就拿來用。`, c.addr); rd.push(c.addr); if (e.k === 'deref') why.push(`\`${CM.src(e)}\` 到 ${c.addr} 拿到 ${LP.n(c.val)}（就是 \`${c.label}\`）`); else why.push(`拿到 ${LP.n(c.val)}`); return { t: 'int', v: c.val }; }
        case 'post': { const c = lv(e.e, true); const o = c.val; if (o == null) fail(`\`${c.label}\` 還沒放東西。`, c.addr); c.val = o + (c.kind === 'ptr' ? 4 : 1) * (e.op === '++' ? 1 : -1); wr.push(c.addr); why.push(c.kind === 'ptr' ? `指標${e.op === '++' ? '加' : '減'} 1 就跳過一個 int：${o} → ${c.val}` : `\`${c.label}\` 從 ${LP.n(o)} 變 ${LP.n(c.val)}`); return c.kind === 'ptr' ? { t: 'ptr', v: o, obj: c.obj } : { t: 'int', v: o }; }
        case 'bin': {
          const l = rv(e.l), r = rv(e.r), op = e.op;
          if (l.t === 'int' && r.t === 'int') { if ((op === '/' || op === '%') && r.v === 0) fail('除以 0。'); const v = { '+': l.v + r.v, '-': l.v - r.v, '*': l.v * r.v, '/': Math.trunc(l.v / r.v), '%': l.v % r.v }[op]; return { t: 'int', v }; }
          if (l.t === 'ptr' && r.t === 'int' && (op === '+' || op === '-')) { const v = l.v + (op === '+' ? 4 : -4) * r.v; why.push(`\`${CM.src(e)}\` = ${l.v} ${op} ${r.v} × 4 = ${v}（加 1 跳過一個 int）`); return { t: 'ptr', v, obj: l.obj }; }
          if (l.t === 'int' && r.t === 'ptr' && op === '+') { const v = r.v + 4 * l.v; why.push(`\`${CM.src(e)}\` = ${v}`); return { t: 'ptr', v, obj: r.obj }; }
          if (l.t === 'ptr' && r.t === 'ptr' && op === '-') { const v = (l.v - r.v) / 4; why.push(`\`${CM.src(e)}\` = (${l.v} − ${r.v}) ÷ 4 = ${LP.n(v)}：中間隔幾個 int`); return { t: 'int', v }; }
          throw new Error(`\`${CM.src(e)}\`：指標不能這樣算`);
        }
      }
    };
    const put = (c, x, what) => {
      if (c.kind === 'ptr') { if (x.t !== 'ptr') throw new Error(`\`${c.label}\` 是指標，要放位址（例如 &x）`); c.val = x.v; c.obj = x.obj; }
      else { if (x.t !== 'int') throw new Error(`\`${c.label}\` 是 int，不能放位址`); c.val = x.v; }
      wr.push(c.addr); why.push(what || (c.kind === 'ptr' ? `\`${c.label}\` 存 ${ptrTxt(c.val)}` : `\`${c.label}\` 變成 ${LP.n(c.val)}`));
    };
    const snap = (k, note, ex = {}) => F.push(Object.assign({ cells: cells.map(c => Object.assign({}, c)), lines, cur: k, wr, rd, bad, note }, ex));
    wr = []; rd = []; bad = [];
    snap(-1, '記憶體是一長排有編號的格子，編號叫位址。這裡一格 4 位元組，從 1000 開始放。');
    for (let k = 0; k < prog.length; k++) {
      const s = prog[k]; why = []; wr = []; rd = []; bad = []; crash = null;
      try {
        if (s.k === 'decl') for (const d of s.ds) {
          if (vars[d.name]) throw new Error(`\`${d.name}\` 宣告了兩次`);
          const a = A0 + 4 * cells.length;
          if (cells.length + (d.n || 1) > 12) throw new Error('變數太多了（最多 12 格）');
          if (d.n) {
            if (d.ptr) throw new Error('不認指標陣列');
            vars[d.name] = { addr: a, n: d.n };
            for (let j = 0; j < d.n; j++) cells.push({ addr: a + 4 * j, label: `${d.name}[${j}]`, kind: 'int', owner: d.name, val: null });
            const init = d.init || []; if (!Array.isArray(init)) throw new Error('陣列初值要寫成 {1, 2, 3}'); if (init.length > d.n) throw new Error(`\`${d.name}\` 只有 ${d.n} 格，初值太多`);
            init.forEach((e, j) => { const x = rv(e); if (x.t !== 'int') throw new Error('陣列初值要是整數'); cells[cells.length - d.n + j].val = x.v; wr.push(a + 4 * j); });
            why.push(`\`${d.name}\` 占 ${d.n} 格連在一起：${a} 到 ${a + 4 * (d.n - 1)}，\`${d.name}[0]\` 到 \`${d.name}[${d.n - 1}]\``);
          } else {
            vars[d.name] = { addr: a }; const c = { addr: a, label: d.name, kind: d.ptr ? 'ptr' : 'int', owner: d.name, val: null }; cells.push(c);
            if (d.init) { if (Array.isArray(d.init)) throw new Error('只有陣列用大括號'); const x = rv(d.init); put(c, x, d.ptr ? `\`${d.name}\` 住在 ${a}（指標也是變數，也有位址），存 ${ptrTxt(x.v)}` : `\`${d.name}\` 住在 ${a}，放 ${LP.n(x.v)}`); }
            else { wr.push(a); why.push(`\`${d.name}\` 住在 ${a}，還沒放東西`); }
          }
        }
        else if (s.k === 'set') { const x = rv(s.r); const c = lv(s.l, !s.op); put(c, x); }
        else rv(s.e);
      } catch (err) { if (!err || !err.cm) throw err; }
      const head = `\`${lines[k]}\``;
      if (crash) { snap(k, `${head}：${why.length ? why.join('；') + '；' : ''}${crash}`, { crash: true }); return F; }
      snap(k, `${head}：${why.join('；')}。`);
    }
    const scal = Object.keys(vars).map(n => { const x = vars[n]; if (x.n) return `\`${n}\` = {${cells.filter(c => c.owner === n).map(c => c.val == null ? '?' : LP.n(c.val)).join(', ')}}`; const c = at(x.addr); return c.kind === 'ptr' ? `\`${n}\` 指向 ${c.val === 0 ? 'NULL' : at(c.val) ? `\`${at(c.val).label}\`` : c.val}` : `\`${n}\` = ${c.val == null ? '?' : LP.n(c.val)}`; });
    wr = []; rd = []; bad = [];
    snap(prog.length, `跑完了：${scal.join('，')}。`, { end: true });
    return F;
  },
  render(f, st) {
    const C = f.cells, R = 30, W = 360, H = Math.max(1, C.length) * R + 16, y0 = 8, row = a => C.findIndex(c => c.addr === a);
    let s = LP.mk('cmA');
    C.forEach((c, i) => {
      const y = y0 + i * R, cls = f.bad.includes(c.addr) ? 'bad' : f.wr.includes(c.addr) ? 'on' : f.rd.includes(c.addr) ? 'rd' : '';
      const val = c.val == null ? '?' : c.kind === 'ptr' ? (c.val === 0 ? 'NULL' : c.val) : LP.n(c.val);
      const grp = i === 0 || C[i - 1].owner !== c.owner;
      if (grp && i) s += LM.line(10, y - 2, 196, y - 2, 'cm-sep');
      s += LM.text(56, y + 19, c.label, 'cm-nm', 'end') + LM.text(110, y + 19, c.addr, 'cm-ad', 'end') + `<g class="lm-cell ${cls}"><rect x="118" y="${y + 2}" width="78" height="${R - 6}" rx="4"/></g>` + LM.text(157, y + 19, val, c.kind === 'ptr' ? 'cm-pv' : 'cm-v');
    });
    C.forEach((c, i) => {
      if (c.kind !== 'ptr' || !c.val) return; const j = row(c.val), on = f.wr.includes(c.addr) || f.rd.includes(c.val);
      const ya = y0 + i * R + R / 2 - 1;
      if (j < 0) { s += LM.text(206, ya + 5, `→ ${c.val}：外面`, 'cm-out', 'start'); return; }
      const yb = y0 + j * R + R / 2 - 1, bx = 212 + Math.min(130, 14 + Math.abs(j - i) * 12);
      s += `<path d="M198 ${ya} C ${bx} ${ya}, ${bx} ${yb}, 201 ${yb}" class="lm-ln cm-ar${on ? ' ps-on' : ''}" ${LP.me('cmA', on ? 'on' : '')}/>`;
    });
    const code = `<ol class="cm-code">${f.lines.map((l, k) => `<li class="${k === f.cur ? (f.crash ? 'bad' : 'cur') : k < f.cur || f.end ? 'done' : ''}"><code>${esc(l)};</code></li>`).join('')}</ol>`;
    st.innerHTML = `<div class="cm-wrap">${code}${LM.W(W, H, s, 'cmem')}</div><p class="lm-cap">藍：剛寫入　藍虛線：經指標讀取　紅：出錯　箭頭：指標指向誰</p>`;
  },
});

/* ============ Σ 求和看得見：等差、等比、調和（基礎：f-sum） ============ */
Labs.reg({
  id: 'sum', title: 'Σ 求和：疊起來看總共多少', subject: 'al', lessons: ['f-sum'],
  desc: '等差：兩份樓梯拼成長方形；等比 ½：每次補剩下的一半，永遠不到 2；加倍：最後一項占一半；調和：每一組都至少 ½，所以會無限大',
  form: [{ id: 'mode', label: '哪一種', type: 'select', value: 'half', options: [['arith', '等差：1 + 2 + … + n'], ['half', '等比：1 + ½ + ¼ + …'], ['dbl', '等比：1 + 2 + 4 + …'], ['harm', '調和：1 + ½ + ⅓ + …']] }, { id: 'n', label: '加幾項（2 到 16）', type: 'number', value: '7', size: 3 }],
  presets: [{ name: '等比：一半一半', v: { mode: 'half', n: '7' } }, { name: '等差', v: { mode: 'arith', n: '6' } }, { name: '等比：一直加倍', v: { mode: 'dbl', n: '6' } }, { name: '調和', v: { mode: 'harm', n: '16' } }, { name: '例題：1 + ½ + ¼ + …', kp: 'f-sum', v: { mode: 'half', n: '7' } }],
  build(v) {
    const n = Math.floor(+v.n), mode = v.mode, F = [];
    if (!(n >= 2 && n <= 16)) throw new Error('項數請輸入 2 到 16');
    const fr = k => k === 1 ? '1' : `1/${k}`, r3 = x => (Math.round(x * 1000) / 1000).toString();
    if (mode === 'arith') {
      const m = Math.min(n, 10); if (m < n) throw new Error('等差最多 10 項（畫得下）');
      F.push({ mode, n, k: 0, note: `1 + 2 + … + ${n}：第 i 行疊 i 格，總共幾格？` });
      for (let k = 1; k <= n; k++) F.push({ mode, n, k, note: `第 ${k} 行疊 ${k} 格，到目前 ${k * (k + 1) / 2} 格。` });
      F.push({ mode, n, k: n, copy: true, note: `把同樣的樓梯倒過來疊在上面（虛線）：每一行都變成 ${n + 1} 格。` });
      F.push({ mode, n, k: n, copy: true, end: true, note: `拼成 ${n} × ${n + 1} = ${n * (n + 1)} 格的長方形，原來的樓梯是一半：${n} × ${n + 1} ÷ 2 = ${n * (n + 1) / 2}。` });
    } else if (mode === 'half') {
      F.push({ mode, n, k: 0, note: '一個 2 × 1 的長方形，面積是 2。一塊一塊放：1、½、¼……' });
      for (let k = 1; k <= n; k++) { const s = 2 - 2 ** (1 - k); const q = k === 1 ? '1' : `1/${2 ** (k - 1)}`; F.push({ mode, n, k, note: `放 ${q}：剛好是剩下空位的一半。總和 ${r3(s)}，還差 ${q}。` }); }
      F.push({ mode, n, k: n, end: true, note: `每次只補剩下的一半，空位永遠留一半：加再多項都不到 2；加到無限多項剛好是 2 = 1 ÷ (1 − ½)。` });
    } else if (mode === 'dbl') {
      if (n > 8) throw new Error('加倍最多 8 項（畫得下）');
      F.push({ mode, n, k: 0, note: `1 + 2 + 4 + … + ${2 ** (n - 1)}：每一項是前一項的 2 倍。` });
      for (let k = 1; k <= n; k++) F.push({ mode, n, k, note: `加上 ${2 ** (k - 1)}，總和 ${2 ** k - 1} = 2^${k} − 1。` });
      F.push({ mode, n, k: n, end: true, note: `最後一項 ${2 ** (n - 1)}，前面全部加起來 ${2 ** (n - 1) - 1}：只比它少 1。最後一項就占了一半，總和 ${2 ** n - 1} = 2^${n} − 1。` });
    } else {
      F.push({ mode, n, k: 0, note: `1 + 1/2 + 1/3 + … + 1/${n}：每一項越來越小。` });
      let s = 0;
      for (let k = 1; k <= n; k++) { s += 1 / k; F.push({ mode, n, k, note: `加上 ${fr(k)}，總和 ${r3(s)}。` }); }
      const G = []; for (let a = 2; a < n; a *= 2) G.push([a + 1, Math.min(2 * a, n)]);
      G.filter(([a, b]) => b === 2 * (a - 1)).forEach(([a, b], i) => F.push({ mode, n, k: n, grp: [a, b], note: `分一組：1/${a} 到 1/${b} 共 ${b - a + 1} 項，每項都 ≥ 1/${b}，加起來 ≥ ${b - a + 1}/${b} = 1/2。` }));
      F.push({ mode, n, k: n, end: true, note: `每一組都至少 1/2，組可以一直分下去，所以加到無限多項會變無限大。只是很慢：總和 ${r3(s)}，大約是 ln ${n} + 0.577 = ${r3(Math.log(n) + 0.5772)}。` });
    }
    return F;
  },
  render(f, st) {
    const W = 360; let s = '', H = 200, cap = '';
    if (f.mode === 'arith') {
      const n = f.n, c = Math.min(28, Math.floor(300 / (n + 1))), x0 = (W - n * c) / 2, base = 14 + (n + 1) * c; H = base + 26;
      for (let i = 1; i <= f.k; i++) {
        for (let j = 1; j <= i; j++) s += `<g class="lm-cell ${f.end ? 'on mid' : i === f.k && !f.copy ? 'on' : ''}"><rect x="${x0 + (i - 1) * c + 1}" y="${base - j * c + 1}" width="${c - 2}" height="${c - 2}" rx="3"/></g>`;
        if (f.copy) for (let j = i + 1; j <= n + 1; j++) s += `<g class="lm-cell sum-cp"><rect x="${x0 + (i - 1) * c + 1}" y="${base - j * c + 1}" width="${c - 2}" height="${c - 2}" rx="3"/></g>`;
        s += LM.text(x0 + (i - 0.5) * c, base + 17, i, 'am');
      }
      cap = '實心：1 + 2 + … + n　虛線：倒過來的另一份　綠：答案（長方形的一半）';
    } else if (f.mode === 'half') {
      const U = 160, x0 = 20, y0 = 16, h = 80; H = y0 + h + 34;
      s += `<rect x="${x0}" y="${y0}" width="${2 * U}" height="${h}" class="sum-frame"/>`;
      let x = x0;
      for (let k = 1; k <= f.k; k++) { const w = U * 2 ** (1 - k); s += `<g class="lm-cell ${f.end ? 'on mid' : k === f.k ? 'on' : ''}"><rect x="${x + 1}" y="${y0 + 1}" width="${Math.max(0.5, w - 2)}" height="${h - 2}" rx="2"/></g>`; if (w >= 22) s += LM.text(x + w / 2, y0 + h / 2 + 5, k === 1 ? '1' : `1/${2 ** (k - 1)}`, 'am'); x += w; }
      s += LM.text(x0, y0 + h + 20, '0', 'am', 'start') + LM.text(x0 + U, y0 + h + 20, '1', 'am') + LM.text(x0 + 2 * U, y0 + h + 20, '2', 'am', 'end');
      cap = '框：面積 2　藍：這一次放的　綠：全部加起來（永遠留一點空）';
    } else if (f.mode === 'dbl') {
      const n = f.n, bw = Math.min(40, Math.floor(320 / n)), x0 = (W - n * bw) / 2, top = 14, hh = 150, base = top + hh, unit = hh / 2 ** (n - 1); H = base + 26;
      for (let k = 1; k <= f.k; k++) { const v = 2 ** (k - 1), bh = Math.max(1, v * unit); s += `<g class="lm-cell ${f.end ? (k === n ? 'on' : 'on mid') : k === f.k ? 'on' : ''}"><rect x="${x0 + (k - 1) * bw + 2}" y="${base - bh}" width="${bw - 4}" height="${bh}" rx="2"/></g>` + LM.text(x0 + (k - 0.5) * bw, base + 17, v, 'am'); }
      cap = f.end ? '藍：最後一項　綠：前面全部（只比它少 1）' : '藍：這一次加的';
    } else {
      const n = f.n, bw = Math.floor(320 / n), x0 = (W - n * bw) / 2, top = 14, hh = 140, base = top + hh; H = base + 26;
      for (let k = 1; k <= f.k; k++) {
        const bh = hh / k, g = f.grp && k >= f.grp[0] && k <= f.grp[1];
        s += `<g class="lm-cell ${g ? 'on' : f.end ? 'on mid' : !f.grp && k === f.k ? 'on' : ''}"><rect x="${x0 + (k - 1) * bw + 1}" y="${base - bh}" width="${bw - 2}" height="${bh}" rx="2"/></g>`;
        if (bw >= 40 || (k & (k - 1)) === 0 || k === n) s += LM.text(x0 + (k - 0.5) * bw, base + 17, k === 1 ? '1' : `1/${k}`, 'am');   // 窄的時候只標 1、1/2、1/4、1/8…：剛好是分組的邊界
      }
      if (f.grp) s += LM.line(x0 + (f.grp[0] - 1) * bw, base - hh / f.grp[1], x0 + f.grp[1] * bw, base - hh / f.grp[1], 'sum-min');
      cap = f.grp ? '藍：這一組　橫線：這組最小的一項（每項都比它高）' : '每根長條的高度是 1/k';
    }
    st.innerHTML = LM.W(W, H, s, 'sumv') + `<p class="lm-cap">${cap}</p>`;
  },
});

/* ============ mod 時鐘：繞圈走，停在哪格就是餘數（基礎：f-mod） ============ */
Labs.reg({
  id: 'modclock', title: 'mod 時鐘：繞圈走，停在哪格就是餘數', subject: 'dm', lessons: ['f-mod'],
  desc: 'x mod n：從 0 出發走 x 步（負數往回走），n 格繞一圈；停下來的格子就是餘數，永遠在 0 到 n − 1',
  form: [{ id: 'n', label: '幾格（n，2 到 24）', type: 'number', value: '12', size: 3 }, { id: 'xs', label: '要放的數（可以是負數）', value: '15 27 -3', size: 24 }],
  presets: [{ name: '時鐘', v: { n: '12', xs: '15 27 -3' } }, { name: '負數', v: { n: '5', xs: '-3 -7 8 13' } }, { name: '雜湊 7 格（對答案）', v: { n: '7', xs: '15 22 40 8' } }, { name: '例題：15、22、40、8', kp: 'f-mod', v: { n: '7', xs: '15 22 40 8' } }],
  build(v) {
    const n = Math.floor(+v.n), xs = String(v.xs).trim().split(/[\s,，]+/).filter(Boolean).map(t => { const x = Number(t.replace('−', '-')); if (!Number.isInteger(x) || Math.abs(x) > 999) throw new Error('數字要是 −999 到 999 的整數：' + t); return x; });
    if (!(n >= 2 && n <= 24)) throw new Error('格數請輸入 2 到 24'); if (!xs.length || xs.length > 10) throw new Error('放 1 到 10 個數');
    const slots = [...Array(n)].map(() => []), F = [];
    F.push({ n, slots: slots.map(s => s.slice()), note: `${n} 格排成一圈，編號 0 到 ${n - 1}。走到 ${n - 1} 再走一步就回到 0。` });
    xs.forEach(x => {
      const r = ((x % n) + n) % n, q = (x - r) / n, hit = slots[r].slice(); slots[r].push(x);
      const how = x >= 0 ? `從 0 往前走 ${x} 步${q ? `，繞了 ${q} 圈` : ''}，停在 ${r}` : `從 0 往回走 ${-x} 步，停在 ${r}`;
      F.push({ n, slots: slots.map(s => s.slice()), x, r, q, hit: hit.length > 0, note: `${LP.n(x)} = ${LP.n(q)} × ${n} + ${r}：${how}。所以 ${LP.n(x)} mod ${n} = ${r}。${hit.length ? `第 ${r} 格已經有 ${hit.map(LP.n).join('、')}：撞在一起。` : ''}` });
    });
    const used = slots.map((s, i) => [i, s]).filter(([, s]) => s.length), clash = used.filter(([, s]) => s.length > 1);
    F.push({ n, slots, end: true, note: `${used.map(([i, s]) => `第 ${i} 格：${s.map(LP.n).join('、')}`).join('；')}。${clash.length ? `撞在一起的：${clash.map(([i, s]) => s.map(LP.n).join('、')).join('；')}（它們除以 ${n} 的餘數一樣）。` : '沒有撞在一起的。'}` });
    return F;
  },
  render(f, st) {
    const n = f.n, cx = 180, cy = 168, R = 92, ang = k => (-90 + 360 * k / n) * Math.PI / 180, P = (k, rr) => [cx + rr * Math.cos(ang(k)), cy + rr * Math.sin(ang(k))];
    let s = LP.mk('mcA');
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" class="mc-ring"/>`;
    if (f.x != null && f.r !== 0) {   // 從 0 走到 r 的弧：正數順時針、負數逆時針
      const rr = R - 24, cw = f.x >= 0, [x1, y1] = P(0, rr), [x2, y2] = P(f.r, rr), span = cw ? f.r / n : (n - f.r) / n;
      s += `<path d="M${x1} ${y1} A ${rr} ${rr} 0 ${span > 0.5 ? 1 : 0} ${cw ? 1 : 0} ${x2} ${y2}" class="lm-ln mc-arc" ${LP.me('mcA', 'on')}/>`;
    }
    for (let k = 0; k < n; k++) {
      const [x, y] = P(k, R), on = f.x != null && k === f.r, cls = on ? (f.hit ? 'bad' : 'on') : f.end && f.slots[k].length > 1 ? 'bad' : f.slots[k].length ? 'on mid' : '';
      s += `<g class="lm-cell ${cls}"><circle cx="${x}" cy="${y}" r="${n > 16 ? 11 : 14}"/></g>` + LM.text(x, y + 5, k, 'am');
      const its = f.slots[k], show = its.slice(0, 3);
      show.forEach((v, j) => { const [ix, iy] = P(k, R + 30 + j * 19); s += LM.text(ix, iy + 5, LP.n(v), on && j === its.length - 1 ? 'mc-new' : 'mc-it'); });
      if (its.length > 3) { const [ix, iy] = P(k, R + 30 + 3 * 19); s += LM.text(ix, iy + 5, `+${its.length - 3}`, 'mc-it'); }
    }
    if (f.x != null) s += LM.text(cx, cy - 4, `${LP.n(f.x)} mod ${n} = ${f.r}`, 'mc-c') + LM.text(cx, cy + 16, f.x < 0 ? `往回 ${-f.x} 步` : f.q ? `繞 ${f.q} 圈再走 ${f.r} 步` : `走 ${f.r} 步`, 'mc-s');
    st.innerHTML = LM.W(360, 336, s, 'mclock') + `<p class="lm-cap">藍：這次停的格子　綠：放了東西的格子　紅：撞在一起（餘數一樣）　箭頭：從 0 走過去的方向</p>`;
  },
});

/* ============ 擲骰子：期望值就是做很多次的平均（基礎：f-prob） ============
   用固定種子的亂數，所以每次重播看到的都一樣；換種子就換一批。 */
Labs.reg({
  id: 'dice', title: '擲骰子：做很多次，平均會停在期望值', subject: 'al', lessons: ['f-prob'],
  desc: '期望值＝做很多次的平均。前幾次會亂跳，次數越多越靠近 3.5；每次成功機率 p，平均要試 1/p 次',
  form: [{ id: 'mode', label: '做什麼', type: 'select', value: 'avg', options: [['avg', '一直擲，看平均點數'], ['six', '丟到 6 為止，看要幾次']] }, { id: 'seed', label: '亂數種子（換一個數就換一批）', type: 'number', value: '2024', size: 6 }],
  presets: [{ name: '擲骰子取平均', v: { mode: 'avg', seed: '2024' } }, { name: '丟到 6 為止', v: { mode: 'six', seed: '2024' } }, { name: '換一批', v: { mode: 'avg', seed: '29' } }],
  build(v) {
    let a = (Math.floor(+v.seed) || 1) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const die = () => 1 + Math.floor(rnd() * 6), r2 = x => (Math.round(x * 100) / 100).toString(), F = [];
    if (v.mode === 'six') {
      const runs = []; for (let i = 0; i < 1000; i++) { const r = []; let x; do { x = die(); r.push(x); } while (x !== 6 && r.length < 60); runs.push(r); }
      const avgs = []; let s = 0; runs.forEach((r, i) => { s += r.length; avgs.push(s / (i + 1)); });
      F.push({ mode: 'six', k: 0, runs, avgs, note: '一直擲，擲到 6 就停，記下這一輪擲了幾次。每次擲出 6 的機率 1/6。' });
      [1, 2, 3, 4, 5, 10, 20, 50, 100, 300, 1000].forEach(k => { const r = runs[k - 1]; F.push({ mode: 'six', k, runs, avgs, note: k <= 5 ? `第 ${k} 輪：${r.join('、')}，這一輪擲了 ${r.length} 次。到目前平均 ${r2(avgs[k - 1])} 次。` : `做了 ${k} 輪，平均每輪擲 ${r2(avgs[k - 1])} 次。` }); });
      const mx = Math.max(...runs.map(r => r.length));
      F.push({ mode: 'six', k: 1000, runs, avgs, end: true, note: `有的一次就中，最久的一輪擲了 ${mx} 次；但平均停在 6 附近：成功機率 p = 1/6，平均要試 1/p = 6 次。` });
    } else {
      const R = []; for (let i = 0; i < 1000; i++) R.push(die());
      const avgs = []; let s = 0; R.forEach((x, i) => { s += x; avgs.push(s / (i + 1)); });
      F.push({ mode: 'avg', k: 0, R, avgs, note: '公平的骰子，每一面機率 1/6。期望值 = (1 + 2 + … + 6) ÷ 6 = 3.5。真的擲擲看。' });
      [1, 2, 3, 4, 5, 6, 10, 20, 50, 100, 300, 1000].forEach(k => F.push({ mode: 'avg', k, R, avgs, note: k <= 6 ? `第 ${k} 次擲出 ${R[k - 1]}。到目前平均 ${r2(avgs[k - 1])}。` : `擲了 ${k} 次，平均 ${r2(avgs[k - 1])}，離 3.5 差 ${r2(Math.abs(+r2(avgs[k - 1]) - 3.5))}。` }));
      F.push({ mode: 'avg', k: 1000, R, avgs, end: true, note: `前幾次平均亂跳，擲越多次越貼近 3.5：期望值就是「做很多次的平均」。但沒有哪一次會擲出 3.5。` });
    }
    return F;
  },
  render(f, st) {
    const six = f.mode === 'six', EV = six ? 6 : 3.5, k = f.k, W = 360;
    // 上：次數分布（長條）；下：平均隨次數的變化（折線，橫軸用對數：前幾次看得清楚）
    const cnt = six ? [...Array(13)].map(() => 0) : [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < k; i++) { if (six) cnt[Math.min(12, f.runs[i].length - 1)]++; else cnt[f.R[i] - 1]++; }
    const mxc = Math.max(1, ...cnt), bw = six ? 24 : 44, bx0 = (W - cnt.length * bw) / 2, bt = 18, bh = 84;
    const cur = k ? (six ? Math.min(12, f.runs[k - 1].length - 1) : f.R[k - 1] - 1) : -1;
    let s = '';
    cnt.forEach((c, i) => {
      const h = c / mxc * bh; s += `<g class="lm-cell ${i === cur && !f.end ? 'on' : c ? 'on mid' : ''}"><rect x="${bx0 + i * bw + 3}" y="${bt + bh - h}" width="${bw - 6}" height="${Math.max(h, 0.5)}" rx="2"/></g>`;
      s += LM.text(bx0 + (i + 0.5) * bw, bt + bh + 15, six ? (i === 12 ? '13+' : i + 1) : i + 1, 'am');
      if (c && (!six || bw >= 22)) s += LM.text(bx0 + (i + 0.5) * bw, bt + bh - h - 4, c, 'dc-n');
    });
    const gy = bt + bh + 34, gh = 96, gx0 = 34, gw = W - gx0 - 32, lo = six ? 0 : 1, hi = six ? 14 : 6, Y = val => gy + gh - (Math.max(lo, Math.min(hi, val)) - lo) / (hi - lo) * gh, X = i => gx0 + Math.log10(i) / 3 * gw;
    s += LM.line(gx0, gy, gx0, gy + gh, 'axis') + LM.line(gx0, gy + gh, gx0 + gw, gy + gh, 'axis');
    [1, 10, 100, 1000].forEach(i => s += LM.text(X(i), gy + gh + 14, i, 'am'));
    s += `<line x1="${gx0}" y1="${Y(EV)}" x2="${gx0 + gw}" y2="${Y(EV)}" class="lm-ln dc-ev"/>` + LM.text(gx0 - 4, Y(EV) + 4, EV, 'dc-evt', 'end');
    if (k) {
      let d = ''; const step = Math.max(1, Math.floor(k / 240));
      for (let i = 1; i <= k; i += (i < 30 ? 1 : step)) d += (d ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(f.avgs[i - 1]).toFixed(1);
      d += 'L' + X(k).toFixed(1) + ' ' + Y(f.avgs[k - 1]).toFixed(1);
      s += `<path d="${d}" class="lm-ln dc-line"/><circle cx="${X(k)}" cy="${Y(f.avgs[k - 1])}" r="4" class="dc-dot"/>`;
    }
    let chips = '';
    if (six && k && k <= 5) chips = `<div class="lf-row" style="justify-content:center;flex-wrap:wrap">${f.runs[k - 1].map((x, j, r) => `<span class="lm-bit${j === r.length - 1 ? ' on mid' : ''}">${x}</span>`).join('')}</div>`;
    st.innerHTML = chips + LM.W(W, gy + gh + 22, s, 'dice') + `<p class="lm-cap">長條：${six ? '擲了幾次才中（1 到 13+）的輪數' : '每一面（1 到 6 點）出現幾次'}，藍＝這一次　折線：到目前的平均（橫軸 1、10、100、1000 次）　虛線：期望值 ${EV}</p>`;
  },
});

/* ============ 矩陣乘法：左邊的列 × 上面的行（基礎：f-vec） ============
   排法：B 放在答案的正上方、A 放在答案的左邊，第 i 列、第 j 行剛好對齊答案的 (i, j)。 */
Labs.reg({
  id: 'matmul', title: '矩陣乘法：左邊的列和上面的行做內積', subject: 'la', lessons: ['f-vec'],
  desc: '答案的第 i 列第 j 行 ＝ A 的第 i 列和 B 的第 j 行做內積。m × n 乘 n × p，中間要一樣，答案 m × p',
  form: [{ id: 'a', label: 'A（列用 ; 分開）', value: '1 2; 3 4', size: 16 }, { id: 'b', label: 'B（列用 ; 分開）', value: '5; 6', size: 16 }],
  presets: [{ name: '矩陣乘向量', v: { a: '1 2; 3 4', b: '5; 6' } }, { name: '剛剛的填空', v: { a: '1 0; 2 1', b: '3 1; 0 2' } }, { name: '換順序（對答案）', v: { a: '1 2; 0 1', b: '1 0; 3 1' } }, { name: '不能乘', v: { a: '1 2 3; 4 5 6', b: '1 2 3; 4 5 6' } }],
  build(v) {
    const M = (t, nm) => { const R = String(t).trim().split(/\s*;\s*/).filter(Boolean).map(r => nums(r)); if (!R.length || R.length > 4 || R.some(r => r.length !== R[0].length) || R[0].length > 4 || !R[0].length) throw new Error(`${nm} 每一列要一樣長，最多 4 × 4`); return R; };
    const A = M(v.a, 'A'), B = M(v.b, 'B'), m = A.length, n = A[0].length, n2 = B.length, p = B[0].length, F = [], N = LP.n;
    const mul = (X, Y) => X.map(r => Y[0].map((_, j) => r.reduce((s, x, k) => s + x * Y[k][j], 0)));
    const sh = `(${m} × ${n})(${n2} × ${p})`;
    if (n !== n2) { F.push({ A, B, C: null, bad: true, note: `A 是 ${m} × ${n}、B 是 ${n2} × ${p}：${sh} 中間 ${n} 和 ${n2} 不一樣，A 的一列有 ${n} 個數、B 的一行有 ${n2} 個數，配不起來，不能乘。` }); return F; }
    const C = mul(A, B), done = [];
    F.push({ A, B, C, done: [], note: `${sh}：中間都是 ${n}，可以乘；答案是外面兩個 ${m} × ${p}。` });
    for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) {
      const terms = A[i].map((x, k) => `${N(x)} × ${N(B[k][j])}`).join(' + ');
      F.push({ A, B, C, done: done.slice(), ci: i, cj: j, note: `第 ${i + 1} 列第 ${j + 1} 行：A 的第 ${i + 1} 列 (${A[i].map(N).join(', ')}) 和 B 的第 ${j + 1} 行 (${B.map(r => N(r[j])).join(', ')}) 做內積：${terms} = ${N(C[i][j])}。` });
      done.push([i, j]);
    }
    let tail;
    if (p !== m) tail = `反過來 BA 是 (${n2} × ${p})(${m} × ${n})，中間 ${p} 和 ${m} 不一樣，根本不能乘。`;
    else { const D = mul(B, A), same = JSON.stringify(D) === JSON.stringify(C); tail = `反過來算 BA：${D.map(r => `(${r.map(N).join(', ')})`).join('、')}${D.length === C.length && D[0].length === C[0].length ? (same ? '，這次剛好一樣。' : '，跟 AB 不一樣：矩陣乘法不能交換。') : `，大小都不一樣（${D.length} × ${D[0].length}）。`}`; }
    F.push({ A, B, C, done, end: true, note: `AB = ${p === 1 ? `(${C.map(r => N(r[0])).join(', ')})（直著寫的向量）` : `${C.map(r => `(${r.map(N).join(', ')})`).join('、')}（一列一列寫）`}。${tail}` });
    return F;
  },
  render(f, st) {
    const c = 36, A = f.A, B = f.B, m = A.length, n = A[0].length, n2 = B.length, p = B[0].length, gap = 22;
    const ax = 26, by = 22, cx = ax + n * c + gap, cy = by + n2 * c + gap, W = cx + p * c + 14, H = cy + m * c + 12, N = LP.n;
    const cell = (x, y, t, cls) => `<g class="lm-cell ${cls}"><rect x="${x + 2}" y="${y + 2}" width="${c - 4}" height="${c - 4}" rx="4"/></g>` + LM.text(x + c / 2, y + c / 2 + 5, t, 'mm-v');
    let s = '';
    A.forEach((r, i) => r.forEach((x, k) => s += cell(ax + k * c, cy + i * c, N(x), f.bad ? 'bad' : i === f.ci ? 'on' : '')));
    B.forEach((r, k) => r.forEach((x, j) => s += cell(cx + j * c, by + k * c, N(x), f.bad ? 'bad' : j === f.cj ? 'on' : '')));
    if (f.C) f.C.forEach((r, i) => r.forEach((x, j) => { const cur = i === f.ci && j === f.cj, dn = f.end || f.done.some(([a, b]) => a === i && b === j); s += cell(cx + j * c, cy + i * c, cur || dn ? N(x) : '', cur ? 'on' : dn ? 'on mid' : 'mm-empty'); }));
    s += LM.text(ax - 8, cy + m * c / 2 + 5, 'A', 'mm-n', 'end') + LM.text(cx + p * c / 2, by - 8, 'B', 'mm-n') + LM.text(ax + n * c / 2, cy - 8, `${m} × ${n}`, 'am') + LM.text(cx - 8, by + n2 * c / 2 + 5, `${n2} × ${p}`, 'am', 'end');
    if (f.ci != null) s += LM.line(ax + n * c + 2, cy + (f.ci + 0.5) * c, cx - 2, cy + (f.ci + 0.5) * c, 'mm-g') + LM.line(cx + (f.cj + 0.5) * c, by + n2 * c + 2, cx + (f.cj + 0.5) * c, cy - 2, 'mm-g');
    st.innerHTML = LM.W(W, H, s, 'matmul') + `<p class="lm-cap">左下 A、上面 B、右下答案 AB　藍：這一格用到的列和行　綠：算好的格子${f.bad ? '　紅：大小對不上' : ''}</p>`;
  },
});

/* ============ 函數：每個輸入剛好一個輸出；一對一、映成（基礎 f-set、離散 dm-relations#5） ============ */
Labs.reg({
  id: 'func', title: '函數：箭頭從 A 射到 B', subject: 'dm', lessons: ['f-set', 'dm-relations'],
  desc: '函數：A 的每個元素剛好射出一支箭。一對一：B 沒有誰被射兩次。映成：B 每個都被射到。兩個都有＝雙射，箭頭反過來還是函數',
  form: [{ id: 'mode', label: '做什麼', type: 'select', value: 'check', options: [['check', '檢查這個對應'], ['count', '列出所有函數來數']] },
    { id: 'a', label: 'A 的元素', value: '甲 乙 丙', size: 14 }, { id: 'b', label: 'B 的元素', value: '1 2 3 4', size: 14 },
    { id: 'f', label: '箭頭（甲>2 表示 甲 對到 2；「數」的時候不用）', value: '甲>2 乙>4 丙>1', wide: true }],
  presets: [{ name: '學號', v: { mode: 'check', a: '甲 乙 丙', b: '1 2 3 4', f: '甲>2 乙>4 丙>1' } }, { name: 'x²', v: { mode: 'check', a: '-2 -1 0 1 2', b: '0 1 2 3 4', f: '-2>4 -1>1 0>0 1>1 2>4' } },
    { name: '不是函數', v: { mode: 'check', a: 'a b c', b: '1 2', f: 'a>1 a>2 b>2' } }, { name: '雙射', v: { mode: 'check', a: 'a b c', b: '1 2 3', f: 'a>2 b>3 c>1' } },
    { name: '數一對一（剛剛的填空）', v: { mode: 'count', a: 'a b', b: '1 2 3' } }, { name: '數映成（對答案）', v: { mode: 'count', a: 'a b c d', b: '1 2 3' } }, { name: '例題：4 元素到 3 元素', kp: 'dm-relations#5', v: { mode: 'count', a: 'a b c d', b: '1 2 3' } }],
  build(v) {
    const T = t => String(t).trim().split(/[\s,，]+/).filter(Boolean).map(x => x.replace(/^-/, '−'));   // 負號一律用正式的減號
    const A = T(v.a), B = T(v.b), F = [];
    if (!A.length || !B.length || A.length > 6 || B.length > 6) throw new Error('A、B 各 1 到 6 個元素');
    if (new Set(A).size < A.length || new Set(B).size < B.length) throw new Error('集合裡不要有重複的元素');
    if (v.mode === 'count') {
      const m = A.length, n = B.length; if (n ** m > 256) throw new Error('函數太多了：|B|^|A| 最多 256 個');
      const all = []; for (let c = 0; c < n ** m; c++) { const r = []; let x = c; for (let i = 0; i < m; i++) { r.unshift(x % n); x = Math.floor(x / n); } all.push(r); }
      const inj = r => new Set(r).size === r.length, sur = r => new Set(r).size === n;
      const base = { mode: 'count', A, B, all }, ni = all.filter(inj).length, ns = all.filter(sur).length;
      F.push(Object.assign({ k: 0, note: `A 有 ${m} 個元素，每個都可以射到 B 的 ${n} 個裡任一個：全部 ${n}^${m} = ${all.length} 個函數。每一格寫的是 ${A.map(a => `f(${a})`).join('、')}。` }, base));
      F.push(Object.assign({ k: 1, note: m > n ? `一對一：${m} 個輸入要射到不同的地方，但 B 只有 ${n} 個：一個都沒有（鴿籠原理）。` : `一對一（同一格裡數字都不一樣）：${ni} 個 = ${[...Array(m)].map((_, i) => n - i).join(' × ')}。` }, base));
      const ie = [...Array(n + 1)].map((_, k) => { let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1); return { k, c, t: c * (n - k) ** m }; });
      F.push(Object.assign({ k: 2, note: m < n ? `映成：只有 ${m} 支箭，射不滿 B 的 ${n} 個：一個都沒有。` : `映成（B 每個都出現）：${ns} 個。排容：${ie.filter(x => x.k < n).map(x => `${x.k ? (x.k % 2 ? ' − ' : ' + ') : ''}${x.c > 1 ? `${x.c}·` : ''}${n - x.k}^${m}`).join('')} = ${ns}。` }, base));
      if (m === n) F.push(Object.assign({ k: 3, end: true, note: `兩個都有（雙射）：${ni} 個 = ${n}!。A、B 一樣大時，一對一和映成會一起成立。` }, base));
      else F.push(Object.assign({ k: 3, end: true, note: `${m < n ? '一對一' : '映成'} ${m < n ? ni : ns} 個，雙射 0 個：A、B 不一樣大，不可能一一對應。` }, base));
      return F;
    }
    const E = T(v.f).map(t => { const p = t.split(/>|→/).map(x => x.replace(/^-/, '−')); if (p.length !== 2) throw new Error('箭頭寫成 甲>2：' + t); if (!A.includes(p[0])) throw new Error(`${p[0]} 不在 A 裡`); if (!B.includes(p[1])) throw new Error(`${p[1]} 不在 B 裡`); return p; });
    const base = { mode: 'check', A, B, E }, badA = [], badE = [];
    F.push(Object.assign({ note: `A 有 ${A.length} 個、B 有 ${B.length} 個，箭頭 a → b 表示 a 對到 b。先檢查是不是函數：A 的每個元素都要剛好射出一支箭。` }, base));
    A.forEach(a => {
      const out = E.map((e, i) => e[0] === a ? i : -1).filter(i => i >= 0);
      if (out.length !== 1) { badA.push(a); out.forEach(i => badE.push(i)); }
      F.push(Object.assign({ ca: a, ce: out, badA: badA.slice(), badE: badE.slice(), note: out.length === 1 ? `${a} → ${E[out[0]][1]}：剛好一支箭。` : out.length ? `${a} 射出 ${out.length} 支箭（${out.map(i => E[i][1]).join('、')}）：一個輸入有兩個輸出，不是函數。` : `${a} 沒有射出箭：有輸入沒有輸出，不是函數。` }, base));
    });
    if (badA.length) { F.push(Object.assign({ end: true, badA, badE, note: `不是函數（${badA.join('、')} 出問題）。函數要求 A 的每一個都剛好一支箭；B 那邊怎樣都沒關係。` }, base)); return F; }
    const inc = b => E.map((e, i) => e[1] === b ? i : -1).filter(i => i >= 0), dup = B.filter(b => inc(b).length > 1), miss = B.filter(b => !inc(b).length);
    F.push(Object.assign({ dupB: dup, dupE: dup.flatMap(inc), note: dup.length ? `是函數。一對一嗎？${dup.map(b => `${b} 被 ${inc(b).map(i => E[i][0]).join('、')} 射到`).join('；')}：兩個不同的輸入撞在一起，不是一對一。` : '是函數。一對一嗎？B 裡沒有誰被射兩次：一對一。' }, base));
    F.push(Object.assign({ dupB: dup, dupE: dup.flatMap(inc), missB: miss, note: miss.length ? `映成嗎？${miss.join('、')} 沒人射到：不是映成。` : '映成嗎？B 每個都被射到：映成。' }, base));
    const inj = !dup.length, sur = !miss.length;
    F.push(Object.assign({ end: true, dupB: dup, dupE: dup.flatMap(inc), missB: miss, bij: inj && sur, note: inj && sur ? '一對一又映成：雙射。把箭頭全部反過來，B 的每個也剛好射出一支箭，就是反函數。' : `函數，${inj ? '一對一' : '不是一對一'}、${sur ? '映成' : '不是映成'}。${inj ? '' : '撞在一起的，反過來就不知道要回哪一個；'}${sur ? '' : '沒人射到的，反過來沒有箭可以射；'}所以沒有反函數。` }, base));
    return F;
  },
  render(f, st) {
    if (f.mode === 'count') {
      const n = f.B.length, inj = r => new Set(r).size === r.length, sur = r => new Set(r).size === n;
      const chips = f.all.map(r => { const i = inj(r), s = sur(r), on = f.k === 1 ? i : f.k === 2 ? s : f.k === 3 ? i && s : false; return `<span class="lm-bit fn-c${on ? (f.k === 1 ? ' on m' : ' on mid') : f.k ? ' fn-off' : ''}">${r.map(x => esc(f.B[x])).join('')}</span>`; }).join('');
      st.innerHTML = `<div class="fn-all">${chips}</div><p class="lm-cap">每一格是一個函數：依序寫 ${f.A.map(a => `f(${esc(a)})`).join('、')}　${f.k === 1 ? '藍：一對一' : f.k === 2 ? '綠：映成' : f.k === 3 ? '綠：雙射' : ''}　淡：不算</p>`;
      return;
    }
    const A = f.A, B = f.B, E = f.E, R = 17, H = Math.max(A.length, B.length) * 46 + 20, ya = i => (H - A.length * 46) / 2 + 23 + i * 46, yb = i => (H - B.length * 46) / 2 + 23 + i * 46, XA = 90, XB = 270;
    let s = LP.mk('fnA');
    E.forEach(([a, b], i) => {
      const y1 = ya(A.indexOf(a)), y2 = yb(B.indexOf(b)), dx = XB - XA, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const cls = (f.badE || []).includes(i) ? 'bad' : (f.ce || []).includes(i) ? 'ps-on' : (f.dupE || []).includes(i) ? 'bad' : f.bij ? 'good' : '';
      s += `<line class="lm-ln ${cls}" x1="${XA + ux * (R + 2)}" y1="${y1 + uy * (R + 2)}" x2="${XB - ux * (R + 4)}" y2="${y2 - uy * (R + 4)}" ${LP.me('fnA', cls)}/>`;
    });
    A.forEach((a, i) => { const c = (f.badA || []).includes(a) ? 'bad' : a === f.ca ? 'on' : ''; s += `<g class="lm-cell ${c}"><circle cx="${XA}" cy="${ya(i)}" r="${R}"/></g>` + LM.text(XA, ya(i) + 5, esc(a), 'fn-t'); });
    B.forEach((b, i) => { const c = (f.dupB || []).includes(b) ? 'bad' : (f.missB || []).includes(b) ? 'miss' : f.bij ? 'on mid' : ''; s += `<g class="lm-cell ${c}"><circle cx="${XB}" cy="${yb(i)}" r="${R}"/></g>` + LM.text(XB, yb(i) + 5, esc(b), 'fn-t'); });
    s += LM.text(XA, 12, 'A', 'fn-h') + LM.text(XB, 12, 'B', 'fn-h');
    st.innerHTML = LM.W(360, H + 6, s, 'func') + `<p class="lm-cap">藍：正在檢查的　紅：出問題（一個射兩支、沒射、或撞在一起）　紅虛線：沒人射到　綠：雙射</p>`;
  },
});

/* ============ 存取時間放大 10 億倍：1 奈秒 → 1 秒（基礎：f-os） ============ */
Labs.reg({
  id: 'latency', title: '快慢差多少：1 奈秒放大成 1 秒', subject: 'os', lessons: ['f-os'],
  desc: '暫存器、記憶體、SSD、硬碟一次存取的時間差好幾個數量級；把 1 奈秒當 1 秒，就看得出差多少',
  form: [{ id: 'a', label: '左邊：哪一層 幾次', value: '暫存器 100', size: 12 }, { id: 'b', label: '右邊：哪一層 幾次', value: '記憶體 1', size: 12 }],
  presets: [{ name: '例題（對答案）', kp: 'f-os', v: { a: '記憶體 1000', b: '硬碟 1' } }, { name: 'SSD 和硬碟', v: { a: 'SSD 10', b: '硬碟 1' } }, { name: '暫存器和記憶體', v: { a: '暫存器 100', b: '記憶體 1' } }],
  build(v) {
    const L = [['暫存器', 0.5, '不到 1 奈秒'], ['記憶體', 100, '約 100 奈秒'], ['SSD', 1e5, '約 0.1 毫秒'], ['硬碟', 1e7, '約 10 毫秒']];
    const hum = ns => { const s = ns; return s < 1 ? '不到 1 秒' : s < 60 ? `${Math.round(s)} 秒` : s < 3600 ? `${Math.round(s / 6) / 10} 分鐘` : s < 86400 ? `${Math.round(s / 360) / 10} 小時` : s < 86400 * 60 ? `${Math.round(s / 8640) / 10} 天` : s < 86400 * 365 * 2 ? `${Math.round(s / (86400 * 3)) / 10} 個月` : `${Math.round(s / (86400 * 36.5)) / 10} 年`; };
    const real = ns => ns < 1000 ? `${+ns.toPrecision(3)} 奈秒` : ns < 1e5 ? `${+(ns / 1e3).toPrecision(3)} 微秒` : ns < 1e9 ? `${+(ns / 1e6).toPrecision(3)} 毫秒` : `${+(ns / 1e9).toPrecision(3)} 秒`;
    const P = t => { const m = String(t).trim().match(/^(\S+)\s+(\d+)$/); const l = m && L.find(x => x[0].toLowerCase() === m[1].toLowerCase()); if (!l) throw new Error('寫成「記憶體 1000」：哪一層（暫存器、記憶體、SSD、硬碟）＋次數'); const n = +m[2]; if (!(n >= 1 && n <= 1e9)) throw new Error('次數 1 到 10 億'); return { nm: l[0], n, ns: l[1] * n }; };
    const a = P(v.a), b = P(v.b), F = [], base = { L };
    F.push(Object.assign({ k: 0, note: '把時間放大 10 億倍：1 奈秒變成 1 秒。看每一層拿一次資料要多久。' }, base));
    const how = ['伸手拿桌上的筆', '走去冰箱拿飲料再走回來', '搭車去外縣市出差一趟', '出國住上好幾個月'];
    L.forEach(([nm, ns, txt], i) => F.push(Object.assign({ k: i + 1, note: `${nm}：${txt}，放大後${hum(ns).startsWith('不到') ? '' : '要 '}${hum(ns)}，像${how[i]}。` }, base)));
    const r = a.ns / b.ns, cmp = r < 1 ? `左邊快 ${+(1 / r).toPrecision(3)} 倍` : r > 1 ? `右邊快 ${+r.toPrecision(3)} 倍` : '一樣快';
    F.push(Object.assign({ k: 4, a, b, note: `比一比：${a.nm} ${a.n} 次 = ${real(a.ns)}；${b.nm} ${b.n} 次 = ${real(b.ns)}。${cmp}。` }, base));
    F.push(Object.assign({ k: 4, a, b, end: true, note: `${r < 1 ? `${a.nm}做 ${a.n} 次還比${b.nm}做 ${b.n} 次快` : r > 1 ? `${b.nm}做 ${b.n} 次還比${a.nm}做 ${a.n} 次快` : `${a.nm}做 ${a.n} 次剛好等於${b.nm}做 ${b.n} 次`}：慢的那一層差太多，所以電腦設計拚命躲開它（快取、把常用的資料留在記憶體）。` }, base));
    return F;
  },
  render(f, st) {
    const W = 360, x0 = 108, bw = W - x0 - 12, lo = -1, hi = 8, X = ns => x0 + (Math.log10(ns) - lo) / (hi - lo) * bw, rh = 34;
    const hum = ns => ns < 1 ? '< 1 秒' : ns < 60 ? `${Math.round(ns)} 秒` : ns < 3600 ? `${Math.round(ns / 6) / 10} 分` : ns < 86400 ? `${Math.round(ns / 360) / 10} 時` : ns < 86400 * 60 ? `${Math.round(ns / 8640) / 10} 天` : ns < 86400 * 730 ? `${Math.round(ns / 259200) / 10} 月` : `${Math.round(ns / 3153600) / 10} 年`;
    let s = '', y = 10;
    f.L.forEach(([nm, ns], i) => {
      if (i >= f.k && !f.a) { y += rh; return; }   // 還沒輪到的那幾層先把位置留著：底下的刻度不會一步一步往下掉
      const on = i === f.k - 1 && !f.a;
      s += LM.text(x0 - 8, y + 21, nm, 'lt-n', 'end') + `<g class="lm-cell ${on ? 'on' : f.a ? 'off' : 'on mid'}"><rect x="${x0}" y="${y + 6}" width="${Math.max(3, X(ns) - x0)}" height="20" rx="3"/></g>` + LM.text(Math.min(X(ns) + 6, W - 4), y + 21, hum(ns), 'lt-h', X(ns) + 60 > W ? 'end' : 'start');
      y += rh;
    });
    const ticks = [[1, '1 奈秒'], [1e3, '1 微秒'], [1e6, '1 毫秒']];
    ticks.forEach(([t, lb]) => s += `<line x1="${X(t)}" y1="6" x2="${X(t)}" y2="${y + 2}" class="lm-ln grid"/>` + LM.text(X(t), y + 16, lb, 'am'));
    y += 26;
    if (f.a) {   // 比一比放在刻度下面：上面四層和刻度的字都不動
      const y0 = y + 4;
      [f.a, f.b].forEach((q, i) => { const win = (i === 0) === (f.a.ns <= f.b.ns); s += LM.text(x0 - 8, y + 21, `${q.nm} ${q.n} 次`, 'lt-n', 'end') + `<g class="lm-cell ${win ? 'on mid' : ''}"><rect x="${x0}" y="${y + 6}" width="${Math.max(3, X(q.ns) - x0)}" height="20" rx="3"/></g>` + LM.text(Math.min(X(q.ns) + 6, W - 4), y + 21, hum(q.ns), 'lt-h', X(q.ns) + 60 > W ? 'end' : 'start'); y += rh; });
      ticks.forEach(([t]) => s += `<line x1="${X(t)}" y1="${y0}" x2="${X(t)}" y2="${y + 2}" class="lm-ln grid"/>`);
    }
    st.innerHTML = LM.W(W, y + 6, s, 'latency') + `<p class="lm-cap">長條長度是對數刻度（每一格差 1000 倍）　右邊的字：放大 10 億倍後的時間${f.a ? '　綠：比較快的一邊' : '　藍：這一層'}</p>`;
  },
});

/* ============ 寫入策略：write-back＋allocate vs write-through＋no-allocate（計組：co-cache#2） ============
   直接映射、L 行、每塊 B 位元組。同一串讀寫，兩種 cache 並排跑，數各自對記憶體的傳輸。 */
Labs.reg({
  id: 'wpol', title: '寫入策略：write-back 和 write-through 並排跑', subject: 'co', lessons: ['co-cache'],
  desc: 'write-back 只寫 cache、標 dirty，換出才寫回一整塊；write-through 每次寫都寫記憶體一個字。同一串讀寫，數兩邊各傳了多少',
  form: [{ id: 'ops', label: '讀寫（W 0 = 寫位址 0，R 4 = 讀位址 4）', value: 'W 0 W 0 W 4 R 64 W 64 W 8', wide: true },
    { id: 'L', label: 'cache 幾行', type: 'number', value: '4', size: 3 }, { id: 'B', label: '每塊幾位元組', type: 'number', value: '16', size: 3 },
    { id: 'fl', label: '最後全部換出', type: 'check', value: true }],
  presets: [{ name: '讀寫混合', v: { ops: 'W 0 W 0 W 4 R 64 W 64 W 8', fl: true } }, { name: '同一格寫 10 次（剛剛的寫題）', v: { ops: 'W 0 W 0 W 0 W 0 W 0 W 0 W 0 W 0 W 0 W 0', fl: true } },
    { name: '例題（對答案）', kp: 'co-cache#2', v: { ops: 'W 0 W 4 W 8 W 12 W 16 W 20 W 24 W 28 W 32 W 36 W 40 W 44 W 48 W 52 W 56 W 60', fl: true } }],
  build(v) {
    const L = Math.floor(+v.L), B = Math.floor(+v.B), fl = v.fl === true || v.fl === 'true';
    if (!(L >= 1 && L <= 8)) throw new Error('行數 1 到 8'); if (![4, 8, 16, 32, 64].includes(B)) throw new Error('每塊 4、8、16、32 或 64 位元組');
    const t = String(v.ops).trim().toUpperCase().split(/[\s,，]+/).filter(Boolean); if (t.length % 2) throw new Error('寫成「W 0 R 4」：每個讀寫後面接位址');
    const ops = []; for (let i = 0; i < t.length; i += 2) { const a = +t[i + 1]; if (!/^[RW]$/.test(t[i]) || !Number.isInteger(a) || a < 0 || a > 4095) throw new Error('看不懂：' + t[i] + ' ' + t[i + 1]); ops.push([t[i], a]); }
    if (!ops.length || ops.length > 20) throw new Error('1 到 20 次讀寫');
    const wb = { c: [...Array(L)].map(() => null), rd: 0, wbk: 0 }, wt = { c: [...Array(L)].map(() => null), rd: 0, ww: 0 }, F = [];
    const snap = (note, ex = {}) => F.push(Object.assign({ L, B, wb: { c: wb.c.map(x => x && Object.assign({}, x)), rd: wb.rd, wbk: wb.wbk }, wt: { c: wt.c.map(x => x && Object.assign({}, x)), rd: wt.rd, ww: wt.ww }, note }, ex));
    snap(`直接映射，${L} 行、每塊 ${B} 位元組：位址 a 在第 ⌊a ÷ ${B}⌋ 塊，放第（塊號 mod ${L}）行。左邊 write-back＋write-allocate，右邊 write-through＋no-write-allocate。`);
    ops.forEach(([op, a], k) => {
      const blk = Math.floor(a / B), ln = blk % L, ch = { wb: [], wt: [] };
      // write-back + write-allocate
      let x = wb.c[ln], s1;
      if (x && x.b === blk) { if (op === 'W') { x.d = true; s1 = '命中，只寫 cache，標 dirty'; } else s1 = '命中'; }
      else {
        let ev = ''; if (x && x.d) { wb.wbk++; ch.wb.push('wbk'); ev = `先把 dirty 的塊 ${x.b} 寫回，`; } else if (x) ev = `塊 ${x.b} 沒改過，直接丟掉，`;
        wb.rd++; ch.wb.push('rd'); wb.c[ln] = x = { b: blk, d: op === 'W' }; s1 = `沒中：${ev}從記憶體讀塊 ${blk} 進來${op === 'W' ? '再寫，標 dirty' : ''}`;
      }
      // write-through + no-write-allocate
      let y = wt.c[ln], s2;
      if (op === 'W') { wt.ww++; ch.wt.push('ww'); s2 = y && y.b === blk ? '命中，cache 和記憶體一起寫（記憶體寫 1 個字）' : '沒中，不搬進來，直接寫記憶體 1 個字'; }
      else if (y && y.b === blk) s2 = '命中';
      else { wt.rd++; ch.wt.push('rd'); wt.c[ln] = y = { b: blk }; s2 = `沒中：從記憶體讀塊 ${blk} 進來`; }
      snap(`${op === 'W' ? '寫' : '讀'} ${a}（塊 ${blk}，第 ${ln} 行）。左：${s1}。右：${s2}。`, { k, op, a, ln, ch });
    });
    if (fl) {
      const dl = wb.c.map((x, i) => x && x.d ? i : -1).filter(i => i >= 0); wb.wbk += dl.length;
      wb.c = wb.c.map(() => null); wt.c = wt.c.map(() => null);
      snap(`最後全部換出。左：dirty 的 ${dl.length} 塊要寫回${dl.length ? `（第 ${dl.join('、')} 行）` : ''}。右：記憶體一直是最新的，直接丟掉。`, { flush: true, ch: { wb: dl.length ? ['wbk'] : [], wt: [] } });
    }
    const wbT = (wb.rd + wb.wbk) * B, wtT = wt.rd * B + wt.ww * 4;
    const verdict = wb.wbk < wt.ww ? 'write-back 寫記憶體的次數少：同一塊寫很多次，只在換出時寫一次。' : wb.wbk > wt.ww ? 'write-through 寫記憶體的次數反而少：這串讀寫很少重複寫同一塊。' : '兩邊寫記憶體的次數一樣。';
    snap(`寫記憶體：左 ${wb.wbk} 次（每次一整塊 ${B} 位元組），右 ${wt.ww} 次（每次一個字 4 位元組）。${verdict}讀記憶體：左 ${wb.rd} 塊、右 ${wt.rd} 塊。全部算位元組：左 ${wbT}、右 ${wtT}。`, { end: true });
    return F;
  },
  render(f, st) {
    const side = (nm, c, cnt, ch, isWB) => {
      const rows = c.map((x, i) => isWB ? [i, x ? `塊 ${x.b}` : '—', x ? (x.d ? '<b class="wp-d">dirty</b>' : '乾淨') : ''] : [i, x ? `塊 ${x.b}` : '—']);
      const t = `<div class="lf-tight">${htmlTable(rows, { head: isWB ? ['行', '放哪塊', 'dirty'] : ['行', '放哪塊'], cls: i => i === f.ln && !f.flush ? 'cur' : '' })}</div>`;
      const ctr = cnt.map(([k, lb, n]) => `<span class="wp-c${ch.includes(k) ? ' on' : ''}">${lb} <b>${n}</b></span>`).join('');
      return `<div class="wp-side"><div class="wp-h">${nm}</div>${t}<div class="wp-ctr">${ctr}</div></div>`;
    };
    const ch = f.ch || { wb: [], wt: [] };
    st.innerHTML = (f.op ? `<p class="wp-op"><b>${f.op === 'W' ? '寫' : '讀'} ${f.a}</b>　塊 ${Math.floor(f.a / f.B)} → 第 ${f.ln} 行</p>` : '') + `<div class="wp-wrap">${side('write-back<small>＋write-allocate</small>', f.wb.c, [['rd', '讀塊', f.wb.rd], ['wbk', '寫回塊', f.wb.wbk]], ch.wb, true)}${side('write-through<small>＋no-write-allocate</small>', f.wt.c, [['rd', '讀塊', f.wt.rd], ['ww', '寫字', f.wt.ww]], ch.wt, false)}</div><p class="lm-cap">藍框：這次動到的那一行　藍底：這一步增加的記憶體傳輸　dirty：改過、跟記憶體不一樣</p>`;
  },
});

/* ============ 效能鐵律：CPU 時間 = IC × CPI × T（計組：co-perf#1） ============
   長方形：寬＝指令數、高＝CPI × 週期（每條指令平均花多久），面積＝CPU 時間。 */
Labs.reg({
  id: 'perf', title: '效能鐵律：時間是長方形的面積', subject: 'co', lessons: ['co-perf'],
  desc: 'CPU 時間 = 指令數 × CPI × 時脈週期。寬是指令數、高是每條指令平均花的時間；只看時脈或 MIPS 會被騙',
  form: [{ id: 'ia', label: 'A：指令數（億條）', type: 'number', value: '10', size: 5 }, { id: 'ca', label: 'A：CPI', type: 'number', value: '1.5', size: 5 }, { id: 'fa', label: 'A：時脈（GHz）', type: 'number', value: '2', size: 5 },
    { id: 'ib', label: 'B：指令數（億條）', type: 'number', value: '8', size: 5 }, { id: 'cb', label: 'B：CPI', type: 'number', value: '2', size: 5 }, { id: 'fb', label: 'B：時脈（GHz）', type: 'number', value: '2.5', size: 5 }],
  presets: [{ name: '兩台機器', v: { ia: '10', ca: '1.5', fa: '2', ib: '8', cb: '2', fb: '2.5' } }, { name: 'MIPS 會騙人', v: { ia: '10', ca: '1', fa: '2', ib: '6', cb: '1.5', fb: '2' } },
    { name: '時脈陷阱（剛剛的寫題）', v: { ia: '10', ca: '1.5', fa: '2', ib: '10', cb: '2.4', fb: '3' } }, { name: '例題（對答案）', kp: 'co-perf#1', v: { ia: '10', ca: '2', fa: '2', ib: '10', cb: '3.6', fb: '3' } }],
  build(v) {
    const M = [['A', +v.ia, +v.ca, +v.fa], ['B', +v.ib, +v.cb, +v.fb]];
    M.forEach(([n, i, c, f]) => { if (!(i > 0 && i <= 1000) || !(c > 0 && c <= 20) || !(f > 0 && f <= 10)) throw new Error(`${n}：指令數 0 到 1000 億、CPI 0 到 20、時脈 0 到 10 GHz`); });
    const r = x => +x.toPrecision(3), F = [];
    const D = M.map(([n, i, c, f]) => ({ n, i, c, f, cyc: i * c, t: i * c / (10 * f), mips: f * 1000 / c }));   // 億條 × CPI ÷ (GHz × 10⁹) → 秒
    const base = { D };
    F.push(Object.assign({ k: 0, note: 'CPU 時間 = 指令數 × CPI × 時脈週期。畫成長方形：寬是指令數，高是「每條指令平均花多久」= CPI × 週期，面積就是時間。' }, base));
    D.forEach((d, j) => F.push(Object.assign({ k: j + 1, note: `${d.n}：${r(d.i)} 億條 × CPI ${r(d.c)} = ${r(d.cyc)} 億個週期；時脈 ${r(d.f)} GHz，一個週期 ${r(1 / d.f)} 奈秒；時間 = ${r(d.cyc)} 億 × ${r(1 / d.f)} 奈秒 = ${r(d.t)} 秒。` }, base)));
    const [A, B] = D, fast = A.t <= B.t ? A : B, slow = fast === A ? B : A, same = Math.abs(A.t - B.t) < 1e-9;
    F.push(Object.assign({ k: 3, win: same ? null : fast.n, note: same ? `兩台一樣快：${r(A.t)} 秒。` : `${fast.n} 比較快：${r(slow.t)} ÷ ${r(fast.t)} = ${r(slow.t / fast.t)} 倍（面積比）。` }, base));
    const fm = A.f === B.f ? null : (A.f > B.f ? A : B), mm = A.mips === B.mips ? null : (A.mips > B.mips ? A : B), traps = [];
    if (!same && fm && fm !== fast) traps.push(`${fm.n} 時脈比較高（${r(fm.f)} GHz），卻比較慢：CPI 也變大了`);
    if (!same && mm && mm !== fast) traps.push(`${mm.n} 的 MIPS 比較高（${Math.round(mm.mips)} 對 ${Math.round((mm === A ? B : A).mips)}），卻比較慢：MIPS 不管指令數`);
    F.push(Object.assign({ k: 3, win: same ? null : fast.n, end: true, trap: traps.length > 0, note: traps.length ? `陷阱：${traps.join('；')}。三個數要乘在一起才是時間。` : `這次時脈和 MIPS 沒有騙人，但還是要三個數乘起來比，才確定。MIPS：A ${Math.round(A.mips)}、B ${Math.round(B.mips)}。` }, base));
    return F;
  },
  render(f, st) {
    const D = f.D, W = 360, H = 236, top = 34, maxW = Math.max(...D.map(d => d.i)), maxH = Math.max(...D.map(d => d.c / d.f)), sx = 150 / maxW, sy = 140 / maxH, r = x => +x.toPrecision(3);
    let s = '';
    D.forEach((d, j) => {
      if (f.k <= j && f.k < 3) return;
      const w = d.i * sx, h = d.c / d.f * sy, cx = 90 + j * 180, x0 = cx - w / 2, y0 = top + 140 - h, cls = f.k === j + 1 ? 'on' : f.win === d.n ? 'on mid' : '';
      s += `<g class="lm-cell ${cls}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="3"/></g>`;
      s += LM.text(cx, y0 - 6, `CPI ${r(d.c)} × ${r(1 / d.f)} ns`, 'pf-s') + LM.text(cx, y0 + h / 2 + 5, `${r(d.t)} 秒`, 'pf-t');
      s += LM.text(cx, top + 156, `${r(d.i)} 億條`, 'am') + LM.text(cx, top + 178, `${d.n}：${r(d.f)} GHz`, 'pf-n');
    });
    st.innerHTML = LM.W(W, H, s, 'perf') + `<p class="lm-cap">寬：指令數　高：CPI × 週期（每條指令平均花多久）　面積：CPU 時間　藍：這一步算的　綠：比較快的</p>`;
  },
});

/* ============ AMAT：100 次存取，各在哪一層解決（計組：co-cache#4） ============ */
Labs.reg({
  id: 'amat', title: 'AMAT：100 次存取各花多少週期', subject: 'co', lessons: ['co-cache'],
  desc: '每次都先付 L1 的命中時間；沒中的再付 L2；L2 也沒中的再付記憶體。全部加起來 ÷ 100，就是 AMAT 公式',
  form: [{ id: 'lv', label: '幾層 cache', type: 'select', value: '2', options: [['1', '一層（L1 → 記憶體）'], ['2', '兩層（L1 → L2 → 記憶體）']] },
    { id: 'h1', label: 'L1 命中時間（週期）', type: 'number', value: '1', size: 4 }, { id: 'm1', label: 'L1 miss rate（%）', type: 'number', value: '5', size: 4 },
    { id: 'h2', label: 'L2 命中時間（週期）', type: 'number', value: '10', size: 4 }, { id: 'm2', label: 'L2 local miss rate（%）', type: 'number', value: '20', size: 4 },
    { id: 'mp', label: '記憶體（週期）', type: 'number', value: '100', size: 5 }],
  presets: [{ name: '兩層（圖上的數）', v: { lv: '2', h1: '1', m1: '5', h2: '10', m2: '20', mp: '100' } }, { name: '一層', v: { lv: '1', h1: '1', m1: '5', mp: '100' } }, { name: 'local 和 global', v: { lv: '2', h1: '1', m1: '5', h2: '10', m2: '40', mp: '100' } }, { name: '例題：(B) 等待 60 週期', kp: 'co-cache#6', v: { lv: '1', h1: '1', m1: '5', mp: '60' } }],
  build(v) {
    const two = String(v.lv) === '2', h1 = +v.h1, m1 = +v.m1 / 100, h2 = two ? +v.h2 : 0, m2 = two ? +v.m2 / 100 : 1, mp = +v.mp, N = 100, r = x => +x.toPrecision(4);
    if (!(h1 >= 0 && h2 >= 0 && mp > 0) || !(m1 >= 0 && m1 <= 1) || !(m2 >= 0 && m2 <= 1)) throw new Error('時間不能是負的；miss rate 0 到 100%');
    const order = [...Array(N)].map((_, j) => (j * 37 + 11) % N);   // 37 和 100 互質：散開又固定，每次重播一樣
    const n1 = N * m1, n2 = n1 * m2, L1m = order.slice(0, Math.round(n1)), S1 = new Set(L1m), S2 = new Set(L1m.slice(0, Math.round(n2)));
    const c1 = N * h1, c2 = n1 * h2, c3 = n2 * mp, tot = c1 + c2 + c3, F = [], base = { two, S1, S2, c: [c1, c2, c3] };
    F.push(Object.assign({ k: 0, note: `${N} 次存取。每一次都先問 L1，花 ${r(h1)} 週期：${N} × ${r(h1)} = ${r(c1)} 週期。` }, base));
    if (two) {
      F.push(Object.assign({ k: 1, note: `其中 ${r(m1 * 100)}%＝${r(n1)} 次 L1 沒中，再問 L2，每次 ${r(h2)} 週期：${r(n1)} × ${r(h2)} = ${r(c2)} 週期。` }, base));
      F.push(Object.assign({ k: 2, note: `這 ${r(n1)} 次裡 ${r(m2 * 100)}%（local miss rate）＝${r(n2)} 次 L2 也沒中，去記憶體，每次 ${r(mp)} 週期：${r(n2)} × ${r(mp)} = ${r(c3)} 週期。` }, base));
      F.push(Object.assign({ k: 3, note: `全部 ${r(c1)} + ${r(c2)} + ${r(c3)} = ${r(tot)} 週期，÷ ${N} 次 = ${r(tot / N)}。跟公式一樣：${r(h1)} + ${r(m1)} × (${r(h2)} + ${r(m2)} × ${r(mp)}) = ${r(tot / N)}。` }, base));
      F.push(Object.assign({ k: 3, end: true, note: `global miss rate = ${r(m1)} × ${r(m2)} = ${r(m1 * m2)}：所有存取裡只有 ${r(n2)} 次真的到記憶體；但 L2 自己看，${r(n1)} 次裡就有 ${r(n2)} 次沒中（local ${r(m2 * 100)}%），看起來很高，因為簡單的都被 L1 接走了。` }, base));
    } else {
      F.push(Object.assign({ k: 2, note: `其中 ${r(m1 * 100)}%＝${r(n1)} 次 L1 沒中，直接去記憶體，每次 ${r(mp)} 週期：${r(n1)} × ${r(mp)} = ${r(c3)} 週期。` }, base));
      F.push(Object.assign({ k: 3, end: true, note: `全部 ${r(c1)} + ${r(c3)} = ${r(tot)} 週期，÷ ${N} 次 = ${r(tot / N)}。跟公式一樣：${r(h1)} + ${r(m1)} × ${r(mp)} = ${r(tot / N)}。只有 ${r(n1)} 次去記憶體，卻占了 ${Math.round(c3 / tot * 100)}% 的時間。` }, base));
    }
    return F;
  },
  render(f, st) {
    const W = 360, cw = 16, x0 = (W - 20 * cw) / 2;
    let s = '';
    for (let i = 0; i < 100; i++) {
      const x = x0 + (i % 20) * cw, y = 8 + Math.floor(i / 20) * cw, l2 = f.S1.has(i), mem = f.S2.has(i) || (!f.two && l2);
      const cls = mem && f.k >= 2 ? 'am-mem' : l2 && f.k >= 1 ? 'am-l2' : 'am-l1';
      s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${cw - 3}" rx="2" class="${cls}"/>`;
    }
    const by = 8 + 5 * cw + 18, tot = f.c[0] + f.c[1] + f.c[2], bw = W - 2 * x0, seg = [['L1', f.c[0], 'am-l1', 0], ['L2', f.c[1], 'am-l2', 1], ['記憶體', f.c[2], 'am-mem', 2]].filter(x => x[1] > 0 && (x[3] === 0 || f.k >= x[3]));
    const shown = seg.reduce((a, x) => a + x[1], 0); let bx = x0;
    seg.forEach(([nm, c, cls]) => { const w = c / Math.max(tot, 1e-9) * bw; s += `<rect x="${bx}" y="${by}" width="${Math.max(1, w - 1)}" height="22" rx="2" class="${cls}"/>`; if (w > 40) s += LM.text(bx + w / 2, by + 15, w > 70 ? `${nm} ${+c.toPrecision(4)}` : `${+c.toPrecision(4)}`, 'am-t'); bx += w; });
    s += LM.text(x0, by + 38, `目前 ${+shown.toPrecision(4)} 週期`, 'am', 'start') + LM.text(x0 + bw, by + 38, `全部 ${+tot.toPrecision(4)}`, 'am', 'end');
    st.innerHTML = LM.W(W, by + 46, s, 'amat') + `<p class="lm-cap">上：100 次存取，一格一次　淡：L1 就命中　藍：去了 L2　橘：一路到記憶體　下：週期加起來（長度＝時間）</p>`;
  },
});

/* ============ 選擇問題：quickselect 和 median of medians（資結：ds-sort#5） ============ */
Labs.reg({
  id: 'select', title: '找第 i 小：切一刀，只走一邊', subject: 'ds', lessons: ['ds-sort'],
  desc: 'quickselect：partition 後 pivot 排第 q；要找的比 q 小就只留左邊，比 q 大就只留右邊。median of medians：每 5 個一組挑 pivot，保證丟掉至少 3/10',
  form: [{ id: 'mode', label: '做什麼', type: 'select', value: 'qs', options: [['qs', 'quickselect（pivot 取範圍最後一個）'], ['mom', 'median of medians 挑 pivot']] },
    { id: 'a', label: '數列', value: '7 2 9 1 4', wide: true }, { id: 'i', label: '找第幾小', type: 'number', value: '2', size: 3 }],
  presets: [{ name: '找第 2 小（上圖，pivot 4）', v: { mode: 'qs', a: '7 2 9 1 4', i: '2' } }, { name: '10 個找第 7 小（剛剛的選擇）', v: { mode: 'qs', a: '8 3 10 1 6 9 2 7 5 4', i: '7' } },
    { name: '最壞：已經排好', v: { mode: 'qs', a: '1 2 3 4 5 6 7 8 9 10', i: '1' } }, { name: 'median of medians', v: { mode: 'mom', a: '12 3 25 8 17 1 22 14 6 19 10 23 4 16 9 21 2 13 24 7 18 11 5 20 15', i: '5' } }],
  build(v) {
    const a = nums(v.a), n = a.length, i = Math.floor(+v.i);
    if (n < 2 || n > (v.mode === 'mom' ? 25 : 12)) throw new Error(v.mode === 'mom' ? '數列 5 到 25 個' : '數列 2 到 12 個');
    if (new Set(a).size < n) throw new Error('數字不要重複（比較好看排第幾）'); if (!(i >= 1 && i <= n)) throw new Error(`找第 1 到 ${n} 小`);
    const F = [];
    if (v.mode === 'mom') {
      const G = []; for (let s = 0; s < n; s += 5) G.push(a.slice(s, s + 5).sort((x, y) => x - y));
      const med = G.map(g => g[Math.floor((g.length - 1) / 2)]), ms = med.slice().sort((x, y) => x - y), x = ms[Math.floor((ms.length - 1) / 2)];
      const base = { mode: 'mom', G, med, x, n };
      F.push(Object.assign({ k: 0, note: `${n} 個數，每 5 個一組，共 ${G.length} 組；每組自己排好（5 個排序是常數時間）。` }, base));
      F.push(Object.assign({ k: 1, note: `每組中間那個是這組的中位數：${med.join('、')}。` }, base));
      F.push(Object.assign({ k: 2, note: `遞迴找這 ${G.length} 個中位數的中位數（大小 n/5）：x = ${x}。用它當 pivot。` }, base));
      const lo = G.filter((g, j) => med[j] <= x).reduce((s, g) => s + g.filter(y => y <= med[G.indexOf(g)]).length, 0), hi = G.filter((g, j) => med[j] >= x).reduce((s, g) => s + g.filter(y => y >= med[G.indexOf(g)]).length, 0);
      F.push(Object.assign({ k: 3, lo, hi, note: `把各組照中位數由左到右排好（只是方便看）。中位數 ≤ ${x} 的組，上半（≤ 自己的中位數）一定 ≤ ${x}：藍色至少 ${lo} 個。同理虛線至少 ${hi} 個 ≥ ${x}。兩邊都至少約 3n/10。` }, base));
      const L = a.filter(y => y < x).length, R = a.filter(y => y > x).length, q = L + 1;
      F.push(Object.assign({ k: 4, lo, hi, end: true, note: `用 ${x} partition：左邊 ${L} 個、右邊 ${R} 個，都不超過 ${n} − ${Math.min(lo, hi)} = ${n - Math.min(lo, hi)}（約 7n/10）。${i === q ? `${x} 排第 ${q}，就是答案。` : i < q ? `第 ${i} 小在左邊，只遞迴左邊。` : `第 ${i} 小在右邊，只遞迴右邊找第 ${i - q} 小。`}所以 T(n) ≤ T(n/5) + T(7n/10) + O(n)。` }, base));
      return F;
    }
    const A = a.slice(); let lo = 0, hi = n - 1, k = i, comps = 0;
    const snap = (note, ex = {}) => F.push(Object.assign({ mode: 'qs', A: A.slice(), lo, hi, note }, ex));
    snap(`找第 ${i} 小。像 quicksort 一樣切一刀，但只往答案在的那一邊繼續。`);
    for (let guard = 0; guard < 20; guard++) {
      if (lo === hi) { snap(`範圍只剩一個：${A[lo]}，就是第 ${i} 小。`, { p: lo, found: true }); break; }
      const x = A[hi];
      snap(`範圍 ${hi - lo + 1} 個（第 ${lo}～${hi} 格），pivot 取最後一個：${x}。`, { pv: hi });
      let s = lo; for (let j = lo; j < hi; j++) if (A[j] <= x) { [A[s], A[j]] = [A[j], A[s]]; s++; } [A[s], A[hi]] = [A[hi], A[s]];
      comps += hi - lo; const q = s - lo + 1;
      snap(`partition 比了 ${hi - lo} 次：比 ${x} 小的 ${q - 1} 個放左邊、大的 ${hi - s} 個放右邊。${x} 在範圍裡排第 ${q}。`, { p: s, part: true, q });
      if (k === q) { snap(`要找範圍裡的第 ${k} 小，剛好就是 ${x}：答案是 ${x}。`, { p: s, found: true }); break; }
      if (k < q) { snap(`要找第 ${k} 小，${k} < ${q}：答案在左邊，${hi - s ? `右邊 ${hi - s} 個和 pivot 都丟掉` : '只丟掉 pivot'}。`, { p: s, keep: [lo, s - 1] }); hi = s - 1; }
      else { snap(`要找第 ${k} 小，${k} > ${q}：答案在右邊，改找右邊的第 ${k} − ${q} = ${k - q} 小；${q - 1 ? `左邊 ${q - 1} 個和 pivot 丟掉` : '只丟掉 pivot'}。`, { p: s, keep: [s + 1, hi] }); k -= q; lo = s + 1; }
    }
    const nlg = Math.round(n * Math.log2(n));
    F.push(Object.assign({ mode: 'qs', A: A.slice(), lo, hi, p: F[F.length - 1].p, found: true, end: true, note: `總共比了 ${comps} 次。${comps >= n * (n - 1) / 2 - 1e-9 && n > 3 ? `每次只少一個，是最壞的 n(n−1)/2 = ${n * (n - 1) / 2}：Θ(n²)。隨機挑 pivot 就很難一直這麼倒楣。` : `每輪只走一邊，期望 Θ(n)；排序要比約 n lg n ≈ ${nlg} 次。`}` }));
    return F;
  },
  render(f, st) {
    if (f.mode === 'mom') {
      const G = f.G, c = 34, g = G.length, W = Math.max(360, g * (c + 10) + 40), x0 = (W - g * (c + 10)) / 2, mi = j => Math.floor((G[j].length - 1) / 2);
      let s = '';
      const ord = G.map((_, j) => j); if (f.k >= 3) ord.sort((p, q) => f.med[p] - f.med[q]);
      ord.forEach((j, cx) => { s += `<g data-k="c${j}">`; G[j].forEach((y, r) => {   // 一組一個 key：照中位數重排時整排滑過去
        const md = f.med[j], small = f.k >= 3 && md <= f.x && y <= md, big = f.k >= 3 && md >= f.x && y >= md;
        const cls = f.k >= 2 && y === f.x ? 'on mid' : small ? 'on' : big ? 'rd' : f.k >= 1 && r === mi(j) ? 'on' : '';
        s += `<g class="lm-cell ${cls}"><rect x="${x0 + cx * (c + 10)}" y="${10 + r * (c + 4)}" width="${c}" height="${c}" rx="5"/></g>` + LM.text(x0 + cx * (c + 10) + c / 2, 10 + r * (c + 4) + c / 2 + 5, y, 'mm-v');
      }); s += '</g>'; });
      st.innerHTML = LM.W(W, 10 + 5 * (c + 4) + 6, s, 'matmul') + `<p class="lm-cap">直的一排是一組（上小下大）${f.k >= 3 ? '，各組照中位數左右排' : ''}　${f.k >= 3 ? '藍：一定 ≤ x　藍虛線：一定 ≥ x　綠：x' : f.k >= 2 ? '藍：各組中位數　綠：中位數的中位數 x' : f.k >= 1 ? '藍：各組中位數' : ''}</p>`;
      return;
    }
    const keep = f.keep, cls = j => f.found && j === f.p ? 'on mid' : j === f.pv || (f.part && j === f.p) ? 'on' : (j < f.lo || j > f.hi) || (keep && (j < keep[0] || j > keep[1])) ? 'off' : '';
    const lab = j => !f.part ? '' : j === f.p ? `第${f.q}` : j >= f.lo && j < f.p ? '小' : j > f.p && j <= f.hi ? '大' : '';
    st.innerHTML = LF.cells(f.A, cls, { w: f.A.length > 8 ? 32 : 44, idx: true, lab, keys: true }) + `<p class="lm-cap">藍：pivot　淡：已經丟掉的　綠：答案</p>`;
  },
});

/* ============ TLB、頁表、cache 怎麼配合（計組：co-vm-coherence#1） ============
   trace：一串虛擬位址逐個翻譯；藍＝這一步查到的那列、綠＝命中、紅＝缺頁。vipt：位元條對齊，看 index＋offset 有沒有超出頁內位移。 */
Labs.reg({
  id: 'tlb', title: '位址翻譯：先查 TLB，沒中查頁表，再查 cache', subject: 'co', lessons: ['co-vm-coherence'],
  desc: '虛擬位址 = 虛擬頁號 ＋ 頁內位移。TLB 記最近的「頁號 → 頁框號」；沒中才查頁表；頁不在記憶體就缺頁。頁內位移翻譯前後不變，VIPT 就是靠這個',
  form: [{ id: 'mode', label: '做什麼', type: 'select', value: 'trace', options: [['trace', '一串位址逐個翻譯'], ['vipt', 'VIPT：要幾路才不會有別名']] },
    { id: 'va', label: '虛擬位址（16 進位，頁 4 KiB＝後 3 位是頁內位移）', value: '1A24 2F00 1A3C 3008 2F10 1A30', wide: true },
    { id: 'pt', label: '頁表（頁號:頁框，- = 不在記憶體）', value: '1:5 2:7 3:-', wide: true }, { id: 'k', label: 'TLB 幾格', type: 'number', value: '2', size: 3 },
    { id: 'cs', label: 'cache 大小 KiB', type: 'number', value: '32', size: 4 }, { id: 'w', label: '幾路', type: 'number', value: '4', size: 3 },
    { id: 'ps', label: '頁大小 KiB', type: 'number', value: '4', size: 3 }, { id: 'bs', label: '每塊幾位元組', type: 'number', value: '64', size: 4 }],
  presets: [{ name: 'TLB 中、沒中、缺頁', v: { mode: 'trace' } }, { name: 'TLB 太小一直被擠掉', v: { mode: 'trace', va: '1000 2000 3000 1000 2000 3000', pt: '1:5 2:7 3:4', k: '2' } },
    { name: 'VIPT：32 KiB 要幾路（對答案）', v: { mode: 'vipt', cs: '32', w: '4', ps: '4', bs: '64' } }, { name: 'VIPT：例題 64 KiB、4 路、頁 8 KiB', v: { mode: 'vipt', cs: '64', w: '4', ps: '8', bs: '64' } }, { name: 'VIPT：剛好可以', v: { mode: 'vipt', cs: '32', w: '8', ps: '4', bs: '64' } }, { name: '例題：64K、4 路、頁 8K', kp: 'co-vm-coherence#1', v: { mode: 'vipt', cs: '64', w: '4', ps: '8', bs: '64' } }],
  build(v) {
    const lg = x => Math.log2(x), p2 = x => x > 0 && Number.isInteger(lg(x));
    if (v.mode === 'vipt') {
      const cs = +v.cs * 1024, w = +v.w, ps = +v.ps * 1024, bs = +v.bs;
      if (![cs, w, ps, bs].every(p2)) throw new Error('四個數都要是 2 的次方');
      if (w * bs > cs) throw new Error('路數 × 塊大小不能超過 cache 大小');
      const o = lg(bs), s = lg(cs / w / bs), pg = lg(ps), need = o + s - pg, mw = Math.max(1, cs / ps);
      const base = { mode: 'vipt', o, s, pg, A: Math.max(pg, o + s) + 5 };
      const F = [Object.assign({ k: 0, note: `頁 ${v.ps} KiB = 2^${pg}：位址的後 ${pg} 位是頁內位移，翻譯前後一模一樣；前面是虛擬頁號，要查 TLB 才知道實體頁框。` }, base)];
      F.push(Object.assign({ k: 1, note: `cache ${v.cs} KiB、${w} 路、每塊 ${bs} B：一路 ${v.cs}/${w} = ${cs / w / 1024} KiB，有 ${cs / w / bs} 組。offset ${o} 位、index ${s} 位，合起來 ${o + s} 位。` }, base));
      F.push(Object.assign({ k: 2, end: true, bad: need > 0, note: need > 0 ? `index＋offset ${o + s} 位 > 頁內位移 ${pg} 位：index 借了虛擬頁號的 ${need} 位（紅）。同一個實體位址可能放進 2^${need} 個不同的組，會有別名。要改成至少 ${v.cs}/${v.ps} = ${mw} 路（或頁加大）。` : `index＋offset ${o + s} 位 ≤ 頁內位移 ${pg} 位：index 全在頁內位移裡，不用等 TLB 就能先選組，TLB 同時翻出頁框拿來比 tag。條件：cache 大小 / 路數 = ${cs / w / 1024} KiB ≤ 頁 ${v.ps} KiB。` }, base));
      return F;
    }
    const va = (v.va || '').trim().split(/[\s,]+/).filter(Boolean).map(x => parseInt(x, 16));
    if (!va.length || va.length > 12 || va.some(x => !(x >= 0 && x < 0x10000))) throw new Error('1 到 12 個位址，每個 0 到 FFFF');
    const k = Math.floor(+v.k); if (!(k >= 1 && k <= 6)) throw new Error('TLB 1 到 6 格');
    const PT = {}; for (const e of (v.pt || '').trim().split(/[\s,]+/).filter(Boolean)) { const m = e.match(/^([0-9a-f]+):(-|[0-9a-f]+)$/i); if (!m) throw new Error(`頁表寫成 頁號:頁框，看不懂「${e}」`); PT[parseInt(m[1], 16)] = m[2] === '-' ? null : parseInt(m[2], 16); }
    const used = new Set(Object.values(PT).filter(x => x != null)); let nf = 1; const free = () => { while (used.has(nf)) nf++; used.add(nf); return nf; };
    const hx = (x, n) => x.toString(16).toUpperCase().padStart(n, '0');
    let tlb = [], cache = []; const C = 4, ct = { th: 0, tm: 0, pf: 0, ch: 0, cm: 0 }, F = [];
    const snap = (o) => F.push(Object.assign({ mode: 'trace', tlb: tlb.map(x => x.slice()), pt: Object.assign({}, PT), cache: cache.slice(), ct: Object.assign({}, ct), k, C }, o));
    snap({ note: `每個位址拆成：頁號（前面）＋ 頁內位移（後 3 個 16 進位數 = 12 位）。TLB 只有 ${k} 格，滿了換掉最久沒用的。` });
    va.forEach((a, t) => {
      const vpn = a >> 12, off = a & 0xfff, A = hx(a, 4), V = hx(vpn, 1), O = hx(off, 3);
      const hit = tlb.findIndex(x => x[0] === vpn); let pfn, st, note;
      if (hit >= 0) { pfn = tlb[hit][1]; tlb.push(tlb.splice(hit, 1)[0]); ct.th++; st = 'th'; note = `${A}：頁號 ${V}，TLB 有 → 頁框 ${hx(pfn, 1)}。不用查頁表。`; }
      else if (PT[vpn] != null) { pfn = PT[vpn]; ct.tm++; st = 'tm'; note = `${A}：頁號 ${V}，TLB 沒有 → 查頁表（多讀一次記憶體）：頁框 ${hx(pfn, 1)}，填進 TLB。`; }
      else { ct.tm++; ct.pf++; pfn = free(); st = 'pf'; note = `${A}：頁號 ${V}，TLB 沒有，頁表也說不在記憶體 → 缺頁（page fault）。OS 從磁碟載入到頁框 ${hx(pfn, 1)}，更新頁表、填 TLB。這頁剛進來，cache 裡不可能有它。`; }
      const evict = st !== 'th' && tlb.length >= k ? tlb[0] : null;
      if (st !== 'th') { if (evict) { tlb.shift(); note += `TLB 滿了，換掉頁號 ${hx(evict[0], 1)}。`; } tlb.push([vpn, pfn]); }
      snap({ t, A, V, O, vpn, st, note, ev: evict && evict[0], pfOld: st === 'pf' });
      if (st === 'pf') PT[vpn] = pfn;
      const pa = (pfn << 12) | off, blk = pa >> 6, ci = cache.indexOf(blk), P = hx(pa, 4);
      if (ci >= 0) { cache.splice(ci, 1); ct.ch++; } else { ct.cm++; if (cache.length >= C) cache.shift(); } cache.push(blk);
      snap({ t, A, V, O, vpn, st, P, PF: hx(pfn, 1), blk, chit: ci >= 0, cs: true, end: t === va.length - 1,
        note: `實體位址 = 頁框 ${hx(pfn, 1)} ＋ 同一個位移 ${O} = ${P}。用它查 cache（每塊 64 B，看第 ${hx(blk, 3)} 塊）：${ci >= 0 ? '命中' : st === 'pf' ? '沒中（剛缺頁，一定沒中）' : '沒中，去記憶體拿'}。` + (t === va.length - 1 ? `　共 ${va.length} 次：TLB 中 ${ct.th}、沒中 ${ct.tm}（其中缺頁 ${ct.pf}）；cache 中 ${ct.ch}。` + (ct.th === 0 && va.length > k ? `TLB 一次都沒中：用到的頁比 TLB 格子多，LRU 每次都剛好把下一個要用的擠掉。` : '') : '') });
    });
    return F;
  },
  render(f, st) {
    if (f.mode === 'vipt') {
      const A = f.A, u = Math.min(22, 270 / A), W = A * u + 100, x = b => 80 + (A - b) * u, bar = (y, parts) => parts.map(([hi, lo, lab, c]) => `<g class="lm-cell ${c}"><rect x="${x(hi)}" y="${y}" width="${(hi - lo) * u}" height="30" rx="4"/></g>` + LM.text((x(hi) + x(lo)) / 2, y + 20, lab, 'tl-b')).join('');
      let s = LM.text(72, 30, '位址', 'tl-l', 'end') + bar(10, [[A, f.pg, '… 虛擬頁號', ''], [f.pg, 0, `頁內位移 ${f.pg} 位`, 'on mid']]);
      if (f.k >= 1) { const t = f.o + f.s, ov = Math.max(0, t - f.pg); s += LM.text(72, 80, 'cache', 'tl-l', 'end') + bar(60, [[A, t, 'tag', ''], ...(ov && f.k >= 2 ? [[t, f.pg, '借', 'bad'], [f.pg, f.o, 'index', 'on']] : [[t, f.o, `index ${f.s}`, 'on']]), [f.o, 0, `off ${f.o}`, '']]); }
      if (f.k >= 2) s += LM.line(x(f.pg), 4, x(f.pg), 98, 'tl-cut');
      st.innerHTML = LM.W(W, 104, s, 'tlbv') + `<p class="lm-cap">綠：頁內位移（翻譯前後不變）　藍：cache index　紅：index 用到虛擬頁號</p>`;
      return;
    }
    const hx = (x, n) => x.toString(16).toUpperCase().padStart(n, '0'), chip = (on, t, cls) => `<span class="wp-c${on ? ' ' + cls : ''}">${t}</span>`;
    const tl = htmlTable(f.tlb.length ? f.tlb.map(([a, b]) => [hx(a, 1), hx(b, 1)]) : [['—', '—']], { head: ['頁號', '頁框'], rowk: i => f.tlb[i] ? 't' + f.tlb[i][0] : null, cls: i => f.tlb[i] && f.tlb[i][0] === f.vpn && f.t != null ? (f.st === 'th' ? 'ok' : 'cur') : '' });
    const keys = Object.keys(f.pt).map(Number).sort((a, b) => a - b);
    const pt = htmlTable(keys.map(p => [hx(p, 1), f.pt[p] == null ? '不在' : hx(f.pt[p], 1)]), { head: ['頁號', '頁框'], cls: i => keys[i] === f.vpn && f.st !== 'th' && f.t != null ? (f.pfOld ? 'flt' : 'cur') : '' });
    const ca = htmlTable(f.cache.length ? f.cache.map(b => [hx(b, 3)]) : [['—']], { head: ['塊'], rowk: i => f.cache[i] != null ? 'c' + f.cache[i] : null, cls: i => f.cs && f.cache[i] === f.blk ? (f.chit ? 'ok' : 'cur') : '' });
    // 還沒開始查的那一步也留位址列和狀態列的位置（看不見），開始查時下面的三張表不會被推下去
    const addr = f.A ? `<p class="wp-op">虛擬 <b class="tl-v">${f.V}</b><b>${f.O}</b>${f.P ? `　→　實體 <b class="tl-v">${f.PF}</b><b>${f.O}</b>` : ''}</p>` : '<p class="wp-op" style="visibility:hidden">虛擬 <b>0</b></p>';
    const state = f.A ? `<div class="wp-ctr">${chip(f.st === 'th', 'TLB 中', 'ok')}${chip(f.st !== 'th', 'TLB 沒中', 'on')}${chip(f.st === 'tm', '頁表有', 'on') + chip(f.st === 'pf', '缺頁', 'tl-bad')}${f.cs ? chip(true, f.chit ? 'cache 中' : 'cache 沒中', f.chit ? 'ok' : 'on') : `<span class="wp-c" style="visibility:hidden">cache 沒中</span>`}</div>` : `<div class="wp-ctr" style="visibility:hidden">${chip(false, 'TLB 中', '')}</div>`;
    st.innerHTML = addr + state + `<div class="wp-wrap tl-wrap"><div class="wp-side"><div class="wp-h">TLB<small>${f.k} 格</small></div><div class="lf-tight">${tl}</div></div><div class="wp-side"><div class="wp-h">頁表<small>在記憶體裡</small></div><div class="lf-tight">${pt}</div></div><div class="wp-side"><div class="wp-h">cache<small>最近 ${f.C} 塊</small></div><div class="lf-tight">${ca}</div></div></div>`
      + `<div class="wp-ctr">${chip(false, `TLB 中 <b>${f.ct.th}</b>`)}${chip(false, `TLB 沒中 <b>${f.ct.tm}</b>`)}${chip(false, `缺頁 <b>${f.ct.pf}</b>`)}${chip(false, `cache 中 <b>${f.ct.ch}</b>`)}</div>`;
  },
});

/* ============ 最長遞增子序列（演算法：al-dp#5） ============
   dp：L[i]＝以第 i 個結尾的 LIS 長度；藍＝現在算的 i，藍虛線＝接在它後面的那個 j，淡＝比 a_i 大、接不上的。綠＝最後往回走出來的 LIS。
   tail：tail[k]＝長度 k+1 的遞增子序列最小的結尾；每個數二分搜尋換掉第一個 ≥ 它的。 */
Labs.reg({
  id: 'lis', title: '最長遞增子序列：以誰結尾、最小的尾巴', subject: 'al', lessons: ['al-dp'],
  desc: 'O(n²)：L[i] = 1 + 前面比 a_i 小的 L 最大值，記住從哪來，最後往回走。O(n lg n)：tail 陣列遞增，二分搜尋換掉第一個 ≥ x 的；長度對，但 tail 本身不一定是子序列',
  form: [{ id: 'mode', label: '做法', type: 'select', value: 'dp', options: [['dp', 'O(n²)：L[i] 以第 i 個結尾'], ['tail', 'O(n lg n)：tail 陣列 + 二分搜尋']] },
    { id: 'a', label: '數列', value: '3 1 4 1 5 9 2 6', wide: true }],
  presets: [{ name: 'O(n²)：課本的例子', v: { mode: 'dp', a: '3 1 4 1 5 9 2 6' } }, { name: 'O(n²)：填空那題（對答案）', v: { mode: 'dp', a: '5 2 8 6 3 6 9' } },
    { name: 'tail：課本的例子', v: { mode: 'tail', a: '3 1 4 1 5 9 2 6' } }, { name: 'tail：例題', v: { mode: 'tail', a: '10 9 2 5 3 7 101 18' } }, { name: '例題：10 9 2 5 3 7…', kp: 'al-dp#5', v: { mode: 'tail', a: '10 9 2 5 3 7 101 18' } }],
  build(v) {
    const a = nums(v.a), n = a.length;
    if (n < 2 || n > 12) throw new Error('數列 2 到 12 個');
    const F = [];
    if (v.mode === 'tail') {
      const tail = [], ti = [], prev = Array(n).fill(-1);
      F.push({ mode: 'tail', a, tail: [], note: `tail[k] 記「長度 k+1 的遞增子序列，結尾最小可以是多少」。結尾越小，後面越容易接。tail 一定由小到大。` });
      a.forEach((x, i) => {
        let lo = 0, hi = tail.length; while (lo < hi) { const m = (lo + hi) >> 1; if (tail[m] >= x) hi = m; else lo = m + 1; }
        const app = lo === tail.length, old = tail[lo]; tail[lo] = x; ti[lo] = i; prev[i] = lo ? ti[lo - 1] : -1;
        F.push({ mode: 'tail', a, tail: tail.slice(), cur: i, pos: lo, app, note: `讀 ${x}：` + (app ? (tail.length === 1 ? `tail 是空的，放進去。` : `比 tail 全部都大，接在最後：長度 ${tail.length} 的遞增子序列出現了。`) : old === x ? `二分搜尋：第一個 ≥ ${x} 的是 tail[${lo}] = ${old}，一樣大，沒變。` : `二分搜尋：第一個 ≥ ${x} 的是 tail[${lo}] = ${old}，換成 ${x}（長度 ${lo + 1} 的結尾變更小）。`) });
      });
      const path = []; for (let i = ti[tail.length - 1]; i >= 0; i = prev[i]) path.unshift(i);
      const valid = tail.every((x, k) => x === a[path[k]]);
      F.push({ mode: 'tail', a, tail: tail.slice(), path, end: true, note: `tail 長度 ${tail.length}，LIS 長度就是 ${tail.length}。` + (valid ? `這次 tail [${tail.join(', ')}] 剛好也是一個真的子序列。` : `但 tail [${tail.join(', ')}] 不是真的子序列（順序不對）。要拿到真的 LIS，每個數記「放進去時，前一格是誰」，往回走：${path.map(i => a[i]).join(', ')}（綠）。`) });
      return F;
    }
    const L = Array(n).fill(null), P = Array(n).fill(-1);
    F.push({ mode: 'dp', a, L: L.slice(), P: P.slice(), note: `L[i] = 以第 i 個結尾的最長遞增子序列長度。往前看所有比 a[i] 小的，挑 L 最大的接上去，再加 1。` });
    for (let i = 0; i < n; i++) {
      let b = -1; for (let j = 0; j < i; j++) if (a[j] < a[i] && (b < 0 || L[j] > L[b])) b = j;
      L[i] = b < 0 ? 1 : L[b] + 1; P[i] = b;
      const cand = [...Array(i).keys()].filter(j => a[j] < a[i]);
      F.push({ mode: 'dp', a, L: L.slice(), P: P.slice(), cur: i, best: b, note: `第 ${i} 個 ${a[i]}：` + (b < 0 ? (i ? `前面沒有比 ${a[i]} 小的（淡掉的都接不上），L[${i}] = 1。` : `只有自己，L[0] = 1。`) : `前面比 ${a[i]} 小的有 ${cand.map(j => a[j]).join('、')}，L 最大的是 ${a[b]}（L = ${L[b]}），接在它後面：L[${i}] = ${L[b]} + 1 = ${L[i]}。`) });
    }
    let m = 0; L.forEach((x, i) => { if (x > L[m]) m = i; });
    const path = []; for (let i = m; i >= 0; i = P[i]) path.unshift(i);
    F.push({ mode: 'dp', a, L: L.slice(), P: P.slice(), path, end: true, note: `答案是 L 的最大值 ${L[m]}（在第 ${m} 個）。從那格順著「從哪來」往回走：${path.map(i => a[i]).join(', ')}。比了約 n²/2 次；換 tail 做法只要 O(n lg n)。` });
    return F;
  },
  render(f, st) {
    const n = f.a.length, w = Math.min(46, Math.floor(330 / n)), X = i => 10 + i * w + (w - 6) / 2, on = new Set(f.path || []);
    if (f.mode === 'tail') {
      const top = LF.cells(f.a, i => on.has(i) ? 'on mid' : i === f.cur ? 'on' : f.cur != null && i > f.cur ? 'off' : '', { w, idx: true });
      const tl = f.tail.length ? LF.cells(f.tail, k => k === f.pos ? 'on' : f.end && f.tail[k] !== f.a[f.path[k]] ? 'bad' : '', { w, lab: k => `長 ${k + 1}` }) : '<p class="lm-cap">tail：空</p>';
      st.innerHTML = `<div class="wp-h">數列</div>${top}<div class="wp-h">tail</div>${tl}<p class="lm-cap">藍：這一步讀的數、tail 裡被換掉或新接上的那格　綠：真的 LIS　紅：tail 裡跟真的 LIS 不一樣的</p>`;
      return;
    }
    let s = '';
    const y = 60, done = i => f.L[i] != null;
    if (f.cur != null && f.best >= 0) { const x1 = X(f.best), x2 = X(f.cur), h = Math.min(46, 14 + (x2 - x1) / 5); s += `<path class="lis-arc" d="M${x1} ${y - 2} C ${x1} ${y - 2 - h}, ${x2} ${y - 2 - h}, ${x2} ${y - 4}" ${LP.me('lis', 'ps-on')}/>`; }
    if (f.path) for (let k = 1; k < f.path.length; k++) { const x1 = X(f.path[k - 1]), x2 = X(f.path[k]), h = Math.min(46, 14 + (x2 - x1) / 5); s += `<path class="lis-arc good" d="M${x1} ${y - 2} C ${x1} ${y - 2 - h}, ${x2} ${y - 2 - h}, ${x2} ${y - 4}" ${LP.me('lis', 'good')}/>`; }
    f.a.forEach((v, i) => {
      const c = on.has(i) ? 'on mid' : i === f.cur ? 'on' : i === f.best ? 'rd' : f.cur != null && i < f.cur && f.a[i] >= f.a[f.cur] ? 'off' : '';
      s += `<g class="lm-cell ${c}"><rect x="${10 + i * w}" y="${y}" width="${w - 6}" height="40" rx="6"/><text class="v" x="${X(i)}" y="${y + 27}" style="font-size:16px">${v}</text></g>`;
      s += LM.text(X(i), y + 58, done(i) ? f.L[i] : '', 'lis-L') + LM.text(X(i), y + 76, i, 'am');
    });
    s = LP.mk('lis') + LM.text(4, y + 58, 'L', 'lis-k', 'start') + s;
    st.innerHTML = LM.W(n * w + 20, y + 86, s) + `<p class="lm-cap">藍：現在算的　藍虛線：接在它後面的那個　淡：比它大、接不上　綠：往回走出來的 LIS</p>`;
  },
});

/* ============ Trie（資結：ds-btree#4） ============
   兩圈＝這裡是一個字的結尾（不一定是葉子）。藍＝這一步走過的路、藍虛線＝這一步新長出來的節點、綠＝查到、紅＝走不下去。 */
Labs.reg({
  id: 'trie', title: 'Trie：一個字母走一步', subject: 'ds', lessons: ['ds-btree'],
  desc: '一個字母一個字母往下長，共用開頭就共用路。查長度 m 的字只走 m 步，跟存了幾個字無關；走到前綴那個節點，下面整棵就是所有候選',
  form: [{ id: 'w', label: '要放的字（空白分隔，最多 8 個）', value: 'cat car dog', wide: true }, { id: 'q', label: '查詢（ten＝整個字，te*＝前綴）', value: 'ca* cow', wide: true }],
  presets: [{ name: 'cat、car、dog（上圖）', v: { w: 'cat car dog', q: 'ca* cow' } }, { name: 'to、tea、ten、in（對答案）', v: { w: 'to tea ten in', q: 'te* te' } },
    { name: 'car、cat、cart、dog（剛剛的寫題）', v: { w: 'car cat cart dog', q: 'car ca*' } }, { name: 'banana 的所有後綴', v: { w: 'banana anana nana ana na a', q: 'nan* nab*' } }],
  build(v) {
    const W = (v.w || '').trim().toLowerCase().split(/[\s,]+/).filter(Boolean), Q = (v.q || '').trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (!W.length || W.length > 8 || W.some(x => !/^[a-z]{1,7}$/.test(x))) throw new Error('1 到 8 個字，每個 1 到 7 個小寫英文字母');
    if (Q.length > 4 || Q.some(x => !/^[a-z]{1,7}\*?$/.test(x))) throw new Error('查詢最多 4 個，像 ten 或 te*');
    const N = [{ id: 0, ch: '根', kids: [], par: -1, born: -1, end: Infinity }];
    const kid = (u, c) => N[u].kids.map(k => N[k]).find(x => x.ch === c);
    const ins = W.map((w, t) => { let u = 0; const path = [0], fresh = []; for (const c of w) { let x = kid(u, c); if (!x) { x = { id: N.length, ch: c, kids: [], par: u, born: t, end: Infinity }; N.push(x); N[u].kids.push(x.id); N[u].kids.sort((a, b) => N[a].ch < N[b].ch ? -1 : 1); fresh.push(x.id); } u = x.id; path.push(u); } const dup = N[u].end <= t; N[u].end = Math.min(N[u].end, t); return { path, fresh, dup }; });
    const F = [], cnt = t => N.filter(x => x.born <= t).length;
    F.push({ N, t: -1, note: `從只有一個根開始。每個字一個字母一個字母往下走：有這個孩子就走過去，沒有就長一個新的。` });
    ins.forEach((r, t) => F.push({ N, t, path: r.path, fresh: r.fresh, note: `放 ${W[t]}：` + (r.fresh.length ? (r.fresh.length < W[t].length ? `前 ${W[t].length - r.fresh.length} 個字母的路已經有了，共用；新長 ${r.fresh.length} 個節點。` : `沒有共用的開頭，新長 ${r.fresh.length} 個節點。`) : `路全部都有了，只要在最後那個節點做結尾記號（兩圈）。`) + `現在連根共 ${cnt(t)} 個節点。`.replace('節点', '節點') }));
    const T = W.length - 1, words = u => { const out = [], go = (x, s) => { if (N[x].end <= T) out.push(s); N[x].kids.forEach(k => go(k, s + N[k].ch)); }; go(u, W.length ? '' : ''); return out; };
    for (const q of Q) {
      const pre = q.endsWith('*'), s = pre ? q.slice(0, -1) : q; let u = 0; const path = [0]; let miss = -1;
      for (let i = 0; i < s.length; i++) { const x = kid(u, s[i]); if (!x) { miss = i; break; } u = x.id; path.push(u); }
      if (miss >= 0) { F.push({ N, t: T, path, bad: u, note: `查 ${q}：走了 ${miss} 步到「${s.slice(0, miss) || '根'}」，沒有 ${s[miss]} 這個孩子 → ${pre ? '沒有字用這個開頭' : '不在'}。最多只走 ${s.length} 步，跟存了幾個字無關。` }); continue; }
      if (!pre) { const ok = N[u].end <= T; F.push({ N, t: T, path, hit: ok ? u : -1, bad: ok ? -1 : u, note: `查 ${q}：走 ${s.length} 步到了，` + (ok ? `這個節點有結尾記號 → 在。` : `但這個節點沒有結尾記號 → ${q} 不是存進去的字（只是別的字的開頭）。`) }); continue; }
      const sub = []; (function go(x) { sub.push(x); N[x].kids.forEach(go); })(u);
      const ws = words(u).map(t => s + t);
      F.push({ N, t: T, path, sub, note: `查開頭是 ${s} 的字：走 ${s.length} 步到這個節點，下面整棵子樹（綠）就是答案：${ws.join('、')}。雜湊表只能一個一個試。` });
    }
    // Patricia：只有一個孩子、又不是結尾的節點，跟孩子併成一條
    const C = [], mk = (x, lab, par) => { const id = C.length; C.push({ id, ch: lab, kids: [], par, end: N[x].end <= T ? 0 : Infinity, born: -1 }); return id; };
    (function go(x, cid) { for (const k of N[x].kids) { let y = k, lab = N[k].ch; while (N[y].kids.length === 1 && !(N[y].end <= T)) { y = N[y].kids[0]; lab += N[y].ch; } const nid = mk(y, lab, cid); C[cid].kids.push(nid); go(y, nid); } })(0, mk(0, '根', -1));
    F.push({ N: C, t: T, end: true, wide: true, note: `壓縮成 Patricia：只有一個孩子、又不是結尾的節點，跟孩子併成一條邊（存一段字串）。節點從 ${cnt(T)} 個變 ${C.length} 個。` });
    return F;
  },
  render(f, st) {
    const N = f.N, live = x => x.born <= f.t, L = {}, lw = x => Math.max(26, 9 * x.ch.length + 12);
    let leaf = 0; const dy = 46, sx = 44;
    (function lay(u, d) { const ks = N[u].kids.filter(k => live(N[k])); if (!ks.length) { const un = Math.max(1, (lw(N[u]) + 14) / sx); L[u] = { x: leaf + (un - 1) / 2, y: d }; leaf += un; return; } ks.forEach(k => lay(k, d + 1)); L[u] = { x: (L[ks[0]].x + L[ks[ks.length - 1]].x) / 2, y: d }; })(0, 0);
    const X = u => 30 + L[u].x * sx, Y = u => 22 + L[u].y * dy, ps = new Set(f.path || []), fr = new Set(f.fresh || []), sb = new Set(f.sub || []);
    let e = '', s = '', maxD = 0;
    N.forEach(x => { if (!live(x) || x.par < 0) return; const on = ps.has(x.id) && ps.has(x.par), g = sb.has(x.id) && sb.has(x.par) || (on && f.hit === x.id); e += LM.line(X(x.par), Y(x.par), X(x.id), Y(x.id), 'tr-e' + (g || (on && sb.has(x.id)) ? ' good' : on ? ' on' : '')).replace('<line', `<line data-a="${x.par}" data-b="${x.id}"`); });
    N.forEach(x => {
      if (!live(x)) return; maxD = Math.max(maxD, L[x.id].y);
      const c = x.id === f.bad ? 'bad' : sb.has(x.id) || x.id === f.hit ? 'on mid' : fr.has(x.id) ? 'rd' : ps.has(x.id) ? 'on' : '', w = lw(x), en = x.end <= f.t;
      // 每個節點一個 data-k（節點編號）：插入新字、樹變寬重新置中時，舊節點滑到新位置
      s += `<g data-k="${x.id}">` + (en ? `<rect class="tr-ring" x="${X(x.id) - w / 2 - 4}" y="${Y(x.id) - 17}" width="${w + 8}" height="34" rx="11"/>` : '');
      s += `<g class="lm-cell ${c}"><rect x="${X(x.id) - w / 2}" y="${Y(x.id) - 13}" width="${w}" height="26" rx="8"/></g>` + LM.text(X(x.id), Y(x.id) + 5, x.ch, 'tr-t') + '</g>';
    });
    const Wd = 60 + (leaf - 1) * sx;
    st.innerHTML = LM.W(Math.max(200, Wd), 44 + maxD * dy, e + s) + `<p class="lm-cap">兩圈：字的結尾　藍：走過的路　藍虛線：新長的　綠：查到　紅：走不下去</p>`;
  },
});

/* ============ 圖著色（離散：dm-graph#5） ============
   著色的顏色本身就是內容：第 1～5 色用青、粉、金、紫、橘（刻意避開藍綠紅，那三個留給「現在／答案／錯」），點裡也寫色號。藍框＝現在塗的點。 */
const CG = {
  g: {
    path3: { nm: '路徑 a–b–c', V: ['a', 'b', 'c'], P: [[0, .5], [1, .5], [2, .5]], E: 'a-b b-c', f: ['樹：k(k−1)^(n−1)', k => k * (k - 1) ** 2] },
    tri: { nm: '三角形 K₃', V: ['1', '2', '3'], P: [[0, 1], [1, 1], [.5, .13]], E: '1-2 2-3 3-1', f: ['K₃：k(k−1)(k−2)', k => k * (k - 1) * (k - 2)] },
    sq: { nm: '正方形 C₄', V: ['a', 'b', 'c', 'd'], P: [[0, 0], [1, 0], [1, 1], [0, 1]], E: 'a-b b-c c-d d-a', f: ['環：(k−1)⁴ + (k−1)', k => (k - 1) ** 4 + (k - 1)] },
    c5: { nm: '五邊形 C₅', V: ['1', '2', '3', '4', '5'], P: [[.5, 0], [1, .36], [.81, .95], [.19, .95], [0, .36]], E: '1-2 2-3 3-4 4-5 5-1', f: ['環：(k−1)⁵ − (k−1)', k => (k - 1) ** 5 - (k - 1)] },
    k4: { nm: 'K₄（畫成平面）', V: ['1', '2', '3', '4'], P: [[.5, 0], [0, .9], [1, .9], [.5, .6]], E: '1-2 1-3 2-3 1-4 2-4 3-4', f: ['K₄：k(k−1)(k−2)(k−3)', k => k * (k - 1) * (k - 2) * (k - 3)] },
    crown: { nm: '二分圖（皇冠）', V: ['a1', 'b1', 'a2', 'b2', 'a3', 'b3'], P: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], E: 'a1-b2 a1-b3 a2-b1 a2-b3 a3-b1 a3-b2' },
    wheel: { nm: '輪子（中心＋五邊形）', V: ['0', '1', '2', '3', '4', '5'], P: [[.5, .5], [.5, 0], [1, .36], [.81, .95], [.19, .95], [0, .36]], E: '0-1 0-2 0-3 0-4 0-5 1-2 2-3 3-4 4-5 5-1' },
  },
  get(id) { const G = CG.g[id]; if (!G) throw new Error('沒有這個圖'); const n = G.V.length, ix = Object.fromEntries(G.V.map((v, i) => [v, i])), E = G.E.split(' ').map(e => e.split('-').map(v => ix[v])), A = G.V.map(() => []); E.forEach(([u, v]) => { A[u].push(v); A[v].push(u); }); return Object.assign({}, G, { n, E, A, ix }); },
  all(G, k) { const out = [], c = Array(G.n).fill(0); (function go(i) { if (i === G.n) { out.push(c.slice()); return; } for (let x = 1; x <= k; x++) if (G.A[i].every(j => j > i || c[j] !== x)) { c[i] = x; go(i + 1); } c[i] = 0; })(0); return out; },
  chi(G) { for (let k = 1; k <= G.n; k++) { let ok = false; const c = Array(G.n).fill(0); (function go(i) { if (ok) return; if (i === G.n) { ok = true; return; } for (let x = 1; x <= k && !ok; x++) if (G.A[i].every(j => j > i || c[j] !== x)) { c[i] = x; go(i + 1); } })(0); if (ok) return k; } return G.n; },
  omega(G) { let b = 1; for (let m = 1; m < 1 << G.n; m++) { const S = [...Array(G.n).keys()].filter(i => m >> i & 1); if (S.length > b && S.every((u, i) => S.slice(i + 1).every(v => G.A[u].includes(v)))) b = S.length; } return b; },
  svg(G, col, opt = {}) {
    const s = opt.s || 110, r = opt.r || 16, xs = G.P.map(p => p[0]), W = (Math.max(...xs)) * s + 2 * r + 8, H = Math.max(...G.P.map(p => p[1])) * s + 2 * r + 8, X = i => r + 4 + G.P[i][0] * s, Y = i => r + 4 + G.P[i][1] * s;
    let e = G.E.map(([u, v]) => LM.line(X(u), Y(u), X(v), Y(v), 'cg-e')).join('');
    G.V.forEach((v, i) => { const c = col[i]; e += `<circle class="cg-n${c ? ' cl-' + c : ''}${i === opt.cur ? ' cur' : ''}${opt.nb && opt.nb.includes(i) ? ' nb' : ''}" cx="${X(i)}" cy="${Y(i)}" r="${r}"/>` + (opt.tiny ? '' : LM.text(X(i), Y(i) + 5, c ? c : v, 'cg-t')) + (opt.tiny || !c ? '' : LM.text(X(i) + r + 2, Y(i) - r + 6, v, 'cg-v', 'start')); });
    return opt.tiny ? `<svg class="lm cg-th" viewBox="0 0 ${W} ${H}" width="${W * .42}" height="${H * .42}">${e}</svg>` : LM.W(W + 14, H, e);
  },
};
Labs.reg({
  id: 'color', title: '圖著色：相鄰不同色，最少幾色、有幾種塗法', subject: 'dm', lessons: ['dm-graph'],
  desc: '貪婪著色：照順序，每個點塗鄰居沒用過的最小色號，最多用 Δ+1 色，但不一定最少。數塗法：把所有 k 色著色列出來，個數就是色多項式 P(G, k)',
  form: [{ id: 'mode', label: '做什麼', type: 'select', value: 'greedy', options: [['greedy', '貪婪著色（照順序塗）'], ['count', '列出所有 k 色塗法']] },
    { id: 'g', label: '圖', type: 'select', value: 'tri', options: Object.entries(CG.g).map(([k, g]) => [k, g.nm]) }, { id: 'k', label: '幾種顏色（列塗法用）', type: 'number', value: '3', size: 3 }],
  presets: [{ name: '三角形要 3 色', v: { mode: 'greedy', g: 'tri' } }, { name: '正方形 2 色就夠', v: { mode: 'greedy', g: 'sq' } }, { name: 'K₄ 是平面圖（剛剛的選擇）', v: { mode: 'greedy', g: 'k4' } },
    { name: '順序不好：二分圖用了 3 色', v: { mode: 'greedy', g: 'crown' } }, { name: '路徑 4 色（對答案）', v: { mode: 'count', g: 'path3', k: '4' } },
    { name: 'K₃ 代 k=3（剛剛的寫題）', v: { mode: 'count', g: 'tri', k: '3' } }, { name: '正方形 3 色（例題）', v: { mode: 'count', g: 'sq', k: '3' } }, { name: '例題：正方形 C₄ 塗 3 色', kp: 'dm-graph#5', v: { mode: 'count', g: 'sq', k: '3' } }],
  build(v) {
    const G = CG.get(v.g), F = [];
    if (v.mode === 'count') {
      const k = Math.floor(+v.k); if (!(k >= 1 && k <= 5)) throw new Error('顏色 1 到 5 種');
      const all = CG.all(G, k), by = c => all.filter(x => x[0] === c);
      F.push({ mode: 'count', G, k, list: [], note: `用 ${k} 種顏色塗 ${G.nm}，相鄰不同色，有幾種塗法？一種一種列出來數。先看 ${G.V[0]} 塗哪一色。` });
      let acc = [];
      for (let c = 1; c <= k; c++) { const L = by(c); acc = acc.concat(L); F.push({ mode: 'count', G, k, list: acc.slice(), last: L.length, note: `${G.V[0]} 塗第 ${c} 色：${L.length} 種。` + (c === 2 ? `每一色都一樣多（換個顏色名字而已），所以總數 = ${k} × ${L.length}。` : '') }); }
      F.push({ mode: 'count', G, k, list: all, end: true, note: `共 ${all.length} 種。` + (G.f ? `公式 ${G.f[0]}，代 k = ${k}：${G.f[1](k)}。${G.f[1](k) === all.length ? '一樣。' : ''}` : '') + (all.length === 0 ? `${k} 色不夠：色數比 ${k} 大。` : '') });
      return F;
    }
    const col = Array(G.n).fill(0), Δ = Math.max(...G.A.map(a => a.length)), ω = CG.omega(G), χ = CG.chi(G);
    F.push({ mode: 'greedy', G, col: col.slice(), note: `照 ${G.V.join('、')} 的順序塗：每個點看鄰居用過哪些色號，挑沒用過的最小號。最大度數 Δ = ${Δ}，所以最多 Δ + 1 = ${Δ + 1} 色。` });
    for (let i = 0; i < G.n; i++) {
      const used = [...new Set(G.A[i].map(j => col[j]).filter(Boolean))].sort((a, b) => a - b); let c = 1; while (used.includes(c)) c++; col[i] = c;
      F.push({ mode: 'greedy', G, col: col.slice(), cur: i, nb: G.A[i], note: `${G.V[i]}：鄰居 ${G.A[i].map(j => G.V[j]).join('、')}` + (used.length ? ` 已經用了第 ${used.join('、')} 色` : ' 都還沒塗') + ` → 塗第 ${c} 色。` });
    }
    const m = Math.max(...col);
    F.push({ mode: 'greedy', G, col: col.slice(), end: true, note: `用了 ${m} 色。下界：最大的兩兩相連的一群有 ${ω} 個點，至少 ${ω} 色；上界 Δ + 1 = ${Δ + 1}。` + (m === χ ? `色數 χ = ${χ}。` : `但其實 χ = ${χ}：貪婪的結果看順序，順序不好就會多用。`) + (v.g === 'k4' ? 'K₄ 畫得平（沒有交叉），卻要 4 色：平面圖不一定 3 色夠，4 色一定夠。' : v.g === 'tri' || v.g === 'c5' ? '奇數環不能 2 色。' : v.g === 'sq' ? '偶數環是二分圖，2 色就夠。' : '') });
    return F;
  },
  render(f, st) {
    const G = f.G;
    if (f.mode === 'count') {
      const MAX = 60, L = f.list.slice(0, MAX), lastFrom = f.last != null ? f.list.length - f.last : -1;
      const th = L.map((c, i) => `<span class="cg-cell${i >= lastFrom && lastFrom >= 0 ? ' new' : ''}">${CG.svg(G, c, { tiny: true, s: 60, r: 10 })}</span>`).join('');
      st.innerHTML = `<div class="cg-big">${CG.svg(G, Array(G.n).fill(0))}</div><p class="wp-op">共 <b>${f.list.length}</b> 種${f.list.length > MAX ? `（只畫前 ${MAX} 個）` : ''}</p><div class="cg-grid">${th}</div><p class="lm-cap">色號 1～${f.k}：${[...Array(f.k)].map((_, i) => `<span class="cg-sw cl-${i + 1}"></span>${i + 1}`).join('　')}　藍框：這一步新加的</p>`;
      return;
    }
    st.innerHTML = CG.svg(G, f.col, { cur: f.cur, nb: f.nb }) + `<p class="lm-cap">點裡的數字＝色號（旁邊小字是點的名字）　藍框：現在塗的點　藍虛線：它的鄰居</p>`;
  },
});

/* ============ 二項式係數：Pascal 三角形和「挑括號」（離散：dm-counting#2） ============
   tri：一列一列長出來；藍＝上面那兩個、綠＝它們加起來的那格。pick：(x+y)^n 的每一項＝每個括號挑 x 或 y；綠＝剛好挑 k 個 x 的。 */
const PSC = { sup: n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''), term: (a, b) => (a ? 'x' + (a > 1 ? PSC.sup(a) : '') : '') + (b ? 'y' + (b > 1 ? PSC.sup(b) : '') : '') || '1' };
Labs.reg({
  id: 'pascal', title: '二項式係數：上面兩個相加、n 個括號挑 k 個', subject: 'dm', lessons: ['dm-counting'],
  desc: 'C(n, k) = C(n−1, k−1) + C(n−1, k)：看小明有沒有被選。(x+y)^n 展開時 x^k y^(n−k) 的係數＝n 個括號裡挑 k 個拿 x 的方法數',
  form: [{ id: 'mode', label: '看什麼', type: 'select', value: 'pick', options: [['pick', '(x+y)^n：每個括號挑 x 或 y'], ['tri', 'Pascal 三角形一列一列長']] },
    { id: 'n', label: 'n', type: 'number', value: '3', size: 3 }, { id: 'k', label: 'k', type: 'number', value: '2', size: 3 }],
  presets: [{ name: '(x+y)³ 的 x²y', v: { mode: 'pick', n: '3', k: '2' } }, { name: 'x²y³ 的係數（對答案）', v: { mode: 'pick', n: '5', k: '2' } },
    { name: '三角形：6 = 3 + 3（上圖）', v: { mode: 'tri', n: '4', k: '2' } }, { name: '三角形：C(7, 3)（剛剛的選擇）', v: { mode: 'tri', n: '7', k: '3' } }],
  build(v) {
    const n = Math.floor(+v.n), k = Math.floor(+v.k), F = [];
    const C = [[1]]; for (let r = 1; r <= Math.max(n, 1); r++) { C.push([]); for (let j = 0; j <= r; j++) C[r].push((C[r - 1][j - 1] || 0) + (C[r - 1][j] || 0)); }
    if (v.mode === 'tri') {
      if (!(n >= 1 && n <= 9)) throw new Error('n 從 1 到 9'); if (!(k >= 0 && k <= n)) throw new Error(`k 從 0 到 ${n}`);
      for (let r = 0; r <= n; r++) F.push({ mode: 'tri', C, rows: r, note: r === 0 ? '最上面一列是 C(0, 0) = 1。每一列頭尾都是 1，中間每格＝左上＋右上。' : `第 ${r} 列：${C[r].join('、')}。` });
      const inner = k > 0 && k < n;
      F.push({ mode: 'tri', C, rows: n, t: [n, k], note: inner ? `C(${n}, ${k}) = C(${n - 1}, ${k - 1}) + C(${n - 1}, ${k}) = ${C[n - 1][k - 1]} + ${C[n - 1][k]} = ${C[n][k]}。白話：${n} 人選 ${k} 個，小明被選（剩 ${n - 1} 人選 ${k - 1} 個）＋小明沒被選（剩 ${n - 1} 人選 ${k} 個）。` : `C(${n}, ${k}) 在邊上，就是 1：只有一種選法。` });
      F.push({ mode: 'tri', C, rows: n, sums: true, end: true, note: `每一列加起來：${C.slice(0, n + 1).map(r => r.reduce((a, b) => a + b, 0)).join('、')}，剛好是 2 的次方。第 ${n} 列的和 = ${n} 個東西所有子集合的個數 = 2${PSC.sup(n)} = ${2 ** n}。` });
      return F;
    }
    if (!(n >= 1 && n <= 5)) throw new Error('n 從 1 到 5（2^n 種挑法要畫得下）'); if (!(k >= 0 && k <= n)) throw new Error(`k 從 0 到 ${n}`);
    const all = []; for (let m = (1 << n) - 1; m >= 0; m--) { let s = ''; for (let i = n - 1; i >= 0; i--) s += m >> i & 1 ? 'x' : 'y'; all.push(s); }
    const cx = s => [...s].filter(c => c === 'x').length; all.sort((a, b) => cx(b) - cx(a) || (a < b ? -1 : 1));
    F.push({ mode: 'pick', n, k, all, show: 0, note: `(x+y)${PSC.sup(n)} = ${Array(n).fill('(x+y)').join('')}。乘開時，每個括號挑 x 或 y 其中一個，乘起來就是一項。` });
    F.push({ mode: 'pick', n, k, all, show: 1, note: `每個括號 2 種挑法，${n} 個括號共 2${PSC.sup(n)} = ${2 ** n} 種挑法，每一種是一項。照挑了幾個 x 排好。` });
    F.push({ mode: 'pick', n, k, all, show: 2, note: `挑到剛好 ${k} 個 x（其他 ${n - k} 個是 y）的，乘起來都是 ${PSC.term(k, n - k)}。有 ${C[n][k]} 種（綠）＝從 ${n} 個括號裡挑 ${k} 個拿 x：C(${n}, ${k}) = ${C[n][k]}。這就是係數。` });
    F.push({ mode: 'pick', n, k, all, show: 3, end: true, note: `每一組的個數：${C[n].join('、')}，就是 Pascal 三角形第 ${n} 列；全部加起來 = 2${PSC.sup(n)} = ${2 ** n}。` });
    return F;
  },
  render(f, st) {
    if (f.mode === 'tri') {
      const N = f.C.length - 1, R = f.rows, w = Math.min(40, Math.floor(262 / (N + 1))), W = (N + 1) * w + 78, H = (R + 1) * 34 + 8, cx = (N + 1) * w / 2 + 10;
      let s = '';
      for (let r = 0; r <= R; r++) f.C[r].forEach((x, j) => {
        const X = cx + (j - r / 2) * w, Y = 6 + r * 34, t = f.t, par = t && r === t[0] - 1 && (j === t[1] - 1 || j === t[1]), me = t && r === t[0] && j === t[1];
        const c = me ? 'on mid' : par ? 'on' : r === R && !t && !f.sums && R > 0 ? 'rd' : '';
        s += `<g class="lm-cell ${c}"><rect x="${X - w / 2 + 2}" y="${Y}" width="${w - 4}" height="28" rx="6"/></g>` + LM.text(X, Y + 19, x, 'ps-v');
        if (f.sums && j === r) s += LM.text((N + 1) * w + 30, Y + 19, '= ' + (2 ** r), 'ps-s', 'start');
      });
      st.innerHTML = LM.W(W, H, s) + `<p class="lm-cap">${f.t ? '藍：上面那兩格　綠：加起來的那格' : f.sums ? '右邊：這一列的和' : '藍虛線：這一步新長的一列（每格＝左上＋右上）'}</p>`;
      return;
    }
    const cx = s => [...s].filter(c => c === 'x').length;
    if (!f.show) { st.innerHTML = `<p class="wp-op ps-br">${Array(f.n).fill('(x+y)').join('')}</p>`; return; }
    const groups = []; for (let m = f.n; m >= 0; m--) groups.push(f.all.filter(s => cx(s) === m));
    st.innerHTML = `<p class="wp-op ps-br">${Array(f.n).fill('(x+y)').join('')}</p>` + groups.map(g => {
      const m = cx(g[0]), hit = f.show >= 2 && m === f.k, dim = f.show === 2 && m !== f.k;
      return `<div class="ps-row${dim ? ' dim' : ''}"><span class="ps-lab">${PSC.term(m, f.n - m)}</span><span class="ps-chips">${g.map(s => `<span class="ps-c${hit ? ' ok' : ''}">${[...s].map(c => c === 'x' ? '<b>x</b>' : '<i>y</i>').join('')}</span>`).join('')}</span>${f.show >= 3 || hit ? `<span class="ps-n">${g.length}</span>` : ''}</div>`;
    }).join('') + `<p class="lm-cap">每一格＝一種挑法（第 i 個字母＝第 i 個括號挑的）　綠：剛好 ${f.k} 個 x</p>`;
  },
});

/* ============ Peterson 和兩個錯的版本（作業系統：os-sync#2） ============
   一步＝某個行程執行一行。藍＝這一步執行的那行、橘＝卡在 while 空轉（白白燒 CPU）、綠＝在臨界區、紅＝兩個一起在臨界區（違反互斥）。 */
const PT = {
  code: {
    peterson: [['flag[i] = true;', 'set', 1], ['turn = j;', 'turn'], ['while (flag[j] && turn == j) ;', 'spin'], ['/* 臨界區 */', 'cs'], ['flag[i] = false;', 'set', 0]],
    turn: [['while (turn == j) ;', 'spin'], ['/* 臨界區 */', 'cs'], ['turn = j;', 'turn']],
    flag: [['flag[i] = true;', 'set', 1], ['while (flag[j]) ;', 'spin'], ['/* 臨界區 */', 'cs'], ['flag[i] = false;', 'set', 0]],
    reorder: [['r = flag[j];  // 讀被提前', 'read'], ['flag[i] = true;', 'set', 1], ['turn = j;', 'turn'], ['while (r && turn == j) ;', 'spin'], ['/* 臨界區 */', 'cs'], ['flag[i] = false;', 'set', 0]],
  },
  nm: { peterson: 'Peterson', turn: '只用 turn', flag: '只用 flag', reorder: 'Peterson，但讀被提前' },
};
Labs.reg({
  id: 'peterson', title: 'Peterson：先舉手，再禮讓', subject: 'os', lessons: ['os-sync'],
  desc: '兩個行程一行一行交錯執行。只用 turn 會違反進展、只用 flag 會互相等到死；Peterson 兩個都用：最後寫 turn 的人讓對方先。CPU 把讀寫對調，Peterson 也會失效',
  form: [{ id: 'alg', label: '做法', type: 'select', value: 'peterson', options: Object.entries(PT.nm) },
    { id: 's', label: '誰先走（0 1 0 1… 一個數字＝那個行程走一行；寫完之後兩個輪流）', value: '0 1 0 1', wide: true },
    { id: 'r0', label: 'P0 要進幾次', type: 'number', value: '1', size: 3 }, { id: 'r1', label: 'P1 要進幾次', type: 'number', value: '1', size: 3 }],
  presets: [{ name: '例題：同時要進', kp: 'os-sync#2', v: { alg: 'peterson', s: '0 1 0 1', r0: '1', r1: '1' } }, { name: 'P0 在等，P1 想一直進（剛剛的選擇）', v: { alg: 'peterson', s: '0 1 1 0 0 1 1 1 1 1 1', r0: '1', r1: '2' } },
    { name: '只用 turn：對方不想進', v: { alg: 'turn', s: '0 0 0', r0: '2', r1: '0' } }, { name: '只用 flag：互相等到死', v: { alg: 'flag', s: '0 1', r0: '1', r1: '1' } },
    { name: '讀被提前：一起進去', v: { alg: 'reorder', s: '0 1 0 1 0 1 0 1 0 1', r0: '1', r1: '1' } }],
  build(v) {
    const C = PT.code[v.alg]; if (!C) throw new Error('沒有這個做法');
    const r = [Math.floor(+v.r0), Math.floor(+v.r1)]; if (!r.every(x => x >= 0 && x <= 3) || r[0] + r[1] === 0) throw new Error('每個行程進 0 到 3 次，至少一個要進');
    const sch = (v.s || '').trim().split(/[\s,]+/).filter(Boolean).map(Number); if (sch.some(x => x !== 0 && x !== 1) || sch.length > 30) throw new Error('誰先走只能寫 0 或 1，最多 30 個');
    const S = { flag: [0, 0], turn: 0, pc: [0, 0], left: r.slice(), rr: [0, 0], in: [0, 0], wait: [0, 0], cut: [0, 0] }, F = [], cs = C.findIndex(l => l[1] === 'cs');
    const cond = i => { const j = 1 - i, t = C[S.pc[i]]; return v.alg === 'turn' ? S.turn === j : v.alg === 'flag' ? !!S.flag[j] : v.alg === 'reorder' ? !!S.rr[i] && S.turn === j : !!S.flag[j] && S.turn === j; };
    const snap = (o) => F.push(Object.assign({ C, alg: v.alg, flag: S.flag.slice(), turn: S.turn, pc: S.pc.slice(), left: S.left.slice(), in: S.in.slice(), wait: S.wait.slice() }, o));
    snap({ note: `flag[0] = flag[1] = false，turn = 0。P0 要進 ${r[0]} 次、P1 要進 ${r[1]} 次。每一步，一個行程執行一行。` });
    const done = i => S.left[i] === 0 && S.pc[i] === 0, stuck = i => C[S.pc[i]][1] === 'spin' && cond(i);
    let k = 0, last = 1, viol = false;
    for (let step = 0; step < 40; step++) {
      const live = [0, 1].filter(i => !done(i)); if (!live.length) { snap({ end: true, note: `兩個都做完了，從頭到尾沒有兩個同時在臨界區。` + [0, 1].filter(x => S.cut[x]).map(x => `P${1 - x} 等的時候，P${x} 先進去了 ${S.cut[x]} 次（bounded waiting：最多 1 次，因為它再來會先寫 turn = ${1 - x} 讓出去）。`).join('') }); break; }
      if (live.every(i => stuck(i) && S.wait[i] >= 1)) { const why = live.length === 2 ? `兩個都卡在 while，而且誰都不會再改 flag 或 turn：互相等到死（deadlock）。` : `P${live[0]} 卡在 while，但能讓它過的 P${1 - live[0]} 已經不想進了，永遠不會改 ${v.alg === 'turn' ? 'turn' : 'flag'}：違反「進展」（沒人在臨界區，想進的卻進不去）。`; snap({ end: true, bad: true, note: why }); break; }
      let i = k < sch.length ? sch[k++] : live.length === 1 ? live[0] : 1 - last;
      if (done(i)) i = 1 - i; last = i;
      const j = 1 - i, [txt, op, val] = C[S.pc[i]], P = `P${i}`;
      let note = '', hl = '';
      if (op === 'set') { S.flag[i] = val; note = `${P}：flag[${i}] = ${val ? 'true' : 'false'}${val ? '（我想進）' : '（我用完了）'}。`; hl = 'f' + i; S.pc[i]++; }
      else if (op === 'turn') { S.turn = j; note = `${P}：turn = ${j}${v.alg === 'turn' ? '（換你）' : '（兩個都想進的話，你先）'}。`; hl = 't'; S.pc[i]++; }
      else if (op === 'read') { S.rr[i] = S.flag[j]; note = `${P}：先讀了 flag[${j}] = ${S.flag[j] ? 'true' : 'false'}（CPU 把這個讀搬到寫 flag[${i}] 之前）。`; S.pc[i]++; }
      else if (op === 'spin') { if (cond(i)) { S.wait[i]++; note = `${P}：條件成立，繼續等（空轉第 ${S.wait[i]} 圈）。`; } else { note = `${P}：條件不成立，通過，進臨界區。` + (v.alg === 'peterson' && S.flag[j] ? `（flag[${j}] 是 true，但 turn = ${S.turn} ≠ ${j}：最後寫 turn 的是 P${j}，它讓 P${i} 先。）` : ''); S.pc[i]++; S.wait[i] = 0; } }
      else if (op === 'cs') { S.in[i] = 0; S.pc[i]++; if (S.left[i]) S.left[i]--; note = `${P} 離開臨界區。`; }
      if (S.pc[i] === cs && op !== 'cs') { S.in[i] = 1; if (S.in[j]) { viol = true; note += `　P0、P1 同時在臨界區：違反互斥！` + (v.alg === 'reorder' ? '兩個都用了「舉手之前」讀到的舊 flag。' : ''); } else if (S.wait[j]) { S.cut[i]++; } }
      if (S.pc[i] >= C.length) { S.pc[i] = 0; note += S.left[i] ? `${P} 還要再進 ${S.left[i]} 次，從頭再來。` : `${P} 不想再進了。`; }
      snap({ who: i, hl, bad: viol && S.in[0] && S.in[1], note, end: viol });
      if (viol) break;
      if (step === 39) snap({ end: true, note: '走了 40 步，先停在這裡。' });
    }
    return F;
  },
  render(f, st) {
    const col = i => {
      const spin = f.wait[i] > 0, li = f.C.map((l, n) => `<li class="${n === f.pc[i] ? (f.in[i] ? (f.bad ? 'bad' : 'ok') : spin ? 'wait' : f.who === i ? 'cur' : 'nx') : ''}"><code>${esc(l[0].replace(/\bj\b/g, 1 - i).replace(/\bi\b/g, i))}</code></li>`).join('');
      return `<div class="wp-side pt-side"><div class="wp-h">P${i}<small>${f.left[i] ? `還要進 ${f.left[i]} 次` : '不想進了'}${spin ? `　空轉 ${f.wait[i]} 圈` : ''}</small></div><ol class="cm-code" start="0">${li}</ol></div>`;
    };
    const ch = (t, on, cls) => `<span class="wp-c${on ? ' ' + cls : ''}">${t}</span>`;
    const who = [0, 1].filter(i => f.in[i]);
    st.innerHTML = `<div class="wp-ctr">${ch(`flag[0] <b>${f.flag[0] ? 'true' : 'false'}</b>`, f.hl === 'f0', 'on')}${ch(`flag[1] <b>${f.flag[1] ? 'true' : 'false'}</b>`, f.hl === 'f1', 'on')}${ch(`turn <b>${f.turn}</b>`, f.hl === 't', 'on')}${ch(`臨界區：<b>${who.length ? who.map(i => 'P' + i).join('、') : '空'}</b>`, who.length, who.length > 1 ? 'tl-bad' : 'ok')}</div><div class="wp-wrap">${col(0)}${col(1)}</div><p class="lm-cap">有色條的那行＝下一步要執行的　藍：剛走一步的行程　橘：卡在 while 空轉　綠：在臨界區　紅：兩個一起在</p>`;
  },
});

/* ============ 即時排程：RM 和 EDF 並排跑（作業系統：os-sched#3） ============
   每個工作一種顏色（青、粉、金、紫：跟著色實驗同一組，刻意避開藍綠紅）；紅＝錯過截止時間；虛線＝這一刻。 */
Labs.reg({
  id: 'rtsched', title: '即時排程：RM 和 EDF 同一組工作一起跑', subject: 'os', lessons: ['os-sched'],
  desc: 'RM：週期短的優先權固定比較高；EDF：截止時間近的先做。先算使用率 U 對兩條界線，再看時間軸：RM 超過界線不一定失敗，EDF 只要 U ≤ 1 一定成功',
  form: [{ id: 'ts', label: '工作（週期 執行時間，逗號分隔，最多 4 個）', value: '50 20, 100 35', wide: true }, { id: 'H', label: '畫到時間', type: 'number', value: '100', size: 4 }],
  presets: [{ name: '上圖：50/20、100/35', v: { ts: '50 20, 100 35', H: '100' } }, { name: '填空的 A、B（對答案）', v: { ts: '20 5, 50 10', H: '100' } },
    { name: 'RM 失敗、EDF 成功（剛剛的寫題）', v: { ts: '50 25, 80 35', H: '160' } }, { name: '例題：三個工作', kp: 'os-sched#3', v: { ts: '4 1, 6 2, 12 3', H: '12' } }, { name: 'U > 1：誰都救不了', v: { ts: '10 6, 15 8', H: '30' } }],
  build(v) {
    const T = (v.ts || '').split(',').map(x => x.trim()).filter(Boolean).map(x => nums(x));
    if (!T.length || T.length > 4 || T.some(x => x.length !== 2 || !(x[0] > 0 && x[1] > 0 && x[1] <= x[0] && Number.isInteger(x[0]) && Number.isInteger(x[1])))) throw new Error('每個工作寫「週期 執行時間」（整數、執行 ≤ 週期），最多 4 個');
    const H = Math.floor(+v.H); if (!(H >= 2 && H <= 400)) throw new Error('畫到時間 2 到 400');
    const n = T.length, U = T.reduce((s, [p, t]) => s + t / p, 0), B = n * (2 ** (1 / n) - 1), f3 = x => (Math.round(x * 1000) / 1000).toString();
    const sim = alg => {
      const jobs = [], run = [], miss = [];
      for (let t = 0; t < H; t++) {
        T.forEach(([p, e], i) => { if (t % p === 0) jobs.push({ i, r: t, d: t + p, left: e, k: t / p + 1 }); });
        jobs.forEach(j => { if (j.left > 0 && j.d <= t && !j.missed) { j.missed = true; miss.push({ i: j.i, t: j.d, k: j.k }); } });
        const ready = jobs.filter(j => j.left > 0 && j.r <= t);
        ready.sort(alg === 'rm' ? (a, b) => T[a.i][0] - T[b.i][0] || a.i - b.i || a.r - b.r : (a, b) => a.d - b.d || (run[t - 1] && run[t - 1].j === a ? -1 : run[t - 1] && run[t - 1].j === b ? 1 : a.i - b.i));
        const j = ready[0]; run.push(j ? { i: j.i, j } : null); if (j) { j.left--; if (!j.left) j.done = t + 1; }
      }
      jobs.forEach(j => { if (j.left > 0 && j.d <= H && !j.missed) { j.missed = true; miss.push({ i: j.i, t: j.d, k: j.k }); } });
      return { run, miss, jobs };
    };
    const R = { rm: sim('rm'), edf: sim('edf') }, F = [], P = i => `P${i + 1}`;
    F.push({ T, H, R, now: 0, note: `U = ${T.map(([p, t]) => `${t}/${p}`).join(' + ')} = ${f3(U)}。RM 的保證線 n(2^(1/n) − 1) = ${f3(B)}：${U <= B + 1e-9 ? '在線下，RM 一定排得出來' : U <= 1 ? '超過了，RM 不保證，要畫時間軸看' : 'U > 1，CPU 根本不夠'}。EDF 的線是 1：${U <= 1 + 1e-9 ? 'EDF 一定可以' : 'EDF 也不行'}。` });
    const ev = new Set(); T.forEach(([p]) => { for (let t = p; t < H; t += p) ev.add(t); }); ['rm', 'edf'].forEach(a => R[a].jobs.forEach(j => { if (j.done && j.done < H) ev.add(j.done); }));
    const say = (a, t) => {
      const run = R[a].run, cur = run[t], prev = run[t - 1], rem = j => run.slice(t).filter(x => x && x.j === j).length;
      if (!cur) return 'CPU 閒著';
      if (prev && prev.j !== cur.j && rem(prev.j) > 0) return `${P(cur.i)} 搶走 ${P(prev.i)}（${a === 'rm' ? `週期 ${T[cur.i][0]} < ${T[prev.i][0]}` : `截止 ${cur.j.d} < ${prev.j.d}`}；${P(prev.i)} 還剩 ${rem(prev.j)}）`;
      if (cur.j.d <= t) return `${P(cur.i)} 已經過了截止 ${cur.j.d}，還在補做`;
      const oth = T.map(([p], i) => t % p === 0 && i !== cur.i ? P(i) : '').filter(Boolean);
      if (prev && prev.j === cur.j && oth.length) return `${oth.join('、')} 來了，但 ${P(cur.i)} 繼續（${a === 'rm' ? (T.some(([p], i) => t % p === 0 && i !== cur.i && p === T[cur.i][0]) ? `週期都是 ${T[cur.i][0]}，一樣就不搶` : `${P(cur.i)} 週期 ${T[cur.i][0]} 比較短`) : (T.some(([p], i) => t % p === 0 && i !== cur.i && t + p === cur.j.d) ? `截止都是 ${cur.j.d}，一樣就不搶` : `${P(cur.i)} 截止 ${cur.j.d} 比較早`)}）`;
      return `跑 ${P(cur.i)}`;
    };
    [...ev].sort((a, b) => a - b).forEach(t => {
      const arr = T.map(([p], i) => t % p === 0 ? `${P(i)} 第 ${t / p + 1} 次來` : '').filter(Boolean), fin = ['rm', 'edf'].map(a => R[a].jobs.filter(j => j.done === t).map(j => P(j.i))).map(x => x.join('、'));
      const ms = ['rm', 'edf'].map(a => R[a].miss.filter(m => m.t === t).map(m => P(m.i)).join('、'));
      F.push({ T, H, R, now: t, note: `t = ${t}：` + [arr.join('、'), fin[0] && `RM 做完 ${fin[0]}`, fin[1] && `EDF 做完 ${fin[1]}`].filter(Boolean).join('；') + `。RM：${say('rm', t)}；EDF：${say('edf', t)}。` + ['RM', 'EDF'].map((nm, x) => ms[x] ? `${nm} 的 ${ms[x]} 錯過截止！` : '').join('') });
    });
    const res = a => R[a].miss.length ? `錯過 ${R[a].miss.map(m => `${P(m.i)} 第 ${m.k} 次（截止 ${m.t}）`).join('、')}` : '全部趕上';
    F.push({ T, H, R, now: H, end: true, note: `到 ${H} 為止：RM ${res('rm')}；EDF ${res('edf')}。` + (U > B + 1e-9 && U <= 1 + 1e-9 && !R.rm.miss.length ? 'RM 超過保證線卻排得出來：那條線只是充分條件。' : '') });
    return F;
  },
  render(f, st) {
    const W = 330, x0 = 40, sc = (W - x0 - 6) / f.H, X = t => x0 + t * sc, n = f.T.length;
    let s = '';
    ['rm', 'edf'].forEach((a, r) => {
      const y = 22 + r * 56, run = f.R[a].run;
      s += LM.text(x0 - 6, y + 18, a === 'rm' ? 'RM' : 'EDF', 'rt-l', 'end') + `<rect class="rt-bg" x="${x0}" y="${y}" width="${f.H * sc}" height="26"/>`;
      for (let t = 0; t < Math.min(f.now, f.H);) { const c = run[t]; let u = t; while (u < f.now && u < f.H && run[u] && c && run[u].j === c.j) u++; if (!c) { t++; continue; } s += `<rect class="rt-seg cl-${c.i + 1}" x="${X(t)}" y="${y}" width="${(u - t) * sc}" height="26"/>` + ((u - t) * sc > 18 ? LM.text((X(t) + X(u)) / 2, y + 17, 'P' + (c.i + 1), 'rt-t') : ''); t = u; }
      f.T.forEach(([p], i) => { for (let t = 0; t <= f.H; t += p) s += `<line class="rt-ar cl-${i + 1}" x1="${X(t)}" y1="${y - 4 - i * 4}" x2="${X(t)}" y2="${y}"/>`; });
      f.R[a].miss.filter(m => m.t <= f.now).forEach(m => { s += `<line class="rt-miss" x1="${X(m.t)}" y1="${y - 2}" x2="${X(m.t)}" y2="${y + 30}"/>` + LM.text(X(m.t), y + 40, `P${m.i + 1} 錯過`, 'rt-mt', X(m.t) > W - 30 ? 'end' : X(m.t) < x0 + 24 ? 'start' : 'middle'); });
    });
    s += LM.text(x0, 136, 0, 'rt-a', 'start') + LM.text(X(f.H), 136, f.H, 'rt-a', 'end');
    if (!f.end && f.now > 0) s += `<line class="rt-now" x1="${X(f.now)}" y1="8" x2="${X(f.now)}" y2="116"/>` + LM.text(X(f.now), 136, f.now, 'rt-a');
    const U = f.T.reduce((q, [p, t]) => q + t / p, 0);
    st.innerHTML = `<div class="wp-ctr">${f.T.map(([p, t], i) => `<span class="wp-c"><span class="cg-sw cl-${i + 1}"></span>P${i + 1} 週期 <b>${p}</b> 執行 <b>${t}</b></span>`).join('')}<span class="wp-c">U <b>${(Math.round(U * 1000) / 1000)}</b></span></div>` + LM.W(W, 142, s) + `<p class="lm-cap">上方小刻度：每個工作來的時間（也是上一次的截止）　紅線：錯過截止　虛線：現在</p>`;
  },
});

/* ============ 優先權反轉和 priority inheritance（作業系統：os-sync#6） ============
   L、M、H 各一種顏色（青、粉、紫：跟其他時間軸同一組）；橘＝H 卡著等鎖（白白浪費的時間）；綠＝H 做完那一刻。 */
Labs.reg({
  id: 'pinv', title: '優先權反轉：低的拿著鎖，中的插隊', subject: 'os', lessons: ['os-sync'],
  desc: 'L 拿著鎖，H 要同一把鎖只好等；M 不用鎖，優先權比 L 高，一直搶 L 的 CPU，H 被間接拖住。priority inheritance：L 拿著鎖時暫時借用 H 的優先權，M 就搶不走',
  form: [{ id: 'lt', label: 'L 拿著鎖要跑多久', type: 'number', value: '3', size: 3 }, { id: 'ha', label: 'H 幾點到', type: 'number', value: '1', size: 3 }, { id: 'hw', label: 'H 拿到鎖後跑多久', type: 'number', value: '1', size: 3 },
    { id: 'ma', label: 'M 幾點到', type: 'number', value: '2', size: 3 }, { id: 'mw', label: 'M 要跑多久', type: 'number', value: '5', size: 3 }],
  presets: [{ name: '例題（對答案）', kp: 'os-sync#6', v: { lt: '3', ha: '1', hw: '1', ma: '2', mw: '5' } }, { name: 'M 跑越久，H 等越久', v: { lt: '3', ha: '1', hw: '1', ma: '2', mw: '12' } }, { name: 'M 在 L 放鎖後才來', v: { lt: '2', ha: '1', hw: '2', ma: '3', mw: '4' } }],
  build(v) {
    const lt = +v.lt, ha = +v.ha, hw = +v.hw, ma = +v.ma, mw = +v.mw;
    if (![lt, ha, hw, ma, mw].every(x => Number.isInteger(x) && x >= 0 && x <= 20) || lt < 1 || hw < 1 || mw < 1) throw new Error('都填 0 到 20 的整數（執行時間至少 1）');
    if (ha >= lt) throw new Error('H 要在 L 放鎖之前到，才會撞到鎖（H 幾點到 < L 拿鎖的時間）');
    const sim = inh => {
      const left = { L: lt, M: mw, H: hw }, run = [], hwait = []; let lock = 'L', done = {};
      for (let t = 0; t < 60 && !(done.L != null && done.M != null && done.H != null); t++) {
        const ready = ['H', 'M', 'L'].filter(p => left[p] > 0 && (p !== 'H' || t >= ha) && (p !== 'M' || t >= ma));
        const blockedH = ready.includes('H') && lock === 'L';
        const pr = p => p === 'H' ? 3 : p === 'M' ? 2 : (inh && blockedH ? 3 : 1);
        const cand = ready.filter(p => !(p === 'H' && blockedH)).sort((a, b) => pr(b) - pr(a) || (a === 'L' ? -1 : 1));
        const p = cand[0] || null; run.push(p); hwait.push(blockedH);
        if (p) { left[p]--; if (!left[p]) { done[p] = t + 1; if (p === 'L') lock = null; } }
      }
      return { run, hwait, done };
    };
    const R = { no: sim(false), yes: sim(true) }, F = [], N = Math.max(R.no.run.length, R.yes.run.length);
    F.push({ R, N, now: 0, note: `L 在 t = 0 拿到鎖，總共要跑 ${lt} 才放。H 在 t = ${ha} 到、要同一把鎖；M 在 t = ${ma} 到、不用鎖、要跑 ${mw}。優先權 H > M > L。上：不用 priority inheritance；下：用。` });
    const ev = new Set([ha, ma]); ['no', 'yes'].forEach(k => Object.values(R[k].done).forEach(t => ev.add(t)));
    const say = (k, t) => {
      const r = R[k].run, p = r[t], q = r[t - 1], w = R[k].hwait[t], mReady = t >= ma && !(R[k].done.M <= t);
      if (t >= r.length) return '全部做完';
      if (!p) return 'CPU 閒著';
      if (q && q !== p && R[k].done[q] === t) return `${q} 做完了，換 ${p}` + (w && p === 'L' ? '，H 還在等它放鎖' : '');
      if (p === 'H' && q !== 'H') return 'L 放鎖了，H 拿到鎖開始跑';
      if (p === 'L' && w) return k === 'yes' ? `L 借用 H 的優先權繼續跑${mReady ? '，M 搶不走' : ''}` : 'L 繼續，H 等它放鎖';
      if (p === 'M' && w) return q === 'M' ? 'M 繼續跑，H 還在等' : 'M 搶走 CPU（M 比 L 高），H 還在等 L 的鎖：H 被 M 間接卡住';
      return p === q ? `${p} 繼續` : `跑 ${p}`;
    };
    [...ev].filter(t => t > 0 && t < N).sort((a, b) => a - b).forEach(t => {
      const what = [t === ha && 'H 到了，要鎖', t === ma && 'M 到了'].filter(Boolean).join('、');
      F.push({ R, N, now: t, note: `t = ${t}：${what ? what + '。' : ''}不用：${say('no', t)}；用：${say('yes', t)}。` });
    });
    F.push({ R, N, now: N, end: true, note: `H 完成：不用 priority inheritance 是 t = ${R.no.done.H}，用的話是 t = ${R.yes.done.H}。` + (R.no.done.H > R.yes.done.H ? `不用的時候 H 比 M（t = ${R.no.done.M}）還晚做完：最高優先權的被中優先權的拖住。` : '這次 M 沒有插到 H 前面，兩個一樣。') });
    return F;
  },
  render(f, st) {
    const W = 330, x0 = 54, sc = Math.min(18, (W - x0 - 8) / f.N), X = t => x0 + t * sc, C = { L: 1, M: 2, H: 4 };
    let s = '';
    [['no', '不用'], ['yes', '用繼承']].forEach(([k, nm], r) => {
      const y = 20 + r * 64, R = f.R[k], upto = Math.min(f.now, R.run.length);
      s += LM.text(x0 - 6, y + 18, nm, 'rt-l', 'end') + `<rect class="rt-bg" x="${x0}" y="${y}" width="${f.N * sc}" height="26"/>`;
      for (let t = 0; t < upto;) { const p = R.run[t]; let u = t; while (u < upto && R.run[u] === p) u++; if (p) s += `<rect class="rt-seg cl-${C[p]}" x="${X(t)}" y="${y}" width="${(u - t) * sc}" height="26"/>` + ((u - t) * sc >= 14 ? LM.text((X(t) + X(u)) / 2, y + 17, p, 'rt-t') : ''); t = u; }
      for (let t = 0; t < upto; t++) if (R.hwait[t]) s += `<rect class="pv-w" x="${X(t)}" y="${y + 29}" width="${sc}" height="6"/>`;
      if (R.done.H != null && R.done.H <= f.now) s += `<line class="pv-done" x1="${X(R.done.H)}" y1="${y - 4}" x2="${X(R.done.H)}" y2="${y + 36}"/>` + LM.text(X(R.done.H), y + 48, `H 完成 ${R.done.H}`, 'pv-dt', X(R.done.H) > W - 40 ? 'end' : 'middle');
    });
    s += LM.text(x0, 146, 0, 'rt-a', 'start') + LM.text(X(f.N), 146, f.N, 'rt-a', 'end');
    if (!f.end && f.now > 0) s += `<line class="rt-now" x1="${X(f.now)}" y1="10" x2="${X(f.now)}" y2="134"/>` + LM.text(X(f.now), 146, f.now, 'rt-a');
    st.innerHTML = `<div class="wp-ctr">${[['H', '高'], ['M', '中'], ['L', '低（拿著鎖）']].map(([p, d]) => `<span class="wp-c"><span class="cg-sw cl-${C[p]}"></span>${p} ${d}</span>`).join('')}</div>` + LM.W(W, 152, s) + `<p class="lm-cap">色塊下的橘條：H 卡著等鎖　綠線：H 做完　虛線：現在</p>`;
  },
});

/* ============ 主記憶體組織：一個字寬、多字寬、交錯（計組：co-cache#5） ============
   灰＝送位址、橘＝DRAM 存取（最慢的那段）、白框＝匯流排傳一個字。交錯：幾個 bank 的橘色疊在同一段時間（平行）。 */
Labs.reg({
  id: 'memorg', title: 'miss penalty：搬一整塊要幾個週期', subject: 'co', lessons: ['co-cache'],
  desc: '一個字寬：每個字都存取一次、傳一次；多字寬：一次存取、一次傳完，但貴；交錯：幾個 bank 同時存取，再一個字一個字傳',
  form: [{ id: 'a', label: '送位址（週期）', type: 'number', value: '1', size: 3 }, { id: 'd', label: 'DRAM 存取一次', type: 'number', value: '15', size: 3 },
    { id: 'x', label: '傳一個字', type: 'number', value: '1', size: 3 }, { id: 'w', label: '一塊幾個字', type: 'number', value: '4', size: 3 }],
  presets: [{ name: '上圖：一塊 4 個字', v: { a: '1', d: '15', x: '1', w: '4' } }, { name: '例題：一塊 8 個字', kp: 'co-cache#5', v: { a: '1', d: '20', x: '1', w: '8' } }],
  build(v) {
    const a = +v.a, d = +v.d, x = +v.x, w = +v.w;
    if (![a, d, x].every(q => Number.isInteger(q) && q >= 1 && q <= 40) || !(Number.isInteger(w) && w >= 2 && w <= 8)) throw new Error('週期 1 到 40，一塊 2 到 8 個字');
    const T = { one: a + w * (d + x), wide: a + d + x, il: a + d + w * x }, B = w * 4, f2 = q => (Math.round(q * 100) / 100).toString();
    const base = { a, d, x, w, T };
    return [
      Object.assign({ k: 0, note: `cache 沒中，要從 DRAM 搬一整塊（${w} 個字 = ${B} 位元組）。送位址 ${a}、DRAM 存取一次 ${d}、匯流排傳一個字 ${x}。` }, base),
      Object.assign({ k: 1, note: `一個字寬：每個字都要存取一次、再傳一次，一個接一個：${a} + ${w} × ${d} + ${w} × ${x} = ${T.one}。橘色（存取）佔了大部分。` }, base),
      Object.assign({ k: 2, note: `${w} 個字寬：記憶體和匯流排都做成 ${w} 倍寬，一次存取、一次傳完：${a} + ${d} + ${x} = ${T.wide}。最快，但匯流排和多工器很貴。` }, base),
      Object.assign({ k: 3, note: `${w} 個 bank 交錯：連續的字放在不同 bank，${w} 個 bank 同時存取（橘色疊在一起只花一次 ${d}），再一個字一個字傳：${a} + ${d} + ${w} × ${x} = ${T.il}。匯流排不用變寬。` }, base),
      Object.assign({ k: 4, end: true, note: `頻寬（位元組／週期）：一個字寬 ${B}/${T.one} ≈ ${f2(B / T.one)}；${w} 個字寬 ${B}/${T.wide} ≈ ${f2(B / T.wide)}；交錯 ${B}/${T.il} ≈ ${f2(B / T.il)}。交錯比一個字寬快 ${f2(T.one / T.il)} 倍，拿到寬記憶體 ${Math.round(T.wide / T.il * 100)}% 的頻寬。` }, base),
    ];
  },
  render(f, st) {
    const W = 330, x0 = 78, sc = (W - x0 - 40) / f.T.one, X = t => x0 + t * sc, rows = [['one', '一個字寬'], ['wide', `${f.w} 個字寬`], ['il', `交錯 ${f.w} 個`]];
    let s = '';
    const seg = (t0, len, y, h, cls, lab) => `<rect class="mo-${cls}" x="${X(t0)}" y="${y}" width="${Math.max(1, len * sc)}" height="${h}"/>` + (lab && len * sc > 16 ? LM.text(X(t0) + len * sc / 2, y + h / 2 + 4, lab, 'mo-t') : '');
    rows.forEach(([k, nm], r) => {
      const y = 12 + r * 44, on = f.k === 0 ? false : f.k >= 4 || f.k === r + 1, show = f.k > r;
      s += LM.text(x0 - 6, y + 18, nm, 'mo-l' + (on && f.k < 4 ? ' on' : ''), 'end');
      if (!show) return;
      s += seg(0, f.a, y, 26, 'a', '');
      if (k === 'one') { let t = f.a; for (let i = 0; i < f.w; i++) { s += seg(t, f.d, y, 26, 'd', '存取') + seg(t + f.d, f.x, y, 26, 'x', ''); t += f.d + f.x; } }
      if (k === 'wide') s += seg(f.a, f.d, y, 26, 'd', '存取') + seg(f.a + f.d, f.x, y, 26, 'x', '');
      if (k === 'il') { const h = 26 / f.w; for (let i = 0; i < f.w; i++) s += seg(f.a, f.d, y + i * h, h, 'd', ''); for (let i = 0; i < f.w; i++) s += seg(f.a + f.d + i * f.x, f.x, y, 26, 'x', ''); }
      s += LM.text(X(f.T[k]) + 4, y + 18, f.T[k], 'mo-n', 'start');
    });
    st.innerHTML = LM.W(W, 146, s) + `<p class="lm-cap">灰：送位址　橘：DRAM 存取（交錯時 ${f.w} 個 bank 疊在一起＝同時做）　白框：傳一個字　右邊：總週期</p>`;
  },
});

/* ============ DFS 的應用：強連通元件（Kosaraju）、關節點與橋（資結：ds-graph#5、#6） ============
   kos：第一次 DFS 記 d/f，邊全部反過來，照 f 由大到小再 DFS；同一棵樹同一色（分類色，只代表分組）。
   low：無向圖 DFS，點下面寫 d/low；虛線＝後向邊；關節點和橋標紅（拿掉就斷，和課文的圖一致）。 */
const SC = {
  R: 16,
  parse(s, dir) {
    const V = [], E = [], seen = new Set(), tok = String(s).trim().split(/[\s,，、]+/).filter(Boolean);
    if (!tok.length) throw new Error('請輸入邊');
    for (const t of tok) {
      const m = t.match(dir ? /^([^>→\-–]+)(?:>|→)([^>→\-–]+)$/ : /^([^>→\-–]+)(?:-|–)([^>→\-–]+)$/);
      if (!m) throw new Error(`看不懂「${t}」：${dir ? '有向邊寫成 a>b' : '無向邊寫成 a-b'}`);
      const u = m[1], v = m[2]; if (u === v) throw new Error('不要自己連自己');
      for (const x of [u, v]) if (!V.includes(x)) V.push(x);
      const key = dir ? u + '>' + v : [u, v].sort().join('-'); if (seen.has(key)) continue; seen.add(key);
      E.push([V.indexOf(u), V.indexOf(v)]);
    }
    if (V.length > 9) throw new Error('最多 9 個點');
    const n = V.length, A = V.map(() => []), U = V.map(() => []);
    E.forEach(([u, v], i) => { A[u].push({ v, i }); if (!dir) A[v].push({ v: u, i }); U[u].push(v); U[v].push(u); });
    A.forEach(a => a.sort((x, y) => x.v - y.v));
    // 版面：不管方向，從第一個點 BFS 分層，一層一行；邊只會連到同一行或隔壁行，不會穿過別的點
    const lay = Array(n).fill(-1), cols = [];
    for (let s = 0; s < n; s++) if (lay[s] < 0) {
      lay[s] = cols.length; const q = [s];
      while (q.length) { const u = q.shift(); (cols[lay[u]] = cols[lay[u]] || []).push(u); for (const w of U[u].slice().sort((a, b) => a - b)) if (lay[w] < 0) { lay[w] = lay[u] + 1; q.push(w); } }
    }
    const mr = Math.max(...cols.map(c => c.length)), sx = cols.length > 1 ? Math.min(84, 282 / (cols.length - 1)) : 0, sy = 66, P = [];
    cols.forEach((c, ci) => c.forEach((u, r) => { P[u] = [30 + ci * sx, 30 + (r + (mr - c.length) / 2) * sy]; }));
    const row = u => cols[lay[u]].indexOf(u);
    return { dir, V, E, A, n, P, W: 60 + (cols.length - 1) * sx, H: 62 + (mr - 1) * sy, bend: i => { const [u, v] = E[i]; return dir && E.some(([a, b]) => a === v && b === u) ? 13 : lay[u] === lay[v] && Math.abs(row(u) - row(v)) > 1 ? 30 : 0; } };
  },
  mk: () => '<defs>' + ['b', 'tr', 'on', 'fd', 'bad', 'c1', 'c2', 'c3', 'c4', 'c5'].map(k => `<marker id="sc-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="sc-m ${k[0] === 'c' ? 'cl-' + k[1] : k}"/></marker>`).join('') + '</defs>',
  edge(G, i, rev, cls) {
    const R = SC.R, f = x => x.toFixed(1); let [u, v] = G.E[i]; if (rev) [u, v] = [v, u];
    const [x1, y1] = G.P[u], [x2, y2] = G.P[v], L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, b = G.bend(i) * (rev ? -1 : 1);
    const mx = (x1 + x2) / 2 - uy * b, my = (y1 + y2) / 2 + ux * b, a1 = Math.atan2(my - y1, mx - x1), a2 = Math.atan2(my - y2, mx - x2), gap = G.dir ? R + 2 : R;
    const k = /\bon\b/.test(cls) ? 'on' : /\bbad\b/.test(cls) ? 'bad' : /\bfd\b/.test(cls) ? 'fd' : (cls.match(/\bcl-(\d)/) || [])[1] ? 'c' + cls.match(/\bcl-(\d)/)[1] : /\btr\b/.test(cls) ? 'tr' : 'b';
    return `<path class="sc-e ${cls}" d="M${f(x1 + R * Math.cos(a1))},${f(y1 + R * Math.sin(a1))} Q${f(mx)},${f(my)} ${f(x2 + gap * Math.cos(a2))},${f(y2 + gap * Math.sin(a2))}"${G.dir ? ` marker-end="url(#sc-${k})"` : ''}/>`;
  },
  node(G, u, cls, lab, top) {
    const [x, y] = G.P[u];
    return `<circle class="sc-n ${cls}" cx="${x}" cy="${y}" r="${SC.R}"/>` + LM.text(x, y + 5, G.V[u], 'sc-t') + (lab ? LM.text(x, y + SC.R + 14, lab, 'sc-l') : '') + (top ? LM.text(x, y - SC.R - 6, top, 'sc-l') : '');
  },
  grp: (G, comp, k) => '{' + G.V.filter((_, u) => comp[u] === k).join(', ') + '}',
  kos(G) {
    const { n, V, A, E } = G, d = Array(n).fill(0), f = Array(n).fill(0), st = Array(n).fill(0), tree = new Set(), fin = [], F = [];
    let t = 0;
    const snap = (note, o = {}) => F.push(Object.assign({ mode: 'kos', G, ph: 1, d: d.slice(), f: f.slice(), st: st.slice(), tree: new Set(tree), fin: fin.slice(), note }, o));
    snap(`第一次 DFS，在原圖上走：起點和鄰居都照 ${V.join('、')} 的順序。每個點記兩個時間：d＝第一次走到，f＝能走的都走完、退回去的時候。`);
    const go = (u, from) => {
      d[u] = ++t; st[u] = 1;
      snap((from == null ? (t > 1 ? `還有沒走過的點，從 ${V[u]} 重新出發` : `從 ${V[u]} 出發`) : `${V[from]} → ${V[u]}`) + `，d = ${t}。`, { cur: u, st: st.slice() });
      for (const { v, i } of A[u]) if (!st[v]) { tree.add(i); go(v, u); }
      f[u] = ++t; st[u] = 2; fin.push(u);
      snap(`${V[u]} ${A[u].length ? '的鄰居都走過了' : '沒有往外的邊'} → 退回去，f = ${t}。`, { cur: u });
    };
    for (let s = 0; s < n; s++) if (!st[s]) go(s, null);
    const ord = fin.slice().reverse(), comp = Array(n).fill(0); let k = 0;
    snap(`第一次 DFS 結束。現在把每條邊反過來（Gᵀ），照 f 由大到小（${ord.map(u => V[u]).join(' ')}）輪流當起點，再走一次。`, { ph: 2, ord, comp: comp.slice() });
    for (const s of ord) if (!comp[s]) {
      k++; const got = [], blk = [];
      const go2 = u => { comp[u] = k; got.push(u); E.forEach(([a, b], i) => { if (b !== u) return; if (!comp[a]) go2(a); else if (comp[a] !== k) blk.push(i); }); };
      go2(s);
      const out = E.filter(([a, b]) => comp[a] === k && !comp[b]).map(([a, b]) => V[a] + '→' + V[b]);
      snap(`在 Gᵀ 上從 ${V[s]} 出發（還沒分組的點裡 f 最大，f = ${f[s]}），走得到 ${SC.grp(G, comp, k)} → 第 ${k} 個 SCC。`
        + (blk.length ? `反過來的 ${blk.map(i => V[E[i][1]] + '→' + V[E[i][0]]).join('、')} 通往已經分好的組，不走。` : '')
        + (out.length ? `原本往外的 ${out.join('、')} 反過來變成指進來，所以走不出去。` : ''), { ph: 3, ord, comp: comp.slice(), cur: s, blk });
    }
    const ce = [...new Set(E.filter(([a, b]) => comp[a] !== comp[b]).map(([a, b]) => comp[a] + '>' + comp[b]))].map(x => x.split('>').map(Number));
    snap(`共 ${k} 個 SCC：${[...Array(k)].map((_, j) => SC.grp(G, comp, j + 1)).join('、')}。每組縮成一點：` + (ce.length ? ce.map(([a, b]) => SC.grp(G, comp, a) + ' → ' + SC.grp(G, comp, b)).join('，') + '，沒有環，是 DAG。' : '組和組之間沒有邊。'), { ph: 4, ord, comp: comp.slice(), end: true });
    return F;
  },
  low(G) {
    const { n, V, A } = G, d = Array(n).fill(0), lo = Array(n).fill(0), par = Array(n).fill(-1), tree = new Set(), back = new Set(), art = new Set(), br = new Set(), roots = [], F = [];
    let t = 0;
    const snap = (note, o = {}) => F.push(Object.assign({ mode: 'low', G, d: d.slice(), lo: lo.slice(), tree: new Set(tree), back: new Set(back), art: new Set(art), br: new Set(br), roots: roots.slice(), note }, o));
    snap(`從 ${V[0]} 開始 DFS，鄰居照 ${V.join('、')} 的順序。點下面寫 d/low：d＝第幾個走到；low＝這個點和它整棵子樹，繞一條後向邊最高能回到的 d。`);
    const go = (u, rt) => {
      d[u] = lo[u] = ++t;
      snap(`走到 ${V[u]}：d = low = ${t}。`, { cur: u });
      let kids = 0;
      for (const { v, i } of A[u]) {
        if (!d[v]) {
          tree.add(i); par[v] = u; kids++; go(v, rt);
          const old = lo[u]; lo[u] = Math.min(lo[u], lo[v]);
          const pt = [];
          if (u === rt) pt.push(`回到根 ${V[u]}：根不比 low，最後看它有幾個孩子`);
          else if (lo[v] >= d[u]) { art.add(u); pt.push(`回到 ${V[u]}：low[${V[v]}] = ${lo[v]} ≥ d[${V[u]}] = ${d[u]}，${V[v]} 那棵子樹爬不過 ${V[u]} → ${V[u]} 是關節點`); }
          else pt.push(`回到 ${V[u]}：low[${V[v]}] = ${lo[v]} < d[${V[u]}] = ${d[u]}，${V[v]} 那棵子樹能繞過 ${V[u]} 爬上去`);
          if (lo[v] > d[u]) { br.add(i); pt.push(`low[${V[v]}] = ${lo[v]} > ${d[u]}，連 ${V[u]} 都回不到 → ${V[u]}–${V[v]} 是橋`); }
          if (lo[u] < old) pt.push(`low[${V[u]}] 跟著變成 ${lo[u]}`);
          const m = pt.join('；');
          snap(m + '。', { cur: u, hl: i });
        } else if (v !== par[u] && d[v] < d[u]) {
          back.add(i); const old = lo[u]; lo[u] = Math.min(lo[u], d[v]);
          snap(`${V[u]}–${V[v]}：${V[v]} 已經走過，是祖先 → 後向邊（虛線）。low[${V[u]}] = min(${old}, d[${V[v]}] = ${d[v]}) = ${lo[u]}。`, { cur: u, hl: i });
        }
      }
      return kids;
    };
    for (let s = 0; s < n; s++) if (!d[s]) {
      roots.push(s); const kids = go(s, s);
      if (kids >= 2) art.add(s);
      snap(`根 ${V[s]} 有 ${kids} 個孩子 → ` + (kids >= 2 ? '是關節點：拿掉它，孩子們之間沒有別的路（不然 DFS 會從第一個孩子就走過去，不會變成兩個孩子）。' : '不是關節點：只有一個孩子，拿掉根，剩下的還連在一起。'), { cur: s });
    }
    const es = [...br].sort((a, b) => Math.max(...G.E[a].map(x => d[x])) - Math.max(...G.E[b].map(x => d[x]))).map(i => V[G.E[i][0]] + '–' + V[G.E[i][1]]);
    snap(`關節點：${art.size ? [...art].sort((a, b) => d[a] - d[b]).map(u => V[u]).join('、') : '沒有'}；橋：${es.length ? es.join('、') : '沒有'}。` + (br.size === G.E.length ? '整張圖是樹，每條邊都是橋。' : back.size ? '在環上的邊都不是橋。' : ''), { end: true });
    return F;
  },
};
Labs.reg({
  id: 'scc', title: 'DFS 的應用：強連通元件、關節點與橋', subject: 'ds', lessons: ['ds-graph'],
  desc: 'Kosaraju：DFS 記完成時間，邊全部反過來，照 f 由大到小再 DFS，每棵樹是一個 SCC。low 值：子樹繞一條後向邊最高回到哪，和 d 比，就知道拿掉哪個點、哪條邊會斷',
  form: [{ id: 'mode', label: '找什麼', type: 'select', value: 'kos', options: [['kos', '強連通元件（Kosaraju，有向圖）'], ['low', '關節點和橋（low 值，無向圖）']] },
    { id: 'e', label: '邊（有向 a>b、無向 a-b，空白隔開）', value: 'a>b b>c c>a b>d d>e e>d', wide: true }],
  presets: [{ name: '上圖：{a, b, c} 和 {d, e}', v: { mode: 'kos', e: 'a>b b>c c>a b>d d>e e>d' } }, { name: '剛剛的選擇：1→2→3→1、3→4', v: { mode: 'kos', e: '1>2 2>3 3>1 3>4' } },
    { name: '第一次從下游開始也一樣', v: { mode: 'kos', e: 'd>e e>d a>b b>c c>a b>d' } }, { name: '例題：5 點 6 條有向邊', kp: 'ds-graph#5', v: { mode: 'kos', e: '1>2 2>3 3>1 2>4 4>5 5>4' } },
    { name: '關節點：上圖', v: { mode: 'low', e: '1-2 2-3 3-1 2-4 4-5' } }, { name: '剛剛的寫題（對答案）', v: { mode: 'low', e: '1-2 2-3 3-1 3-4' } },
    { name: '根有兩個孩子：領結', v: { mode: 'low', e: '1-2 2-3 3-1 1-4 4-5 5-1' } }, { name: '例題：路徑 1–2–3–4', kp: 'ds-graph#6', v: { mode: 'low', e: '1-2 2-3 3-4' } }],
  build(v) { const G = SC.parse(v.e, v.mode === 'kos'); return v.mode === 'kos' ? SC.kos(G) : SC.low(G); },
  render(f, st) {
    const G = f.G; let s = SC.mk();
    if (f.mode === 'kos') {
      const rev = f.ph === 2 || f.ph === 3, cc = u => f.comp && f.comp[u] ? ' cl-' + ((f.comp[u] - 1) % 5 + 1) : '';
      G.E.forEach(([a, b], i) => {
        let c = '';
        if (f.ph === 1) c = f.tree.has(i) ? 'tr' : '';
        else if (f.blk && f.blk.includes(i)) c = 'fd';
        else if (f.comp[a] && f.comp[a] === f.comp[b]) c = 'tr' + cc(a);
        else if (f.ph === 4) c = 'tr';
        s += SC.edge(G, i, rev, c);
      });
      G.V.forEach((_, u) => { const c = (f.ph === 1 ? (f.st[u] === 1 ? 'stk' : f.st[u] === 2 ? 'vis' : '') : cc(u)) + (u === f.cur ? ' cur' : ''); s += SC.node(G, u, c, f.d[u] ? `${f.d[u]}/${f.f[u] || ''}` : ''); });
      const L = f.ph === 1 ? f.fin.slice() : f.ord, chips = L.map(u => `<span class="wp-c sc-c${f.ph > 1 ? cc(u) : ''}${u === f.cur ? ' on' : ''}"><b>${G.V[u]}</b> ${f.f[u]}</span>`).join('');
      st.innerHTML = LM.W(G.W, G.H, s) + `<div class="sc-row"><span class="wp-h">${f.ph === 1 ? '完成順序' : '起點順序（f 大到小）'}</span>${chips || '<span class="muted small">還沒有點完成</span>'}</div>`
        + `<p class="lm-cap">${f.ph === 1 ? '點下面：d/f　藍粗框：現在這個點　藍虛框：還沒退回（在遞迴堆疊上）　粗線：DFS 樹邊' : (rev ? '箭頭全部反過來了（Gᵀ）　' : '箭頭是原圖方向　') + '同色＝同一個 SCC　' + (f.ph === 3 ? '淡虛線：通往已經分好的組，不走' : '黑粗線：組和組之間的邊')}</p>`;
      return;
    }
    G.E.forEach((_, i) => s += SC.edge(G, i, false, (f.br.has(i) ? 'tr bad' : f.tree.has(i) ? 'tr' : f.back.has(i) ? 'bk' : '') + (i === f.hl ? ' on' : '')));
    G.V.forEach((_, u) => s += SC.node(G, u, (f.art.has(u) ? 'bad' : f.d[u] ? 'vis' : '') + (u === f.cur ? ' cur' : ''), f.d[u] ? `${f.d[u]}/${f.lo[u]}` : '', f.roots.includes(u) ? '根' : ''));
    st.innerHTML = LM.W(G.W, G.H + 14, `<g transform="translate(0,14)">${s}</g>`) + `<p class="lm-cap">點下面：d/low　粗線：DFS 樹邊　虛線：後向邊　藍：這一步　紅：關節點、橋（拿掉就斷）</p>`;
  },
});

/* ============ 二分圖匹配：增廣路徑、Hall 條件、König 點覆蓋（演算法 al-mst-flow#3、離散 dm-graph#6） ============
   左邊照順序找位子；位子被佔就請佔的人換。綠＝目前的配對（答案）；藍＝這次找到的路；綠虛線＝翻轉時拿掉；紅＝違反 Hall 的那群。 */
const MT = {
  parse(s) {
    const L = [], R = [], E = [], tok = String(s).trim().split(/[\s,，、]+/).filter(Boolean);
    if (!tok.length) throw new Error('請輸入邊');
    for (const t of tok) {
      const m = t.match(/^([^\-–]+)[-–]([^\-–]+)$/); if (!m) throw new Error(`看不懂「${t}」：寫成 左-右，例如 a-1`);
      if (R.includes(m[1]) || L.includes(m[2])) throw new Error(`「${t}」：同一個名字不能左右兩邊都出現`);
      if (!L.includes(m[1])) L.push(m[1]); if (!R.includes(m[2])) R.push(m[2]);
      const e = [L.indexOf(m[1]), R.indexOf(m[2])]; if (!E.some(x => x[0] === e[0] && x[1] === e[1])) E.push(e);
    }
    if (L.length > 6 || R.length > 6) throw new Error('每邊最多 6 個點');
    const adj = L.map((_, i) => E.filter(e => e[0] === i).map(e => e[1]).sort((a, b) => a - b));
    return { L, R, E, adj };
  },
  // 從 starts（沒配到的左邊點）沿「非配對邊 → 配對邊」交錯著走，走得到的點
  reach(G, mL, mR, starts) {
    const zl = new Set(starts), zr = new Set(), q = starts.slice();
    while (q.length) { const x = q.shift(); for (const y of G.adj[x]) if (mL[x] !== y && !zr.has(y)) { zr.add(y); const w = mR[y]; if (w >= 0 && !zl.has(w)) { zl.add(w); q.push(w); } } }
    return { zl, zr };
  },
  build(v) {
    const G = MT.parse(v.e), { L, R, adj } = G, mL = Array(L.length).fill(-1), mR = Array(R.length).fill(-1), F = [];
    const k = () => mL.filter(x => x >= 0).length, nm = a => a.map(([x, y]) => L[x] + '–' + R[y]).join('、');
    const snap = (note, o = {}) => F.push(Object.assign({ G, mL: mL.slice(), mR: mR.slice(), k: k(), note }, o));
    snap(`左邊照 ${L.join('、')} 的順序，一個一個找右邊的位子。位子空著就直接配；被別人佔了，就請佔的人改配他的其他鄰居。`);
    for (let u = 0; u < L.length; u++) {
      const vis = new Set(), path = [];
      const tr = x => {
        for (const y of adj[x]) {
          if (vis.has(y)) continue; vis.add(y); path.push([x, y]);
          if (mR[y] < 0) return true;
          snap(`${L[x]} 想要 ${R[y]}，但 ${R[y]} 已經配給 ${L[mR[y]]} → 請 ${L[mR[y]]} 換一個。`, { cur: x, ask: y, path: path.slice() });
          if (tr(mR[y])) return true;
          path.pop();
        }
        if (x !== u) snap(`${L[x]} 的鄰居都問過了，換不了。`, { cur: x, path: path.slice() });
        return false;
      };
      if (tr(u)) {
        const [x, y] = path[path.length - 1];
        if (path.length === 1) { mL[u] = y; mR[y] = u; snap(`${L[u]} 想要 ${R[y]}：空著 → 配對。現在 ${k()} 組。`, { cur: u, ask: y }); continue; }
        const add = path, rm = path.slice(1).map(([a]) => [a, mL[a]]);
        snap(`${L[x]} 想要 ${R[y]}：空著！找到一條路，頭 ${L[u]}、尾 ${R[y]} 都還沒配，中間配對邊和非配對邊交錯（增廣路徑）。翻轉它：${nm(add)} 加進來，${nm(rm)} 拿掉。`, { cur: x, ask: y, path: path.slice() });
        for (const [a, b] of path) { mL[a] = b; mR[b] = a; }
        snap(`翻轉完：拿掉 ${rm.length} 組、加進 ${add.length} 組，配對多 1 組，現在 ${k()} 組。每個人還是只配一個。`, { cur: u });
      } else snap(`${L[u]} 找不到位子：能問的都問過了，這一輪配不到。`, { cur: u, fail: u });
    }
    const K = k(), un = L.map((_, i) => i).filter(i => mL[i] < 0);
    if (un.length) {
      const { zl, zr } = MT.reach(G, mL, mR, [un[0]]), S = [...zl].sort((a, b) => a - b), N = [...zr].sort((a, b) => a - b);
      snap(`最大匹配 ${K} 組，${un.map(i => L[i]).join('、')} 配不到。從 ${L[un[0]]} 沿著交錯的路走得到左邊 S = {${S.map(i => L[i]).join(', ')}}，他們的鄰居 N(S) = {${N.map(i => R[i]).join(', ')}}：${N.length} < ${S.length}，違反 Hall 條件，怎麼配都不可能全部配到。`, { hS: S, hN: N });
    } else snap(`左邊 ${L.length} 個全部配到，最大匹配 ${K} 組。任挑幾個左邊的點，鄰居都夠多（Hall 條件成立）。`, { end: 1 });
    const { zl, zr } = MT.reach(G, mL, mR, un), cl = L.map((_, i) => i).filter(i => !zl.has(i)), cr = [...zr].sort((a, b) => a - b);
    snap(`König：最小點覆蓋 {${[...cl.map(i => L[i]), ...cr.map(i => R[i])].join(', ')}}，${cl.length + cr.length} 個點＝最大匹配 ${K}。每條邊至少一端在裡面；不可能更少，因為 ${K} 條配對邊沒有共同端點，各要一個點蓋。` + (un.length ? '' : '全部配到時，左邊整排就是一組；答案不只一種，大小一定一樣。'), { cvL: cl, cvR: cr, end: 1 });
    return F;
  },
  render(f, st) {
    const G = f.G, n = Math.max(G.L.length, G.R.length), sy = 50, W = 300, H = 34 + (n - 1) * sy + 22, xl = 70, xr = 230;
    const yl = i => 34 + (i + (n - G.L.length) / 2) * sy, yr = i => 34 + (i + (n - G.R.length) / 2) * sy;
    const P = f.path || [], onP = (x, y) => P.some(p => p[0] === x && p[1] === y), rmP = (x, y) => P.slice(1).some(p => p[0] === x) && f.mL[x] === y && P.some(p => p[1] === y);
    let s = LM.text(xl, 14, '左', 'mt-h') + LM.text(xr, 14, '右', 'mt-h');
    G.E.forEach(([x, y]) => { const c = onP(x, y) ? 'on' : f.mL[x] === y ? (rmP(x, y) ? 'ok rm' : 'ok') : ''; s += LM.line(xl + 16, yl(x), xr - 16, yr(y), 'mt-e ' + c); });
    const has = (a, i) => a && a.includes(i);
    G.L.forEach((nm, i) => { const c = (has(f.hS, i) ? 'bad' : has(f.cvL, i) ? 'ok' : f.mL[i] >= 0 ? 'm' : '') + (i === f.cur ? ' cur' : '') + (i === f.fail ? ' bad' : ''); s += `<circle class="mt-n ${c}" cx="${xl}" cy="${yl(i)}" r="16"/>` + LM.text(xl, yl(i) + 5, nm, 'mt-t'); });
    G.R.forEach((nm, i) => { const c = (has(f.hN, i) ? 'bad' : has(f.cvR, i) ? 'ok' : f.mR[i] >= 0 ? 'm' : '') + (i === f.ask ? ' ask' : ''); s += `<circle class="mt-n ${c}" cx="${xr}" cy="${yr(i)}" r="16"/>` + LM.text(xr, yr(i) + 5, nm, 'mt-t'); });
    const cap = f.hS ? '紅：違反 Hall 的那群（左邊 S 和它們的鄰居 N(S)）　綠：配對' : f.cvL ? '綠點：點覆蓋　綠線：最大匹配' : '綠：目前的配對　藍：這次找到的路　綠虛線：翻轉時拿掉　藍框：現在問的人／位子';
    st.innerHTML = LM.W(W, H, s) + `<div class="sc-row"><span class="wp-c${f.end ? ' ok' : ''}">配對 <b>${f.k}</b> 組</span></div><p class="lm-cap">${cap}</p>`;
  },
};
Labs.reg({
  id: 'match', title: '二分圖匹配：被佔了就請對方換', subject: 'dm', lessons: ['al-mst-flow', 'dm-graph'],
  desc: '左邊一個一個找位子，位子被佔就沿著交錯的路請人換（增廣路徑），每找到一條就多配一組。配不完時，找得到一群人比他們會做的工作多（違反 Hall）；最後看 König：最小點覆蓋和最大匹配一樣大',
  form: [{ id: 'e', label: '邊（左-右，空白隔開）', value: 'a-x a-y b-x c-y c-z', wide: true }],
  presets: [{ name: '上圖：a、b、c 配 x、y、z', v: { e: 'a-x a-y b-x c-y c-z' } }, { name: '剛剛的寫題（對答案）', v: { e: '1-a 1-b 2-a 3-b 3-c' } },
    { name: '三個人搶兩個位子', v: { e: '1-a 1-b 2-a 2-b 3-a 3-b' } }, { name: 'A、B 只會工作 1（剛剛的選擇）', v: { e: 'A-1 B-1 C-1 C-2 C-3' } },
    { name: '例題：4 個人 4 個工作', kp: 'al-mst-flow#3', v: { e: 'A-1 A-2 B-1 C-2 C-3 C-4 D-2' } }, { name: '匹配和點覆蓋（例題）', v: { e: 'a-1 a-2 b-2 c-2 c-3' } }, { name: '例題：abc 配 123', kp: 'dm-graph#6', v: { e: 'a-1 a-2 b-2 c-2 c-3' } }],
  build: MT.build,
  render: MT.render,
});

/* ============ Burnside：每個對稱動作固定幾種塗法，再平均（離散：dm-nt-algebra#5） ============
   大圖：一個動作把珠子帶到哪（箭頭），同一個循環同色（分類色，只代表「這幾顆要同色」）。
   小圖：所有塗法；綠框＝這個動作做完完全沒變（Fix）。最後一格把轉一轉一樣的排成同一列。珠子顏色：白、黑、金、青。 */
const BS = {
  ops(n, flip) {
    const G = [];
    for (let j = 0; j < n; j++) G.push({ kind: 'rot', j, p: [...Array(n)].map((_, i) => (i + j) % n) });
    if (flip) for (let j = 0; j < n; j++) G.push({ kind: 'ref', j, p: [...Array(n)].map((_, i) => ((j - i) % n + n) % n) });
    G.forEach(g => { const seen = Array(n).fill(false); g.cyc = []; for (let i = 0; i < n; i++) if (!seen[i]) { const c = []; for (let x = i; !seen[x]; x = g.p[x]) { seen[x] = true; c.push(x); } g.cyc.push(c); } });
    return G;
  },
  all(n, k) { const out = []; for (let m = 0; m < k ** n; m++) { const c = []; let x = m; for (let i = 0; i < n; i++) { c.unshift(x % k); x = Math.floor(x / k); } out.push(c); } return out; },
  fixes: (g, c) => c.every((x, i) => c[g.p[i]] === x),
  th(c, cls = '') {
    const n = c.length, r = 12, br = 4.3, W = 2 * (r + br) + 3, m = W / 2;
    let s = `<circle class="bs-ring" cx="${m}" cy="${m}" r="${r}"/>`;
    c.forEach((x, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; s += `<circle class="bs-b bs-c${x}" cx="${(m + r * Math.cos(a)).toFixed(1)}" cy="${(m + r * Math.sin(a)).toFixed(1)}" r="${br}"/>`; });
    return `<span class="bs-cell ${cls}"><svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">${s}</svg></span>`;
  },
  big(n, g) {
    const W = 220, m = W / 2, R = 72, pos = i => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [m + R * Math.cos(a), m + R * Math.sin(a)]; }, f = x => x.toFixed(1);
    const ci = Array(n).fill(0); let k = 0; g.cyc.forEach(c => { if (c.length > 1) { k++; c.forEach(i => ci[i] = (k - 1) % 5 + 1); } });
    let s = SC.mk() + `<circle class="bs-ring" cx="${m}" cy="${m}" r="${R}"/>`;
    if (g.kind === 'ref') { const a = -Math.PI / 2 + Math.PI * g.j / n, L = R + 26; s += `<line class="bs-ax" x1="${f(m - L * Math.cos(a))}" y1="${f(m - L * Math.sin(a))}" x2="${f(m + L * Math.cos(a))}" y2="${f(m + L * Math.sin(a))}"/>`; }
    for (let i = 0; i < n; i++) {
      const t = g.p[i]; if (t === i || (g.kind === 'ref' && t < i)) continue;
      const [x1, y1] = pos(i), [x2, y2] = pos(t), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      // 旋轉：箭頭往圓心彎一點，免得和圓重疊；翻轉：對調的兩顆用一條線連起來
      const b = g.kind === 'rot' ? 0.22 * L : 0, mx = (x1 + x2) / 2 + (m - (x1 + x2) / 2) * (b / (R + 1)), my = (y1 + y2) / 2 + (m - (y1 + y2) / 2) * (b / (R + 1));
      const a1 = Math.atan2(my - y1, mx - x1), a2 = Math.atan2(my - y2, mx - x2);
      s += `<path class="bs-ar cl-${ci[i]}" d="M${f(x1 + 17 * Math.cos(a1))},${f(y1 + 17 * Math.sin(a1))} Q${f(mx)},${f(my)} ${f(x2 + 19 * Math.cos(a2))},${f(y2 + 19 * Math.sin(a2))}"${g.kind === 'rot' ? ` marker-end="url(#sc-c${ci[i]})"` : ''}/>`;
      void ux; void uy;
    }
    for (let i = 0; i < n; i++) { const [x, y] = pos(i); s += `<circle class="bs-n${ci[i] ? ' cl-' + ci[i] : ''}" cx="${f(x)}" cy="${f(y)}" r="14"/>` + LM.text(x, y + 5, i + 1, 'bs-t'); }
    return LM.W(W, W, s);
  },
  name(g, n) {
    if (g.kind === 'rot') return g.j ? `轉 ${g.j} 格（${LM.fmt(360 * g.j / n, 1)}°）` : '轉 0°（什麼都不做）';
    const fx = [...Array(n).keys()].filter(i => g.p[i] === i);
    return `翻面（鏡子${fx.length ? '穿過第 ' + fx.map(i => i + 1).join('、') + ' 顆' : '穿過兩顆珠子之間'}）`;
  },
  cs: g => g.cyc.filter(c => c.length > 1).map(c => c.map(i => i + 1).join(g.kind === 'rot' ? '→' : '↔')).join('、'),
};
Labs.reg({
  id: 'burnside', title: 'Burnside：每個動作固定幾種，再平均', subject: 'dm', lessons: ['dm-nt-algebra'],
  desc: '一個對稱動作把珠子分成幾個循環，同一個循環要同色，固定 k^循環數 種塗法。全部動作的 Fix 加起來除以動作數，就是真正不同的個數',
  form: [{ id: 'n', label: '珠子數', type: 'number', value: '4', size: 3 }, { id: 'k', label: '顏色數', type: 'number', value: '2', size: 3 }, { id: 'flip', label: '翻面也算一樣', type: 'check', value: false }],
  presets: [{ name: '4 顆、2 色（上圖）', v: { n: '4', k: '2', flip: false } }, { name: '6 顆轉 2 格（剛剛的選擇）', v: { n: '6', k: '2', flip: false } },
    { name: '3 顆、3 色（例題）', v: { n: '3', k: '3', flip: false } }, { name: '翻面也算：4 顆、2 色', v: { n: '4', k: '2', flip: true } }, { name: '翻面也算：6 顆、2 色', v: { n: '6', k: '2', flip: true } }, { name: '例題：3 顆珠子 3 色', kp: 'dm-nt-algebra#5', v: { n: '3', k: '3', flip: false } }],
  build(v) {
    const n = Math.floor(+v.n), k = Math.floor(+v.k), flip = v.flip === true || v.flip === 'true';
    if (!(n >= 2 && n <= 8)) throw new Error('珠子 2 到 8 顆'); if (!(k >= 1 && k <= 4)) throw new Error('顏色 1 到 4 種');
    const G = BS.ops(n, flip), N = k ** n, A = N <= 81 ? BS.all(n, k) : null, F = [], fx = [];
    F.push({ n, k, A, note: `${n} 顆珠子、${k} 種顏色：${k}^${n} = ${N} 種塗法。${flip ? '轉一轉、翻個面' : '轉一轉'}之後一樣的算同一種。一個一個動作看：做完之後完全沒變的塗法有幾種（Fix）？` + (A ? '' : '（太多了，下面不畫小圖）') });
    G.forEach((g, gi) => {
      const c = g.cyc.length, v2 = k ** c; fx.push(v2);
      const base = g.kind === 'rot' && g.j === 0 ? '每一種都沒變' : `${g.kind === 'rot' ? '珠子分成' : '對調'} ${BS.cs(g)}${g.kind === 'ref' && g.cyc.some(x => x.length === 1) ? '，鏡子上的 ' + g.cyc.filter(x => x.length === 1).map(x => x[0] + 1).join('、') + ' 不動，各自一個循環' : ''}，共 ${c} 個循環，同一個循環要同色`;
      F.push({ n, k, A, g, fix: A ? A.map(x => BS.fixes(g, x)) : null, note: `${BS.name(g, n)}：${base} → Fix = ${k}^${c} = ${v2}。` + (A ? `（綠框的 ${A.filter(x => BS.fixes(g, x)).length} 個）` : '') });
      void gi;
    });
    const sum = fx.reduce((a, b) => a + b, 0), ans = sum / G.length;
    F.push({ n, k, A, note: `全部加起來：${fx.join(' + ')} = ${sum}；除以 ${G.length} 個動作：${sum} ÷ ${G.length} = ${ans}。` });
    if (A) {
      const key = c => Math.min(...G.map(g => parseInt(c.map((_, i) => c[g.p[i]]).join(''), k))), orb = new Map();
      A.forEach(c => { const kk = key(c); if (!orb.has(kk)) orb.set(kk, []); orb.get(kk).push(c); });
      F.push({ n, k, A, orb: [...orb.values()], end: true, note: `把${flip ? '轉、翻' : '轉'}之後一樣的排成同一列：剛好 ${orb.size} 列。為什麼是平均？同一列裡每個塗法被固定的次數加起來剛好是 ${G.length}（動作數），所以 Fix 的總和 ÷ ${G.length} ＝ 列數。` });
    } else F[F.length - 1].end = true;
    return F;
  },
  render(f, st) {
    let h = f.g ? BS.big(f.n, f.g) : '';
    if (f.orb) h += `<div class="bs-orb">${f.orb.map((o, i) => `<div class="bs-row"><span class="bs-i">${i + 1}</span>${o.map(c => BS.th(c)).join('')}</div>`).join('')}</div>`;
    else if (f.A) h += `<div class="bs-grid">${f.A.map((c, i) => BS.th(c, f.fix && f.fix[i] ? 'fx' : '')).join('')}</div>`;
    const sw = ['白', '黑', '金', '青'].slice(0, f.k).map((t, i) => `<span class="bs-sw bs-c${i}"></span>${t}`).join('　');
    st.innerHTML = h + `<p class="lm-cap">${f.g ? '大圖：箭頭＝這個動作把珠子帶去哪，同色＝同一個循環（要塗同色）　綠框：做完沒變的塗法　' : f.orb ? '一列＝轉一轉一樣的一群　' : ''}珠子顏色：${sw}</p>`;
  },
});

/* ============ 多層回饋佇列 MLFQ：用完時間片就降級、等太久全部升回來（OS：os-sched#4） ============
   一格一個時間單位模擬；畫面只在有事發生時停一格。三排佇列、CPU、做 I/O 的；下面是甘特圖。
   藍＝正在 CPU 上；橘＝在做 I/O（等待）；降級那一步的說明會寫出來。 */
const MQ = {
  parse(s) {
    const P = String(s).trim().split(/\n|;/).map(x => x.trim()).filter(Boolean).map(l => {
      const m = l.match(/^(\S+)\s+(\d+)\s+(\d+)(?:\s+io=(\d+):(\d+))?$/);
      if (!m) throw new Error(`看不懂「${l}」：寫成「名稱 到達 長度」，要做 I/O 就加「io=跑幾:等幾」`);
      return { n: m[1], at: +m[2], bt: +m[3], left: +m[3], io: m[4] ? { run: +m[4], wait: +m[5] } : null, lvl: 0, used: 0, ran: 0, ioLeft: 0, fin: null };
    });
    if (!P.length || P.length > 5) throw new Error('行程 1 到 5 個');
    if (P.some(p => p.bt < 1 || p.bt > 40)) throw new Error('長度 1 到 40');
    return P;
  },
  build(v) {
    const P = MQ.parse(v.procs), q = [Math.max(1, +v.q0 | 0), Math.max(1, +v.q1 | 0)], S = Math.max(0, +v.boost | 0), Q = [[], [], []], io = [], segs = [], F = [];
    let t = 0, run = null, ev = []; const said = new Set(), once = (k, long, short) => { if (said.has(k)) return short; said.add(k); return long; };
    const qn = l => l < 2 ? `Q${l}（時間片 ${q[l]}）` : 'Q2（先來先做）';
    const snap = () => { if (!ev.length) return; F.push({ t, Q: Q.map(x => x.map(p => p.n)), io: io.map(p => [p.n, `<b>${p.n}</b> 還要 ${p.ioLeft}`]), done: P.filter(p => p.fin != null).map(p => p.n), run: run && { n: run.n, l: run.lvl, u: run.used }, segs: segs.map(x => Object.assign({}, x)), q, note: `t = ${t}：` + ev.join('') }); ev = []; };
    const total = P.reduce((a, p) => a + p.bt, 0);
    F.push({ t: 0, Q: [[], [], []], io: [], done: [], run: null, segs: [], q, note: `三層佇列：${qn(0)}、${qn(1)}、${qn(2)}。新來的都進 Q0；上面有人就先跑上面的。用完整個時間片還沒做完 → 降一層；時間片還沒用完就去做 I/O → 留在原層。${S ? `每 ${S} 個時間單位，全部升回 Q0（防止飢餓）。` : '沒有升級。'}` });
    for (let guard = 0; guard < 400; guard++) {
      P.filter(p => p.at === t).forEach(p => { Q[0].push(p); ev.push(`${p.n} 到了，進 Q0。`); });
      for (const p of io.slice()) if (p.ioLeft === 0) { io.splice(io.indexOf(p), 1); Q[p.lvl].push(p); ev.push(once('ioback', `${p.n} 的 I/O 做完，回 Q${p.lvl}（它沒用完時間片，不降級）。`, `${p.n} 的 I/O 做完，回 Q${p.lvl}。`)); }
      if (S && t > 0 && t % S === 0) {
        const all = [...Q[1], ...Q[2]]; if (all.length || (run && run.lvl > 0)) { all.forEach(p => p.lvl = 0); Q[0].push(...all); Q[1] = []; Q[2] = []; io.forEach(p => p.lvl = 0); if (run) { run.lvl = 0; run.used = 0; } ev.push(`每 ${S} 單位升級一次：全部回到 Q0。`); }
      }
      if (run) { const hi = Q.findIndex(x => x.length); if (hi >= 0 && hi < run.lvl) { ev.push(once('pre', `${Q[hi][0].n} 在比較高的 Q${hi}，搶走 CPU；${run.n} 回 Q${run.lvl} 排隊。`, `${Q[hi][0].n} 搶走 CPU，${run.n} 回 Q${run.lvl}。`)); Q[run.lvl].push(run); run.used = 0; run = null; } }
      if (!run) { const hi = Q.findIndex(x => x.length); if (hi >= 0) { run = Q[hi].shift(); run.used = 0; ev.push(`${run.n} 從 Q${hi} 上 CPU。`); } }
      if (P.every(p => p.fin != null)) { snap(); break; }
      snap();
      // 跑一個單位
      io.forEach(p => p.ioLeft--);
      if (run) { run.left--; run.used++; run.ran++; const L = segs[segs.length - 1]; if (L && L.p === run.n && L.e === t && L.l === run.lvl) L.e++; else segs.push({ p: run.n, s: t, e: t + 1, l: run.lvl }); }
      else { const L = segs[segs.length - 1]; if (L && L.p === 'idle' && L.e === t) L.e++; else segs.push({ p: 'idle', s: t, e: t + 1 }); }
      t++;
      if (run) {
        const p = run;
        if (p.left === 0) { p.fin = t; ev.push(`${p.n} 做完（周轉 ${t - p.at}）。`); run = null; }
        else if (p.lvl < 2 && p.used === q[p.lvl]) { ev.push(`${p.n} 用完 Q${p.lvl} 的時間片 ${q[p.lvl]} 還沒做完 → 降到 Q${p.lvl + 1}。`); p.lvl++; Q[p.lvl].push(p); run = null; }
        else if (p.io && p.ran % p.io.run === 0) { p.ioLeft = p.io.wait; io.push(p); ev.push(once('io', `${p.n} 跑了 ${p.io.run} 就去做 I/O（${p.io.wait} 單位），時間片還沒用完，所以留在 Q${p.lvl}。`, `${p.n} 去做 I/O。`)); run = null; }
      }
      if (t > total * 6 + 50) break;
    }
    const L = F[F.length - 1]; L.end = true;
    const endAll = Math.max(1, ...L.segs.map(x => x.e)); F.forEach(f => f.endAll = endAll);   // 甘特圖從頭就用最後的總長當比例尺，已經畫的段不會一直縮
    L.note += ` 全部做完。周轉：${P.map(p => `${p.n} ${p.fin - p.at}`).join('、')}。`;
    return F;
  },
  render(f, st) {
    // 每個行程的方塊都帶 data-k＝名字：從一排換到另一排（降級、上 CPU、去 I/O、做完）會滑過去，眼睛跟得到
    const row = (h, items, cls, empty = '（空）') => `<div class="mq-row"><span class="mq-h">${h}</span>${items.length ? items.map(([k, x]) => `<span class="wp-c ${cls}" data-k="${esc(k)}">${x}</span>`).join('') : `<span class="muted small">${empty}</span>`}</div>`;
    const qh = l => l < 2 ? `Q${l}　片 ${f.q[l]}` : 'Q2　FCFS';
    let h = `<div class="mq">${[0, 1, 2].map(l => row(qh(l), f.Q[l].map(n => [n, `<b>${n}</b>`]), '')).join('')}`;
    h += row('CPU', f.run ? [[f.run.n, `<b>${f.run.n}</b>（Q${f.run.l}${f.run.l < 2 ? `，片 ${f.q[f.run.l]}` : ''}）`]] : [], 'on', '閒著');
    h += row('I/O', f.io, 'mq-io') + row('做完', (f.done || []).map(n => [n, `<b>${n}</b>`]), 'ok', '') + '</div>';
    st.innerHTML = h + (f.segs.length ? ganttSvg(f.segs, f.segs.length, f.endAll) : '') + '<p class="lm-cap">甘特圖：每一段是誰在用 CPU（顏色只用來分行程）</p>';
  },
};
Labs.reg({
  id: 'mlfq', title: '多層回饋佇列：用完時間片就降級', subject: 'os', lessons: ['os-sched'],
  desc: '新來的進最上層；用完整個時間片還沒做完就降一層，沒用完就去做 I/O 的留在原層。結果長工作沉到底，互動式留在上面；定期全部升回來，避免底下的餓死',
  form: [{ id: 'q0', label: 'Q0 時間片', type: 'number', value: '2', size: 3 }, { id: 'q1', label: 'Q1 時間片', type: 'number', value: '4', size: 3 }, { id: 'boost', label: '每幾單位全部升級（0＝不升）', type: 'number', value: '0', size: 3 },
    { id: 'procs', label: '行程（名稱 到達 長度 [io=跑幾:等幾]）', type: 'area', rows: 4, value: 'A 0 10\nB 1 4 io=1:2\nC 5 2', wide: true }],
  presets: [{ name: '長的沉下去、短的先做完', v: { q0: '2', q1: '4', boost: '0', procs: 'A 0 10\nB 1 4 io=1:2\nC 5 2' } },
    { name: '互動式一直留在 Q0', v: { q0: '2', q1: '4', boost: '0', procs: 'A 0 8\nB 0 5 io=1:1' } },
    { name: '沒有升級：A 等很久', v: { q0: '2', q1: '4', boost: '0', procs: 'A 0 6\nB 0 12 io=1:1\nC 0 12 io=1:1' } },
    { name: '每 8 單位升級：A 不會餓死', v: { q0: '2', q1: '4', boost: '8', procs: 'A 0 6\nB 0 12 io=1:1\nC 0 12 io=1:1' } },
    { name: '恐龍書：時間片 8、16，最下層 FCFS', v: { q0: '8', q1: '16', boost: '0', procs: 'A 0 28\nB 1 4\nC 2 10' } }],
  build: MQ.build,
  render: MQ.render,
});

/* ============ Leftist／Skew heap 合併：只沿著最右邊那條路走（資結：ds-heap#3） ============
   往下：比兩個根，小的接上去，它的右子樹和另一棵繼續比（「?」＝還沒合併好的位置，下面那兩棵是還要合併的）。
   往上：一路回來，右邊的 s 比左邊大就左右交換（skew：一律交換）。藍＝這一步看的點，點下面是 s。 */
const LH = {
  mk: k => ({ k, l: null, r: null, s: 1 }),
  s: n => n ? n.s : 0,
  cp(n) { return n ? { k: n.k, l: LH.cp(n.l), r: LH.cp(n.r), s: n.s, q: n.q } : null; },
  // 安靜地合併（建初始的兩棵用）
  meld(a, b, skew) {
    if (!a) return b; if (!b) return a; if (a.k > b.k) [a, b] = [b, a];
    a.r = LH.meld(a.r, b, skew);
    if (skew || LH.s(a.l) < LH.s(a.r)) [a.l, a.r] = [a.r, a.l];
    a.s = 1 + Math.min(LH.s(a.l), LH.s(a.r)); return a;
  },
  keys(s) { const a = String(s).trim().split(/[\s,，]+/).filter(Boolean).map(Number); if (a.some(isNaN)) throw new Error('請輸入數字'); if (a.length > 10) throw new Error('每棵最多 10 個'); return a; },
  rpath(n) { const p = []; for (; n; n = n.r) p.push(n.k); return p; },
};
Labs.reg({
  id: 'leftist', title: 'Leftist heap 合併：只走最右邊那條路', subject: 'ds', lessons: ['ds-heap'],
  desc: '比兩個根，小的當根，它的右子樹和另一棵繼續合併；一路回來時，右邊的 s 比左邊大就交換（skew heap 一律交換）。只走最右路徑，O(lg n)',
  form: [{ id: 'kind', label: '種類', type: 'select', value: 'leftist', options: [['leftist', 'Leftist（看 s 決定要不要換）'], ['skew', 'Skew（一律交換）']] },
    { id: 'a', label: '第一棵（依序插入）', value: '2 5', wide: true }, { id: 'b', label: '第二棵（依序插入）', value: '4', wide: true }],
  presets: [{ name: '例題：根 2、5 和單點 4', kp: 'ds-heap#3', v: { kind: 'leftist', a: '2 5', b: '4' } }, { name: '兩棵都有好幾層', v: { kind: 'leftist', a: '3 10 8 21 14 17 23', b: '6 12 7 18 24 37 26 33' } },
    { name: '同樣兩棵，用 skew', v: { kind: 'skew', a: '3 10 8 21 14 17 23', b: '6 12 7 18 24 37 26 33' } }, { name: '插入＝和單點合併', v: { kind: 'leftist', a: '1 2 3 4 5 6', b: '7' } }],
  build(v) {
    const skew = v.kind === 'skew', A0 = LH.keys(v.a), B0 = LH.keys(v.b); if (!A0.length || !B0.length) throw new Error('兩棵都至少要 1 個數');
    let a = null, b = null; A0.forEach(k => a = LH.meld(a, LH.mk(k), skew)); B0.forEach(k => b = LH.meld(b, LH.mk(k), skew));
    const F = [], path = [], Q = { k: '?', l: null, r: null, s: 0, q: true };
    // 結果目前的樣子：path 上的點一路往右接，最下面接「?」（或剩下那整棵）
    const chain = (tail) => { if (!path.length) return tail; const c = path.map(n => ({ k: n.k, l: LH.cp(n.l), r: null, s: n.s })); for (let i = 0; i < c.length - 1; i++) c[i].r = c[i + 1]; c[c.length - 1].r = tail; return c[0]; };
    const snap = (note, o = {}) => F.push(Object.assign({ note }, o));
    snap(`兩棵 ${skew ? 'skew' : 'leftist'} min-heap。最右路徑：上面 ${LH.rpath(a).join('→')}、下面 ${LH.rpath(b).join('→')}。合併只會走這兩條路。`, { res: null, x: LH.cp(a), y: LH.cp(b) });
    while (a && b) {
      if (a.k > b.k) [a, b] = [b, a];
      path.push(a); const nx = a.r; a.r = null;
      snap(`比 ${a.k} 和 ${b.k}：${a.k} 比較小，接上去${path.length > 1 ? `（當 ${path[path.length - 2].k} 的右孩子）` : '當新的根'}。${a.k} 的左子樹原封不動跟著；${nx ? `它原本的右子樹（根 ${nx.k}）` : '它沒有右子樹，'}${nx ? '和' : '所以'}另一棵（根 ${b.k}）${nx ? '繼續比' : '整棵直接接上去'}。`, { res: chain(LH.cp(Q)), x: LH.cp(nx), y: LH.cp(b), hl: [a.k], stale: path.map(n => n.k) });
      a = nx;
    }
    const rest = a || b;
    path.reduceRight((child, n) => { n.r = child; return n; }, rest);
    const root = path[0];
    if (a) snap(`另一邊空了：剩下的那棵（根 ${rest.k}）整棵接上。接下來一路往上檢查。`, { res: LH.cp(root), hl: [rest.k], stale: path.map(n => n.k) });
    for (let i = path.length - 1; i >= 0; i--) {
      const n = path[i], sl = LH.s(n.l), sr = LH.s(n.r), sw = skew || sl < sr;
      if (sw) [n.l, n.r] = [n.r, n.l];
      n.s = 1 + Math.min(LH.s(n.l), LH.s(n.r));
      snap(`回到 ${n.k}：` + (skew ? `skew heap 不看 s，一律左右交換。` : `左 s = ${sl}、右 s = ${sr}，` + (sw ? `右邊比較深 → 左右交換，讓右邊保持比較淺。` : `左 ≥ 右，不用換。`)) + (skew ? '' : `s(${n.k}) = 1 + min(${LH.s(n.l)}, ${LH.s(n.r)}) = ${n.s}。`), { res: LH.cp(root), hl: [n.k], stale: path.slice(0, i).map(x => x.k) });
    }
    snap(`合併完成。新的最右路徑：${LH.rpath(root).join('→')}，長 ${LH.rpath(root).length}` + (skew ? '。skew 沒有保證每次都短，但攤銷起來 O(lg n)。' : `，不超過 ⌊lg(n+1)⌋ = ${Math.floor(Math.log2(A0.length + B0.length + 1))}。`), { res: LH.cp(root), end: true });
    return F;
  },
  render(f, st) {
    const sub = f.stale ? n => n.q ? '' : f.stale.includes(n.k) ? 's=?' : 's=' + n.s : n => n.q ? '' : 's=' + n.s;
    let h = '';
    if (f.res) h += `<div class="lh-cap">${f.end ? '合併結果' : '結果（目前）'}</div>` + svgTree(f.res, { hl: f.hl || [], hl2: ['?'], sub });
    if (f.x || f.y) h += `<div class="lh-cap">${f.res ? '還要合併的兩棵' : '要合併的兩棵'}</div><div class="lh-two">${[f.x, f.y].map(t => t ? svgTree(t, { sub, minW: 60 }) : '<p class="muted small">（空）</p>').join('')}</div>`;
    st.innerHTML = h + `<p class="lm-cap">點下面是 s（往下走到空位置要幾步）　藍：這一步看的點　？：還沒合併好的位置</p>`;
  },
});

/* ============ B 樹刪除（資結：ds-btree#2）：往下走之前先把孩子補胖 ============ */
const BD = {
  /* [20]([5 10],[30]) → {k:[20], c:[{k:[5,10],c:[]},{k:[30],c:[]}]} */
  parse(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim(); let i = 0, id = 0;
    const err = m => { throw new Error(m); };
    const ws = () => { while (s[i] === ' ') i++; };
    const node = () => {
      ws(); if (s[i] !== '[') err(`第 ${i + 1} 個字應該是 [`); i++;
      const j = s.indexOf(']', i); if (j < 0) err('少了 ]');
      const k = s.slice(i, j).trim().split(/[ ,]+/).filter(Boolean).map(Number);
      if (!k.length || k.some(x => !Number.isFinite(x))) err(`[${s.slice(i, j)}] 裡要放數字`);
      i = j + 1; ws(); const c = [];
      if (s[i] === '(') { i++; for (;;) { c.push(node()); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === ')') { i++; break; } err('孩子之間用逗號，最後要 )'); } }
      return { id: id++, k, c };
    };
    const r = node(); ws(); if (i < s.length) err('樹的寫法多了東西');
    return r;
  },
  check(r, t) {
    const all = []; let depth = -1;
    const walk = (n, d, lo, hi) => {
      const isRoot = n === r;
      if (n.k.length > 2 * t - 1) throw new Error(`[${n.k.join(' ')}] 超過 ${2 * t - 1} 個鍵`);
      if (!isRoot && n.k.length < t - 1) throw new Error(`[${n.k.join(' ')}] 少於 ${t - 1} 個鍵`);
      n.k.forEach((x, j) => { if (j && x <= n.k[j - 1]) throw new Error(`[${n.k.join(' ')}] 要由小到大`); if (x <= lo || x >= hi) throw new Error(`${x} 放錯子樹`); all.push(x); });
      if (!n.c.length) { if (depth < 0) depth = d; else if (depth !== d) throw new Error('葉子要一樣深'); return; }
      if (n.c.length !== n.k.length + 1) throw new Error(`[${n.k.join(' ')}] 要有 ${n.k.length + 1} 個孩子`);
      n.c.forEach((c, j) => walk(c, d + 1, j ? n.k[j - 1] : -Infinity, j < n.k.length ? n.k[j] : Infinity));
    };
    walk(r, 0, -Infinity, Infinity);
    return all;
  },
  s: n => `[${n.k.join(' ')}]`,
};

Labs.reg({
  id: 'btdel', title: 'B 樹刪除：往下走之前先補胖', subject: 'ds', lessons: ['ds-btree'],
  desc: '要去的孩子只有 t−1 個鍵就先借或合併；根被清空時樹才變矮',
  form: [
    { id: 'tree', label: '樹（[鍵](孩子,孩子)）', value: '[20]([5 10],[30])', wide: true },
    { id: 't', label: '最小度數 t', type: 'select', value: '2', options: [['2', 't = 2（1～3 個鍵）'], ['3', 't = 3（2～5 個鍵）']] },
    { id: 'del', label: '依序刪除', value: '30' },
  ],
  presets: [
    { name: '例題：刪 30，跟左兄弟借', kp: 'ds-btree#2', v: { tree: '[20]([5 10],[30])', t: '2', del: '30' } },
    { name: '刪 20：用前驅取代', v: { tree: '[20]([5 10],[30])', t: '2', del: '20' } },
    { name: '刪 20：兩邊都瘦，合併後變矮', v: { tree: '[20]([10],[30])', t: '2', del: '20' } },
    { name: '三層：借鍵時孩子跟著搬', v: { tree: '[30]([10 20]([5],[15],[25]),[50]([40],[60 70]))', t: '2', del: '70 10 30' } },
  ],
  build(v) {
    const t = +v.t || 2; let root = BD.parse(v.tree); BD.check(root, t);
    const del = nums(v.del); if (!del.length) throw new Error('要刪哪些數？'); if (del.length > 8) throw new Error('最多刪 8 個');
    const clone = n => ({ id: n.id, k: n.k.slice(), c: n.c.map(clone) });
    const F = [];
    const snap = (note, o = {}) => F.push({ root: root && clone(root), note, t, cur: o.cur ?? null, thin: o.thin ?? null, sib: o.sib ?? null, hl: o.hl || [], hit: o.hit ?? null, tag: o.tag || '' });
    snap(`t = ${t}：根以外每個節點至少 ${t - 1} 個鍵。依序刪 ${del.join('、')}。`);
    const shrink = () => { if (root && !root.k.length) { if (root.c.length) { root = root.c[0]; snap(`根空了，刪掉它：${BD.s(root)} 變成新根，樹矮一層。`, { cur: root.id, tag: '變矮' }); } else root = null; } };
    const fatten = (x, i) => {
      /* 情況 3：要去的孩子 x.c[i] 只有 t−1 個鍵，先借或合併；回傳補胖後要走的節點 */
      let c = x.c[i];
      const L = i > 0 ? x.c[i - 1] : null, R = i < x.k.length ? x.c[i + 1] : null;
      if (L && L.k.length >= t) {
        const down = x.k[i - 1], up = L.k[L.k.length - 1];
        snap(`左兄弟 ${BD.s(L)} 有 ${L.k.length} 個 ≥ t：情況 3(a)，借一個。`, { cur: x.id, thin: c.id, sib: L.id, hl: [down, up], tag: '情況 3(a)' });
        c.k.unshift(down); x.k[i - 1] = L.k.pop(); const mv = L.c.length ? L.c.pop() : null; if (mv) c.c.unshift(mv);
        snap(`${down} 從爸爸下來，${up} 從兄弟上去${mv ? `；兄弟最右邊的孩子 ${BD.s(mv)} 跟著搬過來` : ''}。`, { cur: c.id, hl: [down, up], tag: '情況 3(a)' });
      } else if (R && R.k.length >= t) {
        const down = x.k[i], up = R.k[0];
        snap(`右兄弟 ${BD.s(R)} 有 ${R.k.length} 個 ≥ t：情況 3(a)，借一個。`, { cur: x.id, thin: c.id, sib: R.id, hl: [down, up], tag: '情況 3(a)' });
        c.k.push(down); x.k[i] = R.k.shift(); const mv = R.c.length ? R.c.shift() : null; if (mv) c.c.push(mv);
        snap(`${down} 從爸爸下來，${up} 從兄弟上去${mv ? `；兄弟最左邊的孩子 ${BD.s(mv)} 跟著搬過來` : ''}。`, { cur: c.id, hl: [down, up], tag: '情況 3(a)' });
      } else {
        const S = R || L, sep = R ? x.k[i] : x.k[i - 1];
        snap(`兄弟 ${BD.s(S)} 也只有 ${t - 1} 個：情況 3(b)，合併，爸爸的 ${sep} 下來夾在中間。`, { cur: x.id, thin: [c.id, S.id], hl: [sep], tag: '情況 3(b)' });
        if (R) { c.k.push(sep, ...R.k); c.c.push(...R.c); x.k.splice(i, 1); x.c.splice(i + 1, 1); }
        else { L.k.push(sep, ...c.k); L.c.push(...c.c); x.k.splice(i - 1, 1); x.c.splice(i, 1); c = L; }
        snap(`合併成 ${BD.s(c)}（${c.k.length} 個）。`, { cur: c.id, hl: [sep], tag: '情況 3(b)' });
        shrink();
      }
      return c;
    };
    const go = (x, k, depth = 0) => {
      if (depth > 30) throw new Error('樹太深');
      let i = 0; while (i < x.k.length && k > x.k[i]) i++;
      if (i < x.k.length && x.k[i] === k) {
        if (!x.c.length) { x.k.splice(i, 1); snap(`情況 1：${k} 在葉子，直接刪。剩 ${BD.s(x)}。`, { cur: x.id, tag: '情況 1' }); shrink(); return; }
        const y = x.c[i], z = x.c[i + 1];
        if (y.k.length >= t) {
          let p = y; while (p.c.length) p = p.c[p.c.length - 1]; const pr = p.k[p.k.length - 1];
          snap(`${k} 在內部節點。左孩子 ${BD.s(y)} 有 ${y.k.length} 個 ≥ t：情況 2(a)，用前驅（左子樹最大的）${pr} 取代。`, { cur: x.id, sib: y.id, hit: k, hl: [pr], tag: '情況 2(a)' });
          x.k[i] = pr; snap(`${pr} 換上來；接著去左子樹刪原本那個 ${pr}。`, { cur: y.id, hl: [pr], tag: '情況 2(a)' });
          return go(y, pr, depth + 1);
        }
        if (z.k.length >= t) {
          let p = z; while (p.c.length) p = p.c[0]; const sc = p.k[0];
          snap(`${k} 在內部節點。左孩子只有 ${t - 1} 個，右孩子 ${BD.s(z)} 有 ${z.k.length} 個 ≥ t：情況 2(b)，用後繼（右子樹最小的）${sc} 取代。`, { cur: x.id, sib: z.id, hit: k, hl: [sc], tag: '情況 2(b)' });
          x.k[i] = sc; snap(`${sc} 換上來；接著去右子樹刪原本那個 ${sc}。`, { cur: z.id, hl: [sc], tag: '情況 2(b)' });
          return go(z, sc, depth + 1);
        }
        snap(`${k} 在內部節點。左右孩子 ${BD.s(y)}、${BD.s(z)} 都只有 ${t - 1} 個：情況 2(c)，合併。`, { cur: x.id, thin: [y.id, z.id], hit: k, tag: '情況 2(c)' });
        y.k.push(k, ...z.k); y.c.push(...z.c); x.k.splice(i, 1); x.c.splice(i + 1, 1);
        snap(`${k} 下來夾在中間：${BD.s(y)}（${y.k.length} 個 = 2t−1）。接著在這裡刪 ${k}。`, { cur: y.id, hit: k, tag: '情況 2(c)' });
        shrink(); return go(y, k, depth + 1);
      }
      if (!x.c.length) { snap(`${k} 不在樹裡。`, { cur: x.id }); return; }
      let c = x.c[i];
      if (c.k.length === t - 1) { snap(`${k} 不在 ${BD.s(x)}，要往 ${BD.s(c)} 走；它只有 ${t - 1} 個鍵，刪一個就違規，先補胖。`, { cur: x.id, thin: c.id, tag: '情況 3' }); c = fatten(x, i); }
      else snap(`${k} 不在 ${BD.s(x)}，往 ${BD.s(c)} 走；它有 ${c.k.length} 個 ≥ t，不用補。`, { cur: c.id });
      return go(c, k, depth + 1);
    };
    for (const k of del) {
      if (!root) { snap(`樹已經空了，沒有 ${k}。`); break; }
      snap(`刪 ${k}：從根 ${BD.s(root)} 開始。`, { cur: root.id, hit: root.k.includes(k) ? k : null });
      go(root, k);
    }
    let h = 0; for (let n = root; n; n = n.c[0]) h++;
    snap(root ? `完成。高度 ${h}，葉子還是一樣深。` : '完成，樹空了。', { tag: '完成' });
    return F;
  },
  render(f, st) {
    const cap = `<p class="lm-cap">t = ${f.t}：根以外 ${f.t - 1}～${2 * f.t - 1} 個鍵${f.tag ? `　<b>${f.tag}</b>` : ''}${f.thin != null ? '　<span class="warn-t">橘框：只有 t−1 個，先補胖</span>' : ''}</p>`;
    if (!f.root) { st.innerHTML = '<p class="muted">（空樹）</p>' + cap; return; }
    const KW = 26, GAP = 12, LH = 64, levels = [];
    (function walk(n, d) { (levels[d] = levels[d] || []).push(n); n._d = d; n.c.forEach(c => walk(c, d + 1)); })(f.root, 0);
    const wOf = n => Math.max(1, n.k.length) * KW + 8;
    let x = 8;
    const place = n => { if (!n.c.length) { n._x = x + wOf(n) / 2; x += wOf(n) + GAP; } else { n.c.forEach(place); n._x = (n.c[0]._x + n.c[n.c.length - 1]._x) / 2; } };
    place(f.root);
    const cw = x - GAP + 8, W = Math.max(300, cw), off = (W - cw) / 2, H = levels.length * LH - 64 + 30 + 20;   // 樹小的時候置中
    levels.forEach(lv => lv.forEach(n => { n._x += off; }));
    let e = '', b = '';
    levels.forEach(lv => lv.forEach(n => {
      const y = 10 + n._d * LH, w = wOf(n);
      const cls = n.id === f.cur ? 'on' : [].concat(f.thin).includes(n.id) ? 'thin' : n.id === f.sib ? 'sib' : '';
      n.c.forEach(c => { e += LM.line(n._x, y + 28, c._x, 10 + c._d * LH, ''); });
      b += `<g class="lm-node ${cls}"><rect x="${n._x - w / 2}" y="${y}" width="${w}" height="28" rx="6"/>`;
      n.k.forEach((k, i) => { const kx = n._x - w / 2 + 4 + i * KW; b += `${i ? `<line class="lm-sep" x1="${kx}" y1="${y + 4}" x2="${kx}" y2="${y + 24}"/>` : ''}<text data-k="${k}" class="${k === f.hit ? 'hit' : f.hl.includes(k) ? 'hl' : ''}" x="${kx + KW / 2}" y="${y + 19}">${k}</text>`; });
      b += '</g>';
    }));
    st.innerHTML = LM.W(W, H, e + b, 'btree') + cap;
  },
});

/* ============ Splay tree（資結：ds-bst#5）：存取的點轉到根；zig-zig 先轉爸爸，長鏈才會變矮 ============ */
const SP = {
  clone: n => n && { k: n.k, l: SP.clone(n.l), r: SP.clone(n.r) },
  height: n => n ? 1 + Math.max(SP.height(n.l), SP.height(n.r)) : 0,
};
Labs.reg({
  id: 'splay', title: 'Splay tree：存取的點轉到根', subject: 'ds', lessons: ['ds-bst'],
  desc: 'zig、zig-zig、zig-zag 三種轉法；單次可能很慢，但轉完樹會變矮',
  form: [
    { id: 'ins', label: '先用普通 BST 插入', value: '7 6 5 4 3 2 1', wide: true },
    { id: 'acc', label: '依序存取', value: '1' },
    { id: 'mode', label: '怎麼轉', type: 'select', value: 'splay', options: [['splay', 'splay（zig-zig 先轉爸爸）'], ['mtr', '只用單旋轉（每次都轉 x）']] },
  ],
  presets: [
    { name: '一條鏈，存取最深的 1', v: { ins: '7 6 5 4 3 2 1', acc: '1', mode: 'splay' } },
    { name: '同一條鏈，只用單旋轉', v: { ins: '7 6 5 4 3 2 1', acc: '1', mode: 'mtr' } },
    { name: 'zig-zag：40 在左邊的右邊', v: { ins: '50 30 70 20 40 35 45', acc: '40', mode: 'splay' } },
    { name: '連續存取：越用越快', v: { ins: '7 6 5 4 3 2 1', acc: '1 2 3 1 2', mode: 'splay' } },
  ],
  build(v) {
    const ins = nums(v.ins), acc = nums(v.acc), mtr = v.mode === 'mtr';
    if (!ins.length) throw new Error('先插入幾個數'); if (ins.length > 15) throw new Error('最多 15 個'); if (acc.length > 8) throw new Error('最多存取 8 次');
    let root = null;
    for (const k of ins) {
      if (!root) { root = { k, l: null, r: null, p: null }; continue; }
      let n = root;
      for (;;) { if (k === n.k) break; const d = k < n.k ? 'l' : 'r'; if (!n[d]) { n[d] = { k, l: null, r: null, p: n }; break; } n = n[d]; }
    }
    const F = []; let total = 0, cnt = 0;
    const snap = (note, o = {}) => F.push({ tree: SP.clone(root), note, hl: o.hl || [], hl2: o.hl2 || [], tag: o.tag || '', steps: o.steps ?? null, total, cnt, h: SP.height(root) });
    const rot = x => {
      const p = x.p, g = p.p;
      if (x === p.l) { p.l = x.r; if (x.r) x.r.p = p; x.r = p; } else { p.r = x.l; if (x.l) x.l.p = p; x.l = p; }
      p.p = x; x.p = g;
      if (g) { if (g.l === p) g.l = x; else g.r = x; } else root = x;
    };
    snap(`普通 BST 依序插入 ${ins.join('、')}：樹高 ${SP.height(root)}。`);
    for (const k of acc) {
      let x = root, d = 1;
      while (x.k !== k) { const nx = k < x.k ? x.l : x.r; if (!nx) break; x = nx; d++; }
      total += d; cnt++;
      const found = x.k === k;
      snap(found ? `存取 ${k}：從根往下走 ${d} 步才找到。` : `${k} 不在樹裡：走到 ${x.k}（${d} 步），改把 ${x.k} 轉上去。`, { hl: [x.k], steps: d, tag: '找' });
      while (x.p) {
        const p = x.p, g = p.p, side = x === p.l ? '左' : '右';
        if (!g || mtr) {
          snap(!g ? `${x.k} 的爸爸 ${p.k} 是根：zig，轉一次。` : `只用單旋轉：把 ${x.k} 和爸爸 ${p.k} 轉一次。`, { hl: [x.k], hl2: [p.k], tag: mtr && g ? '單旋轉' : 'zig' });
          rot(x); snap(`${x.k} 往上一層。`, { hl: [x.k], tag: mtr && x.p ? '單旋轉' : 'zig' });
        } else if ((x === p.l) === (p === g.l)) {
          snap(`${x.k} 和爸爸 ${p.k} 都是${side}孩子：zig-zig，先轉爸爸、再轉 ${x.k}。`, { hl: [x.k], hl2: [p.k, g.k], tag: 'zig-zig' });
          rot(p); snap(`先轉爸爸：${p.k} 換到 ${g.k} 的位置。`, { hl: [x.k], hl2: [p.k], tag: 'zig-zig' });
          rot(x); snap(`再轉 ${x.k}：它往上兩層，${p.k}、${g.k} 掛在下面。`, { hl: [x.k], tag: 'zig-zig' });
        } else {
          snap(`${x.k} 是${side}孩子、爸爸 ${p.k} 是${side === '左' ? '右' : '左'}孩子：zig-zag，${x.k} 連轉兩次。`, { hl: [x.k], hl2: [p.k, g.k], tag: 'zig-zag' });
          rot(x); snap(`第一次：${x.k} 換到 ${p.k} 的位置。`, { hl: [x.k], tag: 'zig-zag' });
          rot(x); snap(`第二次：${x.k} 換到 ${g.k} 的位置，${p.k}、${g.k} 一左一右。`, { hl: [x.k], tag: 'zig-zag' });
        }
      }
      snap(`${x.k} 到根了。樹高 ${SP.height(root)}。`, { hl: [x.k], tag: '到根' });
    }
    snap(`完成：存取 ${cnt} 次共走 ${total} 步，平均 ${LM.fmt(total / Math.max(1, cnt), 1)} 步；樹高 ${SP.height(root)}。`, { tag: '完成' });
    return F;
  },
  render(f, st) {
    st.innerHTML = svgTree(f.tree, { hl: f.hl, hl2: f.hl2 }) +
      `<p class="lm-cap">樹高 ${f.h}${f.steps != null ? `　這次走 ${f.steps} 步` : ''}${f.cnt ? `　累計 ${f.total} 步／${f.cnt} 次` : ''}${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ 交換論證（演算法：al-greedy#1）：長的排在短的前面，對調就變好 ============ */
Labs.reg({
  id: 'exch', title: '交換論證：相鄰對調，總和只會變小', subject: 'al', lessons: ['al-greedy'],
  desc: '一台機器、讓完成時間總和最小：只要有長的排在短的前面，對調就少 tᵢ − tⱼ；換到不能換，就是由短到長',
  form: [{ id: 't', label: '工作時間（照一開始的順序）', value: '3 1 2', wide: true }],
  presets: [
    { name: '例題：3、1、2', kp: 'al-greedy#1', v: { t: '3 1 2' } },
    { name: '四個工作：4、1、3、2', v: { t: '4 1 3 2' } },
    { name: '一樣長的：誰先都可以', v: { t: '2 1 2 1' } },
  ],
  build(v) {
    const t = nums(v.t).filter(x => x > 0); if (t.length < 2) throw new Error('至少 2 個工作'); if (t.length > 7) throw new Error('最多 7 個工作');
    let jobs = t.map((x, i) => ({ n: String.fromCharCode(65 + i), t: x }));
    const done = a => { let c = 0; return a.map(j => (c += j.t)); }, sum = a => done(a).reduce((p, q) => p + q, 0);
    const F = [], snap = (note, o = {}) => F.push({ jobs: jobs.map(j => ({ ...j })), note, pair: o.pair ?? null, ok: !!o.ok, prev: o.prev ?? null });
    snap(`照 ${jobs.map(j => j.n).join('、')} 的順序做：完成時間總和 ${sum(jobs)}。`);
    for (let guard = 0; guard < 60; guard++) {
      const i = jobs.findIndex((j, k) => k + 1 < jobs.length && j.t > jobs[k + 1].t);
      if (i < 0) break;
      const a = jobs[i], b = jobs[i + 1], before = sum(jobs);
      snap(`${a.n}（${a.t}）排在 ${b.n}（${b.t}）前面：長的在短的前面。`, { pair: i });
      jobs[i] = b; jobs[i + 1] = a;
      snap(`對調：${b.n} 早 ${a.t} 完成，${a.n} 晚 ${b.t} 完成，其他人不變。總和 ${before} → ${sum(jobs)}，少了 ${a.t} − ${b.t} = ${a.t - b.t}。`, { pair: i, prev: before });
    }
    const tie = jobs.some((j, k) => k && j.t === jobs[k - 1].t);
    snap(`沒有「長的在短的前面」了：由短到長，總和 ${sum(jobs)} 最小。${tie ? '一樣長的對調，總和不變，誰先都可以。' : ''}`, { ok: true });
    return F;
  },
  render(f, st) {
    const tot = f.jobs.reduce((p, j) => p + j.t, 0), sc = Math.min(60, 300 / tot), W = Math.ceil(tot * sc) + 30;
    let x = 14, c = 0, body = '', ends = [];
    f.jobs.forEach((j, k) => {
      const w = j.t * sc, on = f.pair != null && (k === f.pair || k === f.pair + 1);
      c += j.t; ends.push(c);
      // 一個工作一組（data-k＝工作名）：相鄰對調時兩塊滑過去換位置；下面的完成時間是累加的，不跟著動
      body += `<g data-k="${j.n}"><g class="lm-node ${on ? 'on' : ''} ${f.ok ? 'ok' : ''}"><rect x="${x}" y="22" width="${w}" height="30" rx="4"/><text x="${x + w / 2}" y="42">${j.t}</text></g>`;
      body += LM.text(x + w / 2, 15, j.n, on ? 'hl' : '') + '</g>';
      body += LM.line(x + w, 52, x + w, 60, '') + LM.text(x + w, 74, c, '');
      x += w;
    });
    body += LM.text(14, 74, 0, 'sub');
    const s = ends.reduce((p, q) => p + q, 0);
    st.innerHTML = LM.W(W, 82, body) +
      `<p class="lm-cap">完成時間 ${ends.join(' + ')} = <b>${s}</b>${f.prev != null ? `　（原本 ${f.prev}）` : ''}</p>`;
  },
});

/* ============ Binomial heap（資結：ds-heap#4）：Union 就是二進位加法 ============ */
const BH = {
  ord: t => t.c.length,
  link(a, b) { const [x, y] = a.k <= b.k ? [a, b] : [b, a]; x.c.unshift(y); return x; },   // 根大的接到根小的下面，當最左邊的孩子
  /* 不產生畫面的合併：用來先把 H1、H2 建好 */
  quiet(A, B) {
    const by = {}; [...A, ...B].forEach(t => (by[BH.ord(t)] = by[BH.ord(t)] || []).push(t));
    const out = []; let carry = null;
    for (let k = 0; k < 8; k++) {
      const xs = (by[k] || []).concat(carry ? [carry] : []); carry = null;
      if (xs.length === 1) out.push(xs[0]);
      else if (xs.length === 2) carry = BH.link(xs[0], xs[1]);
      else if (xs.length === 3) { out.push(xs[2]); carry = BH.link(xs[0], xs[1]); }
    }
    return out.sort((p, q) => BH.ord(q) - BH.ord(p));
  },
  build(keys, src) { let H = []; for (const k of keys) H = BH.quiet(H, [{ k, c: [], src }]); return H; },
  clone: t => ({ k: t.k, src: t.src, c: t.c.map(BH.clone) }),
  size: t => 1 + t.c.reduce((s, c) => s + BH.size(c), 0),
  bits: H => { let n = 0; H.forEach(t => (n += 1 << BH.ord(t))); return n; },
  sub: k => 'B' + '₀₁₂₃₄₅₆'[k],
  /* 一排樹：葉子一格一格排，爸爸放在孩子中間 */
  svg(groups, on) {
    const SL = 30, GAP = 12, LH = 46, R = 13, MINW = 58; let X = 10, maxD = 0, nodes = '', edges = '', labs = '';   // MINW：底下「B₂·孩子」這種標籤的寬度，樹再窄也留這麼寬
    for (const g of groups) {
      const t = g.t, x0 = X;
      const place = (n, d) => { maxD = Math.max(maxD, d); n._d = d; if (!n.c.length) { n._x = X + SL / 2; X += SL; } else { n.c.forEach(c => place(c, d + 1)); n._x = (n.c[0]._x + n.c[n.c.length - 1]._x) / 2; } };
      place(t, 0);
      if (X - x0 < MINW) { const sh = (MINW - (X - x0)) / 2, mv = n => { n._x += sh; n.c.forEach(mv); }; mv(t); X = x0 + MINW; }
      // 節點帶 data-k、邊帶兩端 key：進位合併時，被接到下面的那棵整棵滑過去
      const draw = n => { n.c.forEach(c => { edges += `<line class="lm-ln" data-a="${n.k}" data-b="${c.k}" x1="${n._x}" y1="${20 + n._d * LH}" x2="${c._x}" y2="${20 + c._d * LH}"/>`; draw(c); });
        nodes += `<g data-k="${n.k}">${on.includes(n.k) && n === t ? `<circle class="bh-ring" cx="${n._x}" cy="${20 + n._d * LH}" r="${R + 4}"/>` : ''}<circle class="cg-n cl-${n.src === 1 ? 1 : 4}" cx="${n._x}" cy="${20 + n._d * LH}" r="${R}"/><text class="lm-t bh-k" x="${n._x}" y="${24.5 + n._d * LH}" text-anchor="middle">${n.k}</text></g>`; };
      draw(t);
      g._mid = (x0 + X) / 2; X += GAP;
    }
    const H = 20 + maxD * LH + 40, cw = X - GAP + 10, W = Math.max(300, cw), off = (W - cw) / 2;   // 樹少的時候整排置中
    for (const g of groups) labs += `<text class="lm-t ${g.tag === '進位' ? 'bh-carry' : 'sub'}" x="${g._mid}" y="${H - 8}" text-anchor="middle">${BH.sub(BH.ord(g.t))}${g.tag ? '·' + g.tag : ''}</text>`;
    return LM.W(W, H, `<g transform="translate(${off} 0)">${edges + nodes + labs}</g>`, 'bh');
  },
};

Labs.reg({
  id: 'binom', title: 'Binomial heap：合併＝二進位加法', subject: 'ds', lessons: ['ds-heap'],
  desc: '每種大小最多一棵；兩棵一樣大就合成大一號的（根大的接到根小的下面），像進位',
  form: [
    { id: 'op', label: '做什麼', type: 'select', value: 'union', options: [['union', '合併 H1、H2'], ['ins', '把第二列一個一個插入 H1'], ['ext', '從 H1 拿掉最小的']] },
    { id: 'a', label: 'H1（依序插入）', value: '5 12 9 20 15 8', wide: true },
    { id: 'b', label: 'H2／要插入的數', value: '7 3 11', wide: true },
  ],
  presets: [
    { name: '例題：6 個和 3 個合併', kp: 'ds-heap#4', v: { op: 'union', a: '5 12 9 20 15 8', b: '7 3 11' } },
    { name: '7 個再插入 1 個：連續進位', v: { op: 'ins', a: '1 2 3 4 5 6 7', b: '8' } },
    { name: '從空的開始插入 1 到 4', v: { op: 'ins', a: '', b: '1 2 3 4' } },
    { name: 'Extract-min：13 個拿掉最小的', v: { op: 'ext', a: '6 14 2 9 17 11 4 20 8 13 25 10 16', b: '' } },
  ],
  build(v) {
    const a = nums(v.a), b = nums(v.b), op = v.op;
    if (new Set([...a, ...b]).size < a.length + b.length) throw new Error('數字不要重複（才看得出誰接到誰下面）');
    if (a.length > 15 || b.length > 15 || a.length + b.length > 20) throw new Error('H1、H2 各最多 15 個，加起來最多 20 個');
    let H1 = BH.build(a, 1); const F = [];
    const col = { H1: {}, H2: {}, c: {}, r: {} }; let NM = ['H1', 'H2'];
    const snap = (note, groups, o = {}) => F.push({ note, groups: groups.map(g => ({ t: BH.clone(g.t), tag: g.tag })), on: o.on || [], col: JSON.parse(JSON.stringify(col)), cur: o.cur ?? null, maxK: o.maxK ?? 3, tag: o.tag || '', n1: o.n1, n2: o.n2, names: NM.slice() });
    const union = (A, B, nA, nB, names) => {
      NM = names; const oA = new Map(A.map(t => [t, BH.ord(t)])), oB = new Map(B.map(t => [t, BH.ord(t)]));   // 先記下原本的大小：合併時樹會被改掉
      const maxK = Math.max(1, ...oA.values(), ...oB.values()) + 1;
      for (const k of Object.keys(col)) col[k] = {};
      A.forEach(t => (col.H1[BH.ord(t)] = 1)); B.forEach(t => (col.H2[BH.ord(t)] = 1));
      const rest = () => [...A.filter(t => !used.has(t)).map(t => ({ t, tag: names[0] })), ...B.filter(t => !used.has(t)).map(t => ({ t, tag: names[1] }))];
      const used = new Set(); let out = [], carry = null, links = 0;
      const view = extra => [...out.map(t => ({ t, tag: '' })), ...(extra || []), ...rest()].sort((p, q) => BH.ord(q.t) - BH.ord(p.t));
      snap(`${names[0]} 有 ${nA} 個＝${nA.toString(2)}₂，${names[1]} 有 ${nB} 個＝${nB.toString(2)}₂。從 ${BH.sub(0)} 開始，像加法一樣一位一位加。`, view(), { maxK, n1: nA, n2: nB, tag: '開始' });
      for (let k = 0; k < maxK; k++) {
        const xa = A.find(t => oA.get(t) === k), xb = B.find(t => oB.get(t) === k), xs = [xa, xb, carry].filter(Boolean);
        if (carry) col.c[k] = 1;
        const inPlay = () => xs.map(t => ({ t, tag: t === cIn ? '進位' : t === xa ? names[0] : names[1] }));
        xs.forEach(t => used.add(t)); const cIn = carry; carry = null;
        if (!xs.length) { col.r[k] = 0; continue; }
        if (xs.length === 1) {
          out.push(xs[0]); col.r[k] = 1;
          snap(`${BH.sub(k)}：只有${xs[0] === cIn ? '進位來的' : (xs[0] === xa ? ` ${names[0]} ` : ` ${names[1]} `)}一棵，直接留下。這一位是 1，不進位。`, view(), { on: [xs[0].k], cur: k, maxK, n1: nA, n2: nB, tag: '留下' });
          continue;
        }
        const keep = xs.length === 3 ? xs[2] : null, pair = xs.length === 3 ? xs.slice(0, 2) : xs;
        const [lo, hi] = pair[0].k <= pair[1].k ? pair : [pair[1], pair[0]];
        snap(`${BH.sub(k)}：有 ${xs.length} 棵${keep ? `，先留下進位來的那棵（${keep.k}），另外兩棵合成一棵` : '，要合成一棵'}。根 ${lo.k} < ${hi.k}，${hi.k} 接到 ${lo.k} 下面。`, view(inPlay().filter(g => !out.includes(g.t))), { on: [lo.k, hi.k], cur: k, maxK, n1: nA, n2: nB, tag: '比根' });
        if (keep) { out.push(keep); }
        carry = BH.link(pair[0], pair[1]); links++; col.r[k] = keep ? 1 : 0;
        snap(`變成一棵 ${BH.sub(k + 1)}（${BH.size(carry)} 個點），往上一位「進位」。${BH.sub(k)} 這一位是 ${keep ? 1 : 0}。`, view([{ t: carry, tag: '進位' }]), { on: [carry.k], cur: k, maxK, n1: nA, n2: nB, tag: '進位' });
      }
      if (carry) { out.push(carry); col.r[maxK] = 1; }
      out.sort((p, q) => BH.ord(q) - BH.ord(p));
      const n = nA + nB;
      snap(`完成：${n} 個＝${n.toString(2)}₂，剩 ${out.map(t => BH.sub(BH.ord(t))).join('、')}，每種大小最多一棵；合成了 ${links} 次。`, out.map(t => ({ t, tag: '' })), { maxK, n1: nA, n2: nB, tag: '完成' });
      return out;
    };
    if (op === 'union') {
      const H2 = BH.build(b, 2); if (!H2.length && !H1.length) throw new Error('H1、H2 至少一邊要有數');
      union(H1, H2, a.length, b.length, ['H1', 'H2']);
    } else if (op === 'ins') {
      if (!b.length) throw new Error('第二列寫要插入的數');
      let n = a.length;
      for (const k of b) { H1 = union(H1, [{ k, c: [], src: 2 }], n, 1, ['H1', '新的']); n++; }
    } else {
      if (!H1.length) throw new Error('H1 是空的');
      const m = H1.reduce((p, t) => (t.k < p.k ? t : p));
      for (const k of Object.keys(col)) col[k] = {};
      snap(`最小值一定在某棵樹的根：比 ${H1.length} 個根，最小的是 ${m.k}（在 ${BH.sub(BH.ord(m))}）。`, H1.map(t => ({ t, tag: '' })), { on: H1.map(t => t.k), tag: '找最小' });
      const kids = m.c.slice().reverse().map(t => { const c = BH.clone(t); const paint = n => { n.src = 2; n.c.forEach(paint); }; paint(c); return c; });
      const rest = H1.filter(t => t !== m);
      snap(`拿掉 ${m.k}：它的 ${kids.length} 個孩子剛好是 ${kids.map(t => BH.sub(BH.ord(t))).join('、') || '（沒有）'}，自己就是一個 binomial heap（另一個顏色）。`, [...rest.map(t => ({ t, tag: 'H1' })), ...kids.map(t => ({ t, tag: '孩子' }))].sort((p, q) => BH.ord(q.t) - BH.ord(p.t)), { tag: '拆開' });
      union(rest, kids, a.length - 1 - (2 ** BH.ord(m) - 1), 2 ** BH.ord(m) - 1, ['H1', '孩子']);
    }
    return F;
  },
  render(f, st) {
    const K = f.maxK, cols = Array.from({ length: K + 1 }, (_, i) => K - i);
    const cell = (row, k) => row[k] == null ? '' : row[k];
    const tbl = f.n1 != null ? htmlTable([
      [f.names[0], ...cols.map(k => cell(f.col.H1, k) || (k < K ? 0 : ''))],
      [f.names[1], ...cols.map(k => cell(f.col.H2, k) || (k < K ? 0 : ''))],
      ['進位', ...cols.map(k => f.col.c[k] ? 1 : '')],
      ['結果', ...cols.map(k => cell(f.col.r, k))],
    ], { head: ['', ...cols.map(k => BH.sub(k))], cls: (i, j) => j && cols[j - 1] === f.cur ? 'cur' : '' }) : '';
    st.innerHTML = BH.svg(f.groups, f.on) + tbl +
      `<p class="lm-cap"><span class="cg-sw cl-1"></span>H1 的點　<span class="cg-sw cl-4"></span>另一邊的點　藍圈：這一步在比的根${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ test_and_set 鎖（作業系統：os-sync#3）：簡單的鎖會一直被插隊；加 waiting[] 就有上限 ============ */
const TS = {
  code: {
    tas: [['while (test_and_set(&lock)) ;', 'spin'], ['/* 臨界區 */', 'cs'], ['lock = false;', 'rel']],
    bw: [['waiting[i] = true; key = true;', 'want'], ['while (waiting[i] && key) key = test_and_set(&lock);', 'spin'], ['waiting[i] = false;', 'got'], ['/* 臨界區 */', 'cs'], ['j = 從 i 的下一個開始繞，第一個 waiting[j] 是 true 的;', 'scan'], ['if (j == i) lock = false; else waiting[j] = false;', 'pass']],
  },
  nm: { tas: '只用 test_and_set', bw: '加 waiting[]（bounded waiting）' },
};
Labs.reg({
  id: 'tas', title: 'test_and_set 鎖：會不會一直被插隊', subject: 'os', lessons: ['os-sync'],
  desc: '只用 test_and_set：互斥、有進展，但放開後誰搶到看運氣；加 waiting[]，離開時直接交給下一個在等的人，最多等 n−1 輪',
  form: [
    { id: 'alg', label: '做法', type: 'select', value: 'tas', options: Object.entries(TS.nm) },
    { id: 'r', label: '每個行程要進臨界區幾次（2～3 個行程）', value: '4 1' },
    { id: 's', label: '誰走一步（一直重複這個順序）', value: '0 1 0 0', wide: true },
  ],
  presets: [
    { name: '只用 test_and_set：P1 一直被插隊', v: { alg: 'tas', r: '4 1', s: '0 1 0 0' } },
    { name: '同樣順序，加 waiting[]', v: { alg: 'bw', r: '4 1', s: '0 1 0 0' } },
    { name: '三個行程：最多被插隊 n−1 = 2 次', v: { alg: 'bw', r: '1 1 1', s: '0 0 1 2' } },
  ],
  build(v) {
    const C = TS.code[v.alg] || TS.code.tas, bw = v.alg === 'bw';
    const left = nums(v.r).map(x => Math.max(0, Math.min(6, x | 0))), n = left.length;
    if (n < 2 || n > 3) throw new Error('寫 2 或 3 個數（每個行程要進幾次）');
    const pat = nums(v.s).map(x => x | 0).filter(x => x >= 0 && x < n); if (!pat.length) throw new Error(`順序裡寫 0～${n - 1}`);
    const lineOf = k => C.findIndex(l => l[1] === k);
    const pc = Array(n).fill(0), spin = Array(n).fill(0), byp = Array(n).fill(0), maxByp = Array(n).fill(0), trying = Array(n).fill(false), key = Array(n).fill(true), jv = Array(n).fill(null), entered = Array(n).fill(0);
    const waiting = Array(n).fill(false); let lock = false;
    const F = [], inCS = i => left[i] > 0 && pc[i] >= lineOf('cs');   // 從臨界區那行到放開之前，都算在裡面（手上拿著鎖）
    const snap = (note, who, hl = '') => F.push({ C, n, alg: v.alg, pc: pc.slice(), spin: spin.slice(), byp: byp.slice(), maxByp: maxByp.slice(), left: left.slice(), lock, waiting: waiting.slice(), who, hl, inn: [...Array(n).keys()].map(inCS), note });
    snap(`lock = false。依序讓 ${pat.map(i => 'P' + i).join('、')} 各走一步，一直重複。`, -1);
    const enter = i => { entered[i]++; for (let j = 0; j < n; j++) if (j !== i && trying[j]) { byp[j]++; maxByp[j] = Math.max(maxByp[j], byp[j]); } trying[i] = false; byp[i] = 0; };
    for (let t = 0, idle = 0; t < 120 && left.some(x => x > 0); t++) {
      const i = pat[t % pat.length];
      if (!left[i]) { if (++idle > pat.length * 2) break; continue; } idle = 0;
      const L = C[pc[i]][1]; let note = '', hl = '';
      if (!bw) {
        if (L === 'spin') {
          trying[i] = true; const old = lock; lock = true;
          if (old) { spin[i]++; note = `P${i}：test_and_set 回傳 true（別人拿著），繼續轉。`; }
          else { pc[i] = 1; enter(i); note = `P${i}：test_and_set 回傳 false，lock 變 true，搶到了。`; }
          hl = 'lock';
        } else if (L === 'cs') { pc[i] = 2; note = `P${i} 在臨界區做事。`; }
        else { lock = false; left[i]--; pc[i] = 0; spin[i] = 0; hl = 'lock'; note = `P${i} 放開：lock = false。${left[i] ? `它還要進 ${left[i]} 次，下一步又會去搶。` : '它不想再進了。'}`; }
      } else {
        if (L === 'want') { waiting[i] = true; key[i] = true; trying[i] = true; pc[i] = 1; hl = 'w' + i; note = `P${i}：舉手，waiting[${i}] = true。`; }
        else if (L === 'spin') {
          if (!(waiting[i] && key[i])) { pc[i] = 2; note = waiting[i] ? `P${i}：key = false，跳出迴圈。` : `P${i}：waiting[${i}] 被別人改成 false＝位子交給我了，跳出迴圈（lock 一直是 true，沒有放開過）。`; }
          else { const old = lock; lock = true; key[i] = old; hl = 'lock'; if (old) { spin[i]++; note = `P${i}：test_and_set 回傳 true，繼續轉。`; } else note = `P${i}：test_and_set 回傳 false，key = false，下一步跳出迴圈。`; }
        } else if (L === 'got') { waiting[i] = false; pc[i] = 3; enter(i); hl = 'w' + i; note = `P${i}：waiting[${i}] = false，進臨界區。`; }
        else if (L === 'cs') { pc[i] = 4; note = `P${i} 在臨界區做事。`; }
        else if (L === 'scan') { let j = (i + 1) % n; while (j !== i && !waiting[j]) j = (j + 1) % n; jv[i] = j; pc[i] = 5; note = j === i ? `P${i}：繞一圈，沒有人在等。` : `P${i}：從 P${(i + 1) % n} 開始繞，第一個在等的是 P${j}。`; }
        else {
          const j = jv[i]; if (j === i) { lock = false; hl = 'lock'; note = `P${i}：沒人在等，lock = false。`; } else { waiting[j] = false; hl = 'w' + j; note = `P${i}：不放開 lock，直接把 waiting[${j}] 改成 false，位子交給 P${j}。`; }
          left[i]--; pc[i] = 0; spin[i] = 0; if (!left[i]) note += ` P${i} 不想再進了。`;
        }
      }
      snap(note, i, hl);
    }
    const worst = Math.max(...maxByp), wi = maxByp.indexOf(worst);
    F[F.length - 1].end = true;
    F[F.length - 1].note += ` 結束：最多被插隊 ${worst} 次（P${wi}）。${bw ? `有上限：最多 n−1 = ${n - 1} 次。` : '沒有上限：搶的時機一直不對，就會一直被插隊。'}`;
    return F;
  },
  render(f, st) {
    const col = i => {
      const li = f.C.map((l, k) => `<li class="${f.left[i] && k === f.pc[i] ? (f.inn[i] ? 'ok' : f.spin[i] && l[1] === 'spin' ? 'wait' : f.who === i ? 'cur' : 'nx') : ''}"><code>${esc(l[0].replace(/\bi\b/g, i))}</code></li>`).join('');
      return `<div class="wp-side pt-side"><div class="wp-h">P${i}<small>${f.left[i] ? `還要進 ${f.left[i]} 次` : '不想進了'}${f.spin[i] ? `　空轉 ${f.spin[i]} 圈` : ''}${f.byp[i] ? `　被插隊 ${f.byp[i]} 次` : ''}</small></div><ol class="cm-code" start="0">${li}</ol></div>`;
    };
    const ch = (t, on, cls) => `<span class="wp-c${on ? ' ' + cls : ''}">${t}</span>`;
    const who = [...Array(f.n).keys()].filter(i => f.inn[i]);
    st.innerHTML = `<div class="wp-ctr">${ch(`lock <b>${f.lock}</b>`, f.hl === 'lock', 'on')}${f.alg === 'bw' ? f.waiting.map((w, j) => ch(`waiting[${j}] <b>${w}</b>`, f.hl === 'w' + j, 'on')).join('') : ''}${ch(`臨界區：<b>${who.length ? who.map(i => 'P' + i).join('、') : '空'}</b>`, who.length, who.length > 1 ? 'tl-bad' : 'ok')}</div><div class="wp-wrap">${[...Array(f.n).keys()].map(col).join('')}</div><p class="lm-cap">有色條的那行＝下一步要執行的　藍：剛走一步的行程　橘：卡在 while 空轉　綠：在臨界區</p>`;
  },
});

/* ============ Bloom filter（資結：ds-hash#4）：說「沒有」一定對，說「有」可能錯 ============ */
const BF = {
  /* 「x 3x 7x+1」→ [{a:1,b:0},{a:3,b:0},{a:7,b:1}] */
  parse(s) {
    const H = String(s || '').trim().split(/[\s,，]+/).filter(Boolean).map(t => {
      const m = t.replace(/\s/g, '').match(/^(\d*)x(?:\+(\d+))?$/); if (!m) throw new Error(`雜湊函數「${t}」寫成 ax 或 ax+b（例如 3x、7x+1）`);
      return { a: m[1] === '' ? 1 : +m[1], b: m[2] ? +m[2] : 0 };
    });
    if (!H.length || H.length > 4) throw new Error('雜湊函數 1～4 個'); return H;
  },
  txt: h => `${h.a === 1 ? '' : h.a}x${h.b ? '+' + h.b : ''}`,
};
Labs.reg({
  id: 'bloom', title: 'Bloom filter：只會誤判成「有」', subject: 'ds', lessons: ['ds-hash'],
  desc: '加入：k 個雜湊位置都設成 1。查詢：有一位是 0 就一定沒有；全部是 1 只能說可能有——可能是別人湊巧把那些位都設成 1',
  form: [
    { id: 'm', label: '幾個位元 m', type: 'number', value: '10', size: 3 },
    { id: 'h', label: '雜湊函數（mod m）', value: 'x 3x' },
    { id: 'add', label: '加入', value: '4 7', wide: true },
    { id: 'del', label: '硬刪掉（示範為什麼不行）', value: '' },
    { id: 'q', label: '查詢', value: '8 2 14', wide: true },
  ],
  presets: [
    { name: '例題：加入 4、7，查 8、2', kp: 'ds-hash#4', v: { m: '10', h: 'x 3x', add: '4 7', del: '', q: '8 2 14' } },
    { name: '放太多：偽陽性變多', v: { m: '10', h: 'x 3x', add: '4 7 5 9 13', del: '', q: '8 1 15 2 19' } },
    { name: '硬刪 4：害 12 被查成沒有', v: { m: '10', h: 'x 3x', add: '4 7 12', del: '4', q: '7 12' } },
    { name: '同樣五個數，位元多一倍', v: { m: '20', h: 'x 3x 7x+1', add: '4 7 5 9 13', del: '', q: '8 2 6 11 15' } },
  ],
  build(v) {
    const m = Math.max(4, Math.min(24, +v.m | 0)), H = BF.parse(v.h), k = H.length;
    const add = nums(v.add), del = nums(v.del), q = nums(v.q);
    if (add.length > 10 || q.length > 8) throw new Error('加入最多 10 個、查詢最多 8 個');
    const pos = x => H.map(h => ((h.a * x + h.b) % m + m) % m);
    const calc = x => H.map((h, i) => `h${i + 1}=${pos(x)[i]}`).join('、');
    const bits = Array(m).fill(0), inSet = new Set(), F = [];
    const snap = (note, o = {}) => F.push({ bits: bits.slice(), m, note, hl: o.hl || [], good: o.good || [], bad: o.bad || [], gone: o.gone || [], set: [...inSet], tag: o.tag || '', verdict: o.verdict || '' });
    snap(`${m} 個位元全是 0；${k} 個雜湊函數：${H.map((h, i) => `h${i + 1}(x)=(${BF.txt(h)}) mod ${m}`).join('、')}。`);
    for (const x of add) {
      const p = pos(x), shared = p.filter(i => bits[i]);
      p.forEach(i => (bits[i] = 1)); inSet.add(x);
      snap(`加入 ${x}：${calc(x)}，這幾位設成 1。${shared.length ? `位元 ${[...new Set(shared)].join('、')} 本來就是 1（跟別人共用）。` : ''}`, { hl: p, tag: '加入' });
    }
    for (const x of del) {
      const p = pos(x); p.forEach(i => (bits[i] = 0)); inSet.delete(x);
      snap(`硬刪 ${x}：把 ${calc(x)} 這幾位清成 0。但別人可能也用到這些位元……`, { gone: p, tag: '硬刪' });
    }
    let fp = 0, fn = 0;
    for (const x of q) {
      const p = pos(x), z = p.filter(i => !bits[i]);
      if (z.length) {
        const lie = inSet.has(x); if (lie) fn++;   // 加過、沒被刪，卻有一位是 0：只可能是別人被硬刪時一起清掉
        snap(`查 ${x}：${calc(x)}。位元 ${[...new Set(z)].join('、')} 是 0 → 一定沒有。${lie ? `但 ${x} 明明加過：剛剛硬刪把它的位元清掉了，這是偽陰性。` : ''}`, { hl: p, good: lie ? [] : z, bad: lie ? z : [], tag: lie ? '偽陰性' : '一定沒有', verdict: lie ? 'bad' : 'good' });
      } else if (inSet.has(x)) snap(`查 ${x}：${calc(x)}，全部是 1 → 可能有。${x} 真的加過，答對。`, { hl: p, tag: '可能有', verdict: 'good' });
      else { fp++; snap(`查 ${x}：${calc(x)}，全部是 1 → 可能有。但 ${x} 根本沒加過：這些位元是別人設的，這就是偽陽性。`, { bad: p, tag: '偽陽性', verdict: 'bad' }); }
    }
    const n = inSet.size, est = Math.pow(1 - Math.exp(-k * n / m), k), ones = bits.filter(Boolean).length;
    snap(`${m} 位裡有 ${ones} 位是 1。查了 ${q.length} 次，偽陽性 ${fp} 次${del.length ? `、偽陰性 ${fn} 次（硬刪害的）` : ''}。估計值 $(1-e^{-kn/m})^k=(1-e^{-${k}\\cdot ${n}/${m}})^{${k}}\\approx ${(est * 100).toFixed(0)}\\%$：放越多、位元越少，越容易誤判。`, { tag: '完成' });
    return F;
  },
  render(f, st) {
    const cls = i => [f.bad.includes(i) ? 'bf-bad' : f.good.includes(i) ? 'bf-good' : f.gone.includes(i) ? 'bf-gone' : f.hl.includes(i) ? 'hl' : '', f.bits[i] ? 'bf-one' : ''].join(' ');
    st.innerHTML = svgArray(f.bits, { cls }) +
      `<p class="lm-cap">加過的：${f.set.length ? f.set.join('、') : '（還沒有）'}${f.tag ? `　<b class="${f.verdict === 'bad' ? 'bad-t' : f.verdict === 'good' ? 'good-t' : ''}">${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ 跳躍串列（資結：ds-btree#5）：往右會過頭就往下 ============ */
const SKL = {
  /* 一欄一個元素，最左邊是頭（每一層都有）；node = {k, h} */
  svg(cols, o) {
    const CW = 34, RH = 40, top = Math.max(...cols.map(c => c.h)), W = 16 + cols.length * CW + 10, H = top * RH + 28;
    const X = i => 16 + i * CW + CW / 2, Y = L => 12 + (top - L) * RH + 12;   // L 從 1 開始，最上層在上面
    let e = '', b = '', lab = '';
    for (let L = 1; L <= top; L++) {
      lab += `<text class="lm-t sub" x="6" y="${Y(L) + 4}" text-anchor="start">${L}</text>`;
      let prev = 0;
      for (let i = 1; i <= cols.length; i++) {
        if (i < cols.length && cols[i].h < L) continue;
        const x2 = i < cols.length ? X(i) - 14 : X(cols.length - 1) + CW / 2 + 4;
        const on = o.walk.some(w => w.L === L && w.from === prev && w.to === i);
        e += `<line class="sk-e ${on ? 'on' : ''}" x1="${X(prev) + 13}" y1="${Y(L)}" x2="${x2}" y2="${Y(L)}"${i < cols.length ? ' marker-end="url(#sk-ar)"' : ''}/>`;
        if (i === cols.length) e += `<line class="sk-end" x1="${x2}" y1="${Y(L) - 7}" x2="${x2}" y2="${Y(L) + 7}"/>`;   // 一條短直線＝這層到底了（null）
        prev = i;
      }
    }
    cols.forEach((c, i) => {
      if (c.h > 1) e += `<line class="sk-v" x1="${X(i)}" y1="${Y(c.h) + 12}" x2="${X(i)}" y2="${Y(1) - 12}"/>`;
      for (let L = 1; L <= c.h; L++) {
        const st = o.cur && o.cur.i === i && o.cur.L === L ? 'cur' : o.look && o.look.i === i && o.look.L === L ? (o.look.over ? 'over' : 'look') : o.found === i ? 'ok' : o.isNew === i ? 'new' : o.path.some(p => p.i === i && p.L === L) ? 'path' : '';
        b += `<g class="sk-n ${st}"><rect x="${X(i) - 13}" y="${Y(L) - 12}" width="26" height="24" rx="5"/><text x="${X(i)}" y="${Y(L) + 4.5}">${i ? c.k : '頭'}</text></g>`;
      }
    });
    return LM.W(W, H, `<defs><marker id="sk-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="sk-ar"/></marker></defs>${e}${lab}${b}`, 'sk');
  },
};
Labs.reg({
  id: 'skip', title: '跳躍串列：往右會過頭就往下', subject: 'ds', lessons: ['ds-btree'],
  desc: '從最上層的頭開始，下一個不超過目標就往右，會超過（或到底）就往下一層；插入時丟硬幣決定蓋幾層',
  form: [
    { id: 'keys', label: '元素（會排序）', value: '1 3 4 7 9 12', wide: true },
    { id: 'hs', label: '各幾層（空白＝丟硬幣）', value: '3 1 2 1 3 1', wide: true },
    { id: 'op', label: '做什麼', type: 'select', value: 'find', options: [['find', '搜尋'], ['ins', '插入（丟硬幣）']] },
    { id: 'x', label: '目標', type: 'number', value: '7', size: 4 },
    { id: 'seed', label: '硬幣種子', type: 'number', value: '3', size: 4 },
  ],
  presets: [
    { name: '圖上的例子：找 7', v: { keys: '1 3 4 7 9 12', hs: '3 1 2 1 3 1', op: 'find', x: '7', seed: '3' } },
    { name: '剛剛的寫題：找 9', v: { keys: '1 3 5 7 9 11', hs: '1 2 1 3 1 2', op: 'find', x: '9', seed: '3' } },
    { name: '插入 5：丟硬幣決定幾層', v: { keys: '1 3 4 7 9 12', hs: '3 1 2 1 3 1', op: 'ins', x: '5', seed: '7' } },
    { name: '運氣很差：全部只有 1 層', v: { keys: '1 3 4 7 9 12 15 18', hs: '1 1 1 1 1 1 1 1', op: 'find', x: '18', seed: '3' } },
  ],
  build(v) {
    const ks = [...new Set(nums(v.keys))].sort((a, b) => a - b); if (!ks.length) throw new Error('至少一個元素'); if (ks.length > 9) throw new Error('最多 9 個元素');
    const x = +v.x; if (!Number.isFinite(x)) throw new Error('目標要是數字');
    const rnd = LM.rng(Math.imul((+v.seed | 0) + 1, 2654435761) >>> 0), flip = () => rnd() < 0.5, MAXH = 5;   // 種子先打散：xorshift 從小的種子開始，前幾個數都很小
    for (let w = 0; w < 4; w++) rnd();
    const coin = () => { const fs = []; let h = 1; while (h < MAXH) { const c = flip(); fs.push(c); if (!c) break; h++; } return { h, fs }; };
    const given = nums(v.hs);
    let cols = [{ k: -Infinity, h: 1 }, ...ks.map((k, i) => ({ k, h: given[i] ? Math.max(1, Math.min(MAXH, given[i] | 0)) : coin().h }))];
    const fixHead = () => { cols[0].h = Math.max(...cols.slice(1).map(c => c.h)); };
    fixHead();
    const F = [], path = [], walk = [];
    const snap = (note, o = {}) => F.push({ cols: cols.map(c => ({ ...c })), note, path: path.slice(), walk: walk.slice(), cur: o.cur || null, look: o.look || null, found: o.found ?? null, isNew: o.isNew ?? null, steps: o.steps ?? null, tag: o.tag || '' });
    const avg = cols.slice(1).reduce((s, c) => s + c.h, 0) / ks.length;
    snap(`${ks.length} 個元素，共 ${cols[0].h} 層；每個元素平均 ${LM.fmt(avg, 2)} 層。最左邊的「頭」每一層都有。`);
    if (v.op === 'ins' && ks.includes(x)) throw new Error(`${x} 已經在裡面`);
    /* 搜尋（插入也是先找位置）：記下每一層最後停在哪 */
    let i = 0, L = cols[0].h, steps = 0; const upd = [];
    path.push({ i, L });
    snap(`${v.op === 'ins' ? `插入 ${x}：先找位置。` : `找 ${x}：`}從頭的第 ${L} 層開始。`, { cur: { i, L }, tag: '開始' });
    for (;;) {
      let j = i + 1; while (j < cols.length && cols[j].h < L) j++;
      const nx = j < cols.length ? cols[j] : null;
      if (nx && nx.k <= x && !(v.op === 'ins' && nx.k === x)) {
        if (nx.k === x) { walk.push({ L, from: i, to: j }); steps++; i = j; path.push({ i, L }); snap(`第 ${L} 層：下一個是 ${x}，找到了！共走 ${steps} 步。`, { found: i, steps, tag: '找到' }); break; }
        snap(`第 ${L} 層：下一個是 ${nx.k} ≤ ${x}，往右。`, { cur: { i, L }, look: { i: j, L }, tag: '往右' });
        walk.push({ L, from: i, to: j }); steps++; i = j; path.push({ i, L });
        continue;
      }
      snap(`第 ${L} 層：下一個${nx ? `是 ${nx.k} > ${x}，會過頭` : '沒有了'}${L > 1 ? '，往下一層。' : '。'}`, { cur: { i, L }, look: nx ? { i: j, L, over: true } : null, tag: L > 1 ? '往下' : '到底' });
      upd[L] = i;
      if (L === 1) {
        if (v.op === 'find') snap(`第 1 層也過頭了：${x} 不在裡面。共走 ${steps} 步。`, { cur: { i, L }, steps, tag: '沒有' });
        break;
      }
      L--; steps++; path.push({ i, L });
    }
    if (v.op === 'ins') {
      const { h, fs } = coin();
      snap(`丟硬幣：${fs.map(c => (c ? '正' : '反')).join('、') || '（已經到上限）'} → ${x} 蓋 ${h} 層${fs.length && !fs[fs.length - 1] ? '（丟到反面就停）' : ''}。`, { tag: '丟硬幣' });
      const at = cols.findIndex((c, k) => k > 0 && c.k > x), pos = at < 0 ? cols.length : at;
      const oldTop = cols[0].h; cols.splice(pos, 0, { k: x, h }); fixHead();
      path.length = 0; walk.length = 0;
      snap(`接進去：在第 1～${h} 層，從剛剛每層停下來的那個點，把箭頭改指向 ${x}${h > oldTop ? '；比原本還高，頭也跟著長高' : ''}。`, { isNew: pos, tag: '接上' });
    }
    return F;
  },
  render(f, st) {
    st.innerHTML = SKL.svg(f.cols, f) + `<p class="lm-cap">左邊數字＝第幾層　藍：現在停的點　虛框：下一個（淡＝會過頭，不走）${f.steps != null ? `　走了 ${f.steps} 步` : ''}${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ B+ 樹（資結：ds-btree#3）：葉子分裂「複製」上去、內部分裂「推」上去；範圍查詢沿著葉子往右讀 ============ */
const BP = {
  clone(n) { return { id: n.id, leaf: n.leaf, k: n.k.slice(), c: n.c.map(BP.clone) }; },
  s: n => `[${n.k.join(' ')}]`,
  leaves(r) { const L = []; (function w(n) { if (n.leaf) L.push(n); else n.c.forEach(w); })(r); return L; },
};
Labs.reg({
  id: 'bplus', title: 'B+ 樹：資料都在葉子，葉子串起來', subject: 'ds', lessons: ['ds-btree'],
  desc: '葉子滿了分裂時，右半第一個鍵「複製」上去（葉子裡還留著）；內部節點分裂時，中間的鍵「推」上去（下面不留）。範圍查詢：找到起點的葉子，沿著鏈往右讀',
  form: [
    { id: 'keys', label: '依序插入', value: '10 20 30 40 50', wide: true },
    { id: 'max', label: '每個節點最多幾個鍵', type: 'select', value: '3', options: [['2', '2'], ['3', '3']] },
    { id: 'lo', label: '範圍查詢：從', type: 'number', value: '30', size: 4 },
    { id: 'hi', label: '到', type: 'number', value: '50', size: 4 },
  ],
  presets: [
    { name: '圖上的例子：找 30～50', v: { keys: '10 20 30 40 50', max: '3', lo: '30', hi: '50' } },
    { name: '兩種分裂：複製 vs 推上去', v: { keys: '1 2 3 4 5 6 7', max: '2', lo: '3', hi: '5' } },
    { name: '範圍跨好幾個葉子', v: { keys: '5 10 15 20 25 30 35 40', max: '2', lo: '12', hi: '33' } },
  ],
  build(v) {
    const K = +v.max === 2 ? 2 : 3, a = nums(v.keys); if (!a.length) throw new Error('至少插入一個數'); if (a.length > 12) throw new Error('最多 12 個');
    let id = 0, root = { id: id++, leaf: true, k: [], c: [] }; const F = [];
    const snap = (note, o = {}) => F.push({ root: BP.clone(root), note, K, cur: o.cur ?? null, hl: o.hl || [], cp: o.cp ?? null, push: o.push ?? null, got: o.got || [], walk: o.walk || [], over: o.over ?? null, tag: o.tag || '' });
    snap(`每個節點最多 ${K} 個鍵。資料只放在葉子；內部節點的鍵只用來指路。`);
    for (const x of a) {
      const path = []; let n = root;
      while (!n.leaf) { path.push(n); let i = 0; while (i < n.k.length && x >= n.k[i]) i++; n = n.c[i]; }
      if (n.k.includes(x)) { snap(`${x} 已經在樹裡。`, { cur: n.id }); continue; }
      n.k.push(x); n.k.sort((p, q) => p - q);
      snap(`插入 ${x}：一定放在葉子。${n.k.length > K ? `葉子 ${BP.s(n)} 超過 ${K} 個，要分裂。` : ''}`, { cur: n.id, hl: [x], over: n.k.length > K ? n.id : null, tag: '插入' });
      let child = n;
      for (let d = path.length; d >= 0 && child.k.length > K; d--) {
        let up, L, R;
        if (child.leaf) {
          const m = Math.ceil(child.k.length / 2);
          L = { id: child.id, leaf: true, k: child.k.slice(0, m), c: [] }; R = { id: id++, leaf: true, k: child.k.slice(m), c: [] }; up = R.k[0];
        } else {
          const m = Math.floor(child.k.length / 2);
          L = { id: child.id, leaf: false, k: child.k.slice(0, m), c: child.c.slice(0, m + 1) }; R = { id: id++, leaf: false, k: child.k.slice(m + 1), c: child.c.slice(m + 1) }; up = child.k[m];
        }
        const isLeaf = child.leaf;
        if (d === 0) root = { id: id++, leaf: false, k: [up], c: [L, R] };
        else { const P = path[d - 1], j = P.c.indexOf(child); P.c.splice(j, 1, L, R); P.k.splice(j, 0, up); }
        const P = d === 0 ? root : path[d - 1];
        snap(isLeaf ? `葉子分裂成 ${BP.s(L)} 和 ${BP.s(R)}：右半第一個 ${up}「複製」上去指路，葉子裡還留著 ${up}（資料只在葉子）。${d === 0 ? '樹長高一層。' : ''}`
          : `內部節點分裂成 ${BP.s(L)} 和 ${BP.s(R)}：中間的 ${up}「推」上去，下面不留（內部的鍵只是路標，不用重複）。${d === 0 ? '樹長高一層。' : ''}`,
          { cur: P.id, cp: isLeaf ? up : null, push: isLeaf ? null : up, over: P.k.length > K ? P.id : null, tag: isLeaf ? '葉子分裂：複製' : '內部分裂：推上去' });
        child = P;
      }
    }
    const lo = +v.lo, hi = +v.hi;
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi) {
      let n = root; const down = [];
      while (!n.leaf) { down.push(n.id); let i = 0; while (i < n.k.length && lo >= n.k[i]) i++; n = n.c[i]; }
      snap(`範圍查詢 ${lo}～${hi}：先像搜尋 ${lo} 一樣，從根走到葉子 ${BP.s(n)}（走了 ${down.length + 1} 層）。`, { cur: n.id, walk: down, tag: '找起點' });
      const Ls = BP.leaves(root); let li = Ls.indexOf(n); const got = [], walk = [n.id]; let hops = 0;
      for (;;) {
        const leaf = Ls[li], inR = leaf.k.filter(k => k >= lo && k <= hi); got.push(...inR);
        const stop = leaf.k.some(k => k > hi) || li === Ls.length - 1;
        snap(`讀葉子 ${BP.s(leaf)}：${inR.length ? `${inR.join('、')} 在範圍內` : '沒有在範圍內的'}。${stop ? (leaf.k.some(k => k > hi) ? `看到比 ${hi} 大的，停。` : '已經是最後一個葉子，停。') : '沿著鏈往右，到下一個葉子。'}`, { cur: leaf.id, got: got.slice(), walk: walk.slice(), tag: stop ? '完成' : '往右讀' });
        if (stop) break; li++; hops++; walk.push(Ls[li].id);
      }
      F[F.length - 1].note += ` 找到 ${got.length} 筆：${got.join('、') || '（沒有）'}。從起點只沿著葉子往右走了 ${hops} 次，不用回到樹裡。`;
    }
    return F;
  },
  render(f, st) {
    const KW = 26, GAP = 20, LH = 62, levels = [];   // 葉子之間留 20，鏈的箭頭才看得到
    (function walk(n, d) { (levels[d] = levels[d] || []).push(n); n._d = d; n.c.forEach(c => walk(c, d + 1)); })(f.root, 0);
    const wOf = n => Math.max(1, n.k.length) * KW + 8;
    let x = 8; const place = n => { if (!n.c.length) { n._x = x + wOf(n) / 2; x += wOf(n) + GAP; } else { n.c.forEach(place); n._x = (n.c[0]._x + n.c[n.c.length - 1]._x) / 2; } };
    place(f.root);
    const cw = x - GAP + 8, W = Math.max(300, cw), off = (W - cw) / 2, H = levels.length * LH - LH + 28 + 22;
    levels.forEach(lv => lv.forEach(n => { n._x += off; }));
    let e = '', b = '';
    const Y = n => 10 + n._d * LH;
    levels.forEach(lv => lv.forEach(n => {
      const w = wOf(n), cls = n.id === f.over ? 'over' : n.id === f.cur ? 'on' : f.walk.includes(n.id) ? 'bp-walk' : '';
      n.c.forEach(c => { e += LM.line(n._x, Y(n) + 28, c._x, Y(c), ''); });
      b += `<g class="lm-node ${n.leaf ? 'bp-leaf' : ''} ${cls}"><rect x="${n._x - w / 2}" y="${Y(n)}" width="${w}" height="28" rx="6"/>`;
      n.k.forEach((k, i) => { const kx = n._x - w / 2 + 4 + i * KW; b += `${i ? `<line class="lm-sep" x1="${kx}" y1="${Y(n) + 4}" x2="${kx}" y2="${Y(n) + 24}"/>` : ''}<text data-k="${k}" class="${n.leaf && f.got.includes(k) ? 'hit' : k === f.cp || (!n.leaf && k === f.push) || f.hl.includes(k) ? 'hl' : ''}" x="${kx + KW / 2}" y="${Y(n) + 19}">${k}</text>`; });
      b += '</g>';
    }));
    const L = levels[levels.length - 1];
    for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], y = Y(a) + 14; e += `<line class="bp-link" x1="${a._x + wOf(a) / 2}" y1="${y}" x2="${c._x - wOf(c) / 2 - 2}" y2="${y}" marker-end="url(#bp-ar)"/>`; }
    st.innerHTML = LM.W(W, H, `<defs><marker id="bp-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="bp-arh"/></marker></defs>${e}${b}`, 'btree') +
      `<p class="lm-cap">最多 ${f.K} 個鍵　底下有底色的＝葉子（資料在這裡），箭頭＝葉子串成的鏈${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ Johnson（演算法：al-sp#4）：Bellman-Ford 算 h → 改權重 → Dijkstra → 換回來 ============ */
const JN = {
  parse(s) {
    const tok = String(s || '').trim().split(/[\s,，、]+/).filter(Boolean), es = [], ws = [];
    for (const t of tok) { const m = t.match(/^(.+?)>(.+?):(-?\d+)$/); if (!m) throw new Error(`看不懂「${t}」：寫成 a>b:權重（例如 a>b:-2）`); es.push(`${m[1]}>${m[2]}`); ws.push(+m[3]); }
    const G = SC.parse(es.join(' '), true);
    if (G.E.length !== ws.length) throw new Error('同一條邊不要寫兩次');
    G.w = ws;
    /* 版面：點排在圓上（凸多邊形，邊不會穿過別的點），q 放圓心；穿過圓心附近的邊彎開，互相反向的一對也彎開 */
    const n = G.n, r = n <= 3 ? 62 : n <= 5 ? 88 : 100, cx = r + SC.R + 46, cy = r + SC.R + 28, a0 = n === 4 ? -Math.PI * 3 / 4 : -Math.PI / 2;
    G.P = G.V.map((_, u) => [cx + r * Math.cos(a0 + 2 * Math.PI * u / n), cy + r * Math.sin(a0 + 2 * Math.PI * u / n)]);
    G.C = [cx, cy]; G.W = 2 * cx; G.H = 2 * cy;
    G.bend = i => { const [u, v] = G.E[i], [x1, y1] = G.P[u], [x2, y2] = G.P[v]; if (G.E.some(([a, b]) => a === v && b === u)) return 16; const dd = Math.abs((x2 - x1) * (y1 - cy) - (x1 - cx) * (y2 - y1)) / Math.hypot(x2 - x1, y2 - y1); return dd < 20 ? 44 : 0; };
    return G;
  },
  f: x => (x === Infinity ? '∞' : x < 0 ? '−' + -x : String(x)),
};
Labs.reg({
  id: 'johnson', title: 'Johnson：改權重，讓 Dijkstra 能用', subject: 'al', lessons: ['al-sp'],
  desc: '加一個點 q 連到每個點（權重 0），Bellman-Ford 算出 h(v)；每條邊改成 w + h(u) − h(v)，一定 ≥ 0；從起點跑 Dijkstra，最後換回原本的距離',
  form: [
    { id: 'e', label: '有向邊（a>b:權重）', value: 'a>b:-2 b>c:3 a>c:2', wide: true },
    { id: 's', label: 'Dijkstra 起點', value: 'a', size: 4 },
  ],
  presets: [
    { name: '例題：a→b 是 −2', kp: 'al-sp#4', v: { e: 'a>b:-2 b>c:3 a>c:2', s: 'a' } },
    { name: 'CLRS 的 5 點圖', v: { e: '1>2:3 1>3:8 1>5:-4 2>4:1 2>5:7 3>2:4 4>1:2 4>3:-5 5>4:6', s: '1' } },
    { name: '有負環：做不下去', v: { e: 'a>b:1 b>c:-3 c>a:1 a>d:2', s: 'a' } },
  ],
  build(v) {
    const G = JN.parse(v.e), { n, V, E, w } = G, s = V.indexOf(String(v.s).trim());
    if (s < 0) throw new Error(`起點「${v.s}」不在圖上`);
    const F = [], f = JN.f;
    const snap = (note, o = {}) => F.push(Object.assign({ G, note, ph: 'orig', h: null, wh: null, q: false, d: null, done: [], on: [], cur: null, tag: '' }, o));
    snap(`原圖有負的邊，Dijkstra 不能直接用。不能每條邊加同一個常數（經過的邊數不同，加的量不同）。`, { tag: '原圖' });
    /* Bellman-Ford：q 到每個點 0 */
    let h = Array(n).fill(0);
    snap(`加一個新點 q，連到每個點，權重都是 0。所以一開始 h(v) = δ(q, v) 最多是 0。`, { q: true, h: h.slice(), ph: 'bf', tag: '加 q' });
    let neg = false;
    for (let r = 1; r <= n; r++) {
      const ch = [];
      E.forEach(([a, b], i) => { if (h[a] + w[i] < h[b]) { h[b] = h[a] + w[i]; ch.push(i); } });
      if (!ch.length) { snap(`第 ${r} 輪：沒有任何 h 變小，Bellman-Ford 結束。h(v) = ${V.map((x, u) => `${x}:${f(h[u])}`).join('、')}。`, { q: true, h: h.slice(), ph: 'bf', tag: 'h 算好了' }); break; }
      if (r === n) { neg = true; snap(`第 ${r} 輪（已經是第 n = ${n} 輪）還在變小：有負環。最短路徑沒有定義，Johnson 停在這裡。`, { q: true, h: h.slice(), ph: 'bf', on: ch, tag: '負環' }); break; }
      snap(`第 ${r} 輪：把每條邊鬆弛一次，${ch.map(i => `${V[E[i][0]]}→${V[E[i][1]]} 讓 h(${V[E[i][1]]}) 變 ${f(h[E[i][1]])}`).join('；')}。`, { q: true, h: h.slice(), ph: 'bf', on: ch, tag: `第 ${r} 輪` });
    }
    if (neg) return F;
    const wh = E.map(([a, b], i) => w[i] + h[a] - h[b]);
    E.forEach(([a, b], i) => {
      snap(`改 ${V[a]}→${V[b]}：ŵ = w + h(${V[a]}) − h(${V[b]}) = ${f(w[i])} + (${f(h[a])}) − (${f(h[b])}) = ${f(wh[i])}${wh[i] === 0 ? `（變 0：h(${V[a]}) + w 剛好等於 h(${V[b]})，這條邊在 q 出發的最短路徑上）` : ''}。`, { h: h.slice(), wh: wh.map((x, j) => (j <= i ? x : null)), ph: 'rw', on: [i], tag: '改權重' });
    });
    snap(`全部改好：每條 ŵ ≥ 0（三角不等式 h(${'v'}) ≤ h(u) + w(u,v)）。接著從 ${V[s]} 跑 Dijkstra。`, { h: h.slice(), wh, ph: 'rw', tag: '都 ≥ 0' });
    /* Dijkstra on ŵ */
    const d = Array(n).fill(Infinity), done = Array(n).fill(false); d[s] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1; for (let x = 0; x < n; x++) if (!done[x] && d[x] < Infinity && (u < 0 || d[x] < d[u])) u = x;
      if (u < 0) break; done[u] = true;
      const rl = []; E.forEach(([a, b], i) => { if (a === u && !done[b] && d[u] + wh[i] < d[b]) { d[b] = d[u] + wh[i]; rl.push(i); } });
      snap(`Dijkstra：取出還沒確定裡 δ̂ 最小的 ${V[u]}（${f(d[u])}），確定。${rl.length ? '更新 ' + rl.map(i => `${V[E[i][1]]} → ${f(d[E[i][1]])}`).join('、') + '。' : '沒有可以更新的。'}`, { h: h.slice(), wh, ph: 'dj', d: d.slice(), done: done.map((x, k) => (x ? k : -1)).filter(k => k >= 0), cur: u, on: rl, tag: 'Dijkstra' });
    }
    const real = d.map((x, u) => (x === Infinity ? Infinity : x - h[s] + h[u]));
    snap(`換回原本的距離：δ(${V[s]}, v) = δ̂ − h(${V[s]}) + h(v)。${V.map((x, u) => `${x}：${f(d[u])} − (${f(h[s])}) + (${f(h[u])}) = ${f(real[u])}`).join('；')}。`, { h: h.slice(), wh, ph: 'end', d: real, done: [...Array(n).keys()], tag: '換回來' });
    return F;
  },
  render(f, st) {
    const G = f.G, { n, V, E, P } = G, R = SC.R, jf = JN.f, [qx, qy] = G.C;
    let body = SC.mk();
    if (f.q) for (let u = 0; u < n; u++) { const [x, y] = P[u], L = Math.hypot(x - qx, y - qy); body += `<line class="jn-q" x1="${(qx + (x - qx) / L * 12).toFixed(1)}" y1="${(qy + (y - qy) / L * 12).toFixed(1)}" x2="${(x - (x - qx) / L * (R + 2)).toFixed(1)}" y2="${(y - (y - qy) / L * (R + 2)).toFixed(1)}"/>`; }
    E.forEach(([a, b], i) => {
      body += SC.edge(G, i, false, f.on.includes(i) ? 'on' : '');
      const [x1, y1] = P[a], [x2, y2] = P[b], bd = G.bend(i), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      const mx = (x1 + x2) / 2 - uy * bd / 2, my = (y1 + y2) / 2 + ux * bd / 2, nw = f.wh && f.wh[i] != null;
      body += `<text class="jn-w ${nw ? 'nw' : G.w[i] < 0 ? 'neg' : ''}" x="${mx.toFixed(1)}" y="${(my + 4).toFixed(1)}">${jf(nw ? f.wh[i] : G.w[i])}</text>`;
    });
    if (f.q) body += `<circle class="sc-n jn-qn" cx="${qx}" cy="${qy}" r="11"/>` + LM.text(qx, qy + 4, 'q', 'sc-t');
    for (let u = 0; u < n; u++) {
      body += SC.node(G, u, f.cur === u ? 'cur' : f.done.includes(u) ? 'jn-ok' : '', '');
      const lab = f.ph === 'dj' ? `δ̂=${jf(f.d[u])}` : f.ph === 'end' ? `δ=${jf(f.d[u])}` : f.h ? `h=${jf(f.h[u])}` : '';
      if (!lab) continue;
      const [x, y] = P[u], L = Math.hypot(x - qx, y - qy) || 1, ux = (x - qx) / L, uy = (y - qy) / L, side = Math.abs(ux) > 0.45;
      body += `<text class="sc-l" x="${(x + ux * (R + 5)).toFixed(1)}" y="${(y + uy * (R + 12) + 4).toFixed(1)}" style="text-anchor:${side ? (ux > 0 ? 'start' : 'end') : 'middle'}">${lab}</text>`;
    }
    st.innerHTML = LM.W(G.W, G.H, body, 'sc') + `<p class="lm-cap">${f.wh ? '邊上的數字是新權重 ŵ' : '邊上的數字是原本的權重 w'}${f.q ? '　虛線：q 連到每個點（0）' : ''}${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ Prüfer 數列（離散：dm-graph#3）：樹 ↔ 長 n−2 的數列，所以 n 個點有 nⁿ⁻² 棵樹 ============ */
const PF = {
  adj(n, E) { const A = Array.from({ length: n + 1 }, () => []); E.forEach(([u, v]) => { A[u].push(v); A[v].push(u); }); A.forEach(a => a.sort((x, y) => x - y)); return A; },
  tree(s) {
    const tok = String(s || '').trim().split(/[\s,，、]+/).filter(Boolean), E = [], V = new Set();
    for (const t of tok) {
      const m = t.match(/^(\d+)[-–](\d+)$/); if (!m) throw new Error(`看不懂「${t}」：邊寫成 1-2`);
      const u = +m[1], v = +m[2]; if (u === v) throw new Error('不要自己連自己'); E.push([u, v]); V.add(u); V.add(v);
    }
    const n = V.size; if (n < 3) throw new Error('至少 3 個點'); if (n > 10) throw new Error('最多 10 個點');
    for (let i = 1; i <= n; i++) if (!V.has(i)) throw new Error(`點要編號 1 到 ${n}（少了 ${i}）`);
    if (E.length !== n - 1) throw new Error(`${n} 個點的樹剛好 ${n - 1} 條邊（現在 ${E.length} 條）`);
    const A = PF.adj(n, E), seen = new Set([1]), st = [1];
    while (st.length) { const u = st.pop(); for (const v of A[u]) if (!seen.has(v)) { seen.add(v); st.push(v); } }
    if (seen.size !== n) throw new Error('這些邊沒有連成一棵樹（有環，或斷成好幾塊）');
    return { n, E };
  },
  seq(s) {
    const a = String(s || '').trim().split(/[\s,，、()（）]+/).filter(Boolean).map(Number);
    if (!a.length) throw new Error('數列至少 1 個數'); if (a.length > 8) throw new Error('數列最多 8 個數（10 個點）');
    const n = a.length + 2; a.forEach(x => { if (!Number.isInteger(x) || x < 1 || x > n) throw new Error(`數列長 ${a.length}，所以有 ${n} 個點：每個數要在 1～${n}`); });
    return { n, a };
  },
  /* 版面：以 1 為根，葉子由左到右排，爸爸在孩子中間 */
  layout(n, E) {
    const A = PF.adj(n, E), par = { 1: 0 }, dep = { 1: 0 }, kids = {}, order = [1];
    for (let i = 0; i < order.length; i++) { const u = order[i]; kids[u] = A[u].filter(v => v !== par[u]); kids[u].forEach(v => { par[v] = u; dep[v] = dep[u] + 1; order.push(v); }); }
    let x = 0; const Q = {};
    const place = u => { if (!kids[u].length) { Q[u] = x++; return; } kids[u].forEach(place); Q[u] = (Q[kids[u][0]] + Q[kids[u][kids[u].length - 1]]) / 2; };
    place(1);
    const D = Math.max(...Object.values(dep)), sx = x > 1 ? Math.min(58, 300 / (x - 1)) : 0, W = Math.max(200, 60 + (x - 1) * sx), off = (W - (60 + (x - 1) * sx)) / 2, P = [];
    for (let u = 1; u <= n; u++) P[u] = [off + 30 + Q[u] * sx, 26 + dep[u] * 60];
    return { P, W, H: 52 + D * 60 };
  },
};
Labs.reg({
  id: 'prufer', title: 'Prüfer 數列：樹和數列一對一', subject: 'dm', lessons: ['dm-graph'],
  desc: '每次拿掉編號最小的葉子、寫下它的鄰居，n 個點的樹變成長 n − 2 的數列；反過來也能把數列變回唯一一棵樹。所以樹有 nⁿ⁻² 棵',
  form: [
    { id: 'mode', label: '方向', type: 'select', value: 'enc', options: [['enc', '樹 → 數列'], ['dec', '數列 → 樹']] },
    { id: 'e', label: '樹的邊（樹 → 數列用）', value: '1-2 1-3 2-4 2-5', wide: true },
    { id: 's', label: '數列（數列 → 樹用）', value: '4 4 2', size: 12 },
  ],
  presets: [
    { name: '圖上的樹', v: { mode: 'enc', e: '1-2 1-3 2-4 2-5' } },
    { name: '一條路 1–2–3–4–5', v: { mode: 'enc', e: '1-2 2-3 3-4 4-5' } },
    { name: '星形：中心是 1', v: { mode: 'enc', e: '1-2 1-3 1-4 1-5' } },
    { name: '數列 (4, 4, 2) 變回樹', v: { mode: 'dec', s: '4 4 2' } },
  ],
  build(v) {
    const F = [];
    if (v.mode === 'dec') {
      const { n, a } = PF.seq(v.s), deg = Array(n + 1).fill(1), E = [];
      a.forEach(x => deg[x]++);
      const d0 = deg.slice(), dd = deg.slice();
      /* 先算出整棵樹（決定版面），再一步一步畫 */
      for (const x of a) { let u = 1; while (dd[u] !== 1) u++; E.push([u, x]); dd[u]--; dd[x]--; }
      { const r = []; for (let u = 1; u <= n; u++) if (dd[u] === 1) r.push(u); E.push(r); }
      const L = PF.layout(n, E), snap = (note, o = {}) => F.push(Object.assign({ mode: 'dec', n, a, E, L, k: 0, deg: deg.slice(), cur: 0, nb: 0, at: -1, tag: '' }, o, { note }));
      snap(`數列長 ${a.length}，所以有 n = ${a.length} + 2 = ${n} 個點。每個點的度數 = 在數列出現幾次 + 1：${Array.from({ length: n }, (_, i) => `${i + 1} 是 ${d0[i + 1]}`).join('、')}。`, { tag: '先算度數' });
      a.forEach((x, i) => {
        let u = 1; while (deg[u] !== 1) u++;
        const ones = []; for (let w = 1; w <= n; w++) if (deg[w] === 1) ones.push(w);
        snap(`讀到 ${x}。度數是 1 的點有 ${ones.join('、')}，最小的是 ${u}：連 ${u} — ${x}。${u} 的度數用完了；${x} 的度數減 1。`, { k: i + 1, cur: u, nb: x, at: i, deg: (deg[u]--, deg[x]--, deg.slice()), tag: `第 ${i + 1} 個數` });
      });
      const r = E[E.length - 1];
      deg[r[0]]--; deg[r[1]]--;
      snap(`數列讀完，剩下 ${r[0]}、${r[1]} 兩個點度數是 1：把它們連起來。`, { k: n - 1, cur: r[0], nb: r[1], deg: deg.slice(), tag: '最後一條' });
      snap(`${n} 個點、${n - 1} 條邊、連通：是一棵樹。把這棵樹拿去「樹 → 數列」，會得到同一個數列 (${a.join(', ')})。`, { k: n - 1, deg: deg.slice(), tag: '一對一' });
      return F;
    }
    const { n, E } = PF.tree(v.e), L = PF.layout(n, E), deg = Array(n + 1).fill(0), d0 = [];
    E.forEach(([x, y]) => { deg[x]++; deg[y]++; }); for (let u = 1; u <= n; u++) d0[u] = deg[u];
    const gone = [], goneE = [], seq = [];
    const snap = (note, o = {}) => F.push(Object.assign({ mode: 'enc', n, E, L, gone: gone.slice(), goneE: goneE.slice(), seq: seq.slice(), cur: 0, nb: 0, ce: -1, tag: '' }, o, { note }));
    snap(`${n} 個點的樹。規則：每次拿掉「編號最小的葉子」，寫下它的鄰居；剩 2 個點就停，所以數列有 n − 2 = ${n - 2} 個數。`, { tag: '開始' });
    for (let t = 0; t < n - 2; t++) {
      const leaves = []; for (let u = 1; u <= n; u++) if (!gone.includes(u) && deg[u] === 1) leaves.push(u);
      const leaf = leaves[0], ei = E.findIndex(([x, y], i) => !goneE.includes(i) && (x === leaf || y === leaf)), nb = E[ei][0] === leaf ? E[ei][1] : E[ei][0];
      seq.push(nb);
      snap(`葉子有 ${leaves.join('、')}，最小的是 ${leaf}。它的鄰居是 ${nb}：寫下 ${nb}，拿掉 ${leaf}。`, { cur: leaf, nb, ce: ei, tag: `第 ${t + 1} 個數` });
      gone.push(leaf); goneE.push(ei); deg[leaf]--; deg[nb]--;
    }
    const rest = []; for (let u = 1; u <= n; u++) if (!gone.includes(u)) rest.push(u);
    const cnt = u => seq.filter(x => x === u).length;
    snap(`剩下 ${rest.join('、')}，停。數列 = (${seq.join(', ')})。每個點在數列裡出現「度數 − 1」次，葉子不會出現：${Array.from({ length: n }, (_, i) => i + 1).filter(u => cnt(u)).map(u => `${u} 的度數 ${d0[u]}，出現 ${cnt(u)} 次`).join('；')}。`, { tag: '數列', done: true });
    snap(`反過來，任何一個長 ${n - 2}、每個數在 1～${n} 的數列，都能變回唯一一棵樹（換「數列 → 樹」看）。所以 ${n} 個點的樹的個數 = 數列的個數 = ${n}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[n - 2]} = ${n ** (n - 2)}（Cayley 公式）。`, { tag: 'nⁿ⁻²', done: true });
    return F;
  },
  render(f, st) {
    const { n, E, L } = f, R = 15, P = L.P;
    let body = '';
    const edge = (x, y, cls) => { const [x1, y1] = P[x], [x2, y2] = P[y]; return `<line class="sc-e ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; };
    const node = (u, cls, g) => { const [x, y] = P[u]; return `<g class="${g}"><circle class="sc-n ${cls}" cx="${x}" cy="${y}" r="${R}"/>${LM.text(x, y + 5, String(u), 'sc-t')}</g>`; };
    let row = '';
    if (f.mode === 'enc') {
      E.forEach(([x, y], i) => { body += edge(x, y, i === f.ce ? 'on' : f.goneE.includes(i) ? 'fd' : ''); });
      for (let u = 1; u <= n; u++) body += node(u, u === f.cur ? 'cur' : u === f.nb ? 'vis' : '', f.gone.includes(u) && u !== f.cur ? 'pf-gone' : '');
      const cells = Array.from({ length: n - 2 }, (_, i) => (i < f.seq.length ? f.seq[i] : ''));
      row = `<p class="lm-cap">Prüfer 數列（${n - 2} 格）</p>` + svgArray(cells, { base: 1, cls: i => (i === f.seq.length - 1 && f.cur ? 'hl' : i >= f.seq.length ? 'pf-empty' : '') });
    } else {
      E.slice(0, f.k).forEach(([x, y], i) => { body += edge(x, y, i === f.k - 1 && f.cur ? 'on' : ''); });
      for (let u = 1; u <= n; u++) body += node(u, u === f.cur ? 'cur' : u === f.nb ? 'vis' : '', f.deg[u] === 0 && u !== f.cur ? 'pf-gone' : '');
      row = `<p class="lm-cap">數列</p>` + svgArray(f.a, { base: 1, cls: i => (i === f.at ? 'hl' : i < f.at || f.k > f.a.length ? 'pf-used' : '') })
        + htmlTable([['還剩的度數', ...Array.from({ length: n }, (_, i) => f.deg[i + 1])]], { head: ['點', ...Array.from({ length: n }, (_, i) => i + 1)], cls: (i, j) => (j && j === f.cur ? 'cur' : '') });
    }
    st.innerHTML = LM.W(L.W, L.H, body, 'sc') + `<p class="lm-cap">${f.mode === 'enc' ? '藍：這一步拿掉的葉子　粗框：它的鄰居（寫進數列）　淡：已經拿掉' : '藍：這一步連上的點　粗框：數列裡讀到的數　淡：度數用完'}${f.tag ? `　<b>${f.tag}</b>` : ''}</p>` + row;
  },
});

/* ============ 最近點對（演算法：al-dc#3）：帶子裡每點只看上面 δ×2δ 的長方形（8 小格） ============ */
const CP = {
  parse(s) {
    const tok = String(s || '').trim().split(/\s+/).filter(Boolean), P = [];
    for (const t of tok) { const m = t.replace(/[()（）]/g, '').match(/^(-?\d+(?:\.\d+)?)[,，](-?\d+(?:\.\d+)?)$/); if (!m) throw new Error(`看不懂「${t}」：點寫成 x,y（例如 3.6,3.2）`); P.push([+m[1], +m[2]]); }
    if (P.length < 4) throw new Error('至少 4 個點'); if (P.length > 16) throw new Error('最多 16 個點');
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 1; i < P.length; i++) if (P[i][0] === P[i - 1][0] && P[i][1] === P[i - 1][1]) throw new Error('有兩個點重疊');
    return P.map((p, i) => ({ x: p[0], y: p[1], id: 'ABCDEFGHIJKLMNOP'[i] }));
  },
  d: (p, q) => Math.hypot(p.x - q.x, p.y - q.y),
  f: x => (Math.round(x * 100) / 100).toString(),
  brute(P) { let b = [Infinity, null, null]; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = CP.d(P[i], P[j]); if (d < b[0] - 1e-12) b = [d, P[i], P[j]]; } return b; },
};
Labs.reg({
  id: 'cpair', title: '最近點對：帶子裡每點只看上面 8 小格', subject: 'al', lessons: ['al-dc'],
  desc: '照 x 切兩半，兩半各自的最近距離取小的當 δ；跨中線的只看寬 2δ 的帶子，帶子依 y 排好，每點只跟上面 δ × 2δ 長方形裡的點比（8 小格、每格最多 1 點）',
  form: [{ id: 'p', label: '點（x,y，用空白隔開）', value: '1,1 2,4 3,2 3.6,3.2 4.6,3.8 5,1 6.5,5 7,2', wide: true }],
  presets: [
    { name: '圖上的 8 個點', v: { p: '1,1 2,4 3,2 3.6,3.2 4.6,3.8 5,1 6.5,5 7,2' } },
    { name: '答案在半邊裡', v: { p: '1,1 1.5,1.4 3,4 3.9,1 4.6,1.5 6,5 6.5,1 7.5,3' } },
    { name: '帶子很擠：每點還是只比一兩個', v: { p: '0.5,0.5 1,3.5 3.4,0 3.4,1.1 3.4,2.2 3.4,3.3 4.3,0.5 4.3,1.6 4.3,2.7 4.3,3.8 7,0.5 7.5,3' } },
  ],
  build(v) {
    const P = CP.parse(v.p), n = P.length, h = n >> 1, L = P.slice(0, h), R = P.slice(h), mid = (L[h - 1].x + R[0].x) / 2, f = CP.f, F = [];
    const snap = (note, o = {}) => F.push(Object.assign({ P, mid, dl: null, dr: null, del: null, strip: null, cur: null, cmp: [], best: null, box: false, tag: '' }, o, { note }));
    snap(`${n} 個點依 x 排好（A～${P[n - 1].id}），中線 x = ${f(mid)}，左右各 ${h}、${n - h} 個。暴力法要比 C(${n}, 2) = ${n * (n - 1) / 2} 對。`, { tag: '切兩半' });
    const bl = CP.brute(L), br = CP.brute(R);
    snap(`遞迴算左半：最近的是 ${bl[1].id}${bl[2].id}，δ_L = ${f(bl[0])}。`, { dl: bl, tag: '左半' });
    snap(`遞迴算右半：最近的是 ${br[1].id}${br[2].id}，δ_R = ${f(br[0])}。`, { dl: bl, dr: br, tag: '右半' });
    const del = Math.min(bl[0], br[0]); let best = bl[0] <= br[0] ? bl : br;
    const S = P.filter(p => Math.abs(p.x - mid) < del).sort((a, b) => a.y - b.y || a.x - b.x);
    snap(`δ = min(${f(bl[0])}, ${f(br[0])}) = ${f(del)}。跨中線而且比 δ 近的一對，兩點離中線都不到 δ：只看帶子 ${f(mid - del)} < x < ${f(mid + del)}，裡面 ${S.length} 個點；其他的淡掉。`, { dl: bl, dr: br, del, strip: S, best, tag: '帶子' });
    snap(`帶子裡的點依 y 由下往上排：${S.map(p => `${p.id}(${f(p.x)}, ${f(p.y)})`).join('、') || '（沒有點）'}。`, { dl: bl, dr: br, del, strip: S, best, tag: '依 y 排' });
    let total = 0;
    S.forEach((p, i) => {
      const cmp = [];
      for (let j = i + 1; j < S.length && S[j].y - p.y < del - 1e-9; j++) cmp.push(S[j]);
      total += cmp.length;
      const got = cmp.map(q => [CP.d(p, q), p, q]).filter(c => c[0] < best[0] - 1e-12).sort((a, b) => a[0] - b[0])[0];
      const old = best; if (got) best = got;
      snap((i ? `${p.id} 往上看（虛線框）：` : `${p.id} 往上看：上面 δ 高、2δ 寬的長方形切成 8 個 δ/2 小格，每格最多 1 點（同一格的兩點在同一半，距離至少 δ；但同一格裡距離 ≤ δ/√2 < δ，矛盾）。所以框裡連自己最多 8 點，最多比 7 次。`) + (cmp.length ? `裡面有 ${cmp.map(q => q.id).join('、')}，比 ${cmp.length} 次：${cmp.map(q => `${p.id}${q.id} = ${f(CP.d(p, q))}`).join('、')}。` : '裡面沒有點，不用比。') + (got ? `更近了！最近點對換成 ${got[1].id}${got[2].id}（${f(got[0])}）。` : cmp.length ? `都沒有比 ${f(old[0])} 近。` : ''), { dl: bl, dr: br, del, strip: S, cur: p, cmp, best, box: true, tag: `${p.id} 比 ${cmp.length} 次` });
    });
    snap(`最近點對是 ${best[1].id}${best[2].id}，距離 ${f(best[0])}${best === bl || best === br ? '（在半邊裡，跨中線沒有更近的）' : '（跨中線）'}。這一層合併只比了 ${total} 次（每點最多 7 次）；暴力法要 ${n * (n - 1) / 2} 次。`, { dl: bl, dr: br, del, strip: S, best, tag: '答案', done: true });
    return F;
  },
  render(f, st) {
    const P = f.P, xs = P.map(p => p.x), ys = P.map(p => p.y), x0 = Math.min(...xs) - 0.6, x1 = Math.max(...xs) + 0.6, y0 = Math.min(...ys) - 0.6, y1 = Math.max(...ys) + 0.6;
    const s = Math.min(300 / (x1 - x0), 240 / (y1 - y0)), W = (x1 - x0) * s + 20, H = (y1 - y0) * s + 20, X = x => 10 + (x - x0) * s, Y = y => H - 10 - (y - y0) * s, fx = v => v.toFixed(1);
    let b = `<rect class="cp-bg" x="10" y="10" width="${fx(W - 20)}" height="${fx(H - 20)}"/>`;
    if (f.del != null) b += `<rect class="cp-strip" x="${fx(X(f.mid - f.del))}" y="10" width="${fx(2 * f.del * s)}" height="${fx(H - 20)}"/>`;
    b += `<line class="cp-mid" x1="${fx(X(f.mid))}" y1="6" x2="${fx(X(f.mid))}" y2="${fx(H - 6)}"/>`;
    if (f.box && f.cur) {
      const bx = X(f.mid - f.del), by = Y(f.cur.y + f.del), bw = 2 * f.del * s, bh = f.del * s;
      b += `<rect class="cp-box" x="${fx(bx)}" y="${fx(by)}" width="${fx(bw)}" height="${fx(bh)}"/>`;
      for (const k of [1, 2, 3]) b += `<line class="cp-grid" x1="${fx(bx + bw * k / 4)}" y1="${fx(by)}" x2="${fx(bx + bw * k / 4)}" y2="${fx(by + bh)}"/>`;
      b += `<line class="cp-grid" x1="${fx(bx)}" y1="${fx(by + bh / 2)}" x2="${fx(bx + bw)}" y2="${fx(by + bh / 2)}"/>`;
    }
    const seg = (p, q, cls) => `<line class="cp-pair ${cls}" x1="${fx(X(p.x))}" y1="${fx(Y(p.y))}" x2="${fx(X(q.x))}" y2="${fx(Y(q.y))}"/>`;
    for (const c of [f.dl, f.dr]) if (c && c !== f.best) b += seg(c[1], c[2], '');
    for (const q of f.cmp) b += seg(f.cur, q, 'on');
    if (f.best) b += seg(f.best[1], f.best[2], 'ok');
    for (const p of P) {
      const out = f.strip && !f.strip.includes(p) && !(f.best && (f.best[1] === p || f.best[2] === p)), cls = f.cur === p ? 'cur' : f.cmp.includes(p) ? 'look' : out ? 'out' : '';
      b += `<circle class="cp-pt ${cls}" cx="${fx(X(p.x))}" cy="${fx(Y(p.y))}" r="${f.cur === p ? 6 : 4.5}"/>` + `<text class="cp-id${out ? ' out' : ''}" x="${fx(X(p.x) + 7)}" y="${fx(Y(p.y) - 6)}">${p.id}</text>`;
    }
    st.innerHTML = LM.W(W, H, b, 'cp') + `<p class="lm-cap">${f.del != null ? `灰底：帶子（中線左右 δ = ${CP.f(f.del)}）　` : ''}${f.box ? '虛線框：δ × 2δ，8 小格　藍：這一步在比的　' : ''}綠：目前最近的一對${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ 洗牌（演算法：al-prob#2）：Fisher–Yates 每種排列剛好一次；跟 RANDOM(1, n) 換就不平均 ============ */
const SH = {
  run(n, ch, bad) { const A = Array.from({ length: n }, (_, i) => i + 1), st = []; for (let i = 0; i < n; i++) { const j = ch[i]; st.push({ i, j, before: A.slice() }); [A[i], A[j]] = [A[j], A[i]]; } return { A, st }; },
  all(n, bad) { /* 把每一種擲法都跑一次 */
    const cnt = new Map(), ch = Array(n).fill(0); let tot = 0;
    const go = i => { if (i === n) { const k = SH.run(n, ch, bad).A.join(''); cnt.set(k, (cnt.get(k) || 0) + 1); tot++; return; } for (let j = bad ? 0 : i; j < n; j++) { ch[i] = j; go(i + 1); } };
    go(0); return { cnt, tot };
  },
  perms(n) { const out = [], a = Array.from({ length: n }, (_, i) => i + 1); const go = k => { if (k === n) { out.push(a.join('')); return; } for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; go(0); return out.sort(); },
};
Labs.reg({
  id: 'shuffle', title: '洗牌：每種排列機會要一樣', subject: 'al', lessons: ['al-prob'],
  desc: 'Fisher–Yates：第 i 格跟 RANDOM(i, n) 換，n! 種擲法剛好對到 n! 種排列；錯誤版跟 RANDOM(1, n) 換，nⁿ 種擲法分不平均',
  form: [
    { id: 'alg', label: '怎麼換', type: 'select', value: 'fy', options: [['fy', 'Fisher–Yates：跟 RANDOM(i, n) 換'], ['bad', '錯誤版：跟 RANDOM(1, n) 換']] },
    { id: 'n', label: '幾張牌 n', type: 'select', value: '3', options: [['3', '3'], ['4', '4']] },
  ],
  presets: [
    { name: 'Fisher–Yates，3 張', v: { alg: 'fy', n: '3' } },
    { name: '錯誤版，3 張', v: { alg: 'bad', n: '3' } },
    { name: '錯誤版，4 張', v: { alg: 'bad', n: '4' } },
  ],
  build(v) {
    const n = +v.n, bad = v.alg === 'bad', F = [];
    if (!(n === 3 || n === 4)) throw new Error('n 是 3 或 4');
    /* 先跟一次：固定一組擲出來的數，看陣列怎麼換 */
    const ch = bad ? [2, 0, 1, 2].slice(0, n) : [2, 2, 2, 3].slice(0, n).map((x, i) => Math.max(i, Math.min(n - 1, x)));
    const r = SH.run(n, ch, bad);
    F.push({ n, bad, arr: r.st[0].before, note: `${bad ? '錯誤版' : 'Fisher–Yates'}：i 從 1 到 ${n}，第 i 格跟 ${bad ? `RANDOM(1, ${n})` : `RANDOM(i, ${n})`} 那格交換。先跟著擲一次。`, tag: '跟一次' });
    r.st.forEach(({ i, j, before }) => {
      const after = before.slice(); [after[i], after[j]] = [after[j], after[i]];
      F.push({ n, bad, arr: after, hi: [i, j], note: `i = ${i + 1}：從 ${bad ? 1 : i + 1}～${n} 擲出 ${j + 1}${bad ? '' : `（有 ${n - i} 種可能）`}，第 ${i + 1} 格和第 ${j + 1} 格交換${i === j ? '（自己跟自己，不動）' : ''}。`, tag: `i = ${i + 1}` });
    });
    const { cnt, tot } = SH.all(n, bad), P = SH.perms(n), C = P.map(p => cnt.get(p) || 0), fact = P.length;
    const mx = Math.max(...C), mn = Math.min(...C);
    F.push({ n, bad, bars: C, P, tot, tag: '全部擲法', note: bad
      ? `把 ${n}${'³⁴'[n - 3]} = ${tot} 種擲法全部跑一遍：要平分給 ${fact} 種排列，但 ${tot} 不是 ${fact} 的倍數，不可能一樣多。最多的 ${mx} 次、最少的 ${mn} 次。`
      : `把 ${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${tot} 種擲法全部跑一遍：${fact} 種排列每種剛好 ${C[0]} 次，機率都是 1/${fact}。` });
    if (bad) F.push({ n, bad, bars: C, P, tot, tag: '為什麼', note: `第 i 步也能把前面已經放好的牌換回來，所以擲法有 ${n}${'³⁴'[n - 3]} = ${n ** n} 種；Fisher–Yates 只在還沒放好的 i～n 裡挑，擲法剛好 ${n}! = ${n === 3 ? 6 : 24} 種，一種擲法對一種排列。` });
    return F;
  },
  render(f, st) {
    if (!f.bars) {
      st.innerHTML = svgArray(f.arr, { base: 1, keys: true, cls: i => (f.hi && f.hi.includes(i) ? 'hl' : '') }) + `<p class="lm-cap">${f.bad ? '錯誤版' : 'Fisher–Yates'}　<b>${f.tag}</b></p>`;   // 說明一律在圖下面，跟後面的長條圖同一個位置
      return;
    }
    const k = f.bars.length, w = Math.min(40, Math.floor(300 / k)), W = k * w + 20, H = 170, max = Math.max(...f.bars), min = Math.min(...f.bars), avg = f.tot / k, sy = 110 / max, base = 130;
    let g = `<line class="sh-avg" x1="8" y1="${(base - avg * sy).toFixed(1)}" x2="${W - 8}" y2="${(base - avg * sy).toFixed(1)}"/>`;
    f.bars.forEach((c, i) => {
      const x = 10 + i * w, h = c * sy, even = Math.abs(c - avg) < 1e-9;
      g += `<rect class="sh-bar${even ? ' ok' : ''}" x="${x + 2}" y="${(base - h).toFixed(1)}" width="${w - 4}" height="${h.toFixed(1)}" rx="2"/>` + (k <= 8 || c === max || c === min ? LM.text(x + w / 2, base - h - 4, String(c), 'sh-n') : '');
      if (k <= 8) g += LM.text(x + w / 2, base + 16, f.P[i], 'sh-p');
    });
    st.innerHTML = LM.W(W, H, g) + `<p class="lm-cap">每種排列出現幾次（共 ${f.tot} 種擲法）　虛線：平均 ${LM.fmt(avg, 2)}${k > 8 ? '　（24 種排列照字典順序，只標最多和最少）' : ''}　<b>${f.tag}</b></p>`;
  },
});

/* ============ 漸近比較（演算法：al-recurrence#1）：看 f(n)/g(n) 往 0、常數還是 ∞ ============ */
const RT = {
  /* 每個函數：log10 值、長法的「等級」（n! > 指數 > 多項式次數 > lg 次數 > lg lg 次數）和最高項係數 */
  F: {
    '1': { l: n => 0, r: [0, 0, 0, 0, 0], c: 1 },
    'lg lg n': { l: n => Math.log10(Math.log2(Math.log2(n))), r: [0, 0, 0, 0, 1], c: 1 },
    'lg n': { l: n => Math.log10(Math.log2(n)), r: [0, 0, 0, 1, 0], c: 1 },
    '√n': { l: n => 0.5 * Math.log10(n), r: [0, 0, 0.5, 0, 0], c: 1 },
    'n': { l: n => Math.log10(n), r: [0, 0, 1, 0, 0], c: 1 },
    '2n + 10': { l: n => Math.log10(2 * n + 10), r: [0, 0, 1, 0, 0], c: 2 },
    'n lg n': { l: n => Math.log10(n * Math.log2(n)), r: [0, 0, 1, 1, 0], c: 1 },
    'n²': { l: n => 2 * Math.log10(n), r: [0, 0, 2, 0, 0], c: 1 },
    'n² + n': { l: n => Math.log10(n * n + n), r: [0, 0, 2, 0, 0], c: 1 },
    '3n² + 5n + 7': { l: n => Math.log10(3 * n * n + 5 * n + 7), r: [0, 0, 2, 0, 0], c: 3 },
    'n³': { l: n => 3 * Math.log10(n), r: [0, 0, 3, 0, 0], c: 1 },
    '2ⁿ': { l: n => n * Math.log10(2), r: [0, 1, 0, 0, 0], c: 1 },
    '2ⁿ⁺¹': { l: n => (n + 1) * Math.log10(2), r: [0, 1, 0, 0, 0], c: 2 },
    '2²ⁿ': { l: n => 2 * n * Math.log10(2), r: [0, 2, 0, 0, 0], c: 1 },
    'n!': { l: n => (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10, r: [1, 0, 0, 0, 0], c: 1 },
  },
  nn: n => (n < 1e5 ? n.toLocaleString('en-US') : '10' + RT.sup(Math.round(Math.log10(n)))),
  cmp(a, b) { for (let i = 0; i < 5; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1; return 0; },
  sup: k => String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]).join(''),
  /* 用 log10 表示的數 → 看得懂的字 */
  num(l) {
    if (l < 6) { const x = 10 ** l; return x >= 100 ? Math.round(x).toLocaleString('en-US') : String(+x.toPrecision(3)); }
    if (l > -4 && l < 0) return String(+(10 ** l).toPrecision(3));
    if (l <= -4 || l >= 6) { const e = Math.floor(l), m = 10 ** (l - e); return `${m.toFixed(e >= 100 ? 1 : 2)}×10${RT.sup(e)}`; }
  },
};
Labs.reg({
  id: 'ratio', title: '漸近比較：f(n)/g(n) 最後往哪走', subject: 'al', lessons: ['al-recurrence'],
  desc: 'n 越來越大，f(n)/g(n) 往 0 是 f = o(g)；停在正的常數是 Θ；往 ∞ 是 f = ω(g)。常數倍不影響長法',
  form: [
    { id: 'f', label: 'f(n)', type: 'select', value: '3n² + 5n + 7', options: Object.keys(RT.F).map(k => [k, k]) },
    { id: 'g', label: 'g(n)', type: 'select', value: 'n²', options: Object.keys(RT.F).map(k => [k, k]) },
  ],
  presets: [
    { name: '3n² + 5n + 7 和 n²', v: { f: '3n² + 5n + 7', g: 'n²' } },
    { name: 'n² 和 n² + n（剛剛的選擇）', v: { f: 'n²', g: 'n² + n' } },
    { name: 'n lg n 和 n²', v: { f: 'n lg n', g: 'n²' } },
    { name: '2ⁿ⁺¹ 和 2ⁿ：加在指數上', v: { f: '2ⁿ⁺¹', g: '2ⁿ' } },
    { name: '2²ⁿ 和 2ⁿ：乘在指數上', v: { f: '2²ⁿ', g: '2ⁿ' } },
    { name: 'lg n 和 √n', v: { f: 'lg n', g: '√n' } },
  ],
  build(v) {
    const f = RT.F[v.f], g = RT.F[v.g]; if (!f || !g) throw new Error('請從清單選函數');
    const NS = [10, 100, 1000, 1e4], rows = [], F = [];
    F.push({ rows: [], v, note: `比 f(n) = ${v.f} 和 g(n) = ${v.g}：n 一直變大，看 f(n)/g(n) 往哪走。`, tag: '開始' });
    for (const n of NS) {
      const lf = f.l(n), lg = g.l(n); rows.push([n, lf, lg, lf - lg]);
      F.push({ rows: rows.slice(), v, note: `n = ${RT.nn(n)}：f(n)/g(n) = ${RT.num(lf - lg)}。`, tag: `n = ${RT.nn(n)}` });
    }
    const c = RT.cmp(f.r, g.r), k = f.c / g.c;
    F.push({ rows: rows.slice(), v, done: c, tag: c < 0 ? '→ 0' : c > 0 ? '→ ∞' : `→ ${+k.toFixed(3)}`, note: c < 0
      ? `比值往 0 走：f 長得比較慢。f = o(g)，所以 f = O(g)，但不是 Θ(g)。`
      : c > 0 ? `比值往 ∞ 走：f 長得比較快。f = ω(g)，所以 f = Ω(g)，但不是 O(g)。`
      : `比值停在 ${+k.toFixed(3)}（正的常數）：一樣的長法，f = Θ(g)。${k !== 1 ? '常數倍不影響漸近。' : ''}` });
    return F;
  },
  render(f, st) {
    const last = f.rows.length - 1;
    st.innerHTML = '<div class="rt-tbl">' + htmlTable(f.rows.map(([n, lf, lg, lr]) => [RT.nn(n), RT.num(lf), RT.num(lg), RT.num(lr)]), { head: ['n', 'f(n)', 'g(n)', 'f / g'], cls: (i, j) => (j === 3 && (i === last || f.done != null) ? 'cur' : '') }) + '</div>'
      + `<p class="lm-cap">f(n) = ${f.v.f}　g(n) = ${f.v.g}　最右欄是比值${f.tag ? `　<b>${f.tag}</b>` : ''}</p>`;
  },
});

/* ============ Scoreboard（計組：co-ilp#2） ============ */
const SB = {
  T: { int: '整數', add: '加減', mul: '乘', div: '除' },
  kind(op) {
    const o = op.toLowerCase();
    return /^(add|sub)/.test(o) ? 'add' : /^mul/.test(o) ? 'mul' : /^div/.test(o) ? 'div' : /^[ls]/.test(o) ? 'int' : null;
  },
  parse(code) {
    const isReg = t => /^[a-z]+\d+$/i.test(t);
    return String(code).split(/\n|;/).map(l => l.trim()).filter(Boolean).map(line => {
      const tk = line.split(/[\s,()]+/).filter(Boolean), op = tk[0], t = SB.kind(op);
      if (!t) throw new Error(`看不懂「${op}」：只認 L.D、S.D、ADD、SUB、MUL、DIV`);
      const regs = tk.slice(1).filter(isReg).map(r => r.toUpperCase()), store = t === 'int' && /^s/i.test(op);
      if (!store && regs.length < 2) throw new Error(`「${line}」少了暫存器`);
      const rest = line.slice(op.length).trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ',');
      return { t, d: store ? null : regs[0], s: store ? regs : regs.slice(1), txt: (op + ' ' + rest).toUpperCase() };
    });
  },
  uname(t, k, cnt) { return SB.T[t] + (cnt[t] > 1 ? k + 1 : ''); },
};
Labs.reg({
  id: 'scoreb', title: 'Scoreboard：每條指令卡在哪', subject: 'co', lessons: ['co-ilp'],
  desc: '沒有換名、沒有轉送，所有相依都靠等：發出時等單元和 WAW，讀運算元等 RAW，寫回等 WAR',
  form: [
    { id: 'code', label: '指令（一行一條）', type: 'area', rows: 6, value: 'L.D F6,34(R2)\nL.D F2,45(R3)\nMUL.D F0,F2,F4\nSUB.D F8,F6,F2\nDIV.D F10,F0,F6\nADD.D F6,F8,F2' },
    { id: 'lat', label: '執行幾個週期：整數 加減 乘 除', value: '1 2 10 40', size: 12 },
    { id: 'fu', label: '單元數：整數 加減 乘 除', value: '1 1 2 1', size: 12 },
  ],
  presets: [
    { name: '課本六條（H&P）', v: { code: 'L.D F6,34(R2)\nL.D F2,45(R3)\nMUL.D F0,F2,F4\nSUB.D F8,F6,F2\nDIV.D F10,F0,F6\nADD.D F6,F8,F2', lat: '1 2 10 40', fu: '1 1 2 1' } },
    { name: 'WAR：div、add、sub', v: { code: 'DIV.D F0,F2,F4\nADD.D F10,F0,F8\nSUB.D F8,F8,F14', lat: '1 2 10 40', fu: '1 2 2 1' } },
    { name: 'WAW：例題的 mul、add', v: { code: 'MUL.D F0,F2,F4\nADD.D F0,F6,F8\nL.D F10,0(R1)', lat: '1 2 10 40', fu: '1 1 2 1' } },
    { name: '結構：三條乘法搶兩個乘法器', v: { code: 'MUL.D F0,F2,F4\nMUL.D F6,F8,F10\nMUL.D F12,F14,F16\nADD.D F18,F2,F4', lat: '1 2 10 40', fu: '1 1 2 1' } },
    { name: '例題：mul f0、add f0', kp: 'co-ilp#2', v: { code: 'MUL.D F0,F2,F4\nADD.D F0,F6,F8', lat: '1 2 10 40', fu: '1 1 2 1' } },
  ],
  build(v) {
    const I = SB.parse(v.code); if (I.length < 2 || I.length > 8) throw new Error('2 到 8 條指令');
    const nums = (s, lo) => { const a = String(s).trim().split(/[\s,]+/).map(Number); if (a.length !== 4 || a.some(x => !Number.isInteger(x) || x < lo || x > 60)) throw new Error(`要 4 個 ${lo}～60 的整數`); return { int: a[0], add: a[1], mul: a[2], div: a[3] }; };
    const lat = nums(v.lat, 1), cnt = nums(v.fu, 1);
    const S = I.map(() => ({})), N = I.length, F = [];
    const act = (j, c) => S[j].is != null && S[j].is < c && !(S[j].wr != null && S[j].wr < c);
    const prod = (i, r) => { for (let j = i - 1; j >= 0; j--) if (I[j].d === r) return j; return -1; };
    const lost = { st: 0, waw: 0, raw: 0, war: 0 }, seen = {};
    const name = i => `#${i + 1}`;
    F.push({ I, S: S.map(s => ({ ...s })), E: [], W: {}, c: 0, cnt, note: `${N} 條指令照順序發出。單元：整數 ${cnt.int}、加減 ${cnt.add}、乘 ${cnt.mul}、除 ${cnt.div}。按播放，一格一個有事發生的週期。`, tag: '開始' });
    let c = 0;
    while (S.some(s => s.wr == null)) {
      if (++c > 600) throw new Error('超過 600 週期');
      const E = [], W = {}, say = [], why = [];
      const n = S.findIndex(s => s.is == null);
      if (n >= 0) {
        const x = I[n], used = new Set();
        S.forEach((s, j) => { if (j !== n && I[j].t === x.t && act(j, c)) used.add(s.u); });
        let u = 0; while (used.has(u)) u++;
        const waw = x.d ? S.findIndex((s, j) => j < n && I[j].d === x.d && act(j, c)) : -1;
        if (u < cnt[x.t] && waw < 0) E.push([n, 'is', u]);
        else if (waw >= 0) { W[n] = ['is', 'WAW']; lost.waw++; why.push([`${n}is`, `${name(n)} 不能發出：${name(waw)} 還沒寫 ${x.d}（WAW）。後面的指令也跟著排隊`, waw, 'wr', `${name(n)} 不能發出：${name(waw)} 這週期才寫 ${x.d}，下一週期才能發出（WAW）`]); }
        else { const h = S.findIndex((s, j) => j !== n && I[j].t === x.t && act(j, c)); W[n] = ['is', '結構']; lost.st++; why.push([`${n}is`, `${name(n)} 不能發出：${SB.T[x.t]}單元${h >= 0 && cnt[x.t] === 1 ? `還被 ${name(h)} 占著` : '都被占著'}（結構）`, cnt[x.t] === 1 ? h : -1, 'wr', `${name(n)} 不能發出：${name(h)} 這週期才寫回、放出${SB.T[x.t]}單元，下一週期才能用（結構）`]); }
      }
      S.forEach((s, i) => {
        if (s.is == null || s.is >= c || s.rd != null) return;
        const miss = I[i].s.find(r => { const p = prod(i, r); return p >= 0 && !(S[p].wr != null && S[p].wr < c); });
        if (miss == null) E.push([i, 'rd']);
        else { const p = prod(i, miss); W[i] = ['rd', '等' + miss]; lost.raw++; why.push([`${i}rd`, `${name(i)} 等 ${miss}：${name(p)} 還沒寫回（RAW）`, p, 'wr', `${name(i)} 等 ${miss}：${name(p)} 這週期才寫回，下一週期才能讀（RAW）`]); }
      });
      S.forEach((s, i) => { if (s.rd != null && s.ex == null) { if (s.rd + lat[I[i].t] === c) E.push([i, 'ex']); else W[i] = ['ex', '…']; } });
      S.forEach((s, i) => {
        if (s.ex == null || s.ex >= c || s.wr != null) return;
        const j = I[i].d ? I.findIndex((y, k) => k < i && y.s.includes(I[i].d) && !(S[k].rd != null && S[k].rd < c)) : -1;
        if (j < 0) E.push([i, 'wr']);
        else { W[i] = ['wr', 'WAR']; lost.war++; why.push([`${i}wr`, `${name(i)} 算完了，但 ${name(j)} 還沒讀 ${I[i].d} 的舊值，不能寫（WAR）`, j, 'rd', `${name(i)} 算完了，但 ${name(j)} 這週期才讀 ${I[i].d}，下一週期才能寫（WAR）`]); }
      });
      E.sort((a, b) => a[0] - b[0]).forEach(([i, k, u]) => {
        S[i][k] = c; if (k === 'is') S[i].u = u;
        const x = I[i];
        say.push(k === 'is' ? `${name(i)} 發出到${SB.uname(x.t, u, cnt)}` : k === 'rd' ? `${name(i)} 讀運算元` : k === 'ex' ? `${name(i)} 算完` : `${name(i)} 寫回${x.d ? ' ' + x.d : ''}`);
      });
      const fresh = why.filter(([k]) => !seen[k]).map(([k, t, dj, ds, same]) => { seen[k] = 1; return same && E.some(e => e[0] === dj && e[1] === ds) ? same : t; });
      if (E.length || fresh.length) F.push({ I, S: S.map(s => ({ ...s })), E: E.map(([i, k]) => i + k), W, c, cnt, tag: `週期 ${c}`,
        note: `週期 ${c}：${[say.join('，'), ...fresh].filter(Boolean).join('。')}。` });
    }
    const parts = [['結構', lost.st], ['RAW', lost.raw], ['WAR', lost.war], ['WAW', lost.waw]].filter(p => p[1]);
    F.push({ I, S: S.map(s => ({ ...s })), E: [], W: {}, c, cnt, done: true, tag: `共 ${c} 週期`,
      note: `全部寫回，共 ${c} 週期。${parts.length ? '每條指令卡住的週期加起來：' + parts.map(([a, b]) => `${a} ${b}`).join('、') + '。' : '沒有任何等待。'}${lost.war + lost.waw ? 'WAR、WAW 只是名字撞到：有換名（Tomasulo）就不用等。' : ''}` });
    return F;
  },
  render(f, st) {
    const K = ['is', 'rd', 'ex', 'wr'], ev = new Set(f.E);
    const rows = f.I.map((x, i) => [`<span class="sb-n">${i + 1}</span>${x.txt}`, ...K.map(k => {
      if (f.S[i][k] != null) return f.S[i][k];
      const w = f.W[i]; return w && w[0] === k ? `<span class="${w[1] === '…' ? 'sb-run' : 'sb-w'}">${w[1]}</span>` : '';
    })]);
    const units = [];
    for (const t of ['int', 'add', 'mul', 'div']) for (let k = 0; k < f.cnt[t]; k++) {
      const i = f.S.findIndex((s, j) => s.u === k && f.I[j].t === t && s.is != null && s.is <= f.c && !(s.wr != null && s.wr <= f.c));
      units.push([SB.uname(t, k, f.cnt), i >= 0 ? '#' + (i + 1) : '—']);
    }
    const regs = f.I.map((x, i) => [x, i]).filter(([x, i]) => x.d && f.S[i].is != null && f.S[i].is <= f.c && !(f.S[i].wr != null && f.S[i].wr <= f.c))
      .map(([x, i]) => `${x.d} ← #${i + 1}`);
    st.innerHTML = '<div class="sb-tbl">' + htmlTable(rows, { head: ['指令', '發出', '讀', '算完', '寫回'], cls: (i, j) => (j > 0 && ev.has(i + K[j - 1]) ? 'cur' : '') }) + '</div>'
      + '<div class="sb-tbl sb-fu">' + htmlTable([units.map(u => u[1])], { head: units.map(u => u[0]) }) + '</div>'
      + `<p class="lm-cap">記分板：單元被誰占著　${regs.length ? '要寫：' + regs.join('　') : '沒有待寫的暫存器'}</p>`
      + `<p class="lm-cap">藍：這個週期發生　<span class="sb-w">橘</span>：卡住的原因　…：還在算</p>`;
  },
});

/* ============ 陣列走訪順序與缺頁（作業系統：os-vm#4） ============ */
const AW = {
  // LRU：fr 由舊到新；回傳每次存取的結果，或只算缺頁數
  run(n, order, k, pg, keep = true) {
    const fr = [], out = []; let faults = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const [i, j] = order === 'row' ? [a, b] : [b, a], p = Math.floor((i * n + j) / pg), at = fr.indexOf(p);
      let ev = null;
      if (at >= 0) fr.splice(at, 1); else { faults++; if (fr.length >= k) ev = fr.shift(); }
      fr.push(p);
      if (keep) out.push({ i, j, p, f: at < 0, ev, fr: fr.slice(), faults });
    }
    return keep ? out : faults;
  },
};
Labs.reg({
  id: 'arrwalk', title: '陣列走訪順序：缺頁差多少', subject: 'os', lessons: ['os-vm'],
  desc: 'C 的二維陣列按列擺放。照擺放的順序掃，一頁用完才換下一頁；反過來掃，每次都跳到別的頁',
  form: [
    { id: 'n', label: '陣列大小 n×n', type: 'select', value: '8', options: [['4', '4×4'], ['6', '6×6'], ['8', '8×8'], ['10', '10×10']] },
    { id: 'order', label: '走訪順序', type: 'select', value: 'row', options: [['row', '外層 i、內層 j（按列）'], ['col', '外層 j、內層 i（按欄）']] },
    { id: 'k', label: '頁框數', value: '1', size: 4 },
    { id: 'rpp', label: '一頁放多少', type: 'select', value: '1', options: [['1', '一頁一列'], ['2', '一頁兩列'], ['0.5', '一頁半列']] },
  ],
  presets: [
    { name: '按列掃（C 的順序）', v: { n: '8', order: 'row', k: '1', rpp: '1' } },
    { name: '按欄掃', v: { n: '8', order: 'col', k: '1', rpp: '1' } },
    { name: '按欄掃、頁框夠 8 個', v: { n: '8', order: 'col', k: '8', rpp: '1' } },
    { name: '按欄掃、一頁兩列', v: { n: '8', order: 'col', k: '1', rpp: '2' } },
  ],
  build(v) {
    const n = +v.n, k = parseInt(v.k, 10), rpp = +v.rpp, pg = n * rpp;
    if (![4, 6, 8, 10].includes(n)) throw new Error('n 只能 4、6、8、10');
    if (!(k >= 1 && k <= 20)) throw new Error('頁框數 1～20');
    if (![1, 2, 0.5].includes(rpp)) throw new Error('一頁一列、兩列或半列');
    const R = AW.run(n, v.order, k, pg), pages = n * n / pg, F = [];
    const pname = p => rpp === 1 ? `第 ${p} 頁（第 ${p} 列）` : rpp === 2 ? `第 ${p} 頁（第 ${2 * p}、${2 * p + 1} 列）` : `第 ${p} 頁（第 ${Math.floor(p / 2)} 列的${p % 2 ? '後' : '前'}半）`;
    const loop = v.order === 'row' ? 'for i { for j { a[i][j] } }' : 'for j { for i { a[i][j] } }';
    const base = { n, pg, k, order: v.order };
    F.push({ ...base, t: -1, R, note: `${loop}。陣列共 ${pages} 頁，只有 ${k} 個頁框（LRU）。一開始記憶體是空的。`, tag: '開始' });
    R.forEach((r, t) => F.push({ ...base, t, R, tag: `缺頁 ${r.faults}`,
      note: `讀 a[${r.i}][${r.j}]：在${pname(r.p)}。${r.f ? `不在記憶體 → 缺頁${r.ev != null ? `，換掉第 ${r.ev} 頁` : ''}` : '已經在記憶體 → 命中'}。到現在 ${t + 1} 次存取、缺頁 ${r.faults} 次。` }));
    const tot = R[R.length - 1].faults, big = AW.run(128, v.order, k, 128 * rpp, false);
    F.push({ ...base, t: R.length - 1, R, done: true, tag: `缺頁 ${tot} / ${n * n}`,
      note: `${n}×${n} 共 ${n * n} 次存取，缺頁 ${tot} 次${tot === pages ? '：每頁只缺一次，最少了' : tot === n * n ? '：每次都缺頁' : ''}。放大到 128×128（每頁 ${128 * rpp} 個 int、${k} 個頁框）：缺頁 ${big.toLocaleString('en-US')} 次${tot < n * n && big === 128 * 128 ? `。128×128 有 ${128 / rpp} 頁，${k} 個頁框又裝不下了` : ''}。` });
    return F;
  },
  render(f, st) {
    const { n, pg, R, t } = f, cs = Math.min(26, Math.floor(184 / n)), sc = Math.max(7, Math.floor(84 / n)), L = 18, T = 18;
    const gx = L, sx = L + n * cs + 26, W = sx + n * (sc + 1) + 4, H = T + Math.max(n * cs, n * (sc + 1)) + 6;
    const cur = t >= 0 ? R[t] : null, res = new Set(cur ? cur.fr : []), seen = new Set(R.slice(0, t + 1).map(r => r.i * n + r.j));
    let b = '';
    for (let i = 0; i < n; i++) {
      b += LM.text(gx - 6, T + i * cs + cs / 2 + 4, i, 'aw-ix', 'end');
      for (let j = 0; j < n; j++) {
        const id = i * n + j, p = Math.floor(id / pg), here = cur && cur.i === i && cur.j === j;
        const c = ['aw-c', res.has(p) ? 'res' : '', here ? 'cur' : '', here && !f.done ? (cur.f ? 'f' : 'h') : ''].join(' ');
        b += `<rect class="${c}" x="${gx + j * cs}" y="${T + i * cs}" width="${cs - 1}" height="${cs - 1}" rx="2"/>`;
        if (seen.has(id) && !here) b += `<circle class="aw-dot" cx="${gx + j * cs + cs / 2 - .5}" cy="${T + i * cs + cs / 2 - .5}" r="2"/>`;
      }
    }
    for (let j = 0; j < n; j++) b += LM.text(gx + j * cs + cs / 2, T - 5, j, 'aw-ix');
    R.forEach((r, s) => {
      const row = Math.floor(s / n), col = s % n;
      b += `<rect class="aw-s ${s <= t ? (r.f ? 'f' : 'h') : ''} ${s === t && !f.done ? 'now' : ''}" x="${sx + col * (sc + 1)}" y="${T + row * (sc + 1)}" width="${sc}" height="${sc}" rx="1.5"/>`;
    });
    b += LM.text(sx + n * (sc + 1) / 2, T - 5, '每次存取', 'aw-ix');
    const fr = cur ? cur.fr : [];
    st.innerHTML = LM.W(W, H, b, 'aw')
      + `<p class="lm-cap">頁框${f.k > 1 ? '（左舊右新）' : ''}：${fr.length ? fr.map(p => `<b class="aw-fr">頁 ${p}</b>`).join(' ') : '空'}</p>`
      + `<p class="lm-cap">缺頁 <b>${cur ? cur.faults : 0}</b>／存取 <b>${t + 1}</b></p>`
      + `<p class="lm-cap">淺藍：在記憶體的頁　藍：這次讀的　右圖一排＝外層一輪<span class="aw-k f"></span>缺頁<span class="aw-k h"></span>命中</p>`;
  },
});

/* ============ 監視器：Hoare 和 Mesa（作業系統：os-sync#5） ============ */
const MN = {
  ARR: { 0: ['C1'], 1: ['P'], 3: ['C2'], 12: ['P2'] },
  code(chk) {
    return { c: [`${chk} (count == 0) x.wait();`, 'count--;　// 拿走一個', '離開'], p: ['count++;　// 放入一個', 'x.signal();', '離開'] };
  },
  run(sem, chk) {
    const kind = x => (x[0] === 'C' ? 'c' : 'p');
    const st = { count: 0, inside: null, entry: [], cond: [], urgent: [], left: [], pc: {}, woke: {} }, F = [];
    const last = Math.max(...Object.keys(MN.ARR).map(Number));
    let pre = '';
    const snap = (note, line = null, extra = {}) => F.push({
      count: st.count, inside: st.inside, entry: st.entry.slice(), cond: st.cond.slice(), urgent: st.urgent.slice(), left: st.left.slice(),
      pc: { ...st.pc }, woke: { ...st.woke }, sem, chk, line, note: pre + note, ...extra,
    });
    F.push({ count: 0, inside: null, entry: [], cond: [], urgent: [], left: [], pc: {}, woke: {}, sem, chk, line: null, tag: '開始',
      note: `${sem === 'hoare' ? 'Hoare' : 'Mesa'} 語意、消費者用 ${chk}。count = 0（緩衝區是空的）。C1、P、C2、P2 依序來，P 和 P2 各放一個。` });
    for (let t = 0; t < 60; t++) {
      const arr = MN.ARR[t] || [];
      arr.forEach(x => { st.entry.push(x); st.pc[x] = 0; });
      pre = arr.length && st.inside ? `${arr.join('、')} 來了，在入口排隊。` : '';
      if (!st.inside) {
        let x = null, back = false;
        if (st.urgent.length) { x = st.urgent.shift(); back = true; } else if (st.entry.length) x = st.entry.shift();
        if (!x) { if (t >= last) break; continue; }
        st.inside = x; const w = st.woke[x]; delete st.woke[x];
        snap(back ? `${x} 回到監視器（Hoare：等著的 signal 者優先）。` : w ? `${x} 再進監視器，從${st.pc[x] === 0 ? ' while 那行（再檢查）' : '「count--」（if 不會再檢查）'}繼續。` : `${x} 進入監視器。`);
        continue;
      }
      const x = st.inside, pc = st.pc[x];
      if (kind(x) === 'c') {
        if (pc === 0) {
          if (st.count === 0) { st.cond.push(x); st.inside = null; snap(`${x}：count = 0，x.wait()：放開監視器去睡。`, ['c', 0, x]); }
          else { st.pc[x] = 1; snap(`${x}：count = ${st.count}，不用等。`, ['c', 0, x]); }
        } else if (pc === 1) {
          st.count--; st.pc[x] = 2;
          if (st.count < 0) { snap(`${x} 拿走一個 → count = −1。緩衝區明明是空的：拿到空的！`, ['c', 1, x], { err: x }); return F; }
          snap(`${x} 拿走一個，count = ${st.count}。`, ['c', 1, x]);
        } else { st.inside = null; st.left.push(x); snap(`${x} 離開。`, ['c', 2, x]); }
      } else {
        if (pc === 0) { st.count++; st.pc[x] = 1; snap(`${x} 放入一個，count = ${st.count}。`, ['p', 0, x]); }
        else if (pc === 1) {
          st.pc[x] = 2;
          if (!st.cond.length) snap(`${x}：x.signal()，沒人在睡，什麼都不做。`, ['p', 1, x]);
          else {
            const w = st.cond.shift(); st.pc[w] = chk === 'while' ? 0 : 1;
            if (sem === 'hoare') { st.urgent.push(x); st.inside = w; snap(`${x}：x.signal() 叫醒 ${w}。Hoare：監視器直接交給 ${w}，${x} 先在旁邊等。`, ['p', 1, x]); }
            else { const ahead = st.entry.slice(); st.entry.push(w); st.woke[w] = 1; snap(`${x}：x.signal() 叫醒 ${w}。Mesa：${w} 回入口排隊${ahead.length ? `，排在 ${ahead.join('、')} 後面` : ''}；${x} 繼續跑。`, ['p', 1, x]); }
          }
        } else { st.inside = null; st.left.push(x); snap(`${x} 離開。`, ['p', 2, x]); }
      }
    }
    return F;
  },
};
Labs.reg({
  id: 'monitor', title: '監視器：被叫醒的人能不能用 if', subject: 'os', lessons: ['os-sync'],
  desc: 'Hoare：signal 後監視器直接交給被叫醒的人；Mesa：被叫醒的人回入口排隊，前面的人可能先把東西拿走，所以要用 while 再檢查',
  form: [
    { id: 'sem', label: 'signal 語意', type: 'select', value: 'mesa', options: [['mesa', 'Mesa（Java、pthread）'], ['hoare', 'Hoare']] },
    { id: 'chk', label: '消費者怎麼等', type: 'select', value: 'if', options: [['if', 'if (count == 0) x.wait()'], ['while', 'while (count == 0) x.wait()']] },
  ],
  presets: [
    { name: 'Mesa + if', v: { sem: 'mesa', chk: 'if' } },
    { name: 'Mesa + while', v: { sem: 'mesa', chk: 'while' } },
    { name: 'Hoare + if', v: { sem: 'hoare', chk: 'if' } },
  ],
  build(v) {
    if (!['mesa', 'hoare'].includes(v.sem) || !['if', 'while'].includes(v.chk)) throw new Error('請從清單選');
    const F = MN.run(v.sem, v.chk), z = F[F.length - 1];
    const sleep = z.cond.length ? `${z.cond.join('、')} 還在睡（沒有生產者了）。` : '';
    F.push({ ...z, line: null, done: true, tag: z.err ? '出錯' : '沒出錯',
      note: z.err ? `出錯：${z.err} 醒來時，東西已經被 C2 拿走，count 是 0；if 不會再檢查，直接拿。Mesa 要用 while。`
        : v.sem === 'mesa' ? `沒出錯：C1 醒來再檢查一次，發現被 C2 搶先，又去睡，等到 P2 放了才拿到。${sleep}`
        : `沒出錯：Hoare 把監視器直接交給被叫醒的人，中間沒人能插隊，條件一定還成立，用 ${v.chk} 也對。${sleep}` });
    return F;
  },
  render(f, st) {
    const chip = (x, c = '') => `<span class="mn-t ${c}" data-k="${x}">${x}</span>`, list = (a, c) => (a.length ? a.map(x => chip(x, c)).join('') : '<span class="mn-e">—</span>');
    const C = MN.code(f.chk), res = {};
    f.cond.forEach(x => { res[x] = f.chk === 'while' ? 0 : 1; });
    f.entry.forEach(x => { if (f.woke[x]) res[x] = f.pc[x]; });
    const block = (k, title) => `<div class="mn-code"><div class="mn-h">${title}</div>${C[k].map((s, i) => {
      const on = f.line && f.line[0] === k && f.line[1] === i, who = k === 'c' ? Object.keys(res).filter(x => res[x] === i) : [];
      return `<div class="mn-ln ${on ? 'cur' : ''}"><code>${s}</code>${on ? chip(f.line[2], 'in') : ''}${who.map(x => `<span class="mn-at">${x} 醒來從這行</span>`).join('')}</div>`;
    }).join('')}</div>`;
    st.innerHTML = `<div class="mn-grid">
      <div class="mn-box"><div class="mn-h">入口排隊</div>${list(f.entry)}</div>
      <div class="mn-box mn-in"><div class="mn-h">監視器裡（一次一個）</div>${f.inside ? chip(f.inside, 'here') : '<span class="mn-e">空</span>'}<div class="mn-cnt ${f.err ? 'bad' : ''}">count = ${String(f.count).replace('-', '−')}</div></div>
      <div class="mn-box"><div class="mn-h">在 x 上睡</div>${list(f.cond, 'zz')}</div>
      <div class="mn-box"><div class="mn-h">${f.sem === 'hoare' ? 'signal 的人在等' : '離開了'}</div>${f.sem === 'hoare' ? list(f.urgent, 'zz') : list(f.left, 'gone')}</div>
    </div>${block('c', '消費者 C1、C2')}${block('p', '生產者 P、P2')}
    <p class="lm-cap">藍底：這步執行的行　藍框：在裡面　橘框：在等</p>`;
  },
});

/* ============ 擬陣上的貪婪（演算法：al-greedy#5） ============ */
const GM = {
  ok(G, set, mode) {   // set：邊的編號；無環或匹配
    if (mode === 'match') { const used = new Set(); for (const i of set) for (const u of G.E[i]) { if (used.has(u)) return false; used.add(u); } return true; }
    const p = G.V.map((_, i) => i), f = x => (p[x] === x ? x : (p[x] = f(p[x])));
    for (const i of set) { const [u, v] = G.E[i], a = f(u), b = f(v); if (a === b) return false; p[a] = b; }
    return true;
  },
  nm: (G, i) => G.V[G.E[i][0]] + G.V[G.E[i][1]],
};
Labs.reg({
  id: 'greedymat', title: '擬陣：貪婪一定對嗎', subject: 'al', lessons: ['al-greedy'],
  desc: '照權重由大到小、能加就加。獨立＝無環（圖擬陣）時一定拿到最佳；獨立＝匹配時交換性會壞，貪婪可能輸',
  form: [
    { id: 'e', label: '邊:權重', value: 'a-b:2 b-c:3 c-d:2', wide: true },
    { id: 'mode', label: '怎樣算獨立', type: 'select', value: 'match', options: [['forest', '沒有環（圖擬陣）'], ['match', '沒有共用端點（匹配）']] },
  ],
  presets: [
    { name: '例題的路徑：匹配', kp: 'al-greedy#5', v: { e: 'a-b:2 b-c:3 c-d:2', mode: 'match' } },
    { name: '同一條路徑：無環', v: { e: 'a-b:2 b-c:3 c-d:2', mode: 'forest' } },
    { name: '圖上的四邊形：無環', v: { e: 'A-B:1 C-D:2 A-C:3 B-D:4', mode: 'forest' } },
    { name: '四邊形：匹配', v: { e: 'A-B:1 C-D:2 A-C:3 B-D:4', mode: 'match' } },
  ],
  build(v) {
    const mode = v.mode === 'forest' ? 'forest' : 'match', tok = String(v.e).trim().split(/[\s,，、]+/).filter(Boolean), wt = [];
    const plain = tok.map(t => { const m = t.match(/^(.+):(-?\d+(?:\.\d+)?)$/); if (!m) throw new Error(`「${t}」要寫成 a-b:權重`); wt.push(+m[2]); return m[1]; });
    const G = SC.parse(plain.join(' '), false); if (G.E.length !== wt.length) throw new Error('有重複的邊');
    if (G.E.length > 9) throw new Error('最多 9 條邊');
    if (wt.some(w => w <= 0)) throw new Error('權重要是正的');
    const ord = G.E.map((_, i) => i).sort((a, b) => wt[b] - wt[a] || a - b), nm = i => GM.nm(G, i);
    const rule = mode === 'forest' ? '加了還沒有環' : '加了還沒有共用端點';
    const F = [], pick = [], skip = [], base = { G, wt, mode };
    F.push({ ...base, pick: [], skip: [], tag: '開始', note: `照權重由大到小：${ord.map(i => `${nm(i)} ${wt[i]}`).join('、')}。${rule}就加，不然跳過。` });
    for (const i of ord) {
      const ok = GM.ok(G, [...pick, i], mode); let why = '', hot = [];
      if (!ok && mode === 'match') { const j = pick.find(k => G.E[k].some(u => G.E[i].includes(u))), u = G.E[j].find(x => G.E[i].includes(x)); why = `和 ${nm(j)} 共用 ${G.V[u]}`; hot = [u]; }
      if (!ok && mode === 'forest') { why = `${G.V[G.E[i][0]]}、${G.V[G.E[i][1]]} 已經連在一起，加了會成環`; hot = G.E[i].slice(); }
      (ok ? pick : skip).push(i);
      F.push({ ...base, pick: pick.slice(), skip: skip.slice(), cur: i, hot, tag: ok ? `加 ${nm(i)}` : `跳過 ${nm(i)}`,
        note: `考慮 ${nm(i)}（${wt[i]}）：${ok ? `${rule} → 加。` : `${why} → 跳過。`}` });
    }
    const m = G.E.length, sum = s => s.reduce((a, i) => a + wt[i], 0), indep = [];
    for (let b = 0; b < 1 << m; b++) { const s = []; for (let i = 0; i < m; i++) if (b >> i & 1) s.push(i); if (GM.ok(G, s, mode)) indep.push(s); }
    const best = indep.reduce((a, s) => (sum(s) > sum(a) ? s : a), []), g = sum(pick), o = sum(best), set = s => `{${s.map(nm).join(', ')}}`;
    let note;
    if (o === g) note = `貪婪拿到 ${set(pick)}，總權重 ${g}，就是最佳。${mode === 'forest' ? '無環的邊集是擬陣，貪婪一定對。Kruskal 是同一件事，只是由小到大：把權重換成 w₀ − w（w₀ 比所有權重都大）再由大到小。' : '這次剛好對，但匹配不是擬陣，不保證。'}`;
    else {
      const cand = [pick, ...indep];
      let A = null, B = null;
      for (const a of cand) { const sa = new Set(a); B = indep.filter(b => b.length > a.length).find(b => b.every(x => sa.has(x) || !GM.ok(G, [...a, x], mode))); if (B) { A = a; break; } }
      note = `貪婪拿到 ${set(pick)} = ${g}，但最佳是 ${set(best)} = ${o}（綠色）。` + (A ? `交換性壞了：A = ${set(A)}、B = ${set(B)}，A 比較小，但 B 裡的 ${B.filter(x => !A.includes(x)).map(nm).join('、')} 加進 A 都不獨立 → 不是擬陣。` : '');
    }
    F.push({ ...base, pick, skip, best, done: true, tag: o === g ? `最佳 ${o}` : `貪婪 ${g} < 最佳 ${o}`, note });
    return F;
  },
  render(f, st) {
    const G = f.G, pk = new Set(f.pick), sk = new Set(f.skip), bs = new Set(f.done ? f.best : []), hot = new Set(f.hot || []);
    let b = '';
    G.E.forEach((e, i) => { if (bs.has(i)) b += SC.edge(G, i, false, 'gm-opt'); });
    G.E.forEach((e, i) => { b += SC.edge(G, i, false, i === f.cur ? 'on' : pk.has(i) ? 'tr' : sk.has(i) ? 'fd' : ''); });
    G.E.forEach(([u, v], i) => {
      const [x1, y1] = G.P[u], [x2, y2] = G.P[v], L = Math.hypot(x2 - x1, y2 - y1) || 1, bnd = G.bend(i) / 2 + 11;
      b += LM.text((x1 + x2) / 2 - (y2 - y1) / L * bnd, (y1 + y2) / 2 + (x2 - x1) / L * bnd + 4, f.wt[i], 'sc-l' + (i === f.cur ? ' gm-cur' : ''));
    });
    G.V.forEach((_, u) => { b += SC.node(G, u, hot.has(u) ? 'cur' : ''); });
    st.innerHTML = LM.W(G.W, G.H + 14, b, 'gm')
      + `<p class="lm-cap">黑：選了　藍：正在看　虛線：跳過${f.done ? '　綠：最佳' : ''}　總權重 <b>${f.pick.reduce((a, i) => a + f.wt[i], 0)}</b></p>`;
  },
});

/* ============ 自旋鎖的匯流排流量（計組：co-vm-coherence#4） ============ */
const SPL = {
  nm: { tas: '直接 test_and_set', ttas: 'test-and-test-and-set' },
  run(alg, k, H, keep = true) {
    const n = k + 1, st = Array(n).fill('I'), ph = Array(n).fill('read'), F = [], strip = [];
    st[0] = 'M';
    let lock = 1, owner = 0, busHold = 0, busAfter = 0, released = false, round = 0;
    const bus = (c, write) => {
      if (write) { if (st[c] === 'M') return false; for (let j = 0; j < n; j++) if (j !== c) st[j] = 'I'; st[c] = 'M'; return true; }
      if (st[c] !== 'I') return false; for (let j = 0; j < n; j++) if (st[j] === 'M') st[j] = 'S'; st[c] = 'S'; return true;
    };
    const P = c => 'P' + c;
    const push = (c, used, act, note) => {
      if (used) { if (released) busAfter++; else busHold++; }
      strip.push({ c, used, rel: c === 0, round });
      if (keep) F.push({ st: st.slice(), c, used, act, owner, lock, strip: strip.slice(), busHold, busAfter, released, note, k, alg });
    };
    const total = H + 1 + 5;
    for (round = 0; round < total; round++) {
      if (round === H) {
        const used = bus(0, true); lock = 0; owner = -1; released = true;
        push(0, used, '釋放', `P0 釋放：寫 lock = 0。${used ? '自己的副本已經不是 M，上匯流排把別人的副本作廢' : 'P0 是 M，不用上匯流排'}。`);
        continue;
      }
      for (let c = 1; c <= k; c++) {
        if (c === owner) continue;
        const was = st[c];
        if (alg === 'tas' || ph[c] === 'tas') {
          const used = bus(c, true), old = lock; lock = 1;
          if (old === 0) { owner = c; push(c, used, '搶到', `${P(c)} test_and_set 拿到 0：搶到鎖！${used ? '（寫入，上匯流排）' : ''}`); }
          else { ph[c] = 'read'; push(c, used, 'TAS 失敗', `${P(c)} test_and_set：是寫入，${used ? `副本是 ${was}，上匯流排把別人作廢（${P(c)} 變 M）` : '自己已經是 M，不用上匯流排'}。拿到 1，還被占著。`); }
        } else {
          const used = bus(c, false);
          if (lock === 0) ph[c] = 'tas';
          push(c, used, '讀', `${P(c)} 讀 lock：${used ? `副本是 I，上匯流排讀（變 S）` : `副本是 ${was}，在自己 cache 讀，不用上匯流排`}。lock = ${lock}${lock ? '，繼續等' : '，空了！下一步做 test_and_set'}。`);
        }
      }
    }
    return keep ? F : { busHold, busAfter };
  },
};
Labs.reg({
  id: 'spin', title: '自旋鎖：等鎖時上幾次匯流排', subject: 'co', lessons: ['co-vm-coherence'],
  desc: 'test_and_set 是寫入，每試一次就把別人的副本作廢；test-and-test-and-set 先在自己 cache 讀，鎖被釋放前幾乎不用上匯流排',
  form: [
    { id: 'alg', label: '怎麼等', type: 'select', value: 'tas', options: Object.entries(SPL.nm) },
    { id: 'k', label: '在等的核心數', value: '3', size: 4 },
    { id: 'h', label: 'P0 持有幾輪', value: '4', size: 4 },
  ],
  presets: [
    { name: '直接 test_and_set', v: { alg: 'tas', k: '3', h: '4' } },
    { name: 'test-and-test-and-set', v: { alg: 'ttas', k: '3', h: '4' } },
    { name: '例題：8 個在等、TTAS', kp: 'co-vm-coherence#4', v: { alg: 'ttas', k: '8', h: '3' } },
  ],
  build(v) {
    const alg = v.alg === 'ttas' ? 'ttas' : 'tas', k = parseInt(v.k, 10), H = parseInt(v.h, 10);
    if (!(k >= 2 && k <= 8)) throw new Error('在等的核心數 2～8');
    if (!(H >= 1 && H <= 6)) throw new Error('持有 1～6 輪');
    const F = SPL.run(alg, k, H), z = F[F.length - 1], o = SPL.run(alg === 'tas' ? 'ttas' : 'tas', k, H, false);
    F.forEach(f => { f.tag = f.released ? `釋放後 ${f.busAfter} 次` : `持有中 ${f.busHold} 次`; });
    const st0 = Array(k + 1).fill('I'); st0[0] = 'M';
    F.unshift({ st: st0, c: -1, used: false, act: '', owner: 0, lock: 1, strip: [], busHold: 0, busAfter: 0, released: false, k, alg, tag: '開始',
      note: `P0 拿著鎖（lock = 1，P0 的副本是 M）。P1～P${k} 輪流試，一格一次。P0 持有 ${H} 輪後釋放，再看 5 輪。` });
    F.push({ ...z, c: -1, done: true, tag: `持有 ${z.busHold}、釋放後 ${z.busAfter}`,
      note: `${SPL.nm[alg]}：持有期間上匯流排 ${z.busHold} 次，釋放後 ${z.busAfter} 次。換成 ${SPL.nm[alg === 'tas' ? 'ttas' : 'tas']}：持有期間 ${o.busHold} 次，釋放後 ${o.busAfter} 次。` });
    return F;
  },
  render(f, st) {
    const rows = f.st.map((s, c) => [`P${c}`, `<span class="sp-s sp-${s}">${s}</span>`,
      c === f.owner ? '拿著鎖' : c === f.c ? `${f.act}<span class="${f.used ? 'sp-bus' : 'sp-loc'}">${f.used ? '　上匯流排' : '　本地'}</span>` : '']);
    const per = f.k, sc = 18, L = 50, R = [];
    f.strip.forEach(x => { if (x.rel) R.push([x]); else { const last = R[R.length - 1]; if (!last || last[0].rel || last.length >= per || last[0].round !== x.round) R.push([x]); else last.push(x); } });
    let b = '';
    let ph = '';
    R.forEach((row, r) => {
      const p = row[0].rel ? '釋放' : f.strip.indexOf(row[0]) < f.strip.findIndex(x => x.rel) || !f.strip.some(x => x.rel) ? '持有中' : '之後';
      if (p !== ph) { b += LM.text(L - 8, r * (sc + 2) + sc - 4, p, 'sp-lb', 'end'); ph = p; }
      row.forEach((x, i) => { b += `<rect class="sp-cell ${x.used ? 'bus' : 'loc'} ${x.rel ? 'rel' : ''}" x="${L + i * (sc + 2)}" y="${r * (sc + 2)}" width="${sc}" height="${sc}" rx="2"/>`; });
    });
    const W = L + Math.max(per * (sc + 2), 40), Hh = Math.max(R.length, 1) * (sc + 2);
    st.innerHTML = '<div class="sb-tbl">' + htmlTable(rows, { head: ['核心', '鎖的副本', '這一步'], cls: (i, j) => (i === f.c && j === 2 ? 'cur' : '') }) + '</div>'
      + (f.strip.length ? `<div class="sp-strip">${LM.W(W, Hh, b, 'sp')}</div>` : '')
      + `<p class="lm-cap">一排是一輪<span class="aw-k f"></span>上匯流排<span class="aw-k h"></span>在自己 cache</p><p class="lm-cap">匯流排：持有中 <b>${f.busHold}</b> 次　釋放後 <b>${f.busAfter}</b> 次</p>`;
  },
});

/* ============ Fibonacci heap（資結：ds-heap#5） ============ */
const FH = {
  parse(s) {
    const t = String(s).trim().split(/[\s,，]+/).filter(Boolean), out = [];
    for (let i = 0; i < t.length;) {
      const op = t[i++].toUpperCase();
      if (op === 'I') { const x = Number(t[i++]); if (!Number.isFinite(x)) throw new Error('I 後面要接數字'); out.push(['I', x]); }
      else if (op === 'X') out.push(['X']);
      else if (op === 'D') { const a = Number(t[i++]), b = Number(t[i++]); if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('D 要寫成 D 舊值 新值'); out.push(['D', a, b]); }
      else throw new Error(`看不懂「${op}」：I x 插入、X 拿最小、D 舊 新 改小`);
    }
    if (out.length > 24) throw new Error('最多 24 個操作');
    return out;
  },
  clone: n => ({ k: n.k, mark: n.mark, ch: n.ch.map(FH.clone) }),
  count: n => 1 + n.ch.reduce((a, c) => a + FH.count(c), 0),
  marks: n => (n.mark ? 1 : 0) + n.ch.reduce((a, c) => a + FH.marks(c), 0),
};
Labs.reg({
  id: 'fibheap', title: 'Fibonacci heap：拖到 extract-min 才整理', subject: 'ds', lessons: ['ds-heap'],
  desc: 'insert 只丟進根串列；extract-min 時把度數一樣的樹兩兩合併；decrease-key 剪下來，爸爸被剪第二次就跟著剪（cascading cut）',
  form: [{ id: 'ops', label: '操作（I x 插入、X 拿最小、D 舊 新 改小）', value: 'I 7 I 3 I 9 I 5 I 1 I 8 I 6 I 2 X', wide: true }],
  presets: [
    { name: '插入 8 個再拿最小', v: { ops: 'I 7 I 3 I 9 I 5 I 1 I 8 I 6 I 2 X' } },
    { name: '例題：三棵度數 0、一棵 1、一棵 2', kp: 'ds-heap#5', v: { ops: 'I 1 I 20 I 21 I 22 I 23 I 24 I 25 I 26 X I 30 I 31 I 0 X' } },
    { name: 'cascading cut', v: { ops: 'I 10 I 20 I 30 I 40 I 50 I 60 I 70 I 80 I 90 X D 90 5 D 70 6 D 80 7' } },
  ],
  build(v) {
    const ops = FH.parse(v.ops); let roots = [], minK = null; const F = [], keys = new Set();
    const all = () => roots.reduce((a, r) => a + FH.count(r), 0), mk = () => roots.reduce((a, r) => a + FH.marks(r), 0);
    const fixMin = () => { minK = roots.length ? Math.min(...roots.map(r => r.k)) : null; };
    const snap = (note, ex = {}) => F.push({ forest: roots.map(FH.clone), min: minK, t: roots.length, m: mk(), note, hl: ex.hl || [], A: ex.A || null, tag: ex.tag });
    const find = (k, list = roots) => { for (const n of list) { if (n.k === k) return n; const r = find(k, n.ch); if (r) return r; } return null; };
    const par = new Map();
    snap('空的 heap。根串列是空的。', { tag: '開始' });
    for (const op of ops) {
      if (op[0] === 'I') {
        const x = op[1]; if (keys.has(x)) throw new Error(`${x} 已經在裡面，數字不要重複`);
        keys.add(x); const n = { k: x, mark: false, ch: [] }; roots.push(n); par.set(n, null); fixMin();
        if (all() > 14) throw new Error('最多同時 14 個');
        snap(`插入 ${x}：直接丟進根串列，不整理。現在 ${roots.length} 棵樹。`, { hl: [x], tag: `I ${x}` });
      } else if (op[0] === 'X') {
        if (!roots.length) throw new Error('heap 是空的，不能 X');
        const z = roots.find(r => r.k === minK); roots = roots.filter(r => r !== z); keys.delete(z.k);
        z.ch.forEach(c => par.set(c, null)); roots.push(...z.ch);
        snap(`拿掉最小的 ${z.k}${z.ch.length ? `，它的孩子 ${z.ch.map(c => c.k).join('、')} 丟進根串列` : ''}。開始整理：度數一樣的兩棵合併。`, { tag: `X → ${z.k}`, A: [] });
        const A = [];
        const showA = () => A.map((n, d) => (n ? [d, n.k] : null)).filter(Boolean);
        for (const w of roots.slice()) {
          let x = w, d = x.ch.length;
          while (A[d]) {
            let y = A[d]; if (x.k > y.k) [x, y] = [y, x];
            roots = roots.filter(r => r !== y); x.ch.push(y); par.set(y, x); y.mark = false; A[d] = null;
            snap(`度數 ${d} 已經有一棵：${y.k} 掛到 ${x.k} 底下（小的當根），變成度數 ${d + 1}。`, { hl: [x.k, y.k], A: showA() });
            d++;
          }
          A[d] = x;
        }
        roots = A.filter(Boolean); fixMin();
        snap(`整理完：每種度數最多一棵，剩 ${roots.length} 棵（度數 ${roots.map(r => r.ch.length).join('、')}）。最小是 ${minK ?? '—'}。`, { A: showA() });
      } else {
        const [, a, b] = op, x = find(a);
        if (!x) throw new Error(`找不到 ${a}`); if (b >= a) throw new Error('D 只能改小'); if (keys.has(b)) throw new Error(`${b} 已經在裡面`);
        keys.delete(a); keys.add(b); x.k = b; let p = par.get(x);
        if (!p || b >= p.k) { fixMin(); snap(`${a} 改成 ${b}：${p ? `沒有比爸爸 ${p.k} 小` : '本來就是根'}，不用剪。`, { hl: [b], tag: `D ${a}→${b}` }); continue; }
        const cut = (c, pp) => { pp.ch = pp.ch.filter(q => q !== c); roots.push(c); par.set(c, null); c.mark = false; };
        cut(x, p); fixMin();
        snap(`${a} 改成 ${b}，比爸爸 ${p.k} 小：剪下來丟進根串列。`, { hl: [b], tag: `D ${a}→${b}` });
        let y = p;
        while (par.get(y)) {
          const z = par.get(y);
          if (!y.mark) { y.mark = true; snap(`${y.k} 第一次失去孩子：做記號（橘框）。下次再失去一個就要被剪。`, { hl: [y.k] }); break; }
          cut(y, z); fixMin(); snap(`${y.k} 已經有記號，又失去孩子：也剪下來丟進根串列（cascading cut），記號拿掉。${par.get(z) ? `再看它爸爸 ${z.k}。` : `它爸爸 ${z.k} 是根，停。`}`, { hl: [y.k] });
          y = z;
        }
      }
    }
    const z = F[F.length - 1];
    F.push({ ...z, hl: [], done: true, tag: `Φ = ${z.t} + 2×${z.m} = ${z.t + 2 * z.m}`, note: `做完。根串列 ${z.t} 棵、記號 ${z.m} 個，位能 Φ = t + 2m = ${z.t + 2 * z.m}。` });
    return F;
  },
  render(f, st) {
    const cw = 30, dy = 46, R = 13, P = [], E = [];
    let x0 = 6, maxd = 0;
    const lay = (n, d) => {
      maxd = Math.max(maxd, d);
      if (!n.ch.length) { const p = { n, x: x0 + cw / 2, y: 22 + d * dy }; x0 += cw; P.push(p); return p; }
      const cs = n.ch.map(c => lay(c, d + 1)), p = { n, x: (cs[0].x + cs[cs.length - 1].x) / 2, y: 22 + d * dy };
      cs.forEach(c => E.push([p, c])); P.push(p); return p;
    };
    const rootsP = f.forest.map(r => { const p = lay(r, 0); x0 += 8; return p; });
    const W = Math.max(x0, 60), H = 22 + maxd * dy + 24, hl = new Set(f.hl);
    let b = '';
    if (rootsP.length > 1) b += LM.line(rootsP[0].x, rootsP[0].y, rootsP[rootsP.length - 1].x, rootsP[0].y, 'fh-rl');
    // 節點帶 data-k、邊帶兩端的 key：合併、剪下來的時候整棵滑到新位置，不是瞬間跳
    E.forEach(([p, c]) => { b += LM.line(p.x, p.y, c.x, c.y, 'fh-e').replace('<line', `<line data-a="${p.n.k}" data-b="${c.n.k}"`); });
    P.forEach(p => {
      const cls = ['fh-n', hl.has(p.n.k) ? 'cur' : '', p.n.mark ? 'mk' : '', p.n.k === f.min && rootsP.some(r => r.n === p.n) ? 'min' : ''].join(' ');
      b += `<g data-k="${p.n.k}"><circle class="${cls}" cx="${p.x}" cy="${p.y}" r="${R}"/>` + LM.text(p.x, p.y + 4.5, p.n.k, 'fh-t') + '</g>';
    });
    const A = f.A ? `　度數表：${f.A.length ? f.A.map(([d, k]) => `${d}→${k}`).join('　') : '空'}` : '';
    st.innerHTML = (f.forest.length ? LM.W(W, H, b, 'fh') : '<p class="lm-cap">（空）</p>')
      + `<p class="lm-cap">根 <b>${f.t}</b> 棵　記號 <b>${f.m}</b> 個　Φ = <b>${f.t + 2 * f.m}</b>${A}</p>`
      + `<p class="lm-cap">藍：這步動到的　綠：最小　橘框：有記號　虛線：根串列</p>`;
  },
});

/* ============ 當機與日誌（作業系統：os-storage#5） ============ */
const JR = {
  P: { B: '位元圖', I: 'inode', D: '資料區塊' },
  // 在檔案尾巴加一個區塊：位元圖標記區塊 5 已用、inode 指向區塊 5、區塊 5 寫進資料
  check(s) {
    const out = [];
    if (s.B && !s.I) out.push(['B', '位元圖說區塊 5 被用了，卻沒有 inode 指向它：空間漏掉']);
    if (s.I && !s.B) out.push(['I', 'inode 指向區塊 5，位元圖卻說它是空的：之後可能被別的檔案拿走']);
    if (s.I && !s.D) out.push(['D', 'inode 指向區塊 5，裡面卻還是舊的垃圾：讀到垃圾（metadata 一致，fsck 也看不出來）']);
    return out;
  },
};
Labs.reg({
  id: 'journal', title: '寫到一半當機：fsck 和日誌', subject: 'os', lessons: ['os-storage'],
  desc: '在檔案尾巴加一個區塊要寫三個地方。沒有日誌，當機就可能不一致；有日誌，看有沒有 commit：有就重放，沒有就丟掉',
  form: [
    { id: 'mode', label: '做法', type: 'select', value: 'log', options: [['none', '沒有日誌（直接寫）'], ['log', '日誌（先寫日誌、commit、再套用）']] },
    { id: 'crash', label: '寫完第幾步當機（0 = 不當機）', value: '4', size: 4 },
  ],
  presets: [
    { name: '沒有日誌：寫完位元圖就當機', v: { mode: 'none', crash: '1' } },
    { name: '沒有日誌：寫完 inode 就當機', v: { mode: 'none', crash: '2' } },
    { name: '日誌：commit 前當機', v: { mode: 'log', crash: '1' } },
    { name: '例題：T2 套用到一半當機', kp: 'os-storage#5', v: { mode: 'log', crash: '4' } },
    { name: '例題：T3 還沒 commit', kp: 'os-storage#5', v: { mode: 'log', crash: '1' } },
  ],
  build(v) {
    const log = v.mode !== 'none', crash = parseInt(v.crash, 10), K = ['B', 'I', 'D'];
    const steps = log ? [['log'], ['commit'], ['B'], ['I'], ['D'], ['free']] : [['B'], ['I'], ['D']];
    if (!(crash >= 0 && crash <= steps.length)) throw new Error(`0～${steps.length}`);
    const disk = { B: false, I: false, D: false }, J = { has: false, commit: false }, F = [];
    const snap = (note, ex = {}) => F.push({ log, disk: { ...disk }, J: { ...J }, steps, at: ex.at ?? -1, crashed: !!ex.crashed, bad: ex.bad || [], fix: ex.fix || [], note, tag: ex.tag, done: ex.done });
    snap(`要在檔案尾巴加一個區塊：${log ? '先寫日誌、commit，再改' : '直接改'}位元圖、inode、資料區塊三個地方。${crash ? `寫完第 ${crash} 步會當機。` : '這次不當機。'}`, { tag: '開始' });
    const say = { log: '把三個新內容（位元圖、inode、資料）循序寫進日誌', commit: '在日誌寫下 commit：這筆交易完整了', free: '三個都套用完，回收這筆日誌', B: '位元圖標記區塊 5 已用', I: 'inode 加一個指標指向區塊 5', D: '資料寫進區塊 5' };
    let i = 0;
    for (; i < steps.length; i++) {
      const s = steps[i][0];
      if (s === 'log') J.has = true; else if (s === 'commit') J.commit = true; else if (s === 'free') { J.has = false; J.commit = false; } else disk[s] = true;
      snap(`第 ${i + 1} 步　${log && 'BID'.includes(s) ? '套用到真正位置：' : ''}${say[s]}。`, { at: i, tag: `第 ${i + 1} 步` });
      if (crash && i + 1 === crash) break;
    }
    if (!crash) { snap('沒有當機，全部寫完：三個地方一致。', { done: true, tag: '一致' }); return F; }
    snap(`當機！寫完第 ${crash} 步，後面都沒寫到。`, { crashed: true, at: crash - 1, tag: '當機' });
    if (!log) {
      const bad = JR.check(disk);
      snap(bad.length ? `重開機。沒有日誌，不知道哪裡寫到一半，只能跑 fsck 掃整個磁碟。${bad.map(b => b[1]).join('；')}。` : '重開機。三個地方剛好一致。', { crashed: true, bad: bad.map(b => b[0]), tag: 'fsck' });
      snap(bad.length ? `${bad.some(b => b[0] === 'D') ? '這種情況 fsck 也看不出來。' : 'fsck 可以修，但要掃整個磁碟，磁碟越大越慢。'}改用日誌就不會這樣。` : '這次運氣好。', { crashed: true, bad: bad.map(b => b[0]), done: true, tag: bad.length ? '不一致' : '一致' });
      return F;
    }
    if (!J.has) { snap('重開機，看日誌：是空的（已經回收）。三個地方都已經寫好，不用做事。', { done: true, tag: '一致' }); return F; }
    if (!J.commit) {
      snap('重開機，只看日誌（不用掃整個磁碟）：這筆沒有 commit → 丟掉。真正位置一個都還沒改，維持舊的，一致。', { done: true, tag: '丟掉' });
      return F;
    }
    const todo = K.filter(k => !disk[k]);
    K.forEach(k => { disk[k] = true; }); J.has = false; J.commit = false;
    snap(`重開機，只看日誌：這筆有 commit → 照日誌重放三個地方${todo.length ? `（沒寫到的${todo.map(k => JR.P[k]).join('、')}補上；已經寫過的再寫一次也一樣）` : '（都已經寫過，再寫一次也一樣）'}。一致。`, { fix: K, done: true, tag: '重放' });
    return F;
  },
  render(f, st) {
    const box = (k) => {
      const cls = ['jr-b', f.disk[k] ? 'new' : 'old', f.bad.includes(k) ? 'bad' : '', f.fix.includes(k) ? 'fix' : '', f.steps[f.at] && f.steps[f.at][0] === k && !f.crashed ? 'cur' : ''].join(' ');
      return `<div class="${cls}"><div class="jr-k">${JR.P[k]}</div><div class="jr-v">${f.disk[k] ? '新' : '舊'}</div></div>`;
    };
    const cur = f.steps[f.at] && !f.crashed ? f.steps[f.at][0] : '';
    const jl = f.log ? `<div class="jr-row"><div class="jr-h">日誌</div><div class="jr-b ${f.J.has ? 'new' : 'old'} ${cur === 'log' || cur === 'free' ? 'cur' : ''}"><div class="jr-k">三個新內容</div><div class="jr-v">${f.J.has ? '有' : '—'}</div></div><div class="jr-b ${f.J.commit ? 'new' : 'old'} ${cur === 'commit' ? 'cur' : ''}"><div class="jr-k">commit</div><div class="jr-v">${f.J.commit ? '有' : '—'}</div></div></div>` : '';
    st.innerHTML = `${f.crashed ? '<div class="jr-crash">當機</div>' : ''}${jl}<div class="jr-row"><div class="jr-h">真正位置</div>${['B', 'I', 'D'].map(box).join('')}</div>`
      + `<p class="lm-cap">${f.steps.map((s, i) => `<span class="${i === f.at ? 'jr-at' : ''}">${i + 1} ${({ log: '日誌', commit: 'commit', free: '回收', B: '位元圖', I: 'inode', D: '資料' })[s[0]]}</span>`).join('  ')}</p>`
      + `<p class="lm-cap">藍：這一步寫的　紅：不一致　綠：重放補上</p>`;
  },
});

/* ============ 看最後一步建遞迴（離散：dm-recur-gf#1） ============ */
const RB = {
  // 沒有連續兩個 0 的字串；2×n 骨牌鋪法（每個鋪法記成一串 'V'＝直的一張、'H'＝橫的兩張疊）
  str(n) { if (n <= 0) return ['']; const out = []; for (let b = 0; b < 1 << n; b++) { const s = b.toString(2).padStart(n, '0'); if (!s.includes('00')) out.push(s); } return out; },
  tile(n) { if (n < 0) return []; if (n === 0) return ['']; return [...RB.tile(n - 1).map(t => t + 'V'), ...RB.tile(n - 2).map(t => t + 'H')]; },
  svgTile(t, last) {
    const u = 11, n = [...t].reduce((a, c) => a + (c === 'V' ? 1 : 2), 0); let x = 0, b = '';
    [...t].forEach((c, i) => {
      const hot = i === t.length - 1 && last ? ' rb-hot' : '';
      if (c === 'V') { b += `<rect class="rb-d${hot}" x="${x * u + 1}" y="1" width="${u - 2}" height="${2 * u - 2}" rx="2"/>`; x += 1; }
      else { b += `<rect class="rb-d${hot}" x="${x * u + 1}" y="1" width="${2 * u - 2}" height="${u - 2}" rx="2"/><rect class="rb-d${hot}" x="${x * u + 1}" y="${u + 1}" width="${2 * u - 2}" height="${u - 2}" rx="2"/>`; x += 2; }
    });
    return `<svg class="rb-t" viewBox="0 0 ${n * u} ${2 * u}" width="${n * u}" height="${2 * u}">${b}</svg>`;
  },
};
Labs.reg({
  id: 'recbuild', title: '看最後一步：遞迴自己長出來', subject: 'dm', lessons: ['dm-recur-gf'],
  desc: '把長度 n 的全部列出來，照最後一步分兩堆：一堆是長度 n−1 的接上一步，一堆是長度 n−2 的接上兩步',
  form: [
    { id: 'mode', label: '數什麼', type: 'select', value: 'str', options: [['str', '沒有連續兩個 0 的位元字串'], ['tile', '2 × n 用骨牌鋪滿']] },
    { id: 'n', label: '算到 n =', value: '5', size: 4 },
  ],
  presets: [
    { name: '沒有連續兩個 0', v: { mode: 'str', n: '5' } },
    { name: '2 × n 骨牌', v: { mode: 'tile', n: '5' } },
  ],
  build(v) {
    const str = v.mode !== 'tile', N = parseInt(v.n, 10); if (!(N >= 3 && N <= 7)) throw new Error('n 要 3～7');
    const L = str ? RB.str : RB.tile, a = k => L(k).length, F = [], seq = [], sb = k => String(k).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join(''), u = str ? '個' : '種';
    const base = str ? [1, 2] : [1, 2];
    F.push({ str, n: 0, A: [], B: [], seq: [], note: str ? '長度 n 的位元字串，不能有連續兩個 0。從小的開始全部列出來。' : '2 × n 的長條用 1 × 2 骨牌鋪滿。從小的開始全部列出來。', tag: '開始' });
    for (let n = 1; n <= N; n++) {
      const all = L(n); seq.push(all.length);
      if (base.includes(n)) {
        F.push({ str, n, A: all.map(s => [s, 0]), B: [], seq: seq.slice(), tag: `${str ? 'a' : 't'}${sb(n)} = ${all.length}`,
          note: `n = ${n}：直接數，${all.length} ${u}。這是初始值。` });
        continue;
      }
      const A = all.filter(s => s.endsWith(str ? '1' : 'V')), B = all.filter(s => s.endsWith(str ? '0' : 'H'));
      const nm = str ? 'a' : 't';
      F.push({ str, n, A: A.map(s => [s, str ? 1 : 1]), B: B.map(s => [s, str ? 2 : 1]), seq: seq.slice(), split: true, tag: `${nm}${sb(n)} = ${A.length} + ${B.length}`,
        note: str ? `n = ${n}：最後是 1 的有 ${A.length} 個，把 1 拿掉就是長度 ${n - 1} 的全部（a${sb(n - 1)} = ${a(n - 1)}）。最後是 0 的有 ${B.length} 個，倒數第二位一定是 1，拿掉「10」就是長度 ${n - 2} 的全部（a${sb(n - 2)} = ${a(n - 2)}）。`
          : `n = ${n}：最右邊是一張直的有 ${A.length} 種，拿掉它剩 2 × ${n - 1}（t${sb(n - 1)} = ${a(n - 1)}）。最右邊是兩張橫的有 ${B.length} 種，拿掉剩 2 × ${n - 2}（t${sb(n - 2)} = ${a(n - 2)}）。` });
    }
    const nm = str ? 'a' : 't';
    F.push({ ...F[F.length - 1], done: true, tag: `${nm}${sb(N)} = ${seq[N - 1]}`,
      note: `每一次都是「小一號 + 小兩號」：${nm}ₙ = ${nm}ₙ₋₁ + ${nm}ₙ₋₂，初始值 ${nm}₁ = ${seq[0]}、${nm}₂ = ${seq[1]}。數列：${seq.join('、')}。` });
    F.forEach(x => x.all = seq);
    return F;
  },
  render(f, st) {
    const chip = ([s, k]) => f.str
      ? `<span class="rb-c">${k ? `${s.slice(0, s.length - k)}<b class="rb-hot">${s.slice(-k)}</b>` : s}</span>`
      : `<span class="rb-c">${RB.svgTile(s, k)}</span>`;
    const g = (title, xs) => `<div class="rb-g"><div class="rb-h">${title}</div><div class="rb-l">${xs.length ? xs.map(chip).join('') : '<span class="rb-e">—</span>'}</div></div>`;
    const nm = f.str ? 'a' : 't';
    let body = '';
    if (f.n === 0) body = '<div class="rb-g"><p class="lm-cap">按播放</p></div>';
    else if (!f.split) body = g(`n = ${f.n}：全部 ${f.A.length} 個`, f.A);
    else body = g(f.str ? `最後是 1　→ 前面是長度 ${f.n - 1} 的（${f.A.length} 個）` : `最右一張直的　→ 前面是 2 × ${f.n - 1}（${f.A.length} 種）`, f.A)
      + g(f.str ? `最後是 0　→ 一定是「10」，前面是長度 ${f.n - 2} 的（${f.B.length} 個）` : `最右兩張橫的　→ 前面是 2 × ${f.n - 2}（${f.B.length} 種）`, f.B);
    const sb = k => String(k).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
    st.innerHTML = body + `<p class="lm-cap">${(f.all || f.seq).map((x, i) => `<span${i < f.seq.length ? '' : ' style="visibility:hidden"'}>${nm}${sb(i + 1)} = <b>${x}</b></span>`).join('　')}</p><p class="lm-cap">藍：最後一步</p>`;
  },
});

/* ============ 管線裡的例外（計組：co-pipeline#4） ============ */
const PX = {
  ST: ['IF', 'ID', 'EX', 'MEM', 'WB'],
  why: { IF: '取指令時頁面錯誤', ID: '未定義的指令', EX: 'add 溢位', MEM: '存取記憶體出錯' },
  parse(s) {
    const m = String(s).trim().toUpperCase().match(/^I([1-5])\s*@?\s*(IF|ID|EX|MEM)$/);
    if (!m) throw new Error(`「${s}」要寫成 I3 EX（第幾條、哪一級；WB 不會出例外）`);
    const i = +m[1], st = m[2]; return { i, st, c: i + PX.ST.indexOf(st) };
  },
};
Labs.reg({
  id: 'pexc', title: '管線裡的例外：誰做完、誰清掉', subject: 'co', lessons: ['co-pipeline'],
  desc: '精確例外：出事那條之前的做完，它和之後的全部清掉；EPC 存出事那條的位址。同一拍好幾個例外，先處理程式裡最早的那條',
  form: [
    { id: 'e1', label: '例外（第幾條 哪一級）', value: 'I3 EX', size: 8 },
    { id: 'e2', label: '同一拍的另一個（可以空白）', value: '', size: 8 },
  ],
  presets: [
    { name: '例題：I3 在 EX 溢位', kp: 'co-pipeline#4', v: { e1: 'I3 EX', e2: '' } },
    { name: '同一拍兩個：MEM 和 ID', v: { e1: 'I2 MEM', e2: 'I4 ID' } },
    { name: 'I5 取指令就出錯', v: { e1: 'I5 IF', e2: '' } },
  ],
  build(v) {
    const E = [PX.parse(v.e1)]; if (String(v.e2 || '').trim()) E.push(PX.parse(v.e2));
    if (E.length === 2 && E[0].c !== E[1].c) throw new Error(`兩個要在同一拍：I${E[0].i} ${E[0].st} 在第 ${E[0].c} 拍，I${E[1].i} ${E[1].st} 在第 ${E[1].c} 拍`);
    if (E.length === 2 && E[0].i === E[1].i) throw new Error('兩個要是不同條指令');
    const C = E[0].c, x = E.reduce((a, b) => (b.i < a.i ? b : a)), other = E.find(e => e !== x);
    const last = Math.max(C + 2, 5 - (x.i - 1) > 0 ? (x.i - 1) + 4 : C);   // 前面的指令要做到 WB
    const end = Math.max(last, C + 2);
    const F = [], at = (i, c) => c - i;   // 第 i 條在第 c 拍的級（0=IF），超出就沒有
    const cell = (i, c) => {
      const k = at(i, c); if (k < 0 || k > 4) return null;
      if (c < C) return { s: PX.ST[k] };
      if (i < x.i) return { s: PX.ST[k], ok: true };
      if (c === C) return { s: PX.ST[k], bad: E.some(e => e.i === i), fl: true };
      return null;
    };
    const hcell = (h, c) => { const k = c - (C + h); return k >= 0 && k <= 4 ? { s: PX.ST[k], h: true } : null; };
    const grid = c => {
      const rows = [];
      for (let i = 1; i <= 5; i++) rows.push({ nm: `I${i}`, cells: Array.from({ length: end }, (_, j) => (j + 1 <= c ? cell(i, j + 1) : null)) });
      if (c > C) for (let h = 1; h <= 2; h++) rows.push({ nm: `處理${h}`, cells: Array.from({ length: end }, (_, j) => (j + 1 <= c ? hcell(h, j + 1) : null)) });
      return rows;
    };
    F.push({ rows: grid(0), c: 0, end, note: `I1～I5 依序每拍進一條。第 ${C} 拍 I${E[0].i} 在 ${E[0].st}${E[1] ? `、I${E[1].i} 在 ${E[1].st}` : ''} 會出事。`, tag: '開始' });
    for (let c = 1; c <= end; c++) {
      let note;
      if (c < C) note = `第 ${c} 拍：${[1, 2, 3, 4, 5].filter(i => at(i, c) >= 0 && at(i, c) <= 4).map(i => `I${i} ${PX.ST[at(i, c)]}`).join('、')}。`;
      else if (c === C) {
        const where = [1, 2, 3, 4, 5].filter(i => at(i, c) >= 0 && at(i, c) <= 4).map(i => `I${i} 在 ${PX.ST[at(i, c)]}`).join('、');
        const done = [1, 2, 3, 4, 5].filter(i => i < x.i), fl = [1, 2, 3, 4, 5].filter(i => i >= x.i && at(i, c) >= 0);
        note = `第 ${c} 拍：${where}。I${x.i} 在 ${x.st} ${PX.why[x.st]}${other ? `；同一拍 I${other.i} 在 ${other.st} ${PX.why[other.st]}，但 I${x.i} 在程式裡比較早，先處理它` : ''}。`
          + `${done.length ? done.map(i => `I${i}`).join('、') + ` 在它前面，讓${done.length > 1 ? '它們' : '它'}做完；` : ''}${fl.map(i => `I${i}`).join('、')} 清掉（I${x.i} 自己也不能寫回）。EPC ← I${x.i} 的位址，PC 跳到作業系統的處理程式。`;
      } else {
        const fin = [1, 2, 3, 4, 5].filter(i => i < x.i && at(i, c) === 4);
        note = `第 ${c} 拍：處理程式的指令進管線。${fin.length ? `I${fin.join('、I')} 寫回，做完了。` : ''}`;
      }
      F.push({ rows: grid(c), c, end, C, note, tag: `第 ${c} 拍` });
    }
    F.push({ ...F[F.length - 1], done: true, tag: `EPC = I${x.i}`,
      note: `精確例外：${x.i > 1 ? Array.from({ length: x.i - 1 }, (_, k) => `I${k + 1}`).join('、') + ' 做完，' : ''}${Array.from({ length: 6 - x.i }, (_, k) => `I${x.i + k}`).join('、')} 像沒發生過。處理完可以從 EPC（I${x.i}）重新執行，或結束程式。${other ? `I${other.i} 的例外沒被處理：它被清掉了，重新執行到它時會再發生一次。` : ''}` });
    return F;
  },
  render(f, st) {
    const head = ['', ...Array.from({ length: f.end }, (_, j) => j + 1)];
    const rows = f.rows.map(r => [r.nm, ...r.cells.map(c => (c ? `<span class="${c.bad ? 'px-bad' : c.fl ? 'px-fl' : c.h ? 'px-h' : ''}">${c.s}</span>` : ''))]);
    st.innerHTML = '<div class="sb-tbl px-tbl">' + htmlTable(rows, { head, cls: (i, j) => (j === f.c && f.c > 0 && !f.done ? 'cur' : '') }) + '</div>'
      + `<p class="lm-cap">藍：這一拍　紅：出事　劃掉：清掉　綠：處理程式</p>`;
  },
});

/* ============ 內積與夾角（線代：la-ortho#1） ============ */
const DT = {
  vec(s) {
    const a = String(s).trim().replace(/[()]/g, '').split(/[\s,，]+/).filter(Boolean).map(Number);
    if (a.length !== 2 || a.some(x => !Number.isFinite(x))) throw new Error('向量寫成 2,1');
    if (a.every(x => x === 0)) throw new Error('不要零向量');
    if (a.some(x => Math.abs(x) > 9)) throw new Error('分量在 −9～9 之間');
    return a;
  },
  f: x => (Math.abs(x) < 1e-9 ? '0' : LM.fmt(x, 2)).replace('-', '−'),
  v: a => `(${a.map(x => DT.f(x)).join(', ')})`,
};
Labs.reg({
  id: 'dot', title: '內積：同方向多少、垂直就是 0', subject: 'la', lessons: ['la-ortho'],
  desc: 'u·v = |u||v|cosθ：v 在 u 方向的影子長，再乘 |u|。銳角是正、垂直是 0、鈍角是負；影子不會比 v 長，這就是 Cauchy–Schwarz',
  form: [{ id: 'u', label: 'u', value: '2,1', size: 6 }, { id: 'v', label: 'v', value: '-1,2', size: 6 }],
  presets: [
    { name: '圖上的：垂直', v: { u: '2,1', v: '-1,2' } },
    { name: '銳角', v: { u: '3,1', v: '1,2' } },
    { name: '鈍角', v: { u: '2,1', v: '-2,1' } },
    { name: '平行：等號成立', v: { u: '1,2', v: '2,4' } },
  ],
  build(v) {
    const u = DT.vec(v.u), v0 = DT.vec(v.v), f = DT.f, F = [];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = a => Math.hypot(a[0], a[1]);
    const lu = len(u), lv = len(v0), d = dot(u, v0), c = Math.max(-1, Math.min(1, d / (lu * lv))), th = Math.acos(c) * 180 / Math.PI;
    const lim = Math.ceil(Math.max(lu, lv) * 1.15), base = { u, lu, lv, lim };
    const pf = x => (x < 0 ? `(${f(x)})` : f(x));
    const sign = (x, cc) => (Math.abs(x) < 1e-9 ? '是 0：垂直' : Math.abs(Math.abs(cc) - 1) < 1e-9 ? (x > 0 ? '是正的：同方向' : '是負的：反方向') : x > 0 ? '是正的：銳角' : '是負的：鈍角');
    const kind = (x, k) => (k === 0 ? '同方向' : k === 6 ? '反方向' : Math.abs(x) < 1e-9 ? '垂直' : x > 0 ? '銳角，正的' : '鈍角，負的');
    F.push({ ...base, v: v0, show: 0, tag: '開始', note: `u = ${DT.v(u)}，v = ${DT.v(v0)}。先照公式算，再把 v 轉一圈看內積怎麼變。` });
    F.push({ ...base, v: v0, show: 1, tag: `u·v = ${f(d)}`, note: `內積：對應的分量相乘再加起來。u·v = ${pf(u[0])}×${pf(v0[0])} + ${pf(u[1])}×${pf(v0[1])} = ${f(d)}。` });
    F.push({ ...base, v: v0, show: 2, tag: '長度', note: `長度：|u| = √(${pf(u[0])}² + ${pf(u[1])}²) = ${f(lu)}，|v| = √(${pf(v0[0])}² + ${pf(v0[1])}²) = ${f(lv)}。` });
    F.push({ ...base, v: v0, show: 3, tag: `θ ≈ ${f(th)}°`, note: `夾角：cosθ = u·v ÷ (|u||v|) = ${f(d)} ÷ ${f(lu * lv)} = ${f(c)}，θ ≈ ${f(th)}°。內積${sign(d, c)}。` });
    const sh = d / lu, eq = Math.abs(Math.abs(c) - 1) < 1e-9;
    F.push({ ...base, v: v0, show: 4, tag: `影子 ${f(sh)}`, note: `影子：v 在 u 方向的影子（藍色粗線）長 u·v ÷ |u| = ${f(sh)}${sh < -1e-9 ? '，負號表示落在 u 的反方向' : ''}。影子不會比 v 長：|${f(sh)}| ≤ ${f(lv)}，兩邊乘 |u| 就是 Cauchy–Schwarz：|u·v| ≤ |u||v|${eq ? '。這裡剛好相等：u、v 平行' : ''}。` });
    const a0 = Math.atan2(u[1], u[0]);
    for (let k = 0; k <= 6; k++) {
      const a = a0 + k * Math.PI / 6, vv = [lv * Math.cos(a), lv * Math.sin(a)], cc = Math.cos(k * Math.PI / 6), dd = lu * lv * cc;
      F.push({ ...base, v: vv, show: 4, turn: k * 30, tag: `${k * 30}°：${f(dd)}`,
        note: `v 長度不變，轉到跟 u 夾 ${k * 30}°：u·v = |u||v|cos${k * 30}° = ${f(dd)}，${kind(dd, k)}。${k === 0 ? '同方向最大，等於 |u||v|。' : k === 6 ? '反方向最小，等於 −|u||v|。' : ''}` });
    }
    F.push({ ...base, v: v0, show: 4, done: true, tag: `u·v = ${f(d)}`, note: `內積就是「影子長 × |u|」：夾角小於 90° 是正，剛好 90° 是 0（正交），大於 90° 是負；最大是 |u||v|、最小是 −|u||v|。` });
    return F;
  },
  // 轉一圈那幾步：v 從上一步的方向轉到這一步（0.6 秒），影子和 u·v 跟著連續變，不是一格一格跳
  render(f, st) {
    const A = st._dt || (st._dt = {}), p = A.f, me = Labs.get('dot'); cancelAnimationFrame(A.raf); A.f = f;
    const same = p && p.u === f.u && p.show >= 4 && f.show >= 4 && (p.v[0] !== f.v[0] || p.v[1] !== f.v[1]);
    if (!same || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return me.paint(f, st);
    const a0 = Math.atan2(p.v[1], p.v[0]), l0 = Math.hypot(...p.v), l1 = Math.hypot(...f.v);
    let da = Math.atan2(f.v[1], f.v[0]) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const t0 = performance.now(), ez = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const tick = now => { const u = Math.min(1, (now - t0) / 600), e = ez(u), a = a0 + da * e, l = l0 + (l1 - l0) * e; me.paint(u < 1 ? Object.assign({}, f, { v: [l * Math.cos(a), l * Math.sin(a)] }) : f, st); if (u < 1) A.raf = requestAnimationFrame(tick); };
    tick(t0);
  },
  paint(f, st) {
    const S = 260, P = 18, sc = (S - 2 * P) / (2 * f.lim), X = x => P + (x + f.lim) * sc, Y = y => P + (f.lim - y) * sc;
    let b = '<defs>' + ['u', 'v'].map(k => `<marker id="dt-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="dt-m${k}"/></marker>`).join('') + '</defs>';
    if (f.lim <= 8) for (let i = -f.lim; i <= f.lim; i++) b += `<line class="dt-g" x1="${X(i)}" y1="${Y(-f.lim)}" x2="${X(i)}" y2="${Y(f.lim)}"/><line class="dt-g" x1="${X(-f.lim)}" y1="${Y(i)}" x2="${X(f.lim)}" y2="${Y(i)}"/>`;
    b += `<line class="dt-ax" x1="${X(-f.lim)}" y1="${Y(0)}" x2="${X(f.lim)}" y2="${Y(0)}"/><line class="dt-ax" x1="${X(0)}" y1="${Y(-f.lim)}" x2="${X(0)}" y2="${Y(f.lim)}"/>`;
    const u = f.u, v = f.v, t = (u[0] * v[0] + u[1] * v[1]) / (f.lu * f.lu), p = [u[0] * t, u[1] * t];
    if (f.show >= 4) {
      const k = f.lim * 1.5 / f.lu;
      b += `<line class="dt-ln" x1="${X(-u[0] * k)}" y1="${Y(-u[1] * k)}" x2="${X(u[0] * k)}" y2="${Y(u[1] * k)}"/>`;
      b += `<line class="dt-drop" x1="${X(v[0])}" y1="${Y(v[1])}" x2="${X(p[0])}" y2="${Y(p[1])}"/>`;
      b += `<line class="dt-sh" x1="${X(0)}" y1="${Y(0)}" x2="${X(p[0])}" y2="${Y(p[1])}"/>`;
    }
    if (f.show >= 3) {
      const r = 22, a1 = Math.atan2(u[1], u[0]), a2 = Math.atan2(v[1], v[0]);
      let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const ex = X(0) + r * Math.cos(a1 + da), ey = Y(0) - r * Math.sin(a1 + da);
      if (Math.abs(da) > 1e-6) b += `<path class="dt-arc" d="M${X(0) + r * Math.cos(a1)},${Y(0) - r * Math.sin(a1)} A${r},${r} 0 0 ${da > 0 ? 0 : 1} ${ex},${ey}"/>`;
    }
    b += `<line class="dt-u" x1="${X(0)}" y1="${Y(0)}" x2="${X(u[0])}" y2="${Y(u[1])}" marker-end="url(#dt-u)"/>`;
    b += `<line class="dt-v" x1="${X(0)}" y1="${Y(0)}" x2="${X(v[0])}" y2="${Y(v[1])}" marker-end="url(#dt-v)"/>`;
    const lab = (a, s, cls) => { const L = Math.hypot(a[0], a[1]) || 1; return LM.text(X(a[0]) + a[0] / L * 13, Y(a[1]) - a[1] / L * 13 + 4, s, cls); };
    b += lab(u, 'u', 'dt-tu') + lab(v, 'v', 'dt-tv');
    const d = u[0] * v[0] + u[1] * v[1];
    st.innerHTML = LM.W(S, S, b, 'dt')
      + `<p class="lm-cap">u·v = <b>${DT.f(d)}</b>　|u||v| = <b>${DT.f(f.lu * f.lv)}</b>${f.turn != null ? `　夾角 <b>${f.turn}°</b>` : ''}</p>`
      + `<p class="lm-cap">黑：u　藍：v　藍粗線：v 在 u 方向的影子</p>`;
  },
});

/* ============ 對角線論證（離散：dm-logic#5） ============ */
const DG = {
  sb: n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join(''),
  flip: (d, set) => (set ? 1 - d : d >= 8 ? 1 : d + 1),   // 新位數只用 1～8：不會造出 0.999… 或 0.000… 這種一個數兩種寫法
};
Labs.reg({
  id: 'diag', title: '對角線論證：列表一定漏掉一個', subject: 'dm', lessons: ['dm-logic'],
  desc: '不管怎麼排，把對角線上每一格都改掉，造出來的新東西跟第 i 個在第 i 格不一樣，所以不在列表裡',
  form: [
    { id: 'mode', label: '列的是什麼', type: 'select', value: 'real', options: [['real', '0 到 1 的實數（小數位）'], ['set', '正整數的子集（第 j 格 1＝j 在裡面）']] },
    { id: 'rows', label: '列表（一列一個，換行分開）', type: 'area', rows: 5, value: '5141\n3333\n7182\n0590' },
  ],
  presets: [
    { name: '圖上的小數', v: { mode: 'real', rows: '5141\n3333\n7182\n0590' } },
    { name: '子集：P(ℕ) 不可數', v: { mode: 'set', rows: '10101\n11111\n00000\n01010\n10011' } },
  ],
  build(v) {
    const set = v.mode === 'set', R = String(v.rows).trim().split(/\n+/).map(s => s.replace(/\s/g, '').replace(/^0\./, ''));
    const k = R.length;
    if (k < 3 || k > 7) throw new Error('列 3～7 個');
    R.forEach((s, i) => {
      if (!(set ? /^[01]+$/ : /^\d+$/).test(s)) throw new Error(`第 ${i + 1} 列只能有${set ? ' 0、1' : '數字'}`);
      if (s.length < k) throw new Error(`第 ${i + 1} 列至少要 ${k} 格（有 ${k} 列）`);
    });
    const D = R.map(s => [...s.slice(0, k)].map(Number)), F = [], x = [];
    F.push({ D, set, k, x: [], i: -1, note: set ? `假設正整數的子集可以排成一列：S₁, S₂, …。第 j 格是 1 表示 j 在這個子集裡。` : `假設 0 到 1 的實數可以排成一列：r₁, r₂, …（每一列是一個數，從小數點後第 1 位開始寫）。`, tag: '假設排得完' });
    for (let i = 0; i < k; i++) {
      const d = D[i][i], nd = DG.flip(d, set); x.push(nd);
      F.push({ D, set, k, x: x.slice(), i, note: set ? `看 S${DG.sb(i + 1)} 的第 ${i + 1} 格：${d}（${i + 1} ${d ? '在' : '不在'} S${DG.sb(i + 1)} 裡）。D 的第 ${i + 1} 格故意相反：${nd}。` : `看 r${DG.sb(i + 1)} 的第 ${i + 1} 位：${d}。x 的第 ${i + 1} 位故意不一樣：${nd}${d >= 8 ? `（${d} 改成 1：新數只用 1～8，避開 0.999… = 1 這種同一個數兩種寫法）` : '（加 1）'}。`, tag: `第 ${i + 1} 格` });
    }
    F.push({ D, set, k, x, i: -1, cmp: true, note: set ? `造好了 D = {j : j 不在 Sⱼ 裡}。它跟 S₁ 在第 1 格不同、跟 S₂ 在第 2 格不同……跟每一個都不一樣，所以不在列表裡。` : `造好了 x = 0.${x.join('')}…。它跟 r₁ 在第 1 位不同、跟 r₂ 在第 2 位不同……跟每一個都不一樣，所以不在列表裡。`, tag: `${set ? 'D' : 'x'} 不在列表` });
    F.push({ D, set, k, x, i: -1, cmp: true, done: true, tag: '矛盾', note: `不管怎麼排，都能造出一個漏掉的${set ? '子集' : '數'}：「排得完」是錯的，${set ? 'P(ℕ) ' : '0 到 1 的實數'}不可數。` });
    return F;
  },
  render(f, st) {
    const nm = f.set ? 'S' : 'r', X = f.set ? 'D' : 'x', sb = DG.sb;
    const head = ['', ...Array.from({ length: f.k }, (_, j) => j + 1), '…'];
    const rows = f.D.map((r, i) => [`${nm}${sb(i + 1)}`, ...r.map(String), '…']);
    rows.push([`<b>${X}</b>`, ...Array.from({ length: f.k }, (_, j) => (j < f.x.length ? `<b>${f.x[j]}</b>` : '')), '…']);
    const cls = (i, j) => {
      if (j < 1 || j > f.k) return '';
      const c = j - 1;
      if (i < f.k) return i === c ? (i === f.i ? 'cur' : f.cmp || i < f.x.length ? 'dg-dia' : 'dg-dia0') : '';
      return c < f.x.length ? (c === f.i ? 'cur' : 'dg-new') : '';
    };
    st.innerHTML = '<div class="sb-tbl dg-tbl">' + htmlTable(rows, { head, cls }) + '</div>'
      + `<p class="lm-cap">框：對角線　藍：這一格　綠：造出來的 ${X}${f.cmp ? `　${X} 跟 ${nm}ᵢ 在第 i 格一定不同` : ''}</p>`;
  },
});

/* ============ 換參考機器：算術平均會翻盤、幾何平均不會（計組：co-perf#2） ============ */
const MS = {
  am: a => a.reduce((s, x) => s + x, 0) / a.length,
  gm: a => Math.exp(a.reduce((s, x) => s + Math.log(x), 0) / a.length),
  f: x => LM.fmt(x, 3),
};
Labs.reg({
  id: 'means', title: 'SPEC ratio：換參考機器會不會翻盤', subject: 'co', lessons: ['co-perf'],
  desc: 'SPEC ratio＝參考機器時間 ÷ 受測機器時間。用算術平均合起來，換一台參考機器，誰快可能翻過來；幾何平均的比值永遠一樣',
  form: [
    { id: 'a', label: '機器 A 各程式的時間（秒）', value: '1 1000', size: 14 },
    { id: 'b', label: '機器 B 各程式的時間（秒）', value: '10 100', size: 14 },
  ],
  presets: [
    { name: '會翻盤的例子', v: { a: '1 1000', b: '10 100' } },
    { name: '例題：參考機器和 X', kp: 'co-perf#2', v: { a: '10 100', b: '5 25' } },
    { name: '三個程式', v: { a: '2 40 9', b: '4 10 12' } },
  ],
  build(v) {
    const num = s => String(s).trim().split(/[\s,，]+/).filter(Boolean).map(Number);
    const A = num(v.a), B = num(v.b), f = MS.f;
    if (A.length !== B.length || A.length < 2 || A.length > 5) throw new Error('兩台機器要有一樣多個程式（2～5 個）');
    if ([...A, ...B].some(x => !(x > 0))) throw new Error('時間要是正數');
    const F = [], n = A.length, P = A.map((_, i) => `P${i + 1}`);
    const side = (ref, refName) => {
      const ra = A.map((x, i) => ref[i] / x), rb = B.map((x, i) => ref[i] / x);
      return { refName, ra, rb, amA: MS.am(ra), amB: MS.am(rb), gmA: MS.gm(ra), gmB: MS.gm(rb) };
    };
    const base = { P, A, B };
    F.push({ ...base, step: 0, tag: '時間', note: `${n} 個程式在 A、B 上的時間。SPEC ratio＝參考機器的時間 ÷ 這台的時間，越大越快。` });
    const win = (x, y) => (Math.abs(x - y) < 1e-9 * Math.max(x, y) ? '一樣快' : x > y ? 'A 比較快' : 'B 比較快');
    const sA = side(A, 'A'), sB = side(B, 'B');
    for (const s of [sA, sB]) {
      F.push({ ...base, step: 1, s, tag: `參考 ${s.refName}`,
        note: `拿 ${s.refName} 當參考：A 的 ratio ${s.ra.map(f).join('、')}；B 的 ratio ${s.rb.map(f).join('、')}。算術平均 A ${f(s.amA)}、B ${f(s.amB)} → ${win(s.amA, s.amB)}；幾何平均 A ${f(s.gmA)}、B ${f(s.gmB)} → ${win(s.gmA, s.gmB)}。` });
    }
    const w1 = win(sA.amA, sA.amB), w2 = win(sB.amA, sB.amB), flip = w1 !== w2 && w1 !== '一樣快' && w2 !== '一樣快';
    const r1 = sA.amA / sA.amB, r2 = sB.amA / sB.amB, amSame = Math.abs(r1 - r2) < 1e-9 * Math.max(r1, r2), g1 = sA.gmA / sA.gmB, g2 = sB.gmA / sB.gmB, tA = A.reduce((s, x) => s + x, 0), tB = B.reduce((s, x) => s + x, 0);
    F.push({ ...base, step: 2, s: sB, s0: sA, done: true, tag: flip ? '算術平均翻盤' : w1 !== w2 ? '算術平均變了' : '沒有翻盤',
      note: `${flip ? '換了參考機器，算術平均說的誰快整個翻過來。' : w1 !== w2 ? `換了參考機器，算術平均的結論從「${w1}」變成「${w2}」。` : amSame ? '這組數字算術平均沒有翻盤，比值也剛好一樣。' : `這組數字算術平均沒有翻盤，但比值 A ÷ B 從 ${f(r1)} 變成 ${f(r2)}：跟著參考機器變。`}幾何平均的比值 A ÷ B：參考 A 時 ${f(g1)}、參考 B 時 ${f(g2)}，一樣：參考時間在比值裡約掉了。另外，總時間 A ${f(tA)} 秒、B ${f(tB)} 秒：在意實際跑多久，還是看總時間（算術平均）。` });
    return F;
  },
  render(f, st) {
    // ratio 兩欄從第一步就在（先空著）：到了算 ratio 那一步，表格不會變寬、整張往左挪
    const fm = MS.f, rows = f.P.map((p, i) => [p, fm(f.A[i]), fm(f.B[i]), ...(f.step ? [fm(f.s.ra[i]), fm(f.s.rb[i])] : ['', ''])]);
    const head = ['程式', 'A 秒', 'B 秒', 'A ratio', 'B ratio'];
    if (f.step) {
      rows.push(['算術', '', '', fm(f.s.amA), fm(f.s.amB)]);
      rows.push(['幾何', '', '', fm(f.s.gmA), fm(f.s.gmB)]);
    }
    const n = f.P.length, cls = (i, j) => {
      if (!f.step || j < 3) return '';
      const am = i === n, gm = i === n + 1; if (!am && !gm) return '';
      const x = am ? f.s.amA : f.s.gmA, y = am ? f.s.amB : f.s.gmB;
      return Math.abs(x - y) < 1e-9 * Math.max(x, y) ? '' : ((j === 3) === (x > y) ? (gm ? 'ms-g' : 'cur') : '');
    };
    st.innerHTML = '<div class="sb-tbl">' + htmlTable(rows, { head, cls }) + '</div>'
      + (f.step ? `<p class="lm-cap">參考機器：<b>${f.s.refName}</b>　藍：算術平均說它快　綠：幾何平均說它快</p>` : '<p class="lm-cap">按播放：先拿 A 當參考，再換 B</p>');
  },
});

/* ============ Cramer 法則（線代：la-det#3） ============ */
const CR = {
  det(M) {
    const n = M.length; if (n === 1) return M[0][0]; if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    return M[0].reduce((s, a, j) => s + (j % 2 ? -1 : 1) * a * CR.det(M.slice(1).map(r => r.filter((_, k) => k !== j))), 0);
  },
  gcd: (a, b) => (b ? CR.gcd(b, a % b) : Math.abs(a)),
  frac(p, q) { if (q < 0) { p = -p; q = -q; } const g = CR.gcd(Math.abs(p), q) || 1; p /= g; q /= g; return (q === 1 ? String(p) : `${p}/${q}`).replace(/-/g, '−'); },
  n: x => String(x).replace(/-/g, '−'),
};
Labs.reg({
  id: 'cramer', title: 'Cramer 法則：換掉一行，除以 det A', subject: 'la', lessons: ['la-det'],
  desc: 'x_i = det A_i ÷ det A，A_i 是把 A 的第 i 行換成 b。det A = 0 就不能用',
  form: [
    { id: 'a', label: 'A（每一列換一行輸入，數字用空白隔開）', type: 'area', rows: 3, value: '2 1\n1 3' },
    { id: 'b', label: 'b', value: '5 10', size: 10 },
  ],
  presets: [
    { name: '剛剛的選擇：2x + y = 5、x + 3y = 10', v: { a: '2 1\n1 3', b: '5 10' } },
    { name: '3 × 3', v: { a: '1 2 1\n0 1 2\n1 0 1', b: '8 8 4' } },
    { name: '答案是分數', v: { a: '3 2\n1 4', b: '1 3' } },
    { name: 'det A = 0：不能用', v: { a: '1 2\n2 4', b: '3 6' } },
  ],
  build(v) {
    const A = String(v.a).trim().split(/\n|;/).map(r => r.trim().split(/[\s,，]+/).map(Number)), b = String(v.b).trim().split(/[\s,，]+/).map(Number), n = A.length;
    if (n < 2 || n > 3 || A.some(r => r.length !== n)) throw new Error('A 要是 2 × 2 或 3 × 3');
    if (b.length !== n) throw new Error(`b 要有 ${n} 個數`);
    if ([...A.flat(), ...b].some(x => !Number.isInteger(x) || Math.abs(x) > 99)) throw new Error('只用 −99～99 的整數');
    const d = CR.det(A), F = [], N = CR.n, xs = [], vars = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const Pn = x => (x < 0 ? `(${N(x)})` : N(x)), minor = (M, j) => M.slice(1).map(r => r.filter((_, k) => k !== j));
    const how = M => (n === 2 ? `${Pn(M[0][0])}·${Pn(M[1][1])} − ${Pn(M[0][1])}·${Pn(M[1][0])} = ${N(CR.det(M))}` : `${[0, 1, 2].map(j => `${j ? (j === 1 ? ' − ' : ' + ') : ''}${Pn(M[0][j])}·${Pn(CR.det(minor(M, j)))}`).join('')} = ${N(CR.det(M))}（沿第 1 列展開）`);
    F.push({ A, b, n, col: -1, M: A, xs: [], note: `解 Ax = b，${n} 個未知數 ${vars.join('、')}。先算 det A。`, tag: '開始' });
    F.push({ A, b, n, col: -1, M: A, xs: [], d, note: `det A = ${how(A)}。${d === 0 ? 'det A = 0：Cramer 不能用（不是無解就是無限多解）。' : '不是 0，可以用 Cramer。'}`, tag: `det A = ${N(d)}` });
    if (d === 0) { F[1].done = true; return F; }
    for (let i = 0; i < n; i++) {
      const M = A.map((r, k) => r.map((a, j) => (j === i ? b[k] : a))), di = CR.det(M); xs.push(CR.frac(di, d));
      F.push({ A, b, n, col: i, M, d, xs: xs.slice(), note: `${vars[i]} 是第 ${i + 1} 個未知數：把第 ${i + 1} 行換成 b，det A${'₁₂₃'[i]} = ${how(M)}。${vars[i]} = ${N(di)} ÷ ${Pn(d)} = ${xs[i]}。`, tag: `${vars[i]} = ${xs[i]}` });
    }
    F.push({ A, b, n, col: -1, M: A, d, xs, done: true, tag: xs.join('、'), note: `答案 ${vars.map((s, i) => `${s} = ${xs[i]}`).join('，')}。要算 ${n + 1} 個行列式：只適合小方程組，大的用消去法。` });
    return F;
  },
  render(f, st) {
    const N = CR.n, vars = f.n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const mat = f.M.map((r, k) => [...r.map(N), `<span class="cr-b">${N(f.b[k])}</span>`]);
    const name = `A${'₁₂₃'[f.col] || ''}`;
    st.innerHTML = `<div class="cr-row"><div class="sb-tbl cr-m">${htmlTable(mat, { head: [...vars.map((s, j) => (j === f.col ? `${s} ← b` : s)), 'b'], cls: (i, j) => (j === f.col ? 'cur' : j === f.n ? 'cr-bc' : '') })}</div></div>`
      + `<p class="lm-cap">${f.col >= 0 ? `這是 ${name}　` : ''}${f.d != null ? `det A = <b>${N(f.d)}</b>` : ''}${f.xs.length ? '　' + f.xs.map((x, i) => `${vars[i]} = <b>${x}</b>`).join('　') : ''}</p>`
      + `<p class="lm-cap">藍：換成 b 的那一行　最右邊是 b</p>`;
  },
});

/* ============ ROB：亂序執行、照順序提交（計組：co-ilp#4） ============ */
const ROBL = {
  LAT: { ld: 3, add: 1, sub: 1, mul: 4, div: 8, beq: 1, bne: 1 },
  parse(code) {
    const L = String(code).split(/\n|;/).map(s => s.trim()).filter(Boolean);
    if (!L.length || L.length > 7) throw new Error('寫 1～7 條指令');
    return L.map((t, i) => {
      let flag = '';
      if (/[*!]$/.test(t)) { flag = t.slice(-1); t = t.slice(0, -1).trim(); }
      const w = t.replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean), op = w[0].toLowerCase(), regs = w.slice(1).filter(x => /^r\d+$/i.test(x)).map(x => x.toLowerCase());
      if (!(op in ROBL.LAT)) throw new Error(`第 ${i + 1} 條：只認得 ${Object.keys(ROBL.LAT).join('、')}`);
      const br = op === 'beq' || op === 'bne';
      if (flag === '!' && !br) throw new Error(`第 ${i + 1} 條：「!」（猜錯）只能放在分支後面`);
      if (br ? regs.length !== 2 : op === 'ld' ? regs.length !== 2 : regs.length !== 3) throw new Error(`第 ${i + 1} 條格式不對，例如 add r3,r4,r5、ld r1,0(r2) *、beq r1,r0 !（* 會出例外、! 是猜錯的分支，可省略）`);
      return { txt: t, op, d: br ? null : regs[0], s: br ? regs : regs.slice(1), lat: ROBL.LAT[op], flt: flag === '*', mis: flag === '!' };
    });
  },
  nm: i => `I${i + 1}`,
};
Labs.reg({
  id: 'rob', title: 'ROB：亂序執行、照順序提交', subject: 'co', lessons: ['co-ilp'],
  desc: '指令一算完就把結果放進 ROB，但只能從 ROB 最前面一條一條提交。例外和猜錯都等到最前面才處理',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['rob', '有 ROB'], ['none', '沒有 ROB（算完直接寫暫存器）']], value: 'rob' },
    { id: 'code', label: '指令（* = 會出例外，! = 猜錯的分支）', type: 'area', rows: 5, value: 'ld r1,0(r2)\nadd r3,r4,r5\nmul r6,r1,r3\nsub r7,r4,r5' },
  ],
  presets: [
    { name: '算完了還要排隊', v: { mode: 'rob', code: 'ld r1,0(r2)\nadd r3,r4,r5\nmul r6,r1,r3\nsub r7,r4,r5' } },
    { name: '例題：沒有 ROB', kp: 'co-ilp#4', v: { mode: 'none', code: 'ld r1,0(r2) *\nadd r3,r4,r5' } },
    { name: '例題：有 ROB', kp: 'co-ilp#4', v: { mode: 'rob', code: 'ld r1,0(r2) *\nadd r3,r4,r5' } },
    { name: '剛剛的寫：分支猜錯', v: { mode: 'rob', code: 'ld r1,0(r2)\nbeq r1,r0 !\nadd r5,r6,r7\nmul r8,r5,r5' } },
  ],
  build(v) {
    const I = ROBL.parse(v.code), rob = v.mode !== 'none', n = I.length, S = I.map(() => ({})), F = [], nm = ROBL.nm;
    const reg = {}, snap = (c, ev, note, tag, extra = {}) => F.push({ I, rob, c, S: S.map(s => ({ ...s })), ev, reg: { ...reg }, note, tag, ...extra });
    snap(0, [], rob ? '每條指令先進 ROB 尾巴（發出）；算完，結果先寫進 ROB；只有 ROB 最前面那條算完了，才能提交（真的寫進暫存器檔）。' : '沒有 ROB：指令一算完就直接把結果寫進暫存器檔。', '開始');
    const prod = (i, r) => { for (let j = i - 1; j >= 0; j--) if (I[j].d === r && S[j].fl == null) return j; return -1; };
    let next = 0, stop = null;
    for (let c = 1; c <= 60 && !stop; c++) {
      const ev = [], say = [];
      if (rob) {
        const h = S.findIndex(s => s.is != null && s.cm == null && s.fl == null);
        if (h >= 0 && S[h].wr != null && S[h].wr < c) {
          if (I[h].flt) {
            S.forEach((s, j) => { if (j >= h && s.is != null) s.fl = c; }); ev.push(`${h}cm`);
            const kept = Object.keys(reg);
            stop = { kind: 'flt', h, note: `週期 ${c}：${nm(h)} 到了 ROB 最前面，這時才處理例外：${nm(h)} 和後面的全部丟掉。${kept.length ? `暫存器檔只有 ${nm(h)} 之前的結果（${kept.join('、')}），後面的一個都沒寫進去` : '暫存器檔一個都沒被改'}：例外是精確的。OS 處理完，從 ${nm(h)} 重新執行。` };
          } else {
            S[h].cm = c; ev.push(`${h}cm`); if (I[h].d) reg[I[h].d] = h;
            if (I[h].mis) {
              const gone = S.map((s, j) => j).filter(j => j > h && S[j].is != null); gone.forEach(j => { S[j].fl = c; });
              stop = { kind: 'mis', h, note: `週期 ${c}：分支 ${nm(h)} 到了 ROB 最前面，確定猜錯：提交 ${nm(h)}，${gone.length ? `ROB 裡它後面的 ${gone.map(nm).join('、')} 全部丟掉${gone.some(j => S[j].wr != null) ? `（${gone.filter(j => S[j].wr != null).map(nm).join('、')} 雖然算完了，但還沒提交）` : ''}，暫存器檔沒被弄髒。` : '它後面沒有別的指令要丟。'}接著從正確的位址重新取指令。` };
            } else say.push(`${nm(h)} 提交${I[h].d ? `（${I[h].d} 寫進暫存器檔）` : ''}`);
          }
        }
      }
      if (stop) { snap(c, ev, stop.note, stop.kind === 'flt' ? '例外：精確' : '猜錯：清掉', { done: true, stop }); break; }
      S.forEach((s, i) => {
        if (s.is == null || s.is >= c || s.st != null || s.fl != null) return;
        const wait = I[i].s.filter(r => { const p = prod(i, r); return p >= 0 && !(S[p].wr != null && S[p].wr < c); });
        if (!wait.length) s.st = c; else s.wt = wait;
      });
      S.forEach((s, i) => {
        if (s.st != null && s.wr == null && s.st + I[i].lat - 1 === c) {
          s.wr = c; ev.push(`${i}wr`);
          if (I[i].flt) say.push(`${nm(i)} 執行時出了例外${rob ? '：先記在 ROB 裡，等輪到它提交時再處理' : ''}`);
          else if (I[i].mis) say.push(`${nm(i)} 算出來：猜錯了${rob ? '。先記在 ROB 裡，等輪到它提交時再清' : ''}`);
          else if (rob) say.push(`${nm(i)} 算完，結果先放 ROB`);
          else {   // Tomasulo 的暫存器狀態表只認最後發出的那個寫者：後面已經有人要寫同一個暫存器，就不寫回（沒有 WAW）
            const yj = I[i].d ? S.findIndex((t, j) => j > i && t.is != null && t.fl == null && I[j].d === I[i].d) : -1;
            if (I[i].d && yj < 0) reg[I[i].d] = i;
            say.push(`${nm(i)} 算完，${!I[i].d ? '分支有結果' : yj < 0 ? `直接寫進 ${I[i].d}` : `但 ${I[i].d} 已經改由後面的 ${nm(yj)} 負責：結果只送給等它的指令，不寫暫存器檔`}`);
          }
        }
      });
      if (!rob) {
        const bad = S.findIndex((s, i) => s.wr === c && (I[i].flt || I[i].mis));
        if (bad >= 0) {
          const dirty = Object.keys(reg).filter(r => reg[r] > bad);
          stop = { kind: I[bad].flt ? 'flt' : 'mis', h: bad, dirty };
          const what = I[bad].flt ? `${nm(bad)} 出了例外` : `分支 ${nm(bad)} 發現猜錯`;
          snap(c, ev, `週期 ${c}：${what}。${dirty.length ? `可是後面的 ${dirty.map(r => `${nm(reg[r])} 已經把 ${r} 寫進暫存器檔`).join('、')}：${I[bad].flt ? `${nm(bad)} 沒做完、後面的卻做完了，例外不精確` : '寫錯的值已經改掉暫存器，收不回來'}。` : '後面的還沒寫回，這次運氣好；只要後面有比較快的指令，就會先寫掉暫存器。'}`, I[bad].flt ? '例外：不精確' : '猜錯：收不回', { done: true, stop });
          break;
        }
      }
      if (next < n) { S[next].is = c; ev.push(`${next}is`); say.unshift(`${nm(next)} 發出${rob ? '，進 ROB 尾巴' : ''}`); next++; }
      const waitNote = rob ? S.map((s, i) => i).filter(i => S[i].wr != null && S[i].wr < c && S[i].cm == null && S[i].fl == null && !I[i].flt && !I[i].mis && S.some((t, j) => j < i && t.is != null && t.cm == null && t.fl == null)) : [];
      if (waitNote.length && !F.some(f => f.waitNoted)) say.push(`${waitNote.map(nm).join('、')} 早就算完了，可是前面還有沒提交的，只能在 ROB 裡等`);
      const all = S.every(s => (rob ? s.cm != null : s.wr != null));
      if (ev.length || say.length) snap(c, ev, `週期 ${c}：${say.join('。')}。`, `週期 ${c}`, { waitNoted: waitNote.length > 0 && !F.some(f => f.waitNoted) });
      if (all) {
        const lag = rob ? S.map((s, i) => [i, s.cm - s.wr]).sort((a, b) => b[1] - a[1])[0] : null;
        snap(c, [], rob ? `全部提交，共 ${c} 週期。${lag && lag[1] > 1 ? `${nm(lag[0])} 在週期 ${S[lag[0]].wr} 就算完，等到週期 ${S[lag[0]].cm} 才提交：執行可以亂序，提交一定照順序。` : ''}` : `全部寫回，共 ${c} 週期。${S.every((s, i) => !i || s.wr >= S[i - 1].wr) ? '這次剛好照程式順序寫回；只要前面有比較慢的指令，後面的就會先寫掉暫存器。' : '寫回的順序跟程式順序不一樣：中途出事就收不回來。'}`, `共 ${c} 週期`, { done: true });
        break;
      }
    }
    return F;
  },
  render(f, st) {
    const ev = new Set(f.ev), nm = ROBL.nm, gone = i => f.S[i].fl != null;
    const rows = f.I.map((x, i) => {
      const s = f.S[i];
      const wr = s.wr != null ? (x.flt ? `${s.wr} 例外` : x.mis ? `${s.wr} 猜錯` : s.wr) : s.st != null ? '<span class="sb-run">…</span>' : s.wt && s.is != null ? `<span class="sb-w">等 ${s.wt.join('、')}</span>` : '';
      const r = [`<span class="sb-n">${i + 1}</span>${x.txt}`, s.is ?? '', wr];
      if (f.rob) r.push(gone(i) ? '丟掉' : s.cm ?? (s.wr != null && !x.flt ? '<span class="sb-w">等</span>' : ''));
      return r;
    });
    const K = ['', 'is', 'wr', 'cm'];
    const cls = (i, j) => {
      const s = f.S[i], x = f.I[i];
      if (gone(i) && !(j === 3 && ev.has(`${i}cm`))) return 'rb-x';
      if (j === 2 && s.wr != null && (x.flt || x.mis)) return 'flt';
      if (j && ev.has(`${i}${K[j]}`)) return j === 3 && f.stop && f.stop.kind === 'flt' ? 'flt' : 'cur';
      if (j === 3 && s.cm != null) return 'ok';
      return '';
    };
    const head = ['指令', '發出', f.rob ? '算完' : '算完＝寫回'].concat(f.rob ? ['提交'] : []);
    const inRob = f.rob ? f.I.map((x, i) => i).filter(i => f.S[i].is != null && f.S[i].cm == null && f.S[i].fl == null) : [];
    const chip = i => { const s = f.S[i], x = f.I[i]; const k = s.wr != null ? (x.flt || x.mis ? 'bad' : 'zz') : ''; return `<span class="mn-t ${k}" data-k="r${i}">${nm(i)}</span>`; };
    const regs = Object.keys(f.reg).sort((a, b) => +a.slice(1) - +b.slice(1));
    const dirty = new Set((f.stop && f.stop.dirty) || []);
    st.innerHTML = `<div class="sb-tbl">${htmlTable(rows, { head, cls })}</div>`
      + (f.rob ? `<div class="rb-line"><span class="mn-h">ROB　頭 →</span> ${inRob.length ? inRob.map(chip).join('') : '<span class="mn-e">空</span>'}</div>` : '')
      + `<div class="rb-line"><span class="mn-h">暫存器檔</span> ${regs.length ? regs.map(r => `<span class="mn-t ${dirty.has(r) ? 'bad' : 'ok'}" data-k="g${r}">${r} ← ${nm(f.reg[r])}</span>`).join('') : '<span class="mn-e">還沒有人寫</span>'}</div>`
      + `<p class="lm-cap">${f.rob ? '藍：這週期　橘：算完在等　綠：已寫進暫存器檔　紅：例外／猜錯　劃線：丟掉' : '藍：這週期　綠：已寫進暫存器檔　紅：例外／猜錯，和不該被改的暫存器'}</p>`;
  },
});

/* ============ 硬連結與軟連結（作業系統：os-storage#4） ============ */
const LKS = {
  parse(code) {
    const L = String(code).split(/\n|;/).map(s => s.trim()).filter(Boolean);
    if (!L.length || L.length > 10) throw new Error('寫 1～10 行指令');
    const nm = '([A-Za-z][\\w.]*)';
    return L.map((t, i) => {
      let m;
      if ((m = t.match(new RegExp(`^echo\\s+(\\S+)\\s*>\\s*${nm}$`)))) return { k: 'echo', x: m[1], a: m[2], t };
      if ((m = t.match(new RegExp(`^ln\\s+-s\\s+${nm}\\s+${nm}$`)))) return { k: 'sym', a: m[1], b: m[2], t };
      if ((m = t.match(new RegExp(`^ln\\s+${nm}\\s+${nm}$`)))) return { k: 'ln', a: m[1], b: m[2], t };
      if ((m = t.match(new RegExp(`^(rm|cat|open)\\s+${nm}$`)))) return { k: m[1], a: m[2], t };
      if ((m = t.match(new RegExp(`^mv\\s+${nm}\\s+${nm}$`)))) return { k: 'mv', a: m[1], b: m[2], t };
      if ((m = t.match(/^(read|close)\s+(\d+)$/))) return { k: m[1], fd: +m[2], t };
      throw new Error(`第 ${i + 1} 行看不懂。可以用：echo 甲 > f、ln f g、ln -s f h、rm f、mv f k、cat f、open f、read 3、close 3`);
    });
  },
};
Labs.reg({
  id: 'links', title: '硬連結與軟連結：名字、inode、路徑', subject: 'os', lessons: ['os-storage'],
  desc: '目錄只是「名字 → inode」的表。硬連結多一個名字指到同一個 inode；軟連結是另一個 inode，裡面只存路徑',
  form: [{ id: 'ops', label: '指令（一行一個）', type: 'area', rows: 6, value: 'echo 甲 > f\nln f g\nln -s f h\nrm f\ncat g\ncat h' }],
  presets: [
    { name: '剛剛的寫：ln、ln -s、rm', v: { ops: 'echo 甲 > f\nln f g\nln -s f h\nrm f\ncat g\ncat h' } },
    { name: '重建 f：軟連結又通了', v: { ops: 'echo 甲 > f\nln -s f h\nrm f\ncat h\necho 乙 > f\ncat h' } },
    { name: '刪掉還開著的檔案', v: { ops: 'echo 甲 > f\nopen f\nrm f\ncat f\nread 3\nclose 3' } },
    { name: '改名：硬連結不受影響', v: { ops: 'echo 甲 > f\nln f g\nln -s f h\nmv f k\ncat g\ncat h\ncat k' } },
  ],
  build(v) {
    const ops = LKS.parse(v.ops), dir = new Map(), ino = {}, fds = {}, F = [];
    let nextIno = 11, nextFd = 3;
    // 找不到回 null；軟連結繞成一圈（超過 8 層）回 -1
    const resolve = (name, d = 0) => { const i = dir.get(name); if (i == null) return null; if (d > 8) return -1; return ino[i].t === 'l' ? resolve(ino[i].c, d + 1) : i; };
    const dangling = () => [...dir].filter(([n, i]) => ino[i].t === 'l' && (resolve(n) == null || resolve(n) === -1)).map(([n]) => n);
    const free = i => { if (ino[i].n === 0 && ino[i].o === 0) { ino[i].freed = true; return true; } return false; };
    const snap = (op, note, hl, out) => F.push({ dir: [...dir], ino: JSON.parse(JSON.stringify(ino)), fds: { ...fds }, hl, out, op: op.t, note, dang: dangling(), tag: op.t });
    ops.forEach(op => {
      const stOf = () => new Map([...dir].filter(([, i]) => ino[i].t === 'l').map(([n]) => [n, resolve(n) == null ? 'gone' : resolve(n) === -1 ? 'loop' : 'ok']));
      const before = stOf(), hl = { n: new Set(), i: new Set() };
      let note, out = null;
      const miss = a => `${op.t}：目錄裡沒有 ${a}，什麼都沒做。`;
      if (op.k === 'echo') {
        let name = op.a, hops = [];
        while (dir.has(name) && ino[dir.get(name)].t === 'l' && hops.length < 8) { hops.push(name); name = ino[dir.get(name)].c; }
        const via = hops.length ? `${hops[0]} 是軟連結，照路徑找到「${name}」。` : '';
        if (dir.has(name)) { const i = dir.get(name); ino[i].c = op.x; hl.i.add(i); note = `${op.t}：${via}${name} → inode ${i}，內容改成「${op.x}」。`; }
        else { const i = nextIno++; ino[i] = { t: 'f', c: op.x, n: 1, o: 0 }; dir.set(name, i); hl.n.add(name); hl.i.add(i); note = `${op.t}：${via}建一個新的 inode ${i}，內容「${op.x}」；目錄多一項 ${name} → ${i}，連結數 1。`; }
      } else if (op.k === 'ln') {
        if (!dir.has(op.a)) note = miss(op.a);
        else if (dir.has(op.b)) note = `${op.t}：${op.b} 已經有了，什麼都沒做。`;
        else { const i = dir.get(op.a); dir.set(op.b, i); ino[i].n++; hl.n.add(op.b); hl.i.add(i); note = `${op.t}：目錄多一項 ${op.b}，指到同一個 inode ${i}。連結數 ${ino[i].n - 1} → ${ino[i].n}。內容沒有複製。`; }
      } else if (op.k === 'sym') {
        if (dir.has(op.b)) note = `${op.t}：${op.b} 已經有了，什麼都沒做。`;
        else {
          const i = nextIno++, tg = dir.get(op.a); ino[i] = { t: 'l', c: op.a, n: 1, o: 0 }; dir.set(op.b, i); hl.n.add(op.b); hl.i.add(i);
          note = `${op.t}：建一個新的 inode ${i}，種類是軟連結，裡面只存路徑「${op.a}」。${tg != null ? `inode ${tg} 的連結數不變（還是 ${ino[tg].n}）。` : `${op.a} 現在不存在也可以建。`}`;
        }
      } else if (op.k === 'rm') {
        if (!dir.has(op.a)) note = miss(op.a);
        else {
          const i = dir.get(op.a); dir.delete(op.a); ino[i].n--; hl.i.add(i);
          note = `${op.t}：只刪掉目錄裡 ${op.a} 這一項。inode ${i} 的連結數 ${ino[i].n + 1} → ${ino[i].n}`
            + (ino[i].n > 0 ? `，還不是 0，內容留著。` : free(i) ? `，也沒人開著：回收 inode ${i} 和它的資料區塊。` : `，但還有 ${ino[i].o} 個 fd 開著：先不回收，等關掉。`);
        }
      } else if (op.k === 'cat' || op.k === 'open') {
        const i0 = dir.get(op.a), i = resolve(op.a), sym = i0 != null && ino[i0].t === 'l';
        const path = sym ? `${op.a} 是軟連結，照裡面的路徑找「${ino[i0].c}」：` : '';
        if (i === -1) { out = { ok: false, t: `${op.t} → Too many levels of symbolic links` }; note = `${op.t}：${path}軟連結一個指一個繞成一圈，永遠找不到真的檔案。`; }
        else if (i == null) { out = { ok: false, t: `${op.t} → No such file` }; note = `${op.t}：${path}${sym ? '找不到，這是懸空連結。' : `目錄裡沒有 ${op.a}。`}`; }
        else if (op.k === 'cat') {
          const orig = sym ? ino[i0].orig : null;
          out = { ok: true, t: `${op.t} → ${ino[i].c}` };
          note = `${op.t}：${path}${sym ? '' : `${op.a} → `}inode ${i}，讀到「${ino[i].c}」。${orig != null && orig !== i ? `這是新建的 inode ${i}，不是當初那個 inode ${orig}：軟連結只認路徑。` : ''}`;
        } else { const fd = nextFd++; fds[fd] = i; ino[i].o++; hl.i.add(i); note = `${op.t}：拿到 fd ${fd}，直接指到 inode ${i}。inode ${i} 的開啟數 ${ino[i].o - 1} → ${ino[i].o}。`; }
      } else if (op.k === 'read' || op.k === 'close') {
        const i = fds[op.fd];
        if (i == null) note = `${op.t}：沒有 fd ${op.fd}。`;
        else if (op.k === 'read') { out = { ok: true, t: `${op.t} → ${ino[i].c}` }; note = `${op.t}：fd ${op.fd} 直接指到 inode ${i}，不用查名字，讀到「${ino[i].c}」。${ino[i].n === 0 ? '名字已經沒了，資料還在。' : ''}`; }
        else { delete fds[op.fd]; ino[i].o--; hl.i.add(i); note = `${op.t}：inode ${i} 的開啟數 ${ino[i].o + 1} → ${ino[i].o}。` + (free(i) ? '連結數也是 0：現在才回收它。' : ''); }
      } else if (op.k === 'mv') {
        if (!dir.has(op.a)) note = miss(op.a);
        else {
          const i = dir.get(op.a), j = dir.get(op.b);
          if (j === i) note = `${op.t}：${op.a} 和 ${op.b} 指到同一個 inode ${i}，什麼都不做。`;
          else {
            dir.delete(op.a); dir.set(op.b, i); hl.n.add(op.b);
            note = `${op.t}：目錄裡 ${op.a} 改名成 ${op.b}，inode ${i} 沒動，連結數還是 ${ino[i].n}。`;
            if (j != null) { ino[j].n--; hl.i.add(j); note += `原本的 ${op.b}（inode ${j}）被蓋掉：連結數 ${ino[j].n + 1} → ${ino[j].n}${ino[j].n > 0 ? '。' : free(j) ? `，回收 inode ${j}。` : '，但還有 fd 開著，先不回收。'}`; }
          }
        }
      }
      Object.values(ino).forEach((x, k) => { if (x.t === 'l' && x.orig === undefined) x.orig = resolve(x.c) ?? null; });
      const after = stOf(), ch = k => [...after].filter(([n, x]) => x === k && before.get(n) !== k).map(([n]) => n);
      const nd = ch('gone'), lp = ch('loop'), fixed = ch('ok').filter(n => before.has(n));
      if (nd.length) note += `${nd.join('、')} 存的路徑現在找不到了：懸空。`;
      if (lp.length) note += `${lp.join('、')} 現在繞成一圈，找不到真的檔案。`;
      if (fixed.length) note += `${fixed.join('、')} 存的路徑又找得到了。`;
      snap(op, note, hl, out);
    });
    F[F.length - 1].done = true;
    return F;
  },
  render(f, st) {
    const dang = new Set(f.dang);
    const drows = f.dir.map(([n, i]) => [n, f.ino[i].t === 'l' ? `${i}（軟）` : i]);
    const dcls = (r, j) => { const n = f.dir[r][0]; return dang.has(n) ? 'flt' : f.hl.n.has(n) ? 'cur' : ''; };
    const ids = Object.keys(f.ino).map(Number);
    const irows = ids.map(i => { const x = f.ino[i]; return [i, x.t === 'l' ? '軟連結' : '檔案', x.freed ? '回收' : x.t === 'l' ? `路徑 ${x.c}` : x.c, x.n, x.o]; });
    const icls = (r) => (f.ino[ids[r]].freed ? 'rb-x' : f.hl.i.has(ids[r]) ? 'cur' : '');
    const fd = Object.keys(f.fds);
    st.innerHTML = `<div class="lk-cols"><div><div class="mn-h">目錄</div><div class="sb-tbl">${drows.length ? htmlTable(drows, { head: ['名字', 'inode'], cls: dcls, rowk: r => 'd' + f.dir[r][0] }) : '<span class="mn-e">空</span>'}</div></div>`
      + `<div><div class="mn-h">inode</div><div class="sb-tbl">${htmlTable(irows, { head: ['#', '種類', '內容', '連結數', '開啟數'], cls: icls, rowk: r => 'i' + ids[r] })}</div></div></div>`
      + (fd.length ? `<div class="rb-line"><span class="mn-h">fd</span> ${fd.map(k => `<span class="mn-t">${k} → ${f.fds[k]}</span>`).join('')}</div>` : '')
      + (f.out ? `<div class="rb-line"><span class="mn-t ${f.out.ok ? 'ok' : 'bad'}">${f.out.t}</span></div>` : '')
      + `<p class="lm-cap">藍：這一步改到的　綠：讀到了　紅：懸空／找不到　劃線：已回收</p>`;
  },
});

/* ============ 發射槽：超純量、粗粒度、細粒度、SMT（計組：co-ilp#5） ============ */
const ISL = {
  MODES: [['one', '只跑 A（超純量）'], ['coarse', '粗粒度'], ['fine', '細粒度'], ['smt', 'SMT']],
  run(mode, A, B, w) {
    const T = Math.max(A.length, B.length), rows = [], say = [];
    let cur = 0, pri = 0;
    for (let t = 0; t < T; t++) {
      const a = A[t] || 0, b = B[t] || 0, av = [a, b], row = [];
      let s;
      if (mode === 'one') { for (let k = 0; k < Math.min(w, a); k++) row.push('A'); s = `只有 A：A 能發 ${a} 條，發 ${Math.min(w, a)} 條`; }
      else if (mode === 'fine') {
        let p = t % 2; const why = av[p] === 0 && av[1 - p] > 0 ? `輪到 ${'AB'[p]}，但它卡住，跳過換 ${'AB'[1 - p]}` : `輪到 ${'AB'[p]}`;
        if (av[p] === 0 && av[1 - p] > 0) p = 1 - p;
        for (let k = 0; k < Math.min(w, av[p]); k++) row.push('AB'[p]);
        s = `${why}：發 ${row.length} 條${av[1 - p] ? `，${'AB'[1 - p]} 能發的 ${av[1 - p]} 條這週期不能用` : ''}`;
      } else if (mode === 'coarse') {
        const nxt = [A[t + 1] || 0, B[t + 1] || 0];
        if (av[cur] === 0 && nxt[cur] === 0 && t + 1 < T && (av[1 - cur] || nxt[1 - cur])) { s = `${'AB'[cur]} 遇到長停頓，換成 ${'AB'[1 - cur]}：清空管線，這週期一條都不發`; cur = 1 - cur; }
        else if (av[cur] === 0 && !av[1 - cur] && nxt[cur] === 0) s = `兩個都卡住：換了也沒用，這週期空著`;
        else { for (let k = 0; k < Math.min(w, av[cur]); k++) row.push('AB'[cur]); s = av[cur] ? `繼續跑 ${'AB'[cur]}：發 ${row.length} 條` : `${'AB'[cur]} 短暫卡住，不值得換：這週期空著`; }
      } else {
        const first = pri, x = Math.min(w, av[first]), y = Math.min(w - x, av[1 - first]);
        for (let k = 0; k < x; k++) row.push('AB'[first]); for (let k = 0; k < y; k++) row.push('AB'[1 - first]);
        s = !x && !y ? '兩個都卡住：整排空著' : !x ? `輪到 ${'AB'[first]} 先發，但它卡住；${'AB'[1 - first]} 發 ${y} 條` : !y ? `${'AB'[first]} 發 ${x} 條${av[1 - first] ? '，槽滿了' : `，${'AB'[1 - first]} 卡住`}` : `${'AB'[first]} 先發 ${x} 條，${'AB'[1 - first]} 補 ${y} 條，共 ${x + y} 條`; pri = 1 - pri;
      }
      rows.push(row); say.push(s);
    }
    return { rows, say, used: rows.reduce((s, r) => s + r.length, 0), T };
  },
};
Labs.reg({
  id: 'slots', title: '發射槽：多執行緒怎麼填滿空格', subject: 'co', lessons: ['co-ilp'],
  desc: '每一列是一個週期、每一格是一個發射槽。比較只跑一個執行緒、粗粒度、細粒度、SMT 各浪費多少格',
  form: [
    { id: 'mode', label: '', type: 'select', options: ISL.MODES, value: 'smt' },
    { id: 'w', label: '每週期最多發幾條', type: 'number', value: 4, min: 1, max: 6 },
    { id: 'a', label: 'A 每週期能發幾條', value: '1 2 0 0 0 3 1 2', size: 18 },
    { id: 'b', label: 'B 每週期能發幾條', value: '3 1 2 2 1 0 3 1', size: 18 },
  ],
  presets: [
    { name: '剛剛的寫：細粒度', v: { mode: 'fine', w: 4, a: '1', b: '3' } },
    { name: '剛剛的寫：SMT', v: { mode: 'smt', w: 4, a: '1', b: '3' } },
    { name: '8 個週期：細粒度', v: { mode: 'fine', w: 4, a: '1 2 0 0 0 3 1 2', b: '3 1 2 2 1 0 3 1' } },
    { name: '8 個週期：粗粒度', v: { mode: 'coarse', w: 4, a: '1 2 0 0 0 3 1 2', b: '3 1 2 2 1 0 3 1' } },
  ],
  build(v) {
    const w = +v.w, P = s => String(s).trim().split(/[\s,，_]+/).map(Number);
    const A = P(v.a), B = P(v.b);
    if (!(w >= 1 && w <= 6)) throw new Error('每週期 1～6 條');
    if ([...A, ...B].some(x => !Number.isInteger(x) || x < 0 || x > 9)) throw new Error('每個數是 0～9 的整數');
    if (Math.max(A.length, B.length) > 10) throw new Error('最多 10 個週期');
    const R = ISL.run(v.mode, A, B, w), F = [], name = ISL.MODES.find(m => m[0] === v.mode)[1];
    const all = ISL.MODES.map(([k, l]) => [k, l, ISL.run(k, A, B, w).used]);
    const base = { A, B, w, T: R.T, mode: v.mode };
    F.push({ ...base, rows: [], t: -1, note: `${name}，每週期 ${w} 個發射槽。右邊兩欄是 A、B 這個週期各自最多能發幾條（受相依、cache miss 限制）。`, tag: name });
    R.rows.forEach((r, t) => F.push({ ...base, rows: R.rows.slice(0, t + 1), t, note: `週期 ${t + 1}：${R.say[t]}。`, tag: `週期 ${t + 1}` }));
    const cap = R.T * w, pct = n => Math.round((100 * n) / cap);
    F.push({ ...base, rows: R.rows, t: -1, all, done: true, tag: `${pct(R.used)}%`, note: `${name}：${cap} 個槽用了 ${R.used} 個（${pct(R.used)}%）。${v.mode === 'smt' ? 'SMT 同一週期能混著發兩個執行緒，空格最少。' : v.mode === 'fine' ? '細粒度一個週期只看一個執行緒：沒卡住的週期也常常填不滿。' : v.mode === 'coarse' ? '粗粒度只在長停頓才換，而且換的那個週期整排空著。' : '只有一個執行緒，它卡住時整排空著。'}` });
    return F;
  },
  render(f, st) {
    const rows = [];
    for (let t = 0; t < f.T; t++) {
      const r = f.rows[t];
      const cells = Array.from({ length: f.w }, (_, k) => (r ? (r[k] ? r[k] : '·') : ''));
      rows.push([t + 1, ...cells, f.A[t] || 0, f.B[t] || 0]);
    }
    const cls = (i, j) => {
      if (j >= 1 && j <= f.w) { const r = f.rows[i]; if (!r) return ''; return r[j - 1] ? (i === f.t ? 'cur' : 'sl-f') : 'sl-e'; }
      return j > f.w && i === f.t ? 'cur' : '';
    };
    const head = ['週期', ...Array.from({ length: f.w }, (_, k) => `槽 ${k + 1}`), 'A', 'B'];
    let cmp = '';
    if (f.all) {
      const cap = f.T * f.w, best = Math.max(...f.all.map(x => x[2]));
      cmp = `<div class="sb-tbl sb-fu">${htmlTable(f.all.map(([k, l, u]) => [`${l}${k === f.mode ? '（這次）' : ''}`, `${u} / ${cap}`, `${Math.round((100 * u) / cap)}%`]), { head: ['同樣的 A、B', '用掉的槽', '利用率'], cls: (i) => (best > 0 && f.all[i][2] === best ? 'ok' : '') })}</div>`;
    }
    st.innerHTML = `<div class="sb-tbl sl-g">${htmlTable(rows, { head, cls })}</div>${cmp}<p class="lm-cap">字母：哪個執行緒的指令　點：浪費的槽　藍：這週期${f.all ? '　綠：利用率最高' : ''}</p>`;
  },
});

/* ============ 元素的階與 Lagrange 定理（離散：dm-nt-algebra#4） ============ */
const GOR = {
  gcd: (a, b) => (b ? GOR.gcd(b, a % b) : a),
  sub: n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join(''),
  sup: n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''),
  els: (mode, n) => (mode === 'add' ? [...Array(n).keys()] : [...Array(n).keys()].filter(x => x >= 1 && GOR.gcd(x, n) === 1)),
  op: (mode, n) => (mode === 'add' ? (x, y) => (x + y) % n : (x, y) => (x * y) % n),
  gen(mode, n, a) { const e = mode === 'add' ? 0 : 1, f = GOR.op(mode, n), P = [a]; while (P[P.length - 1] !== e) P.push(f(P[P.length - 1], a)); return P; },
};
Labs.reg({
  id: 'gorder', title: '元素的階：一直乘，繞回單位元素', subject: 'dm', lessons: ['dm-nt-algebra'],
  desc: '從 a 開始一直做運算，回到單位元素要幾步就是 a 的階。生出來的子群把整個群切成一樣大的幾塊，所以階整除群的大小',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['mul', 'ℤₙ*：乘法 mod n'], ['add', 'ℤₙ：加法 mod n']], value: 'mul' },
    { id: 'n', label: 'n（2 到 20）', type: 'number', value: 7, size: 3 },
    { id: 'a', label: '元素 a', type: 'number', value: 2, size: 3 },
  ],
  presets: [
    { name: '剛剛的寫：ℤ₇* 裡的 2', v: { mode: 'mul', n: 7, a: 2 } },
    { name: '圖上的 (ℤ₆, +) 裡的 2', v: { mode: 'add', n: 6, a: 2 } },
    { name: '例題：mod 10 乘法群裡的 3', kp: 'dm-nt-algebra#4', v: { mode: 'mul', n: 10, a: 3 } },
    { name: 'mod 8 乘法群：沒有生成元', v: { mode: 'mul', n: 8, a: 3 } },
  ],
  build(v) {
    const mode = v.mode === 'add' ? 'add' : 'mul', n = Math.floor(+v.n), a = Math.floor(+v.a);
    if (!(n >= 2 && n <= 20)) throw new Error('n 請輸入 2 到 20');
    const G = GOR.els(mode, n), f = GOR.op(mode, n), e = mode === 'add' ? 0 : 1, S = GOR.sub, U = GOR.sup;
    if (!G.includes(a)) throw new Error(mode === 'add' ? `a 要在 0 到 ${n - 1}` : `a 要在 1 到 ${n - 1}，而且跟 ${n} 互質（ℤ${S(n)}* 的元素：${G.join('、')}）`);
    const name = mode === 'add' ? `(ℤ${S(n)}, +)` : `ℤ${S(n)}*`, opw = mode === 'add' ? '加' : '乘', pw = k => (mode === 'add' ? `${k}·${a}` : `${a}${U(k)}`);
    const P = GOR.gen(mode, n, a), H = [...P].sort((x, y) => x - y), F = [], base = { n, G, mode, a, name };
    F.push({ ...base, pow: [], note: `${name} 有 ${G.length} 個元素：${G.join('、')}。單位元素是 ${e}。從 ${a} 開始一直${opw} ${a}${mode === 'add' ? '' : '、mod ' + n}。`, tag: `|G| = ${G.length}` });
    P.forEach((x, k) => {
      const back = x === e && k > 0;
      F.push({ ...base, pow: P.slice(0, k + 1), cur: x, note: `${pw(k + 1)} = ${x}${k ? `（${P[k - 1]} ${mode === 'add' ? '+' : '×'} ${a}${mode === 'add' ? ` mod ${n}` : ` mod ${n}`}）` : ''}。${back ? `回到單位元素 ${e}：${a} 的階是 ${P.length}。生出來的 H = {${H.join(', ')}}，是一個 ${H.length} 階的子群。` : ''}`, tag: pw(k + 1) + ' = ' + x });
    });
    if (P.length === 1 && a === e) F[F.length - 1].note = `${a} 本身就是單位元素，階是 1，H = {${e}}。`;
    const cos = [H], reps = [e], left = () => G.filter(x => !cos.some(c => c.includes(x)));
    while (left().length) {
      const g = left()[0], C = H.map(h => f(g, h)).sort((x, y) => x - y); cos.push(C); reps.push(g);
      F.push({ ...base, pow: P, H, cos: cos.slice(), reps: reps.slice(), cur: g, note: `${g} 不在前面的塊裡。把 H 每個元素都${opw}上 ${g}：${mode === 'add' ? `${g} + H` : `${g}H`} = {${C.join(', ')}}，也是 ${H.length} 個、跟前面的塊不重疊。`, tag: `第 ${cos.length} 塊` });
    }
    const ord = G.map(x => [x, GOR.gen(mode, n, x).length]), gens = ord.filter(o => o[1] === G.length).map(o => o[0]);
    F.push({ ...base, pow: P, H, cos, reps, ord, gens, done: true, tag: `${H.length} | ${G.length}`,
      note: cos.length === 1 ? `H 就是整個群：${a} 的階 ${H.length} 等於群的大小，${a} 自己就能生出所有元素。下表每個元素的階都整除 ${G.length}；階 = ${G.length} 的 ${gens.join('、')} ${gens.length > 1 ? '都是' : '是'}生成元：循環群。` : `${G.length} 個元素剛好切成 ${cos.length} 塊、每塊 ${H.length} 個：${H.length} × ${cos.length} = ${G.length}，所以 ${H.length} 整除 ${G.length}（Lagrange）。下表每個元素的階都整除 ${G.length}。${gens.length ? `階 = ${G.length} 的 ${gens.join('、')} 能生出整個群：循環群。` : `沒有元素的階是 ${G.length}：不是循環群。`}` });
    return F;
  },
  render(f, st) {
    const G = f.G, m = G.length, cx = 180, cy = 132, R = m > 12 ? 104 : 92, ang = k => (-90 + (360 * k) / m) * Math.PI / 180, P = (k, rr) => [cx + rr * Math.cos(ang(k)), cy + rr * Math.sin(ang(k))];
    const H = new Set(f.H || []), pw = new Set(f.pow), lastCos = f.cos && !f.ord ? new Set(f.cos[f.cos.length - 1]) : null;
    let s = `<circle cx="${cx}" cy="${cy}" r="${R}" class="mc-ring"/>`;
    G.forEach((x, k) => {
      const [px, py] = P(k, R);
      const cls = lastCos && f.cos.length > 1 && lastCos.has(x) ? 'on' : x === f.cur && !f.cos ? 'on' : (f.cos ? H.has(x) : pw.has(x)) ? 'on mid' : '';
      s += `<g class="lm-cell ${cls}"><circle cx="${px}" cy="${py}" r="${m > 12 ? 12 : 15}"/></g>` + LM.text(px, py + 5, x, '');
      const i = f.pow.indexOf(x);
      if (i >= 0 && !f.cos) { const [lx, ly] = P(k, R + 28); s += LM.text(lx, ly + 5, f.mode === 'add' ? `${i + 1}·a` : `a${GOR.sup(i + 1)}`, 'am'); }
    });
    if (f.pow.length) s += LM.text(cx, cy + 6, `a = ${f.a}`, 'mc-c');
    let tbl = '';
    if (f.cos) tbl = `<div class="sb-tbl">${htmlTable(f.cos.map((c, i) => [i ? (f.mode === 'add' ? `${f.reps[i]} + H` : `${f.reps[i]}H`) : 'H', `{${c.join(', ')}}`]), { head: ['塊', '元素'], cls: i => (i === 0 ? 'ok' : !f.ord && i === f.cos.length - 1 ? 'cur' : '') })}</div>`;
    if (f.ord) tbl += `<div class="sb-tbl sb-fu">${htmlTable([['元素', ...f.ord.map(o => o[0])], ['階', ...f.ord.map(o => o[1])]], { cls: (i, j) => (j && f.ord[j - 1][1] === f.G.length ? 'ok' : '') })}</div>`;
    st.innerHTML = LM.W(360, 270, s, 'mclock') + tbl + `<p class="lm-cap">藍：這一步　綠：子群 H${f.ord ? '；表裡綠色的元素能生出整個群' : ''}</p>`;
  },
});

/* ============ 雙模式：系統呼叫、例外、中斷（作業系統：os-process#4） ============ */
const KMD = {
  DEV: { 鍵盤: ['收按鍵', '把按下的鍵放進緩衝區'], 磁碟: ['讀完了', '磁碟讀完了，把等這筆資料的行程叫醒'], 網路卡: ['收封包', '收到封包，放進網路的緩衝區'] },
  SYS: { read: '讀檔', write: '寫檔', fork: '複製出一個子行程' },
  BAD: { cli: ['cli（關中斷）', '特權指令：結束程式', '關中斷是特權指令，使用者模式不能做：硬體產生 trap，OS 結束這個程式', 'cli'], div0: ['div r1, 0', '除以零：結束程式', '除以零：OS 送訊號，通常結束這個程式', '除以零'], badmem: ['load 壞位址', '不合法位址：結束程式', '存取不合法的位址：OS 送訊號（segmentation fault），結束這個程式', '不合法位址'] },
  steps(tok) {
    const R = [];
    tok.forEach((t, i) => {
      if (t === 'add') R.push({ u: 'add（一般指令）', note: 'add 是一般指令，在使用者模式直接做。' });
      else if (t === 'loop') R.push({ u: 'while (1);', note: '程式進了無窮迴圈，自己永遠不會交出 CPU。' });
      else if (KMD.SYS[t]) {
        R.push({ u: `${t}()：trap 指令`, how: 'trap ↓', kind: 'trap', what: `${t}()`, note: `程式要 OS 幫忙${KMD.SYS[t]}，不能自己碰硬體：執行 trap 指令。這是指令當場造成的（同步），屬於 trap。` });
        R.push({ k: `檢查參數，${KMD.SYS[t]}`, note: `模式位元變 0：CPU 跳到 OS 事先設好的系統呼叫處理程式。OS 先檢查要求合不合法，再去${KMD.SYS[t]}。` });
        R.push({ u: '回到下一條', how: '返回 ↑', note: '做完，模式位元改回 1，回到使用者模式，從呼叫的下一條繼續。' });
      } else if (KMD.BAD[t]) {
        const [u, k, long, what] = KMD.BAD[t];
        R.push({ u, note: `${u}：這條指令一執行就出事。` });
        R.push({ k, how: 'trap ↓', kind: 'trap', what, bad: true, end: true, note: `${long}。是指令當場造成的（同步），屬於 trap（例外）。` });
      } else if (KMD.DEV[t] || t === '計時器') {
        const tm = t === '計時器';
        R.push({ k: tm ? '計時器：OS 拿回 CPU' : `${t}：${KMD.DEV[t][0]}`, how: '中斷 ↓', kind: 'int', what: t, note: tm ? `計時器到期，硬體發出中斷（非同步，跟正在跑的指令無關）。${tok[i - 1] === 'loop' ? '就算程式卡在無窮迴圈，' : ''}OS 一定拿得回 CPU，排程器決定下一個誰跑。` : `${t}發出中斷：硬體隨時都可能來（非同步），跟正在跑的指令無關。CPU 切到核心模式，${KMD.DEV[t][1]}。` });
        R.push({ u: '回到被打斷處', how: '返回 ↑', note: tm ? '這次還是輪到它：切回使用者模式，從被打斷的地方繼續。' : '處理完，切回使用者模式，程式根本不知道被打斷過。' });
      }
    });
    return R;
  },
};
Labs.reg({
  id: 'kmode', title: '雙模式：什麼時候切進核心', subject: 'os', lessons: ['os-process'],
  desc: '一般指令在使用者模式直接做；要 OS 幫忙就用 trap；指令出錯也是 trap；硬體隨時可以用中斷把 CPU 拉進核心',
  form: [{ id: 'ops', label: '依序發生的事（add、read、write、fork、cli、div0、badmem、loop、鍵盤、磁碟、網路卡、計時器）', value: 'add read add', size: 30 }],
  presets: [
    { name: '讀一個檔', v: { ops: 'add read add' } },
    { name: '特權指令：關中斷', v: { ops: 'add cli' } },
    { name: '無窮迴圈靠計時器', v: { ops: 'loop 計時器 loop' } },
    { name: '例題：四件事', kp: 'os-process#4', v: { ops: 'add 網路卡 fork 計時器 badmem' } },
  ],
  build(v) {
    const tok = String(v.ops).trim().split(/[\s,，_]+/).filter(Boolean), ok = ['add', 'loop', ...Object.keys(KMD.SYS), ...Object.keys(KMD.BAD), ...Object.keys(KMD.DEV), '計時器'];
    const badT = tok.find(t => !ok.includes(t));
    if (badT) throw new Error(`看不懂「${badT}」。可以用：${ok.join('、')}`);
    if (!tok.length || tok.length > 8) throw new Error('寫 1～8 件事');
    const cut = tok.findIndex(t => KMD.BAD[t]);
    if (cut >= 0 && cut < tok.length - 1) throw new Error(`${tok[cut]} 會讓程式被結束，請放在最後`);
    const R = KMD.steps(tok), F = [];
    F.push({ R, i: -1, mode: 1, note: '程式從使用者模式開始跑（模式位元 1）。每一列是一件事，左邊是在使用者模式做的，右邊是在核心模式做的。', tag: '開始' });
    let mode = 1;
    R.forEach((r, i) => { mode = r.k ? 0 : 1; F.push({ R, i, mode, note: r.note, tag: r.how ? r.how.replace(/ [↓↑]/, '') : r.k ? '核心' : '使用者' }); });
    const T = R.filter(r => r.kind === 'trap').map(r => r.what), I = R.filter(r => r.kind === 'int').map(r => r.what);
    const loopEnd = tok[tok.length - 1] === 'loop';
    F.push({ R, i: -1, mode, done: true, tag: `trap ${T.length}、中斷 ${I.length}`,
      note: `${T.length ? `trap ${T.length} 次（${T.join('、')}）：${T.length > 1 ? '都' : ''}是正在跑的指令當場造成的。` : ''}${I.length ? `中斷 ${I.length} 次（${I.join('、')}）：硬體發出、隨時會來。` : ''}${!T.length && !I.length ? '一直在使用者模式：一般指令不用 OS。' : ''}${loopEnd ? '最後卡在無窮迴圈：要等下一次計時器中斷，OS 才拿得回 CPU。' : ''}` });
    return F;
  },
  render(f, st) {
    const rows = f.R.map((r, i) => (i <= f.i || f.done ? [r.u || '', r.k || '', r.how || ''] : ['', '', '']));
    const cls = (i, j) => {
      const r = f.R[i];
      if (i > f.i && !f.done) return '';
      if (j === 1 && r.bad) return 'flt';
      if (i === f.i && ((j === 0 && r.u) || (j === 1 && r.k) || (j === 2 && r.how))) return 'cur';
      return j === 1 ? 'km-k' : '';
    };
    st.innerHTML = `<div class="km-bit">模式位元 <b>${f.mode}</b>：${f.mode ? '使用者模式' : '核心模式'}</div><div class="sb-tbl km-t">${htmlTable(rows, { head: ['使用者模式', '核心模式', '切換'], cls })}</div>`
      + `<p class="lm-cap">藍：這一步　灰底：在核心模式做的事　紅：程式出錯被結束</p>`;
  },
});

/* ============ FFT：在單位根上求值，對半遞迴（演算法：al-dc#5） ============
   n ≤ 4，單位根只有 1、i、−1、−i，所有值都是整數 + 整數 i，算得精確。 */
const FFT4 = {
  W: { 1: [[1, 0]], 2: [[1, 0], [-1, 0]], 4: [[1, 0], [0, 1], [-1, 0], [0, -1]] },
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  s(z) {
    const [r, i] = z, m = x => (x < 0 ? '−' + -x : String(x));
    if (!i) return m(r);
    const im = Math.abs(i) === 1 ? 'i' : Math.abs(i) + 'i';
    return r ? `${m(r)} ${i < 0 ? '−' : '+'} ${im}` : (i < 0 ? '−' : '') + im;
  },
  pt: k4 => ['1', 'i', '−1', '−i'][k4],
  // 回傳在 n 個單位根上的值，順便記下每一層的「偶／奇」拆法和蝴蝶
  fft(a, log, inv) {
    const n = a.length; if (n === 1) return [a[0]];
    const E = FFT4.fft(a.filter((_, j) => j % 2 === 0), log, inv), O = FFT4.fft(a.filter((_, j) => j % 2 === 1), log, inv), y = [];
    for (let k = 0; k < n / 2; k++) {
      let w = FFT4.W[n][k]; if (inv) w = [w[0], -w[1]];
      const t = FFT4.mul(w, O[k]); y[k] = FFT4.add(E[k], t); y[k + n / 2] = FFT4.sub(E[k], t);
      if (log && n === a.length && log.top === n) log.b.push({ k, w, E: E[k], O: O[k], lo: y[k], hi: y[k + n / 2] });
    }
    return y;
  },
};
Labs.reg({
  id: 'fft', title: 'FFT：在單位根上求值，對半遞迴', subject: 'al', lessons: ['al-dc'],
  desc: '4 個單位根平方只剩 2 個值，所以 A 拆成偶、奇兩個一半大的多項式；再用 A(ω) = 偶 + ω·奇、A(−ω) = 偶 − ω·奇 一次算兩個點',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['eval', '求值：看 FFT 怎麼對半切'], ['mul', '相乘：求值 → 逐點乘 → 變回係數']], value: 'eval' },
    { id: 'a', label: 'A 的係數（常數項在前）', value: '1 2 3 4', size: 12 },
    { id: 'b', label: 'B 的係數（相乘才用）', value: '1 1', size: 12 },
  ],
  presets: [
    { name: '剛剛的填空：1 + 2x + 3x² + 4x³', v: { mode: 'eval', a: '1 2 3 4' } },
    { name: '(1 + x)(1 + x)', v: { mode: 'mul', a: '1 1', b: '1 1' } },
    { name: '(1 + x)(2 − x)', v: { mode: 'mul', a: '1 1', b: '2 -1' } },
    { name: '例題：(1+x)(1+x)', kp: 'al-dc#5', v: { mode: 'mul', a: '1 1', b: '1 1' } },
  ],
  build(v) {
    const P = s => String(s).trim().split(/[\s,，]+/).filter(Boolean).map(t => Number(t.replace('−', '-')));
    const A = P(v.a), B = P(v.b), mul = v.mode === 'mul', S = FFT4.s, F = [];
    const chk = (X, nm) => { if (!X.length || X.some(x => !Number.isInteger(x) || Math.abs(x) > 20)) throw new Error(`${nm} 的係數要是 −20～20 的整數`); };
    chk(A, 'A'); if (mul) chk(B, 'B');
    const need = mul ? A.length + B.length - 1 : A.length;
    if (need < 2) throw new Error(mul ? '乘積至少要 1 次' : 'A 至少要 2 個係數');
    if (need > 4) throw new Error(mul ? '兩個多項式相乘最多到 3 次（A、B 的次數加起來 ≤ 3）' : 'A 最多 4 個係數（3 次）');
    const n = need <= 1 ? 1 : need <= 2 ? 2 : 4, pad = X => [...X, ...Array(n - X.length).fill(0)].map(x => [x, 0]);
    const poly = (X, x = 'x') => { const t = X.map((c, j) => [c, j]).filter(([c]) => c); if (!t.length) return '0'; return t.map(([c, j], i) => { const m = Math.abs(c), co = j && m === 1 ? '' : String(m), term = co + (j ? x + (j > 1 ? '²³'[j - 2] : '') : ''); return (i ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : '') + term; }).join(''); };
    const pts = [...Array(n).keys()].map(k => FFT4.pt((k * 4) / n));
    const base = { n, pts, mul };
    if (!mul) {
      const a = pad(A), Ev = A.filter((_, j) => j % 2 === 0), Od = A.filter((_, j) => j % 2 === 1), log = { top: n, b: [] }, y = FFT4.fft(a, log);
      F.push({ ...base, show: 'pts', note: `A(x) = ${poly(A)}，要在 ${n} 個單位根 ${pts.join('、')} 求值。${A.length < n ? `點數要是 2 的次方，所以補 0 到 ${n} 個係數。` : ''}直接代，每個點 ${n} 項，共 ${n} × ${n} = ${n * n} 次乘法。`, tag: `${n} 個點` });
      if (n === 4) F.push({ ...base, show: 'sq', note: '把 4 個點平方：1² = 1、i² = −1、(−1)² = 1、(−i)² = −1。只剩 1、−1 兩個值：問題變一半（halving lemma）。', tag: '平方剩一半' });
      F.push({ ...base, show: 'pts', split: [Ev, Od], note: `拆成偶數次項、奇數次項：A(x) = 偶(x²) + x·奇(x²)。偶(y) = ${poly(Ev, 'y')}，奇(y) = ${poly(Od.length ? Od : [0], 'y')}。`, tag: '拆偶奇' });
      const half = pts.filter((_, k) => k < n / 2).map((_, k) => FFT4.pt((2 * k * 4) / n));
      F.push({ ...base, show: 'pts', split: [Ev, Od], sub: log.b.map(r => [r.E, r.O]), note: `遞迴：偶、奇都只要在 ${half.join('、')} 求值（一半大的同一個問題）。${log.b.map(r => `偶(${half[r.k]}) = ${S(r.E)}、奇(${half[r.k]}) = ${S(r.O)}`).join('；')}。`, tag: '遞迴' });
      log.b.forEach((r, i) => F.push({ ...base, show: 'pts', hi: [r.k, r.k + n / 2], split: [Ev, Od], sub: log.b.map(q => [q.E, q.O]), bf: log.b.slice(0, i + 1),
        note: `ω = ${pts[r.k]}：A(${pts[r.k]}) = 偶 + ${pts[r.k]}·奇 = ${S(r.E)} + ${pts[r.k]}·${r.O[1] || r.O[0] < 0 ? `(${S(r.O)})` : S(r.O)} = ${S(r.lo)}；A(${pts[r.k + n / 2]}) = 偶 − ${pts[r.k]}·奇 = ${S(r.hi)}。一次乘法算出兩個點。`, tag: `A(${pts[r.k]})` }));
      F.push({ ...base, show: 'pts', split: [Ev, Od], sub: log.b.map(q => [q.E, q.O]), bf: log.b, y, done: true, tag: '完成',
        note: `${n} 個值：${pts.map((p, k) => `A(${p}) = ${S(y[k])}`).join('，')}。每層 ${n / 2} 次乘法、共 lg ${n} = ${Math.log2(n)} 層：T(n) = 2T(n/2) + Θ(n) = Θ(n lg n)。` });
      return F;
    }
    const a = pad(A), b = pad(B), ya = FFT4.fft(a), yb = FFT4.fft(b), yc = ya.map((z, k) => FFT4.mul(z, yb[k]));
    const back = FFT4.fft(yc, null, true).map(z => [z[0] / n, z[1] / n]), C = back.map(z => z[0]);
    const direct = []; A.forEach((x, i) => B.forEach((y, j) => { direct[i + j] = (direct[i + j] || 0) + x * y; }));
    F.push({ ...base, show: 'pts', note: `A(x) = ${poly(A)}，B(x) = ${poly(B)}。乘積最多 ${need - 1} 次，要 ${need} 個點；取 ${n} 個單位根：${pts.join('、')}。`, tag: `${n} 個點` });
    F.push({ ...base, show: 'pts', tbl: { ya, yb }, note: `第 1 步：求值（用 FFT）。${pts.map((p, k) => `A(${p}) = ${S(ya[k])}`).join('、')}；${pts.map((p, k) => `B(${p}) = ${S(yb[k])}`).join('、')}。`, tag: '求值' });
    F.push({ ...base, show: 'pts', tbl: { ya, yb, yc }, note: `第 2 步：逐點相乘。同一個點的值相乘，${n} 次乘法。${pts.map((p, k) => `C(${p}) = ${S(yc[k])}`).join('、')}。`, tag: '逐點乘' });
    F.push({ ...base, show: 'pts', tbl: { ya, yb, yc }, C, done: true, tag: '變回係數',
      note: `第 3 步：內插。對 C 的值做反 FFT（ω 換成 ω⁻¹，最後除以 ${n}），得到係數 ${C.map(c => (c < 0 ? '−' + -c : c)).join('、')}：C(x) = ${poly(C.slice(0, need))}。直接相乘也是 ${poly(direct)} ✓。` });
    return F;
  },
  render(f, st) {
    const cx = 180, cy = 92, R = 62, n = f.n, pos = k => { const a = (k * 2 * Math.PI) / n; return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; };
    let s = LP.mk('ffA') + `<circle cx="${cx}" cy="${cy}" r="${R}" class="mc-ring"/>` + LM.line(cx - R - 14, cy, cx + R + 14, cy, 'ff-ax') + LM.line(cx, cy - R - 14, cx, cy + R + 14, 'ff-ax');
    if (f.show === 'sq') for (let k = 0; k < n; k++) { if ((2 * k) % n === k) continue; const [x1, y1] = pos(k), [x2, y2] = pos((2 * k) % n); s += `<path d="M${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" class="lm-ln mc-arc" fill="none" ${LP.me('ffA', 'on')}/>`; }
    for (let k = 0; k < n; k++) {
      const [x, y] = pos(k), on = f.hi ? f.hi.includes(k) : f.show === 'sq' && (k === 0 || k === n / 2);
      const [lx, ly] = [cx + (R + 24) * Math.cos((k * 2 * Math.PI) / n), cy - (R + 24) * Math.sin((k * 2 * Math.PI) / n)];
      s += `<g class="lm-cell ${on ? 'on' : ''}"><circle cx="${x}" cy="${y}" r="10"/></g>` + LM.text(lx, ly + 5, f.pts[k], 'mc-it');
    }
    let html = LM.W(360, 188, s, 'mclock');
    const S = FFT4.s, SB = f.sub || Array(n / 2).fill(null);
    if (f.split) html += `<div class="sb-tbl">${htmlTable([['偶', f.split[0].join(', '), ...SB.map(r => r ? S(r[0]) : '')], ['奇', (f.split[1].length ? f.split[1] : [0]).join(', '), ...SB.map(r => r ? S(r[1]) : '')]], { head: ['', '係數', ...SB.map((_, k) => `<span${f.sub ? '' : ' style="visibility:hidden"'}>在 ${FFT4.pt((2 * k * 4) / n)}</span>`)] })}</div>`;
    if (f.bf) html += `<div class="sb-tbl sb-fu">${htmlTable(f.pts.map((p, k) => [p, f.y || f.bf.some(r => r.k === k % (n / 2)) ? S(k < n / 2 ? f.bf.find(r => r.k === k).lo : f.bf.find(r => r.k === k - n / 2).hi) : '']), { head: ['x', 'A(x)'], cls: (i, j) => (j && f.hi && f.hi.includes(i) ? 'cur' : j && f.y ? 'ok' : '') })}</div>`;
    if (f.tbl) html += `<div class="sb-tbl">${htmlTable(f.pts.map((p, k) => [p, S(f.tbl.ya[k]), S(f.tbl.yb[k]), f.tbl.yc ? S(f.tbl.yc[k]) : '']), { head: ['x', 'A(x)', 'B(x)', 'C = A·B'], cls: (i, j) => (j === 3 && f.tbl.yc ? (f.C ? 'ok' : 'cur') : '') })}</div>`;
    if (f.C) html += `<div class="rb-line"><span class="mn-h">C 的係數</span> ${f.C.map((c, j) => `<span class="mn-t ok">${j ? `x${j > 1 ? '²³'[j - 2] : ''}` : '常數'}：${c < 0 ? '−' + -c : c}</span>`).join('')}</div>`;
    st.innerHTML = html + `<p class="lm-cap">${f.show === 'sq' ? '箭頭：平方之後落在哪　藍：平方後只剩這兩個點' : f.mul ? (f.C ? '綠：算好的結果' : f.tbl && f.tbl.yc ? '藍：這一步新算的' : '') : '藍：這一步算的點　綠：算好的結果'}</p>`;
  },
});

/* ============ 非齊次遞迴：齊次解＋特解（離散：dm-recur-gf#3） ============
   一階：aₙ = c·aₙ₋₁ + k·sⁿ。全部用分數算，表格裡每一格都是精確值。 */
const NHR = {
  g: (a, b) => (b ? NHR.g(b, a % b) : Math.abs(a)),
  q(p, q = 1) { if (q < 0) { p = -p; q = -q; } const g = NHR.g(p, q) || 1; return [p / g, q / g]; },
  add: (a, b) => NHR.q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]),
  mul: (a, b) => NHR.q(a[0] * b[0], a[1] * b[1]),
  pw: (x, n) => { let r = [1, 1]; for (let i = 0; i < Math.abs(n); i++) r = NHR.mul(r, [x, 1]); return n < 0 ? NHR.q(r[1], r[0]) : r; },
  eq: (a, b) => a[0] === b[0] && a[1] === b[1],
  s: a => (a[1] === 1 ? String(a[0]) : `${Math.abs(a[0])}/${a[1]}`.replace(/^/, a[0] < 0 ? '−' : '')).replace(/^-/, '−'),
  sup: t => String(t).split('').map(ch => ({ n: 'ⁿ', '+': '⁺', '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[ch] || ch).join(''),
  // 係數 × 底數ⁿ 的字串：1·2ⁿ → 2ⁿ，−1·2ⁿ → −2ⁿ，底數 1 → 只剩係數
  term(co, base, withN = false) {
    const cs = NHR.s(co), one = co[0] === co[1], neg1 = co[0] === -co[1];
    const b = base === 1 ? '' : `${base < 0 ? `(−${-base})` : base}ⁿ`, nn = withN ? 'n' : '';
    if (!b && !nn) return cs;
    const c0 = co[1] > 1 ? `(${cs})` : cs;
    return `${one ? '' : neg1 ? '−' : c0 + (b && !nn ? '·' : '')}${nn}${nn && b ? '·' : ''}${b}`;
  },
  join: (a, b) => (b.startsWith('−') ? `${a} − ${b.slice(1)}` : `${a} + ${b}`),
  N: x => (x < 0 ? '−' + -x : String(x)),
  P: x => (x < 0 ? `(−${-x})` : String(x)),
  // c·X：1 不寫、−1 只寫負號
  cX: (c, X) => (c === 1 ? X : c === -1 ? '−' + X : `${NHR.N(c)}·${X}`),
};
Labs.reg({
  id: 'nonhom', title: '非齊次遞迴：齊次解＋特解', subject: 'dm', lessons: ['dm-recur-gf'],
  desc: 'aₙ = c·aₙ₋₁ + k·sⁿ：先解齊次部分 α·cⁿ，再照右邊猜特解；s 剛好等於 c 時要多乘 n。最後加起來代初始值',
  form: [
    { id: 'c', label: 'c（aₙ₋₁ 前面的數）', type: 'number', value: 3, size: 3 },
    { id: 'k', label: 'k（右邊 k·sⁿ 的係數）', type: 'number', value: 1, size: 3 },
    { id: 's', label: 's（右邊的底數，常數就填 1）', type: 'number', value: 2, size: 3 },
    { id: 'n0', label: '從第幾項開始', type: 'select', options: [['0', 'a₀'], ['1', 'a₁']], value: '0' },
    { id: 'a', label: '初始值', type: 'number', value: 1, size: 4 },
  ],
  presets: [
    { name: '例題：aₙ = 3aₙ₋₁ + 2ⁿ', kp: 'dm-recur-gf#3', v: { c: 3, k: 1, s: 2, n0: '0', a: 1 } },
    { name: '剛剛的寫：河內塔', v: { c: 2, k: 1, s: 1, n0: '1', a: 1 } },
    { name: 'aₙ = aₙ₋₁ + 3：1 是特徵根', v: { c: 1, k: 3, s: 1, n0: '0', a: 0 } },
    { name: 'aₙ = 2aₙ₋₁ + 2ⁿ：2 是特徵根', v: { c: 2, k: 1, s: 2, n0: '0', a: 1 } },
  ],
  build(v) {
    const c = Math.round(+v.c), k = Math.round(+v.k), s = Math.round(+v.s), n0 = +v.n0 ? 1 : 0, a0 = Math.round(+v.a), Q = NHR, F = [];
    if (!c || Math.abs(c) > 5) throw new Error('c 用 −5～5、不能是 0');
    if (!k || Math.abs(k) > 9) throw new Error('k 用 −9～9、不能是 0');
    if (!s || Math.abs(s) > 5) throw new Error('s 用 −5～5、不能是 0');
    if (Math.abs(a0) > 99) throw new Error('初始值用 −99～99');
    const N = [...Array(6).keys()].map(i => n0 + i), a = [a0];
    for (let i = 1; i < 6; i++) a.push(c * a[i - 1] + k * s ** N[i]);
    const Fn = s === 1 ? `${k < 0 ? '− ' + -k : '+ ' + k}` : `${k < 0 ? '− ' : '+ '}${Math.abs(k) === 1 ? '' : Math.abs(k) + '·'}${NHR.P(s)}ⁿ`;
    const rec = `aₙ = ${NHR.cX(c, 'aₙ₋₁').replace('·', '')} ${Fn}`, sub = ['₀', '₁'][n0], Nm = NHR.N, Pn = NHR.P;
    const base = { N, a, c, s };
    F.push({ ...base, show: 1, note: `${rec}，a${sub} = ${Nm(a0)}。先照遞迴直接算前幾項（表的第 2 欄），等一下拿來對答案。`, tag: '直接算' });
    F.push({ ...base, show: 1, note: `齊次部分：把右邊的 ${Fn.replace(/^\+ /, '').replace(/^− /, '−')} 拿掉，aₙ = ${NHR.cX(c, 'aₙ₋₁').replace('·', '')}，特徵根 r = ${Nm(c)}。齊次解是 α·${Pn(c)}ⁿ${c === 1 ? '（就是常數 α）' : ''}，α 等一下再定。`, tag: `r = ${Nm(c)}` });
    const res = s === c, sF = s === 1 ? '常數' : `${Pn(s)}ⁿ`, isF = s === 1 ? '常數' : ` ${sF}`;
    let A, p, pS;
    if (res) {
      F.push({ ...base, show: 1, bad: true, note: `右邊是${isF}${s === 1 ? '（s = 1）' : ''}，而 ${Nm(s)} 剛好是特徵根。如果猜 A${s === 1 ? '' : '·' + sF} 代進去${s === 1 ? '' : `、兩邊除以 ${Pn(s)}ⁿ`}：A = A ${k < 0 ? '−' : '+'} ${Math.abs(k)}，不可能——它本身就是齊次解，代進去整個消掉。`, tag: '猜錯：被消掉' });
      A = [k, 1]; p = n => Q.mul(Q.mul(A, [n, 1]), Q.pw(s, n)); pS = Q.term(A, s, true);
      F.push({ ...base, show: 2, P: N.map(p), note: `所以多乘 n：猜 A·n${s === 1 ? '' : '·' + sF}。代進去${s === 1 ? '' : `、兩邊除以 ${Pn(s)}ⁿ`}：A·n = A·(n − 1) ${k < 0 ? '−' : '+'} ${Math.abs(k)}，得 A = ${Nm(k)}。特解 p(n) = ${pS}（第 4 欄）。`, tag: `p(n) = ${pS}` });
    } else {
      A = Q.q(k * s, s - c); p = n => Q.mul(A, Q.pw(s, n)); pS = Q.term(A, s);
      F.push({ ...base, show: 2, P: N.map(p), note: `右邊是${isF}，${Nm(s)} 不是特徵根：猜 A${s === 1 ? '' : '·' + sF} 就好。代進去：A${s === 1 ? '' : `·${Pn(s)}ⁿ`} = ${NHR.cX(c, 'A')}${s === 1 ? '' : `·${Pn(s)}ⁿ⁻¹`} ${Fn}${s === 1 ? '' : `，兩邊除以 ${Pn(s)}ⁿ⁻¹`}，得 A = ${Q.s(A)}。特解 p(n) = ${pS}（第 4 欄）。`, tag: `p(n) = ${pS}` });
    }
    const P = N.map(p), al = Q.mul(Q.add([a0, 1], Q.mul(P[0], [-1, 1])), Q.pw(c, -n0)), H = N.map(n => Q.mul(al, Q.pw(c, n)));
    const hS = Q.term(al, c), gen = al[0] === 0 ? pS : Q.join(hS, pS);
    F.push({ ...base, show: 3, P, H, note: `一般解 aₙ = ${Q.join(`α·${Pn(c)}ⁿ`, pS)}。代 a${sub} = ${Nm(a0)}：${Q.join(`α${n0 ? `·${Pn(c)}` : ''}`, Q.s(P[0]))} = ${Nm(a0)}，α = ${Q.s(al)}（第 3 欄）。`, tag: `α = ${Q.s(al)}` });
    const sum = N.map((_, i) => Q.add(H[i], P[i])), ok = sum.every((x, i) => Q.eq(x, [a[i], 1]));
    F.push({ ...base, show: 4, P, H, S: sum, ok, done: true, tag: ok ? '對上了' : '對不上',
      note: `aₙ = ${gen}。第 3 欄 + 第 4 欄 = 第 5 欄，${ok ? '每一項都跟直接算的一樣 ✓' : '跟直接算的對不上'}。順序不能反：要先加起來再代初始值，只用齊次解定 α 會錯。` });
    return F;
  },
  render(f, st) {
    const S = NHR.s, rows = f.N.map((n, i) => [n, NHR.N(f.a[i]), f.show >= 3 ? S(f.H[i]) : '', f.show >= 2 ? S(f.P[i]) : '', f.show >= 4 ? S(f.S[i]) : '']);
    const cls = (i, j) => (j === 4 && f.S ? (f.ok ? 'ok' : 'flt') : j === 1 && f.S ? 'ok' : j === { 2: 3, 3: 2 }[f.show] ? 'cur' : '');
    st.innerHTML = `<div class="sb-tbl">${htmlTable(rows, { head: ['n', '直接算 aₙ', '齊次 α·cⁿ', '特解 p(n)', '加起來'], cls })}</div>`
      + (f.bad ? `<p class="lm-cap"><span class="bad-t">猜 A${f.s === 1 ? '' : '·' + NHR.P(f.s) + 'ⁿ'}：代進去被消掉，要多乘 n</span></p>` : '')
      + `<p class="lm-cap">藍：這一步填的欄　綠：加起來跟直接算的一樣${f.bad ? '　紅：猜錯的形式' : ''}</p>`;
  },
});

/* ============ Cayley–Hamilton：A 代進自己的特徵多項式得 0（線代：la-eigen#4） ============
   只做 2×2：p(λ) = λ² − (跡)λ + det，A² = 跡·A − det·I，任何 Aᵏ 都能降成 αA + βI。 */
const CYH = {
  mm: (X, Y) => [[X[0][0] * Y[0][0] + X[0][1] * Y[1][0], X[0][0] * Y[0][1] + X[0][1] * Y[1][1]], [X[1][0] * Y[0][0] + X[1][1] * Y[1][0], X[1][0] * Y[0][1] + X[1][1] * Y[1][1]]],
  lin: (a, X, b) => X.map((r, i) => r.map((x, j) => a * x + (i === j ? b : 0))),
  n: x => (x < 0 ? '−' + -x : String(x)),
  // 方括號小矩陣；cls 給整個矩陣上色（cur／ok）
  m(X, cls = '') { return `<span class="cy-m ${cls}"><span class="cy-b">[</span><span class="cy-g">${X.flat().map(x => `<i>${typeof x === 'string' ? x : CYH.n(x)}</i>`).join('')}</span><span class="cy-b">]</span></span>`; },
  kI: x => (x === 1 ? 'I' : x === -1 ? '−I' : `${CYH.n(x)}I`),
  // ±系數·X：係數 1 不寫
  sg: (x, X) => `${x < 0 ? '−' : '+'} ${Math.abs(x) === 1 ? '' : Math.abs(x)}${X}`,
  co(c, first) { const s = c < 0 ? '−' : first ? '' : '+'; const a = Math.abs(c); return `${first ? s : ` ${s} `}${a === 1 ? '' : a}`; },
  // 線性組合：[[係數, 符號], …]，0 不寫、係數 ±1 不寫、正負號接好；全 0 寫 0
  lc(T) { const o = []; T.forEach(([c, X]) => { if (!c) return; const a = Math.abs(c), b = a === 1 && X ? X : `${a}${X}`; o.push(o.length ? `${c < 0 ? '−' : '+'} ${b}` : `${c < 0 ? '−' : ''}${b}`); }); return o.length ? o.join(' ') : '0'; },
  g: (a, b) => (b ? CYH.g(b, a % b) : Math.abs(a)),
  // x/d 約分，負號放分子，整數就只寫整數
  fr(x, d) { if (!x) return '0'; const g = CYH.g(x, d) || 1; let p = x / g, q = d / g; if (q < 0) { p = -p; q = -q; } return q === 1 ? CYH.n(p) : `${CYH.n(p)}/${q}`; },
};
Labs.reg({
  id: 'cayley', title: 'Cayley–Hamilton：代進去一定得 0', subject: 'la', lessons: ['la-eigen'],
  desc: '2×2 的特徵多項式是 λ² − (跡)λ + det。把 A 代進去：A² − (跡)A + det·I = 0。所以 A² 能換成 A 和 I，A⁻¹ 和 Aᵏ 都變成 αA + βI',
  form: [
    { id: 'a', label: 'A（2 × 2，每一列寫一行）', type: 'area', rows: 2, value: '1 1\n0 2' },
    { id: 'k', label: '降次到 Aᵏ 的 k（2 到 8）', type: 'number', value: 3, size: 3 },
  ],
  presets: [
    { name: '例題：[1 1; 0 2] 的 A³', kp: 'la-eigen#4', v: { a: '1 1\n0 2', k: 3 } },
    { name: '剛剛的寫：[2 1; 1 1]', v: { a: '2 1\n1 1', k: 4 } },
    { name: 'A = [1 2; 3 4]', v: { a: '1 2\n3 4', k: 3 } },
  ],
  build(v) {
    const A = String(v.a).trim().split(/\n|;/).map(r => r.trim().split(/[\s,，]+/).map(x => Number(x.replace('−', '-')))), K = Math.floor(+v.k), N = CYH.n;
    if (A.length !== 2 || A.some(r => r.length !== 2 || r.some(x => !Number.isInteger(x) || Math.abs(x) > 9))) throw new Error('A 要是 2 × 2、每格 −9～9 的整數');
    if (!(K >= 2 && K <= 8)) throw new Error('k 用 2～8');
    const t = A[0][0] + A[1][1], d = A[0][0] * A[1][1] - A[0][1] * A[1][0], I = [[1, 0], [0, 1]], A2 = CYH.mm(A, A), F = [];
    const p = CYH.lc([[1, 'λ²'], [-t, 'λ'], [d, '']]), L = CYH.lc;
    const base = { A, t, d, p };
    F.push({ ...base, show: 'p', note: `跡 = ${N(A[0][0])} ${A[1][1] < 0 ? '−' : '+'} ${Math.abs(A[1][1])} = ${N(t)}，det = ${N(d)}。2 × 2 的特徵多項式 p(λ) = λ² − (跡)λ + det = ${p}。`, tag: 'p(λ)' });
    const tA = CYH.lin(-t, A, 0), dI = CYH.lin(0, I, d), Z = CYH.lin(1, A2, 0).map((r, i) => r.map((x, j) => x + tA[i][j] + dI[i][j]));
    F.push({ ...base, show: 'ch', A2, tA, dI, Z, note: `把 λ 換成 A、常數項乘 I：${L([[1, 'A²'], [-t, 'A'], [d, 'I']])}。四格加起來全是 0 ✓：Cayley–Hamilton。`, tag: 'p(A) = 0' });
    if (d) {
      const inv = CYH.lin(-1, A, t), ok = CYH.mm(A, inv).every((r, i) => r.every((x, j) => x === (i === j ? d : 0)));
      F.push({ ...base, show: 'inv', inv, ok, note: `${L([[1, 'A²'], [-t, 'A']])} = ${L([[-d, 'I']])}，左邊提出 A：A(${L([[t, 'I'], [-1, 'A']])}) = ${L([[d, 'I']])}。所以 A⁻¹ = ${d > 0 ? (d === 1 ? L([[t, 'I'], [-1, 'A']]) : `(${L([[t, 'I'], [-1, 'A']])}) ÷ ${d}`) : d === -1 ? L([[1, 'A'], [-t, 'I']]) : `(${L([[1, 'A'], [-t, 'I']])}) ÷ ${-d}`}。${ok ? '驗算 A·(跡·I − A) = det·I ✓。' : ''}`, tag: 'A⁻¹' });
    } else F.push({ ...base, show: 'p', note: 'det = 0：A 不可逆，不能用這招求 A⁻¹（式子裡要除以 det）。', tag: '不可逆' });
    // Aᵏ = αA + βI；A^(k+1) = αA² + βA = (跡·α + β)A − det·α·I
    let al = 1, be = 0, P = A; const rows = [[1, 1, 0, A, A]];
    for (let k = 2; k <= K; k++) { [al, be] = [t * al + be, -d * al]; P = CYH.mm(P, A); rows.push([k, al, be, CYH.lin(al, A, be), P]); }
    F.push({ ...base, show: 'pow', rows, upto: 2, note: `降次：A² = ${L([[t, 'A'], [-d, 'I']])}。之後每乘一次 A，再把出現的 A² 換掉：Aᵏ⁺¹ = α·A² + β·A = ${((ca) => (/ [+−] /.test(ca) ? `(${ca})A` : `${ca}A`))(L([[t, 'α'], [1, 'β']]))}${d ? ` ${-d < 0 ? '−' : '+'} ${Math.abs(d) === 1 ? '' : Math.abs(d)}α·I` : ''}。`, tag: 'A² 換掉' });
    for (let k = 3; k <= K; k++) { const r = rows[k - 1]; F.push({ ...base, show: 'pow', rows, upto: k, note: `A${'⁰¹²³⁴⁵⁶⁷⁸'[k]} = ${L([[r[1], 'A'], [r[2], 'I']])}。右邊兩欄一樣 ✓：不用真的算矩陣的 ${k} 次方。`, tag: `A${'⁰¹²³⁴⁵⁶⁷⁸'[k]}` }); }
    F[F.length - 1].done = true;
    return F;
  },
  render(f, st) {
    const M = CYH.m, N = CYH.n;
    let h = `<div class="cy-row">A = ${M(f.A)}　p(λ) = ${f.p}</div>`;
    if (f.show === 'ch') h += `<div class="cy-row">${M(f.A2)} + ${M(f.tA)} + ${M(f.dI)} = ${M(f.Z, 'ok')}</div><p class="lm-cap">A²　　−跡·A　　det·I　　加起來</p>`;
    if (f.show === 'inv') h += `<div class="cy-row">A⁻¹ = ${M(CYH.lin(-1, f.A, f.t).map(r => r.map(x => CYH.fr(x, f.d))), 'cur')}　A·(跡·I − A) = ${M(CYH.mm(f.A, f.inv), f.ok ? 'ok' : '')}</div>`;
    if (f.show === 'pow') h += `<div class="sb-tbl">${htmlTable(f.rows.slice(0, f.upto).map(r => [r[0], N(r[1]), N(r[2]), M(r[3]), M(r[4])]), { head: ['k', 'α', 'β', 'αA + βI', '直接乘 Aᵏ'], cls: (i, j) => (i === f.upto - 1 && j >= 1 ? (j >= 3 ? 'ok' : 'cur') : '') })}</div>`;
    st.innerHTML = h + `<p class="lm-cap">藍：這一步算出來的　綠：對上了（全 0／兩邊一樣）</p>`;
  },
});

/* ============ Jordan 形式：把代數重數拆成幾塊（線代：la-eigen#5） ============
   一個特徵值：代數重數＝塊的大小總和，幾何重數＝塊數，最小多項式的次方＝最大那塊。 */
const JDN = {
  parts(n, max = n) { if (!n) return [[]]; const R = []; for (let k = Math.min(n, max); k >= 1; k--) JDN.parts(n - k, k).forEach(p => R.push([k, ...p])); return R; },
  // 一個 Jordan 形式畫成格子：對角線 λ，同一塊裡正上方是 1
  xl: l => (l === 0 ? 'x' : l < 0 ? `(x + ${-l})` : `(x − ${l})`),
  N: x => (x < 0 ? '−' + -x : String(x)),
  mat(p, lam) {
    const n = p.reduce((s, x) => s + x, 0), blk = []; p.forEach((k, b) => { for (let i = 0; i < k; i++) blk.push([b, i, k]); });
    let h = '';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const inB = blk[i][0] === blk[j][0], v = i === j ? lam : inB && j === i + 1 ? 1 : 0;
      h += `<i class="${inB ? 'jd-in' : ''}${v === 0 ? ' jd-z' : ''}">${JDN.N(v)}</i>`;
    }
    return `<span class="jd-m" style="grid-template-columns:repeat(${n},1fr)">${h}</span>`;
  },
};
Labs.reg({
  id: 'jordan', title: 'Jordan 形式：重數決定怎麼切塊', subject: 'la', lessons: ['la-eigen'],
  desc: '一個特徵值的所有 Jordan 區塊：大小加起來＝代數重數，塊數＝幾何重數，最大塊＝它在最小多項式的次方。先列出所有拆法，再一條條刪',
  form: [
    { id: 'lam', label: '特徵值 λ', type: 'number', value: 2, size: 3 },
    { id: 'a', label: '代數重數（1 到 6）', type: 'number', value: 4, size: 3 },
    { id: 'g', label: '幾何重數（不知道填 ?）', value: '?', size: 3 },
    { id: 'm', label: '最小多項式的次方（不知道填 ?）', value: '2', size: 3 },
  ],
  presets: [
    { name: '剛剛的寫：(x − 2)⁴、最小 (x − 2)²', v: { lam: 2, a: 4, g: '?', m: '2' } },
    { name: '剛剛的填空：代數 5、幾何 2', v: { lam: 3, a: 5, g: '2', m: '?' } },
    { name: '剛剛的選擇：最小 (x − 5)³', v: { lam: 5, a: 3, g: '?', m: '3' } },
    { name: '例題：λ = 1', kp: 'la-eigen#5', v: { lam: 1, a: 3, g: '?', m: '2' } },
  ],
  build(v) {
    const lam = Math.round(+v.lam), a = Math.floor(+v.a), rd = x => (String(x).trim() === '?' || String(x).trim() === '' ? null : Math.floor(+x));
    const g = rd(v.g), m = rd(v.m);
    if (!(a >= 1 && a <= 6)) throw new Error('代數重數用 1～6');
    if (Math.abs(lam) > 9) throw new Error('λ 用 −9～9 的整數');
    if (g != null && !(g >= 1 && g <= a)) throw new Error(`幾何重數要在 1 到 ${a}（不知道就填 ?）`);
    if (m != null && !(m >= 1 && m <= a)) throw new Error(`最小多項式的次方要在 1 到 ${a}（不知道就填 ?）`);
    const P = JDN.parts(a), F = [], out = P.map(() => null), base = { P, lam, a };
    const nm = p => p.join(' + ');
    F.push({ ...base, out: out.slice(), note: `代數重數 ${a}：所有區塊的大小加起來是 ${a}。把 ${a} 拆成正整數相加，共 ${P.length} 種（表的第 1 欄）。`, tag: `${P.length} 種拆法` });
    if (g != null) {
      P.forEach((p, i) => { if (p.length !== g && !out[i]) out[i] = 'g'; });
      F.push({ ...base, out: out.slice(), col: 1, note: `幾何重數 ${g}：每塊只有一個特徵向量，所以剛好 ${g} 塊。刪掉塊數不是 ${g} 的。`, tag: `${g} 塊` });
    }
    if (m != null) {
      P.forEach((p, i) => { if (p[0] !== m && !out[i]) out[i] = 'm'; });
      F.push({ ...base, out: out.slice(), col: 2, note: `最小多項式裡 ${JDN.xl(lam)} 的次方是 ${m}：最大那塊剛好 ${m} × ${m}。刪掉最大塊不是 ${m} 的。`, tag: `最大塊 ${m}` });
    }
    const left = P.filter((_, i) => !out[i]);
    const J = p => p.map(k => `J${'₀₁₂₃₄₅₆'[k]}(${JDN.N(lam)})`).join(' ⊕ ');
    // 再知道 key 這個量，能不能把剩下的拆法分到只剩一種
    const uniq = key => { const c = {}; left.forEach(p => { const z = key(p); c[z] = (c[z] || 0) + 1; }); return Object.values(c).every(x => x === 1); };
    const more = g == null && m == null
      ? (uniq(p => `${p.length},${p[0]}`) ? '兩個都知道（塊數和最大塊）才能確定。' : '就算塊數和最大塊都知道，也可能還有好幾種。')
      : g == null ? (uniq(p => p.length) ? '再知道幾何重數（塊數）就能確定。' : '就算再知道幾何重數（塊數），也可能還有好幾種。')
        : (uniq(p => p[0]) ? '再知道最小多項式（最大塊）就能確定。' : '就算再知道最小多項式（最大塊），也可能還有好幾種。');
    F.push({ ...base, out, left, done: true, tag: left.length === 1 ? '唯一' : `${left.length} 種`,
      note: !left.length ? '沒有任何拆法同時符合：給的重數互相矛盾。' : left.length === 1 ? `只剩 ${nm(left[0])} 這一種：Jordan 形式是 ${J(left[0])}。${g == null ? `塊數 ${left[0].length} 就是幾何重數。` : ''}${m == null ? `最大塊 ${left[0][0]}，所以最小多項式是 ${JDN.xl(lam)}${left[0][0] > 1 ? '⁰¹²³⁴⁵⁶'[left[0][0]] : ''}。` : ''}` : `${g == null && m == null ? `只知道代數重數，${left.length} 種都有可能` : `還剩 ${left.length} 種：${left.map(J).join('，或 ')}`}。${more}` });
    return F;
  },
  render(f, st) {
    const rows = f.P.map(p => [p.join(' + '), p.length, p[0]]);
    const cls = (i, j) => (f.out[i] ? 'rb-x' : f.left ? 'ok' : j === f.col ? 'cur' : '');
    let h = `<div class="sb-tbl">${htmlTable(rows, { head: ['區塊大小', '塊數', '最大塊'], cls })}</div>`;
    if (f.left && f.left.length) h += `<div class="jd-row">${f.left.slice(0, 3).map(p => `<div>${JDN.mat(p, f.lam)}<div class="mn-h">${p.join(' + ')}</div></div>`).join('')}</div>${f.left.length > 3 ? `<p class="lm-cap">只畫前 3 種，還有 ${f.left.length - 3} 種</p>` : ''}`;
    st.innerHTML = h + `<p class="lm-cap">塊數＝幾何重數　最大塊＝最小多項式的次方<br>藍：這一步看的欄　劃線：刪掉　綠：剩下的拆法${f.left ? '；格子裡灰底是同一塊' : ''}</p>`;
  },
});

/* ============ 子空間的三個條件（線代：la-vs#1） ============
   在 ℝ² 上畫出集合 S，拿具體的向量檢查：0 在不在、u + v 在不在、c·u 在不在。 */
const SSP = {
  SETS: {
    l0: { name: '直線 y = 2x', has: ([x, y]) => Math.abs(y - 2 * x) < 1e-9, u: [1, 2], v: [-0.5, -1], c: -1.5 },
    l1: { name: '直線 y = 2x + 1', has: ([x, y]) => Math.abs(y - 2 * x - 1) < 1e-9, u: [0, 1], v: [-1, -1], c: 2 },
    ax: { name: 'x 軸 ∪ y 軸', has: ([x, y]) => Math.abs(x) < 1e-9 || Math.abs(y) < 1e-9, u: [1, 0], v: [0, 1], c: -2 },
    q1: { name: '第一象限（x ≥ 0、y ≥ 0）', has: ([x, y]) => x >= -1e-9 && y >= -1e-9, u: [1, 0.5], v: [0.5, 1], c: -1 },
    pa: { name: '拋物線 y = x²', has: ([x, y]) => Math.abs(y - x * x) < 1e-9, u: [1, 1], v: [-1, 1], c: 2 },
  },
  f: x => LM.fmt(x, 2).replace(/^-/, '−'),
  v: p => `(${SSP.f(p[0])}, ${SSP.f(p[1])})`,
};
Labs.reg({
  id: 'subsp', title: '子空間：三個條件一條條檢查', subject: 'la', lessons: ['la-vs'],
  desc: '含零向量、相加還在裡面、乘上數還在裡面。拿具體的向量試，只要有一條不成立就不是子空間',
  form: [{ id: 'set', label: '集合 S（在 ℝ² 裡）', type: 'select', options: Object.entries(SSP.SETS).map(([k, s]) => [k, s.name]), value: 'l1' }],
  presets: [
    { name: '剛剛的選擇：y = 2x + 1', v: { set: 'l1' } },
    { name: '過原點：y = 2x', v: { set: 'l0' } },
    { name: '聯集：x 軸 ∪ y 軸', v: { set: 'ax' } },
    { name: '第一象限', v: { set: 'q1' } },
  ],
  build(v) {
    const S = SSP.SETS[v.set] || SSP.SETS.l1, P = SSP.v, f = SSP.f, F = [], R = [];
    const base = { k: v.set in SSP.SETS ? v.set : 'l1', u: S.u, v: S.v, c: S.c };
    F.push({ ...base, step: 0, R: [], note: `S：${S.name}（${v.set === 'q1' ? '灰色區域' : '粗線'}）。檢查三件事：有零向量、加起來還在、乘上數還在。`, tag: S.name });
    const z = S.has([0, 0]); R.push(z);
    F.push({ ...base, step: 1, R: R.slice(), note: `① 零向量 (0, 0) ${z ? '在 S 上 ✓' : `不在 S 上 ✗：${v.set === 'l1' ? '0 ≠ 2·0 + 1' : '原點不在裡面'}`}。`, tag: z ? '① ✓' : '① ✗' });
    const w = [S.u[0] + S.v[0], S.u[1] + S.v[1]], a = S.has(w); R.push(a);
    F.push({ ...base, step: 2, w, R: R.slice(), note: `② 拿 S 裡的 u = ${P(S.u)}、v = ${P(S.v)}：u + v = ${P(w)}，${a ? '還在 S 上 ✓' : '跑出 S 了 ✗'}。${a ? `（這只是一個例子${v.set === 'l0' ? '；過原點的直線，任兩個相加都還在線上' : ''}。）` : ''}`, tag: a ? '② ✓' : '② ✗' });
    const cu = [S.c * S.u[0], S.c * S.u[1]], b = S.has(cu); R.push(b);
    F.push({ ...base, step: 3, w, cu, R: R.slice(), note: `③ 拿 u = ${P(S.u)} 乘上 c = ${f(S.c)}：c·u = ${P(cu)}，${b ? '還在 S 上 ✓' : '跑出 S 了 ✗'}。`, tag: b ? '③ ✓' : '③ ✗' });
    const ok = R.every(Boolean), bad = ['①', '②', '③'].filter((_, i) => !R[i]);
    F.push({ ...base, step: 3, w, cu, R, done: true, tag: ok ? '是子空間' : '不是子空間',
      note: ok ? `三條都過：${S.name} 是子空間。要證明得對「所有」向量成立；這裡只是用例子驗證。` : `${bad.join('、')} 不成立，只要一條不成立就不是子空間。${v.set === 'l1' ? '其實第 ① 條不過，後面不用看。' : v.set === 'ax' ? '聯集通常不是子空間：兩條軸各自是子空間，合起來加法不封閉。' : v.set === 'q1' ? '乘上負數就跑到第三象限。' : ''}` });
    return F;
  },
  render(f, st) {
    const S = SSP.SETS[f.k], X = x => 30 + (x + 3) * 45, Y = y => 300 - (30 + (y + 3) * 45) + 0, sc = (x, y) => [X(x), 300 - 30 - (y + 3) * 45 + 30];
    const px = x => 30 + (x + 3) * 45, py = y => 30 + (3 - y) * 45;
    let s = LP.mk('ssA');
    for (let i = -3; i <= 3; i++) { s += LM.line(px(i), py(-3), px(i), py(3), i ? 'grid' : 'axis') + LM.line(px(-3), py(i), px(3), py(i), i ? 'grid' : 'axis'); }
    if (f.k === 'l0') s += LM.line(px(-1.5), py(-3), px(1.5), py(3), 'ss-set');
    if (f.k === 'l1') s += LM.line(px(-2), py(-3), px(1), py(3), 'ss-set');
    if (f.k === 'ax') s += LM.line(px(-3), py(0), px(3), py(0), 'ss-set') + LM.line(px(0), py(-3), px(0), py(3), 'ss-set');
    if (f.k === 'q1') s += `<rect x="${px(0)}" y="${py(3)}" width="${px(3) - px(0)}" height="${py(0) - py(3)}" class="ss-area"/>`;
    if (f.k === 'pa') { let d = ''; for (let x = -1.73; x <= 1.731; x += 0.05) d += `${d ? 'L' : 'M'}${px(x)} ${py(x * x)}`; s += `<path d="${d}" class="lm-ln ss-set" fill="none"/>`; }
    const arrow = (p, cls, lab) => { const [x, y] = [px(p[0]), py(p[1])]; return `<line x1="${px(0)}" y1="${py(0)}" x2="${x}" y2="${y}" class="lm-ln ${cls}" ${LP.me('ssA', cls)}/>` + LM.text(x + (p[0] >= 0 ? 8 : -8), y - 6, lab, 'ss-lab', p[0] >= 0 ? 'start' : 'end'); };
    if (f.step >= 1) s += `<circle cx="${px(0)}" cy="${py(0)}" r="6" class="ss-pt ${f.R[0] ? 'ok' : 'bad'}"/>`;
    if (f.step === 2) s += arrow(f.u, '', 'u') + arrow(f.v, '', 'v') + arrow(f.w, f.R[1] ? 'rl' : 'bad', 'u+v');
    if (f.step === 3) s += arrow(f.u, '', 'u') + arrow(f.cu, f.R[2] ? 'rl' : 'bad', `${SSP.f(f.c)}u`);
    const chk = ['含 0', '加法封閉', '乘法封閉'].map((t, i) => `<span class="mn-t ${f.R[i] == null ? '' : f.R[i] ? 'ok' : 'bad'}">${'①②③'[i]} ${t}${f.R[i] == null ? '' : f.R[i] ? ' ✓' : ' ✗'}</span>`).join('');
    st.innerHTML = LM.W(330, 330, s, 'ssp') + `<div class="rb-line">${chk}</div><p class="lm-cap">粗線／灰色區域：集合 S　綠：還在 S 裡　紅：跑出 S</p>`;
  },
});

/* ============ 行程間通訊：共享記憶體 vs 訊息傳遞（作業系統：os-process#5） ============
   同一個環狀緩衝區（n 格最多放 n − 1 個）；差別在誰碰緩衝區、要不要系統呼叫、空／滿時誰負責等。 */
Labs.reg({
  id: 'ipc', title: '行程間通訊：共享記憶體 vs 訊息傳遞', subject: 'os', lessons: ['os-process'],
  desc: '生產者放、消費者拿。共享記憶體直接讀寫、不用系統呼叫，但空／滿要自己等；訊息傳遞每次 send、receive 都進核心，阻塞的 receive 沒訊息就睡',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['shm', '共享記憶體'], ['msg', '訊息傳遞（阻塞）'], ['nb', '訊息傳遞（非阻塞 receive）']], value: 'shm' },
    { id: 'n', label: '緩衝區幾格（最多放 n − 1 個）', type: 'number', value: 6, size: 3 },
    { id: 'ops', label: '依序（P＝生產者放一個，C＝消費者拿一個）', value: 'P P P C P P P P C C', size: 24 },
  ],
  presets: [
    { name: '共享記憶體：放到滿', v: { mode: 'shm', n: 6, ops: 'P P P C P P P P C C' } },
    { name: '訊息傳遞：同樣的順序', v: { mode: 'msg', n: 6, ops: 'P P P C P P P P C C' } },
    { name: '剛剛的選擇：沒有訊息時 receive', v: { mode: 'msg', n: 6, ops: 'C P C' } },
    { name: '非阻塞 receive', v: { mode: 'nb', n: 6, ops: 'C P C' } },
  ],
  build(v) {
    const mode = ['shm', 'msg', 'nb'].includes(v.mode) ? v.mode : 'shm', n = Math.floor(+v.n), ops = String(v.ops).trim().toUpperCase().split(/[\s,，_]+/).filter(Boolean);
    if (!(n >= 3 && n <= 8)) throw new Error('緩衝區用 3～8 格');
    if (!ops.length || ops.length > 14 || ops.some(o => o !== 'P' && o !== 'C')) throw new Error('只用 P 和 C，最多 14 個');
    const buf = Array(n).fill(''), F = [], shm = mode === 'shm';
    let inP = 0, out = 0, next = 0, sys = shm ? 1 : 0, waitP = null, waitC = false, ran = 0;
    const full = () => (inP + 1) % n === out, empty = () => inP === out, L = () => String.fromCharCode(65 + (next++ % 26));
    const put = x => { buf[inP] = x; const at = inP; inP = (inP + 1) % n; return at; }, take = () => { const x = buf[out], at = out; buf[out] = ''; out = (out + 1) % n; return [x, at]; };
    const snap = (note, tag, hl = {}) => F.push({ buf: buf.slice(), inP, out, n, mode, sys, waitP, waitC, hl, note, tag });
    snap(shm ? `OS 先開一塊兩個行程都能直接讀寫的共享記憶體（系統呼叫 1 次），之後放、拿都不經過核心。緩衝區 ${n} 格，最多放 ${n - 1} 個（留一格分辨空和滿）。` : `緩衝區在核心裡（信箱）。每次 send、receive 都是系統呼叫。${mode === 'nb' ? 'receive 是非阻塞的：沒訊息就馬上回來。' : `send、receive 都是阻塞的：信箱滿了（這裡最多 ${n - 1} 封）send 就睡，空了 receive 就睡。`}`, '開始');
    ops.forEach(o => {
      const via = shm ? '' : '（系統呼叫）';
      if (!(o === 'P' ? waitP : waitC)) { ran++; if (!shm) sys++; }
      if (o === 'P') {
        if (waitP) { snap(`生產者還在等，這個 P 先不算。`, '還在等'); return; }
        const x = L();
        if (full()) { waitP = x; snap(`生產者要放 ${x}${shm ? '' : '：send' + via}，但${shm ? '緩衝區' : '信箱'}滿了（(in + 1) % ${n} == out）。${shm ? '共享記憶體要自己處理：生產者得自己停下來等（用號誌的話，號誌操作也是系統呼叫，這裡沒算）。' : '阻塞的 send：生產者睡著，等有空位。'}`, '滿了：等', { full: true }); return; }
        const at = put(x);
        if (waitC) { waitC = false; const [y, a2] = take(); snap(`生產者放 ${x} 到第 ${at} 格${shm ? '' : '：send' + via}。消費者正在等，被叫醒，馬上拿走 ${y}。`, `放 ${x}，叫醒消費者`, { cell: a2, took: y }); return; }
        snap(`生產者放 ${x} 到第 ${at} 格${shm ? '：直接寫共享記憶體，不經過核心' : '：send' + via}。in = ${inP}。`, `放 ${x}`, { cell: at });
      } else {
        if (waitC) { snap('消費者還在等，這個 C 先不算。', '還在等'); return; }
        if (empty()) {
          if (mode === 'nb') { snap(`消費者 receive${via}：沒有訊息，非阻塞，馬上回傳「沒有訊息」，消費者繼續做別的事。`, '沒訊息：馬上回來', { none: true }); return; }
          waitC = true; snap(`${shm ? '消費者要拿，但緩衝區' : `消費者 receive${via}，但信箱`}是空的（in == out）。${shm ? '共享記憶體要自己處理：消費者得自己停下來等（號誌操作也是系統呼叫，這裡沒算）。' : '阻塞的 receive：消費者睡著（waiting），有訊息才回到 ready。'}`, '空了：等', { empty: true }); return;
        }
        const [x, at] = take();
        let extra = '';
        let at2 = null;
        if (waitP) { const y = waitP; waitP = null; at2 = put(y); extra = `生產者等到空位，把 ${y} 放進第 ${at2} 格。`; }
        snap(`消費者拿走第 ${at} 格的 ${x}${shm ? '：直接讀共享記憶體' : '：receive' + via}。out = ${out}。${extra}`, `拿 ${x}`, { cell: at, cell2: at2, took: x });
      }
    });
    F.push({ ...F[F.length - 1], done: true, tag: `系統呼叫 ${sys} 次`,
      note: shm ? `真正做了 ${ran} 次放／拿，系統呼叫只有開共享區的 1 次：快。但滿了、空了要等，都得自己寫同步。` : `真正做了 ${ran} 次放／拿，系統呼叫 ${sys} 次：每次都進核心，比較慢；但等待由 OS 處理${mode === 'nb' ? '（非阻塞的 receive 不等，要自己再試）' : ''}。` });
    return F;
  },
  render(f, st) {
    const row = f.buf.map(x => x || '·');
    // in／out 指標各是一個 data-k：往下一格移的時候滑過去，看得出是「指標在走」
    const mark = f.buf.map((_, i) => [i === f.out ? 'out' : '', i === f.inP ? 'in' : ''].filter(Boolean).map(t => `<span data-k="${t}">${t}</span>`).join(' '));
    const cls = (i, j) => (!j ? '' : i === 0 && (j - 1 === f.hl.cell || j - 1 === f.hl.cell2) ? 'cur' : i === 0 && f.hl.full ? 'ipc-w' : '');
    const who = [['生產者', f.waitP ? `等（手上有 ${f.waitP}）` : '在跑', f.waitP], ['消費者', f.waitC ? '等' : '在跑', f.waitC]];
    st.innerHTML = `<div class="mn-h">${f.mode === 'shm' ? '緩衝區：共享記憶體（兩個行程直接讀寫）' : '緩衝區：核心裡的信箱'}</div>`
      + `<div class="sb-tbl">${htmlTable([['內容', ...row], ['指標', ...mark]], { head: ['格', ...f.buf.map((_, i) => i)], cls })}</div>`
      + `<div class="rb-line">${who.map(([a, b, w]) => `<span class="mn-t ${w ? 'zz' : ''}" data-k="${a}">${a}：${b}</span>`).join('')}<span class="mn-t" data-k="sys">系統呼叫 ${f.sys}</span>${f.hl.took ? `<span class="mn-t ok">拿到 ${f.hl.took}</span>` : ''}${f.hl.none ? '<span class="mn-t">沒有訊息</span>' : ''}</div>`
      + `<p class="lm-cap">${[f.hl.cell != null || f.hl.cell2 != null ? '藍：這一步動到的格子' : '', f.hl.full || f.waitP || f.waitC ? '橘：滿了／在等' : '', f.hl.took ? '綠：消費者拿到的' : '', '點：空格'].filter(Boolean).join('　')}</p>`;
  },
});

/* ============ 執行緒對應模型：一條卡住，誰跟著卡（作業系統：os-process#3） ============
   4 個使用者執行緒、2 顆 CPU。T2 先算 1 格，再呼叫會阻塞的 read()（等 3 格），再算 2 格；其他各算 3 格。 */
const THM = {
  MODES: [['m1', '多對一'], ['mm', '多對多（4 → 2）'], ['11', '一對一']],
  run(mode, nT, cores, blk) {
    const need = Array.from({ length: nT }, (_, i) => (i === 1 ? [1, 2] : [3])), st = need.map(() => ({ seg: 0, left: null, until: -1 }));
    need.forEach((s, i) => { st[i].left = s[0]; });
    const kcap = mode === 'm1' ? 1 : mode === 'mm' ? 2 : nT, q = [...Array(nT).keys()], cols = [];
    let t = 0;
    const done = i => st[i].seg >= need[i].length;
    while (q.some(i => !done(i)) && t < 40) {
      const blocked = st.map((s, i) => !done(i) && s.until >= t);
      const nb = blocked.filter(Boolean).length, cap = mode === 'm1' ? (nb ? 0 : 1) : Math.min(cores, kcap - (mode === 'mm' ? nb : 0));
      const ready = q.filter(i => !done(i) && !blocked[i]), run = ready.slice(0, Math.max(0, cap)), ev = [];
      run.forEach(i => {
        st[i].left--; q.splice(q.indexOf(i), 1); q.push(i);
        if (!st[i].left) { st[i].seg++; if (!done(i)) { st[i].left = need[i][st[i].seg]; st[i].until = t + blk; ev.push(i); } }
      });
      cols.push({ run, blocked: blocked.map((b, i) => b), ev, cap });
      t++;
    }
    return { cols, T: t };
  },
};
Labs.reg({
  id: 'thmap', title: '執行緒對應模型：一條卡住，誰跟著卡', subject: 'os', lessons: ['os-process'],
  desc: '4 個使用者執行緒、2 顆 CPU，T2 中途呼叫會阻塞的 read()。多對一整個行程停住；多對多少一條核心執行緒；一對一其他照跑',
  form: [
    { id: 'mode', label: '', type: 'select', options: THM.MODES, value: 'm1' },
    { id: 'blk', label: 'read() 要等幾格', type: 'number', value: 3, size: 3 },
  ],
  presets: [
    { name: '剛剛的選擇：多對一', v: { mode: 'm1', blk: 3 } },
    { name: '一對一', v: { mode: '11', blk: 3 } },
    { name: '多對多', v: { mode: 'mm', blk: 3 } },
  ],
  build(v) {
    const mode = THM.MODES.some(m => m[0] === v.mode) ? v.mode : 'm1', blk = Math.floor(+v.blk), nT = 4, cores = 2;
    if (!(blk >= 1 && blk <= 6)) throw new Error('等 1～6 格');
    const R = THM.run(mode, nT, cores, blk), F = [], name = THM.MODES.find(m => m[0] === mode)[1], T = k => `T${k + 1}`;
    const all = THM.MODES.map(([k, l]) => [k, l, THM.run(k, nT, cores, blk).T]);
    const kdesc = mode === 'm1' ? '只有 1 條核心執行緒，一次只能用 1 顆 CPU' : mode === 'mm' ? '4 個使用者執行緒共用 2 條核心執行緒' : '每個使用者執行緒各有一條核心執行緒';
    F.push({ R, upto: 0, mode, note: `${name}：${kdesc}。T2 算 1 格後呼叫 read()，要等 ${blk} 格，回來再算 2 格；其他執行緒各算 3 格。`, tag: name });
    R.cols.forEach((c, t) => {
      const b = c.blocked.map((x, i) => (x ? i : -1)).filter(i => i >= 0);
      let s = c.run.length ? `第 ${t + 1} 格：${c.run.map(T).join('、')} 在跑` : `第 ${t + 1} 格：沒人能跑`;
      if (b.length) s += mode === 'm1' ? `。T2 卡在 read()，唯一的核心執行緒也跟著卡住，整個行程停住` : mode === 'mm' ? `。T2 卡在 read()，佔住 1 條核心執行緒，只剩 1 條能用` : `。T2 卡在 read()，只有它自己停`;
      if (c.ev.length) s += `。${c.ev.map(T).join('、')} 呼叫 read()，從下一格開始等 ${blk} 格`;
      F.push({ R, upto: t + 1, mode, note: s + '。', tag: `第 ${t + 1} 格` });
    });
    F.push({ R, upto: R.cols.length, mode, all, done: true, tag: `${R.T} 格`, note: `${name}總共花了 ${R.T} 格。${mode === 'm1' ? '核心只看到一條執行緒：T2 一阻塞，全部停；而且永遠只用 1 顆 CPU。' : mode === 'mm' ? 'T2 阻塞時還有另一條核心執行緒能跑別人，只是少了一半。' : R.cols.every(c => c.run.length === cores) ? 'T2 阻塞不影響別人，兩顆 CPU 一直有事做。' : 'T2 阻塞不影響別人，其他執行緒照跑；CPU 閒著只是因為剩下的工作不夠分。'}` });
    return F;
  },
  render(f, st) {
    const cols = f.R.cols, n = cols.length;
    const head = ['', ...cols.map((_, t) => t + 1)];
    const cpuRows = [0, 1].map(k => [`CPU${k}`, ...cols.map((c, t) => (t < f.upto ? (c.run[k] != null ? `T${c.run[k] + 1}` : '·') : ''))]);
    const wait = ['等 I/O', ...cols.map((c, t) => (t < f.upto ? c.blocked.map((b, i) => (b ? `T${i + 1}` : '')).filter(Boolean).join('') : ''))];
    const cls = (i, j) => {
      if (!j || j > f.upto) return '';
      if (i === 2) return cols[j - 1].blocked.some(Boolean) ? 'th-w' : '';
      const c = cols[j - 1]; if (c.run[i] == null) return f.mode === 'm1' && c.blocked.some(Boolean) ? 'flt' : 'sl-e';
      return j === f.upto && !f.done ? 'cur' : '';
    };
    let h = `<div class="sb-tbl th-g">${htmlTable([...cpuRows, wait], { head, cls })}</div>`;
    if (f.all) { const best = Math.min(...f.all.map(x => x[2])); h += `<div class="sb-tbl sb-fu">${htmlTable(f.all.map(([k, l, T]) => [`${l.replace(/（(.+)）/, ' $1')}${k === f.mode ? '（這次）' : ''}`, `${T} 格`]), { head: ['同樣的工作', '做完要幾格'], cls: i => (f.all[i][2] === best ? 'ok' : '') })}</div>`; }
    const seen = cols.slice(0, f.upto), last = seen[seen.length - 1];
    const lg = [!f.done && last && last.run.length ? '藍：這一格' : '', seen.some(c => c.run.length < 2) ? '點：CPU 閒著' : '', f.mode === 'm1' && seen.some(c => c.blocked.some(Boolean)) ? '紅：整個行程被卡住' : '', seen.some(c => c.blocked.some(Boolean)) ? '橘：在等 read()' : '', f.all ? '綠：最快' : ''].filter(Boolean).join('　');
    st.innerHTML = h + `<p class="lm-cap">${lg}</p>`;
  },
});

/* ============ 變數變換與減一遞迴：一層一層攤開看（演算法：al-recurrence#4） ============
   √n 型：n = 2^m，開根號＝位數 m 除以 2，所以跟 S(m) 的遞迴樹一模一樣。
   減一型：每層只少 1，要 n 層；兩個 T(n−1) 時每層個數翻倍。 */
const VSB = {
  sup: n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''),
  RECS: [
    ['r2', 'T(n) = 2T(√n) + lg n'],
    ['r1', 'T(n) = T(√n) + 1'],
    ['d1', 'T(n) = T(n−1) + n'],
    ['d2', 'T(n) = 2T(n−1) + 1'],
  ],
  TEX: { r2: 'T(n)=2T(\\sqrt n)+\\lg n', r1: 'T(n)=T(\\sqrt n)+1', d1: 'T(n)=T(n-1)+n', d2: 'T(n)=2T(n-1)+1' },
  // 每一層：size 字串、m（√ 型才有）、個數、每個花多少
  levels(rec, k, n) {
    const L = [];
    if (rec === 'r2' || rec === 'r1') {
      const a = rec === 'r2' ? 2 : 1;
      for (let i = 0, m = k; ; i++, m /= 2) {
        const leaf = m === 1, cnt = a ** i, each = leaf ? 1 : rec === 'r2' ? m : 1;
        L.push({ size: m === 1 ? '2' : `2${VSB.sup(m)} = ${(2 ** m).toLocaleString('en-US')}`, m, cnt, each, leaf });
        if (leaf) break;
      }
    } else {
      const a = rec === 'd2' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const s = n - i, leaf = s === 1, cnt = a ** i, each = rec === 'd1' ? s : 1;
        L.push({ size: String(s), cnt, each, leaf });
      }
    }
    return L;
  },
};
Labs.reg({
  id: 'varsub', title: '變數變換與減一遞迴：一層一層攤開看', subject: 'al', lessons: ['al-recurrence'],
  desc: 'T(√n) 型：令 m = lg n，每層開根號＝位數減半，跟 S(m) 的遞迴樹一模一樣，只要 lg lg n 層。T(n−1) 型：要 n 層，兩個 T(n−1) 每層翻倍',
  form: [
    { id: 'rec', label: '', type: 'select', options: VSB.RECS, value: 'r2' },
    { id: 'k', label: '√n 型：n = 2 的幾次方', type: 'select', options: [['4', '2⁴'], ['8', '2⁸'], ['16', '2¹⁶']], value: '16' },
    { id: 'n', label: 'n−1 型：n', type: 'number', value: 6, size: 3 },
  ],
  presets: [
    { name: 'T(n) = 2T(√n) + lg n', v: { rec: 'r2', k: '16', n: 6 } },
    { name: 'T(n) = T(√n) + 1', v: { rec: 'r1', k: '16', n: 6 } },
    { name: 'T(n) = T(n−1) + n', v: { rec: 'd1', k: '16', n: 8 } },
    { name: '剛剛的選擇：T(n) = 2T(n−1) + 1', v: { rec: 'd2', k: '16', n: 6 } },
  ],
  build(v) {
    const rec = VSB.RECS.some(r => r[0] === v.rec) ? v.rec : 'r2', sq = rec[0] === 'r';
    const k = [4, 8, 16].includes(+v.k) ? +v.k : 16, n = Math.floor(+v.n);
    if (!sq && !(n >= 2 && n <= 10)) throw new Error('n 用 2～10');
    const name = `$${VSB.TEX[rec]}$`, L = VSB.levels(rec, k, n), F = [];
    const base = { rec, sq, k, n, L };
    const total = L.reduce((s, l) => s + l.cnt * l.each, 0);
    if (sq) {
      const sm = rec === 'r2' ? '$S(m)=2S(m/2)+m$' : '$S(m)=S(m/2)+1$';
      F.push({ ...base, upto: 0, note: `${name}，n = 2${VSB.sup(k)}。令 m = lg n = ${k}：√n = 2${VSB.sup(k / 2)}，位數 m 變成 m/2。所以這棵遞迴樹就是 ${sm} 的樹。基底：n = 2（m = 1）花 1。`, tag: rec === 'r2' ? 'S(m) = 2S(m/2) + m' : 'S(m) = S(m/2) + 1' });
    } else {
      F.push({ ...base, upto: 0, note: `${name}，n = ${n}，T(1) = 1。沒有「切一半」，子問題每次只少 1：直接一層一層展開。`, tag: `n = ${n}` });
    }
    L.forEach((l, i) => {
      let s;
      if (sq) {
        s = l.leaf
          ? `第 ${i} 層：大小 2，m = 1，到底了。${l.cnt} 個基底，每個花 1，這層 ${l.cnt}。`
          : `第 ${i} 層：大小 ${l.size}，位數 m = ${l.m}${i ? `（上一層的一半）` : ''}。${l.cnt} 個子問題，每個花 ${rec === 'r2' ? `lg ${(2 ** l.m).toLocaleString('en-US')} = ${l.m}` : '1'}，這層共 ${l.cnt * l.each}。`;
      } else {
        s = l.leaf
          ? `第 ${i} 層：大小 1，到底了。${l.cnt} 個，每個花 1，這層 ${l.cnt}。`
          : `第 ${i} 層：大小 ${l.size}。${l.cnt} 個子問題，每個花 ${l.each}，這層 ${l.cnt * l.each}${rec === 'd2' && i ? `（上一層的 2 倍）` : ''}。`;
      }
      F.push({ ...base, upto: i + 1, note: s, tag: `第 ${i} 層` });
    });
    const depth = L.length - 1;
    let end;
    if (rec === 'r2') end = `共 ${L.length} 層、每層都是 ${k}：總共 ${total} = m·lg m + m。換回 n：Θ(lg n · lg lg n)。對照 T(n/2) 要切 ${k} 次才到底，√n 只要 lg m = ${depth} 次。`;
    else if (rec === 'r1') end = `每層花 1，共 ${L.length} 層：總共 ${total}。開根號 ${depth} 次就到底（${depth} = lg m = lg lg n），所以 Θ(lg lg n)。`;
    else if (rec === 'd1') end = `共 ${n} 層，花費 ${L.map(l => l.each).join(' + ')} = ${total} = n(n+1)/2：Θ(n²)。`;
    else end = `共 ${n} 層，每層翻倍：${n <= 4 ? L.map(l => l.cnt).join(' + ') : `1 + 2 + … + 2${VSB.sup(n - 1)}`} = ${total} = 2${VSB.sup(n)} − 1：Θ(2ⁿ)。n 每多 1，總花費就多一倍。`;
    F.push({ ...base, upto: L.length, total, done: true, note: end, tag: `總共 ${total}` });
    return F;
  },
  render(f, st) {
    const rows = f.L.slice(0, f.upto).map((l, i) => (f.sq ? [i, l.size, l.m, l.cnt, l.each, l.cnt * l.each] : [i, l.size, l.cnt, l.each, l.cnt * l.each]));
    if (f.done) rows.push(f.sq ? ['', '', '', '', '總共', f.total] : ['', '', '', '總共', f.total]);
    const last = rows.length - 1, mc = f.sq ? 2 : -1;
    const cls = (i, j) => (f.done && i === last && j === rows[0].length - 1 ? 'ok' : !f.done && i === f.upto - 1 ? 'cur' : '');
    const head = f.sq ? ['層', '大小 n', 'm = lg n', '幾個', '每個花', '這層'] : ['層', '大小', '幾個', '每個花', '這層'];
    st.innerHTML = `<div class="sb-tbl vs-t${mc > 0 ? ' vs-sq' : ''}">${rows.length ? htmlTable(rows, { head, cls }) : htmlTable([], { head })}</div>`
      + `<p class="lm-cap">${f.done ? '綠：總花費' : f.upto ? '藍：剛展開的這一層' : '按下一步，一層一層展開'}</p>`;
  },
});

/* ============ 偽多項式：Subset-sum 的 n·W 表（演算法：al-np#3） ============
   表有 (n+1)·(W+1) 格，看起來是多項式；但 W 寫成二進位只有 lg W 個位元，
   W 每多 1 個位元，表就寬一倍。這就是「弱 NP-complete」。 */
const PSP = {
  big: x => (x < 1e6 ? x.toLocaleString('en-US') : `${(x / 10 ** Math.floor(Math.log10(x))).toFixed(1)}×10${String(Math.floor(Math.log10(x))).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`),
  run(a, W) {
    const R = [Array.from({ length: W + 1 }, (_, s) => s === 0)];
    a.forEach((x, i) => { const p = R[i]; R.push(p.map((ok, s) => ok || (s >= x && p[s - x]))); });
    let pick = null;
    if (R[a.length][W]) { pick = []; for (let i = a.length, s = W; i > 0; i--) if (!R[i - 1][s]) { pick.unshift(i - 1); s -= a[i - 1]; } }
    return { R, pick };
  },
};
Labs.reg({
  id: 'pseudo', title: '偽多項式：Subset-sum 的 n·W 表', subject: 'al', lessons: ['al-np'],
  desc: '用 DP 判斷能不能挑幾個數湊出 W：表有 (n+1)·(W+1) 格。看起來是多項式，但 W 只要 lg W 個位元就寫得下，W 多 1 個位元表就寬一倍',
  form: [
    { id: 'a', label: '數字（空白隔開，最多 6 個，每個 1～15）', type: 'text', value: '3 5 7 2', size: 14 },
    { id: 'W', label: '目標 W（1～15）', type: 'number', value: 12, size: 3 },
  ],
  presets: [
    { name: '湊得到：3 5 7 2，W = 12', v: { a: '3 5 7 2', W: 12 } },
    { name: '湊不到：4 6 8，W = 11', v: { a: '4 6 8', W: 11 } },
  ],
  build(v) {
    const z = t => String(t).replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xfee0));
    const a = z(v.a).trim().split(/[\s,，、]+/).filter(Boolean).map(Number), W = Math.floor(+z(v.W));
    if (!a.length || a.length > 6 || a.some(x => !Number.isInteger(x) || x < 1 || x > 15)) throw new Error('數字：1～6 個整數，每個 1～15');
    if (!(W >= 1 && W <= 15)) throw new Error('W 用 1～15（表才放得下）');
    const n = a.length, { R, pick } = PSP.run(a, W), F = [], cells = (n + 1) * (W + 1);
    const base = { a, W, R };
    F.push({ ...base, upto: 1, note: `數字 ${a.join('、')}，能不能挑幾個加起來剛好 ${W}？表的第 i 列第 s 欄：用前 i 個數能不能湊出 s。第 0 列：什麼都不挑，只湊得出 0。`, tag: '第 0 列' });
    a.forEach((x, i) => {
      const nw = R[i + 1].map((ok, s) => ok && !R[i][s]).reduce((l, b, s) => (b ? [...l, s] : l), []);
      F.push({ ...base, upto: i + 2, cur: i + 1, nw: nw.length, note: `第 ${i + 1} 列加入 ${x}：上一列湊得出的，這列照抄；上一列的 s 湊得出，這列的 s + ${x} 也湊得出。${nw.length ? `新增 ${nw.join('、')}（藍）。` : '沒有新增。'}`, tag: `加入 ${x}` });
    });
    const ok = R[n][W];
    F.push({ ...base, upto: n + 1, ans: true, note: ok ? `最後一列第 ${W} 欄是 ✓：湊得到，${pick.length > 1 ? `挑 ${pick.map(i => a[i]).join(' + ')} = ${W}` : `只挑 ${a[pick[0]]} 就剛好`}。整張表 ${n + 1} × ${W + 1} = ${cells} 格，每格 O(1)：O(nW)。` : `最後一列第 ${W} 欄是空的：湊不到。整張表 ${n + 1} × ${W + 1} = ${cells} 格，每格 O(1)：O(nW)。`, tag: ok ? '湊得到' : '湊不到' });
    const bits = [4, 8, 16, 32].map(b => ({ b, Wm: 2 ** b - 1, len: (n + 1) * b, cells: (n + 1) * 2 ** b }));
    F.push({ ...base, upto: n + 1, ans: true, bits, done: true, note: `O(nW) 不算多項式：輸入的長度是位元數。W 寫成二進位只要 lg W 個位元，位數多 1，W 就大一倍，表也寬一倍。下表每列位數加倍：輸入只長一倍，格數卻變成平方（16 → 32 位元，格數多了 65,536 倍）。所以 Subset-sum、0/1 背包是「弱」NPC；TSP 這種「強」NPC 連這種偽多項式解法都沒有（除非 P = NP）。`, tag: '位數 vs 格數' });
    return F;
  },
  render(f, st) {
    const W = f.W, last = f.a.length;
    const rows = f.R.slice(0, f.upto).map((r, i) => [i ? `+${f.a[i - 1]}` : '{ }', ...r.map(b => (b ? '✓' : ''))]);
    const cls = (i, j) => {
      if (!j) return '';
      const s = j - 1, on = f.R[i][s];
      if (f.ans && i === last && s === W) return on ? 'ok' : 'flt';
      if (i === f.cur && on && !f.R[i - 1][s]) return 'cur';
      return on ? 'ps-on' : '';
    };
    let h = `<div class="sb-tbl ps-t">${htmlTable(rows, { head: ['', ...Array.from({ length: W + 1 }, (_, s) => s)], cls })}</div>`;
    if (f.bits) h += `<div class="sb-tbl sb-fu">${htmlTable(f.bits.map(x => [`${x.b} 位元`, PSP.big(x.Wm), `${x.len} 位元`, PSP.big(x.cells)]), { head: ['W 的位數', 'W 最大', '輸入長度', '表的格數'], cls: (i, j) => (j === 3 && i === f.bits.length - 1 ? 'flt' : '') })}</div>`;
    const lg = [f.cur && f.nw ? '藍：這列新湊出的' : '', f.ans ? (f.R[last][W] ? '綠：湊得到' : '紅：湊不到') : '', f.bits ? '紅：格數爆掉' : ''].filter(Boolean);
    st.innerHTML = h + `<p class="lm-cap">${['✓：湊得出這個和', ...lg].join('　')}</p>`;
  },
});

/* ============ 功耗與晶粒成本（計組：co-perf#4） ============
   功耗：P ∝ 核心數 · C · V² · f，一個因素一個因素乘上去。
   成本：同一片晶圓、同一批缺陷，晶粒面積加倍：切得少、又更容易被缺陷打中。 */
const PWR = {
  f: x => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(3).replace(/\.?0+$/, '')),
  // 晶圓：直徑 300 mm；缺陷位置固定（同一批缺陷），比較才公平
  defects(k) {
    let s = 12345; const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), D = [];
    for (let i = 0; i < k; i++) { const rr = 150 * Math.sqrt(r()), th = 2 * Math.PI * r(); D.push([rr * Math.cos(th), rr * Math.sin(th)]); }
    return D;
  },
  wafer(A, D) {
    const d = Math.sqrt(A), N = Math.ceil(150 / d) + 1, dies = [];
    for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
      const x0 = i * d, y0 = j * d, x1 = x0 + d, y1 = y0 + d;
      if ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => x * x + y * y <= 150 * 150)) {
        dies.push({ x0, y0, d, bad: D.some(([x, y]) => x >= x0 && x < x1 && y >= y0 && y < y1) });
      }
    }
    const good = dies.filter(z => !z.bad).length;
    return { A, d, dies, good, yld: good / dies.length };
  },
  svgWafer(w, cx, D, show) {
    const k = 78 / 150, cy = 86;
    let b = `<circle class="pw-waf" cx="${cx}" cy="${cy}" r="78"/>`;
    w.dies.forEach(z => { b += `<rect class="pw-die${show >= 2 && z.bad ? ' bad' : ''}" x="${(cx + z.x0 * k).toFixed(1)}" y="${(cy + z.y0 * k).toFixed(1)}" width="${(z.d * k).toFixed(1)}" height="${(z.d * k).toFixed(1)}"/>`; });
    if (show >= 2) D.forEach(([x, y]) => { b += `<circle class="pw-def" cx="${(cx + x * k).toFixed(1)}" cy="${(cy + y * k).toFixed(1)}" r="1.6"/>`; });
    return b + LM.text(cx, 178, `${w.A} mm²`, 'lm-lab');
  },
};
Labs.reg({
  id: 'power', title: '功耗與晶粒成本', subject: 'co', lessons: ['co-perf'],
  desc: '動態功耗 ∝ 核心數·C·V²·f：一個因素一個因素乘上去，電壓是平方。晶粒面積加倍：一片晶圓切得更少、又更容易碰到缺陷，成本超過兩倍',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['pw', '功耗'], ['cost', '晶粒成本']], value: 'pw' },
    { id: 'C', label: '電容 C ×', type: 'number', value: 1, size: 4 },
    { id: 'V', label: '電壓 V ×', type: 'number', value: 0.85, size: 4 },
    { id: 'f', label: '時脈 f ×', type: 'number', value: 0.85, size: 4 },
    { id: 'n', label: '核心數', type: 'select', options: [['1', '1'], ['2', '2'], ['4', '4']], value: '1' },
    { id: 'A', label: '晶粒成本：面積（mm²）', type: 'select', options: [['100', '100'], ['200', '200'], ['400', '400']], value: '200' },
  ],
  presets: [
    { name: '剛剛的寫：電壓、時脈都降 15%', v: { mode: 'pw', C: 1, V: 0.85, f: 0.85, n: '1', A: '200' } },
    { name: '時脈拉高 1.5 倍、電壓也跟著拉', v: { mode: 'pw', C: 1, V: 1.5, f: 1.5, n: '1', A: '200' } },
    { name: '兩顆核心、時脈不變', v: { mode: 'pw', C: 1, V: 1, f: 1, n: '2', A: '200' } },
    { name: '剛剛的選擇：晶粒面積變兩倍', v: { mode: 'cost', C: 1, V: 1, f: 1, n: '1', A: '200' } },
    { name: '例題：C、V 都乘 0.85', kp: 'co-perf#4', v: { mode: 'pw', C: 0.85, V: 0.85, f: 1, n: '1' } },
  ],
  build(v) {
    const F = [];
    if (v.mode === 'cost') {
      const A = [100, 200, 400].includes(+v.A) ? +v.A : 200, D = PWR.defects(40), w1 = PWR.wafer(A, D), w2 = PWR.wafer(2 * A, D);
      const base = { mode: 'cost', w1, w2, D }, c1 = 5000 / w1.good, c2 = 5000 / w2.good;
      F.push({ ...base, show: 1, note: `同一片 300 mm 晶圓，晶粒 ${A} mm² 對 ${2 * A} mm²。只算完整落在圓裡的：左邊切出 ${w1.dies.length} 顆，右邊 ${w2.dies.length} 顆。面積兩倍，顆數${w2.dies.length * 2 < w1.dies.length ? '比一半還少' : '大約一半'}（邊緣浪費得更多）。`, tag: '每片幾顆' });
      F.push({ ...base, show: 2, note: `晶圓上有 ${D.length} 個缺陷（紅點），碰到缺陷的晶粒就壞掉。左邊壞 ${w1.dies.length - w1.good} 顆，良率 ${(w1.yld * 100).toFixed(0)}%；右邊壞 ${w2.dies.length - w2.good} 顆，良率 ${(w2.yld * 100).toFixed(0)}%。晶粒越大，越容易被打中。`, tag: '良率' });
      F.push({ ...base, show: 3, c1, c2, done: true, note: `一片晶圓 5,000 美元，成本 = 晶圓成本 ÷ 好的顆數：左邊 ${c1.toFixed(1)} 美元，右邊 ${c2.toFixed(1)} 美元，是 ${(c2 / c1).toFixed(1)} 倍。顆數變少、良率又下降，兩個效果相乘，超過兩倍。`, tag: `${(c2 / c1).toFixed(1)} 倍` });
      return F;
    }
    const C = +v.C, V = +v.V, f = +v.f, n = [1, 2, 4].includes(+v.n) ? +v.n : 1;
    for (const [x, nm] of [[C, 'C'], [V, 'V'], [f, 'f']]) if (!(x >= 0.1 && x <= 3)) throw new Error(`${nm} 的倍數用 0.1～3`);
    const steps = [['原本', 1, '']];
    let p = 1;
    if (C !== 1) { p *= C; steps.push([`C × ${PWR.f(C)}`, p, `電容是 ${PWR.f(C)} 倍：功耗也是 ${PWR.f(C)} 倍。`]); }
    if (V !== 1) { p *= V * V; steps.push([`V² × ${PWR.f(V)}²`, p, `電壓是 ${PWR.f(V)} 倍，但功耗看 V²：乘上 ${PWR.f(V)}² = ${PWR.f(V * V)}。`]); }
    if (f !== 1) { p *= f; steps.push([`f × ${PWR.f(f)}`, p, `時脈是 ${PWR.f(f)} 倍：功耗也乘 ${PWR.f(f)}。`]); }
    if (n !== 1) { p *= n; steps.push([`${n} 顆核心`, p, `${n} 顆核心一起跑：功耗乘 ${n}。`]); }
    const base = { mode: 'pw', steps };
    F.push({ ...base, upto: 1, note: `動態功耗 P ∝ 核心數 · C · V² · f。從原本的 1 開始，一個因素一個因素乘上去。`, tag: 'P = 1' });
    steps.slice(1).forEach((s, i) => F.push({ ...base, upto: i + 2, note: `${s[2]}現在是原本的 ${PWR.f(s[1])} 倍。`, tag: `× ${PWR.f(s[1] / steps[i][1])}` }));
    const perf = f * n, pp = p / perf;
    const end = `功耗是原本的 ${PWR.f(p)} 倍${p < 1 ? `，省了 ${((1 - p) * 100).toFixed(0)}%` : ''}。效能${n > 1 ? `最多是 ${PWR.f(perf)} 倍（程式要能平行，${n} 顆核心都有事做）` : `大約跟時脈一樣是 ${PWR.f(perf)} 倍`}，每份效能要花的功耗${Math.abs(pp - 1) < 1e-9 ? '跟原本一樣' : `是 ${PWR.f(pp)} 倍`}。`
      + (V === f && V > 1 && C === 1 && n === 1 ? '提高時脈要跟著拉電壓，功耗是三次方成長——這就是功耗牆。' : n > 1 && V === 1 && f === 1 && C === 1 ? '功耗跟效能一起線性成長：所以業界改放多核。' : V < 1 && p < 1 ? '電壓降一點，功耗降很多：平方的威力。' : '');
    F.push({ ...base, upto: steps.length, p, perf, done: true, note: end, tag: `P × ${PWR.f(p)}` });
    return F;
  },
  render(f, st) {
    if (f.mode === 'cost') {
      const b = PWR.svgWafer(f.w1, 88, f.D, f.show) + PWR.svgWafer(f.w2, 252, f.D, f.show);
      let h = LM.W(340, 190, b, 'pw-w');
      if (f.show >= 2) {
        const rows = [f.w1, f.w2].map((w, i) => [`${w.A} mm²`, w.dies.length, w.good, `${(w.yld * 100).toFixed(0)}%`, f.c1 ? `$${(i ? f.c2 : f.c1).toFixed(1)}` : '']);
        h += `<div class="sb-tbl sb-fu">${htmlTable(rows, { head: ['晶粒', '每片', '好的', '良率', '每顆成本'], cls: (i, j) => (f.done && j === 4 ? (i ? 'flt' : 'ok') : '') })}</div>`;
      }
      st.innerHTML = h + `<p class="lm-cap">${['灰：完整的晶粒', f.show >= 2 ? '紅：被缺陷打中的' : '', f.done ? '表：綠＝每顆比較便宜　紅＝比較貴' : ''].filter(Boolean).join('　')}</p>`;
      return;
    }
    const S = f.steps.slice(0, f.upto), mx = Math.max(1, ...f.steps.map(s => s[1]));
    const last = f.upto - 1;
    const rows = S.map((s, i) => {
      const c = i === last && i ? (f.done ? (s[1] < 1 - 1e-9 ? 'ok' : s[1] > 1 + 1e-9 ? 'bad' : '') : 'cur') : '';
      return `<div class="pw-row"><span class="pw-l">${s[0]}</span><span class="pw-bar ${c}"><i style="width:${(s[1] / mx * 100).toFixed(1)}%"></i></span><span class="pw-v">${PWR.f(s[1])}</span></div>`;
    }).join('');
    const one = `<span class="pw-one" style="left:${(1 / mx * 100).toFixed(1)}%"></span>`;
    const pp = f.done ? f.p / f.perf : 0;
    const tb = f.done ? `<div class="sb-tbl sb-fu">${htmlTable([[PWR.f(f.p), PWR.f(f.perf), PWR.f(pp)]], { head: ['功耗 ×', '效能 ×（最多）', '每份效能的功耗 ×'], cls: (i, j) => (j === 2 ? (pp <= 1 + 1e-9 ? 'ok' : 'flt') : '') })}</div>` : '';
    const lg = f.done ? [f.p < 1 - 1e-9 ? '綠：比原本省電' : f.p > 1 + 1e-9 ? '紅：比原本耗電' : '灰：跟原本一樣', pp <= 1 + 1e-9 ? '綠：每份效能沒有更耗電' : '紅：每份效能更耗電'] : f.upto > 1 ? ['藍：剛乘上去的這一步'] : ['灰：原本的功耗'];
    st.innerHTML = `<div class="pw-g"><div class="pw-hd"><span></span><span class="pw-ax">${one}功耗（原本 = 1）</span><span></span></div>${rows}</div>` + tb
      + `<p class="lm-cap">${[...new Set(lg)].join('　')}　虛線：原本的 1</p>`;
  },
});

/* ============ 指令編碼：一欄一欄填成 32 位元（計組：co-datapath#1） ============
   MIPS：R／I／J；RISC-V：R／I／S／B。分支、跳躍另外算目標位址。 */
const ENC = {
  MR: { zero: 0, at: 1, v0: 2, v1: 3, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11, t4: 12, t5: 13, t6: 14, t7: 15, s0: 16, s1: 17, s2: 18, s3: 19, s4: 20, s5: 21, s6: 22, s7: 23, t8: 24, t9: 25, k0: 26, k1: 27, gp: 28, sp: 29, fp: 30, ra: 31 },
  RR: { zero: 0, ra: 1, sp: 2, gp: 3, tp: 4, t0: 5, t1: 6, t2: 7, s0: 8, fp: 8, s1: 9, a0: 10, a1: 11, a2: 12, a3: 13, a4: 14, a5: 15, a6: 16, a7: 17, s2: 18, s3: 19, s4: 20, s5: 21, s6: 22, s7: 23, s8: 24, s9: 25, s10: 26, s11: 27, t3: 28, t4: 29, t5: 30, t6: 31 },
  bin: (v, w) => (((v % 2 ** w) + 2 ** w) % 2 ** w).toString(2).padStart(w, '0'),
  N: x => (x < 0 ? '−' + -x : String(x)),
  hex: (v, d = 8) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(d, '0'),
  num(t) { t = String(t).trim().replace('−', '-'); const neg = t.startsWith('-'), b = neg ? t.slice(1) : t; const v = /^0x[0-9a-f]+$/i.test(b) ? parseInt(b, 16) : /^\d+$/.test(b) ? +b : NaN; return neg ? -v : v; },
  reg(t, rv) {
    const s = String(t).trim();
    if (rv) { const m = /^x(\d+)$/.exec(s); const v = m ? +m[1] : ENC.RR[s]; if (v == null || v > 31) throw new Error(`看不懂暫存器 ${s}（RISC-V 寫 x0～x31 或 t0、s1、a0 這種名字）`); return v; }
    const m = /^\$(\w+)$/.exec(s); if (!m) throw new Error(`MIPS 暫存器要用 $ 開頭：${s}`);
    const v = /^\d+$/.test(m[1]) ? +m[1] : ENC.MR[m[1]]; if (v == null || v > 31) throw new Error(`看不懂暫存器 ${s}`); return v;
  },
  mem(t) { const m = /^(-?\w+)\((.+)\)$/.exec(String(t).trim()); if (!m) throw new Error(`位移要寫成 8($t1) 這種樣子：${t}`); return [ENC.num(m[1]), m[2]]; },
  // 每一欄：[名稱, 位元數, 值, 說明]
  parse(asm, pc) {
    const t = asm.trim().replace(/\s+/g, ' '), sp = t.indexOf(' '), op = (sp < 0 ? t : t.slice(0, sp)).toLowerCase(), args = sp < 0 ? [] : t.slice(sp + 1).split(',').map(x => x.trim());
    const rv = !/\$/.test(t) && op !== 'j';  // 有 $ 是 MIPS；j 沒有暫存器，也當 MIPS
    const need = k => { if (args.length !== k) throw new Error(`${op} 要 ${k} 個運算元`); };
    const imm = (v, w, sg = true) => { if (!Number.isInteger(v)) throw new Error('立即值要是整數'); const lo = sg ? -(2 ** (w - 1)) : 0, hi = sg ? 2 ** (w - 1) - 1 : 2 ** w - 1; if (v < lo || v > hi) throw new Error(`立即值 ${ENC.N(v)} 放不進 ${w} 位元（${ENC.N(lo)}～${hi}）`); return v; };
    const R = x => ENC.reg(x, rv), nm = x => '`' + x.trim() + '`', cb = x => '`' + x.trim() + '`';
    if (!rv) {
      const fn = { add: 32, sub: 34, and: 36, or: 37, slt: 42 }, io = { addi: 8, lw: 35, sw: 43, beq: 4, bne: 5 };
      if (fn[op] != null) { need(3); return { isa: 'MIPS', type: 'R', why: '三個暫存器做運算', F: [['op', 6, 0, 'R 型的 op 都是 0'], ['rs', 5, R(args[1]), nm(args[1])], ['rt', 5, R(args[2]), nm(args[2])], ['rd', 5, R(args[0]), `${nm(args[0])}（結果放這）`], ['shamt', 5, 0, '不是移位，填 0'], ['funct', 6, fn[op], `${op} 的 funct`]] }; }
      if (op === 'sll') { need(3); const sh = imm(ENC.num(args[2]), 5, false); return { isa: 'MIPS', type: 'R', why: '移位：用 shamt 放移幾位', F: [['op', 6, 0, 'R 型的 op 都是 0'], ['rs', 5, 0, '不用，填 0'], ['rt', 5, R(args[1]), nm(args[1])], ['rd', 5, R(args[0]), `${nm(args[0])}（結果放這）`], ['shamt', 5, sh, `移 ${sh} 位`], ['funct', 6, 0, 'sll 的 funct']] }; }
      if (op === 'lw' || op === 'sw') { need(2); const [off, b] = ENC.mem(args[1]); return { isa: 'MIPS', type: 'I', why: '有常數（位移）', F: [['op', 6, io[op], `${op} 的 op`], ['rs', 5, R(b), `${cb(b)}（基底）`], ['rt', 5, R(args[0]), `${nm(args[0])}（${op === 'lw' ? '讀到這' : '要存的值'}）`], ['immediate', 16, imm(off, 16), `位移 ${ENC.N(off)}`]] }; }
      if (op === 'addi') { need(3); const v = imm(ENC.num(args[2]), 16); return { isa: 'MIPS', type: 'I', why: '有常數', F: [['op', 6, 8, 'addi 的 op'], ['rs', 5, R(args[1]), nm(args[1])], ['rt', 5, R(args[0]), `${nm(args[0])}（結果放這）`], ['immediate', 16, v, `常數 ${ENC.N(v)}`]] }; }
      if (op === 'beq' || op === 'bne') { need(3); const v = imm(ENC.num(args[2]), 16); return { isa: 'MIPS', type: 'I', why: '比兩個暫存器、常數是要跳幾條指令', br: { off: v, tgt: pc + 4 + v * 4 }, F: [['op', 6, io[op], `${op} 的 op`], ['rs', 5, R(args[0]), nm(args[0])], ['rt', 5, R(args[1]), nm(args[1])], ['immediate', 16, v, `跳 ${ENC.N(v)} 條指令`]] }; }
      if (op === 'j' || op === 'jal') {
        need(1); const tg = ENC.num(args[0]);
        if (!Number.isInteger(tg) || tg < 0 || tg > 0xffffffff) throw new Error('j 後面寫目標位址，例如 0x00400020');
        if (tg % 4) throw new Error('目標位址要是 4 的倍數');
        const hi = Math.floor((pc + 4) / 2 ** 28), thi = Math.floor(tg / 2 ** 28);
        if (hi !== thi) throw new Error(`跳不到：PC+4 的最高 4 位元是 ${hi.toString(16)}、目標是 ${thi.toString(16)}；j 只能在同一個 256 MB 區塊裡跳`);
        const a = (tg / 4) % 2 ** 26;
        return { isa: 'MIPS', type: 'J', why: '只放一個位址', jp: { tg, a, hi }, F: [['op', 6, op === 'j' ? 2 : 3, `${op} 的 op`], ['address', 26, a, `目標 ÷ 4 = ${ENC.hex(a, 7)}`]] };
      }
      throw new Error(`MIPS 這裡支援 add sub and or slt sll addi lw sw beq bne j jal；看不懂 ${op}`);
    }
    const r3 = { add: [0, 0], sub: [32, 0], sll: [0, 1], slt: [0, 2], or: [0, 6], and: [0, 7] };
    if (r3[op]) { need(3); return { isa: 'RISC-V', type: 'R', why: '三個暫存器做運算', F: [['funct7', 7, r3[op][0], op === 'sub' ? 'sub 是 0100000' : '填 0'], ['rs2', 5, R(args[2]), nm(args[2])], ['rs1', 5, R(args[1]), nm(args[1])], ['funct3', 3, r3[op][1], `${op} 的 funct3`], ['rd', 5, R(args[0]), `${nm(args[0])}（結果放這）`], ['opcode', 7, 51, 'R 型運算']] }; }
    if (op === 'addi') { need(3); const v = imm(ENC.num(args[2]), 12); return { isa: 'RISC-V', type: 'I', why: '有常數', F: [['imm[11:0]', 12, v, `常數 ${ENC.N(v)}`], ['rs1', 5, R(args[1]), nm(args[1])], ['funct3', 3, 0, 'addi'], ['rd', 5, R(args[0]), `${nm(args[0])}（結果放這）`], ['opcode', 7, 19, '有立即值的運算']] }; }
    if (op === 'lw') { need(2); const [off, b] = ENC.mem(args[1]); return { isa: 'RISC-V', type: 'I', why: '有常數（位移）', F: [['imm[11:0]', 12, imm(off, 12), `位移 ${off}`], ['rs1', 5, R(b), `${cb(b)}（基底）`], ['funct3', 3, 2, 'lw（一個 word）'], ['rd', 5, R(args[0]), `${nm(args[0])}（讀到這）`], ['opcode', 7, 3, 'load']] }; }
    if (op === 'sw') { need(2); const [off, b] = ENC.mem(args[1]); const v = imm(off, 12); return { isa: 'RISC-V', type: 'S', why: '沒有目的暫存器，立即值拆兩半', split: v, F: [['imm[11:5]', 7, Math.floor((((v % 4096) + 4096) % 4096) / 32), `${ENC.N(v)} 的高 7 位元`], ['rs2', 5, R(args[0]), `${nm(args[0])}（要存的值）`], ['rs1', 5, R(b), `${cb(b)}（基底）`], ['funct3', 3, 2, 'sw（一個 word）'], ['imm[4:0]', 5, (((v % 32) + 32) % 32), `${ENC.N(v)} 的低 5 位元`], ['opcode', 7, 35, 'store']] }; }
    if (op === 'beq' || op === 'bne') {
      need(3); const v = imm(ENC.num(args[2]), 13); if (v % 2) throw new Error('RISC-V 分支的 offset 要是偶數');
      const u = ((v % 8192) + 8192) % 8192, b = k => Math.floor(u / 2 ** k) % 2;
      const hiF = b(12) * 64 + Math.floor(u / 32) % 64, loF = (Math.floor(u / 2) % 16) * 2 + b(11);
      return { isa: 'RISC-V', type: 'B', why: '比兩個暫存器、offset 以 bytes 計', br: { off: v, tgt: pc + v, rv: true }, F: [['imm[12|10:5]', 7, hiF, `offset ${ENC.N(v)} 的第 12、10～5 位`], ['rs2', 5, R(args[1]), nm(args[1])], ['rs1', 5, R(args[0]), nm(args[0])], ['funct3', 3, op === 'beq' ? 0 : 1, op], ['imm[4:1|11]', 5, loF, '第 4～1、11 位（第 0 位一定是 0，不存）'], ['opcode', 7, 99, '分支']] };
    }
    throw new Error(`RISC-V 這裡支援 add sub sll slt or and addi lw sw beq bne；看不懂 ${op}`);
  },
};
Labs.reg({
  id: 'encode', title: '指令編碼：一欄一欄填成 32 位元', subject: 'co', lessons: ['co-datapath'],
  desc: '輸入一條 MIPS 或 RISC-V 指令：先判斷是哪一型，再一欄一欄填進 32 個位元。分支、跳躍另外算目標位址',
  form: [
    { id: 'asm', label: '指令（MIPS 用 $，RISC-V 用 x）', type: 'text', value: 'add $t0, $t1, $t2', size: 22 },
    { id: 'pc', label: '這條指令的位址（分支、跳躍才用到）', type: 'text', value: '100', size: 12 },
  ],
  presets: [
    { name: '剛剛的寫：add 指令', v: { asm: 'add $t0, $t1, $t2', pc: '100' } },
    { name: '剛剛的寫：lw 指令', v: { asm: 'lw $t0, 8($t1)', pc: '100' } },
    { name: 'beq 在 100、立即值 3', v: { asm: 'beq $t0, $t1, 3', pc: '100' } },
    { name: '例題：j 在 0x00400018', kp: 'co-datapath#1', v: { asm: 'j 0x00400020', pc: '0x00400018' } },
    { name: 'RISC-V：sw 拆立即值', v: { asm: 'sw x5, 40(x6)', pc: '100' } },
    { name: 'RISC-V：beq 在 100 跳到 116', v: { asm: 'beq x5, x6, 16', pc: '100' } },
  ],
  build(v) {
    const pc = ENC.num(v.pc);
    if (!Number.isInteger(pc) || pc < 0 || pc > 0xfffffffc || pc % 4) throw new Error('位址要是 4 的倍數（可以寫 100 或 0x00400018）');
    const I = ENC.parse(String(v.asm), pc), F = [], asm = String(v.asm).trim().replace(/\s+/g, ' ');
    const base = { I, asm };
    F.push({ ...base, upto: 0, note: `\`${asm}\`：${I.why}，是 ${I.isa} 的 ${I.type} 型。${I.isa === 'MIPS' ? 'op 在最高 6 位元' : 'opcode 在最低 7 位元'}，下面從最高位元往右一欄一欄填。`, tag: `${I.type} 型` });
    I.F.forEach(([n, w, val, d], i) => F.push({ ...base, upto: i + 1, cur: i, note: `${n}（${w} 位元）：${d}${n === 'address' ? '' : `，值 ${ENC.N(val)}`} → ${ENC.bin(val, w)}${val < 0 ? '（負數用二補數）' : ''}。`, tag: n }));
    let word = 0; I.F.forEach(([, w, val]) => { word = word * 2 ** w + (((val % 2 ** w) + 2 ** w) % 2 ** w); });
    let end = `32 位元：${I.F.map(([, w, val]) => ENC.bin(val, w)).join(' ')}，十六進位 ${ENC.hex(word)}。`;
    if (I.br && !I.br.rv) end += `分支目標 = PC + 4 + 立即值 × 4 = ${pc} + 4 + ${I.br.off < 0 ? `(${ENC.N(I.br.off)})` : I.br.off} × 4 = ${I.br.tgt}（${ENC.hex(I.br.tgt)}）。`;
    if (I.br && I.br.rv) end += `分支目標 = PC + offset = ${pc} ${I.br.off < 0 ? '−' : '+'} ${Math.abs(I.br.off)} = ${I.br.tgt}：從分支自己算，不是 PC + 4。`;
    if (I.jp) end += `跳回去：address × 4 = ${ENC.hex(I.jp.a * 4, 7)}，前面接 PC + 4 = ${ENC.hex(pc + 4)} 的最高 4 位元 ${I.jp.hi.toString(16)}，得 ${ENC.hex(I.jp.tg)}。`;
    if (I.split != null) end += `立即值 ${ENC.N(I.split)} 的二進位 ${ENC.bin(I.split, 12)}：高 7 位元放 funct7 的位置，低 5 位元放 rd 的位置，rs1、rs2 位置不動。`;
    const tgt = I.br ? I.br.tgt : I.jp ? I.jp.tg : null;
    F.push({ ...base, upto: I.F.length, word, tgt, done: true, note: end, tag: ENC.hex(word) });
    return F;
  },
  render(f, st) {
    const fs = f.I.F.map(([n, w, val, d], i) => {
      const on = i < f.upto, c = f.done ? 'ok' : i === f.cur ? 'cur' : '';
      return `<div class="en-f ${c}" style="flex:${w} 1 0"><span class="en-n">${n}</span><span class="en-w">${w}</span><span class="en-b">${on ? ENC.bin(val, w) : ''}</span><span class="en-v">${on ? (n === 'address' ? ENC.hex(val, 7) : ENC.N(val)) : ''}</span></div>`;
    }).join('');
    const out = f.done ? `<div class="rb-line"><span class="mn-h">整條指令</span> <span class="mn-t ok">${ENC.hex(f.word)}</span>${f.tgt != null ? ` <span class="mn-h">跳到</span> <span class="mn-t ok">${f.tgt}（${ENC.hex(f.tgt)}）</span>` : ''}</div>` : '';
    st.innerHTML = `<div class="en-row">${fs}</div>${out}<p class="lm-cap">${f.done ? '綠：填好的 32 位元' : '藍：這一步填的欄'}　每格：欄名／位元數／二進位／值</p>`;
  },
});

/* ============ 數學歸納法：推骨牌（離散：dm-logic#3） ============
   基底＝第一張會倒；歸納步驟＝第 k 張倒了會推倒第 k+1 張。少一個，骨牌就不會全倒。 */
const IND = {
  N: 8,
  C: {
    sum: {
      name: '1 + 2 + … + n = n(n+1)/2', L: n => n * (n + 1) / 2, R: n => n * (n + 1) / 2, ls: '1 + … + n', rs: 'n(n+1)/2', cmp: '=',
      base: '左邊 1，右邊 1·2/2 = 1，相等 ✓。',
      step: '假設 1 + … + k = k(k+1)/2。兩邊加 k+1：k(k+1)/2 + (k+1) = (k+1)(k+2)/2，正好是 n = k+1 的式子 ✓。這對每個 k ≥ 1 都成立。',
      bad: () => false,
    },
    pow: {
      name: '2ⁿ ≥ n + 1', L: n => 2 ** n, R: n => n + 1, ls: '2ⁿ', rs: 'n + 1', cmp: '≥',
      base: '2¹ = 2 ≥ 1 + 1 = 2 ✓。',
      step: '假設 2ᵏ ≥ k + 1。2ᵏ⁺¹ = 2·2ᵏ ≥ 2(k + 1) = 2k + 2 ≥ k + 2 ✓。這對每個 k ≥ 1 都成立。',
      bad: () => false,
    },
    horse: {
      name: '任何 n 匹馬都同顏色',
      base: 'n = 1：只有 1 匹馬，當然同顏色 ✓。',
      step: '假設任何 k 匹馬同色。k+1 匹時：拿掉最後一匹，前 k 匹同色；拿掉第一匹，後 k 匹同色；兩組有重疊的馬，所以全部同色。但 k = 1 時兩組是 {馬 1}、{馬 2}，沒有重疊 ✗：這一步只對 k ≥ 2 成立。',
      bad: k => k === 1,
    },
    nob: {
      name: 'n > n + 1', L: n => n, R: n => n + 1, ls: 'n', rs: 'n + 1', cmp: '>',
      base: 'n = 1：1 > 2？不成立 ✗。',
      step: '假設 k > k + 1，兩邊加 1：k + 1 > k + 2 ✓。步驟本身推得沒錯，對每個 k 都成立。',
      bad: () => false,
    },
  },
  ok(c, n) { const x = IND.C[c]; if (!x.L) return null; const l = x.L(n), r = x.R(n); return x.cmp === '=' ? l === r : x.cmp === '≥' ? l >= r : l > r; },
};
Labs.reg({
  id: 'induct', title: '數學歸納法：推骨牌', subject: 'dm', lessons: ['dm-logic'],
  desc: '基底：第一張會倒。歸納步驟：第 k 張倒了，會推倒第 k+1 張。兩個都對才會全倒；只要基底錯、或某一個 k 推不過去，後面就全部站著',
  form: [{ id: 'c', label: '要證的式子', type: 'select', options: Object.entries(IND.C).map(([k, x]) => [k, x.name]), value: 'sum' }],
  presets: [
    { name: '剛剛的排序：1 + 2 + … + n', v: { c: 'sum' } },
    { name: '例題：2ⁿ ≥ n + 1', kp: 'dm-logic#3', v: { c: 'pow' } },
    { name: '所有的馬同顏色', v: { c: 'horse' } },
    { name: '只有步驟、沒有基底：n > n + 1', v: { c: 'nob' } },
  ],
  build(v) {
    const c = IND.C[v.c] ? v.c : 'sum', X = IND.C[c], N = IND.N, F = [];
    const baseOk = c !== 'nob', links = Array.from({ length: N - 1 }, (_, i) => !X.bad(i + 1));
    const base = { c, N, links };
    F.push({ ...base, fell: 0, note: `要證：對所有 n ≥ 1，${X.name}。把 n = 1、2、3、… 想成一排骨牌，第 n 張倒下＝第 n 個式子成立。`, tag: '開始' });
    F.push({ ...base, fell: 0, baseShow: true, baseOk, note: `基底（第一張會不會倒）：${X.base}`, tag: baseOk ? '基底 ✓' : '基底 ✗' });
    F.push({ ...base, fell: 0, baseShow: true, baseOk, linkShow: true, note: `歸納步驟（第 k 張會不會推倒第 k+1 張）：${X.step}`, tag: links.every(Boolean) ? '步驟 ✓' : '步驟有洞' });
    let fell = 0;
    if (baseOk) {
      fell = 1;
      F.push({ ...base, fell, cur: 0, baseShow: true, baseOk, linkShow: true, note: '推第一張：基底成立，第 1 張倒了。', tag: '第 1 張' });
      while (fell < N && links[fell - 1]) { fell++; F.push({ ...base, fell, cur: fell - 1, baseShow: true, baseOk, linkShow: true, note: `第 ${fell - 1} 張倒了，步驟保證它推倒第 ${fell} 張。${X.L ? `對照 n = ${fell}：左邊 ${X.L(fell)}、右邊 ${X.R(fell)}。` : ''}`, tag: `第 ${fell} 張` }); }
    }
    const end = !baseOk ? `每一步都推得過去，但第一張根本不會倒，所以一張都不倒：${X.name} 對任何 n 都不成立。歸納法一定要有基底。`
      : fell === N ? `基底 ＋ 步驟都成立：骨牌一張推一張，全部倒下。所以對所有 n ≥ 1，${X.name} 都成立。`
        : `第 ${fell} 張推不倒第 ${fell + 1} 張（紅色）：後面雖然每一步都對，但沒有人推它們，全部站著。所以這個「證明」是錯的。`;
    F.push({ ...base, fell, baseShow: true, baseOk, linkShow: true, done: true, note: end, tag: fell === N ? '全倒' : `只倒 ${fell} 張` });
    return F;
  },
  render(f, st) {
    const X = IND.C[f.c], N = f.N, gap = 36, x0 = 22, yb = 112, w = 12, h = 56;
    let s = LP.mk('indA');
    for (let i = 0; i < N; i++) {
      const x = x0 + i * gap, down = i < f.fell, cls = down ? (i === f.cur && !f.done ? 'on' : 'ok') : f.done ? 'rb-x' : '';
      s += `<rect class="id-d ${cls}" x="${x}" y="${yb - h}" width="${w}" height="${h}" rx="2"${down ? ` transform="rotate(58 ${x + w} ${yb})"` : ''}/>`;
      s += LM.text(x + w / 2, yb + 22, i + 1, 'lm-lab');
      if (f.linkShow && i < N - 1) {
        const ok = f.links[i], k = ok ? 'rl' : 'bad';
        s += `<line class="lm-ln id-lk ${k}" x1="${x + w + 4}" y1="${yb - h - 8}" x2="${x + gap - 4}" y2="${yb - h - 8}" ${LP.me('indA', k)}/>`;
        if (!ok) s += LM.text(x + w / 2 + gap / 2, yb - h - 16, '✗', 'id-x');
      }
    }
    if (f.baseShow) { const k = f.baseOk ? 'rl' : 'bad'; s += `<line class="lm-ln id-lk ${k}" x1="2" y1="${yb - h / 2}" x2="${x0 - 4}" y2="${yb - h / 2}" ${LP.me('indA', k)}/>`; if (!f.baseOk) s += LM.text(12, yb - h / 2 - 8, '✗', 'id-x'); }
    let h2 = LM.W(340, 142, s, 'id-w');
    if (X.L && f.done) {
      const rows = [...Array(N).keys()].map(i => i + 1);
      h2 += `<div class="sb-tbl sb-fu">${htmlTable([[X.ls, ...rows.map(X.L)], [X.rs, ...rows.map(X.R)]], { head: ['n', ...rows], cls: (i, j) => (j ? (IND.ok(f.c, j) ? 'ok' : 'flt') : '') })}</div>`;
    }
    const l1 = f.baseShow ? `箭頭：綠＝推得過去　紅＝推不過去（最左邊是基底${f.linkShow ? '，上面是歸納步驟' : ''}）` : '第 n 張骨牌＝第 n 個式子';
    const l2 = [f.fell && !f.done ? '藍：剛倒下' : '', f.fell ? '綠：倒下了' : '', f.done && f.fell < N ? '淡：沒倒' : '', X.L && f.done ? ((a, b) => (a && b ? '表：綠＝成立　紅＝不成立' : a ? '表：綠＝成立' : '表：紅＝不成立'))([...Array(N).keys()].some(i => IND.ok(f.c, i + 1)), [...Array(N).keys()].some(i => !IND.ok(f.c, i + 1))) : ''].filter(Boolean).join('　');
    st.innerHTML = h2 + `<p class="lm-cap">${l1}${l2 ? '<br>' + l2 : ''}</p>`;
  },
});

/* ============ 一般生成函數：一個因式一個因式乘上去（離散：dm-recur-gf#5） ============
   每個變數（或每種硬幣）寫成一個多項式，乘起來，xⁿ 的係數就是方法數。只算到 xⁿ 為止。 */
const GFO = {
  sup: k => String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''),
  xp: k => (k === 0 ? '1' : k === 1 ? 'x' : `x${GFO.sup(k)}`),
  // 一個因式：可以用的次方
  exps(f, n) { const E = []; for (let e = f.lo; e <= Math.min(f.hi, n); e += f.st) E.push(e); return E; },
  poly(f, n) {
    const E = GFO.exps(f, n), inf = f.hi === Infinity;
    if (E.length <= 4 && !inf) return E.map(GFO.xp).join(' + ');
    return `${E.slice(0, 3).map(GFO.xp).join(' + ')} + ⋯${inf ? '' : ` + ${GFO.xp(f.hi)}`}`;
  },
  mul(a, b, n) { const c = Array(n + 1).fill(0); a.forEach((x, i) => { if (x) b.forEach((y, j) => { if (y && i + j <= n) c[i + j] += x * y; }); }); return c; },
};
Labs.reg({
  id: 'ogf', title: '一般生成函數：乘開找 xⁿ 的係數', subject: 'dm', lessons: ['dm-recur-gf'],
  desc: '每個變數（每種硬幣）寫成一個多項式，能用幾個就放哪些次方。一個一個乘上去，次方相加＝總數；最後 xⁿ 的係數就是方法數',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['eq', '整數解 e₁ + e₂ + … = n'], ['coin', '硬幣湊 n 元（每種不限個數）']], value: 'eq' },
    { id: 'spec', label: '整數解：每個變數的範圍（2-5 或 0-，空白隔開）；硬幣：面額', type: 'text', value: '0- 0- 0-', size: 16 },
    { id: 'n', label: 'n', type: 'number', value: 5, size: 3 },
  ],
  presets: [
    { name: '剛剛的寫：e₁ + e₂ + e₃ = 5', v: { mode: 'eq', spec: '0- 0- 0-', n: 5 } },
    { name: '剛剛的選擇：1 元、2 元硬幣湊 6 元', v: { mode: 'coin', spec: '1 2', n: 6 } },
    { name: '例題：有上下限，湊 17', kp: 'dm-recur-gf#5', v: { mode: 'eq', spec: '2-5 3-6 4-7', n: 17 } },
  ],
  build(v) {
    const coin = v.mode === 'coin', n = Math.floor(+v.n), toks = String(v.spec).trim().split(/[\s,，]+/).filter(Boolean);
    if (!(n >= 1 && n <= 18)) throw new Error('n 用 1～18（表才放得下）');
    if (!toks.length || toks.length > 4) throw new Error('1～4 個因式');
    const fs = toks.map(t => {
      if (coin) { const c = +t; if (!Number.isInteger(c) || c < 1 || c > 10) throw new Error('面額用 1～10 的整數'); return { lo: 0, hi: Infinity, st: c, lab: `${c} 元` }; }
      const m = /^(\d+)-(\d*)$/.exec(t); if (!m) throw new Error(`範圍寫成 2-5（2 到 5）或 0-（0 以上）：${t}`);
      const lo = +m[1], hi = m[2] === '' ? Infinity : +m[2]; if (hi < lo) throw new Error(`${t}：上限比下限小`);
      return { lo, hi, st: 1, lab: '' };
    });
    fs.forEach((f, i) => { if (!coin) f.lab = `e${'₁₂₃₄'[i]}`; });
    const vec = f => { const a = Array(n + 1).fill(0); GFO.exps(f, n).forEach(e => { a[e] = 1; }); return a; };
    const rows = [], F = [], base = { n, fs, coin, rows };
    F.push({ ...base, upto: 0, note: `${coin ? `每種硬幣用 j 個，就貢獻 x 的 (面額 × j) 次方` : '每個變數能取哪些值，就放哪些次方'}：${fs.map(f => `${f.lab} → (${GFO.poly(f, n)})`).join('，')}。全部乘起來，找 ${GFO.xp(n)} 的係數。`, tag: `${fs.length} 個因式` });
    let cur = vec(fs[0]); rows.push(cur);
    F.push({ ...base, upto: 1, cur: 0, note: `第 1 列是 ${fs[0].lab} 自己：能取的次方，係數都是 1。表只算到 ${GFO.xp(n)}，更高次用不到。`, tag: fs[0].lab });
    for (let i = 1; i < fs.length; i++) {
      cur = GFO.mul(cur, vec(fs[i]), n); rows.push(cur);
      const nz = cur.map((c, k) => [c, k]).filter(([c]) => c);
      F.push({ ...base, upto: i + 1, cur: i, note: `再乘 (${GFO.poly(fs[i], n)})（${fs[i].lab}）：每一項跟每一項相乘、次方相加，同次方的加起來。${nz.length ? `現在 ${GFO.xp(n)} 的係數是 ${cur[n]}。` : ''}`, tag: `× ${fs[i].lab}` });
    }
    // 直接列出所有解，對答案
    const sols = [], go = (i, left, acc) => { if (sols.length > 400) return; if (i === fs.length) { if (!left) sols.push(acc.slice()); return; } GFO.exps(fs[i], left).forEach(e => go(i + 1, left - e, [...acc, coin ? e / fs[i].st : e])); };
    go(0, n, []);
    const ans = cur[n];
    F.push({ ...base, upto: fs.length, done: true, sols, ans, note: `${GFO.xp(n)} 的係數是 ${ans}：${ans} ${coin ? '種湊法' : '組解'}。下面直接列出來對答案，${sols.length === ans ? '一樣 ✓' : `列出 ${sols.length} 個`}。${coin ? '每組數字是每種硬幣各用幾個。' : ''}`, tag: `${ans} ${coin ? '種' : '組'}` });
    return F;
  },
  render(f, st) {
    const n = f.n, R = f.rows.slice(0, f.upto);
    const tbl = R.map((r, i) => [i ? `× ${f.fs[i].lab}` : f.fs[0].lab, ...r.map(c => c || '')]);
    const cls = (i, j) => (j === n + 1 && i === R.length - 1 ? (f.done ? 'ok' : 'cur') : !f.done && i === f.cur && j && tbl[i][j] !== '' ? 'ps-on' : '');
    let h = R.length ? `<div class="sb-tbl ps-t">${htmlTable(tbl, { head: ['', ...Array.from({ length: n + 1 }, (_, k) => k)], cls })}</div>` : `<div class="rb-line">${f.fs.map(x => `<span class="mn-t">${x.lab}：${GFO.poly(x, n)}</span>`).join('')}</div>`;
    if (f.done) h += `<div class="rb-line"><span class="mn-h">${f.coin ? f.fs.map(x => x.lab).join('、') + ' 各幾個' : `(${f.fs.map(x => x.lab).join(', ')})`}</span> ${f.sols.slice(0, 12).map(s => `<span class="mn-t ok">(${s.join(', ')})</span>`).join('')}${f.sols.length > 12 ? `<span class="mn-h">…共 ${f.sols.length} 組</span>` : ''}</div>`;
    st.innerHTML = h + `<p class="lm-cap">表頭：x 的次方　格子：係數（空白＝0）　${f.done ? '綠：xⁿ 的係數＝答案' : '藍：目前 xⁿ 的係數'}</p>`;
  },
});

/* ============ 指數生成函數：字串有順序（離散：dm-recur-gf#6） ============
   每個字母的限制 → 一個 EGF（eˣ 的組合），乘起來展開成 Σ cⱼ e^{jx}，答案是 Σ cⱼ jⁿ。
   n 小的時候直接列出所有字串對答案，順便算「不管順序」只有幾種。 */
const EGF = {
  K: { any: '沒有限制', even: '偶數次', odd: '奇數次', one: '至少一次' },
  // 各限制寫成 {j: 係數}，代表 Σ 係數·e^{jx}
  M: { any: { 1: 1 }, even: { 1: 0.5, '-1': 0.5 }, odd: { 1: 0.5, '-1': -0.5 }, one: { 1: 1, 0: -1 } },
  T: { any: 'e^x', even: '\\frac{e^x+e^{-x}}{2}', odd: '\\frac{e^x-e^{-x}}{2}', one: 'e^x-1' },
  ok: (c, m) => (c === 'any' ? true : c === 'even' ? m % 2 === 0 : c === 'odd' ? m % 2 === 1 : m >= 1),
  mul(A, B) { const C = {}; for (const a in A) for (const b in B) { const k = +a + +b; C[k] = (C[k] || 0) + A[a] * B[b]; } for (const k in C) if (Math.abs(C[k]) < 1e-12) delete C[k]; return C; },
  fr(x) { for (const q of [1, 2, 4, 8]) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) return [p, q]; } return [x, 1]; },
  ej: j => (j === 0 ? '1' : j === 1 ? 'e^{x}' : j === -1 ? 'e^{-x}' : `e^{${j}x}`),
  // Σ cⱼ e^{jx} 的 TeX（j 由大到小）
  tex(C) {
    return Object.keys(C).map(Number).sort((a, b) => b - a).map((j, i) => {
      const [p, q] = EGF.fr(C[j]), a = Math.abs(p), neg = p < 0;
      const co = q === 1 ? (a === 1 && j !== 0 ? '' : String(a)) : `\\frac{${a}}{${q}}`;
      return `${neg ? '-' : i ? '+' : ''}${co}${j === 0 ? (co ? '' : '1') : EGF.ej(j)}`;
    }).join('') || '0';
  },
};
Labs.reg({
  id: 'egf', title: '指數生成函數：字串有順序', subject: 'dm', lessons: ['dm-recur-gf'],
  desc: '每個字母的出現次數限制對應一個 EGF，乘起來展開成 eᵏˣ 的組合；eᵏˣ 的 xⁿ/n! 係數是 kⁿ。n 小的時候直接列出所有字串對答案',
  form: [
    { id: 'k', label: '字母', type: 'select', options: [['2', 'a、b'], ['3', 'a、b、c']], value: '3' },
    { id: 'ca', label: 'a', type: 'select', options: Object.entries(EGF.K), value: 'even' },
    { id: 'cb', label: 'b', type: 'select', options: Object.entries(EGF.K), value: 'any' },
    { id: 'cc', label: 'c', type: 'select', options: Object.entries(EGF.K), value: 'any' },
    { id: 'n', label: '長度 n（1 到 6）', type: 'number', value: 2, size: 3 },
  ],
  presets: [
    { name: '剛剛的寫：a 偶數次，n = 2', v: { k: '3', ca: 'even', cb: 'any', cc: 'any', n: 2 } },
    { name: '剛剛的填空：a、b 長度 3', v: { k: '2', ca: 'any', cb: 'any', cc: 'any', n: 3 } },
    { name: '例題：每個字母至少一次', kp: 'dm-recur-gf#6', v: { k: '3', ca: 'one', cb: 'one', cc: 'one', n: 4 } },
    { name: 'a 奇數次、b 偶數次', v: { k: '2', ca: 'odd', cb: 'even', cc: 'any', n: 3 } },
  ],
  build(v) {
    const k = v.k === '2' ? 2 : 3, n = Math.floor(+v.n), L = 'abc'.slice(0, k).split('');
    if (!(n >= 1 && n <= 6)) throw new Error('n 用 1～6');
    const cs = [v.ca, v.cb, v.cc].slice(0, k).map(c => (EGF.M[c] ? c : 'any'));
    const F = [], base = { k, n, L, cs };
    F.push({ ...base, show: 1, note: `長度 ${n} 的字串，用 ${L.join('、')}，${L.map((l, i) => `${l} ${EGF.K[cs[i]]}`).join('、')}。字串有順序（ab 和 ba 不一樣），所以用指數生成函數：每個字母寫一個 EGF，$${L.map((l, i) => EGF.T[cs[i]]).map(t => (/[+-]/.test(t) && !/^\\frac/.test(t) ? `(${t})` : t)).join('\\cdot ')}$。`, tag: 'EGF' });
    let C = { 0: 1 }; cs.forEach(c => { C = EGF.mul(C, EGF.M[c]); });
    F.push({ ...base, show: 2, C, note: `乘開，整理成 $e^{jx}$ 的組合：$${EGF.tex(C)}$。`, tag: '乘開' });
    const terms = Object.keys(C).map(Number).sort((a, b) => b - a), ans = Math.round(terms.reduce((s, j) => s + C[j] * (j === 0 ? 0 : j ** n), 0));
    const rd = terms.filter(j => j !== 0).map(j => { const [p, q] = EGF.fr(C[j]); const a = Math.abs(p); return `${p < 0 ? '-' : '+'}${q === 1 ? (a === 1 ? '' : a + '\\cdot ') : `\\frac{${a}}{${q}}\\cdot `}${j < 0 ? `(${j})` : j}^{${n}}`; }).join('').replace(/^\+/, '');
    F.push({ ...base, show: 3, C, ans, note: `$e^{jx}$ 的 $\\frac{x^{${n}}}{${n}!}$ 係數是 $j^{${n}}$${C[0] ? '（常數項沒有 $x^n$，不算）' : ''}：$${rd}=${ans}$。`, tag: `${ans} 個` });
    const all = [], go = s => { if (s.length === n) { all.push(s); return; } L.forEach(l => go(s + l)); };
    go('');
    const good = all.filter(s => L.every((l, i) => EGF.ok(cs[i], s.split(l).length - 1)));
    const combos = new Set(good.map(s => s.split('').sort().join(''))).size;
    F.push({ ...base, show: 4, C, ans, all, good, combos, done: true, note: `直接列出全部 ${all.length} 個字串，符合的有 ${good.length} 個${good.length === ans ? '，跟 EGF 一樣 ✓' : ''}。如果不管順序（只看每個字母用幾個），只有 ${combos} 種：這是一般生成函數在數的東西。`, tag: good.length === ans ? '對上了' : '對不上' });
    return F;
  },
  render(f, st) {
    const U = { any: 'eˣ', even: '(eˣ + e⁻ˣ)/2', odd: '(eˣ − e⁻ˣ)/2', one: 'eˣ − 1' };
    let h = `<div class="sb-tbl">${htmlTable(f.L.map((l, i) => [l, EGF.K[f.cs[i]], U[f.cs[i]]]), { head: ['字母', '限制', 'EGF'] })}</div>`;
    if (f.ans != null) h += `<div class="rb-line"><span class="mn-h">EGF 算出</span> <span class="mn-t ok">${f.ans} 個</span>${f.done ? ` <span class="mn-h">直接數</span> <span class="mn-t ${f.good.length === f.ans ? 'ok' : 'bad'}">${f.good.length} 個</span> <span class="mn-h">不管順序</span> <span class="mn-t">${f.combos} 種</span>` : ''}</div>`;
    if (f.done) h += f.all.length <= 81 ? `<div class="eg-g">${f.all.map(s => `<span class="mn-t ${f.good.includes(s) ? 'ok' : 'rb-x'}">${s}</span>`).join('')}</div>` : `<p class="lm-cap">字串太多（${f.all.length} 個），只列數量</p>`;
    st.innerHTML = h + `<p class="lm-cap">${f.done ? '綠：符合限制的字串　淡：不符合' : f.ans != null ? '綠：EGF 算出的答案' : '每個字母的限制 → 一個 EGF，全部相乘'}</p>`;
  },
});

/* ============ 二進位計數器：三種攤銷算法（資結：ds-amortized#4） ============
   每次 INCREMENT：最右邊連續 t 個 1 變 0，再一個 0 變 1，實際成本 t + 1。
   會計法：每個 1 身上存 1 枚金幣，變回 0 時拿來付；位能法：Φ＝1 的個數。 */
const BCN = {
  run(k, n) {
    const R = []; let b = Array(k).fill(0), tot = 0;
    const flips = Array(k).fill(0);
    for (let i = 1; i <= n; i++) {
      const before = b.slice(); let j = 0, t = 0;
      while (j < k && b[j] === 1) { b[j] = 0; flips[j]++; t++; j++; }
      const set = j < k; if (set) { b[j] = 1; flips[j]++; }
      const c = t + (set ? 1 : 0), ph0 = before.reduce((s, x) => s + x, 0), ph1 = b.reduce((s, x) => s + x, 0);
      tot += c;
      R.push({ i, before, after: b.slice(), t, set, j, c, ph0, ph1, hat: c + ph1 - ph0, tot, flips: flips.slice() });
    }
    return R;
  },
};
Labs.reg({
  id: 'bincnt', title: '二進位計數器：攤銷 2 是怎麼來的', subject: 'ds', lessons: ['ds-amortized'],
  desc: 'INCREMENT 把最右邊連續的 1 變 0、再把一個 0 變 1。偶爾很貴，但每個 1 身上存著 1 枚金幣，變回 0 時自己付；所以每次只要收 2',
  form: [
    { id: 'k', label: '計數器幾位', type: 'number', value: 4, size: 3 },
    { id: 'n', label: '做幾次 INCREMENT', type: 'number', value: 8, size: 3 },
  ],
  presets: [
    { name: '剛剛的填空：4 位、8 次', v: { k: 4, n: 8 } },
    { name: '5 位、16 次', v: { k: 5, n: 16 } },
  ],
  build(v) {
    const k = Math.floor(+v.k), n = Math.floor(+v.n);
    if (!(k >= 2 && k <= 6)) throw new Error('計數器用 2～6 位');
    if (!(n >= 1 && n <= 2 ** k - 1 && n <= 32)) throw new Error(`次數用 1～${Math.min(32, 2 ** k - 1)}（不要超過計數器能數的）`);
    const R = BCN.run(k, n), F = [], base = { k, n, R };
    F.push({ ...base, upto: 0, note: `${k} 位的計數器從 0 開始。每次 INCREMENT：最右邊連續 t 個 1 變 0，再把一個 0 變 1，實際成本 t + 1。金幣規則：每把一個 0 變 1，收 2 枚——1 枚付這次翻轉，1 枚存在這個 1 身上。`, tag: '開始' });
    R.forEach((r, i) => {
      const pay = r.t ? `${r.t} 個 1 變 0，用${r.t === 1 ? "它" : "它們"}身上存的 ${r.t} 枚付；` : '';
      F.push({ ...base, upto: i + 1, cur: i, note: `第 ${r.i} 次：${r.before.slice().reverse().join('')} → ${r.after.slice().reverse().join('')}。${pay}第 ${r.j} 位 0 變 1，收 2 枚。實際成本 ${r.c}，Φ 從 ${r.ph0} 變 ${r.ph1}：攤銷 = ${r.c} + (${r.ph1} − ${r.ph0}) = ${r.hat}。`, tag: `成本 ${r.c}` });
    });
    const L = R[R.length - 1];
    F.push({ ...base, upto: n, done: true, note: `${n} 次的實際總成本 ${L.tot}，每次攤銷都是 2，總共 ${2 * n}：${L.tot} ≤ ${2 * n} ✓。聚集法看下表：第 0 位每次都翻，第 1 位每 2 次翻一次……總和 ${L.flips.join(' + ')} = ${L.tot} < 2n。`, tag: `總共 ${L.tot}` });
    return F;
  },
  render(f, st) {
    const r = f.upto ? f.R[f.upto - 1] : null, bits = r ? r.after : Array(f.k).fill(0), k = f.k;
    const cells = [...Array(k).keys()].reverse().map(j => {
      const changed = r && !f.done && r.before[j] !== bits[j];
      return `<div class="bc-b ${changed ? 'cur' : ''}"><span class="bc-v">${bits[j]}</span><span class="bc-c">${bits[j] ? '●' : ''}</span><span class="bc-i">第 ${j} 位</span></div>`;
    }).join('');
    let h = `<div class="bc-row">${cells}</div>`;
    const S = f.R.slice(0, f.upto);
    if (S.length) {
      const rows = S.slice(-6).map(x => [x.i, x.after.slice().reverse().join(''), x.c, x.ph1, x.hat, x.tot, 2 * x.i]);
      h += `<div class="sb-tbl sb-fu">${htmlTable(rows, { head: ['第幾次', '計數器', '實際', 'Φ', '攤銷', '實際累計', '2n'], rowk: i => 'n' + S.slice(-6)[i].i, cls: (i, j) => (f.done && j === 5 && i === rows.length - 1 ? 'ok' : !f.done && i === rows.length - 1 ? 'cur' : '') })}</div>`;
    }
    if (f.done) h += `<div class="sb-tbl sb-fu">${htmlTable([['翻了幾次', ...[...Array(k).keys()].map(j => f.R[f.n - 1].flips[j])]], { head: ['位', ...[...Array(k).keys()].map(j => `第 ${j} 位`)] })}</div>`;
    st.innerHTML = h + `<p class="lm-cap">${[f.upto && !f.done ? '藍：這次翻轉的位' : '', '金點：存在這個 1 身上的金幣', f.done ? '綠：實際總成本' : ''].filter(Boolean).join('　')}${S.length > 6 ? '<br>表只列最近 6 次' : ''}</p>`;
  },
});

/* ============ RAID：資料塊放哪、壞一顆怎麼救、小寫入塞在哪（作業系統：os-storage#2） ============
   0：條帶；1：兩兩鏡像（再條帶）；4：同位元集中最後一顆；5：同位元每一條輪流換一顆。 */
const RDL = {
  // 第 s 條（stripe）每一顆放什麼：{ k: 'D'|'P'|'M', b: 資料塊編號（1 起算） }
  stripe(lv, n, s) {
    const row = Array(n);
    if (lv === 0) for (let d = 0; d < n; d++) row[d] = { k: 'D', b: s * n + d + 1 };
    else if (lv === 1) for (let d = 0; d < n; d++) row[d] = { k: d % 2 ? 'M' : 'D', b: s * (n / 2) + Math.floor(d / 2) + 1 };
    else {
      const p = lv === 4 ? n - 1 : (((n - 1 - s) % n) + n) % n; let i = 0;
      for (let d = 0; d < n; d++) row[d] = d === p ? { k: 'P', b: s + 1 } : { k: 'D', b: s * (n - 1) + ++i };
    }
    return row;
  },
  where(lv, n, b) { for (let s = 0; s < 64; s++) { const r = RDL.stripe(lv, n, s); const d = r.findIndex(c => c.k === 'D' && c.b === b); if (d >= 0) return { s, d, p: r.findIndex(c => c.k === 'P') }; } return null; },
  cap: (lv, n) => (lv === 0 ? n : lv === 1 ? n / 2 : n - 1),
  xor: (a, b) => a.split('').map((x, i) => (x === b[i] ? '0' : '1')).join(''),
};
Labs.reg({
  id: 'raid', title: 'RAID：放哪、壞了怎麼救、寫入塞在哪', subject: 'os', lessons: ['os-storage'],
  desc: 'RAID 0 條帶、1 鏡像、4 同位元集中、5 同位元輪流放。壞一顆時看能不能救（5 用 XOR 算回來）；小寫入每次要讀寫資料塊和同位元，RAID 4 全擠在同一顆',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['fail', '壞一顆，救得回來嗎'], ['write', '連續小寫入：每顆被讀寫幾次']], value: 'fail' },
    { id: 'lv', label: 'RAID 等級', type: 'select', options: [['0', 'RAID 0'], ['1', 'RAID 1+0（兩兩鏡像再條帶）'], ['4', 'RAID 4'], ['5', 'RAID 5']], value: '5' },
    { id: 'n', label: '幾顆硬碟（3 到 6）', type: 'number', value: 4, size: 3 },
    { id: 'f', label: '壞第幾顆', type: 'number', value: 2, size: 3 },
    { id: 'vals', label: '第 1 條的資料（4 位元，空白隔開）', value: '1011 0110 1100', size: 18 },
    { id: 'w', label: '小寫入哪些資料塊', value: '2 6 7 11', size: 16 },
  ],
  presets: [
    { name: '剛剛的寫：RAID 5 壞第 2 顆', v: { mode: 'fail', lv: '5', n: 4, f: 2, vals: '1011 0110 1100' } },
    { name: 'RAID 0 壞一顆', v: { mode: 'fail', lv: '0', n: 4, f: 2 } },
    { name: 'RAID 1 壞一顆', v: { mode: 'fail', lv: '1', n: 4, f: 2 } },
    { name: '剛剛的選擇：RAID 4 小寫入', v: { mode: 'write', lv: '4', n: 4, w: '2 6 7 11' } },
    { name: 'RAID 5 小寫入', v: { mode: 'write', lv: '5', n: 4, w: '2 6 7 11' } },
    { name: '例題：RAID 5 改一個資料塊', kp: 'os-storage#2', v: { mode: 'write', lv: '5', n: 4, w: '1' } },
  ],
  build(v) {
    const lv = +v.lv, n = Math.floor(+v.n), mode = v.mode === 'write' ? 'write' : 'fail', F = [];
    if (![0, 1, 4, 5].includes(lv)) throw new Error('RAID 等級選 0、1、4、5');
    if (!(n >= 3 && n <= 6) && !(lv === 1 && n === 2)) throw new Error('硬碟用 3～6 顆');
    if (lv === 1 && n % 2) throw new Error('RAID 1 兩兩鏡像，硬碟要偶數顆');
    const S = 4, grid = [...Array(S).keys()].map(s => RDL.stripe(lv, n, s)), base = { lv, n, grid, mode };
    const nm = lv === 1 && n > 2 ? '1+0' : lv, capN = RDL.cap(lv, n), what = { 0: '資料塊輪流放在每一顆（條帶）', 1: '每兩顆存一樣的東西（鏡像），各組之間再條帶', 4: '資料條帶在前 n − 1 顆，同位元 P 全放最後一顆', 5: '資料條帶，同位元 P 每一條換一顆放' }[lv];
    F.push({ ...base, note: `RAID ${nm}，${n} 顆：${what}。可用容量 ${capN} 顆（${Math.round(capN / n * 100)}%）。`, tag: `可用 ${capN} 顆` });
    if (mode === 'fail') {
      const f = Math.floor(+v.f) - 1;
      if (!(f >= 0 && f < n)) throw new Error(`壞第 1～${n} 顆`);
      let vals = null;
      if (lv === 4 || lv === 5) {
        vals = String(v.vals || '').trim().split(/\s+/).filter(Boolean);
        if (vals.length !== n - 1 || vals.some(x => !/^[01]{4}$/.test(x))) throw new Error(`第 1 條的資料要 ${n - 1} 個 4 位元（像 1011）`);
      }
      F.push({ ...base, fail: f, note: `第 ${f + 1} 顆壞了（紅）。它上面有 ${grid.map(r => r[f]).map(c => (c.k === 'P' ? `P${c.b}` : `D${c.b}${c.k === 'M' ? '（副本）' : ''}`)).join('、')}。`, tag: `第 ${f + 1} 顆壞` });
      let note, bits = null;
      if (lv === 0) note = `RAID 0 沒有多存任何東西：第 ${f + 1} 顆上的資料塊全部找不回來。檔案是切塊輪流放的，稍微大一點的檔案都會缺塊——壞一顆就等於全毀。`;
      else if (lv === 1) note = `RAID ${nm}：第 ${f + 1} 顆的每一塊，跟它同一組的第 ${(f ^ 1) + 1} 顆都有一模一樣的副本，直接複製回來。同一組兩顆都壞才救不回來。`;
      else {
        const row = grid[0], data = []; let j = 0; row.forEach((c, d) => { if (c.k === 'D') data[d] = vals[j++]; });
        const P = vals.reduce((a, b) => RDL.xor(a, b));
        const val = row.map((c, d) => (c.k === 'P' ? P : data[d]));
        const lost = val[f], others = val.filter((_, d) => d !== f), back = others.reduce((a, b) => RDL.xor(a, b));
        bits = { val, back };
        const lab = c => (c.k === 'P' ? `P${c.b}` : `D${c.b}`);
        note = `第 1 條：P1 = ${vals.join(' ⊕ ')} = ${P}。${lab(row[f])} 不見了，把同一條其他塊 XOR 起來：${others.join(' ⊕ ')} = ${back}${back === lost ? ' ✓' : ''}。每一條都這樣算，第 ${f + 1} 顆整顆救回來；再壞第二顆就救不了。`;
      }
      F.push({ ...base, fail: f, rec: true, bits, done: true, note, tag: lv === 0 ? '全毀' : '救回來' });
      return F;
    }
    if (lv !== 4 && lv !== 5) throw new Error('小寫入要選 RAID 4 或 5（有同位元才需要改 P）');
    const ws = String(v.w).trim().split(/[\s,，]+/).filter(Boolean).map(Number), maxB = S * (n - 1);
    if (!ws.length || ws.length > 8 || ws.some(b => !Number.isInteger(b) || b < 1 || b > maxB)) throw new Error(`資料塊編號 1～${maxB}，最多 8 個`);
    const io = Array(n).fill(0);
    ws.forEach((b, i) => {
      const { s, d, p } = RDL.where(lv, n, b);
      io[d] += 2; io[p] += 2;
      F.push({ ...base, w: { s, d, p, b }, io: io.slice(), note: `寫 D${b}（第 ${d + 1} 顆）：讀舊 D${b}、讀舊 P${s + 1}（第 ${p + 1} 顆），算新 P = 舊 P ⊕ 舊 D ⊕ 新 D，再寫 D${b}、寫 P${s + 1}：4 次 I/O。`, tag: `寫 D${b}` });
    });
    const mx = Math.max(...io), hot = io.indexOf(mx);
    F.push({ ...base, io, done: true, note: `${ws.length} 次小寫入共 ${4 * ws.length} 次 I/O。${lv === 4 ? `每一次都要改同位元，全擠在第 ${n} 顆（${mx} 次）：它就是瓶頸，其他顆再閒也沒用。` : (io.every(x => x === mx) ? `同位元輪流放，每顆都是 ${mx} 次` : `同位元輪流放，最忙的第 ${hot + 1} 顆也只有 ${mx} 次`) + '：寫入分散開來，可以同時進行。'}`, tag: `最忙 ${mx} 次` });
    return F;
  },
  render(f, st) {
    const n = f.n, lab = c => (c.k === 'P' ? `P${c.b}` : `D${c.b}${c.k === 'M' ? '′' : ''}`);
    const rows = f.grid.map((r, s) => [`第 ${s + 1} 條`, ...r.map((c, d) => (f.bits && s === 0 ? `${lab(c)}<br><small>${d === f.fail && f.rec ? f.bits.back : f.bits.val[d]}</small>` : lab(c)))]);
    if (f.io) rows.push(['讀寫次數', ...f.io]);
    const cls = (i, j) => {
      if (!j) return '';
      const d = j - 1;
      if (f.io && i === f.grid.length) return !f.done ? '' : f.lv === 4 ? (f.io[d] === Math.max(...f.io) ? 'flt' : '') : 'ok';
      if (f.w && i === f.w.s && (d === f.w.d || d === f.w.p)) return 'cur';
      if (f.fail === d) return f.rec ? (f.lv === 0 ? 'flt' : 'ok') : 'flt';
      if (f.grid[i] && f.grid[i][d].k === 'P') return 'rd-p';
      return '';
    };
    let h = `<div class="sb-tbl rd-t">${htmlTable(rows, { head: ['', ...[...Array(n).keys()].map(d => `第 ${d + 1} 顆`)], cls })}</div>`;
    const lg = ['灰底：同位元 P', f.mode === 'fail' && f.lv === 1 ? '′：鏡像副本' : '', f.fail != null ? (f.rec ? (f.lv === 0 ? '紅：找不回來' : '綠：救回來的') : '紅：壞掉的那顆') : '', f.w ? '藍：這次要讀寫的兩塊' : '', f.done && f.io ? (f.lv === 4 ? '紅：瓶頸' : '綠：分散開來') : ''].filter(x => x && !(x.startsWith('灰底') && f.lv < 4));
    st.innerHTML = h + `<p class="lm-cap">${lg.join('　')}</p>`;
  },
});

/* ============ 多層頁表：兩層省多少、一個位址怎麼查、64 位元要幾層（作業系統：os-memory#4） ============ */
const MLP = {
  lg: x => Math.round(Math.log2(x)),
  sz(b) { // 位元組 → 好讀的單位
    const u = [['PB', 50], ['TB', 40], ['GB', 30], ['MB', 20], ['KB', 10]];
    for (const [n, e] of u) if (b >= 2 ** e && Number.isInteger(b / 2 ** e)) return b / 2 ** e + ' ' + n;
    return b + ' B';
  },
  hex: (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 1, '0'),
  bin: (n, w) => n.toString(2).padStart(w, '0'),
  // 位元條：parts=[{n:位元數, t:標籤, c:class}]
  bar(parts, tot) {
    const W = 330, x0 = 4, m = 34; let x = x0, h = '';
    parts.forEach(p => {
      const w = m + (W - x0 * 2 - m * parts.length) * p.n / tot;
      h += `<rect x="${x}" y="6" width="${w - 2}" height="38" rx="4" class="mp-b ${p.c || ''}"/>` + LM.text(x + w / 2 - 1, 22, p.t, 'mp-l', 'middle') + LM.text(x + w / 2 - 1, 38, p.n, 'mp-s', 'middle');
      x += w;
    });
    return LM.W(W, 50, h, 'mp-w');
  },
};
Labs.reg({
  id: 'mlpt', title: '多層頁表：省多少、查幾次', subject: 'os', lessons: ['os-memory'],
  desc: '單層頁表不管用多少都要整張；兩層只替用到的區域建內層表。再看一個位址怎麼一層一層查，以及 64 位元要切幾層',
  form: [
    { id: 'mode', label: '', type: 'select', options: [['size', '兩層頁表省多少'], ['walk', '查一個位址'], ['lv', '要切幾層']], value: 'size' },
    { id: 'B', label: '位址幾位元', type: 'number', value: 32, size: 3 },
    { id: 'P', label: '頁大小（KB）', type: 'number', value: 4, size: 3 },
    { id: 'E', label: '每個 PTE 幾位元組', type: 'number', value: 4, size: 3 },
    { id: 'used', label: '用到的區域（MB，像 0-4 4092-4096）', value: '0-4 4092-4096', size: 20 },
    { id: 'addr', label: '要查的位址（16 進位）', value: '0x00403ABC', size: 12 },
  ],
  presets: [
    { name: '剛剛的寫：最底 4 MB＋最頂 4 MB', v: { mode: 'size', B: 32, P: 4, E: 4, used: '0-4 4092-4096' } },
    { name: '整個位址空間都用滿', v: { mode: 'size', B: 32, P: 4, E: 4, used: '0-4096' } },
    { name: '查位址 0x00403ABC', v: { mode: 'walk', B: 32, P: 4, E: 4, addr: '0x00403ABC' } },
    { name: '例題：64 位元、8 KB 頁、PTE 8 位元組', kp: 'os-memory#4', v: { mode: 'lv', B: 64, P: 8, E: 8 } },
  ],
  build(v) {
    const B = Math.floor(+v.B), P = +v.P, E = Math.floor(+v.E), F = [];
    if (!(B >= 16 && B <= 64)) throw new Error('位址 16～64 位元');
    if (!(P >= 1 && P <= 64 && Number.isInteger(Math.log2(P)))) throw new Error('頁大小用 1、2、4…64 KB');
    if (![2, 4, 8].includes(E)) throw new Error('PTE 用 2、4 或 8 位元組');
    const page = P * 1024, d = MLP.lg(page), pn = B - d, k = MLP.lg(page / E);
    const one = 2 ** pn * E, base = { B, d, pn, k };
    if (v.mode === 'lv') {
      const L = Math.ceil(pn / k), top = pn - k * (L - 1);
      F.push({ ...base, parts: [{ n: pn, t: '頁號', c: '' }, { n: d, t: '位移', c: 'mp-off' }], note: `${P} KB＝2^${d}：位移 ${d} 位元，頁號剩 ${B} − ${d} = ${pn} 位元。單層頁表要 2^${pn} 項，${MLP.sz(one)}，根本放不下。`, tag: `頁號 ${pn} 位元` });
      F.push({ ...base, parts: [{ n: pn, t: '頁號', c: '' }, { n: d, t: '位移', c: 'mp-off' }], note: `每一層的表要剛好放進一頁：一頁 ${page} 位元組 ÷ ${E} 位元組 = 2^${k} 個 PTE，所以每層吃 ${k} 位元。`, tag: `每層 ${k} 位元` });
      const parts = [...Array(L).keys()].map(i => ({ n: i ? k : top, t: `L${i + 1}`, c: i ? '' : (top < k ? 'mp-top' : '') })).concat([{ n: d, t: '位移', c: 'mp-off' }]);
      F.push({ ...base, parts, done: true, note: `⌈${pn} ÷ ${k}⌉ = ${L} 層${top < k ? `（最外層只剩 ${top} 位元）` : ''}。沒有 TLB 時，每次轉換要先讀 ${L} 次頁表，再讀 1 次資料${L > 4 ? '——太多了，所以 64 位元改用雜湊頁表、反轉頁表，或只用 48 位元' : ''}。`, tag: `${L} 層` });
      return F;
    }
    const ob = pn - k;
    if (ob < 1) throw new Error('頁號比一層還短，不用分兩層');
    if (B > 40) throw new Error('「省多少」和「查位址」請用 40 位元以內（64 位元選「要切幾層」）');
    const parts2 = [{ n: ob, t: '外層 p1', c: '' }, { n: k, t: '內層 p2', c: '' }, { n: d, t: '位移 d', c: 'mp-off' }];
    const outer = 2 ** ob * E, chunk = 2 ** (k + d);
    if (v.mode === 'walk') {
      const s = String(v.addr).trim().replace(/^0x/i, '');
      if (!/^[0-9a-f]{1,10}$/i.test(s)) throw new Error('位址用 16 進位，像 0x00403ABC');
      const a = parseInt(s, 16);
      if (a >= 2 ** B) throw new Error(`位址超過 ${B} 位元`);
      const p1 = Math.floor(a / chunk), p2 = Math.floor(a / page) % 2 ** k, off = a % page;
      const it = 0x2A0 + p1, fr = 0x1C30 + ((p1 * 37 + p2 * 11) % 997), pa = fr * page + off;
      const W = Math.ceil(B / 4), bits = MLP.bin(a, B), g = [bits.slice(0, ob), bits.slice(ob, ob + k), bits.slice(ob + k)];
      const wb = { ...base, ob, g, a: MLP.hex(a, W) };
      F.push({ ...wb, parts: parts2, cur: -1, note: `${MLP.hex(a, W)} 寫成二進位，切成 ${ob}｜${k}｜${d}：p1 = ${p1}、p2 = ${p2}、d = ${MLP.hex(off)}。`, tag: `p1=${p1} p2=${p2}` });
      F.push({ ...wb, parts: parts2, cur: 0, rows: [['外層第 ' + p1 + ' 項', `內層表在頁框 ${MLP.hex(it)}`]], note: `第 1 次讀記憶體：外層頁表第 ${p1} 項，拿到這一塊（${MLP.sz(chunk)}）的內層表在哪個頁框。`, tag: '讀外層' });
      F.push({ ...wb, parts: parts2, cur: 1, rows: [['外層第 ' + p1 + ' 項', `內層表在頁框 ${MLP.hex(it)}`], ['內層第 ' + p2 + ' 項', `資料在頁框 ${MLP.hex(fr)}`]], note: `第 2 次讀記憶體：那張內層表的第 ${p2} 項，拿到資料所在的頁框 ${MLP.hex(fr)}。`, tag: '讀內層' });
      F.push({ ...wb, parts: parts2, cur: 2, done: true, rows: [['外層第 ' + p1 + ' 項', `內層表在頁框 ${MLP.hex(it)}`], ['內層第 ' + p2 + ' 項', `資料在頁框 ${MLP.hex(fr)}`], ['實體位址', MLP.hex(pa, W)]], note: `頁框號 ${MLP.hex(fr)} 接上位移 d = ${MLP.hex(off)}，就是實體位址 ${MLP.hex(pa, W)}；第 3 次讀記憶體才拿到資料。兩層頁表：1 次存取變 3 次，所以要 TLB——命中就直接拿到頁框，只剩 1 次。（表裡的頁框號是假設的）`, tag: '3 次讀記憶體' });
      return F;
    }
    const tot = 2 ** B / 2 ** 20, rs = String(v.used).trim().split(/[\s,，]+/).filter(Boolean);
    const segs = rs.map(r => { const m = r.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/); if (!m) throw new Error('區域寫成 起-迄（MB），像 0-4'); return [+m[1], +m[2]]; });
    if (!segs.length || segs.some(([x, y]) => !(x < y && y <= tot))) throw new Error(`區域要在 0～${tot} MB 之間，起點小於終點`);
    const cm = chunk / 2 ** 20, used = new Set();
    segs.forEach(([x, y]) => { for (let c = Math.floor(x / cm); c * cm < y; c++) used.add(c); });
    const n = used.size, N = 2 ** ob, two = outer + n * page;
    F.push({ ...base, parts: [{ n: pn, t: '頁號', c: '' }, { n: d, t: '位移', c: 'mp-off' }], sum: [['單層', `2^${pn} 項 × ${E} B`, MLP.sz(one)]], note: `單層頁表：頁號 ${pn} 位元，2^${pn} 項 × ${E} 位元組 = ${MLP.sz(one)}。不管行程用了多少，整張都要建，而且要連續。`, tag: `單層 ${MLP.sz(one)}` });
    F.push({ ...base, parts: parts2, sum: [['單層', `2^${pn} 項 × ${E} B`, MLP.sz(one)], ['外層', `2^${ob} 項 × ${E} B`, MLP.sz(outer)]], note: `兩層：頁號切成 ${ob} + ${k}。外層 2^${ob} 項 = ${MLP.sz(outer)}；每張內層表 2^${k} 項 = ${MLP.sz(2 ** k * E)}${2 ** k * E === page ? '，剛好一頁' : ''}，管 ${MLP.sz(chunk)} 的位址。`, tag: '切兩層' });
    const runs = []; let c = 0;
    while (c < N) { const u = used.has(c); let e = c; while (e + 1 < N && used.has(e + 1) === u) e++; runs.push([c, e, u]); c = e + 1; }
    const orow = runs.flatMap(([x, y, u]) => (u && y - x < 2 ? [...Array(y - x + 1).keys()].map(i => [x + i, x + i, u]) : [[x, y, u]])).map(([x, y, u]) => [x === y ? `${x}` : `${x}～${y}`, u ? (x === y ? '→ 內層表' : `→ 內層表 × ${y - x + 1}`) : `空，不用建（${y - x + 1} 項）`, `${+(x * cm).toFixed(2)}～${+((y + 1) * cm).toFixed(2)} MB`, u]);
    F.push({ ...base, parts: parts2, orow, sum: [['單層', `2^${pn} 項 × ${E} B`, MLP.sz(one)], ['外層', `2^${ob} 項 × ${E} B`, MLP.sz(outer)], ['內層', `${n} 張 × ${MLP.sz(page)}`, MLP.sz(n * page)]], note: `用到的區域 ${segs.map(([x, y]) => `${x}～${y} MB`).join('、')} 落在外層 ${n} 項裡，${n === N ? '每一項都要建內層表' : '只替它們建內層表'}：${n} 張。`, tag: `內層 ${n} 張` });
    F.push({ ...base, parts: parts2, orow, done: true, sum: [['單層', `2^${pn} 項 × ${E} B`, MLP.sz(one)], ['外層', `2^${ob} 項 × ${E} B`, MLP.sz(outer)], ['內層', `${n} 張 × ${MLP.sz(page)}`, MLP.sz(n * page)], ['兩層合計', '', MLP.sz(two)]], win: two < one,
      note: two < one ? `兩層合計 ${MLP.sz(outer)} + ${MLP.sz(n * page)} = ${MLP.sz(two)}，比單層的 ${MLP.sz(one)} 省很多：沒用到的區域，內層表根本不建。代價是查一次要多讀一次記憶體。` : `整個位址空間都用到：兩層合計 ${MLP.sz(two)}，反而比單層多了外層那 ${MLP.sz(outer)}。兩層省的是「沒用到的部分」。`, tag: `兩層 ${MLP.sz(two)}` });
    return F;
  },
  render(f, st) {
    const parts = f.parts.map((p, i) => ({ ...p, c: p.c + (f.cur === i ? ' mp-cur' : '') }));
    let h = MLP.bar(parts, f.B);
    if (f.g) h += `<p class="mp-addr"><span class="${f.cur === 0 ? 'mp-on' : ''}">${f.g[0]}</span> <span class="${f.cur === 1 ? 'mp-on' : ''}">${f.g[1]}</span> <span class="${f.cur === 2 ? 'mp-on' : ''}">${f.g[2]}</span></p>`;
    if (f.rows) h += `<div class="sb-tbl">${htmlTable(f.rows, { cls: i => (i === f.rows.length - 1 ? (f.done ? 'ok' : 'cur') : '') })}</div>`;
    // 大小表一直在上面，外層表後來才出現、放下面：已經在看的東西不會被擠走
    if (f.sum) h += `<div class="sb-tbl">${htmlTable(f.sum, { head: ['', '怎麼算', '大小'], cls: (i, j) => (f.done && i === f.sum.length - 1 && j === 2 ? (f.win ? 'ok' : 'flt') : '') })}</div>`;
    if (f.orow) h += `<div class="sb-tbl">${htmlTable(f.orow.map(r => r.slice(0, 3)), { head: ['外層第幾項', '指到', '管的位址'], cls: i => (f.orow[i][3] ? 'ok' : 'mp-no') })}</div>`;
    const lg = [f.cur != null && f.cur >= 0 ? '藍：這一步在用的位元' : '', f.orow ? (f.done && f.win ? '綠：有建內層表／合計比單層省' : '綠：有建內層表') : '', f.orow && f.orow.some(r => !r[3]) ? '淡：空的，不用建' : '', f.done && f.sum && !f.win ? '紅：合計比單層還大' : '', f.rows && f.done ? '綠：查到的實體位址' : '', f.parts[0].t === 'L1' ? 'L1＝最外層，數字＝吃幾位元' : '', f.parts.some(p => p.c.includes('mp-top')) ? '虛線：最外層沒用滿' : ''].filter(Boolean);
    st.innerHTML = h + (lg.length ? `<p class="lm-cap">${lg.join('　')}</p>` : '');
  },
});

/* ============ 最大流／最小割：擴增路徑、反向邊、最後從 s 走得到的點就是割（演算法：al-mst-flow#2） ============ */
const MXF = {
  parse(src) {
    const tok = String(src).trim().split(/[\s,，、]+/).filter(Boolean), cap = [], es = [];
    for (const t of tok) {
      const m = t.match(/^([^:：]+)[:：](\d+)$/);
      if (!m) throw new Error(`看不懂「${t}」：寫成 s>a:3（從 s 到 a，容量 3）`);
      es.push(m[1]); cap.push(+m[2]);
    }
    const G = SC.parse(es.join(' '), true);
    if (G.E.length !== es.length) throw new Error('同一條邊不要寫兩次');
    if (G.E.some(([u, v]) => G.E.some(([a, b]) => a === v && b === u))) throw new Error('兩點之間只放一個方向（反向邊由殘餘網路自己產生）');
    const s = G.V.indexOf('s'), t = G.V.indexOf('t');
    if (s < 0 || t < 0) throw new Error('要有源點 s 和匯點 t');
    return { G, cap, s, t };
  },
  // 殘餘網路上的一步：從 u 走到 v，可以順著邊（還有空間）或逆著邊（退回已送的）
  step(G, cap, f, u, v) {
    const i = G.E.findIndex(([a, b]) => a === u && b === v);
    if (i >= 0) return { i, fw: true, r: cap[i] - f[i] };
    const j = G.E.findIndex(([a, b]) => a === v && b === u);
    if (j >= 0) return { i: j, fw: false, r: f[j] };
    return null;
  },
  bfs(G, cap, f, s) {
    const prev = Array(G.n).fill(-1), seen = Array(G.n).fill(false), q = [s]; seen[s] = true;
    while (q.length) {
      const u = q.shift();
      for (let v = 0; v < G.n; v++) if (!seen[v]) { const st = MXF.step(G, cap, f, u, v); if (st && st.r > 0) { seen[v] = true; prev[v] = u; q.push(v); } }
    }
    return { prev, seen };
  },
};
Labs.reg({
  id: 'mflow', title: '最大流：擴增路徑與最小割', subject: 'al', lessons: ['al-mst-flow'],
  desc: '每次在殘餘網路找一條 s 到 t 的路，送「路上最細的那段」；反向邊可以把送錯的退回。走不到 t 時，從 s 走得到的點就是最小割的一邊',
  form: [
    { id: 'E', label: '邊（u>v:容量）', value: 's>a:3 s>b:2 a>b:1 a>t:2 b>t:3', wide: true },
    { id: 'mode', label: '怎麼找路', type: 'select', options: [['bfs', 'BFS（Edmonds–Karp）'], ['own', '自己選路徑']], value: 'bfs' },
    { id: 'P', label: '自己選的路徑（用 - 連，空白隔開）', value: 's-a-b-t s-b-a-t', size: 22 },
  ],
  presets: [
    { name: '剛剛的寫：5 條邊', v: { E: 's>a:3 s>b:2 a>b:1 a>t:2 b>t:3', mode: 'bfs' } },
    { name: '先走中間那條，再靠反向邊退回', v: { E: 's>a:1 s>b:1 a>b:1 a>t:1 b>t:1', mode: 'own', P: 's-a-b-t s-b-a-t' } },
    { name: '只走中間那條就停：還不是最大', v: { E: 's>a:1 s>b:1 a>b:1 a>t:1 b>t:1', mode: 'own', P: 's-a-b-t' } },
    { name: '例題：s→a:3 等 5 條邊', kp: 'al-mst-flow#2', v: { E: 's>a:3 s>b:2 a>b:1 a>t:2 b>t:3', mode: 'bfs' } },
  ],
  build(v) {
    const { G, cap, s, t } = MXF.parse(v.E), f = cap.map(() => 0), F = [], N = u => G.V[u];
    const snap = (o) => F.push({ G, cap, f: f.slice(), s, t, ...o });
    snap({ note: `每條邊寫「已送／容量」。從 ${N(s)} 送到 ${N(t)}，每條邊不能超過容量，中間的點流進＝流出。` });
    let tot = 0;
    const aug = (path, how) => {
      const st = []; for (let k = 0; k + 1 < path.length; k++) st.push(MXF.step(G, cap, f, path[k], path[k + 1]));
      const bad = st.findIndex(x => !x || x.r <= 0);
      if (bad >= 0) throw new Error(`${N(path[bad])}→${N(path[bad + 1])} ${st[bad] ? '已經沒有殘餘容量' : '沒有這條邊'}，這條路走不通`);
      const b = Math.min(...st.map(x => x.r)), on = st.map(x => x.i), back = st.filter(x => !x.fw).map(x => x.i);
      const pn = path.map(N).join('→');
      snap({ on, back, note: `${how}${pn}。殘餘容量依序 ${st.map(x => x.r).join('、')}，被最細的卡住：送 ${b}。${back.length ? `其中 ${back.map(i => `${N(G.E[i][1])}→${N(G.E[i][0])}`).join('、')} 是反向邊：把原本 ${back.map(i => `${N(G.E[i][0])}→${N(G.E[i][1])}`).join('、')} 送的退回 ${b}。` : ''}` });
      st.forEach(x => { f[x.i] += x.fw ? b : -b; }); tot += b;
      snap({ on, back, note: `更新後總流量 ${tot}。` });
    };
    if (v.mode === 'own') {
      const ps = String(v.P).trim().split(/\s+/).filter(Boolean);
      if (!ps.length || ps.length > 6) throw new Error('寫 1～6 條路徑，像 s-a-t');
      ps.forEach((p, i) => {
        const path = p.split(/[-–→]/).map(x => G.V.indexOf(x));
        if (path.some(x => x < 0)) throw new Error(`「${p}」裡有圖上沒有的點`);
        if (path[0] !== s || path[path.length - 1] !== t) throw new Error(`「${p}」要從 s 開始、到 t 結束`);
        aug(path, `第 ${i + 1} 條：`);
      });
    } else {
      for (let it = 0; it < 12; it++) {
        const { prev, seen } = MXF.bfs(G, cap, f, s);
        if (!seen[t]) break;
        const path = [t]; while (path[0] !== s) path.unshift(prev[path[0]]);
        aug(path, `BFS 找到最短的擴增路徑 `);
      }
    }
    const { seen, prev } = MXF.bfs(G, cap, f, s), S = G.V.map((_, u) => seen[u]);
    if (seen[t]) {
      const path = [t]; while (path[0] !== s) path.unshift(prev[path[0]]);
      const st = []; for (let k = 0; k + 1 < path.length; k++) st.push(MXF.step(G, cap, f, path[k], path[k + 1]));
      const back = st.filter(x => !x.fw).map(x => x.i);
      snap({ done: true, on: st.map(x => x.i), back, warn: true, note: `殘餘網路還走得到 ${N(t)}：${path.map(N).join('→')}${back.length ? `（要走反向邊 ${back.map(i => `${N(G.E[i][1])}→${N(G.E[i][0])}`).join('、')}）` : ''}。所以 ${tot} 還不是最大流——沒有反向邊的話，就會卡在這裡。` });
      return F;
    }
    const cut = G.E.map(([a, b], i) => (S[a] && !S[b] ? i : -1)).filter(i => i >= 0), cc = cut.reduce((x, i) => x + cap[i], 0);
    snap({ done: true, S, cut, note: `殘餘網路從 ${N(s)} 只走得到 {${G.V.filter((_, u) => S[u]).join(', ')}}，到不了 ${N(t)}：沒有擴增路徑，最大流 ${tot}。這些點當 S，跨到另一邊的邊 ${cut.map(i => `${N(G.E[i][0])}→${N(G.E[i][1])}(${cap[i]})`).join('、')} 全都滿了，割的容量 ${cc}＝最大流。` });
    return F;
  },
  render(f, st) {
    const k = Math.min(1.4, 330 / f.G.W), G = { ...f.G, P: f.G.P.map(([x, y]) => [x * k, y * 1.25]), W: f.G.W * k, H: f.G.H * 1.25 }, on = new Set(f.on || []), bk = new Set(f.back || []), cut = new Set(f.cut || []);
    let e = '', lab = '', nd = '';
    G.E.forEach(([u, v], i) => {
      const cls = on.has(i) ? 'on' + (bk.has(i) ? ' bk' : '') : '';
      if (cut.has(i)) e += SC.edge(G, i, false, 'gm-opt').replace(/ marker-end="[^"]*"/, '');
      e += SC.edge(G, i, false, cls);
      const [x1, y1] = G.P[u], [x2, y2] = G.P[v], L = Math.hypot(x2 - x1, y2 - y1) || 1, b = G.bend(i) / 2;
      const mx = (x1 + x2) / 2 - (y2 - y1) / L * b, my = (y1 + y2) / 2 + (x2 - x1) / L * b;
      lab += LM.text(mx, my + 4, `${f.f[i]}/${f.cap[i]}`, 'sc-l mf-l' + (f.f[i] === f.cap[i] ? ' mf-full' : ''));
    });
    G.V.forEach((_, u) => { nd += SC.node(G, u, f.S && f.S[u] ? 'jn-ok' : ''); });
    const svg = LM.W(G.W, G.H, SC.mk() + e + nd + lab, 'mf-w');
    const lg = [f.on && !f.warn ? '藍：這次的擴增路徑' : '', f.back && f.back.length ? '藍虛線：逆著走（退回）' : '', f.warn ? '藍：還找得到的擴增路徑' : '', f.S ? '綠點：S（從 s 走得到）　綠底的邊：割' : '', '粗體數字：滿了'].filter(Boolean);
    st.innerHTML = svg + `<p class="lm-cap">${lg.join('　')}</p>`;
  },
});

/* ============ 比較排序下界：每問一次「x < y？」，對手專挑留下比較多排法的答案（資結：ds-sort#2） ============ */
const DTL = {
  perms(a) { if (a.length <= 1) return [a]; const r = []; a.forEach((x, i) => DTL.perms(a.filter((_, j) => j !== i)).forEach(p => r.push([x, ...p]))); return r; },
  fact: n => (n <= 1 ? 1 : n * DTL.fact(n - 1)),
  less: (p, x, y) => p.indexOf(x) < p.indexOf(y),
};
Labs.reg({
  id: 'dtree', title: '比較排序下界：對手讓你最晚猜到', subject: 'ds', lessons: ['ds-sort'],
  desc: '一開始 n! 種排法都有可能。每問一次「x < y？」，對手專挑留下比較多的答案；看要問幾次才剩一種，跟 ⌈lg n!⌉ 比',
  form: [
    { id: 'n', label: '幾個數（3～5）', type: 'number', value: 3, size: 3 },
    { id: 'mode', label: '怎麼問', type: 'select', options: [['auto', '每次挑切得最平均的'], ['own', '自己決定問哪兩個']], value: 'auto' },
    { id: 'q', label: '自己問的（像 ab cd ac，ab＝問 a < b？）', value: 'ab ac ad bc bd cd', size: 20 },
  ],
  presets: [
    { name: '剛剛的填空：3 個數', v: { n: 3, mode: 'auto' } },
    { name: '剛剛的選擇：4 個數', v: { n: 4, mode: 'auto' } },
    { name: '4 個數，每一對都問一次', v: { n: 4, mode: 'own', q: 'ab ac ad bc bd cd' } },
    { name: '白問：問過 ab 又問 ba', v: { n: 4, mode: 'own', q: 'ab ba ac' } },
    { name: '5 個數', v: { n: 5, mode: 'auto' } },
  ],
  build(v) {
    const n = Math.floor(+v.n);
    if (!(n >= 3 && n <= 5)) throw new Error('3～5 個數');
    const L = 'abcde'.slice(0, n).split(''), all = DTL.perms(L), N = all.length, lb = Math.ceil(Math.log2(N) - 1e-9), F = [];
    let alive = all.map((_, i) => i), cnt = [N];
    const kill = new Set(), snap = o => F.push({ L, all, alive: alive.slice(), kill: new Set(kill), cnt: cnt.slice(), lb, ...o });
    snap({ note: `${n} 個不同的數有 ${n}! = ${N} 種排法（每一格是一種：由小到大的順序）。每問一次「x < y？」最多把可能砍一半，所以至少要問 ⌈lg ${N}⌉ = ${lb} 次。` });
    let qs = [];
    if (v.mode === 'own') {
      qs = String(v.q).trim().toLowerCase().split(/[\s,，]+/).filter(Boolean).map(s => {
        const m = s.match(/^([a-e])\s*[<>]?\s*([a-e])$/);
        if (!m || m[1] === m[2] || !L.includes(m[1]) || !L.includes(m[2])) throw new Error(`「${s}」要寫成兩個不同的字母，像 ab（只能用 ${L.join('、')}）`);
        return [m[1], m[2]];
      });
      if (!qs.length || qs.length > 10) throw new Error('問 1～10 次');
    }
    for (let k = 0; alive.length > 1 && k < (v.mode === 'own' ? qs.length : 12); k++) {
      let x, y;
      if (v.mode === 'own') [x, y] = qs[k];
      else {
        let best = null;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const yes = alive.filter(p => DTL.less(all[p], L[i], L[j])).length, m = Math.max(yes, alive.length - yes);
          if (!best || m < best.m) best = { x: L[i], y: L[j], m };
        }
        ({ x, y } = best);
      }
      const yes = alive.filter(p => DTL.less(all[p], x, y)), no = alive.filter(p => !DTL.less(all[p], x, y));
      const ans = yes.length >= no.length, keep = ans ? yes : no, drop = ans ? no : yes;
      if (!drop.length) { snap({ q: [x, y], waste: true, note: `問「${x} < ${y}？」：剩下的 ${alive.length} 種答案都一樣，這一問白問了，一種都沒砍掉。` }); continue; }
      drop.forEach(p => kill.add(p));
      alive = keep; cnt.push(alive.length);
      snap({ q: [x, y], drop: new Set(drop), note: `問「${x} < ${y}？」：剩下的排法裡 ${yes.length} 種是、${no.length} 種否。對手回答「${ans ? '是' : '否'}」，留下 ${keep.length} 種${yes.length === no.length ? '（剛好一半）' : ''}。` });
    }
    const k = cnt.length - 1 + F.filter(f => f.waste).length;
    if (alive.length === 1) snap({ done: true, note: `問了 ${k} 次只剩一種：${all[alive[0]].join(' < ')}。${k === lb ? `剛好等於下界 ⌈lg ${N}⌉ = ${lb}：沒辦法更少，因為 2^${lb - 1} = ${2 ** (lb - 1)} < ${N}。` : `比下界 ${lb} 多了 ${k - lb} 次。`}` });
    else snap({ done: true, note: `問完了，還剩 ${alive.length} 種分不出來：至少還要再問 ⌈lg ${alive.length}⌉ = ${Math.ceil(Math.log2(alive.length))} 次。` });
    return F;
  },
  render(f, st) {
    const chips = f.all.map((p, i) => {
      const c = f.drop && f.drop.has(i) ? 'bad' : f.kill.has(i) ? 'dt-off' : f.done && f.alive.length === 1 ? 'ok' : '';
      return `<span class="mn-t ${c}">${p.join('')}</span>`;
    }).join('');
    const bar = f.cnt.map((c, i) => `<span class="${i === f.cnt.length - 1 ? 'dt-now' : ''}">${c}</span>`).join(' → ');
    const lg = [f.drop ? '紅：這一問被排除的' : '', f.kill.size ? '淡：之前就排除了' : '', f.done && f.alive.length === 1 ? '綠：唯一剩下的' : ''].filter(Boolean);
    st.innerHTML = (f.q ? `<p class="dt-q">問：${f.q[0]} &lt; ${f.q[1]}？</p>` : '') + `<div class="eg-g dt-g">${chips}</div><p class="dt-c">剩下幾種：${bar}　｜　下界 ${f.lb} 次</p>` + (lg.length ? `<p class="lm-cap">${lg.join('　')}</p>` : '');
  },
});

/* ============ 最小平方：資料點、最佳直線、誤差垂直於 A 的每一行（線性代數：la-ortho#3） ============ */
const LSQ = {
  g: (a, b) => (b ? LSQ.g(b, a % b) : Math.abs(a) || 1),
  q(n, d = 1) { if (d < 0) { n = -n; d = -d; } const k = LSQ.g(Math.abs(n), d); return { n: n / k, d: d / k }; },
  add: (x, y) => LSQ.q(x.n * y.d + y.n * x.d, x.d * y.d),
  sub: (x, y) => LSQ.q(x.n * y.d - y.n * x.d, x.d * y.d),
  mul: (x, y) => LSQ.q(x.n * y.n, x.d * y.d),
  div: (x, y) => LSQ.q(x.n * y.d, x.d * y.n),
  v: x => x.n / x.d,
  s: x => (x.d === 1 ? `${x.n}` : `${x.n}/${x.d}`).replace('-', '−'),
  // 讀一個數（最多兩位小數）成分數
  rd(t) { const m = String(t).match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/); if (!m) return null; const f = m[3] || ''; return LSQ.q((m[1] ? -1 : 1) * (+m[2] * 10 ** f.length + (+f || 0)), 10 ** f.length); },
};
Labs.reg({
  id: 'lsq', title: '最小平方：誤差和每一行都垂直', subject: 'la', lessons: ['la-ortho'],
  desc: '資料點配一條直線 y = C + Dt：寫出 A、b，解正規方程 AᵀA x̂ = Aᵀb。畫出每一點的誤差，檢查它跟 A 的兩行都垂直；也可以自己畫一條線比平方和',
  form: [
    { id: 'pts', label: '資料點 (t, y)', value: '(0,1) (1,3) (2,4)', size: 24 },
    { id: 'own', label: '自己猜一條線 C D（空白＝不比）', value: '', size: 8 },
  ],
  presets: [
    { name: '剛剛的寫：(0,1) (1,3) (2,4)', v: { pts: '(0,1) (1,3) (2,4)', own: '' } },
    { name: '剛剛的填空：(0,6) (1,0) (2,0)', v: { pts: '(0,6) (1,0) (2,0)', own: '' } },
    { name: '自己猜 y = 6 − 3t 來比', v: { pts: '(0,6) (1,0) (2,0)', own: '6 -3' } },
    { name: '四個點', v: { pts: '(0,0) (1,1) (2,1) (3,3)', own: '' } },
    { name: '例題：三點 y=6,0,0', kp: 'la-ortho#3', v: { pts: '(0,6) (1,0) (2,0)', own: '' } },
  ],
  build(v) {
    const P = [...String(v.pts).matchAll(/\(\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*\)/g)].map(m => [LSQ.rd(m[1]), LSQ.rd(m[2])]);
    if (P.length < 2 || P.length > 6 || P.some(p => !p[0] || !p[1])) throw new Error('寫 2～6 個點，像 (0,1) (1,3)，最多兩位小數');
    if (P.some(([t, y]) => Math.abs(LSQ.v(t)) > 20 || Math.abs(LSQ.v(y)) > 20)) throw new Error('座標請在 −20～20 之間');
    const Z = LSQ.q(0), sum = f => P.reduce((a, p) => LSQ.add(a, f(p)), Z), n = LSQ.q(P.length);
    const St = sum(p => p[0]), Stt = sum(p => LSQ.mul(p[0], p[0])), Sy = sum(p => p[1]), Sty = sum(p => LSQ.mul(p[0], p[1]));
    const det = LSQ.sub(LSQ.mul(n, Stt), LSQ.mul(St, St));
    if (!det.n) throw new Error('每個點的 t 都一樣：A 的兩行相依，直線不唯一');
    const C = LSQ.div(LSQ.sub(LSQ.mul(Stt, Sy), LSQ.mul(St, Sty)), det), D = LSQ.div(LSQ.sub(LSQ.mul(n, Sty), LSQ.mul(St, Sy)), det);
    const p = P.map(([t]) => LSQ.add(C, LSQ.mul(D, t))), e = P.map(([, y], i) => LSQ.sub(y, p[i]));
    const sse = e.reduce((a, x) => LSQ.add(a, LSQ.mul(x, x)), Z), s = LSQ.s, F = [];
    let own = null;
    if (String(v.own).trim()) {
      const w = String(v.own).trim().split(/[\s,，]+/).map(LSQ.rd);
      if (w.length !== 2 || w.some(x => !x)) throw new Error('自己的線寫兩個數：C D（像 6 -3）');
      const oe = P.map(([t, y]) => LSQ.sub(y, LSQ.add(w[0], LSQ.mul(w[1], t))));
      own = { C: w[0], D: w[1], e: oe, sse: oe.reduce((a, x) => LSQ.add(a, LSQ.mul(x, x)), Z) };
    }
    const base = { P, C, D, e, own: null };
    const A = P.map(([t]) => `[1, ${s(t)}]`).join(' '), b = P.map(([, y]) => s(y)).join(', ');
    F.push({ ...base, note: `每個點給一列 C + D·t = y：A 的列是 ${A}，b = (${b})。${P.length} 個方程、2 個未知數，${P.length > 2 ? '通常沒有一條線穿過全部的點' : '剛好可以解'}。`, tbl: [['A 的第 1 行', P.map(() => '1').join(', ')], ['A 的第 2 行', P.map(([t]) => s(t)).join(', ')], ['b', b]] });
    F.push({ ...base, note: `正規方程 AᵀA x̂ = Aᵀb：AᵀA = [[${s(n)}, ${s(St)}], [${s(St)}, ${s(Stt)}]]，Aᵀb = (${s(Sy)}, ${s(Sty)})。`, tbl: [['AᵀA', `[${s(n)}, ${s(St)}]　[${s(St)}, ${s(Stt)}]`], ['Aᵀb', `(${s(Sy)}, ${s(Sty)})`]] });
    F.push({ ...base, line: true, note: `解出 C = ${s(C)}、D = ${s(D)}：最佳直線 y = ${s(C)} ${D.n < 0 ? '−' : '+'} ${s(LSQ.q(Math.abs(D.n), D.d))}t。`, tbl: [['C', s(C)], ['D', s(D)]] });
    const dot1 = e.reduce((a, x) => LSQ.add(a, x), Z), dot2 = e.reduce((a, x, i) => LSQ.add(a, LSQ.mul(x, P[i][0])), Z);
    F.push({ ...base, line: true, res: true, note: `紅線是每一點的誤差 e = b − Ax̂ = (${e.map(s).join(', ')})，平方和 ${s(sse)}。e 跟第 1 行 (1, …, 1) 內積 ${s(dot1)}、跟第 2 行 (t) 內積 ${s(dot2)}：都是 0，誤差垂直 A 的行空間。`, tbl: [['e', e.map(s).join(', ')], ['e · 第 1 行', s(dot1)], ['e · 第 2 行', s(dot2)], ['平方和', s(sse)]], okRows: [1, 2] });
    if (own) {
      F.push({ ...base, line: true, res: true, own, done: true, note: `你的線 y = ${s(own.C)} ${own.D.n < 0 ? '−' : '+'} ${s(LSQ.q(Math.abs(own.D.n), own.D.d))}t（灰虛線）：誤差 (${own.e.map(s).join(', ')})，平方和 ${s(own.sse)}${LSQ.v(own.sse) > LSQ.v(sse) ? `，比最小平方的 ${s(sse)} 大` : `，跟最小平方一樣（就是同一條線）`}。沒有別條直線的平方和更小。`, tbl: [['最小平方', s(sse)], ['你的線', s(own.sse)]], cmp: true });
    } else F[F.length - 1].done = true;
    return F;
  },
  render(f, st) {
    const W = 330, H = 210, ts = f.P.map(p => LSQ.v(p[0])), ys = f.P.map(p => LSQ.v(p[1]));
    const fy = t => LSQ.v(f.C) + LSQ.v(f.D) * t, gy = t => (f.own ? LSQ.v(f.own.C) + LSQ.v(f.own.D) * t : null);
    let t0 = Math.min(0, ...ts) - 0.5, t1 = Math.max(...ts) + 0.5;
    const yy = ys.concat(f.line ? [fy(t0), fy(t1)] : []).concat(f.own ? f.P.map(p => gy(LSQ.v(p[0]))) : []);
    let y0 = Math.min(0, ...yy) - 0.5, y1 = Math.max(...yy) + 0.5;
    const X = t => 30 + (t - t0) / (t1 - t0) * (W - 44), Y = y => H - 22 - (y - y0) / (y1 - y0) * (H - 36);
    let g = LM.line(X(t0), Y(0), X(t1), Y(0), 'ls-ax') + LM.line(X(0), Y(y0), X(0), Y(y1), 'ls-ax') + LM.text(X(t1) - 4, Y(0) - 5, 't', 'ls-tk', 'end') + LM.text(X(0) + 6, Y(y1) + 10, 'y', 'ls-tk', 'start');
    if (f.own) g += LM.line(X(t0), Y(gy(t0)), X(t1), Y(gy(t1)), 'ls-own');
    if (f.line) g += LM.line(X(t0), Y(fy(t0)), X(t1), Y(fy(t1)), 'ls-fit');
    if (f.res) f.P.forEach((p, i) => { const t = LSQ.v(p[0]); g += LM.line(X(t), Y(ys[i]), X(t), Y(fy(t)), 'ls-res'); });
    f.P.forEach((p, i) => { g += `<circle class="ls-pt" cx="${X(ts[i])}" cy="${Y(ys[i])}" r="4.5"/>` + LM.text(X(ts[i]) + 7, Y(ys[i]) - 6, `(${LSQ.s(p[0])}, ${LSQ.s(p[1])})`, 'ls-tk', 'start'); });
    const cls = (i, j) => (j === 1 && f.okRows && f.okRows.includes(i) ? 'ok' : j === 1 && f.cmp ? (i === 0 ? 'ok' : 'flt') : '');
    const lg = [f.line ? '綠線：最小平方的直線' : '', f.res ? '紅：每一點的誤差' : '', f.own ? '灰虛線：你猜的線' : '', f.okRows ? '綠格：內積是 0' : '', f.cmp ? '表：綠＝比較小　紅＝比較大' : ''].filter(Boolean);
    st.innerHTML = LM.W(W, H, g, 'ls-w') + `<div class="sb-tbl">${htmlTable(f.tbl, { cls })}</div>` + (lg.length ? `<p class="lm-cap">${lg.join('　')}</p>` : '');
  },
});

/* ============ SVD：轉、拉、再轉（線代：la-sym-svd） ============ */
// 每一步之間連續播放（同一個比例尺），眼睛跟得上圓怎麼一步步變成橢圓
const SVD = {
  R: a => [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]],
  mul: (P, Q) => [[P[0][0] * Q[0][0] + P[0][1] * Q[1][0], P[0][0] * Q[0][1] + P[0][1] * Q[1][1]], [P[1][0] * Q[0][0] + P[1][1] * Q[1][0], P[1][0] * Q[0][1] + P[1][1] * Q[1][1]]],
  ap: (M, [x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y],
  deg: a => (a < 0 ? '順時針' : '逆時針') + ' ' + LM.fmt(Math.abs(a) * 180 / Math.PI, 1) + '°',
  // 第 k 步做到 t（0～1）時，單位圓被乘上的矩陣
  at(f, k, t) {
    const { th, s1, s2, ph } = f.d;
    if (k === 0) return [[1, 0], [0, 1]];
    if (k === 1) return SVD.R(-th * t);
    const Sg = [[1 + (s1 - 1) * (k === 2 ? t : 1), 0], [0, 1 + (s2 - 1) * (k === 2 ? t : 1)]], VT = SVD.R(-th);
    return SVD.mul(SVD.mul(SVD.R(k === 2 ? 0 : ph * (k === 3 ? t : 1)), Sg), VT);
  },
  draw(f, k, t) {
    const S = f.d.S, W = 320, H = 320, cx = W / 2, cy = H / 2, P = ([x, y]) => [cx + x * S, cy - y * S], M = SVD.at(f, k, t);
    let g = '';
    const gs = S < 26 ? 2 : 1; for (let i = -8; i <= 8; i++) { const z = i * gs * S; if (Math.abs(z) > cx) continue; g += LM.line(cx + z, 0, cx + z, H, 'grid') + LM.line(0, cy - z, W, cy - z, 'grid'); }
    g += LM.line(0, cy, W, cy, 'axis') + LM.line(cx, 0, cx, H, 'axis');
    const ring = T => { const p = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2; p.push(P(SVD.ap(T, [Math.cos(a), Math.sin(a)])).map(z => z.toFixed(1)).join(',')); } return p.join(' '); };
    g += `<polyline class="lm-ell ghost" points="${ring([[1, 0], [0, 1]])}"/>`;
    g += `<polygon class="svd-sq" points="${[[0, 0], [1, 0], [1, 1], [0, 1]].map(q => P(SVD.ap(M, q)).map(z => z.toFixed(1)).join(',')).join(' ')}"/>`;
    g += `<polyline class="lm-ell" points="${ring(M)}"/>`;
    const lb = f.lbl || ['v₁', 'v₂'];
    [f.d.v1, f.d.v2].forEach((v, i) => {
      const [x2, y2] = P(SVD.ap(M, v)), ang = Math.atan2(y2 - cy, x2 - cx), hs = 9, short = Math.hypot(x2 - cx, y2 - cy) < 3;
      g += `<g class="lm-vec ${i ? 'b2' : 'b1'}">${short ? `<circle cx="${cx}" cy="${cy}" r="4"/>` : `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><path d="M${x2},${y2} L${x2 - hs * Math.cos(ang - .4)},${y2 - hs * Math.sin(ang - .4)} L${x2 - hs * Math.cos(ang + .4)},${y2 - hs * Math.sin(ang + .4)} Z"/>`}<text style="text-anchor:middle" x="${(x2 + 14 * Math.cos(short ? (i ? -1.2 : -.4) : ang)).toFixed(1)}" y="${(y2 + 14 * Math.sin(short ? (i ? -1.2 : -.4) : ang) + 4).toFixed(1)}">${lb[i]}</text></g>`;
    });
    return LM.W(W, H, g, 'plane');
  },
  steps: ['', 'Vᵀ：轉', 'Σ：沿軸拉', 'U：再轉', ''],
};
Labs.reg({
  id: 'svd', title: 'SVD：任何矩陣都是轉、拉、再轉', subject: 'la', lessons: ['la-sym-svd'],
  desc: 'A = UΣVᵀ：單位圓先轉（Vᵀ）、再沿兩軸拉 σ₁、σ₂ 倍（Σ）、再轉（U），就變成 A 把圓壓成的橢圓',
  form: [{ id: 'm', label: '矩陣 A（a b / c d）', value: '3 0 4 5', size: 12 }],
  presets: [{ name: '剛剛的寫：[[3,0],[4,5]]', v: { m: '3 0 4 5' } }, { name: '推方格 [[1,1],[0,1]]', v: { m: '1 1 0 1' } }, { name: '秩 1 [[1,2],[2,4]]', v: { m: '1 2 2 4' } }, { name: '對稱 [[2,1],[1,2]]', v: { m: '2 1 1 2' } }],
  build(v) {
    const x = nums(v.m); if (x.length !== 4 || x.some(z => z == null || isNaN(z))) throw new Error('輸入 a b c d 四個數');
    const [a, b, c, d] = x, p = a * a + c * c, q = a * b + c * d, r = b * b + d * d;
    const tr = p + r, dt = p * r - q * q, disc = Math.sqrt(Math.max(0, tr * tr / 4 - dt)), l1 = tr / 2 + disc, l2 = Math.max(0, tr / 2 - disc);
    if (l1 < 1e-12) throw new Error('A 是零矩陣：沒有東西可以拆');
    let v1 = Math.abs(q) > 1e-12 ? [q, l1 - p] : (p >= r ? [1, 0] : [0, 1]); const n1 = Math.hypot(...v1); v1 = [v1[0] / n1, v1[1] / n1];
    if (v1[0] < -1e-12 || (Math.abs(v1[0]) < 1e-12 && v1[1] < 0)) v1 = [-v1[0], -v1[1]];
    const v2 = [-v1[1], v1[0]], s1 = Math.sqrt(l1), s2 = Math.sqrt(l2), A = [[a, b], [c, d]];
    const Av1 = SVD.ap(A, v1), u1 = [Av1[0] / s1, Av1[1] / s1], Av2 = SVD.ap(A, v2), det = a * d - b * c;
    const sg = s2 > 1e-9 ? (u1[0] * Av2[1] - u1[1] * Av2[0] < 0 ? -1 : 1) : 1;   // det A < 0：U 其實是「轉＋鏡射」，鏡射放在 Σ 那一步（y 方向翻面）
    const th = Math.atan2(v1[1], v1[0]), ph = Math.atan2(u1[1], u1[0]);
    const D = { th, ph, s1, s2: sg * s2, v1, v2, S: Math.min(56, 148 / Math.max(1, s1)) };
    const F = LM.fmt, ad = a + d, ed = ad * ad / 4 - det;
    const eig = ed >= 0 ? `${F(ad / 2 + Math.sqrt(ed))}、${F(ad / 2 - Math.sqrt(ed))}` : `${F(ad / 2)} ± ${F(Math.sqrt(-ed))}i（複數）`;
    const rank = s2 > 1e-9 ? 2 : 1;
    return [
      { d: D, k: 0, note: `虛線是單位圓，淡色方框是單位正方形。兩根箭頭是 AᵀA 的特徵向量 v₁、v₂：互相垂直，AᵀA 的特徵值是 ${F(l1)}、${F(l2)}。` },
      { d: D, k: 1, note: `Vᵀ：整張圖${SVD.deg(-th)}，把 v₁ 轉到 x 軸、v₂ 轉到 y 軸。轉完圓還是圓。` },
      { d: D, k: 2, lbl: ['σ₁e₁', 'σ₂e₂'], note: `Σ：x 方向拉 σ₁ = √${F(l1)} = ${F(s1)} 倍，y 方向拉 σ₂ = √${F(l2)} = ${F(s2)} 倍，` + (s2 < 1e-9 ? 'y 方向壓扁成 0：圓變成 x 軸上的一條線段。' : '圓變成正放的橢圓。') + (s2 < 1e-9 ? '' : sg < 0 ? 'det A < 0，y 方向同時翻面（這個鏡射其實屬於 U）。' : '') },
      { d: D, k: 3, lbl: ['σ₁u₁', 'σ₂u₂'], note: `U：再${SVD.deg(ph)}。v₁ 最後到了 Av₁ = σ₁u₁，v₂ 到了 Av₂ = σ₂u₂。三步合起來就是 A。` },
      { d: D, k: 3, lbl: ['σ₁u₁', 'σ₂u₂'], end: true, note: `橢圓的長半軸 σ₁ = ${F(s1)}、短半軸 σ₂ = ${F(s2)}。σ₁σ₂ = ${F(s1 * s2)} = |det A|。非零的奇異值有 ${rank} 個，秩 ${rank}。A 的特徵值是 ${eig}` + (Math.abs(b - c) < 1e-12 ? '：對稱矩陣，奇異值剛好是特徵值的絕對值。' : '，跟奇異值不一樣。') },
    ];
  },
  render(f, st) {
    const S = st._svd || (st._svd = {}); cancelAnimationFrame(S.raf);
    const anim = S.f && S.f.d === f.d && S.f.k === f.k - 1 && f.k > 0 && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const cap = k => `<p class="lm-cap">${k === 0 ? '起點：單位圓' : k === 4 ? '完成：A = UΣVᵀ' : `第 ${k} 步：${SVD.steps[k]}`}</p>`;
    S.f = f;
    if (!anim) { st.innerHTML = SVD.draw(f, f.k, 1) + cap(f.end ? 4 : f.k); return; }
    const t0 = performance.now(), ez = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const tick = now => { const u = Math.min(1, (now - t0) / 900); st.innerHTML = SVD.draw(f, f.k, ez(u)) + cap(f.k); if (u < 1) S.raf = requestAnimationFrame(tick); };
    tick(t0);
  },
});

/* ============ 平面圖：一條一條加邊，V − E + F 不變（離散：dm-graph#4） ============ */
const PLN = {
  G: {
    prism: { name: '三角柱', P: { A: [.5, .04], B: [.96, .92], C: [.04, .92], a: [.5, .4], b: [.67, .7], c: [.33, .7] }, E: 'A-B B-C C-A A-a B-b a-b C-c b-c c-a' },
    k4: { name: 'K₄', P: { 1: [.5, .04], 2: [.96, .92], 3: [.04, .92], 4: [.5, .6] }, E: '1-2 2-3 3-1 1-4 2-4 3-4' },
    k5: { name: 'K₅', P: { 1: [.5, .04], 2: [.97, .38], 3: [.8, .95], 4: [.2, .95], 5: [.03, .38] }, E: '1-2 2-3 3-4 4-5 5-1 1-3 1-4 2-4 2-5 3-5' },
    k33: { name: 'K₃,₃', P: { 家1: [.12, .1], 家2: [.5, .1], 家3: [.88, .1], 水: [.12, .9], 電: [.5, .9], 氣: [.88, .9] }, E: '家1-水 家1-電 家1-氣 家2-水 家2-電 家2-氣 家3-水 家3-電 家3-氣' },
  },
  // 加邊前兩端已經連通：沿著原本的最短路徑繞回來，就是新圍出來的那一塊
  path(adj, s, t) { const pr = { [s]: null }, q = [s]; while (q.length) { const x = q.shift(); if (x === t) break; for (const y of adj[x] || []) if (!(y in pr)) { pr[y] = x; q.push(y); } } if (!(t in pr)) return null; const p = []; for (let x = t; x != null; x = pr[x]) p.push(x); return p; },
};
Labs.reg({
  id: 'planar', title: '平面圖：加一條邊，V − E + F 不變', subject: 'dm', lessons: ['dm-graph'],
  desc: '一條一條加邊：接到新點 V、E 各加 1；兩端本來就連通就圍出一個新面，E、F 各加 1。所以 V − E + F 永遠是 2。再用它推出 E ≤ 3V − 6，數 K₅、K₃,₃ 的邊',
  form: [{ id: 'g', label: '圖', type: 'select', value: 'prism', options: [['prism', '三角柱（6 點 9 邊）'], ['k4', 'K₄'], ['k5', 'K₅'], ['k33', 'K₃,₃（三戶接水電瓦斯）']] },
    { id: 'mode', label: '看什麼', type: 'select', value: 'euler', options: [['euler', '加邊數面：V − E + F'], ['bound', '數邊：超過上限就畫不平']] }],
  presets: [{ name: '剛剛的填空：6 點 9 條邊', v: { g: 'prism', mode: 'euler' } }, { name: 'K₄', v: { g: 'k4', mode: 'euler' } },
    { name: 'K₅：數到第 10 條', v: { g: 'k5', mode: 'bound' } }, { name: 'K₃,₃：數邊', v: { g: 'k33', mode: 'bound' } }],
  build(v) {
    const g = PLN.G[v.g]; if (!g) throw new Error('選一個圖');
    const E = g.E.split(' ').map(s => s.split('-')), F = [], N = Object.keys(g.P), V = N.length;
    if (v.mode === 'bound') {
      const b3 = 3 * V - 6, b2 = 2 * V - 4, tri = v.g !== 'k33';
      F.push({ g, mode: 'bound', n: 0, V, b3, b2, tri, note: tri ? `${g.name}：${V} 個點。簡單平面圖每個面至少 3 條邊圍、每條邊碰 2 個面，所以 3F ≤ 2E；代進 V − E + F = 2，得到 E ≤ 3V − 6 = ${b3}。一條一條數邊。` : `${g.name}：${V} 個點，3V − 6 = ${b3}。但它是二分圖、沒有三角形，每個面至少 4 條邊：4F ≤ 2E，得到更緊的 E ≤ 2V − 4 = ${b2}。一條一條數邊。` });
      E.forEach((e, i) => {
        const k = i + 1, lim = tri ? b3 : b2, over = k > lim, first = k === lim + 1;
        F.push({ g, mode: 'bound', n: k, V, b3, b2, tri, over, note: first ? (tri ? `第 ${k} 條 ${e[0]}–${e[1]}：超過 3V − 6 = ${b3}。平面圖不可能有這麼多邊，${g.name} 不是平面圖。` : `第 ${k} 條 ${e[0]}–${e[1]}：還沒超過 3V − 6 = ${b3}（用它擋不住），但超過 2V − 4 = ${b2}：${g.name} 不是平面圖。`) : `第 ${k} 條 ${e[0]}–${e[1]}。` + (over ? '' : `還在上限 ${lim} 以內。`) });
      });
      F[F.length - 1].end = true;
      F[F.length - 1].note += tri ? '不管怎麼重畫，一定有邊交叉。' : '三戶人家接水電瓦斯，一定有兩條管線交叉。';
      return F;
    }
    const on = new Set([E[0][0]]), adj = {}, add = (x, y) => { (adj[x] = adj[x] || []).push(y); (adj[y] = adj[y] || []).push(x); };
    let nv = 1, ne = 0, nf = 1; const done = [];
    F.push({ g, mode: 'euler', on: [...on], done: [], V: nv, E: ne, F: nf, ch: [], note: `先放一個點 ${E[0][0]}：V = 1、E = 0、F = 1（整張紙就是一個面）。V − E + F = 2。` });
    for (const [x, y] of E) {
      const p = on.has(x) && on.has(y) ? PLN.path(adj, x, y) : null, nw = on.has(x) ? y : x;
      ne++; if (p) nf++; else { nv++; on.add(nw); }
      add(x, y); done.push([x, y]);
      F.push({ g, mode: 'euler', on: [...on], done: done.slice(), cur: [x, y], face: p, V: nv, E: ne, F: nf, ch: p ? [1, 2] : [0, 1],
        note: p ? `加 ${x}–${y}：兩端本來就連通，這條邊把一個面切成兩塊（藍色是新圍出來的）。E +1、F +1，V − E + F 還是 2。` : `加 ${x}–${y}：${nw} 是新的點。V +1、E +1，面數不變，V − E + F 還是 2。` });
    }
    F.push({ g, mode: 'euler', on: [...on], done: done.slice(), V: nv, E: ne, F: nf, ch: [], end: true, note: `畫完：V = ${nv}、E = ${ne}、F = ${nf}（外面那塊也算）。每加一條邊，V − E + F 都不變，從 2 開始就永遠是 2：這就是歐拉公式的證明。` });
    return F;
  },
  render(f, st) {
    const W = 320, H = 250, m = 22, P = k => [m + f.g.P[k][0] * (W - 2 * m), m + f.g.P[k][1] * (H - 2 * m)], g = f.g;
    const E = g.E.split(' ').map(s => s.split('-')), key = e => [...e].sort().join('-');
    let s = '';
    if (f.face) s += `<polygon class="pl-face" points="${f.face.map(k => P(k).join(',')).join(' ')}"/>`;
    if (f.mode === 'bound') {
      E.forEach((e, i) => { if (i >= f.n) return; const [a, b] = [P(e[0]), P(e[1])], lim = f.tri ? f.b3 : f.b2; s += `<line class="sc-e ${i === f.n - 1 ? (i + 1 > lim ? 'bad' : 'on') : i + 1 > lim ? 'bad' : ''}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; });
      Object.keys(g.P).forEach(k => { const [x, y] = P(k); s += `<circle class="sc-n" cx="${x}" cy="${y}" r="${k.length > 1 ? 17 : 14}"/>` + LM.text(x, y + 5, k, 'sc-t'); });
      const lim = f.tri ? f.b3 : f.b2;
      const t = htmlTable([[String(f.n), String(f.b3), f.tri ? '—' : String(f.b2)]], { head: ['E（數到）', '3V − 6', '2V − 4（沒三角形）'], cls: (i, j) => j === 0 ? (f.n > lim ? 'flt' : f.n ? 'cur' : '') : (j === (f.tri ? 1 : 2) && f.over ? 'flt' : '') });
      st.innerHTML = LM.W(W, H, s) + `<div class="sb-tbl">${t}</div><p class="lm-cap">藍：剛數的邊　紅：超過上限的邊</p>`;
      return;
    }
    const cur = f.cur ? key(f.cur) : '', on = new Set(f.on);
    E.forEach(e => { if (!f.done.some(d => key(d) === key(e))) return; const [a, b] = [P(e[0]), P(e[1])]; s += `<line class="sc-e ${key(e) === cur ? 'on' : 'tr'}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; });
    Object.keys(g.P).forEach(k => { const [x, y] = P(k), ok = on.has(k); s += `<circle class="sc-n ${ok ? (f.cur && !f.face && (k === f.cur[0] || k === f.cur[1]) && f.V && k === [...on].pop() ? 'cur' : 'vis') : 'pl-off'}" cx="${x}" cy="${y}" r="${k.length > 1 ? 17 : 14}"/>` + (ok ? LM.text(x, y + 5, k, 'sc-t') : ''); });
    const sum = f.V - f.E + f.F;
    const t = htmlTable([[String(f.V), String(f.E), String(f.F), String(sum)]], { head: ['V', 'E', 'F', 'V − E + F'], cls: (i, j) => j === 3 ? 'ok' : f.ch.includes(j) ? 'cur' : '' });
    st.innerHTML = LM.W(W, H, s) + `<div class="sb-tbl">${t}</div><p class="lm-cap">藍：這一步加的邊、新的點或新圍出來的面，和跟著加 1 的數　綠：V − E + F</p>`;
  },
});

/* ============ 英文：生字拆開來猜（en-reading#1） ============ */
// 每一塊的意思一開始就排好位置（先藏起來），一塊一塊亮出來：字不會因為多了說明而左右挪
const WRT = {
  parse(s) {
    const parts = String(s).split('+').map(x => x.trim()).filter(Boolean).map(x => {
      const m = x.match(/^(-?[A-Za-z]+-?)\s*=\s*(.+)$/); if (!m) throw new Error(`看不懂「${x}」：每一塊寫成 字母=意思，字首後面加 -、字尾前面加 -`);
      const p = m[1], kind = p.endsWith('-') ? 'pre' : p.startsWith('-') ? 'suf' : 'root';
      return { t: p.replace(/-/g, ''), m: m[2].trim(), kind };
    });
    if (!parts.length) throw new Error('至少一塊'); if (!parts.some(p => p.kind === 'root')) throw new Error('要有一塊字根（前後都不加 -）');
    return parts;
  },
  KIND: { pre: '字首', root: '字根', suf: '字尾' },
};
Labs.reg({
  id: 'wroot', title: '生字拆開來猜：字首、字根、字尾', subject: 'en', lessons: ['en-reading'],
  desc: '一塊一塊看：字首管方向或否定，字根是核心意思，字尾決定詞性。最後把意思接起來猜整個字',
  form: [{ id: 'w', label: '拆法（字首- ＋ 字根 ＋ -字尾，每塊 = 意思）', value: 'inter-=之間 + connect=連接 + -ion=（名詞）', wide: true },
    { id: 'g', label: '猜的意思', value: '互相連接（名詞）', wide: true }],
  presets: [{ name: '剛剛的寫：interconnection', v: { w: 'inter-=之間 + connect=連接 + -ion=（名詞）', g: '互相連接（名詞）' } },
    { name: '剛剛的寫：irreversible', v: { w: 'ir-=不 + re-=回 + vers=轉 + -ible=可以被…的（形容詞）', g: '不能逆轉的（形容詞）' } },
    { name: '上圖：unpredictable', v: { w: 'un-=不 + predict=預測 + -able=可以被…的（形容詞）', g: '無法預測的（形容詞）' } },
    { name: '剛剛的選擇：subtitle', v: { w: 'sub-=下面 + title=標題', g: '副標題、字幕' } },
    { name: '例題：decentralize', kp: 'en-reading#1', v: { w: 'de-=去掉 + central=中心的 + -ize=使…（動詞）', g: '去中心化、分權（動詞）' } }],
  build(v) {
    const P = WRT.parse(v.w), word = P.map(p => p.t).join(''), F = [];
    F.push({ P, on: -1, note: `生字：${word}。整個字不認識沒關係，先拆成 ${P.length} 塊。` });
    P.forEach((p, i) => F.push({ P, on: i, note: `${WRT.KIND[p.kind]} ${p.kind === 'pre' ? p.t + '-' : p.kind === 'suf' ? '-' + p.t : p.t}：${p.m}。` + (p.kind === 'pre' && /^(ir|il|im)$/i.test(p.t) && /不/.test(p.m) ? `${p.t}- 就是 in-：後面接 ${p.t[1]} 開頭時寫成 ${p.t}-。` : '') + (p.kind === 'pre' ? '字首管方向或否定。' : p.kind === 'suf' ? '字尾決定詞性。' : '字根是核心意思。') }));
    F.push({ P, on: P.length, g: v.g, end: true, note: `接起來：${P.map(p => p.m).join(' ＋ ')} → ${v.g}。拆完放回句子裡看通不通，就能確認。` });
    return F;
  },
  render(f, st) {
    const cols = f.P.map((p, i) => {
      const st2 = i === f.on ? 'cur' : i < f.on ? 'seen' : '';
      return `<div class="wr-c ${st2}"><div class="wr-k">${WRT.KIND[p.kind]}</div><div class="wr-t">${p.kind === 'suf' ? '-' : ''}${esc(p.t)}${p.kind === 'pre' ? '-' : ''}</div><div class="wr-m">${esc(p.m)}</div></div>`;
    }).join('');
    st.innerHTML = `<div class="wr-row">${cols}</div><p class="wr-g${f.g ? ' on' : ''}">→ <b>${esc(f.g || '　')}</b></p><p class="lm-cap">藍：這一步看的那一塊　綠：猜出來的意思</p>`;
  },
});

/* ============ 英文：長句拆解（en-reading#3） ============ */
// 整句從頭到尾不動：標籤一開始就佔好位置（先藏起來），找到時才亮；骨架和中文各一行，也先留好位置
const SPA = {
  parse(s) {
    const seg = String(s).split('|').map(x => x.trim()).filter(Boolean).map(x => {
      const m = x.match(/^(S|V|O|M)(?:\(([^)]*)\))?\s+(.+)$/); if (!m) throw new Error(`看不懂「${x}」：每段開頭寫 S、V、O 或 M(修飾誰)`);
      return { r: m[1], of: m[2] || '', t: m[3] };
    });
    if (!seg.some(x => x.r === 'S') || !seg.some(x => x.r === 'V')) throw new Error('要有 S（主詞）和 V（主要動詞）');
    return seg;
  },
  kind(t) {
    const w = t.replace(/^[^A-Za-z]+/, '').split(/\s+/)[0].toLowerCase();
    if (/^(who|whom|whose|which|that|where|when)$/.test(w)) return '關係子句';
    if (/^(although|though|because|if|while|since|unless)$/.test(w)) return '插入的補充';
    if (/^(in|of|for|by|to|on|at|with|from|into|about|under|over|after|before|during|through)$/.test(w)) return '介系詞片語';
    if (/(ing|ed)$/.test(w) || /^(based|written|given)$/.test(w)) return '分詞片語';
    if (/ly$/.test(w)) return '副詞';
    return '修飾語';
  },
  tag: x => x.r === 'S' ? '主詞' : x.r === 'V' ? '動詞' : x.r === 'O' ? '受詞' : x.of === '插入' ? '插入' : (x.of ? `修飾 ${x.of}` : '修飾'),
};
Labs.reg({
  id: 'sparse', title: '長句拆解：先找動詞和主詞，修飾先框起來', subject: 'en', lessons: ['en-reading'],
  desc: '一步一步：找有時態的主要動詞 → 找主詞 → 把 that／which／who 子句、分詞片語、介系詞片語框起來 → 剩下骨架 → 照中文語序重排',
  form: [{ id: 's', label: '句子（每段開頭 S、V、O 或 M(修飾誰)，用 | 分開）', type: 'area', rows: 3, wide: true, value: 'S The plan | M(plan) that the team proposed last year, | M(plan) which uses far less energy, | V has been adopted | M(adopted) by many cities.' },
    { id: 'zh', label: '中文', value: '這個團隊去年提出、耗能少很多的計畫，已經被許多城市採用。', wide: true }],
  presets: [{ name: '剛剛的寫：The plan that the team proposed…', v: { s: 'S The plan | M(plan) that the team proposed last year, | M(plan) which uses far less energy, | V has been adopted | M(adopted) by many cities.', zh: '這個團隊去年提出、耗能少很多的計畫，已經被許多城市採用。' } },
    { name: 'The students who passed the exam…', v: { s: 'S The students | M(students) who passed the exam | V were invited | M(invited) to the ceremony.', zh: '通過考試的學生受邀參加典禮。' } },
    { name: 'Using the survey results…', v: { s: 'M(changed) Using the survey results, | S the researchers | V changed | O the design.', zh: '研究人員利用調查結果，改了設計。' } },
    { name: '剛剛的選擇：The idea…', v: { s: 'S The idea, | M(插入) although simple, | V works | M(works) surprisingly well.', zh: '這個想法雖然簡單，效果卻出奇地好。' } },
    { name: '例題：Many people who live…', kp: 'en-reading#3', v: { s: 'S Many people | M(people) who live in large cities, | M(cities) where housing is expensive, | V choose | O to rent rather than buy.', zh: '許多住在房價昂貴的大城市的人，選擇租屋而不買房。' } }],
  build(v) {
    const G = SPA.parse(v.s), F = [], idx = r => G.map((x, i) => x.r === r ? i : -1).filter(i => i >= 0);
    const T = i => G[i].t.replace(/[,.]$/, ''), order = [...idx('V'), ...idx('S'), ...idx('O'), ...idx('M')];
    // 骨架＝只留主詞、動詞、受詞，照原來的順序
    const sk = G.filter(x => x.r !== 'M').map(x => x.t.replace(/[,.]$/, '')).join(' '), skel = sk.charAt(0).toUpperCase() + sk.slice(1) + '.';
    F.push({ G, seen: [], cur: -1, note: '整句先別從頭翻。第一步：找有時態的主要動詞。' });
    const seen = [];
    order.forEach(i => {
      const x = G[i]; let note;
      if (x.r === 'V') note = `主要動詞：${T(i)}。` + (idx('M').length ? '框起來的修飾裡就算有動詞，也不是主要的。' : '');
      else if (x.r === 'S') note = `誰 ${T(idx('V')[0])}？主詞：${T(i)}。`;
      else if (x.r === 'O') note = `${T(idx('V')[0])} 什麼？${T(i)}。`;
      else note = `${T(i)}：${SPA.kind(x.t)}，${x.of === '插入' ? '插在中間的補充說明' : `修飾 ${x.of || '前面的字'}`}。先框起來放一邊。`;
      F.push({ G, seen: seen.slice(), cur: i, note }); seen.push(i);
    });
    F.push({ G, seen: seen.slice(), cur: -1, skel, note: `拿掉框起來的修飾，剩下的骨架還是完整的句子：${skel}` });
    F.push({ G, seen: seen.slice(), cur: -1, skel, zh: v.zh, end: true, note: `中文把修飾放到名詞前面，太長可以拆成兩句：${v.zh}` });
    return F;
  },
  render(f, st) {
    const seen = new Set(f.seen), s = f.G.map((x, i) => {
      const on = i === f.cur, done = seen.has(i), cl = ['snt-c', on ? 'cur' : '', done ? (x.r === 'M' ? 'off' : 'ok') : '', on && x.r === 'M' ? 'off' : ''].filter(Boolean).join(' ');
      return `<span class="${cl}"><span class="snt-tag${on || done ? ' on' : ''}">${SPA.tag(x)}</span>${esc(x.t)}</span>`;
    }).join(' ');
    st.innerHTML = `<p class="snt-s">${s}</p><p class="snt-r${f.skel ? ' on' : ''}"><span class="snt-h">骨架</span>${esc(f.skel || '　')}</p><p class="snt-r${f.zh ? ' on' : ''}"><span class="snt-h">中文</span>${esc(f.zh || '　')}</p><p class="lm-cap">藍：這一步找的　虛線淡字：修飾，先放一邊　綠：骨架和翻譯</p>`;
  },
});

/* ============ 英文：閱讀測驗先看題目、回文章找證據（en-reading#4） ============ */
// 文章、題目、選項從頭到尾不動；每個選項下面的判決先佔好一行，判到它才亮
const EVD = {
  sents: p => String(p).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z])/),
  mark(t, ks) {
    let h = esc(t);
    ks.forEach(k => { if (!k) return; const re = new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); h = h.replace(re, m => `<mark class="ev-k">${m}</mark>`); });
    return h;
  },
  hit: (t, ks) => ks.some(k => k && t.toLowerCase().includes(k.toLowerCase())),
  P1: 'Many students believe that studying late at night is the best way to prepare for an exam. However, recent studies suggest the opposite. When we sleep, the brain replays what we learned during the day and stores it more firmly. Students who slept eight hours remembered more than those who stayed up.',
};
Labs.reg({
  id: 'evid', title: '閱讀測驗：先看題目，回文章找證據', subject: 'en', lessons: ['en-reading'],
  desc: '先看題目抓關鍵字 → 回文章定位證據句 → 一個一個選項對證據：換句話說的留下，意思被改的（相反、太絕對、文章沒說）刪掉',
  form: [{ id: 'p', label: '文章', type: 'area', rows: 4, wide: true, value: EVD.P1 },
    { id: 'q', label: '題目', value: '根據文章，下面哪一個是正確的細節？', wide: true },
    { id: 'k', label: '關鍵字（逗號分開）', value: 'eight hours', wide: true },
    { id: 'o', label: '選項（每行：對或錯 | 選項 | 理由）', type: 'area', rows: 4, wide: true, value: '對 | 睡八小時的學生記得比較多 | 原文 slept eight hours remembered more 的換句話說\n錯 | 熬夜的學生記得比較多 | 跟原文相反：記得多的是睡飽的\n錯 | 所有學生都睡八小時 | 範圍變大：原文只說睡八小時的那一群' }],
  presets: [{ name: '剛剛的細節題：eight hours', v: { p: EVD.P1, q: '根據文章，下面哪一個是正確的細節？', k: 'eight hours', o: '對 | 睡八小時的學生記得比較多 | 原文 slept eight hours remembered more 的換句話說\n錯 | 熬夜的學生記得比較多 | 跟原文相反：記得多的是睡飽的\n錯 | 所有學生都睡八小時 | 範圍變大：原文只說睡八小時的那一群' } },
    { name: '剛剛的推論題：作者建議', v: { p: EVD.P1, q: '作者最可能建議學生怎麼做？', k: 'slept, stayed up', o: '對 | 考前維持正常睡眠 | 有證據：睡飽的記得比熬夜的多\n錯 | 永遠不要在晚上讀書 | 太絕對：文章只說熬夜不如睡覺\n錯 | 考前一天不要讀書 | 文章沒說' } },
    { name: '剛剛的主旨題：轉折之後', v: { p: EVD.P1, q: '這段短文的主旨是？', k: 'However, opposite', o: '對 | 睡眠幫助記憶，熬夜讀書不一定比較好 | 轉折 However 之後是作者的觀點，後面兩句是證據\n錯 | 學生應該整晚讀書 | 跟作者相反：這是 However 前面被反駁的看法\n錯 | 大腦在白天記得比較多 | 文章沒說' } },
    { name: '例題：電動車', kp: 'en-reading#4', v: { p: 'Electric cars produce no exhaust. Unfortunately, the electricity they use often comes from burning coal, so their overall benefit is smaller than many people think.', q: '主旨句是哪一句？作者的態度？', k: 'Unfortunately, smaller than many people think', o: '對 | 主旨在第二句，態度保留 | 轉折 Unfortunately 之後才是重點；第一句還承認沒有廢氣\n錯 | 主旨在第一句，作者大力支持電動車 | 第一句只是先讓一步，後面轉折\n錯 | 作者認為電動車完全沒用 | 太絕對：作者承認它沒有廢氣' } }],
  build(v) {
    const S = EVD.sents(v.p), ks = String(v.k).split(/[,，]/).map(x => x.trim()).filter(Boolean);
    const O = String(v.o).split('\n').map(x => x.trim()).filter(Boolean).map(l => { const [a, t, r] = l.split('|').map(x => (x || '').trim()); if (!t) throw new Error(`看不懂「${l}」：寫成 對或錯 | 選項 | 理由`); return { ok: /^(對|o|✓|y)/i.test(a), t, r: r || '' }; });
    if (!O.length) throw new Error('至少一個選項'); if (!ks.length) throw new Error('至少一個關鍵字');
    const ev = S.map((s, i) => EVD.hit(s, ks) ? i : -1).filter(i => i >= 0), F = [], L = i => 'ABCDEFG'[i];
    const base = { S, ks, O, q: v.q, ev };
    F.push({ ...base, st: 0, judged: -1, note: '先看題目和選項，不要從第一個字開始讀全文。' });
    F.push({ ...base, st: 1, judged: -1, note: `題目要找的關鍵字：${ks.join('、')}。` });
    F.push({ ...base, st: 2, judged: -1, note: ev.length ? `回文章找關鍵字：在第 ${ev.map(i => i + 1).join('、')} 句。${ev.length > 1 ? '這幾句' : '這一句'}就是證據，只要細讀這裡。` : '文章裡找不到關鍵字：換同義字再找。' });
    O.forEach((o, i) => F.push({ ...base, st: 3, judged: i, note: `${L(i)}. ${o.t}：${o.ok ? '留下' : '刪掉'}。${o.r}。` }));
    const ans = O.map((o, i) => o.ok ? L(i) : '').filter(Boolean).join('、');
    F.push({ ...base, st: 4, judged: O.length, end: true, note: `答案 ${ans}：它把證據句換句話說。錯的選項常是用了原文的字，但意思被改了。` });
    return F;
  },
  render(f, st) {
    const ks = f.st >= 1 ? f.ks : [], ev = new Set(f.st >= 2 ? f.ev : []);
    const p = f.S.map((s, i) => `<span class="ev-s${ev.has(i) ? (f.st === 2 ? ' cur' : ' on') : ''}"><sup>${i + 1}</sup>${f.st >= 2 ? EVD.mark(s, f.ks) : esc(s)}</span>`).join(' ');
    const o = f.O.map((x, i) => {
      const done = i <= f.judged && f.judged >= 0, cur = i === f.judged, cl = done ? (x.ok ? 'ok' : 'no') : '';
      return `<li class="ev-o ${cl}${cur ? ' cur' : ''}"><span class="ev-l">${'ABCDEFG'[i]}</span><span class="ev-t">${esc(x.t)}</span><span class="ev-v${done ? ' on' : ''}">${x.ok ? '✓ 留下' : '✗ 刪掉'}：${esc(x.r)}</span></li>`;
    }).join('');
    st.innerHTML = `<p class="ev-q"><span class="ev-h">題目</span>${EVD.mark(f.q, ks)}</p><ol class="ev-ol">${o}</ol><div class="ev-p"><span class="ev-h">文章</span>${p}</div><p class="lm-cap">藍：這一步在看的（關鍵字、證據句、選項）　綠：留下的選項　紅：刪掉的理由</p>`;
  },
});

/* ============ 英文：克漏字一格一格判斷（en-reading#5） ============ */
// 空格的寬度一開始就照最長的選項留好，填進答案時句子不會挪；每一格的判斷各佔一行，輪到才亮
const CLZ = {
  parse(t, b) {
    const B = String(b).split('\n').map(x => x.trim()).filter(Boolean).map(l => {
      const [n, chk, ans, oth, clue, why] = l.split('|').map(x => (x || '').trim());
      if (!n || !ans) throw new Error(`看不懂「${l}」：寫成 編號 | 檢查什麼 | 正解 | 其他選項（／分開） | 線索字（逗號分開） | 理由`);
      return { n, chk: chk || '', ans, oth: (oth || '').split(/[／/]/).map(x => x.trim()).filter(Boolean), clue: (clue || '').split(/[,，]/).map(x => x.trim()).filter(Boolean), why: why || '' };
    });
    if (!B.length) throw new Error('至少一格');
    B.forEach(x => { if (!String(t).includes(`(${x.n})`)) throw new Error(`句子裡沒有 (${x.n})`); });
    return B;
  },
};
Labs.reg({
  id: 'cloze', title: '克漏字：每一格先問缺什麼', subject: 'en', lessons: ['en-reading'],
  desc: '一格一格來：先看這格文法上缺什麼（詞性、主詞動詞一致、時態與主被動、連接詞、搭配），找到決定它的線索字，再刪掉不合的選項',
  form: [{ id: 't', label: '句子（空格寫成 (1)、(2)…）', type: 'area', rows: 2, wide: true, value: 'He avoided (1) the question. She decided (2) abroad.' },
    { id: 'b', label: '每一格（編號 | 檢查什麼 | 正解 | 其他選項 | 線索字 | 理由）', type: 'area', rows: 3, wide: true, value: '1 | 搭配：avoid 後面接什麼 | answering | to answer | avoided | avoid 後面接動名詞 V-ing\n2 | 搭配：decide 後面接什麼 | to go | going | decided | decide 後面接不定詞 to＋原形' }],
  presets: [{ name: '剛剛的寫：avoid、decide', v: { t: 'He avoided (1) the question. She decided (2) abroad.', b: '1 | 搭配：avoid 後面接什麼 | answering | to answer | avoided | avoid 後面接動名詞 V-ing\n2 | 搭配：decide 後面接什麼 | to go | going | decided | decide 後面接不定詞 to＋原形' } },
    { name: 'The number of students…', v: { t: 'The number of students (1) increasing every year.', b: '1 | 主詞動詞一致：主詞是單數還是複數 | is | are／be | The number | 主詞是 the number（數量），單數；students 只是修飾' } },
    { name: 'This bridge … 1937', v: { t: 'This bridge (1) in 1937.', b: '1 | 主動被動、時態 | was built | built／has building | This bridge, 1937 | 橋是被蓋的：be＋過去分詞；1937 年是過去' } },
    { name: '連接詞與 whose', v: { t: '(1) the method is old, it still works very well. She is the writer (2) book won the prize.', b: '1 | 連接詞：前後順著還是轉折 | Although | Because／Therefore | old, still works very well | 舊卻還是好用，是轉折（still 是提示）\n2 | 關係詞：後面接什麼 | whose | who／which | book | 後面緊接名詞 book：whose＋名詞＝「…的」' } },
    { name: '例題：線上課程', kp: 'en-reading#5', v: { t: 'Online courses have become popular (1) they are flexible. (2), many students find it hard to stay motivated, (3) is why some courses offer weekly meetings.', b: '1 | 連接詞：前後是什麼關係 | because | although | popular, flexible | 受歡迎是因為彈性，順著說\n2 | 轉折詞：前後是什麼關係（However、Therefore 是副詞，前面要句號） | However | Therefore | popular, hard to stay motivated | 前面說好處、後面說困難，轉折\n3 | 關係詞：代替什麼 | which | what | find it hard to stay motivated | 前面有逗號，代替前面整句（很難保持動力）' } }],
  build(v) {
    const B = CLZ.parse(v.t, v.b), F = [], full = () => B.reduce((s, x) => s.replace(`(${x.n})`, x.ans), v.t);
    F.push({ t: v.t, B, cur: -1, ph: 0, note: '先把整句讀完抓大意，不要一看到空格就填。' });
    B.forEach((x, i) => {
      F.push({ t: v.t, B, cur: i, ph: 1, note: `第 (${x.n}) 格先問：${x.chk}？線索：${x.clue.join('、') || '前後文'}。` });
      F.push({ t: v.t, B, cur: i, ph: 2, note: `填 ${x.ans}。${x.why}。` + (x.oth.length ? `${x.oth.join('、')} 不合。` : '') });
    });
    F.push({ t: v.t, B, cur: B.length, ph: 2, end: true, note: `填完再讀一遍，通順才算數：${full()}` });
    return F;
  },
  render(f, st) {
    const B = f.B, now = B[f.cur], done = i => i < f.cur || (i === f.cur && f.ph === 2);
    let h = esc(f.t);
    if (now && f.ph >= 1) now.clue.forEach(c => { if (c.length < 2) return; const re = new RegExp(c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); h = h.replace(re, m => `<mark class="cz-k">${m}</mark>`); });
    B.forEach((x, i) => {
      const w = Math.max(x.ans.length, ...x.oth.map(o => o.length)) + 3, cl = done(i) ? 'ok' : i === f.cur ? 'cur' : '';
      h = h.replace(`(${esc(x.n)})`, `<span class="cz-b ${cl}" style="min-width:${w}ch"><sup>${esc(x.n)}</sup>${done(i) ? esc(x.ans) : ''}</span>`);
    });
    const rows = B.map((x, i) => {
      const on = i < f.cur || i === f.cur && f.ph >= 1, dec = done(i);
      const opts = [x.ans, ...x.oth].sort().map(o => `<span class="cz-o${dec ? (o === x.ans ? ' ok' : ' no') : ''}">${esc(o)}</span>`).join('');
      return `<li class="cz-r${on ? ' on' : ''}${i === f.cur ? ' cur' : ''}"><span class="cz-n">(${esc(x.n)})</span><span class="cz-c">${esc(x.chk)}</span><span class="cz-os">${opts}</span></li>`;
    }).join('');
    st.innerHTML = `<p class="cz-s">${h}</p><ol class="cz-ol">${rows}</ol><p class="lm-cap">藍：這一格和決定它的線索字　綠：填進去的答案　紅字劃掉：不合的選項</p>`;
  },
});

/* ============ 英文：學術字＋搭配詞（en-reading#2） ============ */
// 空格前緊鄰的字決定介系詞；同一個字有兩種搭配時，看前後兩塊各扮演什麼角色（原因／結果、整體／成員）
const COL = {
  // 字: [詞性, [介系詞, 意思, 前面的角色, 後面的角色, 例句]...]
  D: {
    result: ['動詞', ['in', '導致', '原因', '結果', 'Smoking can result in serious illness.'], ['from', '起因於', '結果', '原因', 'Serious illness can result from smoking.']],
    consist: ['動詞', ['of', '由…組成', '整體', '組成的成員', 'The committee consists of seven members.'], ['in', '在於', '一件抽象的事', '它的關鍵', 'Happiness consists in being content.']],
    depend: ['動詞', ['on', '取決於', '要看情況的事', '取決的條件', 'The answer depends on the method.']],
    rely: ['動詞', ['on', '依賴', '依賴的一方', '被依賴的對象', 'Many students rely on online notes.']],
    focus: ['動詞', ['on', '專注於', '專注的一方', '焦點', 'This study focuses on young adults.']],
    contribute: ['動詞', ['to', '促成', '一部分原因', '結果', 'Poor sleep contributes to stress.']],
    lead: ['動詞', ['to', '導致', '原因', '結果', 'Hard work can lead to success.']],
    derive: ['動詞', ['from', '源自', '衍生出來的', '來源', 'Many English words derive from Latin.']],
    refer: ['動詞', ['to', '指的是', '說法', '指的東西', 'This term refers to the total cost.']],
    respond: ['動詞', ['to', '回應', '回應的一方', '被回應的事', 'The company responded to the complaints.']],
    differ: ['動詞', ['from', '和…不同', '這一方', '對照的另一方', 'The new model differs from the old one.']],
    account: ['動詞', ['for', '占（比例）、解釋', '占比的部分', '總數或要解釋的事', 'Women account for half of the users.']],
    consistent: ['形容詞', ['with', '和…一致', '這一方', '對照的另一方', 'The results are consistent with the theory.']],
    similar: ['形容詞', ['to', '和…相似', '這一方', '對照的另一方', 'This method is similar to the old one.']],
    different: ['形容詞', ['from', '和…不同', '這一方', '對照的另一方', 'This method is different from the old one.']],
    responsible: ['形容詞', ['for', '負責、是…的原因', '負責的一方', '負責的事', 'Who is responsible for the project?']],
    aware: ['形容詞', ['of', '知道、意識到', '知道的人', '知道的事', 'Most users are aware of the risk.']],
    capable: ['形容詞', ['of', '有能力做', '有能力的一方', '做得到的事', 'The system is capable of learning.']],
    associated: ['形容詞', ['with', '和…有關', '這一方', '有關的另一方', 'Stress is associated with poor sleep.']],
    involved: ['形容詞', ['in', '參與', '參與的人', '參與的事', 'Ten schools were involved in the study.']],
    interested: ['形容詞', ['in', '對…有興趣', '有興趣的人', '感興趣的事', 'She is interested in data science.']],
    approach: ['名詞', ['to', '處理…的方法', '方法', '要處理的問題', 'We need a new approach to the problem.']],
    impact: ['名詞', ['on', '對…的影響', '影響', '受影響的對象', 'Social media has an impact on sleep.']],
    effect: ['名詞', ['on', '對…的影響', '影響', '受影響的對象', 'Noise has an effect on memory.']],
    emphasis: ['名詞', ['on', '對…的強調', '重點', '被強調的事', 'The course puts emphasis on writing.']],
    access: ['名詞', ['to', '取得…的管道', '管道', '能取得的東西', 'Students need access to the library.']],
  },
  lemma(w) {
    const x = w.toLowerCase(), D = COL.D;
    if (D[x]) return x;
    if (x === 'led') return 'lead';
    for (const [s, r] of [['ies', 'y'], ['ied', 'y'], ['es', ''], ['ed', ''], ['ing', ''], ['s', ''], ['d', ''], ['ing', 'e']]) if (x.endsWith(s) && D[x.slice(0, -s.length) + r]) return x.slice(0, -s.length) + r;
    return '';
  },
  parse(t) {
    const m = String(t).match(/^(.*?)\[\s*([A-Za-z]+)\s*\](.*)$/);
    if (!m) throw new Error('把空格的答案用 [ ] 包起來，例如：Smoking can result [in] serious illness.');
    const before = m[1].trim().split(/\s+/), kw = (before.pop() || '').replace(/[^A-Za-z]/g, ''), w = COL.lemma(kw);
    if (!w) throw new Error(`字典裡沒有「${kw}」。可用的字：${Object.keys(COL.D).join('、')}`);
    const [pos, ...O] = COL.D[w], ans = m[2].toLowerCase(), k = O.findIndex(o => o[0] === ans);
    if (k < 0) throw new Error(`${w} 常見的搭配是 ${O.map(o => w + ' ' + o[0]).join('、')}，沒有 ${w} ${ans}`);
    // 前面一塊：最後一個子句開頭之後、去掉助動詞和 be 動詞；名詞就是它自己
    let L = before.join(' ').split(/,|;|\b(?:that|which|who|whom|because|if|when)\b/i).pop().trim().split(/\s+/).filter(Boolean);
    while (L.length && /^(can|could|may|might|will|would|should|must|do|does|did|is|are|was|were|be|been|being|not|also|often|largely|mainly|heavily|strongly|closely|directly|partly)$/i.test(L[L.length - 1])) L.pop();
    if (pos === '名詞') L = [kw];
    const R = m[3].trim().split(/[.,;!?]/)[0].trim();
    return { pre: m[1], kw, w, pos, O, k, post: m[3], L: L.join(' ') || kw, R };
  },
};
Labs.reg({
  id: 'colloc', title: '搭配詞：介系詞跟著字走', subject: 'en', lessons: ['en-reading'],
  desc: '空格前緊鄰的字決定介系詞。同一個字有兩種搭配時（result in／from、consist of／in），看空格前後兩塊各是什麼角色再選',
  form: [{ id: 't', label: '句子（答案用 [ ] 包起來）', type: 'area', rows: 2, wide: true, value: 'Smoking can result [in] serious illness.' }],
  presets: [{ name: '剛剛的填空：result in', v: { t: 'Smoking can result [in] serious illness.' } },
    { name: '倒過來：result from', v: { t: 'Serious illness can result [from] smoking.' } },
    { name: '剛剛的選擇：consist of', v: { t: 'The committee consists [of] seven members.' } },
    { name: 'consist in（在於）', v: { t: 'Happiness consists [in] being content with what you have.' } },
    { name: '名詞也有搭配：approach to', v: { t: 'We need a new approach [to] the problem.' } },
    { name: '例題：consistent with', kp: 'en-reading#2', v: { t: 'These findings suggest that the approach is consistent [with] previous studies.' } }],
  build(v) {
    const P = COL.parse(v.t), o = P.O[P.k], multi = P.O.length > 1, F = [], S = (ph, note) => F.push({ P, ph, note });
    S(0, '先找決定空格的字：介系詞看的是空格前緊鄰的那個字。');
    S(1, `空格前是 ${P.kw}（${P.pos}）。介系詞跟著 ${P.w} 一起背，不是看中文意思猜。`);
    S(2, multi ? `${P.w} 有 ${P.O.length} 個常見搭配，意思不同：要看空格前後兩塊各是什麼角色。` : `${P.w} 只有一個常見搭配：${P.w} ${o[0]}（${o[1]}）。`);
    if (multi) S(3, `${P.L} 是${o[2]}，${P.R} 是${o[3]}：符合「${o[2]} ${P.w} ${o[0]} ${o[3]}」。` + P.O.filter((x, i) => i !== P.k).map(x => `用 ${x[0]} 的話前面要是${x[2]}，不合。`).join(''));
    S(4, `填 ${o[0]}：${P.w} ${o[0]}＝${o[1]}。` + (multi ? '' : `${P.L} 是${o[2]}，${P.R} 是${o[3]}。`));
    const alt = P.O.filter((x, i) => i !== P.k).map(x => x[4]);
    S(5, '一個字配一個例句：把這一句連同搭配一起記。' + (alt.length ? '底下是另一個搭配的例句，兩句一起記才分得清。' : ''));
    return F;
  },
  render(f, st) {
    const P = f.P, ph = f.ph, o = P.O[P.k], multi = P.O.length > 1, roleOn = ph >= 4 || (multi && ph >= 3);
    const w = Math.max(...P.O.map(x => x[0].length)) + 3;
    const kw = ph >= 1 ? `<mark class="co-k">${esc(P.kw)}</mark>` : esc(P.kw);
    const pre = esc(P.pre.replace(/\S+\s*$/, '')), blank = `<span class="co-b${ph >= 4 ? ' ok' : ph >= 1 ? ' cur' : ''}" style="min-width:${w}ch">${ph >= 4 ? esc(o[0]) : ''}</span>`;
    const rows = P.O.map((x, i) => {
      const cl = ph < 2 ? '' : ph >= 4 ? (i === P.k ? ' on ok' : ' on no') : (ph === 3 && i === P.k ? ' on cur' : ' on');
      return `<tr class="co-r${cl}"><td class="co-p">${esc(P.w)} <b>${esc(x[0])}</b></td><td>${esc(x[1])}</td><td class="co-rl">${esc(x[2])} ＋ ${esc(P.w)} ${esc(x[0])} ＋ ${esc(x[3])}</td></tr>`;
    }).join('');
    const role = `<div class="co-role${roleOn ? ' on' : ''}${ph >= 4 ? ' ok' : ''}"><span class="co-box"><span>${esc(P.L)}</span><small>${esc(o[2])}</small></span><span class="co-ar">${esc(P.w)} ${esc(o[0])}</span><span class="co-box"><span>${esc(P.R)}</span><small>${esc(o[3])}</small></span></div>`;
    const full = esc(P.pre) + `<b>${esc(o[0])}</b>` + esc(P.post);
    const alt = P.O.filter((x, i) => i !== P.k).map(x => `<li class="co-alt"><div>${esc(x[4])}</div><span>${esc(P.w)} ${esc(x[0])}＝${esc(x[1])}</span></li>`).join('');
    st.innerHTML = `<p class="co-s">${pre}${kw} ${blank}${esc(P.post)}</p>`
      + `<table class="co-t"><thead><tr><th>搭配</th><th>意思</th><th>前後各是什麼</th></tr></thead><tbody>${rows}</tbody></table>${role}`
      + `<ul class="co-memo${ph >= 5 ? ' on' : ''}"><li class="co-me"><div>${full}</div><span>${esc(P.w)} ${esc(o[0])}＝${esc(o[1])}</span></li>${alt}</ul>`
      + '<p class="lm-cap">藍：決定空格的字和正在比對的搭配　綠：答案　虛線淡化：這句用不到的搭配</p>';
  },
});
