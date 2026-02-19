import type { Transaction } from '@/types/entities';

export const exportService = {
  async exportTransactionsToExcel(transactions: Transaction[]): Promise<void> {
    // Dynamically import xlsx to keep initial bundle small
    const XLSX = await import('xlsx');

    const data = transactions.map((tx) => ({
      'Tanggal/Waktu': new Date(tx.createdAt).toLocaleString('id-ID'),
      'ID Transaksi': tx.transactionNumber,
      'Meja': tx.tableNumber,
      'Shift ID': tx.shiftId,
      'Subtotal': tx.subtotal,
      'Diskon': tx.discountAmount,
      'PPN (%)': tx.ppnRate,
      'PPN (Rp)': tx.ppnAmount,
      'Grand Total': tx.grandTotal,
      'Metode Bayar': tx.paymentMethod,
      'Referensi': tx.digitalPaymentRef || '',
      'Dibayar': tx.amountPaid,
      'Kembalian': tx.changeAmount,
      'Void': tx.isVoided ? 'Ya' : 'Tidak',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Transaksi');

    const today = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Transaksi_POS_Logia_${today}.xlsx`);
  },
};
