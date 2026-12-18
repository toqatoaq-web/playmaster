import {
  ArrowLeftRight,
  Clock,
  Coffee,
  Lock,
  Monitor,
  Pause,
  Play,
  Plus,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import type {ConsoleUnit, PlayMode} from '../types/lounge';
import {computeSessionBilling} from '../utils/billing';
import {formatMoney, formatTimerHMS} from '../utils/format';
import {ConsoleIllustration, ControllerLeds} from './ConsoleArtwork';

interface ConsoleCardProps {
  consoleUnit: ConsoleUnit;
  currency: string;
  nowMs: number;
  hasUpcomingReservation?: boolean;
  onOpenStart: (consoleUnit: ConsoleUnit) => void;
  onSwitchMode: (consoleId: string, mode: PlayMode) => void;
  onTogglePause: (consoleId: string) => void;
  onOpenCafeOrder: (consoleUnit: ConsoleUnit) => void;
  onOpenExtend: (consoleUnit: ConsoleUnit) => void;
  onOpenTransfer: (consoleUnit: ConsoleUnit) => void;
  onOpenCheckout: (consoleUnit: ConsoleUnit) => void;
  onRestartExpired: (consoleUnit: ConsoleUnit) => void;
  onOpenTvDisplay: (consoleId: string) => void;
}

const TYPE_LABELS: Record<ConsoleUnit['type'], string> = {
  PS5: 'PS5',
  PS5_VIP: 'PS5 VIP',
  PS4: 'PS4',
  BILLIARD: 'بلياردو',
};

export function ConsoleCard({
  consoleUnit,
  currency,
  nowMs,
  hasUpcomingReservation,
  onOpenStart,
  onSwitchMode,
  onTogglePause,
  onOpenCafeOrder,
  onOpenExtend,
  onOpenTransfer,
  onOpenCheckout,
  onRestartExpired,
  onOpenTvDisplay,
}: ConsoleCardProps) {
  const session = consoleUnit.activeSession;
  const billing = session
    ? computeSessionBilling(
        session,
        consoleUnit.singleHourlyRate,
        consoleUnit.multiHourlyRate,
        nowMs,
      )
    : null;

  const isExpired = Boolean(session && billing?.isExpired);
  const isActive = Boolean(session && !isExpired);

  // State 1: Idle (متاح)
  if (!session || !billing) {
    return (
      <article className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300 dark:hover:border-slate-600">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                متاح
              </span>
              {hasUpcomingReservation && (
                <span className="text-xs font-semibold text-amber-600 dark:text-[#F5B82E]">
                  · محجوز قريباً
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenTvDisplay(consoleUnit.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#F5B82E] transition-colors cursor-pointer"
              title="فتح شاشة العرض للتلفزيون"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>شاشة TV</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                {consoleUnit.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {TYPE_LABELS[consoleUnit.type]}
              </p>
            </div>
            <ConsoleIllustration type={consoleUnit.type} />
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#262934] flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <div>
              <span className="text-slate-400">فردي: </span>
              <span className="font-bold font-mono-tabular">
                {formatMoney(consoleUnit.singleHourlyRate, currency)}
              </span>
              <span className="text-slate-400">/س</span>
            </div>
            <div>
              <span className="text-slate-400">مالتي: </span>
              <span className="font-bold font-mono-tabular">
                {formatMoney(consoleUnit.multiHourlyRate, currency)}
              </span>
              <span className="text-slate-400">/س</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenStart(consoleUnit)}
          className="w-full py-2.5 px-4 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#e5a920] active:scale-[0.99] transition-all cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>بدء اللعب</span>
        </button>
      </article>
    );
  }

  // State 3: Expired (انتهى الوقت)
  if (isExpired) {
    return (
      <article className="rounded-2xl bg-red-50 dark:bg-gradient-to-b dark:from-[#2E1014] dark:to-[#17191F] border border-red-500 animate-expired-card p-5 flex flex-col justify-between gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
            <span className="text-xs font-extrabold text-red-600 dark:text-red-400">انتهى</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {consoleUnit.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenTvDisplay(consoleUnit.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#F5B82E] cursor-pointer"
            title="فتح شاشة العرض للتلفزيون"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>TV</span>
          </button>
        </div>

        {/* Yellow lock bar */}
        <div className="rounded-xl bg-[#F5B82E] text-[#0B0C10] px-3 py-2 flex items-center justify-center gap-2 text-xs font-extrabold">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>انتهى الوقت · الجهاز مقفول</span>
        </div>

        {/* Frozen timer at target limit */}
        <div className="text-center py-1">
          <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-red-600 dark:text-red-400 tracking-tight">
            {formatTimerHMS(billing.elapsedSeconds)}
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span>
              لعب:{' '}
              <strong className="font-mono-tabular">
                {formatMoney(billing.playCost, currency)}
              </strong>
            </span>
            {billing.cafeCost > 0 && (
              <span>
                كافيه:{' '}
                <strong className="font-mono-tabular">
                  {formatMoney(billing.cafeCost, currency)}
                </strong>
              </span>
            )}
          </div>
          <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white font-mono-tabular">
            الإجمالي: {formatMoney(billing.totalCost, currency)}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onOpenExtend(consoleUnit)}
            className="py-2 px-2 rounded-xl bg-white/80 dark:bg-[#0B0C10]/80 border border-slate-300 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:border-[#F5B82E] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F5B82E]" />
            <span>تمديد</span>
          </button>
          <button
            type="button"
            onClick={() => onRestartExpired(consoleUnit)}
            className="py-2 px-2 rounded-xl bg-white/80 dark:bg-[#0B0C10]/80 border border-slate-300 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:border-blue-400 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
            <span>إعادة تشغيل</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCheckout(consoleUnit)}
            className="py-2 px-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] text-xs font-extrabold inline-flex items-center justify-center gap-1 hover:bg-[#e5a920] cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>محاسبة</span>
          </button>
        </div>
      </article>
    );
  }

  // State 2: Active (نشط)
  return (
    <article
      className={`rounded-2xl p-5 flex flex-col justify-between gap-3.5 border transition-colors ${
        isActive
          ? 'bg-red-50/70 dark:bg-gradient-to-b dark:from-[#261216] dark:to-[#17191F] border-red-500/80 shadow-[0_0_24px_rgba(239,68,68,0.16)]'
          : 'bg-white dark:bg-[#17191F] border-[#262934]'
      }`}
    >
      {/* Top Status Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              session.isPaused ? 'bg-amber-400' : 'bg-red-500'
            }`}
          />
          <span
            className={`text-xs font-extrabold ${
              session.isPaused
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {session.isPaused ? 'مؤقت' : 'نشط'}
          </span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
            {consoleUnit.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {billing.remainingSeconds !== null && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-[#F5B82E] font-mono-tabular">
              <Clock className="w-3.5 h-3.5" />
              <span>متبقي {formatTimerHMS(billing.remainingSeconds)}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenTvDisplay(consoleUnit.id)}
            className="text-slate-500 dark:text-slate-400 hover:text-[#F5B82E] cursor-pointer"
            title="شاشة التلفزيون"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Giant Timer & Cost */}
      <div className="flex items-center justify-between gap-2 py-1">
        <div>
          <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            {formatTimerHMS(billing.elapsedSeconds)}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              اللعب:{' '}
              <strong className="font-mono-tabular text-slate-900 dark:text-white">
                {formatMoney(billing.playCost, currency)}
              </strong>
            </span>
            {billing.cafeCost > 0 && (
              <span className="text-amber-700 dark:text-[#F5B82E]">
                كافيه:{' '}
                <strong className="font-mono-tabular">
                  {formatMoney(billing.cafeCost, currency)}
                </strong>
              </span>
            )}
          </div>
          <div className="mt-0.5 text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono-tabular">
            الإجمالي: {formatMoney(billing.totalCost, currency)}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ConsoleIllustration type={consoleUnit.type} active />
          <ControllerLeds count={session.controllersCount} />
        </div>
      </div>

      {/* Single / Multi Quick Toggle */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B0C10]">
        <button
          type="button"
          onClick={() => onSwitchMode(consoleUnit.id, 'single')}
          className={`py-1.5 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
            session.mode === 'single'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          فردي
        </button>
        <button
          type="button"
          onClick={() => onSwitchMode(consoleUnit.id, 'multi')}
          className={`py-1.5 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
            session.mode === 'multi'
              ? 'bg-[#F5B82E] text-[#0B0C10] shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          مالتي · 4 دراعات
        </button>
      </div>

      {/* Quick Action Row */}
      <div className="grid grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenCafeOrder(consoleUnit)}
          className="py-2 rounded-xl bg-slate-100 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer"
          title="إضافة طلب كافيه"
        >
          <Coffee className="w-3.5 h-3.5 text-[#F5B82E]" />
          <span>كافيه</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenExtend(consoleUnit)}
          className="py-2 rounded-xl bg-slate-100 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer"
          title="تمديد الوقت"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
          <span>تمديد</span>
        </button>
        <button
          type="button"
          onClick={() => onTogglePause(consoleUnit.id)}
          className="py-2 rounded-xl bg-slate-100 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-200 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer"
          title={session.isPaused ? 'استئناف' : 'إيقاف مؤقت'}
        >
          {session.isPaused ? (
            <Play className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Pause className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span>{session.isPaused ? 'استئناف' : 'مؤقت'}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenTransfer(consoleUnit)}
          className="py-2 rounded-xl bg-slate-100 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-200 hover:border-blue-400 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer"
          title="نقل لجهاز آخر"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-blue-400" />
          <span>نقل</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenCheckout(consoleUnit)}
          className="py-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] hover:bg-[#e5a920] flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold cursor-pointer"
          title="إنهاء ومحاسبة"
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>حساب</span>
        </button>
      </div>
    </article>
  );
}
