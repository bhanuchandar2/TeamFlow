import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import api from '../services/api.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import StatCard from '../components/common/StatCard.jsx';
import { formatCurrency } from '../utils/formatters.js';

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports', { params: { from: from || undefined, to: to || undefined } });
      setReport(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Category', 'Value'],
      ...report.leadSummary.bySource.map((s) => ['Lead Source', s.name, s.value]),
      ...report.projectSummary.byStatus.map((p) => ['Project Status', p.name, p.value]),
      ...report.workHours.byMember.map((w) => ['Work Hours (Member)', w.name, w.hours]),
      ...report.workHours.byProject.map((w) => ['Work Hours (Project)', w.name, w.hours])
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teamflow-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingSpinner text="Generating reports..." />;
  if (!report) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-xs text-slate-500">Lead conversion, delivery health, team hours, and revenue summary</p>
        </div>
        <button onClick={exportCsv} className="btn-secondary">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Date Range Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadReports();
        }}
        className="card p-4 flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">From Date</label>
          <input type="date" className="input-field" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">To Date</label>
          <input type="date" className="input-field" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">Apply Filter</button>
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
              setTimeout(loadReports, 0);
            }}
            className="btn-secondary"
          >
            Reset
          </button>
        )}
      </form>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Lead Conversion Rate" value={`${report.leadSummary.conversionRate}%`} subtitle={`${report.leadSummary.convertedCount} of ${report.leadSummary.total} leads`} />
        <StatCard title="Projects On-Time vs Overdue" value={`${report.projectSummary.onTime} / ${report.projectSummary.overdue}`} subtitle={`${report.projectSummary.total} total projects`} />
        {report.financialSummary && (
          <>
            <StatCard title="Payments Received" value={formatCurrency(report.financialSummary.paymentsReceived)} subtitle={`Recorded budget: ${formatCurrency(report.financialSummary.totalRecordedRevenue)}`} color="emerald" />
            <StatCard title="Outstanding Balance" value={formatCurrency(report.financialSummary.outstandingBalance)} color="amber" />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Lead Source Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={report.leadSummary.bySource} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {report.leadSummary.bySource.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Work Hours by Member</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.workHours.byMember}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="hours" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Tasks Completed vs Total by Member</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.tasksByMember}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total" name="Total Tasks" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Work Hours by Project</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.workHours.byProject}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="hours" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
