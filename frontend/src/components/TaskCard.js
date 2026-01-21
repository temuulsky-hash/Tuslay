import React from 'react';

const TaskCard = ({ task, onClick }) => {
  const getCategoryIcon = (category) => {
    const icons = {
      immediate: '⚡',
      delivery: '🚚',
      cleaning: '🧹',
      personal: '🤝',
      repair: '🔧'
    };
    return icons[category] || '📋';
  };

  const getCategoryName = (category) => {
    const names = {
      immediate: 'Ойр зуурын',
      delivery: 'Хүргэлт',
      cleaning: 'Цэвэрлэгээ',
      personal: 'Хувийн',
      repair: 'Засвар'
    };
    return names[category] || category;
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#3b82f6',
      accepted: '#f59e0b',
      completed: '#10b981',
      cancelled: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  return (
    <div 
      className="card" 
      onClick={onClick} 
      style={{ cursor: 'pointer', transition: 'all 0.3s ease' }}
      data-testid={`task-card-${task.id}`}
    >
      <div className="flex justify-between items-start" style={{ marginBottom: '12px' }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: '24px' }}>{getCategoryIcon(task.category)}</span>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>{task.title}</h3>
            <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '2px' }}>{getCategoryName(task.category)}</p>
          </div>
        </div>
        <span 
          className={`badge badge-${task.status}`}
          style={{ backgroundColor: getStatusColor(task.status), color: 'white' }}
        >
          {task.status === 'open' ? 'Нээлттэй' :
           task.status === 'accepted' ? 'Хүлээсэн' :
           task.status === 'completed' ? 'Дууссан' : 'Цуцлагдсан'}
        </span>
      </div>

      <p style={{ 
        color: '#6b7280', 
        fontSize: '14px', 
        marginBottom: '12px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical'
      }}>
        {task.description}
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
        <span className={`badge ${task.is_paid ? 'badge-paid' : 'badge-volunteer'}`}>
          {task.is_paid ? `💰 ${task.price?.toLocaleString()} ₮` : '❤️ Сайн дурын'}
        </span>
        <span style={{ fontSize: '12px', color: '#9ca3af' }}>
          📍 {task.location?.address || 'Улаанбаатар'}
        </span>
      </div>

      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: '16px' }}>👤</span>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>{task.creator_name}</span>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;