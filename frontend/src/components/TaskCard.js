import React from 'react';
import { MapPin, User, Home, Truck, Sparkles, Car, ShoppingBag, Clock } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const categoryColors = {
  home_repair: '#0F766E',
  delivery: '#EA580C',
  cleaning: '#3B82F6',
  auto_help: '#10B981',
  store_pickup: '#8B5CF6',
  hourly_jobs: '#F59E0B'
};

const TaskCard = ({ task, categories, onClick }) => {
  const IconComponent = categoryIcons[task.category] || Home;
  const color = categoryColors[task.category] || '#0F766E';
  const categoryName = categories?.[task.category]?.name || task.category;
  
  const subcategoryLabel = categories?.[task.category]?.subcategories?.find(
    s => s.value === task.subcategory
  )?.label || task.subcategory;

  const getStatusBadge = (status) => {
    const styles = {
      open: { bg: '#DBEAFE', color: '#1E40AF', text: 'Нээлттэй' },
      accepted: { bg: '#FEF3C7', color: '#92400E', text: 'Хүлээн авсан' },
      completed: { bg: '#D1FAE5', color: '#065F46', text: 'Дууссан' },
      cancelled: { bg: '#FEE2E2', color: '#991B1B', text: 'Цуцлагдсан' }
    };
    return styles[status] || styles.open;
  };

  const statusStyle = getStatusBadge(task.status);

  return (
    <div 
      className="task-card animate-fade-in" 
      onClick={onClick}
      data-testid={`task-card-${task.id}`}
    >
      {/* Header */}
      <div className="flex justify-between items-start" style={{ marginBottom: '12px' }}>
        <div className="flex items-center gap-3">
          <div style={{ 
            width: '44px', 
            height: '44px', 
            borderRadius: '12px', 
            background: `${color}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <IconComponent size={22} color={color} strokeWidth={1.5} />
          </div>
          <div>
            <h3 style={{ 
              fontSize: '16px', 
              fontWeight: '600', 
              margin: 0,
              color: 'var(--text-primary)',
              lineHeight: 1.3
            }}>
              {task.title}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {subcategoryLabel}
            </p>
          </div>
        </div>
        <span 
          style={{ 
            padding: '4px 10px', 
            borderRadius: '20px', 
            fontSize: '12px',
            fontWeight: '600',
            background: statusStyle.bg,
            color: statusStyle.color
          }}
        >
          {statusStyle.text}
        </span>
      </div>

      {/* Description */}
      <p style={{ 
        color: 'var(--text-secondary)', 
        fontSize: '14px', 
        marginBottom: '14px',
        lineHeight: 1.5,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }}>
        {task.description}
      </p>

      {/* Footer */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        paddingTop: '12px',
        borderTop: '1px solid var(--border)'
      }}>
        <span style={{ 
          padding: '4px 12px', 
          borderRadius: '20px', 
          fontSize: '13px',
          fontWeight: '600',
          background: task.is_paid ? '#D1FAE5' : '#EDE9FE',
          color: task.is_paid ? '#065F46' : '#5B21B6'
        }}>
          {task.is_paid ? `${task.price?.toLocaleString()}₮` : 'Сайн дурын'}
        </span>
        <span className="flex items-center gap-1" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          <MapPin size={14} />
          {task.location?.address || 'Улаанбаатар'}
        </span>
      </div>

      {/* Creator */}
      <div className="flex items-center gap-2" style={{ marginTop: '12px' }}>
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          background: 'var(--background-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <User size={14} color="var(--text-muted)" />
        </div>
        <span style={{ fontSize: '14px', fontWeight: '500' }}>{task.creator_name}</span>
      </div>
    </div>
  );
};

export default TaskCard;
