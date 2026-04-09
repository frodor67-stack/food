import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const CERTS_DIR = path.resolve(process.cwd(), 'certs');

if (!fs.existsSync(CERTS_DIR)) {
    fs.mkdirSync(CERTS_DIR);
}

const KEY_PATH = path.join(CERTS_DIR, 'key.pem');
const CERT_PATH = path.join(CERTS_DIR, 'cert.pem');

function generateCerts() {
    console.log('Generating self-signed certificates...');

    try {
        // Try using openssl if available in PATH
        execSync(`openssl req -x509 -newkey rsa:2048 -keyout "${KEY_PATH}" -out "${CERT_PATH}" -days 365 -nodes -subj "/CN=localhost"`, { stdio: 'inherit' });
        console.log('✓ Certificates generated using openssl');
    } catch (error) {
        console.warn('! openssl not found in PATH. Trying common Windows paths...');

        const commonPaths = [
            'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
            'C:\\Program Files\\OpenSSL-Win64\\bin\\openssl.exe',
            'C:\\msys64\\usr\\bin\\openssl.exe'
        ];

        let generated = false;
        for (const opensslPath of commonPaths) {
            if (fs.existsSync(opensslPath)) {
                try {
                    execSync(`"${opensslPath}" req -x509 -newkey rsa:2048 -keyout "${KEY_PATH}" -out "${CERT_PATH}" -days 365 -nodes -subj "/CN=localhost"`, { stdio: 'inherit' });
                    console.log(`✓ Certificates generated using ${opensslPath}`);
                    generated = true;
                    break;
                } catch (e) {
                    // Continue to next path
                }
            }
        }

        if (!generated) {
            console.error('! Could not find openssl. Please ensure openssl is installed and in your PATH.');
            process.exit(1);
        }
    }
}

generateCerts();
