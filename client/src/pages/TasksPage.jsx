import React, { useEffect, useState } from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatDate, isOverdue } from '../utils/formatters.js';

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed', 'Blocked'];
const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function TasksPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'team_leader';

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({ project: '', assignee: '', status: '', priority: '' });
  const [createModal, setCreateModal] = useState(false);
  const [commentTask, setCommentTask] = useState(null);
  const [commentText, setCommentText] = useState('');

  const [form, setForm] = useState({
    project: '',
    title: '',
    description: '',
    assignee: '',
    priority: 'Medium',
    startDate: '',
    dueDate: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [taskRes, projRes, userRes] = await Promise.all([
        api.get('/tasks', {
          params: {
            project: filters.project || undefined,
            assignee: filters.assignee || undefined,
            status: filters.status || undefined,
            priority: filters.priority || undefined
          }
        }),
        api.get('/projects'),
        api.get('/users', { params: { activeOnly: true } })
      ]);
      setTasks(taskRes.data || []);
      setProjects(projRes.data || []);
      setUsers(userRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/tasks', form);
    setCreateModal(false);
    setForm({ project: '', title: '', description: '', assignee: '', priority: 'Medium', startDate: '', dueDate: '' });
    loadData();
  };

  const handleStatusUpdate = async (taskId, status) => {
    await api.put(`/tasks/${taskId}`, { status });
    loadData();
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const res = await api.post(`/tasks/${commentTask._id}/comments`, { text: commentText });
    setCommentTask(res.data);
    setCommentText('');
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tasks</h1>
          <p className="text-xs text-slate-500">Overdue and blocked tasks are highlighted automatically</p>
        </div>
        {canManage && (
          <button onClick={() => setCreateModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Task
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select className="input-field" value={filters.project} onChange={(e) => setFilters({ ...filters, project: e.target.value })}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <select className="input-field" value={filters.assignee} onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}>
          <option value="">All Assignees</option>
          {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
        </select>
        <select className="input-field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">All Priorities</option>
          {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks match your filters" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Comments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => {
                const late = isOverdue(t.dueDate, t.status);
                const blocked = t.status === 'Blocked';
                const canUpdate = canManage || String(t.assignee?._id) === String(user._id);
                return (
                  <tr
                    key={t._id}
                    className={blocked ? 'bg-rose-50/70' : late ? 'bg-amber-50/50' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.taskId}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{t.project?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{t.assignee?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3"><StatusBadge value={t.priority} /></td>
                    <td className={`px-4 py-3 text-xs ${late ? 'font-bold text-rose-600' : 'text-slate-600'}`}>
                      {formatDate(t.dueDate)} {late ? '· Overdue' : ''}
                    </td>
                    <td className="px-4 py-3">
                      {canUpdate ? (
                        <select
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                          value={t.status}
                          onChange={(e) => handleStatusUpdate(t._id, e.target.value)}
                        >
                          {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <StatusBadge value={t.status} />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setCommentTask(t)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> {t.comments?.length || 0}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Task Modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create Task">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project *</label>
            <select required className="input-field" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
              <option value="">Select project...</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.projectId} · {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Task Title *</label>
            <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assignee</label>
              <select className="input-field" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input type="date" className="input-field" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input type="date" className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Task</button>
          </div>
        </form>
      </Modal>

      {/* Comments Modal */}
      <Modal open={Boolean(commentTask)} onClose={() => setCommentTask(null)} title={`Comments · ${commentTask?.title}`}>
        <div className="space-y-4">
          <div className="max-h-60 overflow-y-auto space-y-2.5">
            {commentTask?.comments?.map((c) => (
              <div key={c._id} className="rounded-lg bg-slate-50 p-3 text-xs border border-slate-100">
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{c.author?.name || 'Team Member'}</span>
                  <span className="font-normal text-slate-400">{formatDate(c.createdAt)}</span>
                </div>
                <p className="mt-1 text-slate-700">{c.text}</p>
              </div>
            ))}
            {(!commentTask?.comments || commentTask.comments.length === 0) && (
              <p className="text-center text-xs text-slate-500 py-4">No comments yet.</p>
            )}
          </div>
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              required
              placeholder="Write a progress comment..."
              className="input-field"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="btn-primary shrink-0">Post</button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
