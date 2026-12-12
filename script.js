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
