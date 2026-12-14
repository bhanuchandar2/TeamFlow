import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { formatDate } from '../utils/formatters.js';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('month'); // 'day' | 'week' | 'month'
  const [cursor, setCursor] = useState(new Date());

  useEffect(() => {
    api
      .get('/calendar')
      .then((res) => setEvents(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading calendar..." />;

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const shiftCursor = (delta) => {
    const next = new Date(cursor);
    if (view === 'day') next.setDate(next.getDate() + delta);
    else if (view === 'week') next.setDate(next.getDate() + delta * 7);
    else next.setMonth(next.getMonth() + delta);
    setCursor(next);
  };

  // Build days for month or week view
  const getDays = () => {
    if (view === 'day') return [new Date(cursor)];
    if (view === 'week') {
      const start = new Date(cursor);
      start.setDate(start.getDate() - start.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
    }
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const days = getDays();
  const overdueEvents = events.filter((e) => e.isOverdue);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Calendar & Scheduling</h1>
          <p className="text-xs text-slate-500">Follow-ups, meetings, task due dates, and project deadlines</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
            <button onClick={() => shiftCursor(-1)} className="p-1 text-slate-600 hover:bg-slate-100 rounded">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-slate-800">
              {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button onClick={() => shiftCursor(1)} className="p-1 text-slate-600 hover:bg-slate-100 rounded">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-medium">
            {['day', 'week', 'month'].map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-md px-3 py-1 capitalize ${
                  view === v ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {overdueEvents.length > 0 && (
        <div className="card border-rose-200 bg-rose-50/50 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-2">
            Overdue Items ({overdueEvents.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {overdueEvents.map((ev) => (
              <Link
                key={ev.id}
                to={ev.link}
                className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                {ev.title} · {formatDate(ev.date)}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div
        className={`grid gap-2 ${
          view === 'day' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-7'
        }`}
      >
        {days.map((d, idx) => {
          const dayEvents = events.filter((e) => sameDay(new Date(e.date), d));
          const isToday = sameDay(d, new Date());
          const inMonth = d.getMonth() === cursor.getMonth();

          return (
            <div
              key={idx}
              className={`card min-h-[110px] p-2.5 ${
                isToday ? 'ring-2 ring-indigo-500' : ''
              } ${view === 'month' && !inMonth ? 'opacity-50 bg-slate-50' : ''}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-semibold ${isToday ? 'text-indigo-600' : 'text-slate-700'}`}>
                  {d.toLocaleDateString('en-US', { weekday: view === 'day' ? 'long' : 'short', day: 'numeric' })}
                </span>
              </div>
              <div className="space-y-1">
                {dayEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={ev.link}
                    className={`block truncate rounded px-1.5 py-1 text-[11px] font-medium ${
                      ev.isOverdue
                        ? 'bg-rose-100 text-rose-800'
                        : ev.type === 'project'
                        ? 'bg-purple-100 text-purple-800'
                        : ev.type === 'task'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                    title={`${ev.title} (${ev.subtitle})`}
                  >
                    {ev.title}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
