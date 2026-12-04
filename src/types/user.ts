export type UserRole = 'player' | 'admin';

export interface UserProfile {
  id: string;
  email?: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
}
