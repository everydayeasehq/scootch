{
  // On scootchkit.com the form sends sign-ups to the business inbox through FormSubmit.
  // Anywhere else (like the review preview) it only shows a message and sends nothing.
  const form = document.getElementById('signup-form');
  const email = document.getElementById('signup-email');
  const msg = document.getElementById('signup-msg');
  const live = /(^|\.)(scootchkit\.com|github\.io)$/.test(location.hostname);
  const next = document.getElementById('signup-next');
  if (live && next) next.value = new URL('thanks.html', location.href).href;
  form.addEventListener('submit', e => {
    const ok = email.value.trim() && email.checkValidity();
    if (!ok) { e.preventDefault(); msg.textContent = 'Please enter a valid email address.'; email.focus(); return; }
    if (!live) {
      e.preventDefault();
      msg.textContent = 'Thanks! (Preview only: nothing was sent.)';
      form.reset();
    }
  });
}
