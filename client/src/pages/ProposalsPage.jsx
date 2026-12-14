import React, { useEffect, useState } from 'react';
import { Plus, History } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatCurrency, formatDate } from '../utils/formatters.js';

const PROPOSAL_STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'];

export default function ProposalsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'team_leader';

  const [proposals, setProposals] = useState([]);
  const [leads, setLeads] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [revisionModal, setRevisionModal] = useState(null);

  const [form, setForm] = useState({
    lead: '',
    customer: '',
    title: '',
    description: '',
    proposedScope: '',
    quotedAmount: '',
    dateSent: '',
    validityDate: '',
    status: 'Draft',
    documentUrl: '',
    documentName: '',
    revisionNote: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [propRes, leadRes, custRes] = await Promise.all([
        api.get('/proposals'),
        api.get('/leads', { params: { limit: 100 } }),
        api.get('/customers')
      ]);
      setProposals(propRes.data || []);
      setLeads(leadRes.data.leads || []);
      setCustomers(custRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      lead: '',
      customer: '',
      title: '',
      description: '',
      proposedScope: '',
      quotedAmount: '',
      dateSent: '',
      validityDate: '',
      status: 'Draft',
      documentUrl: '',
      documentName: '',
      revisionNote: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      lead: p.lead?._id || '',
      customer: p.customer?._id || '',
      title: p.title || '',
      description: p.description || '',
      proposedScope: p.proposedScope || '',
      quotedAmount: p.quotedAmount || '',
      dateSent: p.dateSent ? p.dateSent.split('T')[0] : '',
      validityDate: p.validityDate ? p.validityDate.split('T')[0] : '',
      status: p.status || 'Draft',
      documentUrl: p.documentUrl || '',
      documentName: p.documentName || '',
      revisionNote: ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      lead: form.lead || null,
      customer: form.customer || null,
      quotedAmount: Number(form.quotedAmount || 0),
      dateSent: form.dateSent || null,
      validityDate: form.validityDate || null
    };
    if (editing) {
      await api.put(`/proposals/${editing._id}`, payload);
    } else {
      await api.post('/proposals', payload);
    }
    setModalOpen(false);
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Proposals & Quotations</h1>
          <p className="text-xs text-slate-500">Manage scope, quoted amounts, validity dates, and version revisions</p>
        </div>
        {canManage && (
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> New Proposal
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : proposals.length === 0 ? (
        <EmptyState title="No proposals yet" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Proposal</th>
                <th className="px-4 py-3">Lead / Customer</th>
                <th className="px-4 py-3">Quoted Amount</th>
                <th className="px-4 py-3">Validity</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {proposals.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.proposalId}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {p.customer?.contactName || p.lead?.contactName || '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(p.quotedAmount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{formatDate(p.validityDate)}</td>
                  <td className="px-4 py-3 text-xs">
                    <button
                      onClick={() => setRevisionModal(p)}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
                    >
                      <History className="h-3 w-3" /> v{p.version}
                    </button>
                  </td>
                  <td className="px-4 py-3"><StatusBadge value={p.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {canManage && (
                      <button onClick={() => openEdit(p)} className="text-xs font-medium text-indigo-600 hover:underline">
                        Edit / Revise
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Revise ${editing.proposalId}` : 'Create Proposal'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Proposal Title *</label>
            <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Linked Lead</label>
              <select className="input-field" value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })}>
                <option value="">None</option>
                {leads.map((l) => <option key={l._id} value={l._id}>{l.leadId} · {l.contactName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Linked Customer</label>
              <select className="input-field" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })}>
                <option value="">None</option>
                {customers.map((c) => <option key={c._id} value={c._id}>{c.customerId} · {c.contactName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quoted Amount (USD) *</label>
              <input type="number" min="0" required className="input-field" value={form.quotedAmount} onChange={(e) => setForm({ ...form, quotedAmount: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {PROPOSAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date Sent</label>
              <input type="date" className="input-field" value={form.dateSent} onChange={(e) => setForm({ ...form, dateSent: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Validity Date</label>
              <input type="date" className="input-field" value={form.validityDate} onChange={(e) => setForm({ ...form, validityDate: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Proposed Scope</label>
            <textarea rows={3} className="input-field" value={form.proposedScope} onChange={(e) => setForm({ ...form, proposedScope: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Link (Optional)</label>
            <input className="input-field" placeholder="https://..." value={form.documentUrl} onChange={(e) => setForm({ ...form, documentUrl: e.target.value })} />
          </div>
          {editing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Revision Note</label>
              <input className="input-field" placeholder="What changed in this revision?" value={form.revisionNote} onChange={(e) => setForm({ ...form, revisionNote: e.target.value })} />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Save Revision' : 'Create Proposal'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(revisionModal)} onClose={() => setRevisionModal(null)} title={`Revision History · ${revisionModal?.proposalId}`}>
        <div className="space-y-3">
          {revisionModal?.revisions?.map((rev) => (
            <div key={rev.version} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
              <div className="flex justify-between font-semibold text-slate-900">
                <span>Version {rev.version} · {formatCurrency(rev.quotedAmount)}</span>
                <StatusBadge value={rev.status} />
              </div>
              <p className="text-slate-600">{rev.proposedScope}</p>
              <p className="text-slate-400">{rev.note} · {formatDate(rev.updatedAt)}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
