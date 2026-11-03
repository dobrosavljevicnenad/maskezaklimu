// Browser checks use mocked delivery. --send-live-test sends one labelled test inquiry.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const express = require('express');
const assert = require('node:assert/strict');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const output = path.resolve(__dirname, '../reports/contact-check');
fs.mkdirSync(output, { recursive: true });

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id) { events.push(message); return; }
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    message.error ? callbacks.reject(new Error(JSON.stringify(message.error))) : callbacks.resolve(message.result);
  };
  return {
    events,
    command(method, params = {}) { return new Promise((resolve, reject) => { const current = ++id; pending.set(current, { resolve, reject }); ws.send(JSON.stringify({ id: current, method, params })); }); },
    close() { ws.close(); }
  };
}

(async () => {
  const app = express();
  app.use(express.static(path.resolve(__dirname, '../dist/angular_project/browser'), { extensions: ['html'] }));
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'maske-contact-'));
  const browser = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
  ], { windowsHide: true, stdio: 'ignore' });
  let spawnError;
  browser.on('error', error => { spawnError = error; });
  let cdp;
  try {
    const activePortFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; !fs.existsSync(activePortFile); i++) { if (spawnError) throw spawnError; if (i > 60) throw new Error('Chrome did not start'); await delay(250); }
    let port;
    for (let i = 0; i < 40 && !port; i++) {
      try { port = fs.readFileSync(activePortFile, 'utf8').split('\n')[0].trim(); }
      catch (error) { if (!['EBUSY', 'EPERM'].includes(error.code)) throw error; }
      if (!port) await delay(100);
    }
    if (!port) throw new Error('Chrome debugging port was not readable');
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    cdp = await connect(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
    await cdp.command('Page.enable');
    const evaluate = async expression => {
      const result = await cdp.command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    const navigate = async url => {
      await cdp.command('Page.navigate', { url });
      for (let i = 0; i < 100; i++) {
        await delay(150);
        try { if (await evaluate(`location.href === ${JSON.stringify(url)} && !!document.querySelector('app-root .call-shortcut') && !!document.querySelector('app-root header')`)) { await delay(500); return; } } catch {}
      }
      throw new Error(`Page did not load: ${url}`);
    };
    if (process.argv.includes('--diagnose-live')) {
      await cdp.command('Runtime.enable');
      await cdp.command('Network.enable');
      await cdp.command('Page.navigate', {url:'https://maskezaklimu.rs/kontakt'});
      for (let i=0;i<100;i++) { await delay(150); try { if(await evaluate(`location.origin === 'https://maskezaklimu.rs' && document.readyState === 'complete' && !!document.querySelector('#message')`)) break; } catch {} }
      await delay(3000);
      await evaluate(`(() => { const values={name:'TEST bez slanja',email:'test@example.com',phone:'TEST',message:'Provera validacije bez slanja.'}; for(const [id,value] of Object.entries(values)){const input=document.getElementById(id);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));} })()`);
      await delay(500);
      const state=await evaluate(`({url:location.href,formClass:document.querySelector('app-contact form')?.className,disabled:document.querySelector('button[type="submit"]')?.disabled,fields:[...document.querySelectorAll('app-contact input,app-contact textarea')].map(x=>({id:x.id,value:x.value,class:x.className})),resources:performance.getEntriesByType('resource').filter(x=>/\\.js/.test(x.name)).map(x=>({url:x.name,duration:x.duration,bytes:x.transferSize}))})`);
      const errors=cdp.events.filter(x=>['Runtime.exceptionThrown','Network.loadingFailed'].includes(x.method));
      const diagnostic={checkedAt:new Date().toISOString(),state,errors};
      fs.writeFileSync(path.join(output,'live-diagnostic.json'),JSON.stringify(diagnostic,null,2));
      console.log(JSON.stringify(diagnostic,null,2));
      return;
    }
    const results = [];
    const product = '/proizvod/dekorativna-maska-za-klimu-metalna-zastita-spoljna-jedinica-sitni-listovi';
    for (const width of [360, 390, 1280]) {
      await cdp.command('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 640 });
      for (const route of ['/', product, '/kontakt']) {
        await navigate(base + route);
        const check = await evaluate(`(() => { const links = [...document.querySelectorAll('.call-shortcut')]; const a = links[0]; const r = a.getBoundingClientRect(); return { count: links.length, href: a.getAttribute('href'), visible: getComputedStyle(a).display !== 'none' && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44, overflow: document.documentElement.scrollWidth > innerWidth, productCall: !!document.querySelector('.product-phone a[href="tel:+381659775995"]') }; })()`);
        assert.equal(check.count, 1);
        assert.equal(check.href, 'tel:+381659775995');
        assert.equal(check.visible, true, `Call visibility: ${width} ${route}`);
        assert.equal(check.overflow, false, `Horizontal overflow: ${width} ${route}`);
        if (route === product) assert.equal(check.productCall, true);
        results.push({ width, route, ...check });
        if (width === 390) {
          const screenshot = await cdp.command('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(output, route === '/' ? 'mobile-home.png' : route === product ? 'mobile-product.png' : 'mobile-contact.png'), Buffer.from(screenshot.data, 'base64'));
        }
      }
    }
    await cdp.command('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 1, mobile: true });
    await navigate(base + '/kontakt');
    const narrow = await evaluate(`(() => { const a=document.querySelector('.call-shortcut'); const r=a.getBoundingClientRect(); a.focus({preventScroll:true}); return {width:r.width,height:r.height,left:r.left,right:r.right,overflow:document.documentElement.scrollWidth > innerWidth,numberVisible:getComputedStyle(document.querySelector('.call-number')).display !== 'none'}; })()`);
    assert.equal(narrow.overflow, false);
    assert.ok(narrow.left >= 0 && narrow.right <= 320 && narrow.height >= 44);
    await cdp.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', modifiers: 8 });
    await cdp.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', modifiers: 8 });
    await cdp.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', modifiers: 0 });
    await cdp.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', modifiers: 0 });
    const keyboard = await evaluate(`({focused:document.activeElement === document.querySelector('.call-shortcut'),visible:document.querySelector('.call-shortcut').matches(':focus-visible'),outline:getComputedStyle(document.querySelector('.call-shortcut')).outlineWidth})`);
    assert.equal(keyboard.focused, true);
    assert.equal(keyboard.visible, true);
    assert.equal(keyboard.outline, '2px');
    await cdp.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const reducedMotion = await evaluate(`({duration:getComputedStyle(document.querySelector('.call-shortcut')).transitionDuration,transform:getComputedStyle(document.querySelector('.call-shortcut')).transform})`);
    assert.equal(reducedMotion.duration, '0s');
    assert.equal(reducedMotion.transform, 'none');
    await cdp.command('Emulation.setEmulatedMedia', { features: [] });
    // Exercise real Angular form and SDK with a mocked fetch: no messages sent.
    await evaluate(`(() => { window.__sendCalls = 0; window.__originalFetch = window.fetch; window.fetch = (url, options) => { if (String(url).includes('api.emailjs.com')) { window.__sendCalls++; return Promise.resolve(new Response('Service unavailable', {status: 500})); } return window.__originalFetch(url, options); }; const values = {name:'Test kupac',email:'test@example.com',phone:'0651234567',message:'Provera forme bez slanja.'}; for (const [id,value] of Object.entries(values)) { const input = document.getElementById(id); input.value=value; input.dispatchEvent(new Event('input',{bubbles:true})); } })()`);
    await delay(100);
    await evaluate(`document.querySelector('app-contact form').dispatchEvent(new Event('submit', {bubbles:true,cancelable:true}))`);
    await delay(500);
    const failure = await evaluate(`({calls:window.__sendCalls,error:document.querySelector('[role="alert"]')?.textContent,message:document.getElementById('message').value})`);
    assert.equal(failure.calls, 1);
    assert.match(failure.error, /Upit nije poslat/);
    assert.equal(failure.message, 'Provera forme bez slanja.');
    await evaluate(`window.fetch = (url, options) => { if (String(url).includes('api.emailjs.com')) { window.__sendCalls++; return Promise.resolve(new Response('OK', {status: 200})); } return window.__originalFetch(url, options); }; document.querySelector('app-contact form').dispatchEvent(new Event('submit', {bubbles:true,cancelable:true}));`);
    await delay(500);
    const success = await evaluate(`({calls:window.__sendCalls,status:document.querySelector('[role="status"]')?.textContent,message:document.getElementById('message').value})`);
    assert.equal(success.calls, 2);
    assert.match(success.status, /upit je poslat/);
    assert.equal(success.message, '');
    const evidence = { checkedAt: new Date().toISOString(), layout: results, narrow, keyboard, reducedMotion, mockedFailure: failure, mockedSuccess: success };
    if (process.argv.includes('--send-live-test')) {
      // Use the public site's real browser origin and its existing contact template.
      await cdp.command('Page.navigate', { url: 'https://maskezaklimu.rs/kontakt' });
      for (let i = 0; i < 100; i++) { await delay(150); try { if (await evaluate(`location.origin === 'https://maskezaklimu.rs' && document.readyState === 'complete' && !!document.querySelector('#message')`)) break; } catch {} }
      assert.equal(await evaluate(`location.origin`), 'https://maskezaklimu.rs');
      // Prerendered fields can appear before Angular has attached its handlers.
      await delay(3000);
      await evaluate(`(() => {
        window.__liveAlert = '';
        window.alert = message => { window.__liveAlert = message; };
        const originalFetch = window.fetch.bind(window);
        window.fetch = async (...args) => {
          const response = await originalFetch(...args);
          if (String(args[0]).includes('api.emailjs.com')) window.__liveDelivery = {status:response.status,text:await response.clone().text()};
          return response;
        };
        const values = {name:'TEST — tehnička provera sajta',email:'n.dobrosavljevic01@gmail.com',phone:'TEST — nije upit kupca',message:'TEST PRIJEMA UPITA — 3. novembar 2026.\\nOvo je jedini tehnički test kontakt forme, pokrenut na zahtev vlasnika sajta. Nije porudžbina niti upit kupca i nije potrebno pozivanje.\\nOznaka: MASKE-CONTACT-20261103\\nAPI potvrda sama ne potvrđuje prijem u inbox.'};
        for (const [id,value] of Object.entries(values)) { const input=document.getElementById(id); input.value=value; input.dispatchEvent(new Event('input',{bubbles:true})); }
      })()`);
      await delay(200);
      assert.equal(await evaluate(`document.querySelector('app-contact button[type="submit"]').disabled`), false, 'Live form must be interactive before submitting');
      await evaluate(`document.querySelector('app-contact form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))`);
      for (let i = 0; i < 100; i++) { await delay(250); if (await evaluate(`!!window.__liveDelivery`)) break; }
      evidence.liveTest = await evaluate(`({...(window.__liveDelivery || {error:'No response within 25 seconds; do not automatically retry'}),alert:window.__liveAlert,marker:'MASKE-CONTACT-20261103'})`);
      fs.writeFileSync(path.join(output, 'live-inquiry-test.json'), JSON.stringify({checkedAt:new Date().toISOString(),...evidence.liveTest}, null, 2));
    }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(evidence, null, 2));
    console.log(JSON.stringify(evidence, null, 2));
  } finally {
    if (cdp) { try { await cdp.command('Browser.close'); } catch {} cdp.close(); }
    browser.kill();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
