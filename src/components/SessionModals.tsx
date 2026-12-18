import {useState} from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Coffee,
  Minus,
  Play,
  Plus,
  Printer,
  Receipt,
  X,
} from 'lucide-react';
import type {
  CafeItem,
  ConsoleUnit,
  PaymentMethod,
  PlayMode,
  UserRole,
} from '../types/lounge';
import {computeSessionBilling} from '../utils/billing';
import {formatDurationAr, formatMoney, formatTimerHMS} from '../utils/format';

export function StartSessionModal({
  consoleUnit,
  currency,
  onStart,
  onClose,
}: {
  consoleUnit: ConsoleUnit;
  currency: string;
  onStart: (mode: PlayMode, durationMinutes: number | null, customerName?: string) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<PlayMode>('single');
  const [durationType, setDurationType] = useState<'open' | '30' | '60' | '120' | 'custom'>('open');
  const [customMinutes, setCustomMinutes] = useState(90);
  const [customerName, setCustomerName] = useState('');

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    let limit: number | null = null;
    if (durationType === '30') limit = 30;
    else if (durationType === '60') limit = 60;
    else if (durationType === '120') limit = 120;
    else if (durationType === 'custom') limit = Math.max(5, customMinutes);
    onStart(mode, limit, customerName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            بدء جلسة على {consoleUnit.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
              نوع اللعب
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  mode === 'single'
                    ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-extrabold text-sm">فردي</div>
                <div className="text-xs font-mono-tabular mt-0.5">
                  {formatMoney(consoleUnit.singleHourlyRate, currency)} / ساعة
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMode('multi')}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  mode === 'multi'
                    ? 'border-[#F5B82E] bg-[#F5B82E]/15 text-amber-700 dark:text-[#F5B82E]'
                    : 'border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-extrabold text-sm">مالتي (4 دراعات)</div>
                <div className="text-xs font-mono-tabular mt-0.5">
                  {formatMoney(consoleUnit.multiHourlyRate, currency)} / ساعة
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
              مدة الجلسة
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                {id: 'open', label: 'وقت مفتوح'},
                {id: '30', label: '30 دقيقة'},
                {id: '60', label: '1 ساعة'},
                {id: '120', label: '2 ساعة'},
                {id: 'custom', label: 'وقت مخصص'},
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDurationType(opt.id as typeof durationType)}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    durationType === opt.id
                      ? 'border-[#F5B82E] bg-[#F5B82E] text-[#0B0C10]'
                      : 'border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {durationType === 'custom' && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={720}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  className="w-28 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">دقيقة</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              اسم العميل (اختياري)
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="مثال: أحمد"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#e5a920] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>بدء الوقت الآن</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function ExtendSessionModal({
  consoleUnit,
  onExtend,
  onClose,
}: {
  consoleUnit: ConsoleUnit;
  onExtend: (extraMinutes: number | null) => void;
  onClose: () => void;
}) {
  const [customMin, setCustomMin] = useState(30);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#F5B82E]" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              تمديد وقت {consoleUnit.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[15, 30, 60, 120].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onExtend(mins)}
              className="py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-sm font-bold text-slate-900 dark:text-white hover:border-[#F5B82E] cursor-pointer"
            >
              + {mins} دقيقة
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-[#262934]">
          <input
            type="number"
            min={5}
            max={480}
            value={customMin}
            onChange={(e) => setCustomMin(Math.max(5, Number(e.target.value)))}
            className="w-24 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
          />
          <button
            type="button"
            onClick={() => onExtend(customMin)}
            className="flex-1 py-2.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-xs hover:bg-[#e5a920] cursor-pointer"
          >
            إضافة دقيقة مخصصة
          </button>
        </div>

        <button
          type="button"
          onClick={() => onExtend(null)}
          className="w-full py-2.5 rounded-xl border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-xs hover:bg-blue-500/20 cursor-pointer"
        >
          تحويل إلى وقت مفتوح
        </button>
      </div>
    </div>
  );
}

export function TransferSessionModal({
  sourceConsole,
  idleConsoles,
  onTransfer,
  onClose,
}: {
  sourceConsole: ConsoleUnit;
  idleConsoles: ConsoleUnit[];
  onTransfer: (targetConsoleId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              نقل الجلسة من {sourceConsole.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {idleConsoles.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            لا توجد أجهزة متاحة حالياً للنقل إليها.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {idleConsoles.map((target) => (
              <button
                key={target.id}
                type="button"
                onClick={() => onTransfer(target.id)}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] hover:border-[#F5B82E] transition-colors cursor-pointer"
              >
                <span className="font-bold text-slate-900 dark:text-white">{target.name}</span>
                <span className="text-xs text-emerald-500 font-semibold">متاح للنقل</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SessionCafeModal({
  consoleUnit,
  cafeItems,
  currency,
  onAddOrder,
  onRemoveOrder,
  onClose,
}: {
  consoleUnit: ConsoleUnit;
  cafeItems: CafeItem[];
  currency: string;
  onAddOrder: (cafeItemId: string, quantity: number) => void;
  onRemoveOrder: (orderId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const orders = consoleUnit.activeSession?.orders || [];

  const filtered = cafeItems.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee className="w-5 h-5 text-[#F5B82E]" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              طلبات كافيه — {consoleUnit.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث عن مشروب أو سناك..."
          className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B82E]"
        />

        {cafeItems.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            لا توجد أصناف كافيه مضافة بعد. يمكنك إضافتها من تبويب &quot;الكافيه وتيك أواي&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={item.stock <= 0}
                onClick={() => onAddOrder(item.id, 1)}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] text-right hover:border-[#F5B82E] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {item.name}
                  </span>
                  <Plus className="w-4 h-4 text-[#F5B82E] shrink-0" />
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  <span>{formatMoney(item.price, currency)}</span>
                  <span>متبقي: {item.stock}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {orders.length > 0 && (
          <div className="border-t border-slate-200 dark:border-[#262934] pt-3 space-y-2 max-h-40 overflow-y-auto">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              الطلبات الحالية على الجلسة:
            </div>
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between text-sm bg-slate-50 dark:bg-[#0B0C10] px-3 py-2 rounded-lg"
              >
                <span className="text-slate-900 dark:text-white font-semibold">
                  {ord.name} × {ord.quantity}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs font-bold text-[#F5B82E]">
                    {formatMoney(ord.unitPrice * ord.quantity, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveOrder(ord.id)}
                    className="p-1 text-red-500 hover:bg-red-500/10 rounded cursor-pointer"
                    title="إلغاء واسترجاع للمخزون"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CheckoutModal({
  consoleUnit,
  currency,
  nowMs,
  userRole,
  onConfirmCheckout,
  onClose,
}: {
  consoleUnit: ConsoleUnit;
  currency: string;
  nowMs: number;
  userRole: UserRole;
  onConfirmCheckout: (params: {
    paymentMethod: PaymentMethod;
    discount: number;
    printAfter: boolean;
  }) => void;
  onClose: () => void;
}) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discount, setDiscount] = useState(0);
  const [printAfter, setPrintAfter] = useState(true);

  if (!consoleUnit.activeSession) return null;

  const billing = computeSessionBilling(
    consoleUnit.activeSession,
    consoleUnit.singleHourlyRate,
    consoleUnit.multiHourlyRate,
    nowMs,
  );

  const safeDiscount = Math.min(billing.totalCost, Math.max(0, discount));
  const netTotal = Math.max(0, Math.round((billing.totalCost - safeDiscount) * 100) / 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#F5B82E]" />
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              محاسبة وإغلاق — {consoleUnit.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Breakdown */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934] p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">وقت اللعب الفعلي:</span>
            <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
              {formatTimerHMS(billing.elapsedSeconds)} ({formatDurationAr(billing.elapsedSeconds)})
            </span>
          </div>
          {billing.segmentsSummary.map((seg, idx) => (
            <div key={idx} className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>
                {seg.mode === 'multi' ? 'مالتي' : 'فردي'} ({formatDurationAr(seg.seconds)})
              </span>
              <span className="font-mono-tabular">{formatMoney(seg.cost, currency)}</span>
            </div>
          ))}
          <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-[#262934]">
            <span className="text-slate-500 dark:text-slate-400">حساب اللعب:</span>
            <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
              {formatMoney(billing.playCost, currency)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">طلبات الكافيه:</span>
            <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
              {formatMoney(billing.cafeCost, currency)}
            </span>
          </div>
          {safeDiscount > 0 && (
            <div className="flex justify-between text-red-500">
              <span>الخصم:</span>
              <span className="font-mono-tabular font-bold">
                -{formatMoney(safeDiscount, currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-200 dark:border-[#262934]">
            <span className="text-slate-900 dark:text-white">الإجمالي المطلوب:</span>
            <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
              {formatMoney(netTotal, currency)}
            </span>
          </div>
        </div>

        {/* Discount (Admin or allowed) */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
            خصم ({currency}) {userRole === 'cashier' && '— يُسجل في سجل التدقيق'}
          </label>
          <input
            type="number"
            min={0}
            max={billing.totalCost}
            step="1"
            value={discount}
            onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
            className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-[#F5B82E]"
          />
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
            طريقة الدفع
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              {id: 'cash', label: 'كاش'},
              {id: 'instapay', label: 'إنستاباي'},
              {id: 'vodafone_cash', label: 'فودافون كاش'},
            ].map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                className={`py-2.5 px-2 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer ${
                  paymentMethod === pm.id
                    ? 'border-[#F5B82E] bg-[#F5B82E] text-[#0B0C10]'
                    : 'border-slate-200 dark:border-[#262934] text-slate-700 dark:text-slate-300'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={printAfter}
            onChange={(e) => setPrintAfter(e.target.checked)}
            className="w-4 h-4 accent-[#F5B82E]"
          />
          <Printer className="w-3.5 h-3.5 text-[#F5B82E]" />
          <span>فتح معاينة الطباعة الحرارية بعد التأكيد</span>
        </label>

        <button
          type="button"
          onClick={() => onConfirmCheckout({paymentMethod, discount: safeDiscount, printAfter})}
          className="w-full py-3 rounded-xl bg-emerald-500 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-emerald-600 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>تأكيد التحصيل وإغلاق الجهاز</span>
        </button>
      </div>
    </div>
  );
}
