import {deleteApp, getApps, initializeApp, type FirebaseApp} from 'firebase/app';
import {getDatabase, off, onValue, ref, set, type Database} from 'firebase/database';
import {normalizeDatabase} from '../storage/localDatabase';
import type {FirebaseConfigSettings, LoungeDatabase} from '../types/lounge';

let activeApp: FirebaseApp | null = null;
let activeDb: Database | null = null;
let activeConfigKey = '';

function makeConfigKey(cfg: FirebaseConfigSettings): string {
  return JSON.stringify({
    apiKey: cfg.apiKey.trim(),
    authDomain: cfg.authDomain.trim(),
    databaseURL: cfg.databaseURL.trim(),
    projectId: cfg.projectId.trim(),
    appId: cfg.appId.trim(),
    loungeSyncId: cfg.loungeSyncId.trim(),
  });
}

export function isFirebaseConfigComplete(cfg: FirebaseConfigSettings): boolean {
  return Boolean(
    cfg.enabled &&
      cfg.apiKey.trim() &&
      cfg.databaseURL.trim() &&
      cfg.projectId.trim() &&
      cfg.loungeSyncId.trim(),
  );
}

function sanitizeSyncId(syncId: string): string {
  return syncId.trim().replace(/[.#$/[\]]/g, '_') || 'default-lounge';
}

export async function connectFirebaseRealtime(
  cfg: FirebaseConfigSettings,
  onRemoteUpdate: (db: LoungeDatabase) => void,
  onStatus: (status: 'disabled' | 'connecting' | 'connected' | 'error', message?: string) => void,
): Promise<() => void> {
  if (!isFirebaseConfigComplete(cfg)) {
    onStatus('disabled');
    return () => {};
  }

  const nextKey = makeConfigKey(cfg);
  onStatus('connecting');

  try {
    if (activeApp && activeConfigKey !== nextKey) {
      await deleteApp(activeApp).catch(() => {});
      activeApp = null;
      activeDb = null;
    }

    if (!activeApp) {
      const existing = getApps().find((a) => a.name === 'inplay-rtdb');
      if (existing) {
        await deleteApp(existing).catch(() => {});
      }
      activeApp = initializeApp(
        {
          apiKey: cfg.apiKey.trim(),
          authDomain: cfg.authDomain.trim() || undefined,
          databaseURL: cfg.databaseURL.trim(),
          projectId: cfg.projectId.trim(),
          storageBucket: cfg.storageBucket.trim() || undefined,
          messagingSenderId: cfg.messagingSenderId.trim() || undefined,
          appId: cfg.appId.trim() || undefined,
        },
        'inplay-rtdb',
      );
      activeDb = getDatabase(activeApp);
      activeConfigKey = nextKey;
    }

    if (!activeDb) {
      throw new Error('تعذر تهيئة قاعدة بيانات Firebase');
    }

    const path = `lounges/${sanitizeSyncId(cfg.loungeSyncId)}/state`;
    const stateRef = ref(activeDb, path);
    const connectedRef = ref(activeDb, '.info/connected');

    const handleConnected = (snap: {val: () => unknown}) => {
      if (snap.val() === true) {
        onStatus('connected');
      } else {
        onStatus('connecting', 'جاري الاتصال بالسحابة...');
      }
    };

    const handleValue = (snap: {val: () => unknown}) => {
      const val = snap.val();
      if (val && typeof val === 'object') {
        onRemoteUpdate(normalizeDatabase(val as Partial<LoungeDatabase>));
      }
      onStatus('connected');
    };

    const handleError = (err: Error) => {
      onStatus('error', err.message || 'خطأ في اتصال Firebase');
    };

    onValue(connectedRef, handleConnected);
    onValue(stateRef, handleValue, handleError);

    return () => {
      off(connectedRef, 'value', handleConnected);
      off(stateRef, 'value', handleValue);
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'فشل الاتصال بـ Firebase';
    onStatus('error', msg);
    return () => {};
  }
}

export async function pushDatabaseToFirebase(
  cfg: FirebaseConfigSettings,
  db: LoungeDatabase,
): Promise<{ok: boolean; error?: string}> {
  if (!isFirebaseConfigComplete(cfg) || !activeDb) {
    return {ok: false, error: 'Firebase غير متصل'};
  }
  try {
    const path = `lounges/${sanitizeSyncId(cfg.loungeSyncId)}/state`;
    const stateRef = ref(activeDb, path);
    // Strip undefined values completely before RTDB write
    const sanitized = JSON.parse(JSON.stringify(db)) as LoungeDatabase;
    await set(stateRef, sanitized);
    return {ok: true};
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'فشل رفع التحديث إلى Firebase';
    return {ok: false, error: msg};
  }
}
