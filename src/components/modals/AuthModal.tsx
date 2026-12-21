import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import { AuthUser, SyncStatus } from '../../types';
import { ChefBotIcon } from '../ChefBotIcon';

interface AuthModalProps {
  open: boolean;
  user: AuthUser | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  loading: boolean;
  onClose: () => void;
  onLogin: (input: { email: string; password: string }) => Promise<void>;
  onRegister: (input: { name?: string; email: string; password: string }) => Promise<void>;
  onLogout: () => void;
  onManualSync: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  user,
  syncStatus,
  lastSyncedAt,
  loading,
  onClose,
  onLogin,
  onRegister,
  onLogout,
  onManualSync,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : 'Not synced yet';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      if (mode === 'login') {
        await onLogin({ email: trimmedEmail, password });
      } else {
        await onRegister({
          name: name.trim() || undefined,
          email: trimmedEmail,
          password,
        });
      }
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={user ? 'Cloud Account' : 'Sync with Cloudflare D1'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-midnight-card border border-daylight-border dark:border-midnight-border shadow-2xl overflow-hidden animate-slide-up safe-pb"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-daylight-border dark:border-midnight-border">
          <div className="flex items-center gap-2.5">
            <ChefBotIcon size={30} />
            <div>
              <h2 className="text-sm font-bold text-[#393838] dark:text-[#F6F9FC] leading-none">
                {user ? 'Cloud Account' : 'Sync with Cloudflare D1'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {user ? 'Automatic backup across devices' : 'Optional · keep logging offline anytime'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 rounded-xl hover:bg-daylight-elevated dark:hover:bg-midnight-elevated text-slate-500 dark:text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          /* Signed-in Account View */
          <div className="p-5 space-y-4">
            <div className="p-4 rounded-2xl bg-daylight-elevated dark:bg-midnight-elevated border border-daylight-border dark:border-midnight-border flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl brand-gradient flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[#393838] dark:text-[#F6F9FC] truncate">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-daylight-border dark:border-midnight-border flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {syncStatus === 'offline' || syncStatus === 'error' ? (
                  <CloudOff className="w-4 h-4 text-amberAccent shrink-0" />
                ) : (
                  <Cloud className="w-4 h-4 text-emeraldAccent shrink-0" />
                )}
                <div>
                  <div className="text-xs font-semibold text-[#393838] dark:text-[#F6F9FC] capitalize">
                    Status: {syncStatus}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Last synced: {formattedLastSync}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onManualSync()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand/15 text-brand hover:bg-brand/25 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                Sync Now
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl border border-coralAccent/40 bg-coralAccent/10 text-coralAccent hover:bg-coralAccent/20 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out (Keep Local Cache)
            </button>
          </div>
        ) : (
          /* Sign In / Create Account Form */
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-daylight-elevated dark:bg-midnight-elevated border border-daylight-border dark:border-midnight-border">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'login'
                    ? 'brand-gradient shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'register'
                    ? 'brand-gradient shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Display Name (optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sanjan"
                  autoComplete="name"
                  className="w-full h-11 px-3.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-[#393838] dark:text-[#F6F9FC] placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-daylight-border dark:border-midnight-border outline-none focus:ring-2 focus:ring-brand/60"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                inputMode="email"
                className="w-full h-11 px-3.5 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-[#393838] dark:text-[#F6F9FC] placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-daylight-border dark:border-midnight-border outline-none focus:ring-2 focus:ring-brand/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-daylight-elevated dark:bg-midnight-elevated text-[#393838] dark:text-[#F6F9FC] placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-daylight-border dark:border-midnight-border outline-none focus:ring-2 focus:ring-brand/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 dark:text-slate-400 hover:text-brand"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-coralAccent/15 border border-coralAccent/35 text-xs font-medium text-coralAccent"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl brand-gradient text-brand-ink font-semibold text-sm shadow-glow disabled:opacity-60 active:scale-[0.98] transition-all"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In & Sync'
                : 'Create Account & Migrate'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#393838] dark:hover:text-[#F6F9FC] transition-colors"
            >
              Continue in local-only mode
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
