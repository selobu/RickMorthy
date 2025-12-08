const { exec } = require('child_process');
const path = require('path');

console.log('Testing application startup...');

// Try to run the app with ts-node
const appPath = path.join(__dirname, 'src', 'app.ts');
const command = `npx ts-node ${appPath}`;

console.log(`Running: ${command}`);

const child = exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('Error:', error.message);
    console.error('Exit code:', error.code);
  }
  if (stderr) {
    console.error('Stderr:', stderr);
  }
  if (stdout) {
    console.log('Stdout:', stdout);
  }
});

child.on('exit', (code) => {
  console.log(`Process exited with code: ${code}`);
});