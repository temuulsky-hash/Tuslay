import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import CreateTaskPage from './pages/CreateTaskPage';
import TaskDetailPage from './pages/TaskDetailPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import NotificationsPage from './pages/NotificationsPage';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch(`${API}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        logout();
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  if (loading) {
    return (
      <div className="loading" style={{ minHeight: '100vh' }}>
        <div className="flex flex-col items-center gap-3">
          <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--primary)' }}>Tuslay24</div>
          <p>Ачааллаж байна...</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/auth" 
          element={!token ? <AuthPage onLogin={login} /> : <Navigate to="/dashboard" />} 
        />
        <Route 
          path="/dashboard" 
          element={token && user ? <DashboardPage user={user} token={token} onLogout={logout} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/create-task" 
          element={token && user ? <CreateTaskPage user={user} token={token} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/tasks/:taskId" 
          element={token && user ? <TaskDetailPage user={user} token={token} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/chat/:roomId" 
          element={token && user ? <ChatPage user={user} token={token} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/profile/:userId" 
          element={token && user ? <ProfilePage token={token} currentUser={user} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/settings" 
          element={token && user ? <SettingsPage user={user} token={token} onUserUpdate={updateUser} /> : <Navigate to="/auth" />} 
        />
        <Route 
          path="/notifications" 
          element={token && user ? <NotificationsPage user={user} token={token} /> : <Navigate to="/auth" />} 
        />
        <Route path="/" element={<Navigate to={token ? "/dashboard" : "/auth"} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
