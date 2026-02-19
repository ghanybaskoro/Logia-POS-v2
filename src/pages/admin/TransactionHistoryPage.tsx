import React, { useState, useMemo } from 'react';
import { Download, Printer, Eye } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useUiStore } from '@/stores/uiStore';
import { exportService } from '@/services/exportService';
import { printService } from '@/services/printService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatRupiah } from '@/utils/currency';
import { formatDateTime } from '@/utils/date';
import type { Transaction } from '@/types/entities';

const paymentOptions = [
  { value: 'all', label: 'Semua Metode' },
  { value: 'Tunai', label: 'Tunai' },
  { value: 'QRIS', label: 'QRIS' },
  { value: 'GoPay', label: 'GoPay' },
  { value: 'OVO', label: 'OVO' },
  { value: 'Dana', label: 'Dana' },
  { value: 'ShopeePay', label: 'ShopeePay' },
  { value: 'Transfer Bank', label: 'Transfer Bank' },
];

export default function TransactionHistoryPage() {
  const addToast = useUiStore((s) => s.addToast);
  const transactions = useLiveQuery(() => db.transactions.reverse().sortBy('createdAt'));
  const shifts = useLiveQuery(() => db.shifts.toArray());
  const users = useLiveQuery(() => db.users.toArray());

  const [searchId, setSearchId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterPayment, setFilterPayment] = useState('all');
  const [filterCashier, setFilterCashier] = useState('all');
  const [filterShift, setFilterShift] = useState('all');
  const [viewTx, setViewTx] = useState<Transaction | null>(null);
  const [exporting, setExporting] = useState(false);

  const cashierOptions = [
    { value: 'all', label: 'Semua Kasir' },
    ...(users || []).map((u) => ({ value: u.id, label: u.displayName })),
  ];

  const shiftOptions = [
    { value: 'all', label: 'Semua Shift' },
    ...(shifts || []).map((s) => ({ value: s.id, label: s.shiftNumber })),
  ];

  const filtered = useMemo(() => {
    let txs = transactions || [];

    if (searchId) {
      const q = searchId.toLowerCase();
      txs = txs.filter((t) => t.transactionNumber.toLowerCase().includes(q));
    }
    if (dateFrom) {
      txs = txs.filter((t) => t.createdAt >= new Date(dateFrom).toISOString());
    }
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setDate(endDate.getDate() + 1);
      txs = txs.filter((t) => t.createdAt < endDate.toISOString());
    }
    if (filterPayment !== 'all') {
      txs = txs.filter((t) => t.paymentMethod === filterPayment);
    }
    if (filterCashier !== 'all') {
      txs = txs.filter((t) => t.cashierId === filterCashier);
    }
    if (filterShift !== 'all') {
      txs = txs.filter((t) => t.shiftId === filterShift);
    }
    return txs;
  }, [transactions, searchId, dateFrom, dateTo, filterPayment, filterCashier, filterShift]);

  const stats = useMemo(() => {
    const active = filtered.filter((t) => !t.isVoided);
    return {
      count: active.length,
      total: active.reduce((s, t) => s + t.grandTotal, 0),
      cash: active.filter((t) => t.paymentMethod === 'Tunai').reduce((s, t) => s + t.grandTotal, 0),
      digital: active.filter((t) => t.paymentMethod !== 'Tunai').reduce((s, t) => s + t.grandTotal, 0),
    };
  }, [filtered]);

  const resetFilters = () => {
    setSearchId('');
    setDateFrom('');
    setDateTo('');
    setFilterPayment('all');
    setFilterCashier('all');
    setFilterShift('all');
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportService.exportTransactionsToExcel(filtered);
      addToast({ type: 'success', message: 'File Excel berhasil diunduh' });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal export' });
    } finally {
      setExporting(false);
    }
  };

  const getCashierName = (id: string) => (users || []).find((u) => u.id === id)?.displayName || id;

  // View transaction items
  const viewItems = useLiveQuery(
    () => viewTx ? db.orderItems.where('orderId').equals(viewTx.orderId).toArray() : [],
    [viewTx?.orderId],
  );

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Input
            label="Cari ID Transaksi"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="TRX-..."
          />
          <Input label="Dari Tanggal" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <Input label="Sampai Tanggal" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          <Select label="Metode Bayar" options={paymentOptions} value={filterPayment} onChange={setFilterPayment} />
        </div>
        <div className="flex gap-3 items-end flex-wrap">
          <Select label="PIC Kasir" options={cashierOptions} value={filterCashier} onChange={setFilterCashier} className="w-44" />
          <Select label="Shift" options={shiftOptions} value={filterShift} onChange={setFilterShift} className="w-44" />
          <Button variant="ghost" onClick={resetFilters} size="sm">Reset Filter</Button>
          <div className="ml-auto">
            <Button variant="secondary" onClick={handleExport} loading={exporting} icon={<Download className="w-4 h-4" />}>
              Export Excel
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="flex gap-3 flex-wrap">
        <Badge variant="default">{stats.count} Transaksi</Badge>
        <Badge variant="primary">Total: {formatRupiah(stats.total)}</Badge>
        <Badge variant="success">Tunai: {formatRupiah(stats.cash)}</Badge>
        <Badge variant="info">Digital: {formatRupiah(stats.digital)}</Badge>
      </div>

      {/* Transaction Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">Tidak ada transaksi</div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary border-b border-border">
                <th className="text-left px-4 py-3">Tanggal/Waktu</th>
                <th className="text-left px-4 py-3">ID</th>
                <th className="text-center px-4 py-3">Meja</th>
                <th className="text-right px-4 py-3">Subtotal</th>
                <th className="text-right px-4 py-3">PPN</th>
                <th className="text-right px-4 py-3">Total</th>
                <th className="text-left px-4 py-3">Metode</th>
                <th className="text-center px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => (
                <tr key={tx.id} className={`border-b border-border/50 hover:bg-surface-elevated/50 ${tx.isVoided ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDateTime(tx.createdAt)}</td>
                  <td className="px-4 py-3 text-text-primary font-mono text-xs">{tx.transactionNumber}</td>
                  <td className="px-4 py-3 text-center text-text-primary">{tx.tableNumber}</td>
                  <td className="px-4 py-3 text-right text-text-secondary">{formatRupiah(tx.subtotal)}</td>
                  <td className="px-4 py-3 text-right text-text-secondary">{formatRupiah(tx.ppnAmount)}</td>
                  <td className="px-4 py-3 text-right text-text-primary font-medium">{formatRupiah(tx.grandTotal)}</td>
                  <td className="px-4 py-3 text-text-primary">{tx.paymentMethod}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex gap-1 justify-center">
                      {tx.isVoided && <Badge variant="error" size="sm">Void</Badge>}
                      <Button size="sm" variant="ghost" onClick={() => setViewTx(tx)}>
                        <Eye className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Transaction Detail Modal */}
      <Modal open={!!viewTx} onClose={() => setViewTx(null)} title="Detail Transaksi" size="md">
        {viewTx && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-text-secondary">ID:</span> <span className="text-text-primary">{viewTx.transactionNumber}</span></div>
              <div><span className="text-text-secondary">Tanggal:</span> <span className="text-text-primary">{formatDateTime(viewTx.createdAt)}</span></div>
              <div><span className="text-text-secondary">Meja:</span> <span className="text-text-primary">{viewTx.tableNumber}</span></div>
              <div><span className="text-text-secondary">Kasir:</span> <span className="text-text-primary">{getCashierName(viewTx.cashierId)}</span></div>
              <div><span className="text-text-secondary">Metode:</span> <span className="text-text-primary">{viewTx.paymentMethod}</span></div>
              {viewTx.digitalPaymentRef && (
                <div><span className="text-text-secondary">Ref:</span> <span className="text-text-primary">{viewTx.digitalPaymentRef}</span></div>
              )}
            </div>

            {/* Items */}
            {(viewItems || []).length > 0 && (
              <div className="border-t border-border pt-3">
                {(viewItems || []).map((item) => (
                  <div key={item.id} className="flex justify-between text-sm py-1">
                    <span className="text-text-primary">{item.menuItemName} x{item.quantity}</span>
                    <span className="text-text-primary">{formatRupiah(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Totals */}
            <div className="border-t border-border pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span>{formatRupiah(viewTx.subtotal)}</span></div>
              {viewTx.discountAmount > 0 && (
                <div className="flex justify-between text-success"><span>Diskon{viewTx.discountName ? ` (${viewTx.discountName})` : ''}</span><span>-{formatRupiah(viewTx.discountAmount)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-text-secondary">PPN ({viewTx.ppnRate}%)</span><span>{formatRupiah(viewTx.ppnAmount)}</span></div>
              <div className="flex justify-between font-bold text-base"><span>Grand Total</span><span className="text-primary">{formatRupiah(viewTx.grandTotal)}</span></div>
              <div className="flex justify-between"><span className="text-text-secondary">Dibayar</span><span>{formatRupiah(viewTx.amountPaid)}</span></div>
              {viewTx.changeAmount > 0 && (
                <div className="flex justify-between text-success"><span>Kembalian</span><span>{formatRupiah(viewTx.changeAmount)}</span></div>
              )}
            </div>

            <div className="flex justify-end">
              <Button variant="secondary" icon={<Printer className="w-4 h-4" />} onClick={() => {
                if (viewItems) {
                  printService.printReceipt(viewTx, viewItems.map((i) => ({ name: i.menuItemName, quantity: i.quantity, unitPrice: i.unitPrice, lineTotal: i.lineTotal })));
                }
              }}>
                Print Struk
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
