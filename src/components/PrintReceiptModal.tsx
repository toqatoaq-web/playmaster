import {Printer, X} from 'lucide-react';
import type {InvoiceRecord, ShiftRecord} from '../types/lounge';
import {formatDateTimeAr, formatDurationAr, formatMoney} from '../utils/format';

interface PrintReceiptModalProps {
  loungeName: string;
  currency: string;
  paperSize: '80mm' | '58mm';
  invoice?: InvoiceRecord | null;
  shiftReport?: {
    shift: ShiftRecord;
    cashSales: number;
    instapaySales: number;
    vodafoneSales: number;
    totalSales: number;
    totalExpenses: number;
    invoiceCount: number;
  } | null;
  onClose: () => void;
}

export function PrintReceiptModal({
  loungeName,
  currency,
  paperSize,
  invoice,
  shiftReport,
  onClose,
}: PrintReceiptModalProps) {
  if (!invoice && !shiftReport) return null;

  const paymentLabels: Record<string, string> = {
    cash: 'كاش',
    instapay: 'إنستاباي InstaPay',
    vodafone_cash: 'فودافون كاش',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-slate-100 border-b border-slate-200">
          <h3 className="text-sm font-bold">
            {invoice ? `معاينة فاتورة حرارية (${paperSize})` : 'معاينة تقرير الوردية (A4)'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0C10] text-white px-3.5 py-1.5 text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الآن</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {invoice && (
            <div
              className={
                paperSize === '58mm'
                  ? 'print-receipt-58 mx-auto border border-dashed border-slate-300 p-3 text-xs'
                  : 'print-receipt-80 mx-auto border border-dashed border-slate-300 p-4 text-xs'
              }
            >
              <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
                <div className="text-base font-extrabold">{loungeName}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  فاتورة #{invoice.invoiceNumber}
                </div>
                <div className="text-[11px] text-slate-600">
                  {formatDateTimeAr(invoice.closedAt)}
                </div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-400 pb-2 mb-2">
                <div className="flex justify-between">
                  <span>النوع:</span>
                  <span className="font-bold">
                    {invoice.type === 'session'
                      ? `جلسة ${invoice.consoleName || ''}`
                      : 'طلب كافيه تيك أواي'}
                  </span>
                </div>
                {invoice.type === 'session' && (
                  <>
                    <div className="flex justify-between">
                      <span>مدة اللعب:</span>
                      <span className="font-mono-tabular">
                        {formatDurationAr(invoice.activePlaySeconds)}
                      </span>
                    </div>
                    {invoice.segmentsSummary.map((seg, i) => (
                      <div key={i} className="flex justify-between text-[11px] text-slate-700">
                        <span>
                          {seg.mode === 'multi' ? 'مالتي' : 'فردي'} ({formatDurationAr(seg.seconds)})
                        </span>
                        <span className="font-mono-tabular">{formatMoney(seg.cost, currency)}</span>
                      </div>
                    ))}
                  </>
                )}
                <div className="flex justify-between">
                  <span>الكاشير:</span>
                  <span>{invoice.cashierName}</span>
                </div>
              </div>

              {invoice.orders.length > 0 && (
                <div className="border-b border-dashed border-slate-400 pb-2 mb-2">
                  <div className="font-bold mb-1">طلبات الكافيه:</div>
                  {invoice.orders.map((ord) => (
                    <div key={ord.id} className="flex justify-between text-[11px]">
                      <span>
                        {ord.name} × {ord.quantity}
                      </span>
                      <span className="font-mono-tabular">
                        {formatMoney(ord.unitPrice * ord.quantity, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1">
                {invoice.playCost > 0 && (
                  <div className="flex justify-between">
                    <span>إجمالي اللعب:</span>
                    <span className="font-mono-tabular">{formatMoney(invoice.playCost, currency)}</span>
                  </div>
                )}
                {invoice.cafeCost > 0 && (
                  <div className="flex justify-between">
                    <span>إجمالي الكافيه:</span>
                    <span className="font-mono-tabular">{formatMoney(invoice.cafeCost, currency)}</span>
                  </div>
                )}
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-red-700">
                    <span>الخصم:</span>
                    <span className="font-mono-tabular">-{formatMoney(invoice.discount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-slate-300">
                  <span>الصافي المطلوب:</span>
                  <span className="font-mono-tabular">{formatMoney(invoice.totalAmount, currency)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>طريقة الدفع:</span>
                  <span>{paymentLabels[invoice.paymentMethod] || invoice.paymentMethod}</span>
                </div>
              </div>

              <div className="text-center mt-3 pt-2 border-t border-dashed border-slate-400 text-[11px] text-slate-600">
                شكراً لزيارتكم — {loungeName}
              </div>
            </div>
          )}

          {shiftReport && (
            <div className="print-a4 space-y-4 text-sm">
              <div className="border-b-2 border-slate-800 pb-3 flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-extrabold">{loungeName}</h2>
                  <p className="text-xs text-slate-600">تقرير إغلاق الوردية والدرج</p>
                </div>
                <div className="text-left text-xs text-slate-600">
                  <div>الكاشير: {shiftReport.shift.cashierName}</div>
                  <div>الفتح: {formatDateTimeAr(shiftReport.shift.openedAt)}</div>
                  {shiftReport.shift.closedAt && (
                    <div>الإغلاق: {formatDateTimeAr(shiftReport.shift.closedAt)}</div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 border border-slate-300 rounded-lg space-y-1.5">
                  <div className="font-bold border-b border-slate-200 pb-1">تفصيل المبيعات</div>
                  <div className="flex justify-between">
                    <span>عدد الفواتير:</span>
                    <span className="font-mono-tabular font-bold">{shiftReport.invoiceCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>مبيعات الكاش:</span>
                    <span className="font-mono-tabular">{formatMoney(shiftReport.cashSales, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>إنستاباي (InstaPay):</span>
                    <span className="font-mono-tabular">{formatMoney(shiftReport.instapaySales, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>فودافون كاش:</span>
                    <span className="font-mono-tabular">{formatMoney(shiftReport.vodafoneSales, currency)}</span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-slate-200 pt-1">
                    <span>إجمالي الإيرادات:</span>
                    <span className="font-mono-tabular">{formatMoney(shiftReport.totalSales, currency)}</span>
                  </div>
                </div>

                <div className="p-3 border border-slate-300 rounded-lg space-y-1.5">
                  <div className="font-bold border-b border-slate-200 pb-1">مطابقة الدرج</div>
                  <div className="flex justify-between">
                    <span>الرصيد الافتتاحي:</span>
                    <span className="font-mono-tabular">{formatMoney(shiftReport.shift.openingCash, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>المصروفات:</span>
                    <span className="font-mono-tabular text-red-700">
                      -{formatMoney(shiftReport.totalExpenses, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>الرصيد المتوقع بالدرج:</span>
                    <span className="font-mono-tabular font-bold">
                      {formatMoney(shiftReport.shift.expectedClosingCash ?? 0, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>الجرد الفعلي بالدرج:</span>
                    <span className="font-mono-tabular font-bold">
                      {formatMoney(shiftReport.shift.actualClosingCash ?? 0, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-slate-200 pt-1">
                    <span>الفرق (عجز / زيادة):</span>
                    <span className="font-mono-tabular">
                      {formatMoney(shiftReport.shift.cashDifference ?? 0, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {shiftReport.shift.expenses.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold mb-1.5">المصروفات المسجلة:</h4>
                  <table className="w-full text-xs border border-slate-300">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="p-1.5 text-right border-b border-slate-300">البند</th>
                        <th className="p-1.5 text-left border-b border-slate-300">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shiftReport.shift.expenses.map((exp) => (
                        <tr key={exp.id} className="border-b border-slate-200">
                          <td className="p-1.5">{exp.title}</td>
                          <td className="p-1.5 text-left font-mono-tabular">
                            {formatMoney(exp.amount, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
