/* Apply the saved theme before React renders, avoiding a light-theme flash. */
try {
  const theme = localStorage.getItem('portfolio-theme');
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#141b16' : '#f6f5ef');
  }
} catch { /* A blocked storage API should not prevent the page from loading. */ }
