import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';
import { X, Bell, Check, Home, Truck, Sparkles, Car, ShoppingBag, Clock } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const NotificationDropdown = ({ token, categories, onClose, onNotificationRead }) => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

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
        onNotificationRead();
      } catch (error) {
        console.error('Error:', error);
      }
    }
    
    // Navigate to task
    navigate(`/tasks/${notification.task_id}`);
    onClose();
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(`${API}/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      onNotificationRead();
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
    if (minutes < 60) return `${minutes} мин`;
    if (hours < 24) return `${hours} цаг`;
    return `${days} өдөр`;
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div 
      style={{
        position: 'absolute',
        top: '100%',
        right: 0,
        marginTop: '8px',
        width: '340px',
        maxHeight: '400px',
        background: 'var(--background-paper)',
        borderRadius: '16px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        border: '1px solid var(--border)',
        zIndex: 100,
        overflow: 'hidden'
      }}
      data-testid="notification-dropdown"
    >
      {/* Header */}
      <div style={{ 
        padding: '16px', 
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div className="flex items-center gap-2">
          <Bell size={18} color="var(--primary)" />
          <span style={{ fontWeight: '700', fontSize: '16px' }}>Мэдэгдлүүд</span>
          {unreadCount > 0 && (
            <span style={{
              padding: '2px 8px',
              borderRadius: '10px',
              background: 'var(--error)',
              color: 'white',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button 
              onClick={handleMarkAllRead}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              <Check size={14} style={{ marginRight: '4px' }} />
              Бүгд
            </button>
          )}
          <button 
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
          >
            <X size={18} color="var(--text-muted)" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Ачааллаж байна...
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Bell size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
            <p>Мэдэгдэл байхгүй</p>
          </div>
        ) : (
          notifications.map((notif) => {
            const IconComp = categoryIcons[notif.category] || Home;
            const catColor = categories[notif.category]?.color || 'var(--primary)';
            
            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                style={{
                  padding: '14px 16px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  background: notif.is_read ? 'transparent' : 'rgba(15, 118, 110, 0.04)',
                  transition: 'background 0.2s'
                }}
                data-testid={`notification-${notif.id}`}
              >
                <div className="flex gap-3">
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: `${catColor}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <IconComp size={20} color={catColor} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ 
                      fontWeight: notif.is_read ? '500' : '600', 
                      fontSize: '14px',
                      marginBottom: '4px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {notif.task_title}
                    </p>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {notif.message}
                    </p>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {formatTime(notif.created_at)}
                    </p>
                  </div>
                  {!notif.is_read && (
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: 'var(--primary)',
                      flexShrink: 0,
                      marginTop: '6px'
                    }} />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationDropdown;
