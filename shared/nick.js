const KEY = 'lc-nick';
export function getNick() {
  try { return localStorage.getItem(KEY) || JSON.parse(localStorage.getItem('kit-me') || 'null')?.name || ''; } catch { return ''; }
}
export function setNick(name) {
  try { if (name) localStorage.setItem(KEY, String(name).slice(0, 20)); } catch { /* storage unavailable */ }
}
