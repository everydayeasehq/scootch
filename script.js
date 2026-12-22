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

  // "I want to give one" ticks the gift box in the sign-up form, so the waitlist email says it's a gift.
  // Ticking it shows the gift message, which can be edited or turned off with "No message".
  const gift = document.getElementById('signup-gift');
  const giftBox = document.getElementById('gift-msg');
  const giftText = document.getElementById('gift-text');
  const giftNone = document.getElementById('gift-none');
  const syncGift = () => {
    giftBox.hidden = giftBox.disabled = !gift.checked;
    giftText.disabled = giftNone.checked;
  };
  gift.addEventListener('change', syncGift);
  giftNone.addEventListener('change', syncGift);
  window.addEventListener('pageshow', syncGift);
  syncGift();
  document.querySelectorAll('a[data-gift]').forEach(a => a.addEventListener('click', () => {
    gift.checked = true; syncGift();
    try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path: 'gift-button', title: 'Gift button', event: true}); } catch (e) {}
  }));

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
      form.reset(); syncGift();
      document.querySelectorAll('.card').forEach(c => c.classList.remove('picked'));
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) { location.href = 'thanks.html'; return; }
    delete data._honey; delete data._next;
    if (gift.checked) data.gift_message = (data.gift_message || '').trim() || 'No message';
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
  // Kits: practical examples (collapsible) and the Kit builder, which shows price and assembled size.
  // Builder choices go into the waitlist email (kit_build) and to GoatCounter as events.
  // Key colors are Bambu Lab PLA Basic colors (hexes approximate), picked as common favorite colors.
  const COLORS = [
    {id:'jade-white', name:'White', hex:'#f6f6f2'},
    {id:'black', name:'Black', hex:'#1c1c1c'},
    {id:'red', name:'Red', hex:'#c12e1f'},
    {id:'pink', name:'Pink', hex:'#f55a74'},
    {id:'magenta', name:'Magenta', hex:'#ec008c'},
    {id:'purple', name:'Purple', hex:'#5e43b7'},
    {id:'cobalt-blue', name:'Blue', hex:'#0056b8'},
    {id:'turquoise', name:'Turquoise', hex:'#00b1b7'},
    {id:'bambu-green', name:'Green', hex:'#00ae42'},
    {id:'sunflower-yellow', name:'Yellow', hex:'#fec600'},
    {id:'gold', name:'Gold', hex:'#e4bd68'}
  ];
  const KIT = 20, SET = 7, MAX = 6, DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  // Overall assembled size: Standard Kit 130 x 322 mm; each added set adds 96 mm of width.
  const mmW = cols => 130 + 96 * (cols - 1);
  const inch = mm => (mm / 25.4).toFixed(1);
  const sizeTxt = cols => inch(mmW(cols)) + ' × 12.7 in';
  const money = n => '$' + n;
  const $ = id => document.getElementById(id);
  const col = id => COLORS.find(c => c.id === id) || COLORS[0];
  const track = (path, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path, title, event:true}); } catch (e) {} };
  const xkey = hex => '<svg viewBox="0 0 24 24"><path d="M5 3l7 6 7-6 2 2-6 7 6 7-2 2-7-6-7 6-2-2 6-7-6-7z" fill="' + hex + '" stroke="#1e3a2a" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  const bottle = '<i class="b"></i>';

  // A tile with room for 2 bottles: n = how many bottles sit on it right now (0 shows two empty spots).
  const tile = (type, n, extra) => '<div class="t ' + type + (extra ? ' ' + extra : '') + '">' +
    [0, 1].map(i => i < n ? bottle : '<i class="spot"></i>').join('') + '</div>';

  // Draws a layout: label column, then key + tile column for each column. rows = {WED:[...], THU:[...]} bottle counts.
  const layout = (cols, rows, opts = {}) => {
    const c7 = (head, cell, cls) => '<div class="hd' + (cls ? ' ' + cls : '') + '">' + head + '</div>' + DAYS.map(d => cell(d)).join('');
    let h = c7('', d => '<div class="lbl' + (opts.hl === d ? ' hl' : '') + '">' + d + '</div>');
    cols.forEach((c, i) => {
      const cls = opts.fresh === i ? 'new' : '';
      h += c7('', () => '<div class="k ' + cls + '">' + xkey(col(c.key).hex) + '</div>', cls);
      h += c7(c.name, d => tile(c.type, (rows && rows[d] ? rows[d][i] : 0) || 0, cls), cls);
    });
    return h;
  };

  const EXAMPLES = [
    { id:'once', title:'Two bottles, once a day',
      who:'Your loved one takes 2 bottles every morning and likes a clean, all-white look.',
      cols:[{name:'Morning', type:'day', key:'jade-white'}],
      rows:{WED:[1], THU:[1]},
      how:'Both bottles start on today\'s tile. After taking one, move it down to tomorrow\'s tile. In the picture, one is done and one is still to go.',
      note:'Same size as the Standard board. Pick the Kit if the routine might grow later.' },
    { id:'am-pm', title:'Morning and bedtime',
      who:'Your dad takes 2 bottles at breakfast and 1 at bedtime. His favorite color is blue.',
      cols:[{name:'Morning', type:'day', key:'cobalt-blue'}, {name:'Night', type:'night', key:'cobalt-blue'}],
      rows:{WED:[0, 1], THU:[2, 0]},
      how:'Morning bottles move down to tomorrow\'s white tile after breakfast. The bedtime bottle stays in the blue column and moves down to tomorrow each night.',
      note:'Same size as the Wide board.' },
    { id:'three-plus-night', title:'2 bottles 3 times a day, plus 1 at night',
      who:'Your mom takes 2 bottles at breakfast, lunch and dinner, and 1 more at bedtime. Her favorite color is purple.',
      cols:[{name:'Morning', type:'day', key:'purple'}, {name:'Midday', type:'day', key:'purple'}, {name:'Evening', type:'day', key:'purple'}, {name:'Night', type:'night', key:'purple'}],
      rows:{WED:[0, 2, 0, 1]},
      how:'The 2 daytime bottles move one tile over after each time: Morning to Midday, then Midday to Evening. After dinner they go to tomorrow\'s Morning tile. The bedtime bottle just moves down to tomorrow each night. The picture shows Wednesday after breakfast.',
      note:'Kit plus 2 day sets and 1 night set.' },
    { id:'four-morning', title:'Four bottles every morning',
      who:'Your uncle takes 4 bottles each morning, all at once. He likes red.',
      cols:[{name:'Morning', type:'day', key:'red'}, {name:'Morning', type:'day', key:'red'}],
      rows:{WED:[2, 1], THU:[0, 1]},
      how:'Two tiles side by side make one wider morning row with room for 4 bottles. Move each bottle down to tomorrow after taking it.',
      note:'Same size as the Wide board.' },
    { id:'six-morning', title:'Lots of bottles, mostly mornings',
      who:'Your grandmother takes 6 bottles each morning, vitamins included. She loves pink.',
      cols:[{name:'Morning', type:'day', key:'pink'}, {name:'Morning', type:'day', key:'pink'}, {name:'Morning', type:'day', key:'pink'}],
      rows:{WED:[2, 2, 1], THU:[0, 0, 1]},
      how:'Three tiles side by side give each morning room for 6 bottles. Move each one down to tomorrow after taking it.',
      note:'About a 13-inch square.' },
    { id:'two-people', title:'Two people, one counter',
      who:'Your parents each take 2 bottles in the morning and share a counter. Mom likes purple and Dad likes turquoise.',
      cols:[{name:'Mom', type:'day', key:'purple'}, {name:'Dad', type:'day', key:'turquoise'}],
      rows:{WED:[2, 1], THU:[0, 1]},
      how:'Each person gets their own column, and the key color shows whose is whose. Each bottle moves down to tomorrow after it\'s taken.',
      note:'Same size as the Wide board.' },
    { id:'four-times', title:'Different bottles at different times',
      who:'Your aunt takes 1 bottle at breakfast, a different one at lunch, another at dinner and another at bedtime. She likes a calm green.',
      cols:[{name:'Breakfast', type:'day', key:'bambu-green'}, {name:'Lunch', type:'day', key:'bambu-green'}, {name:'Dinner', type:'day', key:'bambu-green'}, {name:'Bedtime', type:'night', key:'bambu-green'}],
      rows:{WED:[0, 1, 1, 1], THU:[1, 0, 0, 0]},
      how:'When a bottle is only taken at one time of day, it stays in that column and moves down to tomorrow after that time. The picture shows Wednesday after breakfast.',
      note:'Kit plus 2 day sets and 1 night set.' },
    { id:'add-night', title:'Already have a Kit? Add a bedtime column',
      who:'You have a Standard Kit and a new bedtime bottle was just added to the routine.',
      cols:[{name:'Morning', type:'day', key:'jade-white'}, {name:'Night', type:'night', key:'jade-white'}],
      rows:{WED:[1, 1], THU:[1, 0]},
      addOnly:true,
      how:'Add a blue night set beside your Kit. The bedtime bottle moves down to tomorrow each night.',
      note:'Night set only. Same size as the Wide board once added.' }
  ];

  const exPrice = e => e.addOnly ? SET * (e.cols.length - 1) : KIT + SET * (e.cols.length - 1);
  const exWhat = e => {
    const n = t => e.cols.slice(1).filter(c => c.type === t).length;
    const pl = (k, w) => k ? k + ' ' + w + ' set' + (k > 1 ? 's' : '') : '';
    const sets = [pl(n('day'), 'day'), pl(n('night'), 'night')].filter(Boolean).join(' and ');
    return e.addOnly ? sets.charAt(0).toUpperCase() + sets.slice(1) + ' only' : 'Standard Kit' + (sets ? ' + ' + sets : '');
  };
  const grid = $('ex-grid');
  if (grid) grid.innerHTML = EXAMPLES.map(e =>
    '<article class="ex" id="ex-' + e.id + '">' +
      '<h3>' + e.title + '</h3>' +
      '<p class="who">' + e.who + '</p>' +
      '<div class="gridwrap"><div class="kgrid ex-k" aria-hidden="true">' + layout(e.cols, e.rows, {hl:'WED'}) + '</div></div>' +
      '<p>' + e.how + '</p>' +
      '<p class="facts"><strong>' + exWhat(e) + ':</strong> ' + money(exPrice(e)) + ' plus shipping · ' + sizeTxt(e.cols.length) + ' (' + mmW(e.cols.length) + ' × 322 mm)</p>' +
      '<p class="hint">' + e.note + ' Keys: ' + [...new Set(e.cols.map(c => col(c.key).name.toLowerCase()))].join(' and ') + '.</p>' +
      '<button type="button" class="btn ghost" data-ex="' + e.id + '">Build this Kit</button>' +
    '</article>').join('');
  const exDet = document.querySelector('details.examples');
  if (exDet) exDet.addEventListener('toggle', () => { if (exDet.open) track('kit-examples-open', 'Opened Kit examples'); });

  // ----- Builder -----
  const state = {mode:'kit', base:'jade-white', extras:[]};
  const chips = sel => COLORS.map(c =>
    '<button type="button" class="key" role="radio" aria-checked="' + (c.id === sel) + '" data-key="' + c.id + '"><i style="background:' + c.hex + '"></i>' + c.name + '</button>').join('');
  const setName = t => t === 'day' ? 'Day tile set (white)' : 'Night tile set (blue)';
  let fresh = -1;

  const open = () => {
    const sec = $('build'); if (!sec || !sec.hidden) return;
    sec.hidden = false; track('kit-builder-open', 'Opened Kit builder');
  };
  document.querySelectorAll('[data-open-build], a[href="#build"]').forEach(a => a.addEventListener('click', open));
  if (location.hash === '#build') open();
  window.addEventListener('hashchange', () => { if (location.hash === '#build') { open(); $('build').scrollIntoView(); } });

  const builderCols = () => {
    const kit = state.mode === 'kit';
    const c = kit ? [{name:'Kit', type:'day', key:state.base}] : [];
    state.extras.forEach((x, i) => c.push({name:'Set ' + (i + 1), type:x.type, key:x.key}));
    return c;
  };
  const price = () => (state.mode === 'kit' ? KIT : 0) + SET * state.extras.length;
  const describe = () => {
    const n = t => state.extras.filter(x => x.type === t).length;
    const pl = (k, one, many) => k ? k + ' ' + (k > 1 ? many : one) : '';
    const parts = [pl(n('day'), 'white day tile set', 'white day tile sets'), pl(n('night'), 'blue night tile set', 'blue night tile sets')].filter(Boolean);
    let t = state.mode === 'kit' ? 'Standard Kit with ' + col(state.base).name.toLowerCase() + ' keys' : 'Tile sets only (no Kit)';
    if (parts.length) {
      t += (state.mode === 'kit' ? ', plus ' : ': ') + parts.join(' and ');
      t += ' (' + state.extras.map((x, i) => (i + 1) + '. ' + (x.type === 'day' ? 'white' : 'blue') + ' tiles, ' + col(x.key).name.toLowerCase() + ' keys').join('; ') + ')';
    } else if (state.mode === 'extras') return t + ': nothing added yet.';
    const cols = builderCols().length;
    t += '. ' + money(price()) + ' plus shipping';
    if (state.mode === 'kit') t += ', about ' + sizeTxt(cols);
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
    const cols = builderCols();
    $('stack').innerHTML = cols.length ? layout(cols, null, {fresh: fresh >= 0 ? fresh + (kit ? 1 : 0) : -1}) : '<p class="empty">Add a tile set to see it here.</p>';
    if (fresh >= 0) { const w = $('stack').parentElement; w.scrollLeft = w.scrollWidth; }
    fresh = -1;
    $('b-price').textContent = money(price());
    // Size: a Kit's full layout; for sets only, the width they add.
    if (kit) {
      $('b-size').textContent = sizeTxt(cols.length);
      $('b-mm').innerHTML = mmW(cols.length) + ' × 322 mm · <a href="#kit-size">sizes</a>';
    } else {
      const add = 96 * state.extras.length;
      $('b-size').textContent = add ? 'Adds ' + inch(add) + ' in' : '—';
      $('b-mm').innerHTML = (add ? 'to your Kit\'s width (' + add + ' mm) · ' : '') + '<a href="#kit-size">sizes</a>';
    }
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
    state.extras.push({type, key: state.mode === 'kit' ? state.base : 'jade-white'});
    fresh = state.extras.length - 1;
    render(); track('kit-add-' + type + '-set' + (state.mode === 'extras' ? '-no-kit' : ''), 'Builder added a ' + type + ' set');
  };
  $('add-day').addEventListener('click', () => add('day'));
  $('add-night').addEventListener('click', () => add('night'));

  // "Build this Kit" on an example loads it into the builder.
  if (grid) grid.addEventListener('click', e => {
    const b = e.target.closest('[data-ex]'); if (!b) return;
    const ex = EXAMPLES.find(x => x.id === b.dataset.ex);
    state.mode = ex.addOnly ? 'extras' : 'kit';
    state.base = ex.cols[0].key;
    state.extras = ex.cols.slice(1).map(c => ({type:c.type, key:c.key}));
    open(); render();
    track('kit-example-build/' + ex.id, 'Built an example Kit');
    $('build').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  });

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
