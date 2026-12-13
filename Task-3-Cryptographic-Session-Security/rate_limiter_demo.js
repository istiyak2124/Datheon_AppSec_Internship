const { app } = require('./app');

async function runDemo() {
  // Start temporary server on a random free port
  const server = app.listen(0, async () => {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    console.log('[*] Starting Cryptographic Cookie & Sliding Window Rate-Limiter Demo...\n');

    try {
      // Step 1: Login and capture HTTP-Only Cookie
      const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav.sharma@example.com',
          password: 'SecurePass@2026'
        })
      });

      const setCookieHeader = loginRes.headers.get('set-cookie');
      const sessionCookie = setCookieHeader.split(';')[0];

      console.log(`[+] Login Status: ${loginRes.status} OK`);
      console.log(`[+] Set-Cookie Header: ${setCookieHeader}\n`);
      console.log('[*] Simulating rapid automated ID guessing (7 requests, limit = 5/min)...\n');

      // Step 2: Fire 7 rapid requests to trigger 429 rate limiting
      for (let i = 1; i <= 7; i++) {
        const targetId = `DT-2026-00${i}`;
        const res = await fetch(`${baseUrl}/api/v1/applications/${targetId}`, {
          headers: { Cookie: sessionCookie }
        });

        const limit = res.headers.get('x-ratelimit-limit');
        const remaining = res.headers.get('x-ratelimit-remaining');
        const retryAfter = res.headers.get('retry-after');

        const statusLabel = res.status === 429 ? 'BLOCKED (429 Too Many Requests)' : `HTTP ${res.status}`;
        const retryText = retryAfter ? ` | Retry-After: ${retryAfter}s` : '';

        console.log(
          `Request #${i} -> ${targetId} | ${statusLabel} | X-RateLimit-Limit: ${limit} | Remaining: ${remaining}${retryText}`
        );
      }

      console.log('\n[*] Demo complete.');
    } catch (err) {
      console.error('Demo error:', err.message);
    } finally {
      server.close();
    }
  });
}

runDemo();