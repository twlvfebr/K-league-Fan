'use client'

import { useEffect, useState } from 'react'
import useAuth from './hooks/useAuth'
import LoginScreen from './components/LoginScreen'
import SignUpScreen from './components/SignUpScreen'
import HomeScreen from './components/HomeScreen'

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<'login' | 'signup' | 'home'>('login')
  const { user, loading } = useAuth()
  const [localUser, setLocalUser] = useState<{ favoriteTeam: string } | null>(null)

  // useAuth의 사용자 정보가 생기면 로컬 상태에도 반영하여 홈으로 전환
  useEffect(() => {
    if (user) {
      setLocalUser({ favoriteTeam: user.preferredTeam })
      setCurrentScreen('home')
    } else {
      // 로그아웃 되면 로그인 화면으로 복귀
      setLocalUser(null)
      setCurrentScreen('login')
    }
  }, [user])

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {loading ? null : currentScreen === 'home' && localUser ? (
        <HomeScreen
          favoriteTeam={localUser.favoriteTeam}
          onLogout={() => {
            setLocalUser(null)
            setCurrentScreen('login')
          }}
        />
      ) : currentScreen === 'login' ? (
        <LoginScreen
          onNavigateToSignUp={() => setCurrentScreen('signup')}
          onLoginSuccess={(info) => {
            setLocalUser(info)
            setCurrentScreen('home')
          }}
        />
      ) : (
        <SignUpScreen onNavigateToLogin={() => setCurrentScreen('login')} />
      )}
    </main>
  )
}
