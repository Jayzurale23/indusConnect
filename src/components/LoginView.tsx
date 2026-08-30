import React, { useState } from 'react';
import { Milk, Lock, Mail, ArrowRight, ShieldCheck, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { apiRequest, setAuthToken } from '../api';
import { Business, User } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: User, business: Business) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('sunil@gmail.com');
  const [password, setPassword] = useState('sunil123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      const token = res.data?.access_token || res.access_token;
      const user = res.data?.user || res.user;
      const business = res.data?.business || res.business;

      if (token && user) {
        setAuthToken(token);
        onLoginSuccess(user, business);
      } else {
        setError(res.error?.message || res.detail || 'Invalid email or password');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="h-14 w-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white mx-auto shadow-sm">
            <Milk className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">DairyPulse MSME</h1>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Operating System & Credit Evaluation Platform for Dairy Micro-Enterprises
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center">
            <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Email / Phone</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                placeholder="sunil@gmail.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1.5"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In as Sunil Patil'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Demo Credentials Quick-Fill Banner */}
        <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 text-slate-600 text-xs space-y-2">
          <div className="flex items-center text-emerald-900 font-semibold">
            <Sparkles className="h-3.5 w-3.5 mr-1 text-emerald-600 shrink-0" />
            <span>Pre-Loaded Owner Accounts (Click to Fill):</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                setUsername('sunil@gmail.com');
                setPassword('sunil123');
              }}
              className="p-2 bg-white rounded-lg border border-emerald-300 ring-1 ring-emerald-500 text-left hover:border-emerald-600 hover:bg-emerald-50 transition-colors"
            >
              <div className="font-bold text-emerald-900">Sunil Patil (Owner)</div>
              <div className="text-slate-600 font-medium text-[10px]">sunil@gmail.com</div>
              <div className="text-emerald-700 font-mono font-bold text-[10px]">sunil123</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setUsername('admin@kopargaon.com');
                setPassword('password123');
              }}
              className="p-2 bg-white rounded-lg border border-emerald-200 text-left hover:border-emerald-500 hover:bg-emerald-50 transition-colors"
            >
              <div className="font-semibold text-slate-800">Plant Admin</div>
              <div className="text-slate-500 text-[10px]">admin@kopargaon.com</div>
              <div className="text-emerald-700 font-mono text-[10px]">password123</div>
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-center space-x-2 text-[11px] text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Persistent Auto-Save Database Active</span>
        </div>
      </div>
    </div>
  );
};
