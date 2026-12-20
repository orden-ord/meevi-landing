// Meevi icon set: one custom two-tone family drawn on a 32px grid.
// Main strokes inherit currentColor; `.ic-accent` shapes take the local --ico-accent tint.
const paths = {
  arrow: '<path d="M5 16h20M17.5 7.5 26 16l-8.5 8.5"/>',
  arrowDown: '<path d="M16 5v21M7.5 18.5 16 27l8.5-8.5"/>',
  check: '<path d="M6.5 17.2 13 23.5 25.8 8.8"/>',
  plus: '<path d="M16 6.5v19M6.5 16h19"/>',
  menu: '<path d="M5 9.5h22M5 16h15M5 22.5h20"/>',
  close: '<path d="M7.5 7.5l17 17M24.5 7.5l-17 17"/>',
  clock:
    '<path d="M27.5 15.2c0 6-4.8 10.8-10.9 10.8-1.8 0-3.6-.4-5.1-1.2L5 27.5l1.9-5.4A10.6 10.6 0 0 1 5.2 15.2C5.2 9.2 10 4.4 16.1 4.4s11.4 4.8 11.4 10.8Z"/><path d="M16.1 9.4v6l4.2 2.4"/><circle cx="16.1" cy="15.4" r="1.5" class="ic-fill"/>',
  calendar:
    '<rect x="4.5" y="6.5" width="23" height="21" rx="5.5"/><path d="M10.5 3.5v6M21.5 3.5v6M4.5 12.5h23"/><rect x="9.8" y="16.5" width="5.2" height="5.2" rx="1.6" class="ic-accent"/><path d="M18.4 19.1h4.6"/>',
  megaphone:
    '<path d="M5 13.2v4.6a2.6 2.6 0 0 0 2.6 2.6h3.6l9 5.2V5.4l-9 5.2H7.6A2.6 2.6 0 0 0 5 13.2Z" class="ic-accent"/><path d="M9.4 21l2 7h4.4l-1.8-6"/><path d="M24 11.8c1.8 2.4 1.8 5.8 0 8.2"/><path d="M27.3 8.8c2.9 3.7 2.9 9.4 0 13.1"/>',
  chart:
    '<path d="M5 26.5V5M5 26.5h22"/><rect x="8.8" y="17" width="4.6" height="7" rx="2"/><rect x="15.8" y="10" width="4.6" height="14" rx="2" class="ic-accent"/><rect x="22.8" y="14" width="4.6" height="10" rx="2"/>',
  shield:
    '<path d="M16 3.5 26 7.2v8.2c0 6.2-4.1 10.6-10 12.9-5.9-2.3-10-6.7-10-12.9V7.2L16 3.5Z"/><path d="M11.3 15.8l3.4 3.4 6.2-6.6"/><circle cx="23.7" cy="8.3" r="2.4" class="ic-accent"/>',
  handoff:
    '<path d="M4.5 9.5A4.5 4.5 0 0 1 9 5h5.5A4.5 4.5 0 0 1 19 9.5v.8a4.5 4.5 0 0 1-4.5 4.5H10l-3.5 2.7v-3A4.5 4.5 0 0 1 4.5 10.3v-.8Z"/><circle cx="9.2" cy="9.9" r="1.2" class="ic-fill"/><circle cx="13" cy="9.9" r="1.2" class="ic-fill"/><path d="M13 20.7a4.5 4.5 0 0 1 4.5-4.5h5A4.5 4.5 0 0 1 27 20.7v.8a4.5 4.5 0 0 1-1.8 3.6v2.7l-3.7-2.8h-4A4.5 4.5 0 0 1 13 21.5v-.8Z" class="ic-accent"/><circle cx="19" cy="20.8" r="1.2" class="ic-fill"/><circle cx="22.8" cy="20.8" r="1.2" class="ic-fill"/>',
  pin: '<path d="M16 29s9-7.7 9-15.2A9 9 0 1 0 7 13.8C7 21.3 16 29 16 29Z"/><circle cx="16" cy="13.8" r="3.1" class="ic-accent"/>',
  mail: '<rect x="3.5" y="7" width="25" height="18" rx="5.5"/><path d="M5.8 10.6 16 18l10.2-7.4"/><circle cx="24.8" cy="10.2" r="2.3" class="ic-accent"/>',
  send: '<path d="M28.5 4 3.8 13.9l8.9 3.9 3.9 8.8L28.5 4Z"/><path d="M12.7 17.8 28.5 4"/><path d="M12.7 17.8 16.6 26.6 19.8 19.2" class="ic-accent"/>',
  telegram:
    '<path d="M27.8 5.2 3.6 14.5l8.3 3.2 3.2 8.2 4.4-5 5.6 4.2 2.7-19.9Z"/><path d="M11.9 17.7 27.8 5.2l-8.3 15.7"/>',
  doc: '<path d="M8 4h9.5l7 7v17H8V4Z"/><path d="M17.5 4v7h7" class="ic-accent"/><path d="M12.2 17h7.6M12.2 21.5h5.4"/>',
  spark:
    '<path d="M14.5 3.5c1 6.8 4.5 10.3 11.3 11.3-6.8 1-10.3 4.5-11.3 11.3-1-6.8-4.5-10.3-11.3-11.3 6.8-1 10.3-4.5 11.3-11.3Z" class="ic-accent"/><path d="M25.2 21.8c.4 2.3 1.5 3.4 3.8 3.8-2.3.4-3.4 1.5-3.8 3.8-.4-2.3-1.5-3.4-3.8-3.8 2.3-.4 3.4-1.5 3.8-3.8Z" class="ic-fill"/>',
  chat: '<path d="M28 14.8c0 6.2-5.2 11.2-11.6 11.2-1.7 0-3.3-.3-4.8-1L5 28l1.8-5.1A11 11 0 0 1 4.8 14.8C4.8 8.6 10 3.6 16.4 3.6S28 8.6 28 14.8Z"/><circle cx="11.6" cy="15" r="1.5" class="ic-fill"/><circle cx="16.4" cy="15" r="1.5" class="ic-fill"/><circle cx="21.2" cy="15" r="1.5" class="ic-fill"/>',
  bolt: '<path d="M18.2 2.8 6.4 18.2h7.1l-1.4 11 12.3-16.1h-7.2l1-10.3Z" class="ic-accent"/>',
  user: '<circle cx="16" cy="10.5" r="5" class="ic-accent"/><path d="M5.5 27c1-5.2 4.8-8.2 10.5-8.2S25.5 21.8 26.5 27"/>',
  building: '<path d="M5 27.5h22M8 27.5V6.5l10-3v24M18 11.5h7v16M12.5 11h1.5M12.5 15.5h1.5M12.5 20h1.5" />',
  database: '<ellipse cx="16" cy="7.5" rx="9.5" ry="4"/><path d="M6.5 7.5v8c0 2.2 4.3 4 9.5 4s9.5-1.8 9.5-4v-8M6.5 15.5v8c0 2.2 4.3 4 9.5 4s9.5-1.8 9.5-4v-8"/>',
};

export function icon(name, cls = '') {
  const body = paths[name] || paths.spark;
  return `<svg class="icon icon--${name}${cls ? ' ' + cls : ''}" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

// Brand mark: a friendly chat bubble with two "eyes" on a sun-yellow tile.
export function mark(cls = '') {
  return `<svg class="brand-mark${cls ? ' ' + cls : ''}" width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
  <rect width="40" height="40" rx="13" fill="#FFDD57"/>
  <path d="M10.5 17.2c0-5 3.7-8.7 8.6-8.7h2.4c4.9 0 8.5 3.6 8.5 8.6v2.1c0 4.9-3.7 8.6-8.5 8.6h-3.2l-5 3.6c-.9.7-2.2 0-2.2-1.2v-3.4c-.4-1.3-.6-2.7-.6-4.1v-5.5Z" fill="#1F47F5"/>
  <circle cx="16.6" cy="18.8" r="1.9" fill="#fff"/>
  <circle cx="23.6" cy="18.8" r="1.9" fill="#fff"/>
  <circle cx="30.7" cy="10.2" r="4.3" fill="#FF6B3D" stroke="#FFDD57" stroke-width="2"/>
</svg>`;
}
