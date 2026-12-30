// Die kleine Seite, die man sieht, wenn man die Adresse des Servers im Browser öffnet.

const safe = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const page = host => new Response(`<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Capybande-Server</title>
<style>
body { margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; background: #fff6e5; color: #3b2317; font: 600 17px/1.5 ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif; }
main { box-sizing: border-box; width: min(100% - 32px, 440px); margin: 24px 0; padding: 28px 24px; background: #fff; border: 4px solid #3b2317; border-radius: 28px; box-shadow: 0 6px 0 #3b2317; text-align: center; }
h1 { margin: 12px 0 4px; font-size: 26px; line-height: 1.2; } p { margin: 12px 0; }
code { display: block; padding: 14px 12px; background: #ffe3a8; border: 3px solid #3b2317; border-radius: 16px; font: 700 16px/1.4 ui-monospace, monospace; overflow-wrap: anywhere; user-select: all; -webkit-user-select: all; }
</style></head><body><main>
<svg width="132" height="104" viewBox="0 0 132 104" fill="none" stroke="#3b2317" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="34" cy="22" r="11" fill="#b9793f"/><circle cx="98" cy="22" r="11" fill="#b9793f"/><rect x="16" y="16" width="100" height="82" rx="38" fill="#d19a5b"/><rect x="38" y="50" width="56" height="38" rx="19" fill="#b9793f"/><path d="M58 63h.1M74 63h.1M66 70v5M57 77q9 6 18 0M34 45q4-5 8 0M90 45q4-5 8 0"/></svg>
<h1>Der Server läuft!</h1><p>Hier kommen Post und Mitteilungen für Capybande an.</p>
<p>Das ist seine Adresse:</p><code>${safe(host)}</code><p>Kopiere sie und gib sie weiter, damit sie in der App eingetragen werden kann. Mehr ist hier nicht zu tun.</p>
</main></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } });
