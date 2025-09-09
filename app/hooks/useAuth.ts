'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  preferredTeam: string;
}

export default function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // 사용자 정보 가져오기
  const fetchUser = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/me`, {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('사용자 정보 불러오기 실패:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  // 초기 로드 시 사용자 정보 확인
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // 로그인
  const signIn = async (email: string, password: string, remember: boolean = false) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember }),
        credentials: 'include',
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setUser(data.user);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message || '로그인에 실패했습니다.' };
      }
    } catch (error) {
      console.error('로그인 중 오류:', error);
      return { success: false, message: '서버 연결에 실패했습니다.' };
    } finally {
      setLoading(false);
    }
  };

  // 회원가입
  const signUp = async (name: string, email: string, password: string, preferredTeam: string) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, preferredTeam }),
        credentials: 'include',
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setUser(data.user);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message || '회원가입에 실패했습니다.' };
      }
    } catch (error) {
      console.error('회원가입 중 오류:', error);
      return { success: false, message: '서버 연결에 실패했습니다.' };
    } finally {
      setLoading(false);
    }
  };

  // 로그아웃
  const signOut = async () => {
    try {
      setLoading(true);
      await fetch(`${API_URL}/logout`, { 
        method: 'POST',
        credentials: 'include',
      });
      setUser(null);
      router.push('/');
    } catch (error) {
      console.error('로그아웃 중 오류:', error);
    } finally {
      setLoading(false);
    }
  };

  return { 
    user, 
    loading, 
    isAuthenticated: !!user,
    signIn, 
    signUp, 
    signOut,
    refreshUser: fetchUser
  };
}