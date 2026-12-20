import React, { useState, useEffect } from 'react';
import StudentAuth from './pages/student/StudentAuth';
import StudentDashboard from './pages/student/StudentDashboard';
import AdminApp from './pages/admin/AdminApp';
import { getSavedStudentSession, clearStudentSession } from './services/studentApi';

function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [currentUser, setCurrentUser] = useState(() => getSavedStudentSession());
  const [theme, setTheme] = useState(() => localStorage.getItem('beyhekim_kyk_theme') || 'pink');

  useEffect(() => {
    localStorage.setItem('beyhekim_kyk_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (to) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
  };

  const isAdminRoute = pathname.toLowerCase().startsWith('/memur');

  if (isAdminRoute) {
    return (
      <AdminApp
        pathname={pathname}
        navigate={navigate}
        theme={theme}
        onThemeChange={setTheme}
      />
    );
  }

  if (!currentUser) {
    return (
      <StudentAuth
        onLoginSuccess={(userData) => setCurrentUser(userData)}
        onOpenAdmin={() => navigate('/Memur')}
        theme={theme}
        onThemeChange={setTheme}
      />
    );
  }

  return (
    <StudentDashboard
      user={currentUser}
      onLogout={() => {
        clearStudentSession();
        setCurrentUser(null);
      }}
      theme={theme}
      onThemeChange={setTheme}
    />
  );
}

export default App;
