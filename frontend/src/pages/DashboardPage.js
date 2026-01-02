import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';
import TaskCard from '../components/TaskCard';

const DashboardPage = ({ user, token, onLogout }) => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState({ status: 'open', category: '', is_paid: null });
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list' or 'map'
  const [categories, setCategories] = useState({});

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

  const categories = [
    { value: '', label: 'Бүгд' },
    { value: 'shopping', label: '🛒 Худалдаа' },
    { value: 'moving', label: '📦 Нүүлгэн шилжүүлэлт' },
    { value: 'cleaning', label: '🧹 Цэвэрлэгээ' },
    { value: 'delivery', label: '🚚 Хүргэлт' },
    { value: 'other', label: '🔧 Бусад' }
  ];

  return (
    <div className="app-container">
      {/* Header */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center">
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Tuslay</h1>
            <p style={{ color: '#6b7280' }}>Сайн байна уу, {user.name}!</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/profile/' + user.id)} className="btn btn-secondary btn-sm" data-testid="profile-button">
              👤 Профайл
            </button>
            <button onClick={onLogout} className="btn btn-danger btn-sm" data-testid="logout-button">
              Гарах
            </button>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-2" style={{ marginBottom: '20px' }}>
        <button onClick={() => navigate('/create-task')} className="btn btn-primary" style={{ width: '100%' }} data-testid="create-task-button">
          ➕ Тусламж хүсэх
        </button>
        <button onClick={() => setView(view === 'list' ? 'map' : 'list')} className="btn btn-secondary" style={{ width: '100%' }} data-testid="toggle-view-button">
          {view === 'list' ? '🗺️ Газрын зураг' : '📋 Жагсаалт'}
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 style={{ marginBottom: '12px', fontWeight: '600' }}>Шүүлтүүр</h3>
        <div className="grid grid-2 gap-4">
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>Төлөв</label>
            <select className="select" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} data-testid="filter-status">
              <option value="open">Нээлттэй</option>
              <option value="accepted">Хүлээн авсан</option>
              <option value="completed">Дууссан</option>
              <option value="">Бүгд</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>Категори</label>
            <select className="select" value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })} data-testid="filter-category">
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ marginTop: '12px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>Төрөл</label>
          <div className="flex gap-2">
            <button onClick={() => setFilter({ ...filter, is_paid: null })} className={`btn btn-sm ${filter.is_paid === null ? 'btn-primary' : 'btn-secondary'}`} data-testid="filter-all">
              Бүгд
            </button>
            <button onClick={() => setFilter({ ...filter, is_paid: true })} className={`btn btn-sm ${filter.is_paid === true ? 'btn-primary' : 'btn-secondary'}`} data-testid="filter-paid">
              💰 Төлбөртэй
            </button>
            <button onClick={() => setFilter({ ...filter, is_paid: false })} className={`btn btn-sm ${filter.is_paid === false ? 'btn-primary' : 'btn-secondary'}`} data-testid="filter-volunteer">
              ❤️ Сайн дурын
            </button>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      {loading ? (
        <div className="loading">Ачааллаж байна...</div>
      ) : view === 'list' ? (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }} data-testid="tasks-list">
          {tasks.length === 0 ? (
            <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#6b7280' }}>
              <p>Одоогоор тусламж олдсонгүй 😔</p>
            </div>
          ) : (
            tasks.map(task => (
              <TaskCard key={task.id} task={task} onClick={() => navigate(`/tasks/${task.id}`)} />
            ))
          )}
        </div>
      ) : (
        <div className="card" style={{ minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }} data-testid="map-view">
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>🗺️</div>
          <h3 style={{ marginBottom: '8px' }}>Газрын зураг (Mock)</h3>
          <p style={{ color: '#6b7280', textAlign: 'center' }}>Google Maps API key нэмсний дараа энд байршлын зураг харагдана</p>
          <div style={{ marginTop: '20px', padding: '12px 24px', background: '#f3f4f6', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px' }}>{tasks.length} тусламж олдлоо</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;