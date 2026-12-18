export type ConsoleType = 'PS4' | 'PS5' | 'PS5_VIP' | 'BILLIARD';
export type PlayMode = 'single' | 'multi';
export type PaymentMethod = 'cash' | 'instapay' | 'vodafone_cash';
export type UserRole = 'admin' | 'cashier';

export interface SessionSegment {
  id: string;
  mode: PlayMode;
  startMs: number;
  endMs?: number | null;
  paused?: boolean;
}

export interface OrderItem {
  id: string;
  cafeItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  addedAt: number;
}

export interface DisplayEvent {
  type: 'start' | 'mode_change' | 'cafe' | 'extend' | 'expire';
  message: string;
  at: number;
}

export interface ActiveSession {
  id: string;
  consoleId: string;
  startedAt: number;
  mode: PlayMode;
  controllersCount: number;
  durationLimitMinutes: number | null;
  segments: SessionSegment[];
  isPaused: boolean;
  pausedAt: number | null;
  orders: OrderItem[];
  customerName?: string;
  notes?: string;
  lastDisplayEvent?: DisplayEvent | null;
}

export interface ConsoleHardwareConfig {
  ipAddress: string;
  binLoaderPort: number;
  ftpPort: number;
  tvWebhookStartUrl: string;
  tvWebhookStopUrl: string;
  autoControllerSwitch: boolean;
}

export interface ConsoleUnit {
  id: string;
  name: string;
  type: ConsoleType;
  singleHourlyRate: number;
  multiHourlyRate: number;
  hardware: ConsoleHardwareConfig;
  activeSession: ActiveSession | null;
}

export interface CafeItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  minStockAlert: number;
}

export interface SegmentSummary {
  mode: PlayMode;
  seconds: number;
  cost: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  type: 'session' | 'takeaway';
  consoleId?: string;
  consoleName?: string;
  startedAt: number;
  closedAt: number;
  activePlaySeconds: number;
  segmentsSummary: SegmentSummary[];
  playCost: number;
  cafeCost: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  orders: OrderItem[];
  shiftId: string | null;
  cashierName: string;
}

export interface Reservation {
  id: string;
  consoleId: string;
  consoleName: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: number;
  durationMinutes: number;
  mode: PlayMode;
  notes?: string;
  status: 'pending' | 'converted' | 'cancelled';
  alertDismissed?: boolean;
}

export interface ShiftExpense {
  id: string;
  title: string;
  amount: number;
  createdAt: number;
  byUser: string;
}

export interface ShiftRecord {
  id: string;
  cashierName: string;
  openedAt: number;
  closedAt: number | null;
  openingCash: number;
  expenses: ShiftExpense[];
  actualClosingCash: number | null;
  expectedClosingCash: number | null;
  cashDifference: number | null;
  status: 'open' | 'closed';
}

export interface AuditLogEntry {
  id: string;
  timestamp: number;
  actorRole: UserRole;
  actorName: string;
  action: string;
  details: string;
}

export interface FirebaseConfigSettings {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  loungeSyncId: string;
}

export interface SecuritySettings {
  pinEnabled: boolean;
  adminPinHash: string;
  cashierPinHash: string;
}

export interface LoungeSettings {
  loungeName: string;
  currency: string;
  soundEnabled: boolean;
  receiptPaperSize: '80mm' | '58mm';
  bridgeWsUrl: string;
  showTvTimerBar: boolean;
  setupCompleted: boolean;
  firebase: FirebaseConfigSettings;
  security: SecuritySettings;
}

export interface LoungeDatabase {
  updatedAt: number;
  settings: LoungeSettings;
  consoles: ConsoleUnit[];
  cafeItems: CafeItem[];
  invoices: InvoiceRecord[];
  reservations: Reservation[];
  shifts: ShiftRecord[];
  auditLogs: AuditLogEntry[];
}

export type AppTab =
  | 'lounge'
  | 'cafe'
  | 'shifts'
  | 'reports'
  | 'reservations'
  | 'bridge'
  | 'settings';

export type ConnectionState = {
  cloud: 'disabled' | 'connecting' | 'connected' | 'error';
  cloudMessage?: string;
  bridge: 'disconnected' | 'connecting' | 'connected';
  online: boolean;
};
