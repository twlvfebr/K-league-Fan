'use client'

import { useState } from 'react'
import useAuth from '../hooks/useAuth'
import KLeagueLogo from './KLeagueLogo'
import { useRouter } from 'next/navigation'

interface LoginScreenProps {
  onNavigateToSignUp: () => void
  onLoginSuccess: (userInfo: { favoriteTeam: string }) => void
}

export default function LoginScreen({ onNavigateToSignUp, onLoginSuccess }: LoginScreenProps) {
  const router = useRouter() // 이 줄을 추가하세요!
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [remember, setRemember] = useState(true)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const result = await signIn(email, password, remember)
      
      if (result.success && result.user) {
        alert('로그인 성공! ourK1에 오신 것을 환영합니다.')
        onLoginSuccess({ favoriteTeam: result.user.preferredTeam })
        // 상위 페이지가 useAuth로 상태를 다시 평가하도록 강제 새로고침
        router.refresh()
      } else {
        alert(`로그인 실패: ${result.message || '알 수 없는 오류'}`)
      }
    } catch (error) {
      alert('로그인 중 문제가 발생했습니다.')
      console.error('로그인 오류:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-dark rounded-lg shadow-md p-6">
        <div className="text-center mb-6">
          <KLeagueLogo />
          <h1 className="text-2xl font-bold text-white mb-2">ourK1 로그인</h1>
          <p className="text-light">당신의 팀을 응원하세요</p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white mb-1">
              이메일
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
              placeholder="이메일을 입력해주세요"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-1">
              비밀번호
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
              placeholder="비밀번호를 입력해주세요"
              required
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center text-sm text-white select-none">
              <input
                type="checkbox"
                className="mr-2"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              로그인 유지
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-white py-3 px-4 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg mt-6"
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-dark text-light">또는</span>
            </div>
          </div>
          <button
            onClick={onNavigateToSignUp}
            className="mt-4 w-full bg-transparent border-2 border-white text-white py-3 px-4 rounded-md hover:bg-white hover:text-dark font-bold text-lg"
          >
            새 계정 만들기
          </button>
        </div>
        
        <div className="mt-8 p-4 bg-dark rounded-lg text-center">
          <p className="text-light text-sm leading-relaxed">
            나의 직관 일지를 담다<br />
            ourK1<br />
          </p>
        </div>
      </div>
    </div>
  )
}
