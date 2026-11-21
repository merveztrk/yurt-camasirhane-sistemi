import React, { useState } from 'react';
import StudentAuth from './pages/student/StudentAuth';
import StudentDashboard from './pages/student/StudentDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState(null);

  if (!currentUser) {
    return <StudentAuth onLoginSuccess={(userData) => setCurrentUser(userData)} />;
  }

  return (
    <StudentDashboard
      user={currentUser}
      onLogout={() => setCurrentUser(null)}
    />
  );
}

export default App;