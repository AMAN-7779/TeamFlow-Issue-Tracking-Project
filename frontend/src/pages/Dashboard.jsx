import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ListTodo,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

const STATUS_COLORS = {
  todo: '#64748b',
  in_progress: '#2563eb',
  done: '#10b981',
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/projects').then((res) => setProjects(res.data.projects || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = selectedProject ? { projectId: selectedProject } : {};
    const taskParams = selectedProject ? { project: selectedProject, limit: 5 } : { limit: 5 };

    Promise.all([
      api.get('/analytics/dashboard', { params }),
      api.get('/tasks', { params: taskParams }),
    ])
      .then(([statsRes, tasksRes]) => {
        setStats(statsRes.data);
        setRecentTasks(tasksRes.data.tasks || []);
      })
      .finally(() => setLoading(false));
  }, [selectedProject]);

  if (loading && !stats) {
    return <div className="text-sm text-slate-500">Loading dashboard...</div>;
  }

  const summary = stats?.summary || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    todoTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
  };

  const cards = [
    {
      label: 'Total Tasks',
      value: summary.totalTasks,
      accent: 'text-slate-900',
      iconBg: 'bg-slate-100 text-slate-700',
      icon: ListTodo,
    },
    {
      label: 'Completed',
      value: summary.completedTasks,
      accent: 'text-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-600',
      icon: CheckCircle2,
    },
    {
      label: 'In Progress',
      value: summary.inProgressTasks,
      accent: 'text-blue-600',
      iconBg: 'bg-blue-50 text-blue-600',
      icon: Clock,
    },
    {
      label: 'Overdue',
      value: summary.overdueTasks,
      accent: 'text-rose-600',
      iconBg: 'bg-rose-50 text-rose-600',
      icon: AlertCircle,
    },
    {
      label: 'Completion Rate',
      value: `${summary.completionRate}%`,
      accent: 'text-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-600',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="text-sm text-slate-500">
            Real-time overview across {summary.totalProjects} project(s).
          </p>
        </div>

        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {card.label}
                </p>
                <p className={`text-2xl font-bold mt-2 ${card.accent}`}>{card.value}</p>
              </div>
              <div className={`p-2 rounded-lg ${card.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-800 mb-4">Tasks by Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.byStatus || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {(stats?.byStatus || []).map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={STATUS_COLORS[entry.key] || '#3b82f6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-800 mb-4">Developer Workload</h3>
          {stats?.byDeveloper?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDeveloper}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="completed" name="Done" stackId="a" fill="#10b981" />
                  <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#2563eb" />
                  <Bar dataKey="todo" name="To Do" stackId="a" fill="#94a3b8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No assigned tasks yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Recent Tasks</h3>
          <Link to="/tasks" className="text-sm text-blue-600 hover:underline font-medium">
            View all
          </Link>
        </div>
        {recentTasks.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">No tasks created yet.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Task</th>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Assignee</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium">
                    <Link to={`/tasks/${t._id}`} className="text-blue-600 hover:underline">
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{t.project?.name || '—'}</td>
                  <td className="px-5 py-3 text-slate-600">
                    {t.assignedTo?.name || 'Unassigned'}
                  </td>
                  <td className="px-5 py-3">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
