import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Archive, ArrowRight } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatCurrency, formatDate, toInputDate, LEAD_STATUSES as STATUSES } from '../utils/formatters.js';

const SOURCES = [
  'LinkedIn',
  'Instagram',
  'Facebook',
  'Referrals',
  'Freelancing Platforms',
  'Website Inquiry',
  'Direct Contact',
  'Other'
];

const emptyForm = {
  contactName: '',
  companyName: '',
  email: '',
  phone: '',
  businessType: '',
  source: 'Website Inquiry',
  serviceRequested: '',
  estimatedBudget: '',
  assignedTo: '',
  status: 'New Lead',
  nextFollowUpDate: '',
  notes: ''
};

export default function LeadsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'admin' || user?.role === 'team_leader';

  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [leadsRes, usersRes] = await Promise.all([
        api.get('/leads', {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
            source: sourceFilter || undefined,
            archived: showArchived
          }
        }),
        api.get('/users', { params: { activeOnly: true } })
      ]);
      setLeads(leadsRes.data.leads || []);
      setUsers(usersRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, sourceFilter, showArchived]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData();
  };

  const openCreate = () => {
    setEditingLead(null);
    setForm({ ...emptyForm, assignedTo: user._id });
    setError('');
    setDuplicateWarning(null);
    setModalOpen(true);
  };

  const openEdit = (lead) => {
    setEditingLead(lead);
    setForm({
      contactName: lead.contactName || '',
      companyName: lead.companyName || '',
      email: lead.email || '',
      phone: lead.phone || '',
      businessType: lead.businessType || '',
      source: lead.source || 'Website Inquiry',
      serviceRequested: lead.serviceRequested || '',
      estimatedBudget: lead.estimatedBudget || '',
      assignedTo: lead.assignedTo?._id || '',
      status: lead.status || 'New Lead',
      nextFollowUpDate: toInputDate(lead.nextFollowUpDate),
      notes: lead.notes || ''
    });
    setError('');
    setDuplicateWarning(null);
    setModalOpen(true);
  };

  const handleSave = async (e, forceCreate = false) => {
    if (e) e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        estimatedBudget: Number(form.estimatedBudget || 0),
        nextFollowUpDate: form.nextFollowUpDate || null,
        forceCreate
      };
      if (editingLead) {
        await api.put(`/leads/${editingLead._id}`, payload);
      } else {
        await api.post('/leads', payload);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.duplicate) {
        setDuplicateWarning(err.response.data);
      } else {
        setError(err.response?.data?.message || 'Failed to save lead.');
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (lead) => {
    await api.put(`/leads/${lead._id}`, { isArchived: !lead.isArchived });
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Leads</h1>
          <p className="text-xs text-slate-500">
            Track prospects, sources, owners, and follow-up dates
          </p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> New Lead
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, company, email, ID..."
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <select className="input-field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="input-field w-auto" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
          <option value="">All Sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Show Archived
        </label>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner />
      ) : leads.length === 0 ? (
        <EmptyState title="No leads found" description="Try adjusting your filters or create a new lead." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Source & Service</th>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Next Follow-up</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <Link to={`/leads/${lead._id}`} className="font-semibold text-indigo-600 hover:underline">
                      {lead.contactName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {lead.leadId} · {lead.companyName || 'Individual'}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-slate-800">{lead.serviceRequested || '—'}</p>
                    <p className="text-xs text-slate-500">{lead.source}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {formatCurrency(lead.estimatedBudget)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {lead.assignedTo?.name || 'Unassigned'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={lead.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{formatDate(lead.nextFollowUpDate)}</td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => openEdit(lead)} className="text-xs font-medium text-slate-600 hover:text-indigo-600">
                      Edit
                    </button>
                    {canCreate && (
                      <button
                        onClick={() => toggleArchive(lead)}
                        className="text-xs font-medium text-slate-500 hover:text-rose-600"
                        title={lead.isArchived ? 'Restore' : 'Archive'}
                      >
                        <Archive className="inline h-3.5 w-3.5" />
                      </button>
                    )}
                    <Link to={`/leads/${lead._id}`} className="inline-flex items-center text-xs font-medium text-indigo-600 hover:underline">
                      Open <ArrowRight className="ml-0.5 h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLead ? `Edit Lead · ${editingLead.leadId}` : 'Create New Lead'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={(e) => handleSave(e, false)} className="space-y-4">
          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          {duplicateWarning && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
              <p className="font-semibold">{duplicateWarning.message}</p>
              <button
                type="button"
                onClick={() => handleSave(null, true)}
                className="rounded bg-amber-600 px-3 py-1 text-white font-medium hover:bg-amber-700"
              >
                Create Anyway
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Name *</label>
              <input
                required
                className="input-field"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
              <input
                className="input-field"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Business Type / Industry</label>
              <input
                className="input-field"
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead Source</label>
              <select className="input-field" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Service Requested</label>
              <input
                className="input-field"
                value={form.serviceRequested}
                onChange={(e) => setForm({ ...form, serviceRequested: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Budget (USD)</label>
              <input
                type="number"
                min="0"
                className="input-field"
                value={form.estimatedBudget}
                onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Owner</label>
              <select className="input-field" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pipeline Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Next Follow-up Date</label>
              <input
                type="date"
                className="input-field"
                value={form.nextFollowUpDate}
                onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
