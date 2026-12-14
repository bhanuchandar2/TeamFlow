import React, { useEffect, useState } from 'react';
import api from '../services/api.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { roleLabel } from '../utils/formatters.js';

export default function TeamMembersPage() {
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/users', { params: { activeOnly: true } }), api.get('/tasks')])
      .then(([uRes, tRes]) => {
        setMembers(uRes.data || []);
        setTasks(tRes.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Team Members</h1>
        <p className="text-xs text-slate-500">Active agency directory and current task workload</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.map((m) => {
          const assigned = tasks.filter((t) => String(t.assignee?._id) === String(m._id));
          const activeCount = assigned.filter((t) => t.status !== 'Completed').length;
          const completedCount = assigned.filter((t) => t.status === 'Completed').length;

          return (
            <div key={m._id} className="card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  {m.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{m.name}</h3>
                  <p className="text-xs text-slate-500">{m.title || roleLabel(m.role)}</p>
                </div>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p>Email: {m.email}</p>
                <p>Role: {roleLabel(m.role)}</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-600">
                  Open tasks: <strong className="text-slate-900">{activeCount}</strong>
                </span>
                <span className="text-emerald-700">
                  Completed: <strong>{completedCount}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
