import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Printer, AlertTriangle } from 'lucide-react';
import { useShift } from '@/hooks/useShift';
import { useUiStore } from '@/stores/uiStore';
import { shiftService } from '@/services/shiftService';
import { printService } from '@/services/printService';
import { Button } from '@/components/ui/Button';
import { Numpad } from '@/components/common/Numpad';
import { Modal } from '@/components/ui/Modal';
import { formatRupiah } from '@/utils/currency';
import { formatDateTime, getShiftDuration } from '@/utils/date';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';

export default function CloseShiftPage() {
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);
  const { activeShift } = useShift();

  const transactions = useLiveQuery(
    () => activeShift ? db.transactions.where('shiftId').equals(activeShift.id).toArray() : [],
    [activeShift?.id],
  );

  const [cashInput, setCashInput] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  if (!activeShift) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-text-secondary">Tidak ada shift aktif</p>
      </div>
    );
  }

  const expectedCash = activeShift.openingBalance + activeShift.cashSalesTotal;
  const actualCash = parseInt(cashInput) || 0;
  const discrepancy = actualCash - expectedCash;
  const absDiscrepancy = Math.abs(discrepancy);

  const discrepancyLevel = absDiscrepancy <= 1000 ? 'match' : absDiscrepancy <= 10000 ? 'minor' : 'major';
  const discrepancyColor = discrepancyLevel === 'match' ? 'text-success' : discrepancyLevel === 'minor' ? 'text-warning' : 'text-error';
  const discrepancyBg = discrepancyLevel === 'match' ? 'bg-success/10' : discrepancyLevel === 'minor' ? 'bg-warning/10' : 'bg-error/10';

  const needsNotes = discrepancyLevel !== 'match' && cashInput !== '';
  const canClose = cashInput !== '' && (!needsNotes || notes.trim().length > 0);

  const handleClose = async () => {
    setClosing(true);
    try {
      await shiftService.closeShift(activeShift.id, actualCash, notes || undefined);
      addToast({ type: 'success', message: 'Shift berhasil ditutup' });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menutup shift' });
    } finally {
      setClosing(false);
      setConfirmOpen(false);
    }
  };

  const handlePrintReport = async () => {
    if (!transactions) return;
    const rows = transactions.map((tx) =>
      `<tr>
        <td>${new Date(tx.createdAt).toLocaleTimeString('id-ID')}</td>
        <td>${tx.transactionNumber}</td>
        <td>Rp ${tx.grandTotal.toLocaleString('id-ID')}</td>
        <td>${tx.paymentMethod}</td>
      </tr>`,
    ).join('');

    const html = `<!DOCTYPE html><html><head><style>
      body { font-family: sans-serif; font-size: 12px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #ccc; padding: 4px 8px; text-align: left; }
    </style></head><body>
      <h2>Laporan Shift ${activeShift.shiftNumber}</h2>
      <p>Kasir: ${activeShift.cashierId} | ${formatDateTime(activeShift.startTime)}</p>
      <table><thead><tr><th>Waktu</th><th>ID</th><th>Total</th><th>Metode</th></tr></thead>
      <tbody>${rows}</tbody></table>
    </body></html>`;

    try {
      await printService.printShiftReport(html);
      addToast({ type: 'success', message: 'Laporan berhasil dicetak' });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal mencetak' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Warning Banner */}
      <div className="bg-error/10 border-b border-error/30 px-4 py-3 flex items-center gap-2">
        <Lock className="w-5 h-5 text-error flex-shrink-0" />
        <p className="text-sm text-error font-medium">
          Sesi penutupan kasir. Anda tidak bisa kembali ke operasional.
        </p>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Shift Summary */}
        <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
          <h3 className="font-semibold text-text-primary">Ringkasan Shift</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-text-secondary">Shift</p>
              <p className="text-text-primary font-medium">{activeShift.shiftNumber}</p>
            </div>
            <div>
              <p className="text-text-secondary">Durasi</p>
              <p className="text-text-primary font-medium">{getShiftDuration(activeShift.startTime, new Date().toISOString())}</p>
            </div>
            <div>
              <p className="text-text-secondary">Modal Awal</p>
              <p className="text-text-primary font-medium">{formatRupiah(activeShift.openingBalance)}</p>
            </div>
            <div>
              <p className="text-text-secondary">Total Transaksi</p>
              <p className="text-text-primary font-medium">{activeShift.transactionCount}</p>
            </div>
            <div>
              <p className="text-text-secondary">Penjualan Tunai</p>
              <p className="text-text-primary font-medium">{formatRupiah(activeShift.cashSalesTotal)}</p>
            </div>
            <div>
              <p className="text-text-secondary">Penjualan Digital</p>
              <p className="text-text-primary font-medium">{formatRupiah(activeShift.digitalSalesTotal)}</p>
            </div>
            <div>
              <p className="text-text-secondary">Total Pendapatan</p>
              <p className="text-text-primary font-bold">{formatRupiah(activeShift.totalRevenue)}</p>
            </div>
            <div>
              <p className="text-text-secondary">Void</p>
              <p className="text-text-primary font-medium">{activeShift.voidCount}x ({formatRupiah(activeShift.voidTotal)})</p>
            </div>
          </div>
        </div>

        {/* Transaction Report */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-text-primary">Laporan Transaksi</h3>
            <Button size="sm" variant="secondary" onClick={handlePrintReport}>
              <Printer className="w-4 h-4" /> Cetak
            </Button>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {(transactions || []).length === 0 ? (
              <p className="text-sm text-text-secondary text-center py-4">Belum ada transaksi</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-secondary border-b border-border">
                    <th className="text-left py-1">Waktu</th>
                    <th className="text-left py-1">ID</th>
                    <th className="text-right py-1">Total</th>
                    <th className="text-right py-1">Metode</th>
                  </tr>
                </thead>
                <tbody>
                  {(transactions || []).map((tx) => (
                    <tr key={tx.id} className="border-b border-border/50">
                      <td className="py-1 text-text-primary">{new Date(tx.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="py-1 text-text-secondary">{tx.transactionNumber}</td>
                      <td className="py-1 text-right text-text-primary">{formatRupiah(tx.grandTotal)}</td>
                      <td className="py-1 text-right text-text-secondary">{tx.paymentMethod}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Cash Reconciliation */}
        <div className="bg-surface border border-border rounded-lg p-4 space-y-4">
          <h3 className="font-semibold text-text-primary">Rekonsiliasi Kas</h3>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Kas Diharapkan</span>
            <span className="text-text-primary font-bold">{formatRupiah(expectedCash)}</span>
          </div>
          <div className="text-center">
            <p className="text-sm text-text-secondary mb-1">Kas Aktual (Hitung Fisik)</p>
            <p className="text-3xl font-bold text-text-primary">{formatRupiah(actualCash)}</p>
          </div>
          <Numpad value={cashInput} onChange={setCashInput} />

          {/* Discrepancy */}
          {cashInput && (
            <div className={`rounded-lg p-3 ${discrepancyBg}`}>
              <p className={`text-sm font-medium ${discrepancyColor}`}>
                {discrepancyLevel === 'match' ? 'Sesuai' : discrepancy > 0 ? `Surplus ${formatRupiah(absDiscrepancy)}` : `Kurang ${formatRupiah(absDiscrepancy)}`}
              </p>
            </div>
          )}

          {/* Notes */}
          {needsNotes && (
            <div>
              <label className="text-sm text-error font-medium flex items-center gap-1 mb-1">
                <AlertTriangle className="w-4 h-4" /> Catatan wajib diisi (ada selisih)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jelaskan penyebab selisih..."
                className="w-full bg-surface-elevated border border-error/50 rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary resize-none h-20 focus:outline-none focus:border-error"
              />
            </div>
          )}
          {!needsNotes && cashInput && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan (opsional)"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary resize-none h-16 focus:outline-none focus:border-primary"
            />
          )}
        </div>

        {/* Close Button */}
        <Button
          className="w-full"
          size="lg"
          variant="danger"
          disabled={!canClose}
          onClick={() => setConfirmOpen(true)}
        >
          Tutup Shift
        </Button>

        {/* Confirmation Modal */}
        <Modal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Konfirmasi Tutup Shift"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-text-secondary">
              Shift akan ditutup secara permanen. Data tidak dapat diubah setelah ditutup.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Batal</Button>
              <Button variant="danger" onClick={handleClose} loading={closing}>
                Tutup Shift
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}
