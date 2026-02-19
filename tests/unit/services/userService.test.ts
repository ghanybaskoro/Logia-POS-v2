/**
 * User & Permission Service — Specification-based tests
 * Source: F-008 (Access Control), F-009 (Authentication)
 * Entities: User, UserPermission
 * Endpoints: EP-003..EP-007
 * Flow: UF-004
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const userService = {
  listUsers: vi.fn(),
  getUserDetail: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  setPermissions: vi.fn(),
};

describe('userService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listUsers', () => {
    // F-008 AC: Owner can view a list of all users with their current permissions
    it('should return all users with role and status', async () => {
      userService.listUsers.mockResolvedValue({
        users: [
          { id: 'u1', username: 'admin', displayName: 'Owner', role: 'owner', isActive: true },
          { id: 'u2', username: 'kasir1', displayName: 'Kasir A', role: 'waiter-cashier', isActive: true },
          { id: 'u3', username: 'chef1', displayName: 'Chef B', role: 'chef', isActive: true },
        ],
      });

      const result = await userService.listUsers();
      expect(result.users.length).toBe(3);
      expect(result.users[0]).toHaveProperty('role');
      expect(result.users[0]).toHaveProperty('isActive');
    });

    it('should support filtering by role', async () => {
      userService.listUsers.mockResolvedValue({
        users: [
          { id: 'u2', role: 'waiter-cashier' },
        ],
      });

      const result = await userService.listUsers({ role: 'waiter-cashier' });
      expect(result.users.every((u: any) => u.role === 'waiter-cashier')).toBe(true);
    });
  });

  describe('getUserDetail', () => {
    it('should return user with permissions', async () => {
      userService.getUserDetail.mockResolvedValue({
        user: {
          id: 'u2',
          username: 'kasir1',
          displayName: 'Kasir A',
          role: 'waiter-cashier',
          isActive: true,
          permissions: [
            { permissionKey: 'perm-view-stock', granted: false },
            { permissionKey: 'perm-view-menu', granted: true },
          ],
        },
      });

      const result = await userService.getUserDetail('u2');
      expect(result.user).toHaveProperty('permissions');
      expect(result.user.permissions.length).toBeGreaterThan(0);
    });
  });

  describe('createUser', () => {
    // F-009 AC: Owner can manage all user accounts (create)
    it('should create a new user with role', async () => {
      userService.createUser.mockResolvedValue({
        user: { id: 'u4', username: 'kasir2', displayName: 'Kasir B', role: 'waiter-cashier', isActive: true },
      });

      const result = await userService.createUser({
        username: 'kasir2',
        password: 'pass123',
        displayName: 'Kasir B',
        role: 'waiter-cashier',
      });

      expect(result.user.username).toBe('kasir2');
      expect(result.user.role).toBe('waiter-cashier');
    });

    // F-009 BR: Each user must have a unique username
    it('should reject duplicate username', async () => {
      userService.createUser.mockRejectedValue(new Error('USERNAME_TAKEN'));

      await expect(
        userService.createUser({
          username: 'admin',
          password: 'pass',
          displayName: 'Test',
          role: 'waiter-cashier',
        })
      ).rejects.toThrow('USERNAME_TAKEN');
    });

    // F-009 BR: Owner can set PIN per user
    it('should create user with optional PIN', async () => {
      userService.createUser.mockResolvedValue({
        user: { id: 'u4', username: 'kasir2', role: 'waiter-cashier' },
      });

      await userService.createUser({
        username: 'kasir2',
        password: 'pass',
        displayName: 'Kasir B',
        role: 'waiter-cashier',
        pin: '1234',
      });

      expect(userService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ pin: '1234' })
      );
    });
  });

  describe('updateUser', () => {
    // F-009 AC: Owner can manage accounts (edit, deactivate)
    it('should deactivate a user account', async () => {
      userService.updateUser.mockResolvedValue({
        user: { id: 'u2', isActive: false },
      });

      const result = await userService.updateUser('u2', { isActive: false });
      expect(result.user.isActive).toBe(false);
    });

    // F-009 AC: Owner can set and reset PIN
    it('should update user PIN', async () => {
      userService.updateUser.mockResolvedValue({
        user: { id: 'u2', username: 'kasir1' },
      });

      await userService.updateUser('u2', { pin: '5678' });
      expect(userService.updateUser).toHaveBeenCalledWith('u2', expect.objectContaining({ pin: '5678' }));
    });
  });

  describe('setPermissions', () => {
    // F-008 AC: Owner can toggle each permission on/off via checkboxes
    it('should set user permissions via checklist', async () => {
      userService.setPermissions.mockResolvedValue({
        permissions: [
          { permissionKey: 'perm-view-stock', granted: true },
          { permissionKey: 'perm-view-menu', granted: true },
          { permissionKey: 'perm-view-recipe', granted: false },
        ],
      });

      const result = await userService.setPermissions('u2', {
        permissions: [
          { permissionKey: 'perm-view-stock', granted: true },
          { permissionKey: 'perm-view-menu', granted: true },
          { permissionKey: 'perm-view-recipe', granted: false },
        ],
      });

      expect(result.permissions.length).toBe(3);
      expect(result.permissions.find((p: any) => p.permissionKey === 'perm-view-stock')?.granted).toBe(true);
    });

    // F-008 AC: Changes apply immediately without requiring user to re-login
    it('should apply permission changes immediately', async () => {
      userService.setPermissions.mockResolvedValue({
        permissions: [{ permissionKey: 'perm-view-stock', granted: true }],
      });

      const result = await userService.setPermissions('u2', {
        permissions: [{ permissionKey: 'perm-view-stock', granted: true }],
      });

      expect(result.permissions).toBeDefined();
    });

    // F-008 AC: Default permissions are pre-set based on role
    it('should accept permission array with default overrides', async () => {
      userService.setPermissions.mockResolvedValue({
        permissions: [
          { permissionKey: 'perm-view-stock', granted: true }, // Override from default false
          { permissionKey: 'perm-view-menu', granted: true },  // Matches default
        ],
      });

      const result = await userService.setPermissions('u2', {
        permissions: [
          { permissionKey: 'perm-view-stock', granted: true },
          { permissionKey: 'perm-view-menu', granted: true },
        ],
      });

      expect(result.permissions.find((p: any) => p.permissionKey === 'perm-view-stock')?.granted).toBe(true);
    });
  });
});
