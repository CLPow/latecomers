export default {
  id: 'tw-goldhill', accent: '#6fa39a',
  who: {
    meiyun: { hair: 'long', hairC: '#17110e', coat: '#8a3f46', bg: '#2c4040', skin: '#ecc3a0', lip: '#b0524a' },
    chen: { hair: 'slick', hairC: '#1c1613', coat: '#4a5a4a', bg: '#2a3a30', skin: '#d9a57c', age: 1, collar: '<path d="M46 96l15 10 15-10-3 26H49Z" fill="#e6ddc8"/>' },
    atu: { hair: 'grey', hairC: '#d9d4c8', hat: 'towel', coat: '#5a5a4c', bg: '#2f3a38', skin: '#b87f58', age: 1, beard: 'mustache' },
    chihming: { hair: 'short', hairC: '#1c1613', coat: '#3a4a62', bg: '#26343c', skin: '#e2b08c', glasses: 1, collar: '<path d="M46 96l15 10 15-10-3 26H49Z" fill="#f0ead8"/>' },
    lihua: { hair: 'bob', hairC: '#120d0b', coat: '#c98a3c', bg: '#3a3624', skin: '#edc6a4', lip: '#c02a30', extra: '<g fill="#fff3d8"><circle cx="38" cy="72" r="3.500"/><circle cx="84" cy="72" r="3.500"/></g>' },
    apin: { hair: 'short', hairC: '#1c1613', hat: 'flat', hatC: '#3f6a72', coat: '#6d7a5a', bg: '#2a3a30', skin: '#c48c62' },
    ashui: { hair: 'bun', hairC: '#a8a294', coat: '#3f5a5a', bg: '#3a3020', skin: '#d9a884', age: 1, extra: '<path d="M44 98l17 10 17-10 4 24H40Z" fill="#7a4632"/>' },
    fusheng: { hair: 'grey', hairC: '#d9d4c8', coat: '#4a4236', bg: '#1f2a2c', skin: '#c08a62', age: 1, beard: 'full' },
  },
  places: ['tea', 'lin', 'steps', 'temple', 'inn', 'school', 'under'],
  clues: { C01: 'shoes', C02: 'phone', C03: 'floor', C04: 'letter', C05: 'payphone', C06: 'hammer', C07: 'slip', C08: 'envelope', C09: 'tab', C10: 'tape', C11: 'door', C12: 'map', C13: 'ivy', C14: 'burned', C15: 'book', C16: 'names', C17: 'shovel', C18: 'cups', C19: 'handset', C20: 'money' },
  cover: ({ svg, CSS, rep }) => svg(300, 400, `${CSS}<defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#0c181c"/><stop offset="1" stop-color="#2f5a5c"/></linearGradient><radialGradient id="l"><stop offset="0" stop-color="#ff9d5c" stop-opacity=".8"/><stop offset="1" stop-color="#ff9d5c" stop-opacity="0"/></radialGradient></defs><rect width="300" height="400" fill="url(#s)"/><path d="M0 230L70 130L120 180L190 70L300 190V400H0Z" fill="#12262b"/>${rep(16, (i) => `<path d="M${64 + i * 4} ${392 - i * 17}h${172 - i * 8}v-12H${64 + i * 4}Z" fill="${i % 2 ? '#5c726e' : '#728a85'}"/>`)}${[[18, 250, 60], [226, 216, 66], [150, 108, 42]].map(([a, b, w]) => `<path d="M${a - 8} ${b}l${w / 2 + 8}-24 ${w / 2 + 8} 24Z" fill="#081012"/><rect x="${a}" y="${b}" width="${w}" height="80" fill="#14262a"/><rect class="l" x="${a + 10}" y="${b + 16}" width="16" height="20" fill="#ffc76a"/>`).join('')}<g class="l"><circle cx="112" cy="196" r="60" fill="url(#l)"/><path d="M98 184q14-12 28 0v28q-14 12-28 0Z" fill="#e0502f"/></g><g class="f">${rep(34, (i) => `<path d="M${(i * 53) % 310} -40l-5 34" style="animation:ra ${(0.6 + (i % 5) * 0.08).toFixed(2)}s linear -${((i * 0.17) % 2).toFixed(2)}s infinite"/>`)}</g><g transform="translate(150 346)"><path d="M-46 6q0-16 9-18q5 8 16 10t12 12Z" fill="#8a5a32"/><path d="M6 6q0-16 9-18q5 8 16 10t12 12Z" fill="#a06c3e"/><path d="M-48 6H-6V11H-48ZM4 6H46V11H4Z" fill="#f0e8da"/></g>`),
};
