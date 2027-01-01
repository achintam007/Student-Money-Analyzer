import React, { useState } from 'react';
import { Wallet, Mail, Lock, User, Sun, Moon, AlertCircle, ArrowRight } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

export const AuthScreen: React.FC = () => {
  const {
    signInWithEmail,
    signUpWithEmail,
    authLoading,
    authError,
    clearAuthError,
    settings,
    toggleTheme,
  } = useFinanceStore();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    if (mode === 'login') {
      await signInWithEmail(email, password);
    } else {
      await signUpWithEmail(email, password, fullName);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute top-5 right-5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
        aria-label="Toggle Theme"
      >
        {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm card-surface p-6 sm:p-7 space-y-5 animate-fade-slide">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none">
              Student Money Analyzer
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'register' ? 'Create account to continue' : 'Sign in to your account'}
            </p>
          </div>
        </div>

        <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setMode('register');
            }}
            className={`flex-1 py-2 rounded-lg cursor-pointer transition-colors ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setMode('login');
            }}
            className={`flex-1 py-2 rounded-lg cursor-pointer transition-colors ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Login
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearAuthError();
                  }}
                  placeholder="Your name"
                  className="input-base !pl-10"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearAuthError();
                }}
                placeholder="you@example.com"
                className="input-base !pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="password"
                required
                minLength={mode === 'register' ? 6 : 4}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearAuthError();
                }}
                placeholder="••••••"
                className="input-base !pl-10"
              />
            </div>
          </div>

          {authError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button type="submit" disabled={authLoading} className="btn-primary w-full py-2.5">
            <span>
              {authLoading ? 'Please wait...' : mode === 'register' ? 'Register' : 'Sign In'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
