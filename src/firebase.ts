// The Firebase project that keeps the students' accounts and progress.
// Paste the "firebaseConfig" values from the Firebase console here. They are
// not secret: they only say which project this is. What protects the data is
// firestore.rules. Accounts stay hidden on the site while this is null.
export interface FirebaseConfig { apiKey: string; authDomain: string; projectId: string; appId: string }

const live: FirebaseConfig | null = null;

/** `VITE_EMULATOR=1` uses Firebase's local test emulator (see README). */
export const emulator = !!import.meta.env.VITE_EMULATOR;
export const config: FirebaseConfig | null = emulator ? { apiKey: 'test', authDomain: 'localhost', projectId: 'demo-robot-explorer', appId: 'test' } : live;
