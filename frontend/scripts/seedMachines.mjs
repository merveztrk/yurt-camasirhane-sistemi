import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectRoot = resolve(process.cwd(), '..');
const defaultCredentialsPath = resolve(projectRoot, 'firebase-admin-key.json');

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = defaultCredentialsPath;
}

const credentialsPath = resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS);
if (!existsSync(credentialsPath)) {
    throw new Error(`Firebase kimlik dosyasi bulunamadi: ${credentialsPath}`);
}

initializeApp({
    credential: applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID || 'camasirhane-5fda4'
});

const db = getFirestore();
const batch = db.batch();

for (let i = 1; i <= 14; i++) {
    const id = `CM-${i}`;
    batch.set(db.collection('machines').doc(id), {
        Id: id,
        Ad: `${i}. Çamaşır Makinesi`,
        Tip: 'Camasir',
        Durum: 'Bos'
    }, { merge: true });
}

for (let i = 1; i <= 10; i++) {
    const id = `KM-${i}`;
    batch.set(db.collection('machines').doc(id), {
        Id: id,
        Ad: `${i}. Kurutma Makinesi`,
        Tip: 'Kurutma',
        Durum: 'Bos'
    }, { merge: true });
}

await batch.commit();
console.log('24 makine Firestore machines koleksiyonuna yazildi.');
