// Zeichnet die App-Symbole neu. Aufruf: node tools/icons.js (braucht Playwright)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { ORDER, R } from '../js/vision/board.js';
const st = Math.PI / 10, xy = (r, a) => `${Math.sin(a) * r} ${-Math.cos(a) * r}`;
const ring = (r0, r1, f) => ORDER.map((_, i) => { const a = (i - 0.5) * st, b = a + st; return `<path fill="${f(i % 2 === 0)}" d="M${xy(r0, a)}L${xy(r1, a)}A${r1} ${r1} 0 0 1 ${xy(r1, b)}L${xy(r0, b)}A${r0} ${r0} 0 0 0 ${xy(r0, a)}"/>`; }).join('');
const svg = box => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" style="display:block;width:100vw;height:100vh;background:#171512"><g transform="translate(18 42) rotate(9)">${ring(0, R.double, e => e ? '#201d19' : '#ecdcb8')}${ring(88, 112, e => e ? '#d4302f' : '#13854f')}${ring(150, 176, e => e ? '#d4302f' : '#13854f')}<circle r="30" fill="#13854f"/><circle r="14" fill="#d4302f"/></g>
<g transform="translate(18 42) rotate(38)"><path d="M0 0L-3 -34H3Z" fill="#dfe5ea"/><path d="M-8 -34H8L6 -98H-6Z" fill="#aab4bc"/><path d="M0 -34H8L6 -98H0Z" fill="#7f8a93"/><path d="M-4 -98H4V-136H-4Z" fill="#171512"/><path d="M0 -122L-34 -146V-196L0 -178Z" fill="#4db4ff"/><path d="M0 -122L34 -146V-196L0 -178Z" fill="#1f7fc4"/></g></svg>`;
const b = await chromium.launch();
for (const [name, size, box] of [['icon-180', 180, '-165 -165 330 330'], ['icon-192', 192, '-165 -165 330 330'], ['icon-512', 512, '-165 -165 330 330'], ['icon-maskable', 512, '-215 -215 430 430']]) { const p = await b.newPage({ viewport: { width: size, height: size } }); await p.setContent(`<body style="margin:0">${svg(box)}`); await p.screenshot({ path: new URL(`../icons/${name}.png`, import.meta.url).pathname }); await p.close(); }
await b.close();
