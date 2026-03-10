const fs = require('fs');
const path = require('path');

const clientDist = path.join(__dirname, '..', 'client', 'dist');
const serverPublic = path.join(__dirname, '..', 'server', 'dist', 'public');

if (!fs.existsSync(clientDist)) {
  console.error('Client build not found at', clientDist);
  process.exit(1);
}

fs.mkdirSync(path.dirname(serverPublic), { recursive: true });
fs.cpSync(clientDist, serverPublic, { recursive: true });
console.log('Copied client build to server/dist/public');
