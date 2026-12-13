# Task 3: Cryptographic Session Security (HTTP-Only Cookies vs Stateless JWT)

## 1. Security Analysis: `localStorage` / `sessionStorage` vs `HttpOnly` Cookies

Storing JWTs or sensitive user profile data in browser `localStorage` or `sessionStorage` exposes sessions to **Cross-Site Scripting (XSS)**:
* Any injected JavaScript (via a vulnerable third-party script or unsanitized input) can execute `localStorage.getItem('token')` and exfiltrate the session token to an attacker-controlled server.
* Once stolen, a stateless JWT remains valid until expiration and cannot be easily revoked.

**Mitigation Implemented:**
* **HTTP-Only Cookies (`HttpOnly`):** Completely inaccessible to `document.cookie` or any client-side JavaScript, neutralizing token theft via XSS.
* **Transport & CSRF Controls (`Secure`, `SameSite=Lax`):** Ensures cookies are only transmitted over HTTPS and mitigates Cross-Site Request Forgery (CSRF).
* **Cryptographic Signing (`HS256` / HMAC-SHA256):** Prevents client-side payload tampering.
* **Short-Lived Tokens + Rotation (`jti` Revocation):** Access cookies expire in 15 minutes (`Max-Age=900`), and `/api/v1/auth/refresh` rotates the cryptographic `jti` while revoking the previous token to prevent replay attacks.
* **Sliding Window Rate-Limiting:** Tracks request timestamps per IP in memory (`max 5 req / 60s`), returns `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` headers, and blocks automated ID guessing bursts with `429 Too Many Requests`.

---

## 2. Project Structure

* `app.js` – Express API with `scrypt` + `timingSafeEqual` credential verification, login, token rotation, logout, and protected/rate-limited application route.
* `middleware/sessionAuth.js` – HMAC-SHA256 JWT signing, HTTP-only cookie issuance, signature/expiry verification, and `jti` revocation.
* `middleware/rateLimiter.js` – In-memory sliding window rate-limiting middleware with standard rate-limit headers.
* `sessionSecurity.test.js` – Jest + Supertest automated security test suite (5/5 passing).
* `rate_limiter_demo.js` – Standalone working demo simulating rapid automated ID guessing and `429` throttling.

---

## 3. How to Run Tests & Demo

```bash
npm install
npm test
node rate_limiter_demo.js