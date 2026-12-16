const { chromium } = require('playwright');
const VPS = [[320,568],[360,800],[390,844],[414,896],[768,1024],[1024,768],[1280,800],[1366,768],[1920,1080],[2560,1440]];
const routes = ['/', '/materials', '/m/42crmo4', '/finder', '/reverse', '/compare', '/sections', '/section/IPE/IPE-IPE200', '/custom', '/weight', '/price', '/engineering', '/cutting', '/units', '/heat', '/asaroll', '/image', '/certificate', '/standards', '/prices', '/projects', '/reports', '/settings', '/search?q=ck45', '/more', '/widget', '/equivalents', '/suppliers'];
(async () => {
  const b = await chromium.launch(); const out = process.argv[2]; const shotRoutes = new Set(['/', '/m/42crmo4', '/section/IPE/IPE-IPE200', '/weight', '/finder']);
  const issues = []; const errs = [];
  for (const [w, h] of VPS) for (const scheme of (w === 390 || w === 1366 ? ['dark', 'light'] : ['dark'])) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`${w} ${p.url()} ${e.message}`));
    for (const r of routes) {
      await p.goto('http://localhost:4173/#' + r); await p.waitForTimeout(r === '/' || r.includes('section/') || r.startsWith('/m/') ? 1500 : 500);
      const o = await p.evaluate(() => { const W = document.documentElement.clientWidth; const bad = [];
        for (const el of document.querySelectorAll('body *')) {
          if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
          const rc = el.getBoundingClientRect(); if (!rc.width || rc.bottom < 0) continue;
          let a = el, box = { left: 0, right: W }, kind = 'viewport';
          while ((a = a.parentElement)) { const st = getComputedStyle(a); if (st.overflowX !== 'visible') { kind = st.overflowX; const r = a.getBoundingClientRect(); box = { left: r.left, right: r.right }; break; } }
          if (kind === 'auto' || kind === 'scroll') continue;
          if (rc.right > box.right + 2 || rc.left < box.left - 2) bad.push(el.tagName + ' "' + el.textContent.trim().slice(0, 25) + '" [' + Math.round(rc.left) + ',' + Math.round(rc.right) + '] in [' + Math.round(box.left) + ',' + Math.round(box.right) + ']');
        }
        return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 4) }; });
      if (o.sw > o.W + 1 || o.bad.length) issues.push(`${w}x${h} ${r}: scrollW=${o.sw}/${o.W} ${o.bad.join(' ; ')}`);
      if (shotRoutes.has(r)) await p.screenshot({ path: `${out}/${w}x${h}-${scheme}-${r.replace(/[\/?=]/g, '_')}.png` });
    }
    await ctx.close();
  }
  console.log('OVERFLOW ISSUES:\n' + issues.join('\n')); console.log('ERRORS:\n' + errs.join('\n')); await b.close();
})();
