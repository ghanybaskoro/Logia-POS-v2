import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePinGate } from '@/hooks/usePinGate';
import { shiftService } from '@/services/shiftService';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Numpad } from '@/components/common/Numpad';
import { formatRupiah } from '@/utils/currency';
import { formatDateTime } from '@/utils/date';

export default function OpenShiftPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const addToast = useUiStore((s) => s.addToast);

  const [step, setStep] = useState<'pin' | 'balance'>('pin');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinVerifying, setPinVerifying] = useState(false);
  const [balanceInput, setBalanceInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { verify, lockedMinutes } = usePinGate();

  const handlePinSubmit = async () => {
    setPinError(null);
    setPinVerifying(true);
    const success = await verify(pin);
    setPinVerifying(false);

    if (success) {
      setStep('balance');
      setPin('');
    } else {
      setPinError('PIN salah');
    }
  };

  const handleOpenShift = async () => {
    if (!user) return;
    const balance = parseInt(balanceInput) || 0;
    setSubmitting(true);

    try {
      await shiftService.openShift(user.id, balance);
      addToast({ type: 'success', message: 'Shift berhasil dibuka' });
      navigate('/pos/orders', { replace: true });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal membuka shift' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto space-y-6 py-4">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-text-primary">Buka Kasir</h2>
        <p className="text-sm text-text-secondary mt-1">
          {user?.displayName} - {formatDateTime(new Date().toISOString())}
        </p>
      </div>

      {/* Step 1: PIN */}
      {step === 'pin' && (
        <div className="bg-surface border border-border rounded-lg p-6 space-y-4">
          <h3 className="text-center font-medium text-text-primary">Verifikasi PIN</h3>

          {lockedMinutes ? (
            <div className="text-center">
              <p className="text-error text-sm">Akun terkunci. Coba dalam {lockedMinutes} menit.</p>
            </div>
          ) : (
            <>
              <Input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan PIN"
                error={pinError || undefined}
                maxLength={6}
                autoFocus
                className="text-center text-2xl tracking-widest"
              />
              <Numpad value={pin} onChange={setPin} maxLength={6} />
              <Button className="w-full" onClick={handlePinSubmit} loading={pinVerifying} disabled={!pin}>
                Verifikasi
              </Button>
            </>
          )}
        </div>
      )}

      {/* Step 2: Opening Balance */}
      {step === 'balance' && (
        <div className="bg-surface border border-border rounded-lg p-6 space-y-4">
          <h3 className="text-center font-medium text-text-primary">Modal Awal Operasional</h3>
          <div className="text-center">
            <p className="text-3xl font-bold text-text-primary">
              {formatRupiah(parseInt(balanceInput) || 0)}
            </p>
          </div>
          <Numpad value={balanceInput} onChange={setBalanceInput} />
          <Button
            className="w-full"
            onClick={handleOpenShift}
            loading={submitting}
            disabled={!balanceInput || parseInt(balanceInput) <= 0}
          >
            Buka Shift
          </Button>
        </div>
      )}
    </div>
  );
}
