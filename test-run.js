// Simple test to check app output
const { exec } = require('child_process');
const path = require('path');

console.log('Testing app.ts output...\n');

// Run the app.ts file directly with ts-node
const appPath = path.join(__dirname, 'src', 'app.ts');
const command = `npx ts-node ${appPath}`;

const child = exec(command, { env: { ...process.env, NODE_ENV: 'development' } });

child.stdout.on('data', (data) => {
  console.log(data.toString());
});

child.stderr.on('data', (data) => {
  console.error('Error:', data.toString());
});

// Kill the process after 5 seconds
setTimeout(() => {
  child.kill();
  console.log('\nTest completed.');
  process.exit(0);
}, 5000);