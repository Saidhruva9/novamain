import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, UserProfile, UserRole } from './services';
import AuthModal from './components/auth/AuthModal';
import { supabase, isSupabaseConfigured } from './lib/supabase';

interface AppContextType {
  user: UserProfile | null;
  isAdmin: boolean;
  favs: string[];
  theme: 'dark' | 'light';
  isAuthModalOpen: boolean;
  setTheme: (t: 'dark' | 'light') => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithEmail: (e: string, p: string) => Promise<UserProfile>;
  signUpWithEmail: (e: string, p: string, u: string, r?: UserRole) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  toggleFav: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType>(null as unknown as AppContextType);

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favs, setFavs] = useState<string[]>([]);
  const [theme, setThemeState] = useState<'dark' | 'light'>(
    (localStorage.getItem('nova.theme') as 'dark' | 'light') || 'dark'
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    api.getUser().then(setUser);
    api.getFavourites().then(setFavs);

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const profile = await api.getUser();
          setUser(profile);
          if (profile) {
            localStorage.setItem('nova.user', JSON.stringify(profile));
          }
          const f = await api.getFavourites();
          setFavs(f);
        } else {
          setUser(null);
          localStorage.removeItem('nova.user');
        }
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('nova.theme', theme);
  }, [theme]);

  const signInWithEmail = async (email: string, pass: string): Promise<UserProfile> => {
    const u = api.signInWithEmail
      ? await api.signInWithEmail(email, pass)
      : await api.signIn(email.split('@')[0]);
    setUser(u);
    if (u) {
      localStorage.setItem('nova.user', JSON.stringify(u));
    }
    const updatedFavs = await api.getFavourites();
    setFavs(updatedFavs);
    return u;
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    username: string,
    role: UserRole = 'player'
  ): Promise<UserProfile> => {
    const u = api.signUpWithEmail
      ? await api.signUpWithEmail(email, pass, username, role)
      : await api.signIn(username, role);
    setUser(u);
    if (u) {
      localStorage.setItem('nova.user', JSON.stringify(u));
    }
    return u;
  };

  const signOut = async () => {
    await api.signOut();
    setUser(null);
    localStorage.removeItem('nova.user');
  };

  const toggleFav = async (id: string) => {
    const updated = await api.toggleFavourite(id);
    setFavs(updated);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AppContext.Provider
      value={{
        user,
        isAdmin,
        favs,
        theme,
        isAuthModalOpen,
        setTheme: setThemeState,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithEmail,
        signUpWithEmail,
        signOut,
        toggleFav,
      }}
    >
      {children}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </AppContext.Provider>
  );
}
