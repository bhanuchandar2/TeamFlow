import React, { useState } from 'react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { roleLabel } from '../utils/formatters.js';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    title: user?.title || '',
    phone: user?.phone || '',
    currentPassword: '',
    newPassword: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await api.put('/auth/profile', form);
      refreshUser(res.data.user);
      setMessage('Profile updated successfully.');
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Settings</h1>
        <p className="text-xs text-slate-500">Manage your profile and password</p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSave} className="space-y-4">
          {message && <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</div>}
          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">
            <div>
              <span>Email:</span> <strong className="text-slate-800">{user?.email}</strong>
            </div>
            <div>
              <span>Role:</span> <strong className="text-slate-800">{roleLabel(user?.role)}</strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-xs font-semibold text-slate-800">Change Password (Optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
                <input
                  type="password"
                  className="input-field"
                  value={form.currentPassword}
                  onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  className="input-field"
                  value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                />
              </div>
            </div>
          </div>

          <button type="submit" className="btn-primary">Save Settings</button>
        </form>
      </div>
    </div>
  );
}
