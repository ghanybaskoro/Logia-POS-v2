// Date formatting and elapsed time utilities

import { format, formatDistanceToNow, differenceInMinutes, differenceInSeconds, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { DATE_FORMAT, TIME_FORMAT, DATETIME_FORMAT } from '../config/constants';

/**
 * Format a date string or Date to "dd/MM/yyyy".
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, DATE_FORMAT);
}

/**
 * Format a date string or Date to "HH:mm".
 */
export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, TIME_FORMAT);
}

/**
 * Format a date string or Date to "dd/MM/yyyy HH:mm".
 */
export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, DATETIME_FORMAT);
}

/**
 * Get elapsed time since a given date as a human-readable string.
 * Example: "5 menit yang lalu"
 */
export function getElapsedTimeText(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: idLocale });
}

/**
 * Get elapsed minutes since a given date.
 */
export function getElapsedMinutes(date: string | Date): number {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return differenceInMinutes(new Date(), d);
}

/**
 * Get elapsed time in "MM:SS" format for kitchen timer display.
 */
export function getElapsedTimer(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const totalSeconds = differenceInSeconds(new Date(), d);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Get shift duration as "Xj Ym" (X hours, Y minutes).
 */
export function getShiftDuration(startTime: string | Date, endTime: string | Date): string {
  const start = typeof startTime === 'string' ? parseISO(startTime) : startTime;
  const end = typeof endTime === 'string' ? parseISO(endTime) : endTime;
  const totalMinutes = differenceInMinutes(end, start);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}j`;
  return `${hours}j ${minutes}m`;
}

/**
 * Get current ISO timestamp.
 */
export function nowISO(): string {
  return new Date().toISOString();
}
