import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api.js';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatDate } from '../utils/formatters.js';

export default function WorkLogsPage() {
  const [logs, setLogs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    project: '',
    task: '',
    date: new Date().toISOString().split('T')[0],
    hoursSpent: '',
    workDescription: '',
    progressUpdate: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [logRes, projRes, taskRes] = await Promise.all([
        api.get('/work-logs'),
        api.get('/projects'),
        api.get('/tasks')
      ]);
      setLogs(logRes.data || []);
      setProjects(projRes.data || []);
      setTasks(taskRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/work-logs', {
        ...form,
        hoursSpent: Number(form.hoursSpent),
        task: form.task || null
      });
      setModalOpen(false);
      setForm({
        project: '',
        task: '',
        date: new Date().toISOString().split('T')[0],
        hoursSpent: '',
        workDescription: '',
        progressUpdate: ''
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save work log.');
    }
  };

  const projectTasks = tasks.filter((t) => String(t.project?._id || t.project) === String(form.project));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Daily Work Logs</h1>
          <p className="text-xs text-slate-500">Record daily work updates and hours spent per project/task</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Submit Work Log
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState title="No work logs yet" description="Submit your first daily work log." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Project / Task</th>
                <th className="px-4 py-3">Work Description</th>
                <th className="px-4 py-3 text-right">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((w) => (
                <tr key={w._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{formatDate(w.date)}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-900">{w.user?.name}</td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-slate-800">{w.project?.name}</p>
                    {w.task && <p className="text-[11px] text-slate-500">{w.task.taskId} · {w.task.title}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs text-slate-700">{w.workDescription}</p>
                    {w.progressUpdate && <p className="text-[11px] text-indigo-600 mt-0.5">Update: {w.progressUpdate}</p>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{w.hoursSpent}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Daily Work Log">
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project *</label>
            <select required className="input-field" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value, task: '' })}>
              <option value="">Select project...</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.projectId} · {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Task (Optional)</label>
            <select className="input-field" value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })}>
              <option value="">General project work</option>
              {projectTasks.map((t) => <option key={t._id} value={t._id}>{t.taskId} · {t.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
              <input type="date" required className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hours Spent (0.1 - 24) *</label>
              <input
                type="number"
                step="0.25"
                min="0.1"
                max="24"
                required
                className="input-field"
                value={form.hoursSpent}
                onChange={(e) => setForm({ ...form, hoursSpent: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Work Description *</label>
            <textarea required rows={3} className="input-field" value={form.workDescription} onChange={(e) => setForm({ ...form, workDescription: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Progress Update</label>
            <input className="input-field" value={form.progressUpdate} onChange={(e) => setForm({ ...form, progressUpdate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Submit Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
