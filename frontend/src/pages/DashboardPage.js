import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';
import TaskCard from '../components/TaskCard';
import { Plus, User, LogOut, Home, Truck, Sparkles, Car, ShoppingBag, Filter } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag
};

const DashboardPage = ({ user, token, onLogout }) => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState({ status: 'open', category: '', is_paid: null });
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchTasks();
    fetchCategories();
  }, [filter]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API}/categories`);
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter.status) params.append('status', filter.status);
      if (filter.category) params.append('category', filter.category);
      if (filter.is_paid !== null) params.append('is_paid', filter.is_paid);

      const response = await fetch(`${API}/tasks?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setTasks(data);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (key) => {
    const IconComponent = categoryIcons[key] || Home;
    return IconComponent;
  };

  return (
    <div className="app-container">
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="header-title">Tuslay24</h1>
            <p className="header-subtitle">Сайн байна уу, {user.name}!</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => navigate('/profile/' + user.id)} 
              className="btn btn-ghost btn-sm" 
              data-testid="profile-button"
            >
              <User size={20} />
            </button>
            <button 
              onClick={onLogout} 
              className="btn btn-ghost btn-sm" 
              data-testid="logout-button"
              style={{ color: 'var(--error)' }}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Category Grid */}
      <div style={{ marginBottom: '24px' }}>
        <h2 className="section-title">Үйлчилгээ сонгох</h2>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
          gap: '12px' 
        }}>
          {Object.entries(categories).map(([key, cat]) => {
            const IconComponent = getCategoryIcon(key);
            return (
              <div
                key={key}
                className="category-card"
                onClick={() => {
                  navigate('/create-task', { state: { selectedCategory: key } });
                }}
                data-testid={`category-card-${key}`}
                style={{ background: cat.color }}
              >
                <img 
                  src={cat.image} 
                  alt={cat.name}
                  className="category-card-image"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
                <div className="category-card-overlay" />
                <div className="category-card-content">
                  <div className="category-card-icon" style={{ background: 'rgba(255,255,255,0.2)' }}>
                    <IconComponent size={20} color="white" strokeWidth={2} />
                  </div>
                  <p className="category-card-title">{cat.name}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Create Button */}
      <button 
        onClick={() => navigate('/create-task')} 
        className="btn btn-primary" 
        style={{ width: '100%', marginBottom: '24px', height: '52px' }}
        data-testid="create-task-button"
      >
        <Plus size={20} />
        Тусламж хүсэх
      </button>

      {/* Filters Toggle */}
      <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
        <h2 className="section-title" style={{ marginBottom: 0 }}>Нээлттэй тусламжууд</h2>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`btn btn-sm ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
          data-testid="toggle-filters-button"
        >
          <Filter size={16} />
          Шүүлтүүр
        </button>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="card animate-fade-in" style={{ marginBottom: '20px', padding: '16px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Төлөв</label>
            <div className="flex gap-2 flex-wrap">
              {[
                { value: 'open', label: 'Нээлттэй' },
                { value: 'accepted', label: 'Хүлээн авсан' },
                { value: 'completed', label: 'Дууссан' },
                { value: '', label: 'Бүгд' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFilter({ ...filter, status: opt.value })}
                  className={`filter-pill ${filter.status === opt.value ? 'active' : ''}`}
                  data-testid={`filter-status-${opt.value || 'all'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Категори</label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setFilter({ ...filter, category: '' })}
                className={`filter-pill ${filter.category === '' ? 'active' : ''}`}
                data-testid="filter-category-all"
              >
                Бүгд
              </button>
              {Object.entries(categories).map(([key, cat]) => (
                <button
                  key={key}
                  onClick={() => setFilter({ ...filter, category: key })}
                  className={`filter-pill ${filter.category === key ? 'active' : ''}`}
                  data-testid={`filter-category-${key}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Төрөл</label>
            <div className="flex gap-2 flex-wrap">
              {[
                { value: null, label: 'Бүгд' },
                { value: true, label: 'Төлбөртэй' },
                { value: false, label: 'Сайн дурын' }
              ].map((opt) => (
                <button
                  key={String(opt.value)}
                  onClick={() => setFilter({ ...filter, is_paid: opt.value })}
                  className={`filter-pill ${filter.is_paid === opt.value ? 'active' : ''}`}
                  data-testid={`filter-paid-${opt.value}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tasks List */}
      {loading ? (
        <div className="loading">Ачааллаж байна...</div>
      ) : (
        <div 
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}
          data-testid="tasks-list"
        >
          {tasks.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <div className="empty-state-icon">📭</div>
              <p style={{ fontSize: '16px', marginBottom: '8px' }}>Одоогоор тусламж олдсонгүй</p>
              <p style={{ fontSize: '14px' }}>Шинэ тусламж үүсгэх эсвэл шүүлтүүрээ солино уу</p>
            </div>
          ) : (
            tasks.map(task => (
              <TaskCard 
                key={task.id} 
                task={task} 
                categories={categories}
                onClick={() => navigate(`/tasks/${task.id}`)} 
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
