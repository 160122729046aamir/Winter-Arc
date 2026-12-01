import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Code2, Mail, Lock, User, Eye, EyeOff, Loader2, CloudUpload, CalendarCheck, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from '../utils/alerts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Field({ id, label, icon: Icon, error, right, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pl-10 ${right ? 'pr-11' : 'pr-4'} py-2.5 bg-black/30 rounded-xl border text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-colors ${
            error
              ? 'border-rose-400/60 focus:ring-rose-500/20'
              : 'border-white/10 focus:border-indigo-400/70 focus:ring-indigo-500/20'
          }`}
          {...inputProps}
        />
        {right}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-rose-300 mt-1.5">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setErrors({ ...errors, [key]: undefined });
    setFormError('');
  };

  const validate = () => {
    const e = {};
    if (isSignup && form.name.trim().length < 2) e.name = 'Enter your name (at least 2 characters).';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (isSignup ? form.password.length < 8 : !form.password) {
      e.password = isSignup ? 'Use at least 8 characters.' : 'Enter your password.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    setFormError('');
    try {
      if (isSignup) {
        const user = await signup(form.name.trim(), form.email.trim(), form.password);
        toast(`Welcome, ${user.name.split(' ')[0]}!`, { text: 'Your progress now saves to your account.' });
      } else {
        const user = await login(form.email.trim(), form.password);
        toast(`Welcome back, ${user.name.split(' ')[0]}!`);
      }
    } catch (err) {
      if (err.data?.fields) setErrors(err.data.fields);
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-100"
      aria-label={showPassword ? 'Hide password' : 'Show password'}
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 relative">
      <div className="apple-liquid-bg" />
      <div className="aurora" aria-hidden="true">
        <div className="aurora-blob b1" />
        <div className="aurora-blob b2" />
        <div className="aurora-blob b3" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-stretch"
      >
        {/* Intro panel (large screens) */}
        <div className="hidden lg:flex glass-panel rounded-3xl p-10 flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-cyan-400 flex items-center justify-center shadow-[0_0_24px_rgba(99,102,241,0.45)]">
                <Code2 className="w-6 h-6 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="font-extrabold tracking-wider text-shimmer">WINTER ARC</p>
                <p className="text-xs text-slate-400">97 Days of Backend Engineering</p>
              </div>
            </div>
            <h2 className="text-3xl font-black text-slate-100 mt-10 leading-tight">
              Java &amp; Spring Boot,
              <br />
              one lecture a day.
            </h2>
            <p className="text-sm text-slate-400 mt-3 max-w-sm">
              Log in to keep your progress safe and pick up exactly where you left off on any device.
            </p>
          </div>
          <ul className="space-y-4 mt-10">
            {[
              { icon: CloudUpload, text: 'Progress saves to your account automatically' },
              { icon: CalendarCheck, text: 'Daily plan, quizzes, notes and projects in one place' },
              { icon: Trophy, text: 'Streaks, XP and badges that keep you going' }
            ].map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="w-9 h-9 rounded-xl glass-ultra border border-white/10 flex items-center justify-center">
                  <f.icon className="w-4 h-4 text-cyan-300" />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        {/* Form */}
        <div className="glass-panel rounded-3xl p-6 sm:p-10">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-extrabold tracking-wider text-shimmer">WINTER ARC</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            {isSignup ? 'It takes a few seconds. Your progress will be saved to it.' : 'Log in to continue your Winter Arc.'}
          </p>

          <form onSubmit={onSubmit} noValidate className="space-y-4 mt-7">
            {isSignup && (
              <Field
                id="name"
                label="Name"
                icon={User}
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={form.name}
                onChange={update('name')}
                error={errors.name}
                autoFocus
              />
            )}
            <Field
              id="email"
              label="Email"
              icon={Mail}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={update('email')}
              error={errors.email}
              autoFocus={!isSignup}
            />
            <Field
              id="password"
              label="Password"
              icon={Lock}
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
              value={form.password}
              onChange={update('password')}
              error={errors.password}
              right={passwordToggle}
            />

            {formError && (
              <div role="alert" className="text-xs text-rose-200 bg-rose-500/10 border border-rose-400/30 rounded-xl px-3.5 py-2.5">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="apple-press w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? (isSignup ? 'Creating account…' : 'Logging in…') : isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="text-sm text-slate-400 mt-6 text-center">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isSignup ? '/login' : '/signup'} className="text-cyan-300 font-semibold hover:underline">
              {isSignup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
