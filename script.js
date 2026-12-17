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
