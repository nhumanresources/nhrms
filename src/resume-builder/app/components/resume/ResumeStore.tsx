import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Resume } from '@/lib/resume/types';
import { emptyResume, normalizeResume, sampleResume, uid } from '@/lib/resume/factory';
import type { Json } from '@/integrations/supabase/types';

const STORAGE_KEY = 'nhrms.resumeBuilder.v1';

export type SyncState = 'local' | 'saving' | 'saved' | 'error';

interface Stored {
  resumes: Resume[];
  activeId: string;
}

interface StoreValue {
  resumes: Resume[];
  active: Resume;
  setActiveId: (id: string) => void;
  update: (fn: (r: Resume) => Resume | void) => void;
  replaceActive: (r: Resume) => void;
  add: (r: Resume, makeActive?: boolean) => void;
  create: (label?: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  sync: SyncState;
  signedIn: boolean;
}

const Ctx = createContext<StoreValue | null>(null);

function loadLocal(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Stored;
      const resumes = (parsed.resumes ?? []).map(normalizeResume);
      if (resumes.length) {
        const activeId = resumes.some((r) => r.id === parsed.activeId) ? parsed.activeId : resumes[0].id;
        return { resumes, activeId };
      }
    }
  } catch {
    /* corrupted storage: start fresh */
  }
  const first = sampleResume();
  return { resumes: [first], activeId: first.id };
}

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export function ResumeStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<Stored>(loadLocal);
  const [sync, setSync] = useState<SyncState>('local');
  const dirty = useRef<Set<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const loadedFor = useRef<string | null>(null);

  // Persist locally on every change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
  }, [state]);

  // On sign-in: pull saved resumes and merge (newest copy of each wins).
  useEffect(() => {
    if (!user) {
      loadedFor.current = null;
      setSync('local');
      return;
    }
    if (loadedFor.current === user.id) return;
    loadedFor.current = user.id;
    (async () => {
      setSync('saving');
      const { data, error } = await supabase
        .from('resume_profiles')
        .select('id,data,updated_at')
        .order('updated_at', { ascending: false });
      if (error) {
        setSync('error');
        return;
      }
      setState((prev) => {
        const byId = new Map(prev.resumes.map((r) => [r.id, r]));
        for (const row of data ?? []) {
          const cloud = normalizeResume({ ...(row.data as object), id: row.id });
          const local = byId.get(row.id);
          if (!local || (cloud.updatedAt || '') > (local.updatedAt || '')) byId.set(row.id, cloud);
        }
        // Upload anything that only exists on this device (except an untouched sample).
        const cloudIds = new Set((data ?? []).map((d) => d.id));
        for (const r of byId.values()) {
          if (!cloudIds.has(r.id) && !(r.label === 'Sample resume' && (data ?? []).length > 0)) dirty.current.add(r.id);
        }
        const resumes = Array.from(byId.values()).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        const activeId = resumes.some((r) => r.id === prev.activeId) ? prev.activeId : resumes[0].id;
        return { resumes, activeId };
      });
      setSync('saved');
      scheduleSave();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const flush = useCallback(async () => {
    if (!user || dirty.current.size === 0) return;
    const ids = Array.from(dirty.current);
    dirty.current.clear();
    setSync('saving');
    const rows = stateRef.current.resumes
      .filter((r) => ids.includes(r.id) && isUuid(r.id))
      .map((r) => ({ id: r.id, user_id: user.id, label: r.label, data: r as unknown as Json, updated_at: r.updatedAt }));
    if (rows.length === 0) {
      setSync('saved');
      return;
    }
    const { error } = await supabase.from('resume_profiles').upsert(rows);
    if (error) {
      ids.forEach((id) => dirty.current.add(id));
      setSync('error');
    } else setSync('saved');
  }, [user]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const scheduleSave = useCallback(() => {
    if (!user) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 1200);
  }, [user, flush]);

  // Save before the tab closes.
  useEffect(() => {
    const h = () => void flush();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [flush]);

  const touch = useCallback(
    (id: string) => {
      dirty.current.add(id);
      scheduleSave();
    },
    [scheduleSave],
  );

  const active = state.resumes.find((r) => r.id === state.activeId) ?? state.resumes[0];

  const value = useMemo<StoreValue>(() => {
    const setActiveId = (id: string) => setState((s) => ({ ...s, activeId: id }));
    const update = (fn: (r: Resume) => Resume | void) => {
      setState((s) => {
        const resumes = s.resumes.map((r) => {
          if (r.id !== s.activeId) return r;
          const draft: Resume = structuredClone(r);
          const out: Resume = fn(draft) || draft;
          out.updatedAt = new Date().toISOString();
          return out;
        });
        return { ...s, resumes };
      });
      touch(state.activeId);
    };
    const replaceActive = (r: Resume) => update(() => ({ ...normalizeResume(r), id: state.activeId, label: active.label }));
    const add = (r: Resume, makeActive = true) => {
      const fresh = { ...r, updatedAt: new Date().toISOString() };
      setState((s) => ({ resumes: [fresh, ...s.resumes], activeId: makeActive ? fresh.id : s.activeId }));
      touch(fresh.id);
    };
    const create = (label = 'New resume') => add(emptyResume(label));
    const duplicate = (id: string) => {
      const src = state.resumes.find((r) => r.id === id);
      if (src) add({ ...structuredClone(src), id: uid(), label: `${src.label} (copy)`, tailoredFor: undefined });
    };
    const remove = (id: string) => {
      setState((s) => {
        const resumes = s.resumes.filter((r) => r.id !== id);
        if (resumes.length === 0) resumes.push(emptyResume());
        return { resumes, activeId: s.activeId === id ? resumes[0].id : s.activeId };
      });
      dirty.current.delete(id);
      if (user && isUuid(id)) void supabase.from('resume_profiles').delete().eq('id', id);
    };
    return {
      resumes: state.resumes,
      active,
      setActiveId,
      update,
      replaceActive,
      add,
      create,
      duplicate,
      remove,
      sync,
      signedIn: Boolean(user),
    };
  }, [state, active, sync, user, touch]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useResumeStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useResumeStore must be used inside ResumeStoreProvider');
  return v;
}
