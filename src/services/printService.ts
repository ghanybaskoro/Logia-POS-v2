// PrintService - Thermal printer integration
// Uses window.print() as fallback. Full Bluetooth/USB integration is out of MVP scope.

import type { Transaction } from '@/types/entities';

export const printService = {
  async printReceipt(transaction: Transaction, items: Array<{ name: string; quantity: number; unitPrice: number; lineTotal: number }>, restaurantName?: string, receiptFooter?: string): Promise<void> {
    const receiptContent = generateReceiptHtml(transaction, items, restaurantName, receiptFooter);

    const printWindow = window.open('', '_blank', 'width=300,height=600');
    if (!printWindow) {
      throw new Error('Tidak bisa membuka jendela cetak. Cek pengaturan popup browser.');
    }

    printWindow.document.write(receiptContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  },

  async printShiftReport(reportHtml: string): Promise<void> {
    const printWindow = window.open('', '_blank', 'width=400,height=800');
    if (!printWindow) {
      throw new Error('Tidak bisa membuka jendela cetak. Cek pengaturan popup browser.');
    }

    printWindow.document.write(reportHtml);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  },
};

function generateReceiptHtml(
  tx: Transaction,
  items: Array<{ name: string; quantity: number; unitPrice: number; lineTotal: number }>,
  restaurantName?: string,
  receiptFooter?: string,
): string {
  const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

  const itemRows = items.map(
    (i) => `<tr><td>${i.name} x${i.quantity}</td><td style="text-align:right">${fmt(i.lineTotal)}</td></tr>`,
  ).join('');

  return `<!DOCTYPE html>
<html><head><style>
  body { font-family: monospace; font-size: 12px; width: 280px; margin: 0 auto; padding: 10px; }
  table { width: 100%; }
  hr { border: none; border-top: 1px dashed #000; }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: bold; }
</style></head><body>
  <div class="center bold">${restaurantName || 'Logia POS'}</div>
  <hr/>
  <div>No: ${tx.transactionNumber}</div>
  <div>Tanggal: ${new Date(tx.createdAt).toLocaleString('id-ID')}</div>
  <div>Kasir: ${tx.cashierId}</div>
  <div>Meja: ${tx.tableNumber}</div>
  <hr/>
  <table>${itemRows}</table>
  <hr/>
  <table>
    <tr><td>Subtotal</td><td class="right">${fmt(tx.subtotal)}</td></tr>
    ${tx.discountAmount > 0 ? `<tr><td>Diskon${tx.discountName ? ` (${tx.discountName})` : ''}</td><td class="right">-${fmt(tx.discountAmount)}</td></tr>` : ''}
    ${tx.ppnAmount > 0 ? `<tr><td>PPN (${tx.ppnRate}%)</td><td class="right">${fmt(tx.ppnAmount)}</td></tr>` : ''}
    <tr class="bold"><td>TOTAL</td><td class="right">${fmt(tx.grandTotal)}</td></tr>
    <tr><td>Bayar (${tx.paymentMethod})</td><td class="right">${fmt(tx.amountPaid)}</td></tr>
    ${tx.changeAmount > 0 ? `<tr><td>Kembalian</td><td class="right">${fmt(tx.changeAmount)}</td></tr>` : ''}
  </table>
  <hr/>
  <div class="center">${receiptFooter || 'Terima kasih atas kunjungan Anda!'}</div>
</body></html>`;
}
