/**
 * 認証フック
 * NextAuth useSessionをラップし、認証状態を簡単に取得
 */

import { useSession } from 'next-auth/react';

export interface User {
  id: string;
  email: string;
  name: string;
  image?: string;
}

export const useAuth = () => {
  const { data: session, status } = useSession();

  return {
    user: session?.user as User | null,
    isAuthenticated: status === 'authenticated',
    isLoading: status === 'loading',
    isGuest: status === 'unauthenticated',
  };
};
