export type UserRole = 'boss' | 'employee';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  phone?: string;
  unreadNotifications?: number;
  createdAt: number; // Unix timestamp ms
}
