import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';
import { ArrowLeft, Bell, Check, CheckCheck, Home, Truck, Sparkles, Car, ShoppingBag, Clock, Trash2 } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const NotificationsPage = ({ user, token }) => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState({});

  useEffect(() => {
    fetchNotifications();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API}/categories`);
      if (response.ok) {
        setCategories(await response.json());
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`${API}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications(await response.json());
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    // Mark as read
    if (!notification.is_read) {
      try {
        await fetch(`${API}/notifications/${notification.id}/read`, {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setNotifications(prev => 
          prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n)
        );
      } catch (error) {
        console.error('Error:', error);
      }
    }
    
    // Navigate to task
    navigate(`/tasks/${notification.task_id}`);
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(`${API}/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Одоо';
    if (minutes < 60) return `${minutes} минутын өмнө`;
    if (hours < 24) return `${hours} цагийн өмнө`;
    if (days < 7) return `${days} өдрийн өмнө`;
    return date.toLocaleDateString('mn-MN');
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="app-container" style={{ maxWidth: '600px' }}>
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="btn btn-ghost btn-sm" data-testid="back-button">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: '700' }}>Мэдэгдлүүд</h1>
              {unreadCount > 0 && (
                <p style={{ fontSize: '13px', color: 'var(--primary)' }}>
                  {unreadCount} шинэ мэдэгдэл
                </p>
              )}
            </div>
          </div>
          {unreadCount > 0 && (
            <button 
              onClick={handleMarkAllRead}
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--primary)' }}
              data-testid="mark-all-read-button"
            >
              <CheckCheck size={18} />
              Бүгд уншсан
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="loading">Ачааллаж байна...</div>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Bell size={48} color="var(--text-muted)" style={{ marginBottom: '16px', opacity: 0.5 }} />
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>Мэдэгдэл байхгүй</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Таны сонгосон категоридоо шинэ зар орохоор энд мэдэгдэл ирнэ
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {notifications.map((notif) => {
            const IconComp = categoryIcons[notif.category] || Bell;
            const catColor = categories[notif.category]?.color || 'var(--primary)';
            const catName = categories[notif.category]?.name || notif.category;
            
            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className="card card-hover animate-fade-in"
                style={{
                  padding: '16px',
                  cursor: 'pointer',
                  background: notif.is_read ? 'var(--background-paper)' : 'rgba(15, 118, 110, 0.03)',
                  borderColor: notif.is_read ? 'var(--border)' : 'var(--primary)'
                }}
                data-testid={`notification-item-${notif.id}`}
              >
                <div className="flex gap-4">
                  {/* Icon */}
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: `${catColor}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <IconComp size={26} color={catColor} />
                  </div>
                  
                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="flex justify-between items-start" style={{ marginBottom: '6px' }}>
                      <h3 style={{ 
                        fontWeight: notif.is_read ? '500' : '700', 
                        fontSize: '16px',
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1
                      }}>
                        {notif.task_title}
                      </h3>
                      {!notif.is_read && (
                        <div style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: 'var(--primary)',
                          flexShrink: 0,
                          marginLeft: '8px',
                          marginTop: '6px'
                        }} />
                      )}
                    </div>
                    
                    <p style={{ 
                      fontSize: '14px', 
                      color: 'var(--text-secondary)',
                      marginBottom: '8px'
                    }}>
                      {notif.message}
                    </p>
                    
                    <div className="flex justify-between items-center">
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '600',
                        background: `${catColor}15`,
                        color: catColor
                      }}>
                        {catName}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {formatTime(notif.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Helper Info */}
      {user.helper_categories && user.helper_categories.length > 0 && (
        <div className="info-box" style={{ marginTop: '24px' }}>
          <p style={{ fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
            Мэдэгдэл авч буй категориуд:
          </p>
          <div className="flex gap-2 flex-wrap">
            {user.helper_categories.map(catKey => (
              <span 
                key={catKey}
                style={{
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: '500',
                  background: categories[catKey]?.color + '20' || 'var(--background-subtle)',
                  color: categories[catKey]?.color || 'var(--text-primary)'
                }}
              >
                {categories[catKey]?.name || catKey}
              </span>
            ))}
          </div>
          <button 
            onClick={() => navigate('/settings')}
            className="btn btn-secondary btn-sm"
            style={{ marginTop: '12px' }}
          >
            Категори өөрчлөх
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
