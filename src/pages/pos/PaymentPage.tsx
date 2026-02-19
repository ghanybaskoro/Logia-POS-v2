import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Printer, X } from 'lucide-react';
import { db } from '@/db/database';
import { useLiveQuery } from 'dexie-react-hooks';
import { useUiStore } from '@/stores/uiStore';
import { paymentService } from '@/services/paymentService';
import { printService } from '@/services/printService';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Numpad } from '@/components/common/Numpad';
import { formatRupiah, calculateDiscountAmount } from '@/utils/currency';
import type { Order, OrderItem, Transaction, Discount, Settings, PaymentMethodConfig } from '@/types/entities';
import { DiscountType } from '@/types/enums';

export default function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);

  const order = useLiveQuery(() => orderId ? db.orders.get(orderId) : undefined, [orderId]);
  const orderItems = useLiveQuery(() => orderId ? db.orderItems.where('orderId').equals(orderId).toArray() : [], [orderId]);
  const settings = useLiveQuery(() => db.settings.toArray().then((s) => s[0]));
  const discounts = useLiveQuery(() => db.discounts.where('isActive').equals(1).toArray());
  const paymentMethods = useLiveQuery(() => db.paymentMethodConfigs.where('isEnabled').equals(1).toArray());

  const [activeTab, setActiveTab] = useState('Tunai');
  const [cashInput, setCashInput] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('');
  const [refNumber, setRefNumber] = useState('');
  const [digitalConfirmed, setDigitalConfirmed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [successTransaction, setSuccessTransaction] = useState<Transaction | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<Discount | null>(null);

  // Initialize discount from order if already applied
  useEffect(() => {
    if (order?.discountId && discounts) {
      const d = discounts.find((d) => d.id === order.discountId);
      if (d) setAppliedDiscount(d);
    }
  }, [order, discounts]);

  const ppnEnabled = settings?.ppnEnabled ?? true;
  const ppnRate = settings?.ppnRate ?? 11;
  const subtotal = order?.subtotal ?? 0;
  const discountAmount = appliedDiscount
    ? calculateDiscountAmount(subtotal, appliedDiscount.type as any, appliedDiscount.value)
    : (order?.discountAmount ?? 0);

  const breakdown = paymentService.calculateBreakdown(subtotal, discountAmount, ppnEnabled, ppnRate);
  const cashAmount = parseInt(cashInput) || 0;
  const changeAmount = Math.max(0, cashAmount - breakdown.grandTotal);

  const quickAmounts = [50000, 100000, 150000, 200000, 500000];

  const ewalletProviders = useMemo(
    () => (paymentMethods || []).filter((m) => m.methodType === 'ewallet'),
    [paymentMethods],
  );

  const paymentMethodName = useMemo(() => {
    if (activeTab === 'Tunai') return 'Tunai';
    if (activeTab === 'QRIS') return 'QRIS';
    if (activeTab === 'E-Wallet') return selectedProvider || 'E-Wallet';
    if (activeTab === 'Transfer') return 'Transfer Bank';
    return activeTab;
  }, [activeTab, selectedProvider]);

  const canPay = useMemo(() => {
    if (activeTab === 'Tunai') return cashAmount >= breakdown.grandTotal;
    return digitalConfirmed;
  }, [activeTab, cashAmount, breakdown.grandTotal, digitalConfirmed]);

  const handlePay = async () => {
    if (!orderId || !order) return;
    setProcessing(true);

    try {
      const result = await paymentService.processPayment({
        orderId,
        paymentMethod: paymentMethodName,
        amountPaid: activeTab === 'Tunai' ? cashAmount : breakdown.grandTotal,
        digitalPaymentRef: refNumber || undefined,
        discountId: appliedDiscount?.id,
        discountName: appliedDiscount?.name,
        discountAmount,
      });
      setSuccessTransaction(result.transaction);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal memproses pembayaran' });
    } finally {
      setProcessing(false);
    }
  };

  const handlePrint = async () => {
    if (!successTransaction || !orderItems) return;
    try {
      await printService.printReceipt(
        successTransaction,
        orderItems.map((i) => ({ name: i.menuItemName, quantity: i.quantity, unitPrice: i.unitPrice, lineTotal: i.lineTotal })),
        settings?.restaurantName || undefined,
        settings?.receiptFooter || undefined,
      );
      addToast({ type: 'success', message: 'Struk berhasil dicetak' });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal mencetak struk' });
    }
  };

  if (!order) {
    return <div className="text-center py-12 text-text-secondary">Memuat pesanan...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Order Detail */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <h3 className="font-semibold text-text-primary mb-3">Detail Pesanan</h3>
        <div className="space-y-1">
          {(orderItems || []).map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-text-primary">{item.menuItemName} x{item.quantity}</span>
              <span className="text-text-primary">{formatRupiah(item.lineTotal)}</span>
            </div>
          ))}
        </div>
        <hr className="my-3 border-border" />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Subtotal</span>
            <span className="text-text-primary">{formatRupiah(subtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-success">
              <span>Diskon{appliedDiscount ? ` (${appliedDiscount.name})` : ''}</span>
              <span>-{formatRupiah(discountAmount)}</span>
            </div>
          )}
          {ppnEnabled && (
            <div className="flex justify-between">
              <span className="text-text-secondary">PPN ({ppnRate}%)</span>
              <span className="text-text-primary">{formatRupiah(breakdown.ppnAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold pt-1">
            <span className="text-text-primary">Grand Total</span>
            <span className="text-primary">{formatRupiah(breakdown.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Discount Selector */}
      {(discounts || []).length > 0 && (
        <div className="bg-surface border border-border rounded-lg p-4">
          <h4 className="text-sm font-medium text-text-secondary mb-2">Diskon</h4>
          <div className="flex gap-2 flex-wrap">
            {(discounts || []).map((d) => (
              <button
                key={d.id}
                onClick={() => setAppliedDiscount(appliedDiscount?.id === d.id ? null : d)}
                className={`px-3 py-1.5 rounded text-sm border transition-colors ${
                  appliedDiscount?.id === d.id
                    ? 'bg-success/10 border-success text-success'
                    : 'bg-surface-elevated border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {d.name} ({d.type === DiscountType.Percentage ? `${d.value}%` : formatRupiah(d.value)})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Payment Method Tabs */}
      <div className="flex gap-1 overflow-x-auto">
        {['Tunai', 'QRIS', 'E-Wallet', 'Transfer'].map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setDigitalConfirmed(false); }}
            className={`px-4 py-2 rounded text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab
                ? 'bg-primary text-white'
                : 'bg-surface-elevated text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Payment Input */}
      <div className="bg-surface border border-border rounded-lg p-4">
        {activeTab === 'Tunai' && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-text-secondary mb-1">Jumlah Dibayar</p>
              <p className="text-3xl font-bold text-text-primary">{formatRupiah(cashAmount)}</p>
              {cashAmount >= breakdown.grandTotal && (
                <p className="text-success text-sm mt-1">Kembalian: {formatRupiah(changeAmount)}</p>
              )}
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  onClick={() => setCashInput(amt.toString())}
                  className="px-3 py-1.5 rounded bg-surface-elevated border border-border text-sm text-text-primary hover:border-primary"
                >
                  {formatRupiah(amt)}
                </button>
              ))}
              <button
                onClick={() => setCashInput(breakdown.grandTotal.toString())}
                className="px-3 py-1.5 rounded bg-primary/10 border border-primary text-sm text-primary"
              >
                Uang Pas
              </button>
            </div>
            <Numpad value={cashInput} onChange={setCashInput} />
          </div>
        )}

        {activeTab === 'QRIS' && (
          <div className="text-center space-y-4">
            <p className="text-text-secondary text-sm">Minta customer scan QR code ini</p>
            <div className="w-48 h-48 mx-auto bg-surface-elevated border border-border rounded-lg flex items-center justify-center">
              <span className="text-text-secondary text-xs">QR Code QRIS</span>
            </div>
            <Button
              variant={digitalConfirmed ? 'secondary' : 'primary'}
              onClick={() => setDigitalConfirmed(!digitalConfirmed)}
              className="w-full"
            >
              {digitalConfirmed ? 'Batal Konfirmasi' : 'Pembayaran Diterima'}
            </Button>
          </div>
        )}

        {activeTab === 'E-Wallet' && (
          <div className="space-y-4">
            <Select
              label="Pilih Provider"
              options={ewalletProviders.map((p) => ({ value: p.providerName, label: p.providerName }))}
              value={selectedProvider}
              onChange={setSelectedProvider}
              placeholder="Pilih e-wallet..."
            />
            {selectedProvider && (
              <>
                <div className="w-48 h-48 mx-auto bg-surface-elevated border border-border rounded-lg flex items-center justify-center">
                  <span className="text-text-secondary text-xs">QR {selectedProvider}</span>
                </div>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="Nomor referensi (opsional)"
                  className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-primary"
                />
                <Button
                  variant={digitalConfirmed ? 'secondary' : 'primary'}
                  onClick={() => setDigitalConfirmed(!digitalConfirmed)}
                  className="w-full"
                >
                  {digitalConfirmed ? 'Batal Konfirmasi' : 'Pembayaran Diterima'}
                </Button>
              </>
            )}
          </div>
        )}

        {activeTab === 'Transfer' && (
          <div className="space-y-4">
            <div className="bg-surface-elevated rounded p-3 text-sm space-y-1">
              <p className="text-text-secondary">Info Bank:</p>
              <p className="text-text-primary font-medium">Lihat pengaturan untuk detail rekening</p>
            </div>
            <input
              type="text"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
              placeholder="Nomor referensi (opsional)"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-primary"
            />
            <Button
              variant={digitalConfirmed ? 'secondary' : 'primary'}
              onClick={() => setDigitalConfirmed(!digitalConfirmed)}
              className="w-full"
            >
              {digitalConfirmed ? 'Batal Konfirmasi' : 'Transfer Diterima'}
            </Button>
          </div>
        )}
      </div>

      {/* Pay Button */}
      <Button className="w-full" size="lg" onClick={handlePay} loading={processing} disabled={!canPay}>
        Bayar {formatRupiah(breakdown.grandTotal)}
      </Button>

      {/* Success Modal */}
      <Modal
        open={!!successTransaction}
        onClose={() => {}}
        dismissible={false}
        size="md"
      >
        {successTransaction && (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-success" />
            </div>
            <h2 className="text-xl font-bold text-text-primary">Transaksi Berhasil!</h2>

            <div className="text-sm space-y-1 text-left bg-surface-elevated rounded p-4">
              <div className="flex justify-between">
                <span className="text-text-secondary">ID Transaksi</span>
                <span className="text-text-primary">{successTransaction.transactionNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Metode</span>
                <span className="text-text-primary">{successTransaction.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Grand Total</span>
                <span className="text-text-primary font-bold">{formatRupiah(successTransaction.grandTotal)}</span>
              </div>
              {successTransaction.changeAmount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Kembalian</span>
                  <span className="font-bold">{formatRupiah(successTransaction.changeAmount)}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" onClick={handlePrint} className="flex-1">
                <Printer className="w-4 h-4" /> Print Struk
              </Button>
              <Button onClick={() => navigate('/pos/orders')} className="flex-1">
                Selesai
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
