import { equal, isOwner, ownerKey, privateHeaders, sessionCookie, signature } from '../lib/studio.mjs'

export const config = {
  path: ['/studio', '/studio/'],
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 15 }
}

function screen({ signedIn = false, message = '', status = 200 } = {}) {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Studio access | Steeple &amp; Storefront</title><link rel="icon" href="/favicon.svg">
<style>
@font-face{font-family:Fraunces;src:url(/fonts/Fraunces_400Regular.woff)}
@font-face{font-family:DM;src:url(/fonts/DMSans_400Regular.woff)}
body{font:17px/1.5 DM,sans-serif;background:#faf8f2;color:#1d211e;margin:0}
main{max-width:27rem;margin:10vh auto;padding:1.5rem}h1{font:2.3rem/1.15 Fraunces,serif}
img{vertical-align:middle;margin-right:.6rem}label{display:block;margin:1.6rem 0 1rem}
input,button,.edit{box-sizing:border-box;font:inherit;padding:.75rem 1rem;border:1px solid #79796b}
input{width:100%;border-radius:.6rem;margin-top:.4rem}button,.edit{display:inline-block;cursor:pointer;border-radius:2rem;background:#bc3916;color:white;border:0;text-decoration:none}
a{color:inherit}p[role=alert]{color:#9a280d}
</style></head><body><main>
<a href="/"><img src="/favicon.svg" alt="" width="42">Steeple &amp; Storefront</a>
<h1>${signedIn ? 'Studio settings' : 'Studio sign-in'}</h1>
${message ? '<p role="alert">' + message + '</p>' : ''}
${signedIn ? '<p>Choose Edit prices in the pricing section to update your rates.</p><a class="edit" href="/#pricing">Go to pricing</a><p>Find saved requests in your Netlify project under Data &amp; Storage → Blobs → project-requests.</p>' : ''}
<form method="post" action="/studio" autocomplete="on">
${signedIn ? '<button name="action" value="logout">Sign out</button>' :
'<label>Studio access key<input name="key" type="password" autocomplete="current-password" maxlength="512" required></label><button>Sign in</button>'}
</form></main></body></html>`, { status, headers: {
    ...privateHeaders, 'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  } })
}

export default async function studio(req, context) {
  if (req.method === 'GET') return screen({ signedIn: isOwner(context) })
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  if (req.headers.get('origin') !== new URL(req.url).origin ||
      !req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    return new Response(null, { status: 403 })
  }
  const raw = await req.text()
  if (raw.length > 2500) return new Response(null, { status: 400 })
  const form = new URLSearchParams(raw)
  const logout = form.get('action') === 'logout'
  const key = ownerKey(context)
  if (!logout && (!key || !equal(form.get('key') || '', key))) {
    return screen({ message: 'Unable to sign in. Check your studio access key.', status: 403 })
  }
  const seconds = logout ? 0 : 60 * 60 * 4
  const expiry = Date.now() + seconds * 1000
  const session = logout ? '' : expiry + '.' + signature(key, expiry, context)
  return new Response(null, { status: 303, headers: {
    ...privateHeaders, 'Location': logout ? '/' : '/#pricing',
    'Set-Cookie': sessionCookie + '=' + session + '; Path=/; Max-Age=' + seconds + '; HttpOnly; Secure; SameSite=Strict'
  } })
}
