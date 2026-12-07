const express = require('express');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.use(express.json());

// Mock database of student applications
const applications = [
  {
    appId: "DT-2026-001",
    ownerEmail: "aarav.sharma@example.com",
    name: "Aarav Sharma",
    phone: "+91-9876543210",
    track: "Application Security & API Pentesting",
    internal_notes: "Strong networking basics. Shortlisted for LOR."
  },
  {
    appId: "DT-2026-002",
    ownerEmail: "priya.verma@example.com",
    name: "Priya Verma",
    phone: "+91-9123456789",
    track: "AI Systems & Automation",
    internal_notes: "Pending verification of college ID."
  }
];

// HARDENED ENDPOINT: Enforces JWT Auth + Object-Level Ownership Check
app.get('/api/v1/applications/:appId', requireAuth, (req, res) => {
  const { appId } = req.params;
  const sessionEmail = req.user.email;

  // Scoped query: filters by BOTH resource ID and authenticated owner's email
  const record = applications.find(
    (item) => item.appId === appId && item.ownerEmail === sessionEmail
  );

  // Fail gracefully with 403 without leaking whether the ID exists in DB
  if (!record) {
    return res.status(403).json({
      error: "Forbidden: You do not have permission to access this resource"
    });
  }

  return res.status(200).json({ status: "success", data: record });
});

// Generic error handler so stack traces / DB details never leak
app.use((err, req, res, next) => {
  return res.status(500).json({ error: "Internal Server Error" });
});

module.exports = { app, applications };