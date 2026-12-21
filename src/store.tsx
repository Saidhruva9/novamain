import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, UserProfile } from './services';
import AdminAuthModal from './components/auth/AdminAuthModal';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  GUEST_CONFIG,
  GuestSessionState,
  initOrResumeGuestSession,
  registerDepartureCleanup,
  sendGuestHeartbeat,
} from './lib/guestSession';

interface AppContextType {
  // Anonymous temporary guest identity (always active for every visitor)
  guestSession: GuestSessionState | null;
  guestId: string;
  // Separate administrator authentication (never used for players)
  user: UserProfile | null;
  isAdmin: boolean;
  favs: string[];
  theme: 'dark' | 'light';
  brightness: number;
  isAuthModalOpen: boolean;
  setTheme: (t: 'dark' | 'light') => void;
  setBrightness: (val: number) => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInAsAdmin: (e: string, p: string) => Promise<UserProfile>;
  signOutAdmin: () => Promise<void>;
  toggleFav: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType>(null as unknown as AppContextType);

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }: { children: ReactNode }) {
  const [guestSession, setGuestSession] = useState<GuestSessionState | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favs, setFavs] = useState<string[]>([]);
  const [theme, setThemeState] = useState<'dark' | 'light'>(
    (localStorage.getItem('nova.theme') as 'dark' | 'light') || 'dark'
  );
  const [brightness, setBrightnessState] = useState<number>(() => {
    const saved = Number(localStorage.getItem('nova.brightness'));
    return Number.isFinite(saved) && saved >= 50 && saved <= 130 ? saved : 100;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const setBrightness = (val: number) => {
    const clamped = Math.max(50, Math.min(130, Math.round(val)));
    setBrightnessState(clamped);
    localStorage.setItem('nova.brightness', String(clamped));
  };

  // Initialize anonymous temporary guest session + heartbeat
  useEffect(() => {
    let active = true;
    initOrResumeGuestSession().then((sess) => {
      if (active) setGuestSession(sess);
    });

    const interval = window.setInterval(() => {
      void sendGuestHeartbeat().then((sess) => {
        if (active && sess) setGuestSession(sess);
      });
    }, GUEST_CONFIG.heartbeatIntervalMs);
    const cleanupDeparture = registerDepartureCleanup();

    return () => {
      active = false;
      window.clearInterval(interval);
      cleanupDeparture();
    };
  }, []);

  // Load local favourites + preserve separate Admin session only
  useEffect(() => {
    api.getFavourites().then(setFavs);

    const hydrateAdminOnly = async () => {
      const profile = await api.getUser();
      if (profile && profile.role === 'admin') {
        setUser(profile);
      } else {
        setUser(null);
      }
    };
    void hydrateAdminOnly();

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const profile = await api.getUser();
          if (profile && profile.role === 'admin') {
            setUser(profile);
            localStorage.setItem('nova.user', JSON.stringify(profile));
          } else {
            setUser(null);
          }
        } else {
          setUser(null);
          localStorage.removeItem('nova.user');
        }
      });
      return () => subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('nova.theme', theme);
  }, [theme]);

  const signInAsAdmin = async (email: string, pass: string): Promise<UserProfile> => {
    const u = api.signInWithEmail
      ? await api.signInWithEmail(email, pass)
      : await api.signIn(email.split('@')[0]);
    if (!u || u.role !== 'admin') {
      await api.signOut();
      setUser(null);
      throw new Error('Unauthorized: Only verified administrator accounts can sign in here.');
    }
    setUser(u);
    localStorage.setItem('nova.user', JSON.stringify(u));
    return u;
  };

  const signOutAdmin = async () => {
    await api.signOut();
    setUser(null);
    localStorage.removeItem('nova.user');
  };

  const toggleFav = async (id: string) => {
    const updated = await api.toggleFavourite(id);
    setFavs(updated);
  };

  const isAdmin = user?.role === 'admin';
  const guestId = guestSession?.publicDisplayId || 'NOVA-PLAYER-…';

  return (
    <AppContext.Provider
      value={{
        guestSession,
        guestId,
        user,
        isAdmin,
        favs,
        theme,
        brightness,
        isAuthModalOpen,
        setTheme: setThemeState,
        setBrightness,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInAsAdmin,
        signOutAdmin,
        toggleFav,
      }}
    >
      {children}
      <AdminAuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      {brightness !== 100 && (
        <div
          className="brightness-overlay"
          aria-hidden="true"
          style={{
            backdropFilter: `brightness(${brightness / 100})`,
            WebkitBackdropFilter: `brightness(${brightness / 100})`,
          }}
        />
      )}
    </AppContext.Provider>
  );
}
