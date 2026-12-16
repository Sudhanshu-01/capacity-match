import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ManufacturerDashboard from './pages/ManufacturerDashboard.jsx';
import BusinessDashboard from './pages/BusinessDashboard.jsx';

function Shell({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="font-display text-xl font-extrabold tracking-tight">CapacityMatch</Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-steel sm:inline">{user.company} · {user.role === 'manufacturer' ? 'Manufacturer' : 'Business'}</span>
            <button onClick={logout} className="font-semibold text-cobalt hover:underline">Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}

function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-steel">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return <Shell>{children}</Shell>;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-steel">Loading…</p>;
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/manufacturer" element={<RequireRole role="manufacturer"><ManufacturerDashboard /></RequireRole>} />
      <Route path="/business" element={<RequireRole role="business"><BusinessDashboard /></RequireRole>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
