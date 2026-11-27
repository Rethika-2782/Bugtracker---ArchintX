import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import { 
  ArrowLeft, 
  Send, 
  UserCheck, 
  ShieldAlert, 
  CheckCircle2, 
  History, 
  MessageSquare, 
  AlertCircle,
  FileImage,
  Clock,
  Check,
  UserPlus
} from 'lucide-react';

const BugDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bug, setBug] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [developers, setDevelopers] = useState([]);
  const [selectedDev, setSelectedDev] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchBugDetails = async () => {
    try {
      const data = await api.getBugDetails(id);
      setBug(data);
      if (data.assigned_developer_id) {
        setSelectedDev(data.assigned_developer_id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load bug details');
    } finally {
      setLoading(false);
    }
  };

  const loadDevelopers = async () => {
    if (user?.role === 'admin') {
      try {
        const users = await api.getUsers();
        setDevelopers(users.filter(u => u.role === 'developer'));
      } catch (err) {
        console.error('Failed to load developers for assignment', err);
      }
    }
  };

  useEffect(() => {
    fetchBugDetails();
    loadDevelopers();
  }, [id, user]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      await api.addComment(id, commentText);
      setCommentText('');
      setActionSuccess('Comment dispatched.');
      setTimeout(() => setActionSuccess(''), 3000);
      fetchBugDetails();
    } catch (err) {
      setError(err.message || 'Failed to post comment');
    }
  };

  const handleStatusTransition = async (newStatus) => {
    setError('');
    setSubmittingAction(true);
    try {
      const payload = { status: newStatus };
      if (newStatus === 'RESOLVED' && resolutionNotes.trim()) {
        payload.resolution_notes = resolutionNotes.trim();
      }
      await api.updateBug(id, payload);
      setActionSuccess(`Status transitioned to ${newStatus}`);
      setResolutionNotes('');
      setTimeout(() => setActionSuccess(''), 3000);
      fetchBugDetails();
    } catch (err) {
      setError(err.message || 'Status transition error');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleAssignDeveloper = async (e) => {
    e.preventDefault();
    if (!selectedDev) return;

    setError('');
    setSubmittingAction(true);
    try {
      await api.assignBug(id, selectedDev);
      setActionSuccess('Developer successfully assigned.');
      setTimeout(() => setActionSuccess(''), 3000);
      fetchBugDetails();
    } catch (err) {
      setError(err.message || 'Failed to assign developer');
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-burgundy border-t-gold rounded-full animate-spin mb-3"></div>
          <p className="text-sm font-serif text-espresso/70">Retrieving incident dossier...</p>
        </div>
      </div>
    );
  }

  if (!bug) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-lg font-serif text-burgundy">Incident not found or unauthorized.</p>
        <Link to="/bugs" className="mt-4 inline-block text-xs font-semibold text-gold underline">
          Return to Registry
        </Link>
      </div>
    );
  }

  const role = user?.role?.toLowerCase();
  const isAssignedDev = role === 'developer' && bug.assigned_developer_id === user.user_id;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/bugs')}
          className="text-xs font-semibold text-charcoal/70 hover:text-burgundy flex items-center space-x-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Registry</span>
        </button>
        <div className="flex items-center space-x-2">
          <SeverityBadge severity={bug.severity} />
          <StatusBadge status={bug.status} />
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-status-green/10 border border-status-green/30 text-status-green text-xs rounded-sm flex items-center space-x-2">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-burgundy/10 border border-burgundy/30 text-burgundy text-xs rounded-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Details Left, Sidebar Actions Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Details, Evidence, Comments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Defect Overview */}
          <div className="bg-cream border border-gold/40 p-6 sm:p-8 rounded-sm shadow-luxury">
            <div className="flex items-center space-x-2 text-xs font-mono font-semibold text-gold mb-1">
              <span>INCIDENT #{bug.bug_id}</span>
              <span>•</span>
              <span className="text-charcoal/60 uppercase">{bug.category}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-burgundy">
              {bug.title}
            </h1>

            <div className="mt-6 pt-5 border-t border-gold/30">
              <h3 className="text-xs uppercase font-semibold text-espresso tracking-wider mb-2">
                Defect Description & Context
              </h3>
              <p className="text-sm text-espresso/90 whitespace-pre-wrap leading-relaxed bg-ivory/50 p-4 rounded-sm border border-gold/20 font-sans">
                {bug.description}
              </p>
            </div>

            {/* Diagnostic Evidence / Screenshot */}
            {bug.screenshot_path && (
              <div className="mt-6 pt-5 border-t border-gold/30">
                <h3 className="text-xs uppercase font-semibold text-espresso tracking-wider mb-2 flex items-center space-x-2">
                  <FileImage className="w-4 h-4 text-gold" />
                  <span>Diagnostic Screenshot Evidence</span>
                </h3>
                <div className="mt-2 border border-gold/40 rounded-sm overflow-hidden bg-ivory/40 p-2">
                  <a
                    href={`http://localhost:5000${bug.screenshot_path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block hover:opacity-90 transition"
                  >
                    <img
                      src={`http://localhost:5000${bug.screenshot_path}`}
                      alt="Bug evidence screenshot"
                      className="max-h-96 w-auto object-contain rounded-sm mx-auto"
                    />
                    <span className="block text-center text-[10px] text-charcoal/60 mt-1 italic">
                      Click to view full high-resolution image
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Comments Section */}
          <div className="bg-cream border border-gold/40 p-6 rounded-sm shadow-luxury">
            <div className="flex items-center space-x-2 pb-4 border-b border-gold/30 mb-6">
              <MessageSquare className="w-5 h-5 text-burgundy" />
              <h3 className="font-serif text-lg font-bold text-burgundy">
                Discussion & Engineering Notes
              </h3>
              <span className="text-xs text-charcoal/60 font-mono">
                ({bug.comments?.length || 0})
              </span>
            </div>

            {/* Existing Comments */}
            <div className="space-y-4 mb-6">
              {bug.comments && bug.comments.length > 0 ? (
                bug.comments.map((c) => (
                  <div
                    key={c.comment_id}
                    className="p-3.5 bg-ivory/60 border border-gold/20 rounded-sm text-sm space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-espresso">{c.user_name}</span>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded-sm border border-gold/40 text-burgundy bg-cream">
                          {c.user_role}
                        </span>
                      </div>
                      <span className="text-charcoal/50 text-[11px] font-mono">
                        {c.created_at ? c.created_at.replace('T', ' ').substring(0, 16) : ''}
                      </span>
                    </div>
                    <p className="text-espresso/90 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                      {c.comment_text}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-xs text-charcoal/60 text-center py-4 italic">
                  No comments logged yet. Begin the discussion below.
                </div>
              )}
            </div>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment} className="space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Submit technical findings or request clarification..."
                className="block w-full p-3 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
              ></textarea>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold rounded-sm border border-gold/50 shadow-sm transition"
                >
                  <Send className="w-3.5 h-3.5 text-gold" />
                  <span>Post Comment</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (1 col): Metadata, Role Actions, Audit Trail */}
        <div className="space-y-6">
          {/* Metadata Card */}
          <div className="bg-cream border border-gold/40 p-5 rounded-sm shadow-luxury space-y-3 text-xs">
            <h3 className="font-serif text-sm font-bold text-burgundy uppercase tracking-wider pb-2 border-b border-gold/30">
              Record Metadata
            </h3>

            <div>
              <span className="text-charcoal/60 block">Reporter:</span>
              <span className="font-semibold text-espresso">{bug.reporter_name || 'System'}</span>
              <span className="block text-[11px] text-charcoal/50">{bug.reporter_email}</span>
            </div>

            <div>
              <span className="text-charcoal/60 block">Assigned Developer:</span>
              <span className="font-semibold text-espresso">
                {bug.assigned_developer_name ? bug.assigned_developer_name : 'None Assigned'}
              </span>
            </div>

            <div>
              <span className="text-charcoal/60 block">Created On:</span>
              <span className="font-mono text-espresso">
                {bug.created_at ? bug.created_at.replace('T', ' ').substring(0, 19) : 'N/A'}
              </span>
            </div>

            <div>
              <span className="text-charcoal/60 block">Last Modified:</span>
              <span className="font-mono text-espresso">
                {bug.updated_at ? bug.updated_at.replace('T', ' ').substring(0, 19) : 'N/A'}
              </span>
            </div>
          </div>

          {/* Workflow Action Panel (Role-based operations) */}
          <div className="bg-cream border border-gold/40 p-5 rounded-sm shadow-luxury space-y-4">
            <h3 className="font-serif text-sm font-bold text-burgundy uppercase tracking-wider pb-2 border-b border-gold/30">
              Agile Workflow Actions
            </h3>

            {/* Developer Status Workflow */}
            {role === 'developer' && (
              <div className="space-y-3">
                {isAssignedDev ? (
                  <>
                    {bug.status === 'OPEN' && (
                      <button
                        onClick={() => handleStatusTransition('IN PROGRESS')}
                        disabled={submittingAction}
                        className="w-full py-2.5 px-3 bg-status-amber text-white text-xs font-semibold rounded-sm border border-gold/40 shadow-sm transition hover:opacity-90 flex items-center justify-center space-x-2"
                      >
                        <Clock className="w-4 h-4" />
                        <span>Move to IN PROGRESS</span>
                      </button>
                    )}

                    {bug.status === 'IN PROGRESS' && (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-espresso uppercase mb-1">
                            Resolution Notes (Required to resolve)
                          </label>
                          <textarea
                            rows={3}
                            value={resolutionNotes}
                            onChange={(e) => setResolutionNotes(e.target.value)}
                            placeholder="Explain code patch, commit ref, or root-cause fix..."
                            className="w-full p-2 text-xs bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:outline-none focus:border-burgundy"
                          ></textarea>
                        </div>
                        <button
                          onClick={() => handleStatusTransition('RESOLVED')}
                          disabled={submittingAction || !resolutionNotes.trim()}
                          className="w-full py-2.5 px-3 bg-status-green text-white text-xs font-semibold rounded-sm border border-gold/40 shadow-sm transition hover:opacity-90 flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Mark Fixed as RESOLVED</span>
                        </button>
                      </div>
                    )}

                    {(bug.status === 'RESOLVED' || bug.status === 'CLOSED') && (
                      <p className="text-xs text-charcoal/70 bg-ivory p-3 rounded-sm border border-gold/20 italic">
                        This defect is currently in <span className="font-bold">{bug.status}</span>. Awaiting administrative review or already archived.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-charcoal/60 italic">
                    You are logged in as a Developer, but you are not assigned to this specific bug.
                  </p>
                )}
              </div>
            )}

            {/* Admin Management (Assign & Close) */}
            {role === 'admin' && (
              <div className="space-y-4">
                {/* Assignment Form */}
                <form onSubmit={handleAssignDeveloper} className="space-y-2">
                  <label className="block text-[11px] font-semibold text-espresso uppercase">
                    Assign to Developer
                  </label>
                  <select
                    value={selectedDev}
                    onChange={(e) => setSelectedDev(e.target.value)}
                    className="w-full py-1.5 px-2 text-xs bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:outline-none"
                  >
                    <option value="">Select Developer...</option>
                    {developers.map((d) => (
                      <option key={d.user_id} value={d.user_id}>
                        {d.name} ({d.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={submittingAction || !selectedDev}
                    className="w-full py-1.5 px-3 bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold rounded-sm border border-gold/50 shadow-sm transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-gold" />
                    <span>Assign Developer</span>
                  </button>
                </form>

                {/* Close Bug (Verify & Close) */}
                {bug.status === 'RESOLVED' && (
                  <div className="pt-3 border-t border-gold/30">
                    <p className="text-xs text-charcoal/70 mb-2">
                      Developer has completed fix. Verify test outcomes and mark closed:
                    </p>
                    <button
                      onClick={() => handleStatusTransition('CLOSED')}
                      disabled={submittingAction}
                      className="w-full py-2.5 px-3 bg-charcoal hover:bg-charcoal-dark text-gold text-xs font-semibold rounded-sm border border-gold/40 shadow-sm transition flex items-center justify-center space-x-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-gold" />
                      <span>Verify & Mark CLOSED</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Reporter instructions */}
            {role === 'reporter' && (
              <p className="text-xs text-charcoal/70 bg-ivory p-3 rounded-sm border border-gold/20 leading-relaxed">
                As a Reporter, you can monitor status progression and participate via comments. Status modifications are handled by Developers and QA Administrators.
              </p>
            )}
          </div>

          {/* Activity Logs (Audit Trail) */}
          <div className="bg-cream border border-gold/40 p-5 rounded-sm shadow-luxury space-y-3">
            <h3 className="font-serif text-sm font-bold text-burgundy uppercase tracking-wider pb-2 border-b border-gold/30 flex items-center space-x-2">
              <History className="w-4 h-4 text-gold" />
              <span>Activity History</span>
            </h3>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {bug.activity_history && bug.activity_history.length > 0 ? (
                bug.activity_history.map((log) => (
                  <div key={log.log_id} className="text-xs border-l-2 border-gold/50 pl-2.5 py-0.5 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-espresso">{log.action}</span>
                      <span className="text-[10px] text-charcoal/50 font-mono">
                        {log.created_at ? log.created_at.substring(11, 16) : ''}
                      </span>
                    </div>
                    <div className="text-charcoal/70 text-[11px]">
                      By <span className="font-medium text-espresso">{log.user_name || 'System'}</span>
                    </div>
                    {log.new_value && (
                      <div className="text-[10px] font-mono text-burgundy/80">
                        {log.old_value ? `${log.old_value} → ` : ''}{log.new_value}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-xs text-charcoal/50 italic">No activity recorded.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BugDetailsPage;
