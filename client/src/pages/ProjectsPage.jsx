import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Archive } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatCurrency, formatDate, isOverdue } from '../utils/formatters.js';

const PROJECT_STATUSES = [
  'Not Started',
  'Planning',
  'In Progress',
  'On Hold',
  'Under Review',
  'Completed',
  'Cancelled'
];

export default function ProjectsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'team_leader';

  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    customer: '',
    description: '',
    serviceType: '',
    budget: '',
    startDate: '',
    deadline: '',
    projectLead: '',
    assignedMembers: [],
    status: 'Planning'
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [projRes, custRes, userRes] = await Promise.all([
        api.get('/projects', { params: { search: search || undefined, status: statusFilter || undefined } }),
        api.get('/customers'),
        api.get('/users', { params: { activeOnly: true } })
      ]);
      setProjects(projRes.data || []);
      setCustomers(custRes.data || []);
      setUsers(userRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/projects', {
      ...form,
      budget: Number(form.budget || 0)
    });
    setModalOpen(false);
    setForm({
      name: '',
      customer: '',
      description: '',
      serviceType: '',
      budget: '',
      startDate: '',
      deadline: '',
      projectLead: '',
      assignedMembers: [],
      status: 'Planning'
    });
    loadData();
  };

  const toggleMember = (id) => {
    setForm((prev) => ({
      ...prev,
      assignedMembers: prev.assignedMembers.includes(id)
        ? prev.assignedMembers.filter((m) => m !== id)
        : [...prev.assignedMembers, id]
    }));
  };

  const archiveProject = async (p) => {
    await api.put(`/projects/${p._id}`, { isArchived: true });
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Projects</h1>
          <p className="text-xs text-slate-500">Track delivery, deadlines, budgets, and auto-calculated task progress</p>
        </div>
        {canManage && (
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Project
          </button>
        )}
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="relative flex-1 min-w-[200px]"
        >
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects..."
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <select className="input-field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : projects.length === 0 ? (
        <EmptyState title="No projects found" description="Create a project or convert a qualified lead." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const late = isOverdue(p.deadline, p.status);
            return (
              <div key={p._id} className="card p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400">{p.projectId}</span>
                      <Link to={`/projects/${p._id}`} className="block text-base font-bold text-slate-900 hover:text-indigo-600">
                        {p.name}
                      </Link>
                      <p className="text-xs text-slate-500">{p.customer?.companyName || p.customer?.contactName}</p>
                    </div>
                    <StatusBadge value={p.status} />
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Lead:</span>
                      <span className="font-medium text-slate-900">{p.projectLead?.name || 'Unassigned'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Deadline:</span>
                      <span className={`font-medium ${late ? 'text-rose-600' : 'text-slate-900'}`}>
                        {formatDate(p.deadline)} {late ? '(Overdue)' : ''}
                      </span>
                    </div>
                    {user?.role !== 'developer' && (
                      <div className="flex justify-between">
                        <span>Budget:</span>
                        <span className="font-medium text-slate-900">
                          {formatCurrency(p.budget)} · <StatusBadge value={p.paymentStatus} />
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">Task Progress</span>
                    <span className="font-semibold text-slate-900">{p.progress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-indigo-600 transition-all" style={{ width: `${p.progress}%` }} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">{p.assignedMembers?.length || 0} members</span>
                    <div className="flex items-center gap-3">
                      {canManage && (
                        <button
                          onClick={() => archiveProject(p)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Archive project"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <Link to={`/projects/${p._id}`} className="text-xs font-semibold text-indigo-600 hover:underline">
                        Open Project →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Project" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Project Name *</label>
              <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer *</label>
              <select required className="input-field" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })}>
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.contactName} {c.companyName ? `(${c.companyName})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Service Type</label>
              <input className="input-field" value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Agreed Budget (USD)</label>
              <input type="number" min="0" className="input-field" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input type="date" className="input-field" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
              <input type="date" className="input-field" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Project Lead</label>
              <select className="input-field" value={form.projectLead} onChange={(e) => setForm({ ...form, projectLead: e.target.value })}>
                <option value="">Select lead...</option>
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Team Members</label>
            <div className="flex flex-wrap gap-2">
              {users.map((u) => (
                <button
                  type="button"
                  key={u._id}
                  onClick={() => toggleMember(u._id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border ${
                    form.assignedMembers.includes(u._id)
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {u.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Project</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
