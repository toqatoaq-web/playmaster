import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BarChart3,
  CalendarClock,
  Cloud,
  Coffee,
  Gamepad2,
  HardDrive,
  Lock,
  Moon,
  Network,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
} from 'lucide-react';
import {
  LanBridgeClient,
  type BridgeControllerEvent,
} from './bridgeGenerator/bridgeTemplate';
import {BrandLogoMark} from './components/ConsoleArtwork';
import {PinGateModal} from './components/PinGateModal';
import {PrintReceiptModal} from './components/PrintReceiptModal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {
  CheckoutModal,
  ExtendSessionModal,
  SessionCafeModal,
  StartSessionModal,
  TransferSessionModal,
} from './components/SessionModals';
import {SetupWizard} from './components/SetupWizard';
import {
  connectFirebaseRealtime,
  isFirebaseConfigComplete,
  pushDatabaseToFirebase,
} from './firebaseSync/realtimeDb';
import {
  createInitialEmptyDatabase,
  createSyncChannel,
  loadLocalDatabase,
  saveLocalDatabase,
} from './storage/localDatabase';
import type {
  AppTab,
  CafeItem,
  ConnectionState,
  ConsoleUnit,
  InvoiceRecord,
  LoungeDatabase,
  LoungeSettings,
  PaymentMethod,
  PlayMode,
  ShiftRecord,
  UserRole,
} from './types/lounge';
import {
  playReservationAlert,
  playSessionExpiredAlert,
  playSessionStartChime,
} from './utils/audio';
import {
  computeSessionBilling,
  createNewSession,
  extendSessionDuration,
  generateId,
  roundMoney,
  switchSessionMode,
  toggleSessionPause,
} from './utils/billing';
import {formatArabicClock12} from './utils/format';
import {BridgeView} from './views/BridgeView';
import {CafeView} from './views/CafeView';
import {LoungeView} from './views/LoungeView';
import {MobileOwnerView} from './views/MobileOwnerView';
import {ReportsView} from './views/ReportsView';
import {ReservationsView} from './views/ReservationsView';
import {SettingsView} from './views/SettingsView';
import {ShiftsView} from './views/ShiftsView';
import {TvDisplayView} from './views/TvDisplayView';

function parseHashRoute(hash: string): {
  mode: 'cashier' | 'mobile' | 'display';
  displayConsoleId?: string;
} {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (clean.startsWith('display/')) {
    const id = decodeURIComponent(clean.slice('display/'.length)).trim();
    return {mode: 'display', displayConsoleId: id};
  }
  if (clean === 'mobile') {
    return {mode: 'mobile'};
  }
  return {mode: 'cashier'};
}

export default function App() {
  const [database, setDatabase] = useState<LoungeDatabase>(createInitialEmptyDatabase);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('lounge');
  const [hashStr, setHashStr] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash : '',
  );

  // Cashier defaults to dark, Mobile Owner defaults to light
  const [cashierTheme, setCashierTheme] = useState<'dark' | 'light'>('dark');
  const [mobileTheme, setMobileTheme] = useState<'light' | 'dark'>('light');
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [showPinModal, setShowPinModal] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    cloud: 'disabled',
    bridge: 'disconnected',
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });

  // Modals State
  const [startTarget, setStartTarget] = useState<ConsoleUnit | null>(null);
  const [cafeTarget, setCafeTarget] = useState<ConsoleUnit | null>(null);
  const [extendTarget, setExtendTarget] = useState<ConsoleUnit | null>(null);
  const [transferTarget, setTransferTarget] = useState<ConsoleUnit | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<ConsoleUnit | null>(null);
  const [printInvoice, setPrintInvoice] = useState<InvoiceRecord | null>(null);
  const [printShiftReport, setPrintShiftReport] = useState<{
    shift: ShiftRecord;
    cashSales: number;
    instapaySales: number;
    vodafoneSales: number;
    totalSales: number;
    totalExpenses: number;
    invoiceCount: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const syncChannelRef = useRef<{post: (db: LoungeDatabase) => void; close: () => void} | null>(null);
  const bridgeClientRef = useRef<LanBridgeClient | null>(null);
  const dbRef = useRef<LoungeDatabase>(database);
  dbRef.current = database;

  const notifiedExpiredRef = useRef<Set<string>>(new Set());
  const notifiedReservationRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  // Sync HTML dark class with Cashier theme when not in Mobile view
  const route = parseHashRoute(hashStr);
  useEffect(() => {
    if (route.mode === 'cashier') {
      document.documentElement.classList.toggle('dark', cashierTheme === 'dark');
    } else if (route.mode === 'display') {
      document.documentElement.classList.add('dark');
    }
  }, [cashierTheme, route.mode]);

  // Listen to hash changes
  useEffect(() => {
    const onHash = () => setHashStr(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Online / Offline listener
  useEffect(() => {
    const onOnline = () => setConnectionState((s) => ({...s, online: true}));
    const onOffline = () => setConnectionState((s) => ({...s, online: false}));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // 1-second timestamp tick
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load local database + BroadcastChannel on mount
  useEffect(() => {
    let mounted = true;
    void loadLocalDatabase().then((loaded) => {
      if (!mounted) return;
      setDatabase(loaded);
      setIsLoaded(true);
    });

    const channel = createSyncChannel((incoming) => {
      if (incoming.updatedAt > dbRef.current.updatedAt) {
        setDatabase(incoming);
        void saveLocalDatabase(incoming);
      }
    });
    syncChannelRef.current = channel;

    return () => {
      mounted = false;
      channel.close();
    };
  }, []);

  // Central atomic commit helper (local + BroadcastChannel + Firebase RTDB)
  const commitDatabase = useCallback((updater: (prev: LoungeDatabase) => LoungeDatabase) => {
    setDatabase((prev) => {
      const next = {
        ...updater(prev),
        updatedAt: Date.now(),
      };
      void saveLocalDatabase(next);
      syncChannelRef.current?.post(next);
      if (isFirebaseConfigComplete(next.settings.firebase)) {
        void pushDatabaseToFirebase(next.settings.firebase, next);
      }
      return next;
    });
  }, []);

  // Firebase Realtime Database Listener
  const firebaseKey = JSON.stringify(database.settings.firebase);
  useEffect(() => {
    if (!isLoaded) return;
    const cfg = database.settings.firebase;
    if (!isFirebaseConfigComplete(cfg)) {
      setConnectionState((s) => ({...s, cloud: 'disabled', cloudMessage: undefined}));
      return;
    }

    let cleanup = () => {};
    void connectFirebaseRealtime(
      cfg,
      (remoteDb) => {
        if (remoteDb.updatedAt > dbRef.current.updatedAt) {
          setDatabase(remoteDb);
          void saveLocalDatabase(remoteDb);
          syncChannelRef.current?.post(remoteDb);
        }
      },
      (status, message) => {
        setConnectionState((s) => ({...s, cloud: status, cloudMessage: message}));
      },
    ).then((unsub) => {
      cleanup = unsub;
    });

    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, firebaseKey]);

  // Real LAN Bridge WebSocket Client
  const handleBridgeControllerEvent = useCallback(
    (ev: BridgeControllerEvent) => {
      const target = dbRef.current.consoles.find((c) => c.id === ev.consoleId);
      if (!target || !target.activeSession || !target.hardware.autoControllerSwitch) return;
      const desiredMode: PlayMode = ev.controllersCount >= 3 ? 'multi' : 'single';
      commitDatabase((prev) => ({
        ...prev,
        consoles: prev.consoles.map((c) =>
          c.id === ev.consoleId && c.activeSession
            ? {
                ...c,
                activeSession: switchSessionMode(
                  c.activeSession,
                  desiredMode,
                  ev.controllersCount,
                  Date.now(),
                ),
              }
            : c,
        ),
      }));
      showToast(
        `${target.name}: تم التبديل تلقائياً إلى ${
          desiredMode === 'multi' ? 'مالتي' : 'فردي'
        } (${ev.controllersCount} دراعات)`,
      );
    },
    [commitDatabase, showToast],
  );

  useEffect(() => {
    if (!isLoaded) return;
    if (!bridgeClientRef.current) {
      bridgeClientRef.current = new LanBridgeClient(
        (status) => setConnectionState((s) => ({...s, bridge: status})),
        handleBridgeControllerEvent,
      );
    }
    bridgeClientRef.current.connect(database.settings.bridgeWsUrl);
    return () => {
      bridgeClientRef.current?.disconnect();
    };
  }, [isLoaded, database.settings.bridgeWsUrl, handleBridgeControllerEvent]);

  // Watch session expirations & upcoming 30-min reservations
  useEffect(() => {
    if (!isLoaded || route.mode === 'display') return;

    for (const c of database.consoles) {
      if (!c.activeSession) continue;
      const billing = computeSessionBilling(
        c.activeSession,
        c.singleHourlyRate,
        c.multiHourlyRate,
        nowMs,
      );
      if (billing.isExpired && !notifiedExpiredRef.current.has(c.activeSession.id)) {
        notifiedExpiredRef.current.add(c.activeSession.id);
        playSessionExpiredAlert(database.settings.soundEnabled);
        bridgeClientRef.current?.send({
          type: 'SESSION_EXPIRE',
          consoleId: c.id,
          consoleName: c.name,
        });
        showToast(`انتهى الوقت على جهاز ${c.name}`);
      }
    }

    for (const r of database.reservations) {
      if (r.status !== 'pending' || r.alertDismissed) continue;
      const diffMin = (r.scheduledAt - nowMs) / 60000;
      if (diffMin <= 30 && diffMin >= -15 && !notifiedReservationRef.current.has(r.id)) {
        notifiedReservationRef.current.add(r.id);
        playReservationAlert(database.settings.soundEnabled);
      }
    }
  }, [
    nowMs,
    isLoaded,
    route.mode,
    database.consoles,
    database.reservations,
    database.settings.soundEnabled,
    showToast,
  ]);

  // Audit Log helper
  const appendAudit = useCallback(
    (prev: LoungeDatabase, action: string, details: string) => [
      ...prev.auditLogs,
      {
        id: generateId('aud'),
        timestamp: Date.now(),
        actorRole: userRole,
        actorName: userRole === 'admin' ? 'المدير' : 'الكاشير',
        action,
        details,
      },
    ],
    [userRole],
  );

  // Session Handlers
  const handleStartSession = (
    consoleId: string,
    mode: PlayMode,
    durationMinutes: number | null,
    customerName?: string,
  ) => {
    const unit = database.consoles.find((c) => c.id === consoleId);
    if (!unit || unit.activeSession) return;

    const now = Date.now();
    const newSession = createNewSession(
      consoleId,
      mode,
      durationMinutes,
      now,
      customerName,
      database.settings.loungeName,
    );

    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === consoleId ? {...c, activeSession: newSession} : c,
      ),
    }));

    playSessionStartChime(database.settings.soundEnabled);
    bridgeClientRef.current?.send({
      type: 'SESSION_START',
      consoleId: unit.id,
      consoleName: unit.name,
      mode,
      durationLimitMinutes: durationMinutes,
      loungeName: database.settings.loungeName,
    });
    setStartTarget(null);
  };

  const handleSwitchMode = (consoleId: string, mode: PlayMode) => {
    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === consoleId && c.activeSession
          ? {
              ...c,
              activeSession: switchSessionMode(
                c.activeSession,
                mode,
                mode === 'multi' ? 4 : 2,
                Date.now(),
              ),
            }
          : c,
      ),
    }));

    bridgeClientRef.current?.send({
      type: 'MODE_CHANGE',
      consoleId,
      mode,
      controllersCount: mode === 'multi' ? 4 : 2,
    });
  };

  const handleTogglePause = (consoleId: string) => {
    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === consoleId && c.activeSession
          ? {...c, activeSession: toggleSessionPause(c.activeSession, Date.now())}
          : c,
      ),
    }));
  };

  const handleExtendSession = (consoleId: string, extraMinutes: number | null) => {
    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) => {
        if (c.id !== consoleId || !c.activeSession) return c;
        notifiedExpiredRef.current.delete(c.activeSession.id);
        return {
          ...c,
          activeSession: extendSessionDuration(c, extraMinutes, Date.now()),
        };
      }),
    }));
    setExtendTarget(null);
  };

  const handleRestartExpired = (consoleUnit: ConsoleUnit) => {
    if (!consoleUnit.activeSession) return;
    const prevMode = consoleUnit.activeSession.mode;
    const prevDuration = consoleUnit.activeSession.durationLimitMinutes;
    const prevOrders = consoleUnit.activeSession.orders;
    const now = Date.now();
    const restarted = createNewSession(
      consoleUnit.id,
      prevMode,
      prevDuration,
      now,
      consoleUnit.activeSession.customerName,
      database.settings.loungeName,
    );
    restarted.orders = prevOrders;

    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === consoleUnit.id ? {...c, activeSession: restarted} : c,
      ),
      auditLogs: appendAudit(
        prev,
        'إعادة تشغيل جلسة',
        `تمت إعادة تشغيل ${consoleUnit.name} بنفس المدة (${prevDuration || 'مفتوح'})`,
      ),
    }));
    playSessionStartChime(database.settings.soundEnabled);
  };

  const handleTransferSession = (sourceId: string, targetId: string) => {
    commitDatabase((prev) => {
      const source = prev.consoles.find((c) => c.id === sourceId);
      const target = prev.consoles.find((c) => c.id === targetId);
      if (!source?.activeSession || !target || target.activeSession) return prev;

      const movedSession = {
        ...source.activeSession,
        consoleId: targetId,
      };
      return {
        ...prev,
        consoles: prev.consoles.map((c) => {
          if (c.id === sourceId) return {...c, activeSession: null};
          if (c.id === targetId) return {...c, activeSession: movedSession};
          return c;
        }),
        auditLogs: appendAudit(
          prev,
          'نقل جلسة',
          `نقل الجلسة من ${source.name} إلى ${target.name}`,
        ),
      };
    });
    setTransferTarget(null);
    showToast('تم نقل الجلسة بنجاح');
  };

  const handleAddOrderToConsole = (consoleId: string, cafeItemId: string, quantity: number) => {
    const item = database.cafeItems.find((i) => i.id === cafeItemId);
    if (!item || item.stock < quantity) {
      showToast('الكمية المطلوبة غير متوفرة في المخزون');
      return;
    }

    const now = Date.now();
    commitDatabase((prev) => ({
      ...prev,
      cafeItems: prev.cafeItems.map((i) =>
        i.id === cafeItemId ? {...i, stock: Math.max(0, i.stock - quantity)} : i,
      ),
      consoles: prev.consoles.map((c) => {
        if (c.id !== consoleId || !c.activeSession) return c;
        return {
          ...c,
          activeSession: {
            ...c.activeSession,
            orders: [
              ...c.activeSession.orders,
              {
                id: generateId('ord'),
                cafeItemId: item.id,
                name: item.name,
                unitPrice: item.price,
                quantity,
                addedAt: now,
              },
            ],
            lastDisplayEvent: {
              type: 'cafe',
              message: `تم إضافة طلب: ${item.name} × ${quantity}`,
              at: now,
            },
          },
        };
      }),
    }));
  };

  const handleRemoveOrderFromConsole = (consoleId: string, orderId: string) => {
    commitDatabase((prev) => {
      const unit = prev.consoles.find((c) => c.id === consoleId);
      const ord = unit?.activeSession?.orders.find((o) => o.id === orderId);
      if (!ord) return prev;

      return {
        ...prev,
        cafeItems: prev.cafeItems.map((i) =>
          i.id === ord.cafeItemId ? {...i, stock: i.stock + ord.quantity} : i,
        ),
        consoles: prev.consoles.map((c) => {
          if (c.id !== consoleId || !c.activeSession) return c;
          return {
            ...c,
            activeSession: {
              ...c.activeSession,
              orders: c.activeSession.orders.filter((o) => o.id !== orderId),
            },
          };
        }),
        auditLogs: appendAudit(
          prev,
          'إلغاء صنف من جلسة',
          `إلغاء ${ord.name} × ${ord.quantity} من ${unit?.name || ''}`,
        ),
      };
    });
  };

  const handleConfirmCheckout = (
    consoleUnit: ConsoleUnit,
    params: {paymentMethod: PaymentMethod; discount: number; printAfter: boolean},
  ) => {
    if (!consoleUnit.activeSession) return;
    const now = Date.now();
    const billing = computeSessionBilling(
      consoleUnit.activeSession,
      consoleUnit.singleHourlyRate,
      consoleUnit.multiHourlyRate,
      now,
    );

    const openShift = database.shifts.find((s) => s.status === 'open') || null;
    const invoiceNum = `${new Date(now).toISOString().slice(2, 10).replace(/-/g, '')}-${String(
      database.invoices.length + 1,
    ).padStart(3, '0')}`;

    const invoice: InvoiceRecord = {
      id: generateId('inv'),
      invoiceNumber: invoiceNum,
      type: 'session',
      consoleId: consoleUnit.id,
      consoleName: consoleUnit.name,
      startedAt: consoleUnit.activeSession.startedAt,
      closedAt: now,
      activePlaySeconds: billing.elapsedSeconds,
      segmentsSummary: billing.segmentsSummary,
      playCost: billing.playCost,
      cafeCost: billing.cafeCost,
      discount: params.discount,
      totalAmount: roundMoney(Math.max(0, billing.totalCost - params.discount)),
      paymentMethod: params.paymentMethod,
      orders: consoleUnit.activeSession.orders,
      shiftId: openShift?.id || null,
      cashierName: openShift?.cashierName || (userRole === 'admin' ? 'المدير' : 'الكاشير'),
    };

    notifiedExpiredRef.current.delete(consoleUnit.activeSession.id);

    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === consoleUnit.id ? {...c, activeSession: null} : c,
      ),
      invoices: [...prev.invoices, invoice],
      auditLogs:
        params.discount > 0
          ? appendAudit(
              prev,
              'تطبيق خصم فاتورة',
              `خصم ${params.discount} ${prev.settings.currency} على فاتورة #${invoice.invoiceNumber}`,
            )
          : prev.auditLogs,
    }));

    bridgeClientRef.current?.send({
      type: 'SESSION_END',
      consoleId: consoleUnit.id,
      consoleName: consoleUnit.name,
    });

    setCheckoutTarget(null);
    if (params.printAfter) {
      setPrintInvoice(invoice);
    }
    showToast(`تم تحصيل فاتورة #${invoice.invoiceNumber} وإغلاق ${consoleUnit.name}`);
  };

  const handleCompleteTakeawayOrder = (params: {
    items: {cafeItemId: string; quantity: number}[];
    paymentMethod: PaymentMethod;
    discount: number;
  }) => {
    const now = Date.now();
    const openShift = database.shifts.find((s) => s.status === 'open') || null;
    const orders = params.items
      .map((entry) => {
        const item = database.cafeItems.find((i) => i.id === entry.cafeItemId);
        if (!item) return null;
        return {
          id: generateId('ord'),
          cafeItemId: item.id,
          name: item.name,
          unitPrice: item.price,
          quantity: entry.quantity,
          addedAt: now,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (orders.length === 0) return;

    const cafeCost = roundMoney(orders.reduce((s, o) => s + o.unitPrice * o.quantity, 0));
    const invoiceNum = `${new Date(now).toISOString().slice(2, 10).replace(/-/g, '')}-${String(
      database.invoices.length + 1,
    ).padStart(3, '0')}`;

    const invoice: InvoiceRecord = {
      id: generateId('inv'),
      invoiceNumber: invoiceNum,
      type: 'takeaway',
      startedAt: now,
      closedAt: now,
      activePlaySeconds: 0,
      segmentsSummary: [],
      playCost: 0,
      cafeCost,
      discount: params.discount,
      totalAmount: roundMoney(Math.max(0, cafeCost - params.discount)),
      paymentMethod: params.paymentMethod,
      orders,
      shiftId: openShift?.id || null,
      cashierName: openShift?.cashierName || (userRole === 'admin' ? 'المدير' : 'الكاشير'),
    };

    commitDatabase((prev) => ({
      ...prev,
      cafeItems: prev.cafeItems.map((ci) => {
        const used = params.items.find((x) => x.cafeItemId === ci.id);
        return used ? {...ci, stock: Math.max(0, ci.stock - used.quantity)} : ci;
      }),
      invoices: [...prev.invoices, invoice],
    }));

    setPrintInvoice(invoice);
    showToast(`تم إصدار فاتورة تيك أواي #${invoice.invoiceNumber}`);
  };

  // Shift Handlers
  const handleOpenShift = (cashierName: string, openingCash: number) => {
    const newShift: ShiftRecord = {
      id: generateId('shf'),
      cashierName,
      openedAt: Date.now(),
      closedAt: null,
      openingCash,
      expenses: [],
      actualClosingCash: null,
      expectedClosingCash: null,
      cashDifference: null,
      status: 'open',
    };
    commitDatabase((prev) => ({
      ...prev,
      shifts: [...prev.shifts, newShift],
      auditLogs: appendAudit(prev, 'فتح وردية', `فتح وردية بواسطة ${cashierName} برصيد ${openingCash}`),
    }));
    showToast('تم فتح الوردية بنجاح');
  };

  const handleAddExpense = (title: string, amount: number) => {
    commitDatabase((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) =>
        s.status === 'open'
          ? {
              ...s,
              expenses: [
                ...s.expenses,
                {
                  id: generateId('exp'),
                  title,
                  amount,
                  createdAt: Date.now(),
                  byUser: s.cashierName,
                },
              ],
            }
          : s,
      ),
      auditLogs: appendAudit(prev, 'مصروف وردية', `${title}: ${amount}`),
    }));
  };

  const buildShiftReportData = (shift: ShiftRecord) => {
    const shiftInvoices = database.invoices.filter((i) => i.shiftId === shift.id);
    const cashSales = shiftInvoices
      .filter((i) => i.paymentMethod === 'cash')
      .reduce((s, i) => s + i.totalAmount, 0);
    const instapaySales = shiftInvoices
      .filter((i) => i.paymentMethod === 'instapay')
      .reduce((s, i) => s + i.totalAmount, 0);
    const vodafoneSales = shiftInvoices
      .filter((i) => i.paymentMethod === 'vodafone_cash')
      .reduce((s, i) => s + i.totalAmount, 0);
    const totalExpenses = shift.expenses.reduce((s, e) => s + e.amount, 0);

    return {
      shift,
      cashSales,
      instapaySales,
      vodafoneSales,
      totalSales: cashSales + instapaySales + vodafoneSales,
      totalExpenses,
      invoiceCount: shiftInvoices.length,
    };
  };

  const handleCloseShift = (actualClosingCash: number) => {
    const openShift = database.shifts.find((s) => s.status === 'open');
    if (!openShift) return;

    const report = buildShiftReportData(openShift);
    const expectedClosingCash = roundMoney(
      openShift.openingCash + report.cashSales - report.totalExpenses,
    );
    const cashDifference = roundMoney(actualClosingCash - expectedClosingCash);

    const closedShift: ShiftRecord = {
      ...openShift,
      closedAt: Date.now(),
      actualClosingCash,
      expectedClosingCash,
      cashDifference,
      status: 'closed',
    };

    commitDatabase((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => (s.id === openShift.id ? closedShift : s)),
      auditLogs: appendAudit(
        prev,
        'إغلاق وردية',
        `جرد الدرج الفعلي: ${actualClosingCash} (الفرق: ${cashDifference})`,
      ),
    }));

    setPrintShiftReport({...report, shift: closedShift});
    showToast('تم إغلاق الوردية بنجاح');
  };

  // Reservations Handlers
  const handleConvertReservation = (reservationId: string) => {
    const res = database.reservations.find((r) => r.id === reservationId);
    if (!res || res.status !== 'pending') return;
    const unit = database.consoles.find((c) => c.id === res.consoleId);
    if (!unit) return;
    if (unit.activeSession) {
      showToast(`الجهاز ${unit.name} مشغول حالياً — يرجى إنهاؤه أو نقله أولاً`);
      return;
    }

    const now = Date.now();
    const session = createNewSession(
      unit.id,
      res.mode,
      res.durationMinutes,
      now,
      res.customerName,
      database.settings.loungeName,
    );

    commitDatabase((prev) => ({
      ...prev,
      consoles: prev.consoles.map((c) =>
        c.id === unit.id ? {...c, activeSession: session} : c,
      ),
      reservations: prev.reservations.map((r) =>
        r.id === reservationId ? {...r, status: 'converted'} : r,
      ),
    }));
    playSessionStartChime(database.settings.soundEnabled);
    showToast(`تم بدء جلسة الحجز على ${unit.name}`);
  };

  const openTvDisplayWindow = (consoleId: string) => {
    const url = `${window.location.origin}${window.location.pathname}#/display/${encodeURIComponent(
      consoleId,
    )}`;
    window.open(url, `inplay_tv_${consoleId}`, 'noopener');
  };

  // Live Clock (12h Arabic)
  const clock = useMemo(() => formatArabicClock12(new Date(nowMs)), [nowMs]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0B0C10] text-white flex items-center justify-center">
        <div className="text-sm font-bold text-[#F5B82E]">جاري تحميل النظام...</div>
      </div>
    );
  }

  // Dedicated TV Display Route (#/display/:consoleId)
  if (route.mode === 'display' && route.displayConsoleId) {
    return (
      <TvDisplayView
        consoleId={route.displayConsoleId}
        database={database}
        nowMs={nowMs}
      />
    );
  }

  // First-Run Clean Setup Wizard
  if (!database.settings.setupCompleted) {
    return (
      <SetupWizard
        onComplete={({loungeName, currency, consoles}) => {
          commitDatabase((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              loungeName,
              currency,
              setupCompleted: true,
            },
            consoles,
          }));
        }}
      />
    );
  }

  // Sync live console objects for open modals
  const liveStartTarget = startTarget
    ? database.consoles.find((c) => c.id === startTarget.id) || null
    : null;
  const liveCafeTarget = cafeTarget
    ? database.consoles.find((c) => c.id === cafeTarget.id) || null
    : null;
  const liveExtendTarget = extendTarget
    ? database.consoles.find((c) => c.id === extendTarget.id) || null
    : null;
  const liveTransferTarget = transferTarget
    ? database.consoles.find((c) => c.id === transferTarget.id) || null
    : null;
  const liveCheckoutTarget = checkoutTarget
    ? database.consoles.find((c) => c.id === checkoutTarget.id) || null
    : null;

  // Mobile Owner Live View (#/mobile)
  if (route.mode === 'mobile') {
    return (
      <>
        <MobileOwnerView
          database={database}
          nowMs={nowMs}
          mobileTheme={mobileTheme}
          onToggleMobileTheme={() =>
            setMobileTheme((t) => (t === 'light' ? 'dark' : 'light'))
          }
          onToggleSound={() =>
            commitDatabase((prev) => ({
              ...prev,
              settings: {...prev.settings, soundEnabled: !prev.settings.soundEnabled},
            }))
          }
          onExitMobileView={() => {
            window.location.hash = '#/';
          }}
          onOpenStart={setStartTarget}
          onSwitchMode={handleSwitchMode}
          onTogglePause={handleTogglePause}
          onOpenCafeOrder={setCafeTarget}
          onOpenExtend={setExtendTarget}
          onOpenCheckout={setCheckoutTarget}
        />

        {liveStartTarget && (
          <StartSessionModal
            consoleUnit={liveStartTarget}
            currency={database.settings.currency}
            onStart={(mode, mins, cust) =>
              handleStartSession(liveStartTarget.id, mode, mins, cust)
            }
            onClose={() => setStartTarget(null)}
          />
        )}
        {liveCafeTarget && (
          <SessionCafeModal
            consoleUnit={liveCafeTarget}
            cafeItems={database.cafeItems}
            currency={database.settings.currency}
            onAddOrder={(itemId, qty) =>
              handleAddOrderToConsole(liveCafeTarget.id, itemId, qty)
            }
            onRemoveOrder={(ordId) =>
              handleRemoveOrderFromConsole(liveCafeTarget.id, ordId)
            }
            onClose={() => setCafeTarget(null)}
          />
        )}
        {liveExtendTarget && (
          <ExtendSessionModal
            consoleUnit={liveExtendTarget}
            onExtend={(mins) => handleExtendSession(liveExtendTarget.id, mins)}
            onClose={() => setExtendTarget(null)}
          />
        )}
        {liveCheckoutTarget && (
          <CheckoutModal
            consoleUnit={liveCheckoutTarget}
            currency={database.settings.currency}
            nowMs={nowMs}
            userRole={userRole}
            onConfirmCheckout={(params) =>
              handleConfirmCheckout(liveCheckoutTarget, params)
            }
            onClose={() => setCheckoutTarget(null)}
          />
        )}
        <PrintReceiptModal
          loungeName={database.settings.loungeName}
          currency={database.settings.currency}
          paperSize={database.settings.receiptPaperSize}
          invoice={printInvoice}
          shiftReport={printShiftReport}
          onClose={() => {
            setPrintInvoice(null);
            setPrintShiftReport(null);
          }}
        />
      </>
    );
  }

  // Main Cashier Desktop / Tablet View
  const navTabs: {id: AppTab; label: string; icon: typeof Gamepad2}[] = [
    {id: 'lounge', label: 'الصالة / الغرف', icon: Gamepad2},
    {id: 'cafe', label: 'الكافيه وتيك أواي', icon: Coffee},
    {id: 'shifts', label: 'الشفتات والدرج', icon: Wallet},
    {id: 'reports', label: 'التقارير', icon: BarChart3},
    {id: 'reservations', label: 'الحجوزات', icon: CalendarClock},
    {id: 'bridge', label: 'ربط الأجهزة والشاشات', icon: Network},
    {id: 'settings', label: 'الإعدادات', icon: Settings},
  ];

  const connectionLabel =
    connectionState.cloud === 'connected'
      ? {text: 'متصل سحابياً', icon: Cloud, color: 'text-emerald-500'}
      : connectionState.bridge === 'connected'
      ? {text: 'متصل بالجسر المحلي LAN', icon: Wifi, color: 'text-blue-400'}
      : {text: 'وضع محلي', icon: HardDrive, color: 'text-slate-400'};

  const ConnIcon = connectionLabel.icon;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111827] dark:bg-[#0B0C10] dark:text-[#F8FAFC]">
      {/* Top Fixed Bar (RTL) */}
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#17191F]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#262934]">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Right Zone: Logo + Lounge Name */}
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogoMark size={38} />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              {database.settings.loungeName}
            </span>
          </div>

          {/* Center Zone: Navigation Tabs */}
          <nav className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 overflow-x-auto pb-0.5 xl:pb-0">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5B82E] text-[#0B0C10]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#262934]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Left Zone: Clock, Connection, Sound, Role, Mobile View, Theme, PWA Install */}
          <div className="order-2 xl:order-3 flex items-center gap-2 shrink-0">
            {/* Live 12h Arabic Clock */}
            <div className="hidden md:flex flex-col items-end leading-tight pl-2 border-l border-slate-200 dark:border-[#262934]">
              <div className="text-xs font-extrabold font-mono-tabular text-slate-900 dark:text-white">
                {clock.time} <span className="text-[#F5B82E] font-sans">{clock.period}</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {clock.dateStr}
              </div>
            </div>

            {/* Real Connection Indicator */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-2 ${connectionLabel.color}`}
              title={
                connectionState.online
                  ? connectionLabel.text
                  : 'أوفلاين — يتم الحفظ محلياً'
              }
            >
              <ConnIcon className="w-3.5 h-3.5" />
              <span>{connectionState.online ? connectionLabel.text : 'أوفلاين محلي'}</span>
            </div>

            {/* Sound Mute Toggle */}
            <button
              type="button"
              onClick={() =>
                commitDatabase((prev) => ({
                  ...prev,
                  settings: {...prev.settings, soundEnabled: !prev.settings.soundEnabled},
                }))
              }
              className="p-2 rounded-xl border border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300 hover:border-[#F5B82E] cursor-pointer"
              title={database.settings.soundEnabled ? 'كتم التنبيهات' : 'تفعيل التنبيهات'}
            >
              {database.settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F5B82E]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Role / PIN Switcher */}
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#262934] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] cursor-pointer whitespace-nowrap"
              title="تبديل الصلاحية"
            >
              {userRole === 'admin' ? (
                <ShieldCheck className="w-3.5 h-3.5 text-[#F5B82E]" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-blue-400" />
              )}
              <span className="hidden sm:inline">
                {userRole === 'admin' ? 'المدير' : 'الكاشير'}
              </span>
              {database.settings.security.pinEnabled && <Lock className="w-3 h-3 text-slate-400" />}
            </button>

            {/* Mobile Owner View Switch */}
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#/mobile';
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-[#0B0C10] border border-slate-700 dark:border-[#262934] text-white text-xs font-bold hover:border-[#F5B82E] cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span className="hidden sm:inline">عرض الموبايل لايف</span>
            </button>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={() => setCashierTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-xl border border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300 hover:border-[#F5B82E] cursor-pointer"
              title="تبديل الثيم"
            >
              {cashierTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F5B82E]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <PWAInstallButton compact />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="no-print flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6">
        {activeTab === 'lounge' && (
          <LoungeView
            consoles={database.consoles}
            reservations={database.reservations}
            currency={database.settings.currency}
            nowMs={nowMs}
            onOpenStart={setStartTarget}
            onSwitchMode={handleSwitchMode}
            onTogglePause={handleTogglePause}
            onOpenCafeOrder={setCafeTarget}
            onOpenExtend={setExtendTarget}
            onOpenTransfer={setTransferTarget}
            onOpenCheckout={setCheckoutTarget}
            onRestartExpired={handleRestartExpired}
            onOpenTvDisplay={openTvDisplayWindow}
            onConvertReservation={handleConvertReservation}
            onDismissReservationAlert={(resId) =>
              commitDatabase((prev) => ({
                ...prev,
                reservations: prev.reservations.map((r) =>
                  r.id === resId ? {...r, alertDismissed: true} : r,
                ),
              }))
            }
          />
        )}

        {activeTab === 'cafe' && (
          <CafeView
            cafeItems={database.cafeItems}
            consoles={database.consoles}
            currency={database.settings.currency}
            userRole={userRole}
            onAddCafeItem={(item) =>
              commitDatabase((prev) => ({
                ...prev,
                cafeItems: [...prev.cafeItems, {...item, id: generateId('cafe')}],
                auditLogs: appendAudit(prev, 'إضافة صنف كافيه', `${item.name} (${item.price})`),
              }))
            }
            onUpdateCafeItem={(updated: CafeItem) =>
              commitDatabase((prev) => ({
                ...prev,
                cafeItems: prev.cafeItems.map((i) => (i.id === updated.id ? updated : i)),
                auditLogs: appendAudit(
                  prev,
                  'تعديل صنف كافيه',
                  `${updated.name}: السعر ${updated.price} · المخزون ${updated.stock}`,
                ),
              }))
            }
            onDeleteCafeItem={(id) =>
              commitDatabase((prev) => {
                const target = prev.cafeItems.find((i) => i.id === id);
                return {
                  ...prev,
                  cafeItems: prev.cafeItems.filter((i) => i.id !== id),
                  auditLogs: appendAudit(prev, 'حذف صنف كافيه', target?.name || id),
                };
              })
            }
            onAddOrderToConsole={handleAddOrderToConsole}
            onCompleteTakeawayOrder={handleCompleteTakeawayOrder}
          />
        )}

        {activeTab === 'shifts' && (
          <ShiftsView
            shifts={database.shifts}
            invoices={database.invoices}
            auditLogs={database.auditLogs}
            currency={database.settings.currency}
            onOpenShift={handleOpenShift}
            onAddExpense={handleAddExpense}
            onCloseShift={handleCloseShift}
            onPrintShiftReport={(shift) => setPrintShiftReport(buildShiftReportData(shift))}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            database={database}
            userRole={userRole}
            onPrintInvoice={setPrintInvoice}
            onDeleteInvoice={(invId) =>
              commitDatabase((prev) => {
                const inv = prev.invoices.find((i) => i.id === invId);
                return {
                  ...prev,
                  invoices: prev.invoices.filter((i) => i.id !== invId),
                  auditLogs: appendAudit(
                    prev,
                    'حذف فاتورة',
                    `حذف فاتورة #${inv?.invoiceNumber || invId} بقيمة ${inv?.totalAmount || 0}`,
                  ),
                };
              })
            }
          />
        )}

        {activeTab === 'reservations' && (
          <ReservationsView
            consoles={database.consoles}
            reservations={database.reservations}
            nowMs={nowMs}
            onCreateReservation={(params) => {
              const unit = database.consoles.find((c) => c.id === params.consoleId);
              if (!unit) return;
              commitDatabase((prev) => ({
                ...prev,
                reservations: [
                  ...prev.reservations,
                  {
                    id: generateId('res'),
                    consoleId: unit.id,
                    consoleName: unit.name,
                    customerName: params.customerName,
                    customerPhone: params.customerPhone,
                    scheduledAt: params.scheduledAt,
                    durationMinutes: params.durationMinutes,
                    mode: params.mode,
                    notes: params.notes,
                    status: 'pending',
                  },
                ],
              }));
              showToast(`تم تسجيل حجز ${unit.name} بنجاح`);
            }}
            onConvertReservation={handleConvertReservation}
            onCancelReservation={(resId) =>
              commitDatabase((prev) => ({
                ...prev,
                reservations: prev.reservations.map((r) =>
                  r.id === resId ? {...r, status: 'cancelled'} : r,
                ),
              }))
            }
          />
        )}

        {activeTab === 'bridge' && (
          <BridgeView
            loungeName={database.settings.loungeName}
            consoles={database.consoles}
            bridgeWsUrl={database.settings.bridgeWsUrl}
            bridgeStatus={connectionState.bridge}
            userRole={userRole}
            onUpdateBridgeUrl={(url) =>
              commitDatabase((prev) => ({
                ...prev,
                settings: {...prev.settings, bridgeWsUrl: url},
              }))
            }
            onUpdateConsoleHardware={(consoleId, hardware) =>
              commitDatabase((prev) => ({
                ...prev,
                consoles: prev.consoles.map((c) =>
                  c.id === consoleId ? {...c, hardware} : c,
                ),
              }))
            }
            onTestGoldHen={(unit) => {
              const sent = bridgeClientRef.current?.send({
                type: 'SEND_GOLDHEN_PING',
                consoleId: unit.id,
                ipAddress: unit.hardware.ipAddress,
                port: unit.hardware.binLoaderPort,
              });
              showToast(sent ? `تم إرسال فحص GoldHEN إلى ${unit.hardware.ipAddress}` : 'الجسر غير متصل');
            }}
            onTestWebhook={(consoleId, url) => {
              const sent = bridgeClientRef.current?.send({
                type: 'TEST_TV_WEBHOOK',
                consoleId,
                url,
              });
              showToast(sent ? 'تم إرسال أمر الاختبار إلى الشاشة' : 'الجسر غير متصل');
            }}
            onOpenTvDisplay={openTvDisplayWindow}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            database={database}
            connectionState={connectionState}
            userRole={userRole}
            onUpdateSettings={(nextSettings: LoungeSettings) =>
              commitDatabase((prev) => ({
                ...prev,
                settings: nextSettings,
                auditLogs: appendAudit(prev, 'تحديث الإعدادات', 'تم حفظ إعدادات الصالة والمزامنة'),
              }))
            }
            onAddConsole={(unit) =>
              commitDatabase((prev) => ({
                ...prev,
                consoles: [
                  ...prev.consoles,
                  {
                    ...unit,
                    id: generateId('unit'),
                    hardware: {
                      ipAddress: '',
                      binLoaderPort: 9090,
                      ftpPort: 2121,
                      tvWebhookStartUrl: '',
                      tvWebhookStopUrl: '',
                      autoControllerSwitch: true,
                    },
                    activeSession: null,
                  },
                ],
                auditLogs: appendAudit(prev, 'إضافة جهاز', `${unit.name} (${unit.type})`),
              }))
            }
            onUpdateConsole={(consoleId, patch) =>
              commitDatabase((prev) => ({
                ...prev,
                consoles: prev.consoles.map((c) =>
                  c.id === consoleId ? {...c, ...patch} : c,
                ),
              }))
            }
            onDeleteConsole={(consoleId) =>
              commitDatabase((prev) => ({
                ...prev,
                consoles: prev.consoles.filter((c) => c.id !== consoleId),
                auditLogs: appendAudit(prev, 'حذف جهاز', consoleId),
              }))
            }
            onImportDatabase={(imported) => {
              commitDatabase(() => imported);
            }}
          />
        )}
      </main>

      {/* Non-intrusive Footer */}
      <footer className="no-print border-t border-slate-200 dark:border-[#262934] py-3 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        Developed by Amir Lamay | مع تحيات المطور Amir Lamay
      </footer>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 left-5 z-50 rounded-xl bg-[#0B0C10] dark:bg-[#F5B82E] text-white dark:text-[#0B0C10] px-4 py-2.5 text-xs font-extrabold shadow-xl">
          {toastMessage}
        </div>
      )}

      {/* Session & Auth Modals */}
      {liveStartTarget && (
        <StartSessionModal
          consoleUnit={liveStartTarget}
          currency={database.settings.currency}
          onStart={(mode, mins, cust) =>
            handleStartSession(liveStartTarget.id, mode, mins, cust)
          }
          onClose={() => setStartTarget(null)}
        />
      )}

      {liveCafeTarget && (
        <SessionCafeModal
          consoleUnit={liveCafeTarget}
          cafeItems={database.cafeItems}
          currency={database.settings.currency}
          onAddOrder={(itemId, qty) =>
            handleAddOrderToConsole(liveCafeTarget.id, itemId, qty)
          }
          onRemoveOrder={(ordId) =>
            handleRemoveOrderFromConsole(liveCafeTarget.id, ordId)
          }
          onClose={() => setCafeTarget(null)}
        />
      )}

      {liveExtendTarget && (
        <ExtendSessionModal
          consoleUnit={liveExtendTarget}
          onExtend={(mins) => handleExtendSession(liveExtendTarget.id, mins)}
          onClose={() => setExtendTarget(null)}
        />
      )}

      {liveTransferTarget && (
        <TransferSessionModal
          sourceConsole={liveTransferTarget}
          idleConsoles={database.consoles.filter(
            (c) => c.id !== liveTransferTarget.id && c.activeSession === null,
          )}
          onTransfer={(targetId) =>
            handleTransferSession(liveTransferTarget.id, targetId)
          }
          onClose={() => setTransferTarget(null)}
        />
      )}

      {liveCheckoutTarget && (
        <CheckoutModal
          consoleUnit={liveCheckoutTarget}
          currency={database.settings.currency}
          nowMs={nowMs}
          userRole={userRole}
          onConfirmCheckout={(params) =>
            handleConfirmCheckout(liveCheckoutTarget, params)
          }
          onClose={() => setCheckoutTarget(null)}
        />
      )}

      {showPinModal && (
        <PinGateModal
          security={database.settings.security}
          currentRole={userRole}
          onSwitchRole={(role) => {
            setUserRole(role);
            showToast(`تم التبديل إلى صلاحية ${role === 'admin' ? 'المدير' : 'الكاشير'}`);
          }}
          onClose={() => setShowPinModal(false)}
        />
      )}

      <PrintReceiptModal
        loungeName={database.settings.loungeName}
        currency={database.settings.currency}
        paperSize={database.settings.receiptPaperSize}
        invoice={printInvoice}
        shiftReport={printShiftReport}
        onClose={() => {
          setPrintInvoice(null);
          setPrintShiftReport(null);
        }}
      />
    </div>
  );
}
