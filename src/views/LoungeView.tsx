import {useMemo, useState} from 'react';
import {BellRing, Gamepad2, Play} from 'lucide-react';
import {ConsoleCard} from '../components/ConsoleCard';
import type {ConsoleType, ConsoleUnit, PlayMode, Reservation} from '../types/lounge';
import {computeSessionBilling} from '../utils/billing';
import {formatShortTime} from '../utils/format';

type FilterType = 'ALL' | ConsoleType;

interface LoungeViewProps {
  consoles: ConsoleUnit[];
  reservations: Reservation[];
  currency: string;
  nowMs: number;
  onOpenStart: (consoleUnit: ConsoleUnit) => void;
  onSwitchMode: (consoleId: string, mode: PlayMode) => void;
  onTogglePause: (consoleId: string) => void;
  onOpenCafeOrder: (consoleUnit: ConsoleUnit) => void;
  onOpenExtend: (consoleUnit: ConsoleUnit) => void;
  onOpenTransfer: (consoleUnit: ConsoleUnit) => void;
  onOpenCheckout: (consoleUnit: ConsoleUnit) => void;
  onRestartExpired: (consoleUnit: ConsoleUnit) => void;
  onOpenTvDisplay: (consoleId: string) => void;
  onConvertReservation: (reservationId: string) => void;
  onDismissReservationAlert: (reservationId: string) => void;
}

export function LoungeView({
  consoles,
  reservations,
  currency,
  nowMs,
  onOpenStart,
  onSwitchMode,
  onTogglePause,
  onOpenCafeOrder,
  onOpenExtend,
  onOpenTransfer,
  onOpenCheckout,
  onRestartExpired,
  onOpenTvDisplay,
  onConvertReservation,
  onDismissReservationAlert,
}: LoungeViewProps) {
  const [filter, setFilter] = useState<FilterType>('ALL');

  const counts = useMemo(() => {
    let idle = 0;
    let active = 0;
    let expired = 0;
    for (const c of consoles) {
      if (!c.activeSession) {
        idle++;
      } else {
        const b = computeSessionBilling(c.activeSession, c.singleHourlyRate, c.multiHourlyRate, nowMs);
        if (b.isExpired) expired++;
        else active++;
      }
    }
    return {idle, active, expired};
  }, [consoles, nowMs]);

  // Reservations starting within the next 30 minutes (or overdue by up to 15 mins)
  const upcomingAlerts = useMemo(() => {
    return reservations.filter((r) => {
      if (r.status !== 'pending' || r.alertDismissed) return false;
      const diffMin = (r.scheduledAt - nowMs) / 60000;
      return diffMin <= 30 && diffMin >= -15;
    });
  }, [reservations, nowMs]);

  const upcomingConsoleIds = useMemo(() => {
    return new Set(
      reservations
        .filter((r) => r.status === 'pending' && r.scheduledAt - nowMs <= 60 * 60000 && r.scheduledAt - nowMs >= -15 * 60000)
        .map((r) => r.consoleId),
    );
  }, [reservations, nowMs]);

  const filteredConsoles = useMemo(() => {
    if (filter === 'ALL') return consoles;
    return consoles.filter((c) => c.type === filter);
  }, [consoles, filter]);

  const filterTabs: {id: FilterType; label: string}[] = [
    {id: 'ALL', label: 'الكل'},
    {id: 'PS4', label: 'PS4'},
    {id: 'PS5', label: 'PS5'},
    {id: 'PS5_VIP', label: 'PS5 VIP'},
    {id: 'BILLIARD', label: 'بلياردو'},
  ];

  return (
    <div className="space-y-5">
      {/* Upcoming Reservation Alert Banner */}
      {upcomingAlerts.length > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-[#241E0E] border border-amber-300 dark:border-[#F5B82E]/50 p-4 space-y-2.5">
          {upcomingAlerts.map((res) => {
            const minsLeft = Math.round((res.scheduledAt - nowMs) / 60000);
            return (
              <div
                key={res.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <BellRing className="w-5 h-5 text-[#F5B82E] shrink-0" />
                  <div className="text-sm">
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      حجز قادم على {res.consoleName}
                    </span>{' '}
                    <span className="text-slate-600 dark:text-slate-300">
                      · {res.customerName} ({res.customerPhone}) · الساعة {formatShortTime(res.scheduledAt)}{' '}
                      {minsLeft > 0 ? `(بعد ${minsLeft} دقيقة)` : '(حان الموعد)'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onConvertReservation(res.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] px-3.5 py-2 text-xs font-extrabold hover:bg-[#e5a920] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>بدء الجلسة الآن</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissReservationAlert(res.id)}
                    className="rounded-xl border border-slate-300 dark:border-[#262934] px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-[#17191F] cursor-pointer"
                  >
                    تجاهل
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter Bar + Clean Unboxed Live Counters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#F5B82E] text-[#0B0C10]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
          <span>
            المتاحة:{' '}
            <strong className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
              {counts.idle}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span>
            النشطة:{' '}
            <strong className="font-mono-tabular text-red-600 dark:text-red-400">
              {counts.active}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span>
            المنتهية:{' '}
            <strong className="font-mono-tabular text-amber-600 dark:text-[#F5B82E]">
              {counts.expired}
            </strong>
          </span>
        </div>
      </div>

      {/* Consoles Grid */}
      {filteredConsoles.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-12 text-center space-y-2">
          <Gamepad2 className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            لا توجد أجهزة ضمن هذا التصنيف
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            يمكنك إضافة أو تعديل الأجهزة في أي وقت من تبويب الإعدادات.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredConsoles.map((consoleUnit) => (
            <ConsoleCard
              key={consoleUnit.id}
              consoleUnit={consoleUnit}
              currency={currency}
              nowMs={nowMs}
              hasUpcomingReservation={upcomingConsoleIds.has(consoleUnit.id)}
              onOpenStart={onOpenStart}
              onSwitchMode={onSwitchMode}
              onTogglePause={onTogglePause}
              onOpenCafeOrder={onOpenCafeOrder}
              onOpenExtend={onOpenExtend}
              onOpenTransfer={onOpenTransfer}
              onOpenCheckout={onOpenCheckout}
              onRestartExpired={onRestartExpired}
              onOpenTvDisplay={onOpenTvDisplay}
            />
          ))}
        </div>
      )}
    </div>
  );
}
