import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, CloudOff } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PlannerProvider, buildInitialState } from '../../context/PlannerContext';
import {
  hydrateState,
  loadStoredState,
  saveStateToStorage,
  hasStoredState,
  removeStoredState,
  userCacheKey,
  userVersionKey,
  LEGACY_STORAGE_KEY
} from '../../utils/storageUtils';

export function FullScreenMessage({ icon: Icon = Loader2, spin = true, title, text, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <div className="apple-liquid-bg" />
      <div className="glass-panel rounded-3xl p-8 max-w-sm w-full text-center space-y-3">
        <Icon className={`w-8 h-8 mx-auto text-cyan-300 ${spin ? 'animate-spin' : ''}`} />
        <h2 className="text-lg font-bold text-slate-100">{title}</h2>
        {text && <p className="text-sm text-slate-400">{text}</p>}
        {children}
      </div>
    </div>
  );
}

/**
 * Loads the signed-in user's progress from their account, then renders the app.
 * First login on this browser: the progress already stored here is carried over and uploaded.
 */
export default function ProgressGate({ children }) {
  const { user, sessionExpired } = useAuth();
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(null);

  const cacheKey = userCacheKey(user.id);
  const versionKey = userVersionKey(user.id);

  const load = useCallback(async () => {
    setError(null);
    setBoot(null);
    try {
      const res = await api('/api/progress');
      if (res.state) {
        setBoot({ initialState: hydrateState(res.state, buildInitialState()), version: res.version, uploadInitial: false });
        return;
      }
      // Nothing saved in the account yet: use this browser's progress (account copy first, then the old shared copy)
      let local;
      if (hasStoredState(cacheKey)) {
        local = loadStoredState(buildInitialState(), cacheKey);
      } else {
        local = loadStoredState(buildInitialState(), LEGACY_STORAGE_KEY);
        if (hasStoredState(LEGACY_STORAGE_KEY)) {
          saveStateToStorage(local, cacheKey);
          removeStoredState(LEGACY_STORAGE_KEY); // so another account on this browser doesn't inherit it
        }
      }
      setBoot({ initialState: local, version: 0, uploadInitial: true });
    } catch (err) {
      if (err.status === 401) {
        sessionExpired();
        return;
      }
      setError(err);
    }
  }, [cacheKey, sessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  const continueOffline = () => {
    let version = 0;
    try {
      version = Number(localStorage.getItem(versionKey)) || 0;
    } catch {
      // ignore
    }
    setBoot({ initialState: loadStoredState(buildInitialState(), cacheKey), version, uploadInitial: false });
    setError(null);
  };

  if (error) {
    return (
      <FullScreenMessage icon={CloudOff} spin={false} title="Couldn't load your progress" text={error.message}>
        <div className="flex flex-col gap-2 pt-2">
          <button onClick={load} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold">
            Try again
          </button>
          {hasStoredState(cacheKey) && (
            <button onClick={continueOffline} className="px-4 py-2 rounded-xl glass-ultra border border-white/10 text-slate-200 text-sm">
              Continue with the copy on this device
            </button>
          )}
        </div>
      </FullScreenMessage>
    );
  }

  if (!boot) return <FullScreenMessage title="Loading your progress…" />;

  return (
    <PlannerProvider
      key={user.id}
      initialState={boot.initialState}
      cacheKey={cacheKey}
      cloud={{ version: boot.version, uploadInitial: boot.uploadInitial, versionKey, onUnauthorized: sessionExpired }}
    >
      {children}
    </PlannerProvider>
  );
}
