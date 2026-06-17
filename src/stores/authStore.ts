import { useState, useEffect, createContext, useContext } from 'react'
import type { UserProfile } from '../types'
import { authApi } from '../api/auth'

interface AuthState {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, nickname?: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

// Context는 pages/App.tsx에서 Provider로 감싸 사용
export const AuthContext = createContext<AuthState | null>(null)

export function useAuthState(): AuthState {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      authApi.getMe()
        .then((res) => setUser(res.data.data!))
        .catch(() => {
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
        })
        .finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password)
    const { accessToken, refreshToken } = res.data.data!
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    const meRes = await authApi.getMe()
    setUser(meRes.data.data!)
  }

  const signup = async (email: string, password: string, nickname?: string) => {
    const res = await authApi.signup(email, password, nickname)
    const { accessToken, refreshToken } = res.data.data!
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    const meRes = await authApi.getMe()
    setUser(meRes.data.data!)
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      setUser(null)
    }
  }

  const refreshUser = async () => {
    const res = await authApi.getMe()
    setUser(res.data.data!)
  }

  return { user, isLoading, isAuthenticated: !!user, login, signup, logout, refreshUser }
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
