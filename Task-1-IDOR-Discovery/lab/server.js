const express = require('express');
const app = express();
const PORT = 3000;

// Dummy database with PII (Student/Candidate records)
const applications = {
  "DT-2026-001": {
    appId: "DT-2026-001",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91-9876543210",
    track: "Application Security & API Pentesting",
    internal_notes: "Strong networking basics. Shortlisted for LOR."
  },
  "DT-2026-002": {
    appId: "DT-2026-002",
    name: "Priya Verma",
    email: "priya.verma@example.com",
    phone: "+91-9123456789",
    track: "AI Systems & Automation",
    internal_notes: "Pending verification of college ID."
  },
  "DT-2026-003": {
    appId: "DT-2026-003",
    name: "Rohan Das",
    email: "rohan.das@example.com",
    phone: "+91-9988776655",
    track: "Backend Engineering",
    internal_notes: "Needs review on Task 2 submission."
  }
};

// VULNERABLE API ENDPOINT (Unauthenticated IDOR / BOLA)
// Koi session ya token verify nahi ho raha, seedha query param se data return kar raha hai
app.get('/api/v1/applications', (req, res) => {
  const { appId } = req.query;

  if (!appId || !applications[appId]) {
    return res.status(404).json({ error: "Application not found" });
  }

  return res.status(200).json({
    status: "success",
    data: applications[appId]
  });
});

// Simple Dashboard Page (Client-side fetch trigger karne ke liye)
app.get('/dashboard', (req, res) => {
  // Dummy cookie set kar rahe hain taaki DevTools mein realistic session dikhe
  res.setHeader('Set-Cookie', 'session_id=eyJhbGciOiJIUzI1NiJ9.dummy_session_token; Path=/');
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Student Dashboard</title></head>
    <body style="font-family: sans-serif; padding: 20px;">
      <h2>Student Application Dashboard</h2>
      <div id="output">Loading application data...</div>
      <script>
        const params = new URLSearchParams(window.location.search);
        const appId = params.get('appId') || 'DT-2026-001';

        fetch('/api/v1/applications?appId=' + appId, {
          headers: { 'Authorization': 'Bearer dummy_jwt_token_123' }
        })
          .then(res => res.json())
          .then(data => {
            document.getElementById('output').innerHTML =
              '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
          });
      </script>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Vulnerable lab running at http://localhost:${PORT}/dashboard?appId=DT-2026-001`);
});