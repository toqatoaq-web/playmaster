import type {ConsoleType, ConsoleUnit, LoungeDatabase, LoungeSettings} from '../types/lounge';

const DB_NAME = 'inplay_lounge_db_v1';
const STORE_NAME = 'lounge_state';
const RECORD_KEY = 'primary';
const LS_FALLBACK_KEY = 'inplay_lounge_state_v1';
const BROADCAST_CHANNEL_NAME = 'inplay_lounge_sync_channel';

export function getEnvFirebaseDefaults() {
  const env = import.meta.env;
  const apiKey = (env.VITE_FIREBASE_API_KEY as string) || '';
  const databaseURL = (env.VITE_FIREBASE_DATABASE_URL as string) || '';
  const projectId = (env.VITE_FIREBASE_PROJECT_ID as string) || '';
  const hasRequired = Boolean(apiKey && databaseURL && projectId);

  return {
    enabled: hasRequired,
    apiKey,
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string) || '',
    databaseURL,
    projectId,
    storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET as string) || '',
    messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || '',
    appId: (env.VITE_FIREBASE_APP_ID as string) || '',
    loungeSyncId: ((env.VITE_LOUNGE_SYNC_ID as string) || 'default-lounge').trim() || 'default-lounge',
  };
}

export function createDefaultSettings(): LoungeSettings {
  return {
    loungeName: 'inPlay Lounge',
    currency: 'ج.م',
    soundEnabled: true,
    receiptPaperSize: '80mm',
    bridgeWsUrl: 'ws://localhost:8765',
    showTvTimerBar: true,
    setupCompleted: false,
    firebase: getEnvFirebaseDefaults(),
    security: {
      pinEnabled: false,
      adminPinHash: '',
      cashierPinHash: '',
    },
  };
}

export function createInitialEmptyDatabase(): LoungeDatabase {
  return {
    updatedAt: 0,
    settings: createDefaultSettings(),
    consoles: [],
    cafeItems: [],
    invoices: [],
    reservations: [],
    shifts: [],
    auditLogs: [],
  };
}

export function createConsoleUnitsBatch(params: {
  ps5Count: number;
  ps5SingleRate: number;
  ps5MultiRate: number;
  ps5VipCount: number;
  ps5VipSingleRate: number;
  ps5VipMultiRate: number;
  ps4Count: number;
  ps4SingleRate: number;
  ps4MultiRate: number;
  billiardCount: number;
  billiardSingleRate: number;
  billiardMultiRate: number;
}): ConsoleUnit[] {
  const units: ConsoleUnit[] = [];

  const pushUnits = (
    count: number,
    type: ConsoleType,
    prefix: string,
    idPrefix: string,
    singleRate: number,
    multiRate: number,
  ) => {
    for (let i = 1; i <= count; i++) {
      units.push({
        id: `${idPrefix}-${i}`,
        name: `${prefix}-${i}`,
        type,
        singleHourlyRate: singleRate,
        multiHourlyRate: multiRate,
        hardware: {
          ipAddress: '',
          binLoaderPort: 9090,
          ftpPort: 2121,
          tvWebhookStartUrl: '',
          tvWebhookStopUrl: '',
          autoControllerSwitch: true,
        },
        activeSession: null,
      });
    }
  };

  pushUnits(params.ps5Count, 'PS5', 'PS5', 'ps5', params.ps5SingleRate, params.ps5MultiRate);
  pushUnits(
    params.ps5VipCount,
    'PS5_VIP',
    'VIP',
    'ps5-vip',
    params.ps5VipSingleRate,
    params.ps5VipMultiRate,
  );
  pushUnits(params.ps4Count, 'PS4', 'PS4', 'ps4', params.ps4SingleRate, params.ps4MultiRate);
  pushUnits(
    params.billiardCount,
    'BILLIARD',
    'Billiard',
    'billiard',
    params.billiardSingleRate,
    params.billiardMultiRate,
  );

  return units;
}

/**
 * Ensures arrays remain valid arrays after Firebase RTDB or JSON deserialization.
 */
export function normalizeDatabase(raw: Partial<LoungeDatabase> | null | undefined): LoungeDatabase {
  const base = createInitialEmptyDatabase();
  if (!raw || typeof raw !== 'object') return base;

  const toArray = <T,>(val: unknown): T[] => {
    if (Array.isArray(val)) return val as T[];
    if (val && typeof val === 'object') return Object.values(val) as T[];
    return [];
  };

  const consoles = toArray<ConsoleUnit>(raw.consoles).map((c) => {
    const active = c.activeSession
      ? {
          ...c.activeSession,
          segments: toArray<LoungeDatabase['consoles'][number]['activeSession'] extends infer S
            ? S extends {segments: (infer Seg)[]}
              ? Seg
              : never
            : never>(c.activeSession.segments),
          orders: toArray<LoungeDatabase['invoices'][number]['orders'][number]>(
            c.activeSession.orders,
          ),
        }
      : null;

    return {
      ...c,
      hardware: {
        ipAddress: c.hardware?.ipAddress || '',
        binLoaderPort: Number(c.hardware?.binLoaderPort) || 9090,
        ftpPort: Number(c.hardware?.ftpPort) || 2121,
        tvWebhookStartUrl: c.hardware?.tvWebhookStartUrl || '',
        tvWebhookStopUrl: c.hardware?.tvWebhookStopUrl || '',
        autoControllerSwitch: c.hardware?.autoControllerSwitch ?? true,
      },
      activeSession: active,
    };
  });

  const shifts = toArray<LoungeDatabase['shifts'][number]>(raw.shifts).map((s) => ({
    ...s,
    expenses: toArray<LoungeDatabase['shifts'][number]['expenses'][number]>(s.expenses),
  }));

  const invoices = toArray<LoungeDatabase['invoices'][number]>(raw.invoices).map((inv) => ({
    ...inv,
    orders: toArray<LoungeDatabase['invoices'][number]['orders'][number]>(inv.orders),
    segmentsSummary: toArray<LoungeDatabase['invoices'][number]['segmentsSummary'][number]>(
      inv.segmentsSummary,
    ),
  }));

  return {
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    settings: {
      ...base.settings,
      ...(raw.settings || {}),
      firebase: {
        ...base.settings.firebase,
        ...(raw.settings?.firebase || {}),
      },
      security: {
        ...base.settings.security,
        ...(raw.settings?.security || {}),
      },
    },
    consoles,
    cafeItems: toArray<LoungeDatabase['cafeItems'][number]>(raw.cafeItems),
    invoices,
    reservations: toArray<LoungeDatabase['reservations'][number]>(raw.reservations),
    shifts,
    auditLogs: toArray<LoungeDatabase['auditLogs'][number]>(raw.auditLogs),
  };
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function loadLocalDatabase(): Promise<LoungeDatabase> {
  try {
    const db = await openIndexedDb();
    const result = await new Promise<LoungeDatabase | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve((req.result as LoungeDatabase) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) {
      return normalizeDatabase(result);
    }
  } catch {
    // Fall back to localStorage below
  }

  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return normalizeDatabase(JSON.parse(raw) as Partial<LoungeDatabase>);
    }
  } catch {
    // Ignore storage read errors
  }

  return createInitialEmptyDatabase();
}

export async function saveLocalDatabase(data: LoungeDatabase): Promise<{ok: boolean; error?: string}> {
  const cleanPayload = JSON.parse(JSON.stringify(data)) as LoungeDatabase;

  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(cleanPayload, RECORD_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Continue to localStorage backup
  }

  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(cleanPayload));
    return {ok: true};
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Storage quota exceeded';
    return {ok: false, error: message};
  }
}

export function createSyncChannel(
  onReceive: (db: LoungeDatabase) => void,
): {post: (db: LoungeDatabase) => void; close: () => void} {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
    return {
      post: () => {},
      close: () => {},
    };
  }

  const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent<LoungeDatabase>) => {
    if (event.data && typeof event.data === 'object') {
      onReceive(normalizeDatabase(event.data));
    }
  };

  return {
    post: (db: LoungeDatabase) => {
      try {
        channel.postMessage(JSON.parse(JSON.stringify(db)));
      } catch {
        // Ignore broadcast error
      }
    },
    close: () => channel.close(),
  };
}
