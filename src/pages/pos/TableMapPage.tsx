import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTables } from '@/db/hooks';
import { Badge } from '@/components/ui/Badge';
import { TableStatus } from '@/types/enums';

const statusConfig: Record<string, { label: string; variant: 'success' | 'primary' | 'warning'; bg: string }> = {
  [TableStatus.Available]: { label: 'Kosong', variant: 'success', bg: 'bg-success/10 border-success/30' },
  [TableStatus.Occupied]: { label: 'Terisi', variant: 'primary', bg: 'bg-primary/10 border-primary/30' },
  [TableStatus.NeedsPayment]: { label: 'Bayar', variant: 'warning', bg: 'bg-warning/10 border-warning/30' },
};

export default function TableMapPage() {
  const navigate = useNavigate();
  const tables = useTables();

  const available = (tables || []).filter((t) => t.status === TableStatus.Available).length;
  const occupied = (tables || []).filter((t) => t.status !== TableStatus.Available).length;

  const handleTableClick = (table: { id: string; status: string; activeOrderId: string | null }) => {
    if (table.status === TableStatus.Available) {
      navigate('/pos/orders/new');
    } else if (table.activeOrderId) {
      navigate(`/pos/orders/${table.activeOrderId}/pay`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Bar */}
      <div className="flex gap-3">
        <Badge variant="default">Total: {(tables || []).length}</Badge>
        <Badge variant="success">{available} Kosong</Badge>
        <Badge variant="primary">{occupied} Terisi</Badge>
      </div>

      {/* Table Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
        {(tables || []).map((table) => {
          const config = statusConfig[table.status] || statusConfig[TableStatus.Available];
          return (
            <button
              key={table.id}
              onClick={() => handleTableClick(table)}
              className={`aspect-square rounded-lg border-2 flex flex-col items-center justify-center gap-1 transition-all hover:shadow-md ${config.bg}`}
            >
              <span className="text-2xl font-bold text-text-primary">{table.number}</span>
              <Badge variant={config.variant} size="sm">{config.label}</Badge>
            </button>
          );
        })}
      </div>
    </div>
  );
}
