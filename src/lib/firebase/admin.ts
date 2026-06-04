import 'server-only';

let adminApp: import('firebase-admin/app').App | null = null;
let _adminAuth: import('firebase-admin/auth').Auth | null = null;
let _adminDb: import('firebase-admin/firestore').Firestore | null = null;

function initAdmin() {
  if (adminApp) return;

  const { initializeApp, getApps, cert } = require('firebase-admin/app');
  const existing = getApps();
  if (existing.length > 0) {
    adminApp = existing[0];
  } else {
    adminApp = initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }
}

export const adminAuth: import('firebase-admin/auth').Auth = new Proxy({} as import('firebase-admin/auth').Auth, {
  get(_target, prop) {
    initAdmin();
    const { getAuth } = require('firebase-admin/auth');
    return getAuth(adminApp)[prop as keyof import('firebase-admin/auth').Auth];
  },
});

export const adminDb: import('firebase-admin/firestore').Firestore = new Proxy({} as import('firebase-admin/firestore').Firestore, {
  get(_target, prop) {
    initAdmin();
    const { getFirestore } = require('firebase-admin/firestore');
    return getFirestore(adminApp)[prop as keyof import('firebase-admin/firestore').Firestore];
  },
});
