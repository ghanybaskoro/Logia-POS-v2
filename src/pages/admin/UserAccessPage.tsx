import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import { Badge } from '@/components/ui/Badge';
import { SearchBar } from '@/components/common/SearchBar';
import { UserRole } from '@/types/enums';
import { PERMISSION_DEFINITIONS, DEFAULT_PERMISSIONS } from '@/config/permissions';
import type { User, UserPermission } from '@/types/entities';

const roleOptions = [
  { value: UserRole.WaiterCashier, label: 'Waiter / Kasir' },
  { value: UserRole.Chef, label: 'Chef' },
];

export default function UserAccessPage() {
  const addToast = useUiStore((s) => s.addToast);
  const users = useLiveQuery(() => db.users.toArray());

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permOpen, setPermOpen] = useState(false);
  const [permUserId, setPermUserId] = useState<string | null>(null);
  const [permissionStates, setPermissionStates] = useState<Record<string, boolean>>({});

  // Form state
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState(UserRole.WaiterCashier as string);
  const [formPin, setFormPin] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = (users || []).filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search && !u.displayName.toLowerCase().includes(search.toLowerCase()) && !u.username.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const roleFilterOptions = [
    { value: 'all', label: 'Semua Role' },
    { value: UserRole.Owner, label: 'Owner' },
    { value: UserRole.WaiterCashier, label: 'Waiter / Kasir' },
    { value: UserRole.Chef, label: 'Chef' },
  ];

  const hashValue = async (value: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  const openForm = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormName(user.displayName);
      setFormUsername(user.username);
      setFormPassword('');
      setFormRole(user.role);
      setFormPin('');
      setFormActive(user.isActive);
    } else {
      setEditingUser(null);
      setFormName('');
      setFormUsername('');
      setFormPassword('');
      setFormRole(UserRole.WaiterCashier);
      setFormPin('');
      setFormActive(true);
    }
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!formName || !formUsername) return;
    setSaving(true);
    const now = nowISO();

    try {
      if (editingUser) {
        const updates: Partial<User> = {
          displayName: formName,
          role: formRole as UserRole,
          isActive: formActive,
          updatedAt: now,
        };
        if (formPassword) updates.passwordHash = await hashValue(formPassword);
        if (formPin) updates.pin = await hashValue(formPin);
        await db.users.update(editingUser.id, updates);
        addToast({ type: 'success', message: 'Pengguna diperbarui' });
      } else {
        if (!formPassword) {
          addToast({ type: 'error', message: 'Password wajib diisi' });
          setSaving(false);
          return;
        }
        // Check unique username
        const existing = await db.users.where('username').equals(formUsername).first();
        if (existing) {
          addToast({ type: 'error', message: 'Username sudah digunakan' });
          setSaving(false);
          return;
        }

        const userId = generateUUID();
        const passwordHash = await hashValue(formPassword);
        const pinHash = formPin ? await hashValue(formPin) : null;

        await db.users.add({
          id: userId,
          username: formUsername,
          passwordHash,
          role: formRole as UserRole,
          displayName: formName,
          pin: pinHash,
          isActive: formActive,
          lastLoginAt: null,
          createdAt: now,
          updatedAt: now,
        });

        // Create default permissions
        const defaults = DEFAULT_PERMISSIONS[formRole as UserRole] || {};
        const permissions: UserPermission[] = Object.entries(defaults).map(([key, granted]) => ({
          id: generateUUID(),
          userId,
          permissionKey: key,
          granted,
          createdAt: now,
          updatedAt: now,
        }));
        if (permissions.length > 0) {
          await db.userPermissions.bulkAdd(permissions);
        }

        addToast({ type: 'success', message: 'Pengguna ditambahkan' });
      }
      setFormOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const openPermissions = async (userId: string) => {
    const perms = await db.userPermissions.where('userId').equals(userId).toArray();
    const states: Record<string, boolean> = {};
    for (const perm of perms) {
      states[perm.permissionKey] = perm.granted;
    }
    setPermissionStates(states);
    setPermUserId(userId);
    setPermOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!permUserId) return;
    setSaving(true);
    const now = nowISO();

    try {
      await db.userPermissions.where('userId').equals(permUserId).delete();
      const permissions: UserPermission[] = Object.entries(permissionStates).map(([key, granted]) => ({
        id: generateUUID(),
        userId: permUserId,
        permissionKey: key,
        granted,
        createdAt: now,
        updatedAt: now,
      }));
      await db.userPermissions.bulkAdd(permissions);
      addToast({ type: 'success', message: 'Hak akses diperbarui' });
      setPermOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <SearchBar value={search} onChange={setSearch} placeholder="Cari pengguna..." className="flex-1 min-w-[200px]" />
        <Select options={roleFilterOptions} value={roleFilter} onChange={setRoleFilter} className="w-44" />
        <Button onClick={() => openForm()} icon={<Plus className="w-4 h-4" />}>Tambah Pengguna</Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">Belum ada pengguna</div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary border-b border-border">
                <th className="text-left px-4 py-3">Nama</th>
                <th className="text-left px-4 py-3">Username</th>
                <th className="text-left px-4 py-3">Role</th>
                <th className="text-center px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id} className="border-b border-border/50 hover:bg-surface-elevated/50">
                  <td className="px-4 py-3 text-text-primary font-medium">{user.displayName}</td>
                  <td className="px-4 py-3 text-text-secondary">{user.username}</td>
                  <td className="px-4 py-3">
                    <Badge variant={user.role === UserRole.Owner ? 'primary' : user.role === UserRole.Chef ? 'warning' : 'info'} size="sm">
                      {user.role === UserRole.Owner ? 'Owner' : user.role === UserRole.Chef ? 'Chef' : 'Kasir'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={user.isActive ? 'success' : 'error'} size="sm">
                      {user.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => openForm(user)}>Edit</Button>
                      {user.role !== UserRole.Owner && (
                        <Button size="sm" variant="ghost" onClick={() => openPermissions(user.id)}>Hak Akses</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* User Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'} size="md">
        <div className="space-y-4">
          <Input label="Nama Lengkap" value={formName} onChange={(e) => setFormName(e.target.value)} />
          <Input label="Username" value={formUsername} onChange={(e) => setFormUsername(e.target.value)} disabled={!!editingUser} />
          <Input label={editingUser ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password'} type="password" value={formPassword} onChange={(e) => setFormPassword(e.target.value)} />
          {!editingUser || editingUser.role !== UserRole.Owner ? (
            <Select label="Role" options={roleOptions} value={formRole} onChange={setFormRole} />
          ) : null}
          <Input label="PIN (4-6 digit)" value={formPin} onChange={(e) => setFormPin(e.target.value)} maxLength={6} placeholder={editingUser ? 'Kosongkan jika tidak diubah' : '4-6 digit'} />
          <Toggle checked={formActive} onChange={setFormActive} label="Aktif" />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSave} loading={saving} disabled={!formName || !formUsername}>Simpan</Button>
          </div>
        </div>
      </Modal>

      {/* Permission Checklist Modal */}
      <Modal open={permOpen} onClose={() => setPermOpen(false)} title="Atur Hak Akses" size="md">
        <div className="space-y-3">
          {PERMISSION_DEFINITIONS.map((perm) => (
            <div key={perm.key} className="flex items-center justify-between py-2 border-b border-border/50">
              <div>
                <p className="text-sm text-text-primary font-medium">{perm.label}</p>
                <p className="text-xs text-text-secondary">{perm.description}</p>
              </div>
              <Toggle
                checked={permissionStates[perm.key] ?? false}
                onChange={(checked) => setPermissionStates({ ...permissionStates, [perm.key]: checked })}
                size="sm"
              />
            </div>
          ))}
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="ghost" onClick={() => setPermOpen(false)}>Batal</Button>
            <Button onClick={handleSavePermissions} loading={saving}>Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
