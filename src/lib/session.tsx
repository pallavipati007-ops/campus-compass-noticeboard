import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMe, type Me } from "./auth.functions";

const USER_KEY = "ssvm_token";
const ADMIN_KEY = "ssvm_admin";
const PROFILES_KEY = "ssvm_profiles_v1";
export type LinkedProfile = { token: string; me: Me };
type Ctx = {
  ready: boolean; token: string | null; adminToken: string | null; me: Me | null; meLoading: boolean;
  profiles: LinkedProfile[]; offline: boolean;
  setToken: (t: string | null) => void; setAdminToken: (t: string | null) => void; refreshMe: () => void;
};
const SessionContext = createContext<Ctx | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  const [token, setTok] = useState<string | null>(null);
  const [adminToken, setAdm] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<LinkedProfile[]>([]);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    setTok(localStorage.getItem(USER_KEY)); setAdm(localStorage.getItem(ADMIN_KEY));
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(PROFILES_KEY) ?? '[]');
      if (Array.isArray(saved)) setProfiles(saved.filter((p): p is LinkedProfile => typeof p?.token === 'string' && p?.me && typeof p.me.name === 'string' && ['student','teacher'].includes(p.me.role)));
    } catch { /* Ignore corrupt local display data. Server remains the authority. */ }
    setOffline(!navigator.onLine); setReady(true);
    const online = () => { setOffline(false); void qc.invalidateQueries(); };
    const off = () => setOffline(true);
    window.addEventListener('online', online); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', off); };
  }, [qc]);
  const meQ = useQuery({ queryKey: ['me', token], queryFn: () => getMe({ data: { token } }), enabled: ready && !!token && !offline, staleTime: 0, refetchInterval: 10_000, refetchOnWindowFocus: 'always', retry: 1 });
  useEffect(() => {
    if (!token || !meQ.isSuccess) return;
    if (meQ.data === null) {
      localStorage.removeItem(USER_KEY); setTok(null);
      qc.removeQueries({ predicate: q => q.queryKey.includes(token) });
      setProfiles(rows => { const next = rows.filter(p => p.token !== token); localStorage.setItem(PROFILES_KEY, JSON.stringify(next)); return next; });
    } else if (meQ.data.role !== 'admin') {
      const me = meQ.data;
      setProfiles(rows => { const next = [...rows.filter(p => p.token !== token && !(p.me.id === me.id && p.me.role === me.role)), { token, me }]; localStorage.setItem(PROFILES_KEY, JSON.stringify(next)); return next; });
    }
  }, [token, meQ.data, meQ.isSuccess, qc]);
  const setToken = useCallback((t: string | null) => {
    if (t) localStorage.setItem(USER_KEY, t); else localStorage.removeItem(USER_KEY);
    qc.removeQueries({ queryKey: ['me', t] });
    setTok(t);
  }, [qc]);
  const setAdminToken = useCallback((t: string | null) => {
    if (t) localStorage.setItem(ADMIN_KEY, t); else localStorage.removeItem(ADMIN_KEY); setAdm(t);
  }, []);
  const refreshMe = useCallback(() => void qc.invalidateQueries({ queryKey: ['me'] }), [qc]);
  const cached = profiles.find(p => p.token === token)?.me ?? null;
  return <SessionContext.Provider value={{ ready, token, adminToken, profiles, offline, me: token ? (offline ? cached : meQ.data ?? null) : null, meLoading: !ready || (!!token && !offline && meQ.isPending), setToken, setAdminToken, refreshMe }}>{children}</SessionContext.Provider>;
}
export function useSession() {
  const c = useContext(SessionContext); if (!c) throw new Error('useSession must be inside SessionProvider'); return c;
}
