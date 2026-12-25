try {
  for (const k of Object.keys(localStorage).filter((x) => x.startsWith('pp-'))) {
    const to = 'lc-' + k.slice(3);
    if (localStorage.getItem(to) === null) localStorage.setItem(to, localStorage.getItem(k));
    localStorage.removeItem(k);
  }
} catch { /* storage unavailable */ }
