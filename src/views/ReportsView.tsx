import {useMemo, useState} from 'react';
import {BarChart3, Download, FileSpreadsheet, Printer, Trash2} from 'lucide-react';
import type {InvoiceRecord, LoungeDatabase, UserRole} from '../types/lounge';
import {exportDatabaseBackupJson, exportInvoicesCsv} from '../utils/export';
import {formatDateTimeAr, formatDurationAr, formatMoney} from '../utils/format';

interface ReportsViewProps {
  database: LoungeDatabase;
  userRole: UserRole;
  onPrintInvoice: (invoice: InvoiceRecord) => void;
  onDeleteInvoice: (invoiceId: string) => void;
}

export function ReportsView({
  database,
  userRole,
  onPrintInvoice,
  onDeleteInvoice,
}: ReportsViewProps) {
  const {invoices, settings} = database;
  const currency = settings.currency;

  const [rangeFilter, setRangeFilter] = useState<'today' | 'week' | 'month' | 'all'>('today');
  const [search, setSearch] = useState('');

  const filteredInvoices = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return invoices
      .filter((inv) => {
        if (rangeFilter === 'today' && inv.closedAt < startOfToday) return false;
        if (rangeFilter === 'week' && inv.closedAt < startOfWeek) return false;
        if (rangeFilter === 'month' && inv.closedAt < startOfMonth) return false;

        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            inv.invoiceNumber.toLowerCase().includes(q) ||
            (inv.consoleName || '').toLowerCase().includes(q) ||
            inv.cashierName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice()
      .reverse();
  }, [invoices, rangeFilter, search]);

  const summary = useMemo(() => {
    let total = 0;
    let playTotal = 0;
    let cafeTotal = 0;
    let cash = 0;
    let instapay = 0;
    let vodafone = 0;
    let totalMinutes = 0;

    for (const inv of filteredInvoices) {
      total += inv.totalAmount;
      playTotal += inv.playCost;
      cafeTotal += inv.cafeCost;
      totalMinutes += Math.round(inv.activePlaySeconds / 60);
      if (inv.paymentMethod === 'cash') cash += inv.totalAmount;
      else if (inv.paymentMethod === 'instapay') instapay += inv.totalAmount;
      else vodafone += inv.totalAmount;
    }

    return {total, playTotal, cafeTotal, cash, instapay, vodafone, totalMinutes};
  }, [filteredInvoices]);

  const paymentLabels: Record<string, string> = {
    cash: 'كاش',
    instapay: 'إنستاباي',
    vodafone_cash: 'فودافون كاش',
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] overflow-x-auto">
          {[
            {id: 'today', label: 'اليوم'},
            {id: 'week', label: 'آخر 7 أيام'},
            {id: 'month', label: 'هذا الشهر'},
            {id: 'all', label: 'كل السجل'},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRangeFilter(tab.id as typeof rangeFilter)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                rangeFilter === tab.id
                  ? 'bg-[#F5B82E] text-[#0B0C10]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportInvoicesCsv(filteredInvoices, currency)}
            disabled={filteredInvoices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3.5 py-2 text-xs font-bold hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تصدير Excel CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportDatabaseBackupJson(database)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] text-slate-800 dark:text-slate-200 px-3.5 py-2 text-xs font-bold hover:border-[#F5B82E] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#F5B82E]" />
            <span>نسخة احتياطية JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">إجمالي الإيرادات</div>
          <div className="text-xl font-extrabold font-mono-tabular text-[#F5B82E] mt-1">
            {formatMoney(summary.total, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono-tabular">
            {filteredInvoices.length} فاتورة
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">إيراد اللعب</div>
          <div className="text-xl font-extrabold font-mono-tabular text-slate-900 dark:text-white mt-1">
            {formatMoney(summary.playTotal, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono-tabular">
            {summary.totalMinutes} دقيقة تشغيل
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">إيراد الكافيه</div>
          <div className="text-xl font-extrabold font-mono-tabular text-emerald-500 mt-1">
            {formatMoney(summary.cafeTotal, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">شامل التيك أواي والجلسات</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">توزيع طرق الدفع</div>
          <div className="mt-1 space-y-0.5 text-xs font-mono-tabular">
            <div className="flex justify-between">
              <span className="text-slate-400">كاش:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatMoney(summary.cash, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">إنستاباي:</span>
              <span className="font-bold text-blue-500">
                {formatMoney(summary.instapay, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">فودافون:</span>
              <span className="font-bold text-red-500">
                {formatMoney(summary.vodafone, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#F5B82E]" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              سجل الفواتير التفصيلي
            </h3>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الفاتورة أو الجهاز..."
            className="w-full sm:w-64 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white"
          />
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            لا توجد فواتير مسجلة في هذه الفترة حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#262934]">
                <tr>
                  <th className="py-2.5 px-3">رقم الفاتورة</th>
                  <th className="py-2.5 px-3">الجهاز / النوع</th>
                  <th className="py-2.5 px-3">التاريخ</th>
                  <th className="py-2.5 px-3">المدة</th>
                  <th className="py-2.5 px-3">لعب</th>
                  <th className="py-2.5 px-3">كافيه</th>
                  <th className="py-2.5 px-3">الصافي</th>
                  <th className="py-2.5 px-3">الدفع</th>
                  <th className="py-2.5 px-3">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262934]">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-[#0B0C10]/60">
                    <td className="py-2.5 px-3 font-mono-tabular font-bold text-slate-900 dark:text-white">
                      #{inv.invoiceNumber}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      {inv.type === 'session' ? inv.consoleName : 'تيك أواي'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {formatDateTimeAr(inv.closedAt)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {inv.type === 'session' ? formatDurationAr(inv.activePlaySeconds) : '-'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {formatMoney(inv.playCost, currency)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {formatMoney(inv.cafeCost, currency)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular font-extrabold text-emerald-500">
                      {formatMoney(inv.totalAmount, currency)}
                    </td>
                    <td className="py-2.5 px-3">
                      {paymentLabels[inv.paymentMethod] || inv.paymentMethod}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPrintInvoice(inv)}
                          className="p-1 text-[#F5B82E] hover:bg-[#F5B82E]/10 rounded cursor-pointer"
                          title="طباعة حرارية"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {userRole === 'admin' && (
                          <button
                            type="button"
                            onClick={() => onDeleteInvoice(inv.id)}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded cursor-pointer"
                            title="حذف الفاتورة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
