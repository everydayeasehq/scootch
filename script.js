{
  // On scootchkit.com (or github.io) the form sends sign-ups to the business inbox through FormSubmit.
  // Anywhere else (like a preview) it only shows a message and sends nothing.
  const form = document.getElementById('signup-form');
  const email = document.getElementById('signup-email');
  const msg = document.getElementById('signup-msg');
  const live = /(^|\.)(scootchkit\.com|github\.io)$/.test(location.hostname);
  const next = document.getElementById('signup-next');
  if (live && next) next.value = new URL('thanks.html', location.href).href;

  // Remember where a visitor came from (ad links carry ?utm_source=...&utm_campaign=...&utm_content=...),
  // so each waitlist email says which ad brought the sign-up. Kept for this browser tab only.
  const SRC_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref'];
  const qs = new URLSearchParams(location.search);
  let source = SRC_KEYS.filter(k => qs.get(k)).map(k => k + '=' + qs.get(k).slice(0, 60)).join('; ');
  try {
    if (source) sessionStorage.setItem('scootch-source', source);
    else source = sessionStorage.getItem('scootch-source') || '';
  } catch (e) {}
  if (!source && document.referrer && !document.referrer.startsWith(location.origin)) source = 'referrer=' + new URL(document.referrer).hostname;
  document.getElementById('signup-source').value = source || 'direct';

  // "I want the ..." buttons pre-pick that option in the sign-up form.
  const pick = choice => {
    const radio = form.querySelector(`input[name="interest"][data-choice="${choice}"]`);
    if (radio) radio.checked = true;
    document.querySelectorAll('.card').forEach(c => c.classList.toggle('picked', c.id === 'opt-' + choice));
  };
  document.querySelectorAll('a[data-choice]').forEach(a =>
    a.addEventListener('click', () => pick(a.dataset.choice)));
  form.querySelectorAll('input[name="interest"]').forEach(r =>
    r.addEventListener('change', () => pick(r.dataset.choice)));

  // Sends through FormSubmit's AJAX endpoint, so the page never hangs on a slow redirect:
  // the visitor always gets a message, and a stuck request gives up after 20 seconds.
  const btn = form.querySelector('button[type="submit"]');
  const say = t => { msg.textContent = t; };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const chosen = form.querySelector('input[name="interest"]:checked');
    if (!chosen) { say('Please pick which Scootch interests you.'); form.querySelector('input[name="interest"]').focus(); return; }
    const ok = email.value.trim() && email.checkValidity();
    if (!ok) { say('Please enter a valid email address.'); email.focus(); return; }
    const build = document.getElementById('kit-build');
    if (build && chosen.dataset.choice !== 'kit' && chosen.dataset.choice !== 'extras') build.value = '';
    if (!live) {
      say('Thanks! (Preview only: nothing was sent.)');
      form.reset();
      document.querySelectorAll('.card').forEach(c => c.classList.remove('picked'));
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) { location.href = 'thanks.html'; return; }
    delete data._honey; delete data._next;
    btn.disabled = true; btn.textContent = 'Sending...'; say('');
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(data), signal: ctrl.signal
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && String(res.success) === 'true') {
        try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path: 'waitlist-signup/' + (qs.get('utm_content') || sessionStorage.getItem('scootch-source') || 'direct').replace(/[^\w=;.-]+/g, '-').slice(0, 80), title: 'Waitlist sign-up', event: true}); } catch (e) {}
        setTimeout(() => { location.href = 'thanks.html'; }, 300); return;
      }
      say(/activat/i.test(res.message || '')
        ? "Thanks! Our sign-up list is still being switched on. Please try again soon, or email everydayeasehq@outlook.com."
        : "Sorry, that didn't go through. Please try again, or email us at everydayeasehq@outlook.com.");
    } catch (err) {
      say("Sorry, that didn't go through. Please try again, or email us at everydayeasehq@outlook.com.");
    } finally {
      clearTimeout(timer); btn.disabled = false; btn.textContent = 'Notify me';
    }
  });
}

{
  // Kit builder: an interest preview, hidden until a visitor asks to build a Kit.
  // Choices go into the waitlist email (kit_build) and to GoatCounter as events.
  const COLORS = [
    {id:'jade-white', name:'White', hex:'#f6f6f2'},
    {id:'black', name:'Black', hex:'#1c1c1c'},
    {id:'red', name:'Red', hex:'#c8262f'},
    {id:'blue', name:'Blue', hex:'#0a2989'},
    {id:'sunflower-yellow', name:'Yellow', hex:'#fec600'}
  ];
  const MAX = 10, DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  const state = {mode:'kit', base:'jade-white', extras:[]};
  const $ = id => document.getElementById(id);
  const col = id => COLORS.find(c => c.id === id);
  const setName = t => t === 'day' ? 'Day tile set (white)' : 'Night tile set (blue)';
  const track = (path, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path, title, event:true}); } catch (e) {} };
  const chips = sel => COLORS.map(c =>
    '<button type="button" class="key" role="radio" aria-checked="' + (c.id === sel) + '" data-key="' + c.id + '"><i style="background:' + c.hex + '"></i>' + c.name + '</button>').join('');
  const xkey = hex => '<svg viewBox="0 0 24 24"><path d="M5 3l7 6 7-6 2 2-6 7 6 7-2 2-7-6-7 6-2-2 6-7-6-7z" fill="' + hex + '" stroke="#1e3a2a" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  let fresh = -1;

  // Show the builder only when asked for.
  const open = () => {
    const sec = $('build'); if (!sec.hidden) return;
    sec.hidden = false; track('kit-builder-open', 'Opened Kit builder');
  };
  document.querySelectorAll('a[href="#build"]').forEach(a => a.addEventListener('click', open));
  if (location.hash === '#build') open();
  window.addEventListener('hashchange', () => { if (location.hash === '#build') { open(); $('build').scrollIntoView(); } });

  const describe = () => {
    const n = t => state.extras.filter(x => x.type === t).length;
    const pl = (k, one, many) => k ? k + ' ' + (k > 1 ? many : one) : '';
    const parts = [pl(n('day'), 'white day tile set', 'white day tile sets'), pl(n('night'), 'blue night tile set', 'blue night tile sets')].filter(Boolean);
    let t = state.mode === 'kit' ? 'Standard Kit with ' + col(state.base).name.toLowerCase() + ' keys' : 'Tile sets only (no Kit)';
    if (parts.length) {
      t += (state.mode === 'kit' ? ', plus ' : ': ') + parts.join(' and ');
      t += ' (' + state.extras.map((x, i) => (i + 1) + '. ' + (x.type === 'day' ? 'white' : 'blue') + ' tiles, ' + col(x.key).name.toLowerCase() + ' keys').join('; ') + ')';
    } else if (state.mode === 'extras') t += ': nothing added yet';
    return t + '.';
  };

  const render = () => {
    const kit = state.mode === 'kit';
    document.querySelectorAll('.mode').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === state.mode));
    $('base-wrap').hidden = !kit;
    $('extras-intro').hidden = kit;
    $('preview-h').textContent = kit ? 'Your Kit' : 'Your tile sets';
    $('base-keys').innerHTML = chips(state.base);
    $('extras').innerHTML = state.extras.map((x, i) =>
      '<li data-i="' + i + '"><div class="top"><strong>' + (i + 1) + '. ' + setName(x.type) + '</strong>' +
      '<button type="button" class="rm" data-rm="' + i + '">Remove</button></div>' +
      '<span class="hint">Key color</span><div class="keys small" role="radiogroup">' + chips(x.key) + '</div></li>').join('');
    // Columns: day labels, then key + Kit tiles, then key + tiles for each set.
    const col7 = (head, cell, cls) => '<div class="hd' + (cls ? ' ' + cls : '') + '">' + head + '</div>' + DAYS.map(d => cell(d).replace('class="', 'class="' + (cls ? cls + ' ' : ''))).join('');
    let h = col7('', d => '<div class="lbl">' + d + '</div>');
    if (kit) {
      h += col7('', () => '<div class="k">' + xkey(col(state.base).hex) + '</div>');
      h += col7('Kit', () => '<div class="t"></div>');
    }
    state.extras.forEach((x, i) => {
      const cls = i === fresh ? 'new' : '';
      h += col7('', () => '<div class="k">' + xkey(col(x.key).hex) + '</div>', cls);
      h += col7('Set ' + (i + 1), () => '<div class="t ' + x.type + '"></div>', cls);
    });
    $('stack').innerHTML = h;
    if (fresh >= 0) { const w = $('stack').parentElement; w.scrollLeft = w.scrollWidth; }
    fresh = -1;
    $('extra-count').textContent = state.extras.length + ' of ' + MAX;
    ['add-day', 'add-night'].forEach(id => $(id).disabled = state.extras.length >= MAX);
    $('summary').textContent = describe();
  };

  document.querySelector('.modes').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]'); if (!b) return;
    state.mode = b.dataset.mode; render(); track('kit-mode-' + state.mode, 'Builder mode: ' + state.mode);
  });
  $('base-keys').addEventListener('click', e => {
    const b = e.target.closest('[data-key]'); if (!b) return;
    state.base = b.dataset.key; render(); track('kit-base-key-' + state.base, 'Kit key color: ' + col(state.base).name);
  });
  $('extras').addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { state.extras.splice(+rm.dataset.rm, 1); render(); return; }
    const k = e.target.closest('[data-key]'); if (!k) return;
    const x = state.extras[+k.closest('li').dataset.i];
    x.key = k.dataset.key; render(); track('kit-set-key-' + x.type + '-' + x.key, 'Set key color');
  });
  const add = type => {
    if (state.extras.length >= MAX) return;
    state.extras.push({type, key: 'jade-white'});
    fresh = state.extras.length - 1;
    render(); track('kit-add-' + type + '-set' + (state.mode === 'extras' ? '-no-kit' : ''), 'Builder added a ' + type + ' set');
  };
  $('add-day').addEventListener('click', () => add('day'));
  $('add-night').addEventListener('click', () => add('night'));

  const counts = () => ['day', 'night'].map(t => t + '-sets-' + state.extras.filter(x => x.type === t).length).join('/');
  $('build-join').addEventListener('click', () => {
    $('kit-build').value = describe();
    const r = document.querySelector('input[name="interest"][data-choice="' + (state.mode === 'kit' ? 'kit' : 'extras') + '"]');
    if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
    track('kit-build-join/' + (state.mode === 'kit' ? state.base : 'no-kit') + '/' + counts(), 'Build sent to waitlist');
    $('notify').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    setTimeout(() => $('signup-email').focus({preventScroll:true}), 400);
  });

  // Count the final build once per sign-up, so demand can be read from completed waitlist entries.
  $('signup-form').addEventListener('submit', () => {
    const c = document.querySelector('input[name="interest"]:checked');
    if (!c || (c.dataset.choice !== 'kit' && c.dataset.choice !== 'extras')) $('kit-build').value = '';
    const em = $('signup-email');
    if (!em.value.trim() || !em.checkValidity()) return;
    if ($('kit-build').value) track('waitlist-build/' + (state.mode === 'kit' ? state.base : 'no-kit') + '/' + counts(), 'Waitlist sign-up with a build');
  });
  render();
}

// Count plays and unmutes of the how-it-works video
(() => {
  const v = document.querySelector('.hero-video');
  if (!v) return;
  const ev = (path, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path, title, event:true}); } catch (e) {} };
  let unmuted = false;
  v.addEventListener('volumechange', () => { if (!v.muted && !unmuted) { unmuted = true; ev('video-unmute', 'How-it-works video: sound on'); } });
  let tapped = false;
  v.addEventListener('click', () => { if (!tapped) { tapped = true; ev('video-tap', 'How-it-works video: tapped'); } });
})();
