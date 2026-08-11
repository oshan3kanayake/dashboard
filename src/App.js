import { useState, useEffect } from 'react';
import Login from './components/Login';
import EmployeePortalNew from './components/EmployeePortalNew';
import AdminPortal from './components/AdminPortal';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved user session
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
      setIsAdmin(userData.empId === 'executives22');
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, admin) => {
    setUser(userData);
    setIsAdmin(admin);
    localStorage.setItem('currentUser', JSON.stringify(userData));
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setUser(null);
    setIsAdmin(false);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '100px' }}>Loading...</div>;
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (isAdmin) {
    return <AdminPortal onLogout={handleLogout} />;
  }

  return <EmployeePortalNew user={user} onLogout={handleLogout} isAdmin={false} />;
}

export default App;