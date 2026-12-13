// Apply the saved theme before first paint so the page does not flash.
try {
  document.documentElement.dataset.theme =
    localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch {}
