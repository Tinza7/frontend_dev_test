import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { canManageUsers } from './lib/permissions';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';

const queryClient = new QueryClient();

// หน้าชั่วคราว จะถูกแทนด้วยหน้ารายการ Page ในขั้นที่ 3
function HomePlaceholder() {
  const { user, logout } = useAuth();
  return (
    <main style={{ padding: '2rem' }}>
      <h1>Block Pages</h1>
      <p>สวัสดี {user?.username} ({user?.role})</p>
      {canManageUsers(user) && <Link to="/admin/users">จัดการผู้ใช้</Link>}
      <p><button onClick={logout}>ออกจากระบบ</button></p>
    </main>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<HomePlaceholder />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}