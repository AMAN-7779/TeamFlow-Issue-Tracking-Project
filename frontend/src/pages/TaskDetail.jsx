import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, History, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [logs, setLogs] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusError, setStatusError] = useState('');

  async function loadTask() {
    setLoading(true);
    try {
      const [taskRes, commentsRes, logsRes] = await Promise.all([
        api.get(`/tasks/${id}`),
        api.get(`/tasks/${id}/comments`),
        api.get(`/tasks/${id}/activity`),
      ]);
      setTask(taskRes.data.task);
      setComments(commentsRes.data.comments || []);
      setLogs(logsRes.data.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTask();
  }, [id]);

  async function handleStatusChange(nextStatus) {
    setStatusError('');
    try {
      await api.patch(`/tasks/${id}/status`, { status: nextStatus });
      await loadTask();
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Could not update status');
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    await api.post(`/tasks/${id}/comments`, { message: newComment });
    setNewComment('');
    loadTask();
  }

  async function handleDeleteTask() {
    await api.delete(`/tasks/${id}`);
    navigate('/tasks');
  }

  if (loading) return <p className="text-sm text-slate-500">Loading task...</p>;
  if (!task) return <p className="text-sm text-rose-600">Task not found.</p>;

  const canManage =
    user?.role === 'admin' ||
    (user?.role === 'manager' && task.project?.manager === user?._id);

  const canUpdateStatus = canManage || task.assignedTo?._id === user?._id;

  return (
    <div className="space-y-6 max-w-5xl">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Tasks
      </Link>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {task.type}
              </span>
              <h2 className="text-2xl font-bold text-slate-900">{task.title}</h2>
            </div>
            <p className="text-sm text-slate-600 mt-2">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
            {canManage && (
              <button
                onClick={handleDeleteTask}
                title="Delete task"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-sm">
          <div>
            <span className="text-xs text-slate-400 block">Project</span>
            <Link
              to={`/projects/${task.project?._id}`}
              className="font-medium text-blue-600 hover:underline"
            >
              {task.project?.name}
            </Link>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Assignee</span>
            <span className="font-medium text-slate-800">
              {task.assignedTo?.name || 'Unassigned'}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Created By</span>
            <span className="font-medium text-slate-800">{task.createdBy?.name}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Due Date</span>
            <span className="font-medium text-slate-800">
              {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
            </span>
          </div>
        </div>

        {canUpdateStatus && (
          <div className="pt-4 border-t border-slate-100">
            <span className="text-xs font-semibold uppercase text-slate-500 block mb-2">
              Update Status
            </span>
            {statusError && (
              <p className="text-xs text-rose-600 mb-2">{statusError}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'todo', label: 'To Do' },
                { key: 'in_progress', label: 'In Progress' },
                { key: 'done', label: 'Done' },
              ].map((s) => (
                <button
                  key={s.key}
                  disabled={task.status === s.key}
                  onClick={() => handleStatusChange(s.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    task.status === s.key
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comments */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <MessageSquare className="w-4 h-4 text-slate-500" />
            Comments ({comments.length})
          </h3>

          <div className="space-y-3 flex-1 max-h-80 overflow-y-auto mb-4">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-400">No comments yet.</p>
            ) : (
              comments.map((c) => (
                <div key={c._id} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-slate-800">{c.user?.name}</span>
                    <span>{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-slate-700">{c.message}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write an update or comment..."
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              Post
            </button>
          </form>
        </div>

        {/* Activity Log */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-slate-500" />
            Activity Log
          </h3>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-sm text-slate-400">No activity recorded.</p>
            ) : (
              logs.map((log) => (
                <div key={log._id} className="text-sm border-l-2 border-slate-200 pl-3 py-1">
                  <p className="text-slate-800">
                    <span className="font-medium">{log.actor?.name}</span>{' '}
                    <span className="text-slate-500">
                      {log.action.toLowerCase().replace('_', ' ')}
                    </span>
                    {log.oldValue && log.newValue && (
                      <span className="text-slate-600">
                        {' '}
                        ({log.oldValue} → {log.newValue})
                      </span>
                    )}
                    {!log.oldValue && log.newValue && (
                      <span className="text-slate-600">: {log.newValue}</span>
                    )}
                  </p>
                  <span className="text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
