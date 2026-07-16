import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext, useAuthState, useAuth } from '@/stores/authStore'
import { ToastProvider } from '@/components/ui/Toast'
import PWAInstallPrompt from '@/components/ui/PWAInstallPrompt'
import AppLayout from '@/components/layout/AppLayout'
import Icon from '@/components/ui/Icon'
import LoginPage from '@/pages/auth/LoginPage'
import SignupPage from '@/pages/auth/SignupPage'
import TermsPage from '@/pages/auth/TermsPage'
import FindEmailPage from '@/pages/auth/FindEmailPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import HomePage from '@/pages/home/HomePage'
import DeviceDetailPage from '@/pages/home/DeviceDetailPage'
import DevicesPage from '@/pages/devices/DevicesPage'
import RegisterDevicePage from '@/pages/devices/RegisterDevicePage'
import DeviceSettingsPage from '@/pages/devices/DeviceSettingsPage'
import AlertsPage from '@/pages/alerts/AlertsPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import NotFoundPage from '@/pages/NotFoundPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: '#1C1C1E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#22C55E',
        }}
      >
        <span style={{ display: 'flex', animation: 'nook-pulse 1.4s ease-in-out infinite' }}>
          <Icon name="leaf" size={44} strokeWidth={1.8} />
        </span>
        <style>{`@keyframes nook-pulse { 0%,100% { opacity: 0.35; transform: scale(0.94); } 50% { opacity: 1; transform: scale(1); } }`}</style>
      </div>
    )
  }
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* 가입 1단계: 약관 동의 → 2단계: /signup (약관 미동의로 직접 접근 시 /terms로 돌려보냄) */}
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/find-email" element={<FindEmailPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="home/:id" element={<DeviceDetailPage />} />
        <Route path="devices" element={<DevicesPage />} />
        <Route path="devices/register" element={<RegisterDevicePage />} />
        <Route path="devices/:id/settings" element={<DeviceSettingsPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default function App() {
  const authState = useAuthState()
  return (
    <AuthContext.Provider value={authState}>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
          <PWAInstallPrompt />
        </BrowserRouter>
      </ToastProvider>
    </AuthContext.Provider>
  )
}
