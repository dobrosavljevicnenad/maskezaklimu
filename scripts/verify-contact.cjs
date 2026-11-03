// Browser checks use mocked delivery. --send-live-test sends one labelled test inquiry.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const express = require('express');
const assert = require('node:assert/strict');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const analyticsCheck = process.argv.includes('--analytics');
if (analyticsCheck && process.argv.includes('--send-live-test')) throw new Error('Analytics verification never sends live inquiries.');
const output = path.resolve(__dirname, analyticsCheck ? '../reports/analytics-check' : '../reports/contact-check');
fs.mkdirSync(output, { recursive: true });

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const events = [];
  const handlers = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id) {
      events.push(message);
      const handler = handlers.get(message.method);
      if (handler) Promise.resolve(handler(message.params)).catch(error => console.error(error));
      return;
    }
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    message.error ? callbacks.reject(new Error(JSON.stringify(message.error))) : callbacks.resolve(message.result);
  };
  return {
    events,
    on(method, handler) { handlers.set(method, handler); },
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
    const collected = [];
    if (analyticsCheck) {
      cdp.on('Fetch.requestPaused', async event => {
        const url = new URL(event.request.url);
        if (url.hostname.includes('google-analytics.com') || url.hostname === 'analytics.google.com') {
          for (const line of (event.request.postData || '').split('\n')) {
            const params = new URLSearchParams(url.search);
            for (const [key, value] of new URLSearchParams(line.trim())) params.set(key, value);
            if (params.get('en')) collected.push({
              measurementId: params.get('tid'), event: params.get('en'),
              page: params.get('dl'), leadType: params.get('ep.lead_type'),
              phoneLocation: params.get('ep.phone_location'), itemCount: params.get('epn.item_count')
            });
          }
        }
        await cdp.command('Fetch.fulfillRequest', { requestId: event.requestId, responseCode: url.hostname === 'api.emailjs.com' ? 503 : 204, responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }] });
      });
      await cdp.command('Fetch.enable', { patterns: [
        { urlPattern: '*://*.google-analytics.com/*', requestStage: 'Request' },
        { urlPattern: '*://analytics.google.com/*', requestStage: 'Request' },
        { urlPattern: '*://*.google.com/ccm/*', requestStage: 'Request' },
        { urlPattern: '*://api.emailjs.com/*', requestStage: 'Request' }
      ] });
    }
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
        if (width === 390 && !analyticsCheck) {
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
    if (analyticsCheck) {
      const phone = await evaluate(`(() => {
        window.dataLayer = [];
        const link = document.querySelector('.call-shortcut');
        link.addEventListener('click', event => event.preventDefault());
        link.querySelector('path').dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
        const commands = window.dataLayer.filter(x => x[0] === 'event');
        return commands.map(x => ({event:x[1],...x[2]}));
      })()`);
      assert.equal(phone.length, 1);
      assert.equal(phone[0].event, 'phone_click');
      assert.equal(phone[0].phone_location, 'floating_call');
      assert.equal(await evaluate(`!!document.querySelector('script[src*="gtag/js"]')`), false, 'Local preview must not automatically load Analytics');
    }
    // Exercise real Angular form and SDK with a mocked fetch: no messages sent.
    await evaluate(`(() => { window.__sendCalls = 0; window.__originalFetch = window.fetch; window.fetch = (url, options) => { if (String(url).includes('api.emailjs.com')) { window.__sendCalls++; return Promise.resolve(new Response('Service unavailable', {status: 500})); } return window.__originalFetch(url, options); }; const values = {name:'Test kupac',email:'test@example.com',phone:'0651234567',message:'Provera forme bez slanja.'}; for (const [id,value] of Object.entries(values)) { const input = document.getElementById(id); input.value=value; input.dispatchEvent(new Event('input',{bubbles:true})); } })()`);
    await delay(100);
    await evaluate(`document.querySelector('app-contact form').dispatchEvent(new Event('submit', {bubbles:true,cancelable:true}))`);
    await delay(500);
    const failure = await evaluate(`({calls:window.__sendCalls,error:document.querySelector('[role="alert"]')?.textContent,message:document.getElementById('message').value})`);
    assert.equal(failure.calls, 1);
    assert.match(failure.error, /Upit nije poslat/);
    assert.equal(failure.message, 'Provera forme bez slanja.');
    if (analyticsCheck) assert.equal(await evaluate(`window.dataLayer.filter(x => x[0] === 'event' && x[1] === 'generate_lead').length`), 0);
    await evaluate(`window.fetch = (url, options) => { if (String(url).includes('api.emailjs.com')) { window.__sendCalls++; return Promise.resolve(new Response('OK', {status: 200})); } return window.__originalFetch(url, options); }; document.querySelector('app-contact form').dispatchEvent(new Event('submit', {bubbles:true,cancelable:true}));`);
    await delay(500);
    const success = await evaluate(`({calls:window.__sendCalls,status:document.querySelector('[role="status"]')?.textContent,message:document.getElementById('message').value})`);
    assert.equal(success.calls, 2);
    assert.match(success.status, /upit je poslat/);
    assert.equal(success.message, '');
    const evidence = { checkedAt: new Date().toISOString(), layout: results, narrow, keyboard, reducedMotion, mockedFailure: failure, mockedSuccess: success };
    if (analyticsCheck) {
      const contactEvents = await evaluate(`window.dataLayer.filter(x => x[0] === 'event').map(x => ({event:x[1],...x[2]}))`);
      assert.equal(contactEvents.filter(x => x.event === 'generate_lead' && x.lead_type === 'contact').length, 1);
      assert.ok(!JSON.stringify(contactEvents).includes('test@example.com'));
      assert.ok(!JSON.stringify(contactEvents).includes('0651234567'));
      await evaluate(`localStorage.setItem('cart',JSON.stringify([['1-Bela-S',{productId:1,quantity:2,boja:'Bela',velicina:'S'}]]))`);
      await navigate(base + '/order');
      await evaluate(`(() => {
        window.__originalFetch = window.fetch;
        window.fetch = (url,options) => String(url).includes('api.emailjs.com') ? Promise.resolve(new Response('OK',{status:200})) : window.__originalFetch(url,options);
        const values = {firstName:'Test',lastName:'Kupac',phone:'0651234567',address:'Test adresa bez slanja'};
        for(const [id,value] of Object.entries(values)){const input=document.getElementById(id);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}
      })()`);
      await delay(200);
      assert.equal(await evaluate(`document.querySelector('app-order button[type="submit"]').disabled`), false);
      await evaluate(`document.querySelector('app-order form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))`);
      await delay(300);
      const orderEvents = await evaluate(`window.dataLayer.filter(x => x[0] === 'event').map(x => ({event:x[1],...x[2]}))`);
      assert.equal(orderEvents.filter(x => x.event === 'generate_lead' && x.lead_type === 'order_request' && x.item_count === 2).length, 1);
      assert.ok(!JSON.stringify(orderEvents).includes('Test adresa'));
      const customEvents = [...contactEvents,...orderEvents];
      // Load the real Google library only after every collection endpoint is intercepted.
      // All collection requests below are fulfilled locally with 204, never sent to GA4.
      await evaluate(`(() => {
        window.dataLayer = [];
        gtag('js',new Date());
        gtag('config','G-SR3444GFCN',{send_page_view:false,debug_mode:true});
        const tag=document.createElement('script');
        tag.src='https://www.googletagmanager.com/gtag/js?id=G-SR3444GFCN';
        document.head.appendChild(tag);
      })()`);
      for (const event of customEvents) {
        const { event: name, ...parameters } = event;
        await evaluate(`gtag('event',${JSON.stringify(name)},${JSON.stringify({...parameters,debug_mode:true})})`);
      }
      for (let i=0;i<80;i++){await delay(250);if(collected.filter(x=>x.event==='generate_lead').length>=2 && collected.some(x=>x.event==='phone_click'))break;}
      assert.ok(collected.some(x=>x.measurementId==='G-SR3444GFCN' && x.event==='phone_click' && x.phoneLocation==='floating_call'), 'Google library must serialize the phone click');
      assert.ok(collected.some(x=>x.event==='generate_lead' && x.leadType==='contact'), 'Google library must serialize the inquiry');
      assert.ok(collected.some(x=>x.event==='generate_lead' && x.leadType==='order_request' && x.page.endsWith('/order')), 'Google library must serialize the order request on its actual page');
      evidence.analytics = { customEvents, interceptedGa4Requests: collected, note:'Google library loaded for validation; collection requests intercepted and fulfilled locally. No Analytics hits or real orders sent.' };
    }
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
