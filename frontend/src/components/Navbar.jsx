import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Bug as BugIcon, 
  Users, 
  LogOut, 
  Menu, 
  X, 
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const role = user.role?.toLowerCase();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['reporter', 'developer', 'admin'] },
    { name: 'Report Bug', path: '/report', icon: PlusCircle, roles: ['reporter', 'admin'] },
    { name: 'Bug Management', path: '/bugs', icon: BugIcon, roles: ['reporter', 'developer', 'admin'] },
    { name: 'User Management', path: '/users', icon: Users, roles: ['admin'] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(role));

  const getRoleBadgeStyle = (r) => {
    switch (r) {
      case 'admin':
        return 'bg-burgundy text-cream border-burgundy-light';
      case 'developer':
        return 'bg-charcoal text-gold border-gold/40';
      case 'reporter':
      default:
        return 'bg-cream text-espresso border-gold/60';
    }
  };

  return (
    <nav className="bg-cream border-b border-gold/40 shadow-luxury sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-sm bg-burgundy flex items-center justify-center text-gold shadow-md border border-gold/50">
                <ShieldCheck className="w-6 h-6 stroke-[2]" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-xl tracking-wider text-burgundy font-bold">BUGTRACK</span>
                <span className="text-[9px] tracking-widest uppercase text-gold font-medium -mt-1">Agile Operations</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex ml-8 space-x-1">
              {filteredNav.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-3.5 py-2 text-sm font-medium rounded-sm transition-all duration-200 border ${
                      isActive
                        ? 'bg-burgundy text-cream border-gold/40 shadow-sm'
                        : 'text-charcoal hover:bg-ivory hover:text-burgundy border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* User Info & Actions */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex flex-col text-right">
              <span className="text-sm font-semibold text-espresso">{user.name}</span>
              <span className="text-xs text-charcoal/70">{user.email}</span>
            </div>
            
            <span className={`text-xs px-2.5 py-0.5 rounded-sm font-medium border uppercase tracking-wider ${getRoleBadgeStyle(role)}`}>
              {user.role}
            </span>

            <button
              onClick={logout}
              title="Sign Out"
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border border-gold/50 text-burgundy hover:bg-burgundy hover:text-cream transition duration-150 ml-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>

          {/* Mobile hamburger button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-sm text-charcoal hover:text-burgundy hover:bg-ivory focus:outline-none border border-gold/30"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gold/30 bg-cream px-4 pt-3 pb-5 space-y-2">
          <div className="p-2.5 bg-ivory rounded-sm border border-gold/30 mb-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-espresso">{user.name}</div>
              <div className="text-xs text-charcoal/70">{user.email}</div>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-sm border uppercase font-medium ${getRoleBadgeStyle(role)}`}>
              {user.role}
            </span>
          </div>

          {filteredNav.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-sm text-sm font-medium border ${
                  isActive
                    ? 'bg-burgundy text-cream border-gold/40'
                    : 'text-charcoal hover:bg-ivory border-transparent'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </Link>
            );
          })}

          <div className="pt-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                logout();
              }}
              className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm font-semibold rounded-sm border border-gold/60 text-burgundy hover:bg-burgundy hover:text-cream transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
