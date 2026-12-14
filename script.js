{
  // On scootchkit.com (or github.io) the form sends sign-ups to the business inbox through FormSubmit.
  // Anywhere else (like a preview) it only shows a message and sends nothing.
  const form = document.getElementById('signup-form');
  const email = document.getElementById('signup-email');
  const msg = document.getElementById('signup-msg');
  const live = /(^|\.)(scootchkit\.com|github\.io)$/.test(location.hostname);
  const next = document.getElementById('signup-next');
  if (live && next) next.value = new URL('thanks.html', location.href).href;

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

  form.addEventListener('submit', e => {
    const chosen = form.querySelector('input[name="interest"]:checked');
    if (!chosen) { e.preventDefault(); msg.textContent = 'Please pick which Scootch interests you.'; form.querySelector('input[name="interest"]').focus(); return; }
    const ok = email.value.trim() && email.checkValidity();
    if (!ok) { e.preventDefault(); msg.textContent = 'Please enter a valid email address.'; email.focus(); return; }
    if (!live) {
      e.preventDefault();
      msg.textContent = 'Thanks! (Preview only: nothing was sent.)';
      form.reset();
      document.querySelectorAll('.card').forEach(c => c.classList.remove('picked'));
    }
  });
}

{
  // Kit builder: an interest preview. Choices go into the waitlist email and to GoatCounter as events.
  const COLORS = [
    {id:'jade-white', name:'Jade White', hex:'#f6f6f2'},
    {id:'black', name:'Black', hex:'#1c1c1c'},
    {id:'red', name:'Red', hex:'#c8262f'},
    {id:'blue', name:'Blue', hex:'#0a2989'},
    {id:'sunflower-yellow', name:'Sunflower Yellow', hex:'#fec600'}
  ];
  const MAX = 10, DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  const state = {mode:'kit', base:'jade-white', extras:[]};
  const $ = id => document.getElementById(id);
  const col = id => COLORS.find(c => c.id === id);
  const sun = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.5" fill="#e0a100"/><g stroke="#e0a100" stroke-width="2" stroke-linecap="round"><path d="M10 1v2.5M10 16.5V19M1 10h2.5M16.5 10H19M3.6 3.6l1.8 1.8M14.6 14.6l1.8 1.8M3.6 16.4l1.8-1.8M14.6 5.4l1.8-1.8"/></g></svg>';
  const moon = '<svg viewBox="0 0 20 20"><path d="M13.5 2.5a7.5 7.5 0 1 0 4 12.6A6.5 6.5 0 0 1 13.5 2.5z" fill="#f3eee4"/></svg>';
  const track = (path, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path, title, event:true}); } catch (e) {} };
  const chips = (sel, small) => COLORS.map(c =>
    '<button type="button" class="key" role="radio" aria-checked="' + (c.id === sel) + '" data-key="' + c.id + '"><i style="background:' + c.hex + '"></i>' + c.name + '</button>').join('');

  const xkey = hex => '<svg viewBox="0 0 24 24"><path d="M5 3l7 6 7-6 2 2-6 7 6 7-2 2-7-6-7 6-2-2 6-7-6-7z" fill="' + hex + '" stroke="#1e3a2a" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  let fresh = -1;

  const describe = () => {
    const n = t => state.extras.filter(x => x.type === t).length;
    const pl = (k, one, many) => k ? k + ' ' + (k > 1 ? many : one) : '';
    const parts = [pl(n('day'), 'set of 7 day tiles', 'sets of 7 day tiles'), pl(n('night'), 'set of 7 night tiles', 'sets of 7 night tiles')].filter(Boolean);
    let t = state.mode === 'kit' ? 'Starter Kit with ' + col(state.base).name + ' keys' : 'Extra tiles only (no Kit)';
    if (parts.length) {
      t += (state.mode === 'kit' ? ', plus ' : ': ') + parts.join(' and ');
      t += ' (' + state.extras.map((x, i) => (i + 1) + '. ' + (x.type === 'day' ? 'Day' : 'Night') + ' set, ' + col(x.key).name + ' keys').join('; ') + ')';
    } else if (state.mode === 'extras') t += ': nothing added yet';
    return t + '.';
  };

  const render = () => {
    document.querySelectorAll('.mode').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === state.mode));
    $('base-wrap').hidden = state.mode !== 'kit';
    $('base-keys').innerHTML = chips(state.base);
    $('extras').innerHTML = state.extras.map((x, i) =>
      '<li data-i="' + i + '"><div class="top"><strong>' + (i + 1) + '. ' + (x.type === 'day' ? 'Set of 7 day tiles' : 'Set of 7 night tiles') + '</strong>' +
      '<button type="button" class="rm" data-rm="' + i + '">Remove</button></div>' +
      '<span class="hint">Key color</span><div class="keys small" role="radiogroup">' + chips(x.key) + '</div></li>').join('');
    // Columns: day labels, then (Kit) key + starter tiles, then key + tiles for each set.
    const col7 = (head, cell, cls) => '<div class="hd' + (cls ? ' ' + cls : '') + '">' + head + '</div>' + DAYS.map(d => cell(d).replace('class="', 'class="' + (cls ? cls + ' ' : ''))).join('');
    let h = col7('', d => '<div class="lbl' + (state.mode === 'kit' ? '' : ' ghost') + '">' + d + '</div>');
    if (state.mode === 'kit') {
      h += col7('', () => '<div class="k">' + xkey(col(state.base).hex) + '</div>');
      h += col7('Kit', () => '<div class="t"></div>');
    }
    state.extras.forEach((x, i) => {
      const cls = i === fresh ? 'new' : '';
      h += col7('', () => '<div class="k">' + xkey(col(x.key).hex) + '</div>', cls);
      h += col7((x.type === 'day' ? 'Day set ' : 'Night set ') + (i + 1), () => '<div class="t ' + x.type + '">' + (x.type === 'day' ? sun : moon) + '</div>', cls);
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
    const li = e.target.closest('li'); if (!li) return;
    const x = state.extras[+li.dataset.i];
    const k = e.target.closest('[data-key]'); if (!k) return;
    x.key = k.dataset.key;
    render();
  });
  const add = type => {
    if (state.extras.length >= MAX) return;
    state.extras.push({type, key: state.mode === 'kit' ? state.base : 'jade-white'});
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
    document.getElementById('notify').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    setTimeout(() => document.getElementById('signup-email').focus({preventScroll:true}), 400);
  });

  // Count the final build once per sign-up, so demand can be read from completed waitlist entries.
  document.getElementById('signup-form').addEventListener('submit', () => {
    const c = document.querySelector('input[name="interest"]:checked');
    if (!c || (c.dataset.choice !== 'kit' && c.dataset.choice !== 'extras')) $('kit-build').value = '';
    const em = document.getElementById('signup-email');
    if (!em.value.trim() || !em.checkValidity()) return;
    if ($('kit-build').value) track('waitlist-build/' + (state.mode === 'kit' ? state.base : 'no-kit') + '/' + counts(), 'Waitlist sign-up with a build');
  });
  render();
}
