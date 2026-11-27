import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  ChevronRight, 
  Plus, 
  Bug as BugIcon 
} from 'lucide-react';

const BugManagementPage = () => {
  const { user } = useAuth();
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const fetchBugs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (severityFilter) params.severity = severityFilter;
      // Admin sees all, developer and reporter default to backend role view or can toggle
      const result = await api.getBugs(params);
      setBugs(result);
    } catch (err) {
      setError(err.message || 'Failed to fetch bug records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBugs();
  }, [statusFilter, severityFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBugs();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-gold font-semibold">Triage Registry</span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-burgundy">
            Bug Management & Tracking
          </h1>
          <p className="text-xs sm:text-sm text-espresso/70 mt-0.5">
            Filter, examine, and track defects across the software engineering cycle.
          </p>
        </div>

        {(user?.role === 'reporter' || user?.role === 'admin') && (
          <Link
            to="/report"
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-burgundy hover:bg-burgundy-dark text-cream text-sm font-semibold rounded-sm border border-gold/50 shadow-md transition"
          >
            <Plus className="w-4 h-4 text-gold" />
            <span>Report Bug</span>
          </Link>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-cream border border-gold/40 p-4 rounded-sm shadow-luxury">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Search box */}
          <div className="sm:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold">
              <Search className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by bug title, description..."
              className="block w-full pl-9 pr-3 py-2 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
            />
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full py-2 px-3 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>

          {/* Severity Filter */}
          <div className="sm:col-span-3">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="block w-full py-2 px-3 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Search Button */}
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full py-2 px-3 bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold rounded-sm border border-gold/50 shadow-sm transition"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4 bg-burgundy/10 border border-burgundy/30 text-burgundy text-sm rounded-sm">
          {error}
        </div>
      )}

      {/* Bug Table / Responsive Card Layout */}
      <div className="bg-cream border border-gold/40 rounded-sm shadow-luxury overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block w-8 h-8 border-2 border-burgundy border-t-gold rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-serif text-espresso/70">Accessing defect archive...</p>
          </div>
        ) : bugs.length === 0 ? (
          <div className="p-12 text-center text-charcoal/70">
            <BugIcon className="w-10 h-10 text-gold/60 mx-auto mb-3" />
            <p className="text-base font-serif font-semibold text-burgundy">No bug records located</p>
            <p className="text-xs text-espresso/60 mt-1">Try adjusting the filter criteria or report a new defect.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gold/30 text-left text-sm">
              <thead className="bg-ivory/70 text-xs font-semibold text-espresso uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Title & Category</th>
                  <th className="px-4 py-3.5">Severity</th>
                  <th className="px-4 py-3.5">Reporter</th>
                  <th className="px-4 py-3.5">Assigned Developer</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/20 bg-cream">
                {bugs.map((bug) => (
                  <tr key={bug.bug_id} className="hover:bg-ivory/50 transition">
                    <td className="px-5 py-4 whitespace-nowrap font-mono text-xs font-bold text-gold">
                      #{bug.bug_id}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-espresso line-clamp-1 max-w-xs sm:max-w-md">
                        {bug.title}
                      </div>
                      <div className="text-[11px] text-charcoal/60 mt-0.5">
                        Category: <span className="font-medium text-charcoal/80">{bug.category}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <SeverityBadge severity={bug.severity} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-charcoal/80">
                      {bug.reporter_name || 'System'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs">
                      {bug.assigned_developer_name ? (
                        <span className="font-medium text-espresso">{bug.assigned_developer_name}</span>
                      ) : (
                        <span className="text-charcoal/50 italic font-mono text-[11px]">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={bug.status} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-charcoal/60 font-mono">
                      {bug.created_at ? bug.created_at.split('T')[0] : 'N/A'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <Link
                        to={`/bugs/${bug.bug_id}`}
                        className="inline-flex items-center space-x-1 text-xs font-semibold text-burgundy hover:text-burgundy-dark border border-gold/40 hover:border-burgundy px-2.5 py-1 rounded-sm transition"
                      >
                        <span>Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BugManagementPage;
