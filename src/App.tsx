import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext, useAuthState, useAuth } from '@/stores/authStore'
import { ToastProvider } from '@/components/ui/Toast'
import PWAInstallPrompt from '@/components/ui/PWAInstallPrompt'
import AppLayout from '@/components/layout/AppLayout'
import LoginPage from '@/pages/auth/LoginPage'
import SignupPage from '@/pages/auth/SignupPage'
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
          fontSize: '40px',
        }}
      >
        🌱
      </div>
    )
  }
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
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
