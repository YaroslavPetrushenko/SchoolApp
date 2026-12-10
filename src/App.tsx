import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { Layout } from './components/Layout';
import { OwnerDashboard } from './pages/dashboards/OwnerDashboard';
import { DirectorDashboard } from './pages/dashboards/DirectorDashboard';
import { TeacherDashboard } from './pages/dashboards/TeacherDashboard';
import { StudentDashboard } from './pages/dashboards/StudentDashboard';
import { ParentDashboard } from './pages/dashboards/ParentDashboard';
import { AccountantDashboard } from './pages/dashboards/AccountantDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { ProfilePage } from './pages/profile/ProfilePage';
import { GradesPage } from './pages/grades/GradesPage';
import { DiaryPage } from './pages/diary/DiaryPage';
import { HomeworkPage } from './pages/homework/HomeworkPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { ChatPage } from './pages/chat/ChatPage';
import { SchedulePage } from './pages/schedule/SchedulePage';
import { ParentPaymentsPage } from './pages/payments/ParentPaymentsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid var(--border-color)',
          borderTopColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid var(--border-color)',
          borderTopColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
      </div>
    );
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

function RoleDashboard() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case 'owner':
      return <OwnerDashboard />;
    case 'director':
      return <DirectorDashboard />;
    case 'teacher':
      return <TeacherDashboard />;
    case 'student':
      return <StudentDashboard />;
    case 'parent':
      return <ParentDashboard />;
    case 'accountant':
      return <AccountantDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return <StudentDashboard />;
  }
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout>
              <RoleDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Owner routes */}
      <Route
        path="/dashboard/owner/*"
        element={
          <ProtectedRoute>
            <Layout>
              <OwnerDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Director routes */}
      <Route
        path="/dashboard/director/*"
        element={
          <ProtectedRoute>
            <Layout>
              <DirectorDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Teacher routes */}
      <Route
        path="/dashboard/teacher/*"
        element={
          <ProtectedRoute>
            <Layout>
              <TeacherDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Student routes */}
      <Route
        path="/dashboard/student/*"
        element={
          <ProtectedRoute>
            <Layout>
              <StudentDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/grades"
        element={
          <ProtectedRoute>
            <Layout>
              <GradesPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/diary"
        element={
          <ProtectedRoute>
            <Layout>
              <DiaryPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/homework"
        element={
          <ProtectedRoute>
            <Layout>
              <HomeworkPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/notifications"
        element={
          <ProtectedRoute>
            <Layout>
              <NotificationsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/schedule"
        element={
          <ProtectedRoute>
            <Layout>
              <SchedulePage />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Parent routes */}
      <Route
        path="/dashboard/parent/*"
        element={
          <ProtectedRoute>
            <Layout>
              <ParentDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/parent/payments"
        element={
          <ProtectedRoute>
            <Layout>
              <ParentPaymentsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Accountant routes */}
      <Route
        path="/dashboard/accountant/*"
        element={
          <ProtectedRoute>
            <Layout>
              <AccountantDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Admin routes */}
      <Route
        path="/dashboard/admin/*"
        element={
          <ProtectedRoute>
            <Layout>
              <AdminDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      {/* Chat routes */}
      <Route
        path="/dashboard/teacher/chat"
        element={
          <ProtectedRoute>
            <Layout>
              <ChatPage chatId="teacher-parent" />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/student/chat"
        element={
          <ProtectedRoute>
            <Layout>
              <ChatPage chatId="class-9A" />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/parent/chat"
        element={
          <ProtectedRoute>
            <Layout>
              <ChatPage chatId="teacher-parent" />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <ProfilePage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}