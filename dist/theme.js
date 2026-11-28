(() => {
  const key = `rewear:${new URL('.',location.href).pathname}:theme`;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try {
    preference = localStorage.getItem(key);
  } catch {
    // The theme still works when the browser blocks storage.
  }

  function apply() {
    const theme = preference === 'light' || preference === 'dark' ? preference : system.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#201722' : '#f8f7f2';
    document.querySelectorAll('button[data-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    });
  }

  apply();
  system.addEventListener('change',apply);
  document.addEventListener('DOMContentLoaded',apply,{once:true});
  document.addEventListener('click',event=>{
    const button = event.target.closest('button[data-theme-choice]');
    if (!button) return;
    preference = button.dataset.themeChoice;
    try {
      localStorage.setItem(key,preference);
    } catch {
      // Apply the choice for the current visit.
    }
    apply();
  });
})();
