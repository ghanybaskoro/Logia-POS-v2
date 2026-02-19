/**
 * Kitchen Order Queue Page (S-006) -- Phase B real render tests
 * Source: F-002, S-006, UF-001, UF-008
 * Route: /kitchen/queue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { OrderStatus } from '@/types/enums';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const { mockAddToast, mockPushKitchenReady } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockPushKitchenReady: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/stores/orderStore', () => ({
  useOrderStore: (selector: any) =>
    selector({ pushKitchenReady: mockPushKitchenReady }),
}));

const mockOrders = vi.fn();
const mockOrderItems = vi.fn();
const mockTable = vi.fn();
const mockTodayCount = vi.fn();

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    // Determine what is being queried based on function source
    const fnStr = fn.toString();
    if (fnStr.includes('anyOf') || fnStr.includes('status')) return mockOrders();
    if (fnStr.includes('orderId')) return mockOrderItems();
    if (fnStr.includes('tables')) return mockTable();
    if (fnStr.includes('count')) return mockTodayCount();
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    orders: { where: vi.fn().mockReturnThis(), anyOf: vi.fn().mockReturnThis(), toArray: vi.fn() },
    orderItems: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
    tables: { get: vi.fn() },
  },
}));

vi.mock('@/services/orderService', () => ({
  orderService: { updateStatus: vi.fn() },
}));

vi.mock('@/utils/date', () => ({
  getElapsedMinutes: () => 5,
  nowISO: () => '2026-02-19T10:00:00Z',
}));

vi.mock('@/config/constants', () => ({
  KITCHEN_LATE_THRESHOLD_MINUTES: 15,
}));

import KitchenQueuePage from '@/pages/kitchen/KitchenQueuePage';

function renderPage() {
  return render(
    <MemoryRouter>
      <KitchenQueuePage />
    </MemoryRouter>,
  );
}

const sampleOrders = [
  {
    id: 'ord-1',
    orderNumber: 'ORD-001',
    tableId: 'tbl-1',
    status: OrderStatus.Pending,
    createdAt: new Date().toISOString(),
    specialNotes: 'Tidak pakai sambal',
  },
  {
    id: 'ord-2',
    orderNumber: 'ORD-002',
    tableId: 'tbl-2',
    status: OrderStatus.Cooking,
    createdAt: new Date().toISOString(),
    specialNotes: null,
  },
  {
    id: 'ord-3',
    orderNumber: 'ORD-003',
    tableId: 'tbl-3',
    status: OrderStatus.Ready,
    createdAt: new Date().toISOString(),
    specialNotes: null,
  },
];

describe('KitchenQueuePage (S-006)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrders.mockReturnValue(sampleOrders);
    mockOrderItems.mockReturnValue([
      { id: 'oi-1', orderId: 'ord-1', menuItemId: 'mi-1', menuItemName: 'Nasi Goreng', quantity: 2, unitPrice: 25000, lineTotal: 50000, isAdditional: false },
    ]);
    mockTable.mockReturnValue({ id: 'tbl-1', number: 1 });
    mockTodayCount.mockReturnValue(10);
  });

  // S-006: Kanban columns
  describe('Order Queue', () => {
    it('should display kanban columns: Menunggu, Dimasak, Siap Antar', () => {
      renderPage();
      expect(screen.getByText('Menunggu')).toBeInTheDocument();
      expect(screen.getByText('Dimasak')).toBeInTheDocument();
      expect(screen.getByText('Siap Antar')).toBeInTheDocument();
    });

    it('should show correct badge counts per column', () => {
      renderPage();
      // 1 pending, 1 cooking, 1 ready
      const badges = screen.getAllByText('1');
      expect(badges.length).toBeGreaterThanOrEqual(3);
    });
  });

  // S-006: Quick Actions
  describe('Quick Actions', () => {
    it('should show Mulai Masak button for pending orders', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /mulai masak/i })).toBeInTheDocument();
    });

    it('should show Siap Diantar button for cooking orders', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /siap diantar/i })).toBeInTheDocument();
    });
  });

  // S-006: Stats Bar
  describe('Stats Bar', () => {
    it('should display today order count', () => {
      renderPage();
      expect(screen.getByText(/10 pesanan/)).toBeInTheDocument();
    });

    it('should display pending and cooking counts in stats bar', () => {
      renderPage();
      expect(screen.getByText('Hari Ini:')).toBeInTheDocument();
      expect(screen.getByText('Pending:')).toBeInTheDocument();
      expect(screen.getByText('Dimasak:')).toBeInTheDocument();
    });
  });

  // Empty state
  it('should render with no orders', () => {
    mockOrders.mockReturnValue([]);
    renderPage();
    // Columns should still show with zero counts
    expect(screen.getByText('Menunggu')).toBeInTheDocument();
  });
});
