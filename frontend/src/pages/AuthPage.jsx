import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { api } from '../services/api';
import { Shield, Lock, Mail, User, Eye, EyeOff, KeyRound, AlertCircle } from 'lucide-react';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'reporter',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const res = await api.login({
          email: formData.email,
          password: formData.password,
        });
        login(res.token, res.user);
        navigate('/');
      } else {
        const res = await api.register(formData);
        login(res.token, res.user);
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Emblem / Badge */}
        <div className="mx-auto w-16 h-16 rounded-sm bg-burgundy flex items-center justify-center text-gold shadow-luxury border-2 border-gold/70">
          <Shield className="w-9 h-9 stroke-[1.8]" />
        </div>
        <h2 className="mt-4 text-3xl font-serif font-bold text-burgundy tracking-wide">
          BUGTRACK
        </h2>
        <p className="mt-1 text-xs uppercase tracking-widest text-gold font-medium">
          Agile Bug Tracking & Quality Operations
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-cream py-8 px-6 sm:px-10 shadow-luxury border border-gold/40 rounded-sm">
          <div className="flex border-b border-gold/30 pb-4 mb-6">
            <button
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 text-center py-2 text-sm font-serif font-semibold border-b-2 transition ${
                isLogin
                  ? 'border-burgundy text-burgundy'
                  : 'border-transparent text-charcoal/60 hover:text-espresso'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 text-center py-2 text-sm font-serif font-semibold border-b-2 transition ${
                !isLogin
                  ? 'border-burgundy text-burgundy'
                  : 'border-transparent text-charcoal/60 hover:text-espresso'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-sm bg-burgundy/10 border border-burgundy/30 text-burgundy text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Professor Sergio"
                    className="block w-full pl-9 pr-3 py-2 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@organization.com"
                  className="block w-full pl-9 pr-3 py-2 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="block w-full pl-9 pr-10 py-2 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-charcoal/60 hover:text-burgundy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1">
                  Designated Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="block w-full py-2 px-3 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none"
                >
                  <option value="reporter">Reporter (Submit bugs & review)</option>
                  <option value="developer">Developer (Fix & resolve tickets)</option>
                  <option value="admin">Admin (Manage assignments & closure)</option>
                </select>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold tracking-wide text-cream bg-burgundy hover:bg-burgundy-dark rounded-sm border border-gold/50 shadow-md transition duration-200 disabled:opacity-60 flex items-center justify-center space-x-2"
              >
                <KeyRound className="w-4 h-4 text-gold" />
                <span>{loading ? 'Processing...' : isLogin ? 'Access Dashboard' : 'Complete Registration'}</span>
              </button>
            </div>
          </form>

          {/* Quick Demo Credentials helper */}
          <div className="mt-6 pt-5 border-t border-gold/30 text-xs text-charcoal/80 space-y-2 bg-ivory/60 p-3 rounded-sm border border-gold/20">
            <span className="font-semibold text-burgundy block uppercase tracking-wider">Demo Credentials:</span>
            <div className="grid grid-cols-3 gap-1 text-[11px]">
              <div>
                <span className="font-bold text-espresso block">Admin</span>
                <span className="text-charcoal/70">admin@bugtrack.com</span>
                <span className="block text-[10px] text-gold font-mono">Admin@123</span>
              </div>
              <div>
                <span className="font-bold text-espresso block">Developer</span>
                <span className="text-charcoal/70">dev@bugtrack.com</span>
                <span className="block text-[10px] text-gold font-mono">Dev@123</span>
              </div>
              <div>
                <span className="font-bold text-espresso block">Reporter</span>
                <span className="text-charcoal/70">reporter@bugtrack.com</span>
                <span className="block text-[10px] text-gold font-mono">Reporter@123</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
