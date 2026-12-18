import {useState} from 'react';
import {CalendarClock, Play, Plus, Trash2} from 'lucide-react';
import type {ConsoleUnit, PlayMode, Reservation} from '../types/lounge';
import {formatDateTimeAr} from '../utils/format';

interface ReservationsViewProps {
  consoles: ConsoleUnit[];
  reservations: Reservation[];
  nowMs: number;
  onCreateReservation: (params: {
    consoleId: string;
    customerName: string;
    customerPhone: string;
    scheduledAt: number;
    durationMinutes: number;
    mode: PlayMode;
    notes?: string;
  }) => void;
  onConvertReservation: (reservationId: string) => void;
  onCancelReservation: (reservationId: string) => void;
}

export function ReservationsView({
  consoles,
  reservations,
  nowMs,
  onCreateReservation,
  onConvertReservation,
  onCancelReservation,
}: ReservationsViewProps) {
  const defaultLocalDateTime = () => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [consoleId, setConsoleId] = useState(consoles[0]?.id || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [scheduledStr, setScheduledStr] = useState(defaultLocalDateTime);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [mode, setMode] = useState<PlayMode>('multi');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consoleId || !customerName.trim() || !customerPhone.trim()) return;
    const ts = new Date(scheduledStr).getTime();
    if (!Number.isFinite(ts)) return;

    onCreateReservation({
      consoleId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      scheduledAt: ts,
      durationMinutes: Math.max(15, durationMinutes),
      mode,
      notes: notes.trim() || undefined,
    });

    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
  };

  const sorted = reservations
    .slice()
    .sort((a, b) => a.scheduledAt - b.scheduledAt);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Reservation Form */}
      <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-[#F5B82E]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            حجز جهاز مسبقاً
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
              الجهاز المطلوب
            </label>
            <select
              required
              value={consoleId || consoles[0]?.id || ''}
              onChange={(e) => setConsoleId(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
            >
              {consoles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
              اسم العميل
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="الاسم الثلاثي أو اللقب"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
              رقم الهاتف
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
              موعد الحجز
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledStr}
              onChange={(e) => setScheduledStr(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                المدة (دقيقة)
              </label>
              <input
                type="number"
                min={15}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                الوضع
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as PlayMode)}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="single">فردي</option>
                <option value="multi">مالتي</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
              ملاحظات (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: بطولة فيفا"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={consoles.length === 0}
            className="w-full py-2.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#e5a920] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>تأكيد الحجز</span>
          </button>
        </form>
      </div>

      {/* Reservations List */}
      <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          جدول الحجوزات المسبقة
        </h3>
        {sorted.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            لا توجد حجوزات مسجلة حالياً.
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((res) => {
              const minsLeft = Math.round((res.scheduledAt - nowMs) / 60000);
              const isSoon = res.status === 'pending' && minsLeft <= 30 && minsLeft >= -15;
              const statusLabel =
                res.status === 'pending'
                  ? 'قيد الانتظار'
                  : res.status === 'converted'
                  ? 'تم التشغيل'
                  : 'ملغي';

              return (
                <div
                  key={res.id}
                  className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSoon
                      ? 'bg-amber-50 dark:bg-[#241E0E] border-[#F5B82E]'
                      : 'bg-slate-50 dark:bg-[#0B0C10] border-slate-200 dark:border-[#262934]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {res.consoleName}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {res.customerName}
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-500">
                        ({res.customerPhone})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span>{formatDateTimeAr(res.scheduledAt)}</span>
                      <span>·</span>
                      <span>{res.durationMinutes} دقيقة</span>
                      <span>·</span>
                      <span>{res.mode === 'multi' ? 'مالتي' : 'فردي'}</span>
                      <span>·</span>
                      <span
                        className={`font-bold ${
                          res.status === 'pending'
                            ? 'text-[#F5B82E]'
                            : res.status === 'converted'
                            ? 'text-emerald-500'
                            : 'text-red-500'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    {res.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ملاحظة: {res.notes}
                      </p>
                    )}
                  </div>

                  {res.status === 'pending' && (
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
                        onClick={() => onCancelReservation(res.id)}
                        className="p-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                        title="إلغاء الحجز"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
