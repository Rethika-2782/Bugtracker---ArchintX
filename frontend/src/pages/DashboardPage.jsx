import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge';
import { 
  Bug, 
  AlertOctagon, 
  Clock, 
  CheckCircle2, 
  Archive, 
  ArrowUpRight,
  ShieldAlert,
  Users,
  Layers
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await api.getDashboardStats();
        setData(res);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-burgundy border-t-gold rounded-full animate-spin mb-3"></div>
          <p className="text-sm font-serif text-espresso/70">Assembling operational intelligence...</p>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    total_bugs: 0,
    open_bugs: 0,
    in_progress_bugs: 0,
    resolved_bugs: 0,
    closed_bugs: 0,
    by_severity: { Critical: 0, High: 0, Medium: 0, Low: 0 }
  };

  const statCards = [
    { label: 'Total Bugs', count: stats.total_bugs, icon: Layers, border: 'border-gold/40', text: 'text-espresso' },
    { label: 'Open Tickets', count: stats.open_bugs, icon: AlertOctagon, border: 'border-red-900/30', text: 'text-status-red' },
    { label: 'In Progress', count: stats.in_progress_bugs, icon: Clock, border: 'border-amber-800/30', text: 'text-status-amber' },
    { label: 'Resolved Fixes', count: stats.resolved_bugs, icon: CheckCircle2, border: 'border-green-800/30', text: 'text-status-green' },
    { label: 'Closed & Verified', count: stats.closed_bugs, icon: Archive, border: 'border-charcoal/30', text: 'text-charcoal' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-cream border border-gold/40 p-6 sm:p-8 rounded-sm shadow-luxury relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-gold font-semibold">Operations Command</span>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-burgundy mt-1">
                Executive Bug Tracking Overview
              </h1>
              <p className="text-sm text-espresso/80 mt-1">
                Welcome back, <span className="font-semibold">{user?.name}</span>. Currently observing role: <span className="uppercase text-gold font-semibold">{user?.role}</span>.
              </p>
            </div>
            {(user?.role === 'reporter' || user?.role === 'admin') && (
              <Link
                to="/report"
                className="inline-flex items-center justify-center px-4 py-2.5 bg-burgundy hover:bg-burgundy-dark text-cream text-sm font-semibold rounded-sm border border-gold/50 shadow-md transition duration-150 self-start sm:self-auto"
              >
                + Report New Bug
              </Link>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-burgundy/10 border border-burgundy/30 text-burgundy text-sm rounded-sm">
          {error}
        </div>
      )}

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`bg-cream p-5 rounded-sm border ${card.border} shadow-luxury flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-charcoal/70 uppercase tracking-wider">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 ${card.text} opacity-80`} />
              </div>
              <div className="text-3xl font-serif font-bold text-espresso">
                {card.count}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agile Sprint Summary & Severity Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Severity Distribution */}
        <div className="bg-cream border border-gold/40 p-6 rounded-sm shadow-luxury">
          <div className="flex items-center justify-between pb-4 border-b border-gold/30 mb-5">
            <h3 className="font-serif text-lg font-bold text-burgundy flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-gold" />
              <span>Severity Breakdown</span>
            </h3>
            <span className="text-xs text-charcoal/60 uppercase tracking-widest font-mono">Live</span>
          </div>

          <div className="space-y-4">
            {[
              { level: 'Critical', count: stats.by_severity?.Critical || 0, bar: 'bg-burgundy', text: 'text-burgundy' },
              { level: 'High', count: stats.by_severity?.High || 0, bar: 'bg-burgundy/70', text: 'text-burgundy' },
              { level: 'Medium', count: stats.by_severity?.Medium || 0, bar: 'bg-gold', text: 'text-[#8F6612]' },
              { level: 'Low', count: stats.by_severity?.Low || 0, bar: 'bg-charcoal/40', text: 'text-espresso/70' },
            ].map((item, idx) => {
              const total = stats.total_bugs || 1;
              const percent = Math.round((item.count / total) * 100);
              return (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className={`font-semibold ${item.text}`}>{item.level}</span>
                    <span className="text-charcoal/70 font-mono">{item.count} ({percent}%)</span>
                  </div>
                  <div className="w-full bg-ivory rounded-full h-2 overflow-hidden border border-gold/30">
                    <div
                      className={`h-full ${item.bar} transition-all duration-500`}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          {user?.role === 'admin' && stats.total_users !== null && (
            <div className="mt-6 pt-5 border-t border-gold/30 flex items-center justify-between text-xs text-charcoal/80">
              <span className="flex items-center space-x-1.5 font-medium">
                <Users className="w-4 h-4 text-gold" />
                <span>Total Registered Staff</span>
              </span>
              <span className="font-bold text-espresso font-mono text-sm">{stats.total_users} Users</span>
            </div>
          )}
        </div>

        {/* Recent Bug Reports */}
        <div className="lg:col-span-2 bg-cream border border-gold/40 p-6 rounded-sm shadow-luxury flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gold/30 mb-5">
              <h3 className="font-serif text-lg font-bold text-burgundy flex items-center space-x-2">
                <Bug className="w-5 h-5 text-burgundy" />
                <span>Recent Bug Records</span>
              </h3>
              <Link
                to="/bugs"
                className="text-xs font-semibold text-burgundy hover:text-burgundy-dark flex items-center space-x-1"
              >
                <span>View Full Registry</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data?.recent_bugs && data.recent_bugs.length > 0 ? (
              <div className="divide-y divide-gold/20">
                {data.recent_bugs.map((b) => (
                  <div key={b.bug_id} className="py-3 flex items-center justify-between hover:bg-ivory/50 px-2 rounded-sm transition">
                    <div className="space-y-1 pr-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-gold">#{b.bug_id}</span>
                        <Link
                          to={`/bugs/${b.bug_id}`}
                          className="text-sm font-semibold text-espresso hover:text-burgundy transition line-clamp-1"
                        >
                          {b.title}
                        </Link>
                      </div>
                      <div className="text-xs text-charcoal/60 flex items-center space-x-3">
                        <span>Category: {b.category}</span>
                        <span>•</span>
                        <span>Reporter: {b.reporter_name || 'System'}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <SeverityBadge severity={b.severity} />
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-charcoal/60 text-sm">
                No tickets reported in this view yet.
              </div>
            )}
          </div>

          {/* Quick Agile Workflow Indicator */}
          <div className="mt-6 pt-4 border-t border-gold/30 bg-ivory/40 p-3 rounded-sm border border-gold/20">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/70 block mb-2">
              Agile Bug Lifecycle Status Progression:
            </span>
            <div className="flex items-center justify-between text-xs text-espresso font-medium flex-wrap gap-2">
              <span className="px-2 py-0.5 bg-red-900/10 text-status-red border border-red-900/20 rounded-sm">1. OPEN</span>
              <span className="text-gold font-bold">→</span>
              <span className="px-2 py-0.5 bg-amber-800/10 text-status-amber border border-amber-800/20 rounded-sm">2. IN PROGRESS</span>
              <span className="text-gold font-bold">→</span>
              <span className="px-2 py-0.5 bg-green-800/10 text-status-green border border-green-800/20 rounded-sm">3. RESOLVED</span>
              <span className="text-gold font-bold">→</span>
              <span className="px-2 py-0.5 bg-charcoal/10 text-charcoal border border-charcoal/20 rounded-sm">4. CLOSED</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
