const express = require('express');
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

// VULNERABLE ENDPOINT: Blind single-parameter lookup (No Auth, No Ownership Check)
app.get('/api/v1/applications/:appId', (req, res) => {
  const { appId } = req.params;
  const record = applications.find((item) => item.appId === appId);

  if (!record) {
    return res.status(404).json({ error: "Application not found" });
  }

  return res.status(200).json({ status: "success", data: record });
});

module.exports = { app, applications };