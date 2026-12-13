# Datheon Application Security & API Pentesting Internship

**Intern:** Istiyak Ahmed  
**Track:** Application Security & API Pentesting  
**Tech Stack:** Node.js, Express, JWT, Crypto, Jest, Supertest

This repository contains my completed practical tasks for the Datheon Application Security & API Pentesting Internship. All tasks focus on finding real API security bugs, fixing them in backend code, and proving the fixes with automated tests.

---

## Completed Tasks

### Task 1: Black-Box Reconnaissance & IDOR Discovery
* **Folder:** `Task-1-IDOR-Discovery`
* **What I did:** Tested an API endpoint that returned student data using only a URL parameter (`appId`) without login checks.
* **Key files:** Local vulnerable lab, automated IDOR PoC fuzzer (`poc_idor_fuzzer.js`), and a Vulnerability Disclosure Report with CVSS 3.1 scoring.

### Task 2: Remediating BOLA / IDOR in Node.js
* **Folder:** `Task-2-BOLA-Remediation`
* **What I did:** Fixed the broken object-level authorization flaw by adding JWT authentication middleware and checking that the logged-in user owns the requested record.
* **Key files:** Hardened `app.js`, `middleware/auth.js`, and 5 passing Jest + Supertest security tests (`applications.test.js`). The fix was merged via **Pull Request #1** (`fix/bola-idor-remediation` -> `main`) to show the exact before-and-after Git diff.

### Task 3: Cryptographic Session Security & Rate-Limiting
* **Folder:** `Task-3-Cryptographic-Session-Security`
* **What I did:** Replaced unsafe browser storage (`localStorage`) with HMAC-SHA256 signed JWTs stored inside `HttpOnly`, `Secure`, and `SameSite=Lax` cookies. Added token rotation (`jti` revocation) and an in-memory sliding window rate limiter to block rapid ID guessing with `429 Too Many Requests`.
* **Key files:** `app.js`, `middleware/sessionAuth.js`, `middleware/rateLimiter.js`, 5 passing Jest tests (`sessionSecurity.test.js`), working demo (`rate_limiter_demo.js`), and security analysis (`README.md`).

---

## How to Run Tests

Each backend task includes automated Jest security tests.

**Run Task 2 Tests:**
```bash
cd Task-2-BOLA-Remediation
npm install
npm test