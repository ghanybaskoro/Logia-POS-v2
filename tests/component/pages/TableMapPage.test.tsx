/**
 * Table Map Page (S-005) — Phase B real render tests
 * Source: F-010, S-005
 * Route: /pos/tables
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { TableStatus } from '@/types/enums';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockTables = vi.fn();

vi.mock('@/db/hooks', () => ({
  useTables: () => mockTables(),
}));

import TableMapPage from '@/pages/pos/TableMapPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <TableMapPage />
    </MemoryRouter>,
  );
}

const sampleTables = [
  { id: 'tbl-1', number: 1, name: 'Meja 1', capacity: 4, status: TableStatus.Available, activeOrderId: null },
  { id: 'tbl-2', number: 2, name: 'Meja 2', capacity: 4, status: TableStatus.Occupied, activeOrderId: 'ord-1' },
  { id: 'tbl-3', number: 3, name: 'Meja 3', capacity: 6, status: TableStatus.NeedsPayment, activeOrderId: 'ord-2' },
  { id: 'tbl-4', number: 4, name: 'Meja 4', capacity: 4, status: TableStatus.Available, activeOrderId: null },
];

describe('TableMapPage (S-005)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTables.mockReturnValue(sampleTables);
  });

  // S-005: Table Grid
  describe('Table Grid', () => {
    // F-010 AC: Visual grid showing all tables
    it('should display grid of table cards with table numbers', () => {
      renderPage();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('4')).toBeInTheDocument();
    });

    // C-006: table-card states - color-coded
    it('should show Kosong badge for available tables', () => {
      renderPage();
      const kosongBadges = screen.getAllByText('Kosong');
      expect(kosongBadges.length).toBe(2); // tables 1 and 4
    });

    it('should show Terisi badge for occupied tables', () => {
      renderPage();
      expect(screen.getByText('Terisi')).toBeInTheDocument();
    });

    it('should show Bayar badge for tables needing payment', () => {
      renderPage();
      expect(screen.getByText('Bayar')).toBeInTheDocument();
    });

    // F-010 AC: Waiter can tap a table to create or view its active order
    it('should navigate to new order when tapping available table', () => {
      renderPage();
      const tableButtons = screen.getAllByRole('button');
      // Table 1 is available (first in the grid)
      fireEvent.click(tableButtons[0]);
      expect(mockNavigate).toHaveBeenCalledWith('/pos/orders/new');
    });

    it('should navigate to order payment when tapping occupied table', () => {
      renderPage();
      const tableButtons = screen.getAllByRole('button');
      // Table 2 is occupied (second in the grid)
      fireEvent.click(tableButtons[1]);
      expect(mockNavigate).toHaveBeenCalledWith('/pos/orders/ord-1/pay');
    });
  });

  // S-005: Summary Bar
  describe('Summary Bar', () => {
    it('should show total tables, available count, and occupied count', () => {
      renderPage();
      expect(screen.getByText('Total: 4')).toBeInTheDocument();
      expect(screen.getByText('2 Kosong')).toBeInTheDocument();
      expect(screen.getByText('2 Terisi')).toBeInTheDocument();
    });
  });

  // Empty state
  it('should handle no tables loaded yet', () => {
    mockTables.mockReturnValue(undefined);
    renderPage();
    expect(screen.getByText('Total: 0')).toBeInTheDocument();
  });
});
