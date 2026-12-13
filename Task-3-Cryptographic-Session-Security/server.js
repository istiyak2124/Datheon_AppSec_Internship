const { app } = require('./app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Secure Session & Rate-Limited API running on http://localhost:${PORT}`);
});