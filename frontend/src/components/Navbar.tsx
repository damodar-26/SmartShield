
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, PhoneCall, Shield, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Investigate', path: '/investigate' },
    { label: 'Shop Check', path: '/shop-check' },
    { label: 'Before-You-Pay', path: '/before-you-pay' },
    { label: 'Emergency', path: '/emergency' },
    { label: 'Scam Discovery', path: '/discovery' },
    { label: 'Recovery', path: '/recovery' },
    { label: user ? 'Dashboard' : 'Sign In', path: user ? '/dashboard' : '/login' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white/80 apple-blur border-b border-border/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

        {/* Brand */}
        <Link to="/investigate" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-apple-sm bg-accent flex items-center justify-center text-white shadow-subtle group-hover:bg-accent-hover transition-colors">
            <Shield className="w-5 h-5 stroke-[2.2]" />
          </div>

          <div>
            <span className="text-base font-semibold tracking-tight text-foreground">
              SmartShield
            </span>
            <span className="text-xs font-semibold text-accent ml-1 px-1.5 py-0.5 rounded bg-accent-subtle">
              AI
            </span>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                isActive(link.path)
                  ? 'bg-foreground text-white'
                  : 'text-muted hover:text-foreground hover:bg-black/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full text-foreground hover:bg-black/5"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Emergency Helpline */}
        <div className="flex items-center gap-3">
          {user && (
            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-xs font-medium text-muted hover:text-foreground hover:bg-black/5 transition-colors"
            >
              Sign out
            </button>
          )}
          <Link
            to="/emergency"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">1930 Helpline</span>
            <span className="sm:hidden">1930</span>
          </Link>
        </div>

      </div>
      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!mobileMenuOpen}
        className="md:hidden absolute inset-x-0 top-full bg-white border-b border-border shadow-subtle p-3 space-y-1"
      >
        {navLinks.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-4 py-3 rounded-apple-sm text-sm font-medium ${
              isActive(link.path) ? 'bg-foreground text-white' : 'text-muted hover:text-foreground hover:bg-black/5'
            }`}
          >
            {link.label}
          </Link>
        ))}
        {user && (
          <button
            type="button"
            onClick={() => { logout(); setMobileMenuOpen(false); }}
            className="block w-full text-left px-4 py-3 rounded-apple-sm text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Sign out
          </button>
        )}
      </nav>
    </header>
  );
};
