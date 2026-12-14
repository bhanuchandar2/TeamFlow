import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  FOLLOW_UP_TYPES,
  toKolkataInputDate,
  toKolkataInputTime
} from '../../utils/formatters.js';

export default function FollowUpModal({
  open,
  onClose,
  onSaved,
  existingFollowUp = null,
  defaultLeadId = ''
}) {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    lead: '',
    followUpDate: '',
    followUpTime: '10:30',
    followUpType: 'Call',
    personResponsible: '',
    notes: ''
  });

  useEffect(() => {
    if (!open) return;
    setError('');

    Promise.all([
      api.get('/leads', { params: { limit: 200 } }),
      api.get('/users', { params: { activeOnly: true } })
    ]).then(([lRes, uRes]) => {
      setLeads(lRes.data.leads || []);
      setUsers(uRes.data || []);
    });

    if (existingFollowUp) {
      setForm({
        lead: existingFollowUp.lead?._id || existingFollowUp.lead || defaultLeadId || '',
        followUpDate: toKolkataInputDate(existingFollowUp.nextFollowUpDate),
        followUpTime: toKolkataInputTime(existingFollowUp.nextFollowUpDate),
        followUpType: existingFollowUp.followUpType || 'Call',
        personResponsible: existingFollowUp.personResponsible?._id || existingFollowUp.personResponsible || user?._id || '',
        notes: existingFollowUp.followUpNotes || existingFollowUp.summary || ''
      });
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setForm({
        lead: defaultLeadId || '',
        followUpDate: toKolkataInputDate(tomorrow),
        followUpTime: '10:30',
        followUpType: 'Call',
        personResponsible: user?._id || '',
        notes: ''
      });
    }
  }, [open, existingFollowUp, defaultLeadId, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (existingFollowUp) {
        await api.put(`/interactions/follow-ups/${existingFollowUp._id}`, {
          followUpDate: form.followUpDate,
          followUpTime: form.followUpTime,
          followUpType: form.followUpType,
          personResponsible: form.personResponsible,
          notes: form.notes
        });
      } else {
        await api.post('/interactions/follow-ups', {
          lead: form.lead,
          followUpDate: form.followUpDate,
          followUpTime: form.followUpTime,
          followUpType: form.followUpType,
          personResponsible: form.personResponsible,
          notes: form.notes
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save follow-up.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existingFollowUp ? 'Reschedule / Edit Follow-up' : 'Schedule Follow-up Reminder'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

        {!existingFollowUp && !defaultLeadId && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Lead *</label>
            <select
              required
              className="input-field"
              value={form.lead}
              onChange={(e) => setForm({ ...form, lead: e.target.value })}
            >
              <option value="">Select lead...</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.leadId} · {l.contactName} {l.companyName ? `(${l.companyName})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Date (IST) *</label>
            <input
              type="date"
              required
              className="input-field"
              value={form.followUpDate}
              onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Time (IST) *</label>
            <input
              type="time"
              required
              className="input-field"
              value={form.followUpTime}
              onChange={(e) => setForm({ ...form, followUpTime: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Type *</label>
            <select
              className="input-field"
              value={form.followUpType}
              onChange={(e) => setForm({ ...form, followUpType: e.target.value })}
            >
              {FOLLOW_UP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Team Member</label>
            <select
              className="input-field"
              value={form.personResponsible}
              onChange={(e) => setForm({ ...form, personResponsible: e.target.value })}
            >
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Notes *</label>
          <textarea
            required
            rows={3}
            className="input-field"
            placeholder="e.g., Client asked for a call tomorrow at 10:30 AM to finalize scope"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : existingFollowUp ? 'Save Schedule' : 'Schedule Follow-up'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
