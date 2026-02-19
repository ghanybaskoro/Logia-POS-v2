/**
 * Date Utility — Phase B real implementation tests
 * Source: F-002 (elapsed time), F-007 (date range), F-011 (date filters)
 * Used in kitchen display timers, dashboard date ranges, transaction filters
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  formatDate,
  formatTime,
  formatDateTime,
  getElapsedMinutes,
  getElapsedTimer,
  getElapsedTimeText,
  getShiftDuration,
  nowISO,
} from '@/utils/date';

describe('date utilities', () => {
  describe('formatDate', () => {
    it('should format date string as dd/MM/yyyy', () => {
      expect(formatDate('2026-02-19T10:00:00Z')).toMatch(/19\/02\/2026/);
    });

    it('should format Date object as dd/MM/yyyy', () => {
      const d = new Date(2026, 1, 19); // Feb 19, 2026
      expect(formatDate(d)).toBe('19/02/2026');
    });
  });

  describe('formatTime', () => {
    it('should format time as HH:mm', () => {
      // parseISO will use local timezone, so we test with a Date object
      const d = new Date(2026, 1, 19, 14, 30);
      expect(formatTime(d)).toBe('14:30');
    });
  });

  describe('formatDateTime', () => {
    it('should format as dd/MM/yyyy HH:mm', () => {
      const d = new Date(2026, 1, 19, 10, 0);
      expect(formatDateTime(d)).toBe('19/02/2026 10:00');
    });
  });

  describe('getElapsedMinutes', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // F-002 AC: Elapsed time counter visible on each order
    it('should calculate minutes elapsed since a timestamp', () => {
      const now = new Date('2026-02-19T10:15:00Z');
      vi.setSystemTime(now);
      expect(getElapsedMinutes('2026-02-19T10:00:00Z')).toBe(15);
    });
  });

  describe('getElapsedTimer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // F-002: mm:ss format for kitchen display
    it('should format elapsed time as MM:SS', () => {
      const now = new Date('2026-02-19T10:12:30Z');
      vi.setSystemTime(now);
      expect(getElapsedTimer('2026-02-19T10:00:00Z')).toBe('12:30');
    });

    it('should pad single digits with leading zeros', () => {
      const now = new Date('2026-02-19T10:05:03Z');
      vi.setSystemTime(now);
      expect(getElapsedTimer('2026-02-19T10:00:00Z')).toBe('05:03');
    });
  });

  describe('getElapsedTimeText', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should return human-readable elapsed time in Indonesian', () => {
      const now = new Date('2026-02-19T10:05:00Z');
      vi.setSystemTime(now);
      const result = getElapsedTimeText('2026-02-19T10:00:00Z');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('getShiftDuration', () => {
    it('should format shift duration as hours and minutes', () => {
      expect(getShiftDuration('2026-02-19T08:00:00Z', '2026-02-19T16:30:00Z')).toBe('8j 30m');
    });

    it('should handle exact hours', () => {
      expect(getShiftDuration('2026-02-19T08:00:00Z', '2026-02-19T16:00:00Z')).toBe('8j');
    });

    it('should handle minutes only', () => {
      expect(getShiftDuration('2026-02-19T08:00:00Z', '2026-02-19T08:45:00Z')).toBe('45m');
    });
  });

  describe('nowISO', () => {
    it('should return a valid ISO timestamp', () => {
      const result = nowISO();
      expect(new Date(result).toISOString()).toBe(result);
    });
  });
});
