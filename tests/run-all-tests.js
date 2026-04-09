
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const tests = [
    'test-auth.js',
    'test-users.js',
    'test-orders.js',
    'test-admin.js',
    'test-reports.js'
];

async function runTest(testFile) {
    return new Promise((resolve, reject) => {
        console.log(`\n🚀 RUNNING: ${testFile}`);
        const testProcess = spawn('node', [path.join(__dirname, testFile)], {
            stdio: 'inherit',
            shell: true
        });

        testProcess.on('close', (code) => {
            if (code === 0) {
                console.log(`✅ PASSED: ${testFile}`);
                resolve();
            } else {
                console.error(`❌ FAILED: ${testFile} (Exit code: ${code})`);
                reject(new Error(`Test failed: ${testFile}`));
            }
        });

        testProcess.on('error', (err) => {
            console.error(`❌ ERROR: ${testFile}`, err);
            reject(err);
        });
    });
}

async function runAllTests() {
    console.log('🧪 STARTING COMPREHENSIVE TEST SUITE...');
    const startTime = Date.now();

    for (const test of tests) {
        try {
            await runTest(test);
        } catch (error) {
            console.error('\n🛑 TEST SUITE ABORTED DUE TO FAILURE');
            process.exit(1);
        }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n🎉 ALL TESTS PASSED in ${duration}s`);
}

runAllTests();
