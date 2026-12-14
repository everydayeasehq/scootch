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
  const state = {base:'jade-white', extras:[]};
  const $ = id => document.getElementById(id);
  const col = id => COLORS.find(c => c.id === id);
  const sun = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.5" fill="#e0a100"/><g stroke="#e0a100" stroke-width="2" stroke-linecap="round"><path d="M10 1v2.5M10 16.5V19M1 10h2.5M16.5 10H19M3.6 3.6l1.8 1.8M14.6 14.6l1.8 1.8M3.6 16.4l1.8-1.8M14.6 5.4l1.8-1.8"/></g></svg>';
  const moon = '<svg viewBox="0 0 20 20"><path d="M13.5 2.5a7.5 7.5 0 1 0 4 12.6A6.5 6.5 0 0 1 13.5 2.5z" fill="#f3eee4"/></svg>';
  const track = (path, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({path, title, event:true}); } catch (e) {} };

  const keyButtons = (sel, onPick, small) =>
    '<div class="keys' + (small ? ' small' : '') + '" role="radiogroup">' + COLORS.map(c =>
      '<button type="button" class="key" role="radio" aria-checked="' + (c.id === sel) + '" data-key="' + c.id + '"><i style="background:' + c.hex + '"></i>' + c.name + '</button>').join('') + '</div>';

  const describe = () => {
    const d = state.extras.filter(x => x.type === 'day').length, n = state.extras.length - d;
    let t = 'Starter Kit with ' + col(state.base).name + ' keys';
    if (state.extras.length) {
      t += ', plus ' + [d ? d + ' extra day tile' + (d > 1 ? 's' : '') : '', n ? n + ' night tile' + (n > 1 ? 's' : '') : ''].filter(Boolean).join(' and ');
      t += ' (' + state.extras.map((x, i) => (x.type === 'day' ? 'Day' : 'Night') + ' ' + (i + 1) + ': ' + col(x.key).name).join('; ') + ')';
    }
    return t + '.';
  };

  const render = () => {
    $('base-keys').innerHTML = keyButtons(state.base, null, false).replace(/^<div[^>]*>|<\/div>$/g, '');
    $('extras').innerHTML = state.extras.map((x, i) =>
      '<li data-i="' + i + '"><div class="top"><strong>' + (x.type === 'day' ? 'Extra day tile' : 'Night tile') + ' ' + (i + 1) + '</strong>' +
      '<button type="button" class="rm" data-rm="' + i + '">Remove</button></div>' +
      '<span class="hint">Key color</span>' + keyButtons(x.key, null, true) + '</li>').join('');
    $('stack').innerHTML = DAYS.map(d => '<div class="tile">' + d + '<span class="dot" style="background:' + col(state.base).hex + '"></span></div>').join('') +
      state.extras.map(x => '<div class="tile ' + x.type + '">' + (x.type === 'day' ? sun + 'Day' : moon + 'Night') + '<span class="dot" style="background:' + col(x.key).hex + '"></span></div>').join('');
    $('extra-count').textContent = state.extras.length + ' of ' + MAX;
    $('add-day').disabled = $('add-night').disabled = state.extras.length >= MAX;
    $('summary').textContent = describe();
  };

  $('base-keys').addEventListener('click', e => {
    const b = e.target.closest('[data-key]'); if (!b) return;
    state.base = b.dataset.key; render(); track('kit-base-key-' + state.base, 'Kit key color: ' + col(state.base).name);
  });
  $('extras').addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { state.extras.splice(+rm.dataset.rm, 1); render(); return; }
    const b = e.target.closest('[data-key]'); if (!b) return;
    const i = +b.closest('li').dataset.i; state.extras[i].key = b.dataset.key; render();
  });
  const add = type => {
    if (state.extras.length >= MAX) return;
    state.extras.push({type, key: state.base}); render(); track('kit-add-' + type, 'Kit added ' + type + ' tile');
  };
  $('add-day').addEventListener('click', () => add('day'));
  $('add-night').addEventListener('click', () => add('night'));

  $('build-join').addEventListener('click', () => {
    $('kit-build').value = describe();
    const r = document.querySelector('input[name="interest"][data-choice="kit"]');
    if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
    const d = state.extras.filter(x => x.type === 'day').length;
    track('kit-build-join/' + state.base + '/day-' + d + '/night-' + (state.extras.length - d), 'Kit build sent to waitlist');
    document.getElementById('notify').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    setTimeout(() => document.getElementById('signup-email').focus({preventScroll:true}), 400);
  });

  // Count the final build once per sign-up, so demand can be read from completed waitlist entries.
  document.getElementById('signup-form').addEventListener('submit', e => {
    const kit = document.querySelector('input[name="interest"][data-choice="kit"]');
    if (!kit || !kit.checked) $('kit-build').value = '';
    const em = document.getElementById('signup-email');
    if (!em.value.trim() || !em.checkValidity()) return;
    if ($('kit-build').value) track('waitlist-kit-build/' + state.base + '/extras-' + state.extras.length, 'Waitlist sign-up with a Kit build');
  });
  render();
}
