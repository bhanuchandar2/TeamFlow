import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { formatCurrency, formatDate } from '../utils/formatters.js';

const METHODS = ['Bank Transfer', 'UPI', 'Card', 'Cash', 'PayPal', 'Stripe', 'Other'];

export default function PaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [payments, setPayments] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    project: '',
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Bank Transfer',
    reference: '',
    notes: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments');
      setPayments(res.data.payments || []);
      setSummaries(res.data.projectSummaries || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/payments', { ...form, amount: Number(form.amount) });
    setModalOpen(false);
    setForm({
      project: '',
      amount: '',
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'Bank Transfer',
      reference: '',
      notes: ''
    });
    loadData();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Payments & Revenue Tracking</h1>
          <p className="text-xs text-slate-500">
            Internal payment tracking against agreed project budgets (not a statutory accounting system)
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Record Payment
          </button>
        )}
      </div>

      {/* Project Balances */}
      <div className="card overflow-x-auto">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Project Payment Balances</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Agreed Budget</th>
              <th className="px-4 py-3">Received</th>
              <th className="px-4 py-3">Outstanding</th>
              <th className="px-4 py-3">Payment Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summaries.map((s) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {s.projectId} · {s.name}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {s.customer?.companyName || s.customer?.contactName}
                </td>
                <td className="px-4 py-3 font-medium">{formatCurrency(s.budget)}</td>
                <td className="px-4 py-3 font-medium text-emerald-700">{formatCurrency(s.received)}</td>
                <td className="px-4 py-3 font-bold text-amber-700">{formatCurrency(s.outstanding)}</td>
                <td className="px-4 py-3"><StatusBadge value={s.paymentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Individual Payment Entries */}
      <div className="card overflow-x-auto">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Recorded Payment Entries</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Payment ID</th>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Method & Reference</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-medium text-slate-900">{p.paymentId}</td>
                <td className="px-4 py-3 text-xs text-slate-700">{p.project?.name}</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{formatCurrency(p.amount)}</td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {p.paymentMethod} {p.reference ? `· ${p.reference}` : ''}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.paymentDate)}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-500">No payment entries recorded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Customer Payment">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project *</label>
            <select required className="input-field" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
              <option value="">Select project...</option>
              {summaries.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.projectId} · {s.name} (Due: {formatCurrency(s.outstanding)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (USD) *</label>
              <input type="number" step="0.01" min="0.01" required className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Date *</label>
              <input type="date" required className="input-field" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
              <select className="input-field" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reference / Transaction ID</label>
              <input className="input-field" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Record Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
