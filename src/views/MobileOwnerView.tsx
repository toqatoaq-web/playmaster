import {useMemo, useState} from 'react';
import {
  ArrowRight,
  Clock,
  Coffee,
  Monitor,
  Moon,
  Pause,
  Play,
  Receipt,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {BrandLogoMark} from '../components/ConsoleArtwork';
import type {ConsoleUnit, LoungeDatabase, PlayMode} from '../types/lounge';
import {computeSessionBilling} from '../utils/billing';
import {formatMoney, formatTimerHMS} from '../utils/format';

interface MobileOwnerViewProps {
  database: LoungeDatabase;
  nowMs: number;
  mobileTheme: 'light' | 'dark';
  onToggleMobileTheme: () => void;
  onToggleSound: () => void;
  onExitMobileView: () => void;
  onOpenStart: (consoleUnit: ConsoleUnit) => void;
  onSwitchMode: (consoleId: string, mode: PlayMode) => void;
  onTogglePause: (consoleId: string) => void;
  onOpenCafeOrder: (consoleUnit: ConsoleUnit) => void;
  onOpenExtend: (consoleUnit: ConsoleUnit) => void;
  onOpenCheckout: (consoleUnit: ConsoleUnit) => void;
}

export function MobileOwnerView({
  database,
  nowMs,
  mobileTheme,
  onToggleMobileTheme,
  onToggleSound,
  onExitMobileView,
  onOpenStart,
  onSwitchMode,
  onTogglePause,
  onOpenCafeOrder,
  onOpenExtend,
  onOpenCheckout,
}: MobileOwnerViewProps) {
  const [selectedConsole, setSelectedConsole] = useState<ConsoleUnit | null>(null);
  const {consoles, invoices, shifts, reservations, settings} = database;
  const currency = settings.currency;

  const kpis = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayInvoices = invoices.filter((i) => i.closedAt >= startOfToday);
    const todayTotal = todayInvoices.reduce((s, i) => s + i.totalAmount, 0);

    const activeCount = consoles.filter((c) => c.activeSession !== null).length;

    const openShift = shifts.find((s) => s.status === 'open');
    let drawerBalance = 0;
    if (openShift) {
      const cashSales = invoices
        .filter((i) => i.shiftId === openShift.id && i.paymentMethod === 'cash')
        .reduce((s, i) => s + i.totalAmount, 0);
      const expenses = openShift.expenses.reduce((s, e) => s + e.amount, 0);
      drawerBalance = openShift.openingCash + cashSales - expenses;
    }

    return {
      todayTotal,
      activeCount,
      totalConsoles: consoles.length,
      drawerBalance,
      hasOpenShift: Boolean(openShift),
    };
  }, [consoles, invoices, shifts]);

  const upcomingConsoleIds = useMemo(() => {
    return new Set(
      reservations
        .filter(
          (r) =>
            r.status === 'pending' &&
            r.scheduledAt - nowMs <= 60 * 60000 &&
            r.scheduledAt - nowMs >= -15 * 60000,
        )
        .map((r) => r.consoleId),
    );
  }, [reservations, nowMs]);

  const liveSelected = selectedConsole
    ? consoles.find((c) => c.id === selectedConsole.id) || null
    : null;

  return (
    <div className={mobileTheme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F5F6F8] dark:bg-[#0B0C10] text-slate-900 dark:text-white pb-20">
        {/* Compact Sticky Mobile Header (<= 56px) */}
        <header className="sticky top-0 z-30 h-14 px-4 bg-white/90 dark:bg-[#17191F]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#262934] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogoMark size={30} />
            <span className="font-extrabold text-sm truncate">{settings.loungeName}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
              title={settings.soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F5B82E]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMobileTheme}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
              title="تبديل المظهر"
            >
              {mobileTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F5B82E]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onExitMobileView}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B0C10] dark:bg-[#F5B82E] text-white dark:text-[#0B0C10] px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>الكاشير</span>
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-4 space-y-4">
          {/* 3 Top KPI Cards with Subtle Gold Border */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-[#F5B82E]/50 p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
                إجمالي اليوم
              </div>
              <div className="text-sm sm:text-xl font-extrabold font-mono-tabular text-slate-900 dark:text-white mt-1 truncate">
                {formatMoney(kpis.todayTotal, currency)}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-[#F5B82E]/50 p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
                الأجهزة الشغالة
              </div>
              <div className="text-sm sm:text-xl font-extrabold font-mono-tabular text-[#F5B82E] mt-1">
                {kpis.activeCount} / {kpis.totalConsoles}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-[#F5B82E]/50 p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
                رصيد الدرج
              </div>
              <div className="text-sm sm:text-xl font-extrabold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {kpis.hasOpenShift ? formatMoney(kpis.drawerBalance, currency) : 'مغلق'}
              </div>
            </div>
          </div>

          {/* 2-Column Compact Consoles Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {consoles.map((unit) => {
              const session = unit.activeSession;
              const billing = session
                ? computeSessionBilling(
                    session,
                    unit.singleHourlyRate,
                    unit.multiHourlyRate,
                    nowMs,
                  )
                : null;
              const isExpired = Boolean(session && billing?.isExpired);
              const isReservedSoon = !session && upcomingConsoleIds.has(unit.id);

              let statusLabel = 'متاح';
              let statusClass = 'text-emerald-600 dark:text-emerald-400';
              if (isExpired) {
                statusLabel = 'انتهى';
                statusClass = 'text-red-600 dark:text-red-400';
              } else if (session) {
                statusLabel = session.mode === 'multi' ? 'مالتي' : 'فردي';
                statusClass =
                  session.mode === 'multi'
                    ? 'text-amber-600 dark:text-[#F5B82E]'
                    : 'text-blue-600 dark:text-blue-400';
              } else if (isReservedSoon) {
                statusLabel = 'محجوز';
                statusClass = 'text-amber-600 dark:text-[#F5B82E]';
              }

              return (
                <div
                  key={unit.id}
                  className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                    isExpired
                      ? 'bg-red-50 dark:bg-[#2A1215] border-red-500'
                      : session
                      ? 'bg-white dark:bg-[#17191F] border-red-400/70'
                      : 'bg-white dark:bg-[#17191F] border-slate-200 dark:border-[#262934]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-extrabold text-sm truncate">{unit.name}</span>
                    <span className={`text-[11px] font-extrabold shrink-0 ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </div>

                  {session && billing ? (
                    <div>
                      <div className="font-mono-tabular text-lg font-bold tracking-tight">
                        {formatTimerHMS(billing.elapsedSeconds)}
                      </div>
                      <div className="text-xs font-extrabold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {formatMoney(billing.totalCost, currency)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 dark:text-slate-400 py-1 font-mono-tabular">
                      {formatMoney(unit.singleHourlyRate, currency)} / {formatMoney(unit.multiHourlyRate, currency)}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!session) {
                        onOpenStart(unit);
                      } else {
                        setSelectedConsole(unit);
                      }
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-xs hover:bg-[#e5a920] cursor-pointer"
                  >
                    إدارة اللعب
                  </button>
                </div>
              );
            })}
          </div>
        </main>

        {/* Bottom Safe-Area Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#17191F]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#262934] px-4 py-2 pb-safe flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            متابعة الموبايل لايف
          </span>
          <button
            type="button"
            onClick={onExitMobileView}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#F5B82E] min-h-[36px] px-3 cursor-pointer"
          >
            <span>لوحة الكاشير الكاملة</span>
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          </button>
        </nav>

        {/* Bottom Sheet for Active Console Management on Mobile */}
        {liveSelected && liveSelected.activeSession && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#17191F] p-5 pb-safe space-y-4 shadow-2xl">
              <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">{liveSelected.name}</h3>
                <button
                  type="button"
                  onClick={() => setSelectedConsole(null)}
                  className="p-2 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchMode(liveSelected.id, 'single')}
                  className={`min-h-[44px] rounded-xl font-bold text-xs cursor-pointer ${
                    liveSelected.activeSession.mode === 'single'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0B0C10]'
                  }`}
                >
                  تحويل إلى فردي
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchMode(liveSelected.id, 'multi')}
                  className={`min-h-[44px] rounded-xl font-bold text-xs cursor-pointer ${
                    liveSelected.activeSession.mode === 'multi'
                      ? 'bg-[#F5B82E] text-[#0B0C10]'
                      : 'bg-slate-100 dark:bg-[#0B0C10]'
                  }`}
                >
                  تحويل إلى مالتي (4 دراعات)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onTogglePause(liveSelected.id);
                  }}
                  className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#0B0C10] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  {liveSelected.activeSession.isPaused ? (
                    <Play className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Pause className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>{liveSelected.activeSession.isPaused ? 'استئناف' : 'مؤقت'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedConsole(null);
                    onOpenCafeOrder(liveSelected);
                  }}
                  className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#0B0C10] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Coffee className="w-3.5 h-3.5 text-[#F5B82E]" />
                  <span>طلب كافيه</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedConsole(null);
                    onOpenExtend(liveSelected);
                  }}
                  className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#0B0C10] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  <span>تمديد</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedConsole(null);
                  onOpenCheckout(liveSelected);
                }}
                className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>محاسبة وإغلاق الجهاز</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
