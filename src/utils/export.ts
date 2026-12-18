import type {InvoiceRecord, LoungeDatabase} from '../types/lounge';

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDatabaseBackupJson(db: LoungeDatabase): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const payload = JSON.stringify(db, null, 2);
  downloadTextFile(`inplay-backup-${dateStamp}.json`, payload, 'application/json;charset=utf-8');
}

export function exportInvoicesCsv(invoices: InvoiceRecord[], currency: string): void {
  const headers = [
    'رقم الفاتورة',
    'النوع',
    'الجهاز',
    'وقت البدء',
    'وقت الإغلاق',
    'مدة اللعب (دقيقة)',
    `تكلفة اللعب (${currency})`,
    `تكلفة الكافيه (${currency})`,
    `الخصم (${currency})`,
    `الإجمالي (${currency})`,
    'طريقة الدفع',
    'الكاشير',
  ];

  const paymentLabels: Record<string, string> = {
    cash: 'كاش',
    instapay: 'إنستاباي',
    vodafone_cash: 'فودافون كاش',
  };

  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = invoices.map((inv) => [
    inv.invoiceNumber,
    inv.type === 'session' ? 'جلسة لعب' : 'تيك أواي',
    inv.consoleName || '-',
    new Date(inv.startedAt).toLocaleString('ar-EG'),
    new Date(inv.closedAt).toLocaleString('ar-EG'),
    Math.round(inv.activePlaySeconds / 60),
    inv.playCost.toFixed(2),
    inv.cafeCost.toFixed(2),
    inv.discount.toFixed(2),
    inv.totalAmount.toFixed(2),
    paymentLabels[inv.paymentMethod] || inv.paymentMethod,
    inv.cashierName,
  ]);

  // UTF-8 BOM for clean Arabic display in Microsoft Excel
  const csvContent =
    '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');

  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(`inplay-sales-${dateStamp}.csv`, csvContent, 'text/csv;charset=utf-8');
}

export function validateImportedDatabase(raw: unknown): raw is LoungeDatabase {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<LoungeDatabase>;
  return (
    typeof candidate.settings === 'object' &&
    candidate.settings !== null &&
    Array.isArray(candidate.consoles) &&
    Array.isArray(candidate.cafeItems) &&
    Array.isArray(candidate.invoices) &&
    Array.isArray(candidate.reservations) &&
    Array.isArray(candidate.shifts) &&
    Array.isArray(candidate.auditLogs)
  );
}
