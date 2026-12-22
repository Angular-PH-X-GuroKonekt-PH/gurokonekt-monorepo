const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;
const DIST_DIR = path.join(__dirname, '..', '..', 'dist', 'apps', 'web', 'browser');

// Passkey domain association for the mobile app. The Apple file has no extension,
// so it must be sent as JSON explicitly.
app.get('/.well-known/apple-app-site-association', (req, res) => {
  res.type('application/json').sendFile(path.join(DIST_DIR, '.well-known', 'apple-app-site-association'));
});

// Serve static files from the Angular build output (dotfiles allowed for /.well-known)
app.use(express.static(DIST_DIR, { dotfiles: 'allow' }));

// Fallback all non-file requests to index.html for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
