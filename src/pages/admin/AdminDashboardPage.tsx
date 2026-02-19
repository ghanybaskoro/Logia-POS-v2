import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { TrendingUp, TrendingDown, Package } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatRupiah } from '@/utils/currency';
import { useLowStockItems } from '@/db/hooks';

type DateRange = 'today' | 'week' | 'month';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRange>('today');
  const lowStockItems = useLowStockItems();

  const dateFilter = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    if (dateRange === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === 'week') {
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setMonth(now.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
    }
    return start.toISOString();
  }, [dateRange]);

  const transactions = useLiveQuery(
    () => db.transactions.where('createdAt').above(dateFilter).toArray(),
    [dateFilter],
  );

  const shifts = useLiveQuery(
    () => db.shifts.where('startTime').above(dateFilter).toArray(),
    [dateFilter],
  );

  const voids = useLiveQuery(
    () => db.voidRecords.where('createdAt').above(dateFilter).toArray(),
    [dateFilter],
  );

  const txList = transactions || [];
  const activeTxList = txList.filter((t) => !t.isVoided);

  const totalRevenue = activeTxList.reduce((s, t) => s + t.grandTotal, 0);
  const txCount = activeTxList.length;
  const avgPerTx = txCount > 0 ? Math.round(totalRevenue / txCount) : 0;
  const cashTotal = activeTxList.filter((t) => t.paymentMethod === 'Tunai').reduce((s, t) => s + t.grandTotal, 0);
  const digitalTotal = totalRevenue - cashTotal;
  const voidCount = (voids || []).length;
  const voidTotal = (voids || []).reduce((s, v) => s + v.voidAmount, 0);
  const discountTotal = activeTxList.reduce((s, t) => s + t.discountAmount, 0);

  // Top selling items
  const topItems = useMemo(() => {
    if (!txList.length) return [];
    const itemMap = new Map<string, { name: string; qty: number; revenue: number }>();

    // We'd need order items, but for now aggregate from transactions
    return Array.from(itemMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  }, [txList]);

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    activeTxList.forEach((t) => {
      const existing = map.get(t.paymentMethod) || { count: 0, total: 0 };
      map.set(t.paymentMethod, { count: existing.count + 1, total: existing.total + t.grandTotal });
    });
    return Array.from(map.entries()).map(([method, data]) => ({ method, ...data }));
  }, [activeTxList]);

  // Peak hours
  const peakHours = useMemo(() => {
    const hours = new Array(24).fill(0);
    activeTxList.forEach((t) => {
      const hour = new Date(t.createdAt).getHours();
      hours[hour]++;
    });
    return hours;
  }, [activeTxList]);

  const peakHour = peakHours.indexOf(Math.max(...peakHours));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-text-primary">Dashboard Bisnis</h1>
        <div className="flex gap-1">
          {(['today', 'week', 'month'] as DateRange[]).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 rounded text-sm transition-colors ${
                dateRange === range
                  ? 'bg-primary text-white'
                  : 'bg-surface-elevated text-text-secondary hover:text-text-primary'
              }`}
            >
              {range === 'today' ? 'Hari Ini' : range === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <KpiCard label="Total Pendapatan" value={formatRupiah(totalRevenue)} />
        <KpiCard label="Jumlah Transaksi" value={txCount.toString()} />
        <KpiCard label="Rata-rata / Transaksi" value={formatRupiah(avgPerTx)} />
        <KpiCard label="Tunai" value={formatRupiah(cashTotal)} sub={`Digital: ${formatRupiah(digitalTotal)}`} />
        <KpiCard label="Total Void" value={`${voidCount}x`} sub={formatRupiah(voidTotal)} />
        <KpiCard label="Total Diskon" value={formatRupiah(discountTotal)} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Payment Breakdown */}
        <Card>
          <h3 className="font-semibold text-text-primary mb-3">Metode Pembayaran</h3>
          {paymentBreakdown.length === 0 ? (
            <p className="text-sm text-text-secondary text-center py-4">Belum ada data</p>
          ) : (
            <div className="space-y-2">
              {paymentBreakdown.map((item) => (
                <div key={item.method} className="flex items-center justify-between text-sm">
                  <span className="text-text-primary">{item.method}</span>
                  <div className="text-right">
                    <span className="text-text-primary font-medium">{formatRupiah(item.total)}</span>
                    <span className="text-text-secondary ml-2">({item.count}x)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Peak Hours */}
        <Card>
          <h3 className="font-semibold text-text-primary mb-3">Jam Sibuk</h3>
          {activeTxList.length === 0 ? (
            <p className="text-sm text-text-secondary text-center py-4">Belum ada data</p>
          ) : (
            <div>
              <p className="text-sm text-text-secondary mb-2">
                Jam tersibuk: <span className="text-primary font-bold">{peakHour}:00</span>
              </p>
              <div className="flex items-end gap-0.5 h-20">
                {peakHours.slice(6, 23).map((count, i) => {
                  const maxCount = Math.max(...peakHours);
                  const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center">
                      <div
                        className="w-full bg-primary/50 rounded-t"
                        style={{ height: `${Math.max(2, height)}%` }}
                      />
                      {i % 3 === 0 && (
                        <span className="text-[10px] text-text-secondary mt-1">{i + 6}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Shift Performance */}
      <Card>
        <h3 className="font-semibold text-text-primary mb-3">Performa Shift</h3>
        {(shifts || []).length === 0 ? (
          <p className="text-sm text-text-secondary text-center py-4">Belum ada data shift</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b border-border">
                  <th className="text-left py-2">Shift</th>
                  <th className="text-left py-2">Tanggal</th>
                  <th className="text-right py-2">Transaksi</th>
                  <th className="text-right py-2">Pendapatan</th>
                  <th className="text-right py-2">Selisih</th>
                </tr>
              </thead>
              <tbody>
                {(shifts || []).map((shift) => (
                  <tr key={shift.id} className="border-b border-border/50">
                    <td className="py-2 text-text-primary">{shift.shiftNumber}</td>
                    <td className="py-2 text-text-secondary">{new Date(shift.startTime).toLocaleDateString('id-ID')}</td>
                    <td className="py-2 text-right text-text-primary">{shift.transactionCount}</td>
                    <td className="py-2 text-right text-text-primary">{formatRupiah(shift.totalRevenue)}</td>
                    <td className="py-2 text-right">
                      {shift.discrepancy !== null ? (
                        <span className={shift.discrepancy === 0 ? 'text-success' : Math.abs(shift.discrepancy) <= 1000 ? 'text-success' : 'text-error'}>
                          {formatRupiah(shift.discrepancy)}
                        </span>
                      ) : (
                        <span className="text-text-secondary">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Low Stock */}
      {(lowStockItems || []).length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-text-primary flex items-center gap-2">
              <Package className="w-4 h-4 text-error" />
              Stok Rendah
              <Badge variant="error" size="sm">{(lowStockItems || []).length}</Badge>
            </h3>
            <button
              onClick={() => navigate('/admin/inventory')}
              className="text-sm text-primary hover:opacity-80"
            >
              Kelola Stok
            </button>
          </div>
          <div className="space-y-2">
            {(lowStockItems || []).slice(0, 5).map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span className="text-text-primary">{item.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-text-secondary">{item.quantity} {item.unit}</span>
                  <Badge variant={item.quantity <= 0 ? 'error' : 'warning'} size="sm">
                    {item.quantity <= 0 ? 'Habis' : 'Rendah'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-surface border border-border rounded-lg p-4">
      <p className="text-xs text-text-secondary mb-1">{label}</p>
      <p className="text-xl font-bold text-text-primary">{value}</p>
      {sub && <p className="text-xs text-text-secondary mt-0.5">{sub}</p>}
    </div>
  );
}
