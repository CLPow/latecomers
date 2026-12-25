export const RELAY_URL = 'https://latecomers-relay.landlords.workers.dev';
const override = (() => {
  try {
    const q = new URLSearchParams(window.location.search).get('relay');
    if (!/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return null;
    if (q) sessionStorage.setItem('lc-relay', q);
    return q || sessionStorage.getItem('lc-relay');
  } catch { return null; }
})();
export const RELAY_BASE = override || RELAY_URL;
