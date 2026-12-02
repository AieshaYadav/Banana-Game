// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { useAuth } from './auth.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Game from './pages/Game.jsx';
import LandingPage from './pages/LandingPage.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';

function HomePage() {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted center">Loading your game…</p>;
  return user ? <Game /> : <LandingPage />;
}

// You must be logged in to reach these pages.
function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname, reason: 'Log in to play and save your score.' }} />;
  }
  return children;
}

function AdminOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) {
    return <Navigate to="/login?role=admin" replace state={{ from: location.pathname, reason: 'Sign in directly with your administrator credentials.' }} />;
  }
  if (user.role !== 'admin') {
    return (
      <div className="card center">
        <h2>Admin access required</h2>
        <p className="muted">Your account does not have administrator privileges.</p>
      </div>
    );
  }
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted center">Loading…</p>;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/admin" element={<AdminOnly><AdminDashboard /></AdminOnly>} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><AuthPage mode="register" /></GuestOnly>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
