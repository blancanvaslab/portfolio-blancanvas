const form = document.getElementById('login'), error = document.getElementById('error'), button = form.querySelector('button');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const given = Object.fromEntries(new FormData(form));
  if (!given.username || !given.password || !given.passcode) { error.textContent = 'Isi username, password, dan passcode.'; return; }
  button.disabled = true;
  error.textContent = '';
  try {
    const res = await fetch('/api/admin?r=login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin': '1' }, body: JSON.stringify(given) });
    if (res.ok) { location.reload(); return; }
    error.textContent = (await res.json().catch(() => ({}))).error || 'Login gagal.';
    form.password.value = form.passcode.value = '';
    form.password.focus();
  } catch {
    error.textContent = 'Server tidak bisa dihubungi.';
  }
  button.disabled = false;
});
