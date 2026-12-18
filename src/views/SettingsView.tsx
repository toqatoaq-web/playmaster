import {useState} from 'react';
import {
  Cloud,
  Database,
  Download,
  Gamepad2,
  Lock,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ConnectionState,
  ConsoleType,
  ConsoleUnit,
  LoungeDatabase,
  LoungeSettings,
  UserRole,
} from '../types/lounge';
import {hashPin} from '../utils/crypto';
import {exportDatabaseBackupJson, validateImportedDatabase} from '../utils/export';

interface SettingsViewProps {
  database: LoungeDatabase;
  connectionState: ConnectionState;
  userRole: UserRole;
  onUpdateSettings: (settings: LoungeSettings) => void;
  onAddConsole: (unit: Omit<ConsoleUnit, 'id' | 'activeSession' | 'hardware'>) => void;
  onUpdateConsole: (consoleId: string, patch: Partial<ConsoleUnit>) => void;
  onDeleteConsole: (consoleId: string) => void;
  onImportDatabase: (db: LoungeDatabase) => void;
}

export function SettingsView({
  database,
  connectionState,
  userRole,
  onUpdateSettings,
  onAddConsole,
  onUpdateConsole,
  onDeleteConsole,
  onImportDatabase,
}: SettingsViewProps) {
  const {settings, consoles} = database;
  const isAdmin = userRole === 'admin';

  const [loungeName, setLoungeName] = useState(settings.loungeName);
  const [currency, setCurrency] = useState(settings.currency);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [paperSize, setPaperSize] = useState(settings.receiptPaperSize);
  const [showTvTimerBar, setShowTvTimerBar] = useState(settings.showTvTimerBar);

  const [fb, setFb] = useState(settings.firebase);

  const [pinEnabled, setPinEnabled] = useState(settings.security.pinEnabled);
  const [newAdminPin, setNewAdminPin] = useState('');
  const [newCashierPin, setNewCashierPin] = useState('');

  // Add Console state
  const [newConsoleName, setNewConsoleName] = useState('');
  const [newConsoleType, setNewConsoleType] = useState<ConsoleType>('PS5');
  const [newSingleRate, setNewSingleRate] = useState(60);
  const [newMultiRate, setNewMultiRate] = useState(80);

  const [saveMessage, setSaveMessage] = useState('');
  const [importError, setImportError] = useState('');

  const showNotice = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleSaveGeneralAndFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    let adminPinHash = settings.security.adminPinHash;
    let cashierPinHash = settings.security.cashierPinHash;

    if (newAdminPin.trim()) {
      adminPinHash = await hashPin(newAdminPin.trim());
    }
    if (newCashierPin.trim()) {
      cashierPinHash = await hashPin(newCashierPin.trim());
    }

    if (pinEnabled && !adminPinHash) {
      showNotice('يرجى إدخال رمز PIN للمدير قبل تفعيل القفل');
      return;
    }

    onUpdateSettings({
      ...settings,
      loungeName: loungeName.trim() || 'inPlay Lounge',
      currency: currency.trim() || 'ج.م',
      soundEnabled,
      receiptPaperSize: paperSize,
      showTvTimerBar,
      firebase: fb,
      security: {
        pinEnabled,
        adminPinHash,
        cashierPinHash,
      },
    });

    setNewAdminPin('');
    setNewCashierPin('');
    showNotice('تم حفظ الإعدادات وتحديث المزامنة بنجاح');
  };

  const handleAddConsoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newConsoleName.trim()) return;
    onAddConsole({
      name: newConsoleName.trim(),
      type: newConsoleType,
      singleHourlyRate: Math.max(1, newSingleRate),
      multiHourlyRate: Math.max(1, newMultiRate),
    });
    setNewConsoleName('');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!validateImportedDatabase(parsed)) {
          setImportError('ملف النسخة الاحتياطية غير صالح أو غير مكتمل.');
          return;
        }
        onImportDatabase(parsed);
        showNotice('تم استعادة النسخة الاحتياطية بنجاح');
      } catch {
        setImportError('تعذر قراءة ملف JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {!isAdmin && (
        <div className="rounded-2xl bg-amber-50 dark:bg-[#241E0E] border border-amber-300 dark:border-[#F5B82E]/40 p-4 text-xs font-bold text-amber-800 dark:text-[#F5B82E]">
          أنت تستخدم صلاحية &quot;كاشير&quot; — تعديل الأسعار والإعدادات والنسخ الاحتياطي متاح لصلاحية المدير فقط.
        </div>
      )}

      {saveMessage && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 px-4 py-2.5 text-xs font-bold">
          {saveMessage}
        </div>
      )}

      <form onSubmit={(e) => void handleSaveGeneralAndFirebase(e)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* General Settings */}
          <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#F5B82E]" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                الإعدادات العامة والطباعة
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  اسم الصالة
                </label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={loungeName}
                  onChange={(e) => setLoungeName(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  العملة
                </label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                مقاس ورق الفواتير الحرارية
              </label>
              <select
                disabled={!isAdmin}
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as '80mm' | '58mm')}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white disabled:opacity-60"
              >
                <option value="80mm">80mm (طابعة كاشير قياسية)</option>
                <option value="58mm">58mm (طابعة حرارية مدمجة)</option>
              </select>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#F5B82E]"
                />
                <span>تفعيل التنبيهات الصوتية عند انتهاء الوقت والحجوزات</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={showTvTimerBar}
                  onChange={(e) => setShowTvTimerBar(e.target.checked)}
                  className="w-4 h-4 accent-[#F5B82E]"
                />
                <span>إظهار شريط العداد الشفاف أسفل شاشة التلفزيون (TV Display)</span>
              </label>
            </div>
          </div>

          {/* Security PIN Settings */}
          <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#F5B82E]" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                الصلاحيات وأمان رمز PIN (SHA-256)
              </h2>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isAdmin}
                checked={pinEnabled}
                onChange={(e) => setPinEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#F5B82E]"
              />
              <span>تفعيل قفل الصلاحيات برمز PIN مشفر محلياً</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  رمز PIN جديد للمدير {settings.security.adminPinHash ? '(مُعيّن)' : ''}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  disabled={!isAdmin}
                  value={newAdminPin}
                  onChange={(e) => setNewAdminPin(e.target.value)}
                  placeholder="اتركه فارغاً للإبقاء على الحالي"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  رمز PIN جديد للكاشير {settings.security.cashierPinHash ? '(مُعيّن)' : ''}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  disabled={!isAdmin}
                  value={newCashierPin}
                  onChange={(e) => setNewCashierPin(e.target.value)}
                  placeholder="اختياري"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Firebase Realtime Database Config */}
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#F5B82E]" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                المزامنة السحابية الفورية (Firebase Realtime Database)
              </h2>
            </div>
            <div className="text-xs font-bold">
              {connectionState.cloud === 'connected' ? (
                <span className="text-emerald-500">متصل سحابياً لحظياً</span>
              ) : connectionState.cloud === 'connecting' ? (
                <span className="text-amber-500">جاري الاتصال...</span>
              ) : connectionState.cloud === 'error' ? (
                <span className="text-red-500">خطأ: {connectionState.cloudMessage}</span>
              ) : (
                <span className="text-slate-400">وضع محلي (غير مربوط بالسحابة)</span>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            لربط شاشة الكاشير مع الموبايل لايف وشاشات Android TV عبر الإنترنت لحظياً، أدخل بيانات
            مشروع Firebase Realtime Database الخاصة بك (بدون أي polling).
          </p>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={fb.enabled}
              onChange={(e) => setFb({...fb, enabled: e.target.checked})}
              className="w-4 h-4 accent-[#F5B82E]"
            />
            <span>تفعيل المزامنة عبر Firebase Realtime Database</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {key: 'loungeSyncId', label: 'معرف الصالة للمزامنة (Sync ID)', ph: 'my-lounge-1'},
              {key: 'databaseURL', label: 'Database URL', ph: 'https://xxx-default-rtdb.firebaseio.com'},
              {key: 'apiKey', label: 'API Key', ph: 'AIzaSy...'},
              {key: 'projectId', label: 'Project ID', ph: 'my-lounge-app'},
              {key: 'authDomain', label: 'Auth Domain', ph: 'my-lounge-app.firebaseapp.com'},
              {key: 'appId', label: 'App ID', ph: '1:12345:web:abcde'},
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  {field.label}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  disabled={!isAdmin}
                  value={String(fb[field.key as keyof typeof fb] || '')}
                  onChange={(e) => setFb({...fb, [field.key]: e.target.value})}
                  placeholder={field.ph}
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                />
              </div>
            ))}
          </div>

          {isAdmin && (
            <div className="pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] px-6 py-2.5 text-sm font-extrabold hover:bg-[#e5a920] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ الإعدادات</span>
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Consoles & Pricing Management */}
      <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-[#F5B82E]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            إدارة الأجهزة والأسعار بالساعة
          </h2>
        </div>

        <div className="space-y-2.5">
          {consoles.map((c) => (
            <div
              key={c.id}
              className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934]"
            >
              <input
                type="text"
                disabled={!isAdmin}
                value={c.name}
                onChange={(e) => onUpdateConsole(c.id, {name: e.target.value})}
                className="col-span-4 sm:col-span-3 rounded-lg bg-white dark:bg-[#17191F] border border-slate-300 dark:border-[#262934] px-2.5 py-1.5 text-slate-900 dark:text-white disabled:opacity-60"
              />
              <select
                disabled={!isAdmin}
                value={c.type}
                onChange={(e) => onUpdateConsole(c.id, {type: e.target.value as ConsoleType})}
                className="col-span-3 sm:col-span-3 rounded-lg bg-white dark:bg-[#17191F] border border-slate-300 dark:border-[#262934] px-2 py-1.5 text-slate-900 dark:text-white disabled:opacity-60"
              >
                <option value="PS5">PS5</option>
                <option value="PS5_VIP">PS5 VIP</option>
                <option value="PS4">PS4</option>
                <option value="BILLIARD">بلياردو</option>
              </select>
              <input
                type="number"
                min={1}
                disabled={!isAdmin}
                value={c.singleHourlyRate}
                onChange={(e) =>
                  onUpdateConsole(c.id, {singleHourlyRate: Math.max(1, Number(e.target.value))})
                }
                className="col-span-2 rounded-lg bg-white dark:bg-[#17191F] border border-slate-300 dark:border-[#262934] px-2 py-1.5 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                title="سعر الفردي"
              />
              <input
                type="number"
                min={1}
                disabled={!isAdmin}
                value={c.multiHourlyRate}
                onChange={(e) =>
                  onUpdateConsole(c.id, {multiHourlyRate: Math.max(1, Number(e.target.value))})
                }
                className="col-span-2 rounded-lg bg-white dark:bg-[#17191F] border border-slate-300 dark:border-[#262934] px-2 py-1.5 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                title="سعر المالتي"
              />
              <div className="col-span-1 flex justify-center">
                {isAdmin && (
                  <button
                    type="button"
                    disabled={c.activeSession !== null}
                    onClick={() => onDeleteConsole(c.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 disabled:opacity-30 cursor-pointer"
                    title="حذف الجهاز (يجب أن يكون متاحاً)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {isAdmin && (
          <form
            onSubmit={handleAddConsoleSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-3 border-t border-slate-200 dark:border-[#262934]"
          >
            <input
              type="text"
              required
              value={newConsoleName}
              onChange={(e) => setNewConsoleName(e.target.value)}
              placeholder="اسم جهاز جديد (مثال: PS5-5)"
              className="sm:col-span-4 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
            />
            <select
              value={newConsoleType}
              onChange={(e) => setNewConsoleType(e.target.value as ConsoleType)}
              className="sm:col-span-3 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
            >
              <option value="PS5">PS5</option>
              <option value="PS5_VIP">PS5 VIP</option>
              <option value="PS4">PS4</option>
              <option value="BILLIARD">بلياردو</option>
            </select>
            <input
              type="number"
              min={1}
              value={newSingleRate}
              onChange={(e) => setNewSingleRate(Number(e.target.value))}
              placeholder="فردي"
              className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
            />
            <input
              type="number"
              min={1}
              value={newMultiRate}
              onChange={(e) => setNewMultiRate(Number(e.target.value))}
              placeholder="مالتي"
              className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
            />
            <button
              type="submit"
              className="sm:col-span-1 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold flex items-center justify-center py-2 cursor-pointer"
              title="إضافة"
            >
              <Plus className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>

      {/* Backup & Restore */}
      <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-[#F5B82E]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            النسخ الاحتياطي واستعادة قاعدة البيانات (JSON)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportDatabaseBackupJson(database)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B0C10] dark:bg-[#F5B82E] text-white dark:text-[#0B0C10] px-4 py-2.5 text-xs font-extrabold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية كاملة</span>
          </button>

          {isAdmin && (
            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-[#262934] px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] cursor-pointer">
              <Upload className="w-4 h-4 text-[#F5B82E]" />
              <span>استيراد نسخة احتياطية (JSON)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          )}
        </div>
        {importError && <p className="text-xs font-bold text-red-500">{importError}</p>}
      </div>
    </div>
  );
}
