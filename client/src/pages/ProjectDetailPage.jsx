import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { formatCurrency, formatDate, isOverdue } from '../utils/formatters.js';

const PROJECT_STATUSES = ['Not Started', 'Planning', 'In Progress', 'On Hold', 'Under Review', 'Completed', 'Cancelled'];
const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed', 'Blocked'];
const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'team_leader';

  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('tasks');
  const [taskModal, setTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignee: '',
    priority: 'Medium',
    dueDate: ''
  });

  const loadProject = async () => {
    setLoading(true);
    try {
      const [projRes, usersRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/users', { params: { activeOnly: true } })
      ]);
      setData(projRes.data);
      setUsers(usersRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const updateStatus = async (status) => {
    await api.put(`/projects/${id}`, { status });
    loadProject();
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    await api.post('/tasks', { ...taskForm, project: id });
    setTaskModal(false);
    setTaskForm({ title: '', description: '', assignee: '', priority: 'Medium', dueDate: '' });
    loadProject();
  };

  const handleTaskStatus = async (taskId, status) => {
    await api.put(`/tasks/${taskId}`, { status });
    loadProject();
  };

  if (loading) return <LoadingSpinner />;
  if (!data) return <div className="p-6 text-sm text-slate-500">Project not found.</div>;

  const { project, tasks, workLogs, payments, paymentSummary } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/projects" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{project.name}</h1>
              <StatusBadge value={project.status} />
            </div>
            <p className="text-xs text-slate-500">
              {project.projectId} · Client: {project.customer?.companyName || project.customer?.contactName} · Deadline:{' '}
              {formatDate(project.deadline)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <>
              <select
                className="input-field w-auto"
                value={project.status}
                onChange={(e) => updateStatus(e.target.value)}
              >
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button onClick={() => setTaskModal(true)} className="btn-primary">
                <Plus className="h-4 w-4" /> Add Task
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Task-Derived Progress</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{project.progress}%</p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100">
            <div className="h-1.5 rounded-full bg-indigo-600" style={{ width: `${project.progress}%` }} />
          </div>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Project Lead</p>
          <p className="mt-1 text-sm font-bold text-slate-900">{project.projectLead?.name || 'Unassigned'}</p>
          <p className="mt-1 text-xs text-slate-500">{project.assignedMembers?.length || 0} team members</p>
        </div>
        {paymentSummary && (
          <>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Budget & Received</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {formatCurrency(paymentSummary.totalPaid)} / {formatCurrency(project.budget)}
              </p>
              <StatusBadge value={project.paymentStatus} />
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Outstanding Balance</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{formatCurrency(paymentSummary.outstandingBalance)}</p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-6 text-sm font-medium">
        {[
          { key: 'tasks', label: `Tasks (${tasks.length})` },
          { key: 'worklogs', label: `Work Logs (${workLogs.length})` },
          ...(paymentSummary ? [{ key: 'payments', label: `Payments (${payments.length})` }] : []),
          { key: 'activity', label: 'Activity History' }
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`pb-3 border-b-2 transition ${
              tab === t.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => {
                const late = isOverdue(t.dueDate, t.status);
                const canUpdateTask = canManage || String(t.assignee?._id) === String(user._id);
                return (
                  <tr key={t._id} className={late ? 'bg-rose-50/40' : ''}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.taskId}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{t.assignee?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3"><StatusBadge value={t.priority} /></td>
                    <td className={`px-4 py-3 text-xs ${late ? 'font-semibold text-rose-600' : 'text-slate-600'}`}>
                      {formatDate(t.dueDate)} {late ? '(Overdue)' : ''}
                    </td>
                    <td className="px-4 py-3">
                      {canUpdateTask ? (
                        <select
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                          value={t.status}
                          onChange={(e) => handleTaskStatus(t._id, e.target.value)}
                        >
                          {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <StatusBadge value={t.status} />
                      )}
                    </td>
                  </tr>
                );
              })}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">No tasks in this project yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'worklogs' && (
        <div className="card divide-y divide-slate-100">
          {workLogs.map((w) => (
            <div key={w._id} className="p-4 flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-900">{w.user?.name} · {formatDate(w.date)}</p>
                <p className="mt-1 text-sm text-slate-700">{w.workDescription}</p>
                {w.task && <p className="mt-1 text-xs text-slate-500">Task: {w.task.taskId} - {w.task.title}</p>}
              </div>
              <span className="rounded bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">{w.hoursSpent}h</span>
            </div>
          ))}
          {workLogs.length === 0 && <p className="p-8 text-center text-xs text-slate-500">No work logs recorded yet.</p>}
        </div>
      )}

      {tab === 'payments' && paymentSummary && (
        <div className="card divide-y divide-slate-100">
          {payments.map((pay) => (
            <div key={pay._id} className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">{pay.paymentId} · {formatCurrency(pay.amount)}</p>
                <p className="text-xs text-slate-500">{pay.paymentMethod} · Ref: {pay.reference || '—'}</p>
              </div>
              <span className="text-xs text-slate-500">{formatDate(pay.paymentDate)}</span>
            </div>
          ))}
          {payments.length === 0 && <p className="p-8 text-center text-xs text-slate-500">No payments recorded yet.</p>}
        </div>
      )}

      {tab === 'activity' && (
        <div className="card divide-y divide-slate-100">
          {project.activityHistory?.map((act, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-slate-900">{act.action}</p>
                <p className="text-slate-600">{act.details}</p>
              </div>
              <span className="text-slate-400">{formatDate(act.performedAt)}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Add Task to Project">
        <form onSubmit={handleCreateTask} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input required className="input-field" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} className="input-field" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assignee</label>
              <select className="input-field" value={taskForm.assignee} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select className="input-field" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input type="date" className="input-field" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
