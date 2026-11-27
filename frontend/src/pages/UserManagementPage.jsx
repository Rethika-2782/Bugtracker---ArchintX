import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { Users, Shield, UserCog, Check, AlertCircle, Mail, Calendar } from 'lucide-react';

const UserManagementPage = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setError('');
    setSuccess('');
    try {
      await api.updateUserRole(userId, newRole);
      setSuccess(`Role updated successfully for user #${userId}.`);
      setTimeout(() => setSuccess(''), 3000);
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user role');
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-serif font-bold text-burgundy">Restricted Security Area</h2>
        <p className="text-xs text-espresso/70 mt-1">
          Administrator privileges are required to manage organizational roles.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div>
        <span className="text-xs uppercase tracking-widest text-gold font-semibold">Security & Access Management</span>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-burgundy">
          User Management & Fleet Permissions
        </h1>
        <p className="text-xs sm:text-sm text-espresso/70 mt-0.5">
          Review all staff accounts and dynamically adjust role assignments across the project hierarchy.
        </p>
      </div>

      {success && (
        <div className="p-3 bg-status-green/10 border border-status-green/30 text-status-green text-xs rounded-sm flex items-center space-x-2">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-burgundy/10 border border-burgundy/30 text-burgundy text-xs rounded-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-cream border border-gold/40 rounded-sm shadow-luxury overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block w-8 h-8 border-2 border-burgundy border-t-gold rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-serif text-espresso/70">Querying credentials vault...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gold/30 text-left text-sm">
              <thead className="bg-ivory/70 text-xs font-semibold text-espresso uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">User ID</th>
                  <th className="px-5 py-3.5">User Name</th>
                  <th className="px-5 py-3.5">Email Address</th>
                  <th className="px-4 py-3.5">Current Role</th>
                  <th className="px-4 py-3.5">Joined Date</th>
                  <th className="px-5 py-3.5 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/20 bg-cream">
                {users.map((u) => (
                  <tr key={u.user_id} className="hover:bg-ivory/50 transition">
                    <td className="px-5 py-4 whitespace-nowrap font-mono text-xs font-bold text-gold">
                      #{u.user_id}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-semibold text-espresso">{u.name}</div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-charcoal/80">
                      <div className="flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-gold/70" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-sm text-xs font-semibold uppercase tracking-wider border ${
                        u.role === 'admin' 
                          ? 'bg-burgundy text-cream border-burgundy' 
                          : u.role === 'developer' 
                          ? 'bg-charcoal text-gold border-gold/40' 
                          : 'bg-ivory text-espresso border-gold/50'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-charcoal/60 font-mono">
                      {u.created_at ? u.created_at.split('T')[0] : 'N/A'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      {/* Cannot change own role to avoid lockout */}
                      {u.user_id === user.user_id ? (
                        <span className="text-[11px] text-charcoal/40 italic font-mono">Current Session</span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.user_id, e.target.value)}
                          className="py-1 px-2.5 text-xs bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:outline-none"
                        >
                          <option value="reporter">Reporter</option>
                          <option value="developer">Developer</option>
                          <option value="admin">Admin</option>
                        </select>
                      )}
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

export default UserManagementPage;
