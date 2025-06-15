const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Create results directory if it doesn't exist
const resultsDir = path.join(__dirname, '..', 'test-results');
if (!fs.existsSync(resultsDir)) {
  fs.mkdirSync(resultsDir, { recursive: true });
}

// Generate filename with current datetime
const now = new Date();
const dateTimeStr = now.toISOString()
  .replace(/:/g, '-')
  .replace(/\..+/, '')
  .replace('T', '_');
const filename = `test-results_${dateTimeStr}.txt`;
const filePath = path.join(resultsDir, filename);

try {
  // Run tests and capture output
  console.log('Running tests and capturing results...');
  const testOutput = execSync('npm test', { 
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  
  // Write results to file
  fs.writeFileSync(filePath, testOutput);
  
  console.log(`Test results exported to: ${filePath}`);
  console.log('Summary:');
  
  // Extract and display summary information
  const lines = testOutput.split('\n');
  const summaryLines = lines.filter(line => 
    line.includes('Test Suites:') || 
    line.includes('Tests:') || 
    line.includes('Snapshots:') ||
    line.includes('Time:')
  );
  
  summaryLines.forEach(line => console.log(line));
  
} catch (error) {
  // If tests fail, we still want to capture the output
  fs.writeFileSync(filePath, error.stdout || error.message);
  console.log(`Tests failed. Results exported to: ${filePath}`);
  
  if (error.stdout) {
    // Extract and display summary information even if tests fail
    const lines = error.stdout.split('\n');
    const summaryLines = lines.filter(line => 
      line.includes('Test Suites:') || 
      line.includes('Tests:') || 
      line.includes('Snapshots:') ||
      line.includes('Time:')
    );
    
    console.log('Summary:');
    summaryLines.forEach(line => console.log(line));
  }
}
