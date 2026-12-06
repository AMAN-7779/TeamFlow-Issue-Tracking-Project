import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, UserPlus } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/StatusBadge';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState('medium');
  const [type, setType] = useState('task');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/tasks', { params: { project: id, limit: 50 } }),
      ]);
      setProject(projRes.data.project);
      setSelectedMembers((projRes.data.project.members || []).map((m) => m._id));
      setTasks(taskRes.data.tasks || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    if (user?.role === 'admin' || user?.role === 'manager') {
      api.get('/users').then((res) => setAllUsers(res.data.users || []));
    }
  }, [id, user?.role]);

  function toggleMember(memberId) {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((m) => m !== memberId) : [...prev, memberId]
    );
  }

  async function handleSaveMembers(e) {
    e.preventDefault();
    await api.put(`/projects/${id}`, { members: selectedMembers });
    setShowMembersModal(false);
    loadData();
  }

  const canManage =
    user?.role === 'admin' ||
    (user?.role === 'manager' && project?.manager?._id === user?._id);

  async function handleCreateTask(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tasks', {
        title,
        description,
        project: id,
        assignedTo: assignedTo || null,
        priority,
        type,
        dueDate: dueDate || null,
      });
      setShowTaskModal(false);
      setTitle('');
      setDescription('');
      setAssignedTo('');
      setPriority('medium');
      setType('task');
      setDueDate('');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading project...</p>;
  if (!project) return <p className="text-sm text-rose-600">Project not found.</p>;

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{project.name}</h2>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-sm text-slate-600 mt-2">{project.description}</p>
            <p className="text-xs text-slate-500 mt-3">
              Manager: <span className="font-medium text-slate-700">{project.manager?.name}</span>
              {project.deadline && (
                <> · Deadline: {new Date(project.deadline).toLocaleDateString()}</>
              )}
            </p>
          </div>

          {canManage && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowMembersModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Manage Team
              </button>
              <button
                onClick={() => setShowTaskModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">Team Members</h4>
          <div className="flex flex-wrap gap-2">
            {project.members?.map((m) => (
              <div
                key={m._id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs"
              >
                <span className="font-medium text-slate-800">{m.name}</span>
                <RoleBadge role={m.role} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Project Tasks ({tasks.length})</h3>
        </div>
        {tasks.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">No tasks in this project yet.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Assignee</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-medium">
                    <Link to={`/tasks/${t._id}`} className="text-blue-600 hover:underline">
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 capitalize text-slate-600">{t.type}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {t.assignedTo?.name || 'Unassigned'}
                  </td>
                  <td className="px-5 py-3.5">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-3.5 text-slate-500">
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Create Task</h3>
            {error && (
              <div className="mb-3 p-2.5 rounded-lg bg-rose-50 text-rose-700 text-sm">
                {error}
              </div>
            )}
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="task">Task</option>
                    <option value="bug">Bug</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Assign To</label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Unassigned</option>
                    {project.members?.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showMembersModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-3">Manage Team Members</h3>
            <form onSubmit={handleSaveMembers} className="space-y-4">
              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                {allUsers.map((u) => (
                  <label
                    key={u._id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-slate-50 text-sm cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(u._id)}
                        onChange={() => toggleMember(u._id)}
                      />
                      <span>{u.name}</span>
                    </span>
                    <RoleBadge role={u.role} />
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMembersModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                >
                  Save Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
