// 每個實驗：實驗室總覽要列出來、單頁 #lab-<id> 打開不能出錯、至少有一個知識點放了它；
// 每個預設都要能 build（不丟錯）、每一格都能 render。
// 用法：node tests/labs_pages.js（PORT 預設 8801）
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://localhost:' + (process.env.PORT || 8801) + '/index.html#lab'); await pg.waitForTimeout(1200);
  const ids = await pg.evaluate(() => Labs.list.map(x => x.id));
  const cards = await pg.evaluate(() => document.querySelectorAll('.lab-card').length);
  const bad = [];
  if (cards !== ids.length) bad.push(`總覽只列出 ${cards} / ${ids.length} 個實驗（subject 不在科目清單？）`);
  for (const id of ids) {
    const n0 = errs.length;
    await pg.evaluate(id => { location.hash = 'lab-' + id; }, id); await pg.waitForTimeout(150);
    const used = await pg.evaluate(() => document.querySelectorAll('main a.chip[href^="#k/"]').length);
    if (errs.length > n0) bad.push(`${id}：單頁出錯 ${errs.slice(n0).join(' | ')}`);
    if (!used) bad.push(`${id}：沒有任何知識點放它`);
    const r = await pg.evaluate(id => {
      const lab = Labs.get(id); if (lab.custom) return [];
      const d0 = {}; lab.form.forEach(f => d0[f.id] = f.value); const out = [];
      for (const p of [{ name: '預設', v: {} }, ...(lab.presets || [])]) {
        try { const F = lab.build(Object.assign({}, d0, p.v)); const st = document.createElement('div'); let wide = 0; F.forEach(f => { lab.render(f, st); st.querySelectorAll('svg[width]').forEach(s => { wide = Math.max(wide, +s.getAttribute('width') || 0); }); });
          // 手機上知識點裡的實驗只有約 324 寬，SVG 會等比例縮小；超過 440 就縮到 0.74 倍以下，字會小到看不清楚
          if (wide > 440) out.push(`「${p.name}」畫面寬 ${wide}，手機上會縮到 ${(324 / wide).toFixed(2)} 倍`); if (!F.length) out.push(`「${p.name}」沒有任何一格`); }
        catch (e) { out.push(`「${p.name}」：${e.message}`); }
      }
      return out;
    }, id);
    r.forEach(x => bad.push(`${id}${x}`));
  }
  console.log(`實驗 ${ids.length} 個，問題 ${bad.length} 個`); bad.forEach(x => console.log('  ✗ ' + x));
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
