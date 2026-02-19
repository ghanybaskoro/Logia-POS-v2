/**
 * Login Page (S-001) — Phase B real render tests
 * Source: F-009, S-001, UF-005
 * Route: /login
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

// Mock hooks
const mockLogin = vi.fn();
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
    isAuthenticated: false,
    permissions: [],
  }),
}));

import LoginPage from '@/pages/auth/LoginPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe('LoginPage (S-001)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-001: Brand Header -- logo and app name
  it('should display app brand name', () => {
    renderPage();
    expect(screen.getByText('Logia POS')).toBeInTheDocument();
  });

  // S-001: Login Form -- username and password fields
  it('should render username and password input fields', () => {
    renderPage();
    expect(screen.getByPlaceholderText('Masukkan username')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Masukkan password')).toBeInTheDocument();
  });

  // S-001: Login button
  it('should render a login button labeled Masuk', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /masuk/i })).toBeInTheDocument();
  });

  // F-009 AC: Button disabled when fields are empty
  it('should disable Masuk button when fields are empty', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /masuk/i })).toBeDisabled();
  });

  // F-009 AC: Enable button when filled
  it('should enable button when both fields have values', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText('Masukkan username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByPlaceholderText('Masukkan password'), { target: { value: 'pass123' } });
    expect(screen.getByRole('button', { name: /masuk/i })).not.toBeDisabled();
  });

  // F-009 AC: All users are routed to Main Dashboard Hub after login
  it('should navigate to /dashboard after successful login', async () => {
    mockLogin.mockResolvedValue({ success: true, user: { role: 'owner' } });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('Masukkan username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByPlaceholderText('Masukkan password'), { target: { value: 'admin123' } });
    fireEvent.click(screen.getByRole('button', { name: /masuk/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });
  });

  // S-001: Error Message -- displays login errors
  it('should display error message for invalid credentials', async () => {
    mockLogin.mockResolvedValue({ success: false, error: 'Username atau password salah' });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('Masukkan username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByPlaceholderText('Masukkan password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /masuk/i }));

    await waitFor(() => {
      expect(screen.getByText('Username atau password salah')).toBeInTheDocument();
    });
  });
});
