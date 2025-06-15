const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// Check if this script is being run directly or as part of npm test
// This prevents recursive execution when called from package.json scripts
const isDirectExecution = process.argv[1].includes('export-test-results.js');
const isCalledFromTest = process.env.npm_lifecycle_event === 'test' || process.env.npm_lifecycle_event === 'test:coverage';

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

// If this script is being run directly, run Jest and capture output
if (isDirectExecution && !isCalledFromTest) {
  console.log('Running tests and capturing results...');
  
  // Use spawnSync instead of execSync for better output handling
  const jestProcess = spawnSync('npx', ['jest'], { 
    encoding: 'utf8',
    stdio: 'pipe',
    shell: true
  });
  
  // Capture output regardless of success or failure
  const testOutput = jestProcess.stdout || jestProcess.stderr || 'No output captured';
  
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
  
  // Exit with the same code as Jest
  process.exit(jestProcess.status);
} else {
  // Called from npm test: re-run Jest and capture output to ensure results are exported
  console.log('Running Jest to capture output for export...');
  const jestProcess = spawnSync('npx', ['jest'], { 
    encoding: 'utf8',
    stdio: 'pipe',
    shell: true
  });
  const testOutput = jestProcess.stdout || jestProcess.stderr || 'No output captured';
  fs.writeFileSync(filePath, testOutput);
  console.log(`Test results exported to: ${filePath}`);
}
