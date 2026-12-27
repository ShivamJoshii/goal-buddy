import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import * as fbAuth from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, onSnapshot } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { connectStorageEmulator, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { Platform } from 'react-native';
import type { Db, Game, Store } from './types';

// Server-backed store. Reads come straight from the squad's document, live.
// Every change goes through the `act` server function (functions/src/index.ts).
// Expo only fills these in when each is written out in full.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
// Set to a host name (e.g. "localhost") to use the local emulators.
const emulator = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
export const hasServer = !!config.projectId;

function start() {
  const app = getApps()[0] ?? initializeApp(config);
  const fresh = getApps().length === 1 && !(globalThis as any).__keptReady;
  let auth: fbAuth.Auth;
  if (fresh && Platform.OS !== 'web') {
    // Keeps people signed in between app launches on a phone.
    const persistence = (fbAuth as any).getReactNativePersistence?.(AsyncStorage);
    auth = persistence ? fbAuth.initializeAuth(app, { persistence }) : fbAuth.getAuth(app);
  } else {
    auth = fbAuth.getAuth(app);
  }
  const fs = getFirestore(app);
  const fn = getFunctions(app);
  const st = getStorage(app);
  if (fresh && emulator) {
    fbAuth.connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(fs, emulator, 8080);
    connectFunctionsEmulator(fn, emulator, 5001);
    connectStorageEmulator(st, emulator, 9199);
  }
  (globalThis as any).__keptReady = true;
  return { auth, fs, fn, st };
}

let cached: ReturnType<typeof start> | null = null;
const fb = () => (cached ??= start());

async function uid() {
  const { auth } = fb();
  await auth.authStateReady();
  // Placeholder sign-in until Sign in with Apple is wired.
  if (!auth.currentUser) await fbAuth.signInAnonymously(auth);
  return auth.currentUser!.uid;
}

const toDb = (game: Game | null | undefined, me: string): Db | null => {
  if (!game) return null;
  const { memberUids, ...rest } = game as Game & { memberUids?: string[] };
  return { ...rest, meId: me };
};

async function squadId(me: string) {
  const snap = await getDoc(doc(fb().fs, 'users', me));
  return snap.data()?.squadId as string | undefined;
}

async function call(action: string, payload: Record<string, unknown> = {}): Promise<Db> {
  const me = await uid();
  try {
    const res = await httpsCallable(fb().fn, 'act')({ action, ...payload });
    const db = toDb(res.data as Game, me);
    if (!db) throw new Error('No squad yet');
    return db;
  } catch (e: any) {
    throw new Error(e?.message ?? 'Something went wrong');
  }
}

export const firebaseStore: Store = {
  async load() {
    const me = await uid();
    const id = await squadId(me);
    if (!id) return null;
    const snap = await getDoc(doc(fb().fs, 'squads', id));
    return toDb(snap.data() as Game | undefined, me);
  },

  subscribe(onChange) {
    let stop = () => {};
    let cancelled = false;
    (async () => {
      const me = await uid();
      const id = await squadId(me);
      if (!id || cancelled) return;
      stop = onSnapshot(doc(fb().fs, 'squads', id), (snap) => onChange(toDb(snap.data() as Game | undefined, me)));
    })().catch(() => {});
    return () => {
      cancelled = true;
      stop();
    };
  },

  createSquad: (input) => call('create', input),
  joinSquad: (input) => call('join', input),
  publishGoal: (input) => call('publishGoal', input),
  watchGoal: (goalId) => call('watchGoal', { goalId }),

  async postCheckin({ goalId, photoUri, note }) {
    const me = await uid();
    let url: string | null = null;
    if (photoUri) {
      const id = await squadId(me);
      const blob = await (await fetch(photoUri)).blob();
      const file = ref(fb().st, `proof/${id}/${me}/${goalId}-${Date.now()}.jpg`);
      await uploadBytes(file, blob, { contentType: blob.type || 'image/jpeg' });
      url = await getDownloadURL(file);
    }
    return call('postCheckin', { goalId, photoUri: url, note });
  },

  vote: (checkinId, value) => call('vote', { checkinId, value }),
  closeWeek: () => call('endWeek'),

  async reset() {
    await uid();
    await httpsCallable(fb().fn, 'act')({ action: 'leave' });
  },
};
