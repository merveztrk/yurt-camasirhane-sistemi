import React, { useState, useEffect } from 'react';
import StudentAuth from './pages/student/StudentAuth';
import StudentDashboard from './pages/student/StudentDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('beyhekim_kyk_theme') || 'pink');

  useEffect(() => {
    localStorage.setItem('beyhekim_kyk_theme', theme);
  }, [theme]);

  if (!currentUser) {
    return <StudentAuth onLoginSuccess={(userData) => setCurrentUser(userData)} />;
  }

  return (
    <StudentDashboard
      user={currentUser}
      onLogout={() => setCurrentUser(null)}
      theme={theme}
      onThemeChange={setTheme}
    />
  );
}

export default App;