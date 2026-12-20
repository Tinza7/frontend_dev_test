import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './features/auth/AuthContext';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { PageListPage } from './features/pages/PageListPage';
import { EditorPage } from './features/editor/EditorPage';
import { UserManagementPage } from './features/admin/UserManagementPage';
import { PublicPage } from './features/public/PublicPage';

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/p/:slug" element={<PublicPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<PageListPage />} />
              <Route path="/pages/:pageId" element={<EditorPage />} />
              <Route path="/admin/users" element={<UserManagementPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}