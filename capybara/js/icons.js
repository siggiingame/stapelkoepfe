// Gezeichnete Symbole für die Oberfläche, alle im selben Strich wie die Capybaras.

const K = '#3b2317';
const gear = (() => {
  let d = ''; const n = 8;
  for (let i = 0; i < n; i++) for (const [o, r] of [[-0.3, 9.2], [-0.19, 13], [0.19, 13], [0.3, 9.2]]) { const a = (i + o) * Math.PI * 2 / n - Math.PI / 2; d += `${d ? 'L' : 'M'}${(16 + Math.cos(a) * r).toFixed(1)} ${(16 + Math.sin(a) * r).toFixed(1)}`; }
  return d + 'Z';
})();
const petals = Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 0.4 - Math.PI / 2; return `<ellipse cx="${(16 + Math.cos(a) * 6.4).toFixed(1)}" cy="${(12.5 + Math.sin(a) * 6.4).toFixed(1)}" rx="4.7" ry="4.7" fill="#ff8fab"/>`; }).join('');

const ART = {
  insel: '<path d="M2.5 24C6 20.5 10 19 16 19C22 19 26 20.5 29.5 24C26 28 21 29 16 29C11 29 6 28 2.5 24Z" fill="#6fd3f0"/><path d="M6 23C8 19.5 12 18 16 18C20 18 24 19.5 26 23C23 25.5 9 25.5 6 23Z" fill="#ffdf9e"/><path d="M15 20C15.5 16 15 13 13.5 10" stroke-width="5.4"/><path d="M15 20C15.5 16 15 13 13.5 10" stroke="#c98d52" stroke-width="2.6"/><path d="M13.5 10C9 7 5.5 9 4 13C8 11.5 11 12 13.5 10C12 14 14 17 17 18C18 14 17 11.5 13.5 10C18 12 21 11.5 23 8C19 5 16 6 13.5 10C15 6 13 3.5 9.5 3C9 6.5 10.5 9 13.5 10Z" fill="#7ccf5f"/><path d="M23.5 22C20 19.5 20.5 16.5 22.3 16.5C23 16.5 23.5 17.2 23.5 17.2C23.5 17.2 24 16.5 24.7 16.5C26.5 16.5 27 19.5 23.5 22Z" fill="#ff5d7e" stroke-width="1.8"/>',
  karte: '<path d="M3 7.5L11 4.5L21 8L29 5V24.5L21 27.5L11 24L3 27Z" fill="#ffe7b0"/><path d="M11 4.5V24M21 8V27.5" stroke-width="1.8"/><path d="M6 21C9 17 13 20 15.5 16" stroke="#e0503f" stroke-dasharray="2.6 3.4"/><path d="M22.5 12.5l4 4M26.5 12.5l-4 4" stroke="#e0503f"/>',
  rucksack: '<path d="M11 8C11 3.5 21 3.5 21 8"/><path d="M6 15C6 9 10 7 16 7C22 7 26 9 26 15V26C26 28 25 29 23 29H9C7 29 6 28 6 26Z" fill="#ff9436"/><path d="M9.5 19H22.5V29H9.5Z" fill="#ffc46b"/><path d="M6.5 15.5H25.5M16 19v3.5"/>',
  hammer: '<path d="M14 13L18.5 15.5L12 29L7 26.5Z" fill="#c98d52"/><path d="M8 8.5C12 4 18 3 23 5.5L27 7.5L23.5 14.5L19 12.5C16 11 13 11.5 11 13Z" fill="#b9c3d1"/>',
  leute: '<circle cx="11" cy="11" r="6" fill="#ffd23f"/><path d="M2.5 28C2.5 20.5 6 18 11 18C16 18 19.5 20.5 19.5 28Z" fill="#ffd23f"/><circle cx="22" cy="13" r="5" fill="#ff9ec2"/><path d="M16 28C16 21.5 18.5 19.5 22.5 19.5C27 19.5 29.5 22 29.5 28Z" fill="#ff9ec2"/><path d="M8.5 10.5v1M13 10.5v1" stroke-width="2.6"/>',
  smile: '<circle cx="16" cy="16" r="12.5" fill="#ffd23f"/><path d="M11 12.5v2M21 12.5v2" stroke-width="3.2"/><path d="M9.5 18.5C11 24.5 21 24.5 22.5 18.5Z" fill="#a5463a"/>',
  box: '<path d="M4 15H28V26C28 27.7 26.7 29 25 29H7C5.3 29 4 27.7 4 26Z" fill="#8b45ea"/><path d="M3 15C3 9 6 5.5 11 5.5H21C26 5.5 29 9 29 15Z" fill="#a874ff"/><path d="M9.5 5.8V29M22.5 5.8V29" stroke="#ffc83a" stroke-width="3.4"/><path d="M3 15H29" stroke-width="2.4"/><path d="M16 17.2l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4Z" fill="#ffd23f" stroke-width="1.6"/>',
  wiese: `<path d="M16 17V30M16 26C11 26 9 23 8.5 20.5C13 20.5 15.5 22.5 16 26" fill="#7ccf5f"/>${petals}<circle cx="16" cy="12.5" r="3.9" fill="#ffd23f"/>`,
  kueche: '<path d="M2.5 10.5H29.5C29.5 19 24 26 16 26C8 26 2.5 19 2.5 10.5Z" fill="#4fae54"/><path d="M6.8 10.8H25.2C25 17 21.5 21.5 16 21.5C10.5 21.5 7 17 6.8 10.8Z" fill="#ff5d6c" stroke="#fff6e5" stroke-width="1.8"/><path d="M11.5 14v1.2M16 16.5v1.2M20.5 14v1.2" stroke-width="2.2"/>',
  bad: '<path d="M16 3C21 10 25.5 14.5 25.5 20A9.5 9.5 0 0 1 6.5 20C6.5 14.5 11 10 16 3Z" fill="#6fd3f0"/><path d="M11 20.5C11.2 22.8 12.5 24.3 14.5 25" stroke="#fff" stroke-width="2.6"/>',
  bett: '<path d="M18.5 3.5C8.5 4 3.5 12.5 6.5 20C9.5 28 20 30.5 27.5 23C18 23.5 12.5 13 18.5 3.5Z" fill="#ffd23f"/><path d="M24 6.5l1.5 3.2 3.3 1.5-3.3 1.5L24 16l-1.5-3.3-3.3-1.5 3.3-1.5Z" fill="#fff6e5" stroke-width="1.9"/>',
  schrank: '<path d="M11.5 4.5L3.5 9L7 16L10 14.5V27.5H22V14.5L25 16L28.5 9L20.5 4.5C19 8.5 13 8.5 11.5 4.5Z" fill="#5cc8f2"/><path d="M10 19.5H22" stroke="#fff" stroke-width="3"/>',
  spiele: '<path d="M9.5 8.5H22.5C27.5 8.5 30 15 30 20.5C30 25 26 26 23.5 23L21.3 20.5H10.7L8.5 23C6 26 2 25 2 20.5C2 15 4.5 8.5 9.5 8.5Z" fill="#c79bff"/><path d="M10.5 11.8v5.4M7.8 14.5h5.4"/><circle cx="20.5" cy="16.2" r="1.3" fill="#3b2317"/><circle cx="23.8" cy="12.9" r="1.3" fill="#3b2317"/>',
  ball: '<circle cx="16" cy="16" r="12.5" fill="#fff"/><path d="M16 16L16 3.5A12.5 12.5 0 0 1 26.8 9.8Z" fill="#ff6f91"/><path d="M16 16L26.8 22.2A12.5 12.5 0 0 1 16 28.5Z" fill="#ffd23f"/><path d="M16 16L5.2 22.2A12.5 12.5 0 0 1 5.2 9.8Z" fill="#5cc8f2"/><circle cx="16" cy="16" r="3" fill="#fff"/>',
  coin: '<circle cx="16" cy="16" r="12.7" fill="#ffd23f"/><path d="M6.5 20.5A10.3 10.3 0 0 0 25.5 20.5" stroke="#e8a317" stroke-width="2.6"/><g fill="#a8640a" stroke="none"><ellipse cx="16" cy="18.7" rx="4.6" ry="3.7"/><ellipse cx="10.6" cy="14.2" rx="1.9" ry="2.4"/><ellipse cx="21.4" cy="14.2" rx="1.9" ry="2.4"/><ellipse cx="14" cy="11" rx="1.9" ry="2.5"/><ellipse cx="18" cy="11" rx="1.9" ry="2.5"/></g>',
  gear: `<path d="${gear}" fill="#cfd8e0"/><circle cx="16" cy="16" r="4.2" fill="#fff6e5"/>`,
  heart: '<path d="M16 28C11 22.5 3 18.5 3 11.5C3 4.5 12 3 16 9.5C20 3 29 4.5 29 11.5C29 18.5 21 22.5 16 28Z" fill="#ff5d7e"/><path d="M8 11.5C8 9.5 9.2 8.4 10.6 8.2" stroke="#fff" stroke-width="2.4"/>',
  heart0: '<path d="M16 28C11 22.5 3 18.5 3 11.5C3 4.5 12 3 16 9.5C20 3 29 4.5 29 11.5C29 18.5 21 22.5 16 28Z" fill="#efdfc6" stroke="#c9b190"/>',
  star: '<path d="M16 3l3.9 8.3 9 1.2-6.6 6.3 1.7 9L16 23.4 8 27.8l1.7-9L3.1 12.5l9-1.2Z" fill="#ffd23f"/>',
  plus: '<path d="M16 6V26M6 16H26" stroke-width="5"/>',
  close: '<path d="M8 8L24 24M24 8L8 24" stroke-width="5"/>',
  check: '<path d="M6 17L13 24L26 8.5" stroke-width="5"/>',
  back: '<path d="M20 6L10 16L20 26" stroke-width="5"/>',
  pencil: '<path d="M5 27L7 19.5L21.5 5L27 10.5L12.5 25Z" fill="#ffb02e"/><path d="M18.5 8L24 13.5M7 19.5L12.5 25" />',
  dice: '<rect x="4.5" y="4.5" width="23" height="23" rx="5.5" fill="#fff"/><g fill="#3b2317" stroke="none"><circle cx="10.8" cy="10.8" r="2.3"/><circle cx="21.2" cy="21.2" r="2.3"/><circle cx="16" cy="16" r="2.3"/><circle cx="21.2" cy="10.8" r="2.3"/><circle cx="10.8" cy="21.2" r="2.3"/></g>',
  bag: '<path d="M6 11H26L28 28H4Z" fill="#ff8a1f"/><path d="M11 14.5V9.5A5 5 0 0 1 21 9.5V14.5"/>',
  hill: '<circle cx="23" cy="9" r="4.5" fill="#ffd23f"/><path d="M2.5 27C5 16 9 11.5 13 11.5C17 11.5 18.5 16 20 19C22 16 25 16 26.5 19C28 22 29 25 29.5 27Z" fill="#7ccf5f"/>',
  speaker: '<path d="M4 12H9.5L17 5.5V26.5L9.5 20H4Z" fill="#7ad0ff"/><path d="M21 11.5C23 14 23 18 21 20.5M24.5 8C28.5 12.5 28.5 19.5 24.5 24"/>',
  note: '<path d="M11.5 23V7L26 4V20" /><path d="M11.5 11.5L26 8.5" /><ellipse cx="8.2" cy="23.5" rx="4.2" ry="3.5" fill="#c79bff"/><ellipse cx="22.7" cy="20.5" rx="4.2" ry="3.5" fill="#c79bff"/>',
  gift: '<rect x="5" y="13" width="22" height="15" rx="2.5" fill="#ff6f91"/><rect x="3" y="8.5" width="26" height="6.5" rx="2.5" fill="#ff8fab"/><path d="M16 8.5V28" stroke="#ffd23f" stroke-width="4"/><path d="M16 8.5C10 8.5 7.5 3 11.5 2.5C14.5 2.2 16 6 16 8.5C16 6 17.5 2.2 20.5 2.5C24.5 3 22 8.5 16 8.5Z" fill="#ffd23f"/>',
  lock: '<rect x="6" y="14" width="20" height="14" rx="4" fill="#ffb02e"/><path d="M10.5 14V10A5.5 5.5 0 0 1 21.5 10V14"/><path d="M16 19.5V22.5" stroke-width="3"/>',
  share: '<path d="M11 12.5H7V27.5H25V12.5H21" fill="none" stroke="#1d7ff2"/><path d="M16 19V4M11 8.5L16 3.5L21 8.5" stroke="#1d7ff2"/>',
  addbox: '<rect x="4.5" y="4.5" width="23" height="23" rx="6" fill="#fff"/><path d="M16 10.5V21.5M10.5 16H21.5" stroke-width="3"/>',
  dots: '<circle cx="16" cy="6" r="1.8" fill="#3b2317"/><circle cx="16" cy="16" r="1.8" fill="#3b2317"/><circle cx="16" cy="26" r="1.8" fill="#3b2317"/>',
  bell: '<path d="M16 4C10.5 4 8 8 8 12.5C8 18 6.5 20 4.5 22.5H27.5C25.5 20 24 18 24 12.5C24 8 21.5 4 16 4Z" fill="#ffd23f"/><path d="M16 4V2.2"/><path d="M12.5 25.5C13 28 14.3 29 16 29S19 28 19.5 25.5Z" fill="#ffb02e"/><path d="M12 11C12.4 9 13.3 8 14.8 7.6" stroke="#fff" stroke-width="2"/>',
  sun: '<path d="M16 2.5V6M16 26V29.5M2.5 16H6M26 16H29.5M6.5 6.5L9 9M23 23L25.5 25.5M25.5 6.5L23 9M9 23L6.5 25.5"/><circle cx="16" cy="16" r="6.8" fill="#ffd23f"/>',
  hand: '<path d="M12.5 28C9 25 6 20.5 5 17.5C4.3 15.3 7 14 8.5 16L11 19V6.5C11 3.5 15.5 3.5 15.5 6.5V14C15.5 11.8 19.5 11.8 19.5 14.3V15.5C19.5 13.5 23.2 13.5 23.2 16V17C23.2 15.2 26.5 15.3 26.5 18C26.5 22 25.5 25.5 23.5 28Z" fill="#fff6e5"/>',
  paw: '<ellipse cx="16" cy="20.5" rx="7.5" ry="6.5" fill="#d39a62"/><ellipse cx="6.8" cy="14" rx="3" ry="3.9" fill="#d39a62"/><ellipse cx="25.2" cy="14" rx="3" ry="3.9" fill="#d39a62"/><ellipse cx="12.3" cy="8" rx="3" ry="4" fill="#d39a62"/><ellipse cx="19.7" cy="8" rx="3" ry="4" fill="#d39a62"/>',
  friends: '<circle cx="15.8" cy="5.6" r="2.3" fill="#d5932a"/><circle cx="27" cy="5.6" r="2.3" fill="#d5932a"/><path d="M13 10.5C13 5.8 16 4.6 21.4 4.6C26.8 4.6 29.8 5.8 29.8 10.5V15.5C29.8 19.8 26.8 21 21.4 21C16 21 13 19.8 13 15.5Z" fill="#f2b84b"/><circle cx="25.6" cy="11" r="1.2" fill="#3b2317" stroke-width="1"/><circle cx="4.9" cy="13.2" r="2.4" fill="#8d5636"/><circle cx="17.1" cy="13.2" r="2.4" fill="#8d5636"/><path d="M2 18.5C2 13.4 5.2 12.2 11 12.2C16.8 12.2 20 13.4 20 18.5V23.8C20 28.4 16.8 29.7 11 29.7C5.2 29.7 2 28.4 2 23.8Z" fill="#d39a62"/><circle cx="6.6" cy="18.8" r="1.4" fill="#3b2317" stroke-width="1"/><circle cx="15.4" cy="18.8" r="1.4" fill="#3b2317" stroke-width="1"/><ellipse cx="11" cy="23.2" rx="3.6" ry="2.2" fill="#7a4729" stroke-width="1.6"/>',
  chat: '<path d="M16 4C24 4 29.5 8.3 29.5 14.4C29.5 20.6 24 24.8 16 24.8C14.6 24.8 13.2 24.7 12 24.4L5.6 28.6L7 22.5C4.2 20.6 2.5 17.8 2.5 14.4C2.5 8.3 8 4 16 4Z" fill="#fff"/><g fill="#3b2317" stroke="none"><circle cx="10" cy="14.6" r="1.9"/><circle cx="16" cy="14.6" r="1.9"/><circle cx="22" cy="14.6" r="1.9"/></g>',
  send: '<path d="M3 15.5L29 3.5L20.5 28.5L14.6 18.8Z" fill="#7ad0ff"/><path d="M14.6 18.8L29 3.5"/>',
  search: '<circle cx="13.5" cy="13.5" r="9.3" fill="#fff"/><path d="M20.8 20.8L28 28" stroke-width="4.6"/>',
  quest: '<rect x="6" y="4.5" width="20" height="24.5" rx="3.5" fill="#fff4e2"/><rect x="11" y="2.5" width="10" height="5" rx="2" fill="#7ccf5f"/><path d="M10.5 14l2.2 2.2 4-4.4M10.5 22l2.2 2.2 4-4.4M19.5 14.5H22M19.5 22.5H22"/>',
  stall: '<path d="M4 13V28H28V13" fill="#fff4e2"/><path d="M3 13L6 4H26L29 13C29 15.5 26.8 16.5 25.2 16.5C23.4 16.5 22 15.3 22 13C22 15.3 20.4 16.5 18.6 16.5C16.8 16.5 16 15.3 16 13C16 15.3 15.2 16.5 13.4 16.5C11.6 16.5 10 15.3 10 13C10 15.3 8.6 16.5 6.8 16.5C5.2 16.5 3 15.5 3 13Z" fill="#ff8fab"/><rect x="12" y="20" width="8" height="8" fill="#7ccf5f"/>',
  camera: '<rect x="4" y="9" width="24" height="17" rx="4" fill="#8fd3ff"/><path d="M11 9l2-3h6l2 3"/><circle cx="16" cy="17.5" r="5" fill="#fffaf0"/><circle cx="16" cy="17.5" r="2" fill="#3b2317" stroke="none"/><circle cx="23.5" cy="12.5" r="1.2" fill="#ffd23f" stroke="none"/>',
  trip: '<rect x="5" y="10" width="22" height="16" rx="4" fill="#ff9f45"/><path d="M12 10V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3"/><path d="M5 17h22" stroke="#d96a14"/><circle cx="11" cy="17" r="2" fill="#ffd23f"/><circle cx="21" cy="17" r="2" fill="#ffd23f"/>',
  hero: '<path d="M3 12c4-4 9-4 13-1 4-3 9-3 13 1 1 5-2 9-6 9-3 0-5-2-7-3-2 1-4 3-7 3-4 0-7-4-6-9Z" fill="#e83f4a"/><ellipse cx="10" cy="14" rx="3" ry="2.6" fill="#fff"/><ellipse cx="22" cy="14" rx="3" ry="2.6" fill="#fff"/>',
  set: '<path d="M16 3l3 6.5 7 1-5 4.8 1.2 7L16 19l-6.2 3.3 1.2-7-5-4.8 7-1Z" fill="#b67cff"/><path d="M6 27h20"/><circle cx="8" cy="27" r="2" fill="#4fb3ff"/><circle cx="16" cy="27" r="2" fill="#8fd16a"/><circle cx="24" cy="27" r="2" fill="#ffb020"/>',
  nest: '<ellipse cx="16" cy="13.5" rx="7.5" ry="9.5" fill="#fff6e5"/><circle cx="13.5" cy="11" r="1.6" fill="#ff8fab" stroke="none"/><circle cx="18.5" cy="15" r="1.4" fill="#ff8fab" stroke="none"/><path d="M3.5 18.5C3.5 25 9 28.5 16 28.5S28.5 25 28.5 18.5C24 20.5 20 21 16 21S8 20.5 3.5 18.5Z" fill="#c98a4a"/><path d="M7 22.5L13 25M19 25L25 22.5" stroke="#8a5528" stroke-width="2"/>',
  naked: '<path d="M16 9.5C16 6.5 20 7 20 4.8C20 2.6 16 2.3 15 4.8M16 9.5L29 20.5C30.5 22 29.5 24 27.5 24H4.5C2.5 24 1.5 22 3 20.5Z" fill="#ffd0dc"/>',
  // Für die Spiele mit Freunden
  help: '<path d="M10 11.5C10 7.8 12.5 5.5 16.2 5.5C20 5.5 22.5 7.8 22.5 11C22.5 15.5 16.2 15.5 16.2 20.3" stroke-width="5"/><circle cx="16.2" cy="27" r="1.5" fill="#3b2317" stroke-width="3"/>',
  flag: '<path d="M8 5C12 2.6 15 7 19 5.4C22 4.4 24 4 26.5 5V17C23 15.6 21 17.4 18 18.2C14.5 19 12 15.4 8 17.6Z" fill="#fff"/><path d="M7.5 3.5V29" stroke-width="3.2"/>',
  pause: '<rect x="7" y="5.5" width="7" height="21" rx="2.6" fill="#5cc8f2"/><rect x="18" y="5.5" width="7" height="21" rx="2.6" fill="#5cc8f2"/>',
  remis: '<path d="M2.5 12.5L8.5 7.5L15 10.5L22.5 7L29.5 12.5L26 21L17.5 27C16 28 14.5 27.6 13.4 26.4L5.5 20Z" fill="#ffd9a8"/><path d="M15 10.5L10.8 15.2C10.4 17.4 12.6 18.4 14.4 17L18 14.6L25.6 21M17.6 26.8L15 24.2M21.2 24.4L18 21.2"/>',
  stats: '<rect x="4" y="17" width="6.6" height="11" rx="2" fill="#5cc8f2"/><rect x="12.7" y="5" width="6.6" height="23" rx="2" fill="#ffd23f"/><rect x="21.4" y="11.5" width="6.6" height="16.5" rx="2" fill="#7fd06b"/>',
  cup: '<path d="M8.5 7H4C4 13 6.5 15.5 10.5 16M23.5 7H28C28 13 25.5 15.5 21.5 16"/><path d="M8 4H24V11C24 16.5 20.5 20 16 20C11.5 20 8 16.5 8 11Z" fill="#ffd23f"/><path d="M16 20V24.5M10 28.5C10 25.5 12.5 24.5 16 24.5S22 25.5 22 28.5Z" fill="#ffb02e"/><path d="M12 8V11.5" stroke="#fff" stroke-width="2.4"/>',
  flame: '<path d="M16 3C17.5 8 25 11 25 19.5C25 25 21 29 16 29S7 25 7 19.5C7 15.5 9 13.5 10.5 11C12 13 12.5 14 13 15.5C15 12 16.5 8.5 16 3Z" fill="#ff8a1f"/><path d="M16 17.5C17 20 20 21 20 24C20 26.5 18.4 28 16 28S12 26.5 12 24C12 21.5 14.8 20.5 16 17.5Z" fill="#ffd23f" stroke-width="1.8"/>',
  again: '<path d="M26 12.5A11 11 0 1 0 27 17.5" stroke-width="4"/><path d="M27.5 4.5V13H19Z" fill="#3b2317"/>',
  turn: '<rect x="4" y="13" width="13" height="15" rx="3" fill="#5cc8f2"/><path d="M12 4.5C20 4.5 26 9.5 26 18" stroke-width="3.4"/><path d="M20.5 16.5L26 23.5L31 16.5Z" fill="#3b2317" stroke-width="1.6"/>',
};

export const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${ART[name] || ''}</svg>`;
export const ICONS = Object.keys(ART);
