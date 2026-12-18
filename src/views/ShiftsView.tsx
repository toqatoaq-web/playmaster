import {useState} from 'react';
import {
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Lock,
  Plus,
  Printer,
  Wallet,
} from 'lucide-react';
import type {AuditLogEntry, InvoiceRecord, ShiftRecord} from '../types/lounge';
import {formatDateTimeAr, formatMoney} from '../utils/format';

interface ShiftsViewProps {
  shifts: ShiftRecord[];
  invoices: InvoiceRecord[];
  auditLogs: AuditLogEntry[];
  currency: string;
  onOpenShift: (cashierName: string, openingCash: number) => void;
  onAddExpense: (title: string, amount: number) => void;
  onCloseShift: (actualClosingCash: number) => void;
  onPrintShiftReport: (shift: ShiftRecord) => void;
}

export function ShiftsView({
  shifts,
  invoices,
  auditLogs,
  currency,
  onOpenShift,
  onAddExpense,
  onCloseShift,
  onPrintShiftReport,
}: ShiftsViewProps) {
  const activeShift = shifts.find((s) => s.status === 'open') || null;
  const closedShifts = shifts.filter((s) => s.status === 'closed').slice().reverse();

  const [cashierName, setCashierName] = useState('الكاشير الرئيسي');
  const [openingCash, setOpeningCash] = useState(0);

  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState(0);

  const [actualClosingCash, setActualClosingCash] = useState(0);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const computeShiftTotals = (shift: ShiftRecord) => {
    const shiftInvoices = invoices.filter((inv) => inv.shiftId === shift.id);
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
    const expectedDrawer = shift.openingCash + cashSales - totalExpenses;

    return {
      invoiceCount: shiftInvoices.length,
      cashSales,
      instapaySales,
      vodafoneSales,
      totalSales: cashSales + instapaySales + vodafoneSales,
      totalExpenses,
      expectedDrawer,
    };
  };

  const activeTotals = activeShift ? computeShiftTotals(activeShift) : null;

  const handleOpenShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenShift(cashierName.trim() || 'الكاشير', Math.max(0, openingCash));
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle.trim() || expenseAmount <= 0) return;
    onAddExpense(expenseTitle.trim(), expenseAmount);
    setExpenseTitle('');
    setExpenseAmount(0);
  };

  return (
    <div className="space-y-6">
      {/* Active Shift or Open Shift Card */}
      {!activeShift ? (
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 max-w-xl">
          <div className="flex items-center gap-2.5 mb-4">
            <Wallet className="w-5 h-5 text-[#F5B82E]" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              فتح وردية جديدة (الدرج)
            </h2>
          </div>
          <form onSubmit={handleOpenShiftSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                اسم الكاشير المسؤول
              </label>
              <input
                type="text"
                required
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                الرصيد الافتتاحي بالدرج ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="1"
                required
                value={openingCash}
                onChange={(e) => setOpeningCash(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2.5 text-slate-900 dark:text-white font-mono-tabular"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm hover:bg-[#e5a920] cursor-pointer"
            >
              بدء الوردية الآن
            </button>
          </form>
        </div>
      ) : (
        activeTotals && (
          <div className="space-y-5">
            {/* Active Shift Summary Cards */}
            <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#262934]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      الوردية الحالية — {activeShift.cashierName}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    فتحت في: {formatDateTimeAr(activeShift.openedAt)} · رصيد افتتاحي:{' '}
                    <span className="font-mono-tabular font-bold">
                      {formatMoney(activeShift.openingCash, currency)}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActualClosingCash(activeTotals.expectedDrawer);
                    setShowCloseConfirm(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 text-white px-4 py-2.5 text-xs font-extrabold hover:bg-red-600 cursor-pointer shrink-0"
                >
                  <Lock className="w-4 h-4" />
                  <span>إغلاق الوردية وجرد الدرج</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">مبيعات الكاش</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-slate-900 dark:text-white mt-0.5">
                    {formatMoney(activeTotals.cashSales, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">إنستاباي InstaPay</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-blue-500 mt-0.5">
                    {formatMoney(activeTotals.instapaySales, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">فودافون كاش</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-red-500 mt-0.5">
                    {formatMoney(activeTotals.vodafoneSales, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">مصروفات الوردية</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-amber-500 mt-0.5">
                    -{formatMoney(activeTotals.totalExpenses, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    المتوقع بالدرج (كاش)
                  </div>
                  <div className="text-lg font-extrabold font-mono-tabular text-emerald-500 mt-0.5">
                    {formatMoney(activeTotals.expectedDrawer, currency)}
                  </div>
                </div>
              </div>
            </div>

            {/* Record Shift Expense */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-[#F5B82E]" />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    تسجيل مصروف من الدرج
                  </h3>
                </div>
                <form onSubmit={handleAddExpenseSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    value={expenseTitle}
                    onChange={(e) => setExpenseTitle(e.target.value)}
                    placeholder="مثال: شراء بن / مياه / صيانة"
                    className="flex-1 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    value={expenseAmount || ''}
                    onChange={(e) => setExpenseAmount(Number(e.target.value))}
                    placeholder="المبلغ"
                    className="w-full sm:w-28 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#F5B82E] text-[#0B0C10] px-4 py-2 text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة</span>
                  </button>
                </form>

                {activeShift.expenses.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#262934]">
                    {activeShift.expenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0B0C10]"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {exp.title}
                        </span>
                        <span className="font-mono-tabular font-bold text-red-500">
                          -{formatMoney(exp.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Close Shift Confirmation */}
              {showCloseConfirm && (
                <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-[#F5B82E] p-5 space-y-4">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    جرد وإغلاق الوردية
                  </h3>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div>
                      الرصيد المتوقع بالدرج:{' '}
                      <strong className="font-mono-tabular text-emerald-500">
                        {formatMoney(activeTotals.expectedDrawer, currency)}
                      </strong>
                    </div>
                    <div>
                      الفرق عند الجرد:{' '}
                      <strong
                        className={`font-mono-tabular ${
                          actualClosingCash - activeTotals.expectedDrawer === 0
                            ? 'text-emerald-500'
                            : actualClosingCash - activeTotals.expectedDrawer > 0
                            ? 'text-blue-500'
                            : 'text-red-500'
                        }`}
                      >
                        {formatMoney(actualClosingCash - activeTotals.expectedDrawer, currency)}
                      </strong>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                      المبلغ الفعلي الموجود بالدرج الآن ({currency})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={actualClosingCash}
                      onChange={(e) => setActualClosingCash(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCloseShift(actualClosingCash);
                        setShowCloseConfirm(false);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>تأكيد إغلاق الوردية</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCloseConfirm(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#262934] text-xs font-semibold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* Closed Shifts History */}
      <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          سجل الورديات المغلقة
        </h3>
        {closedShifts.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            لا توجد ورديات مغلقة مسجلة بعد.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#262934]">
                <tr>
                  <th className="py-2.5 px-3">الكاشير</th>
                  <th className="py-2.5 px-3">الفتح</th>
                  <th className="py-2.5 px-3">الإغلاق</th>
                  <th className="py-2.5 px-3">المتوقع</th>
                  <th className="py-2.5 px-3">الفعلي</th>
                  <th className="py-2.5 px-3">العجز / الزيادة</th>
                  <th className="py-2.5 px-3">تقرير A4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262934]">
                {closedShifts.map((sh) => (
                  <tr key={sh.id} className="hover:bg-slate-50 dark:hover:bg-[#0B0C10]/60">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      {sh.cashierName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{formatDateTimeAr(sh.openedAt)}</td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {sh.closedAt ? formatDateTimeAr(sh.closedAt) : '-'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {formatMoney(sh.expectedClosingCash ?? 0, currency)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular font-bold">
                      {formatMoney(sh.actualClosingCash ?? 0, currency)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono-tabular font-bold ${
                        (sh.cashDifference ?? 0) === 0
                          ? 'text-emerald-500'
                          : (sh.cashDifference ?? 0) > 0
                          ? 'text-blue-500'
                          : 'text-red-500'
                      }`}
                    >
                      {formatMoney(sh.cashDifference ?? 0, currency)}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onPrintShiftReport(sh)}
                        className="inline-flex items-center gap-1 text-[#F5B82E] hover:underline font-bold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>طباعة</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Log */}
      <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-[#F5B82E]" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            سجل التدقيق والعمليات الحساسة (Audit Log)
          </h3>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            لم يتم تسجيل أي تعديلات أو خصومات أو عمليات حذف بعد.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {auditLogs
              .slice()
              .reverse()
              .map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#262934]"
                >
                  <div>
                    <span className="font-bold text-[#F5B82E]">{log.action}</span>{' '}
                    <span className="text-slate-500">({log.actorName})</span>
                    <span className="text-slate-700 dark:text-slate-300"> — {log.details}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono-tabular shrink-0">
                    {formatDateTimeAr(log.timestamp)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
