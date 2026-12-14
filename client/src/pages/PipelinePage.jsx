import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { formatCurrency, formatDate, LEAD_STATUSES } from '../utils/formatters.js';

export default function PipelinePage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeads = async () => {
    setLoading(true);
    try {
      const res = await api.get('/leads', { params: { limit: 200 } });
      setLeads(res.data.leads || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const moveStage = async (leadId, newStatus) => {
    setError('');
    try {
      await api.put(`/leads/${leadId}`, { status: newStatus });
      loadLeads();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update lead status.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading sales pipeline..." />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Sales Pipeline</h1>
        <p className="text-xs text-slate-500">Visual stage breakdown across all active leads</p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {LEAD_STATUSES.map((stage) => {
          const stageLeads = leads.filter((l) => l.status === stage);
          const stageTotal = stageLeads.reduce((s, l) => s + (l.estimatedBudget || 0), 0);

          return (
            <div key={stage} className="rounded-xl bg-slate-100/80 border border-slate-200 p-3">
              <div className="flex items-center justify-between mb-3 px-1">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">{stage}</h2>
                  <p className="text-[11px] text-slate-500">{formatCurrency(stageTotal)}</p>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 shadow-xs">
                  {stageLeads.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {stageLeads.map((lead) => (
                  <div key={lead._id} className="rounded-lg bg-white p-3 shadow-xs border border-slate-200">
                    <Link to={`/leads/${lead._id}`} className="text-sm font-semibold text-indigo-600 hover:underline">
                      {lead.contactName}
                    </Link>
                    <p className="text-xs text-slate-500">{lead.companyName || lead.leadId}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{formatCurrency(lead.estimatedBudget)}</span>
                      <span className="text-slate-400">{formatDate(lead.nextFollowUpDate)}</span>
                    </div>
                    <select
                      className="mt-2 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
                      value={lead.status}
                      onChange={(e) => moveStage(lead._id, e.target.value)}
                    >
                      {LEAD_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ))}
                {stageLeads.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-400">No leads</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
