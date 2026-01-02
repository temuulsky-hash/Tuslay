import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';

const CreateTaskPage = ({ user, token }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'other',
    is_paid: false,
    price: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categories = [
    { value: 'shopping', label: '🛒 Худалдаа' },
    { value: 'moving', label: '📦 Нүүлгэн шилжүүлэлт' },
    { value: 'cleaning', label: '🧹 Цэвэрлэгээ' },
    { value: 'delivery', label: '🚚 Хүргэлт' },
    { value: 'other', label: '🔧 Бусад' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Mock location - in production, get from GPS or address geocoding
      const location = {
        lat: 47.9184,
        lng: 106.9177,
        address: formData.address || 'Улаанбаатар'
      };

      const taskData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        is_paid: formData.is_paid,
        price: formData.is_paid ? parseFloat(formData.price) : null,
        location
      };

      const response = await fetch(`${API}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(taskData)
      });

      if (response.ok) {
        const task = await response.json();
        navigate(`/tasks/${task.id}`);
      } else {
        const data = await response.json();
        setError(data.detail || 'Алдаа гарлаа');
      }
    } catch (err) {
      setError('Холболтын алдаа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Тусламж хүсэх</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm" data-testid="back-button">
            ← Буцах
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Гарчиг *</label>
            <input
              type="text"
              className="input"
              placeholder="Жнь: Худалдаанаас ачаа тээвэрлэх хэрэгтэй"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              data-testid="task-title-input"
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Дэлгэрэнгүй *</label>
            <textarea
              className="textarea"
              placeholder="Тусламжийн талаар дэлгэрэнгүй бичнэ үү..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              data-testid="task-description-input"
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Категори *</label>
            <select
              className="select"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              data-testid="task-category-select"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Хаяг</label>
            <input
              type="text"
              className="input"
              placeholder="Жнь: СБД, 3-р хороо"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              data-testid="task-address-input"
            />
            <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>GPS байршил автоматаар нэмэгдэнэ</p>
          </div>

          <div style={{ marginBottom: '16px', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.is_paid}
                onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                style={{ marginRight: '8px', width: '20px', height: '20px', cursor: 'pointer' }}
                data-testid="task-is-paid-checkbox"
              />
              <span style={{ fontWeight: '600' }}>💰 Төлбөртэй тусламж</span>
            </label>

            {formData.is_paid && (
              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Үнэ (₮) *</label>
                <input
                  type="number"
                  className="input"
                  placeholder="50000"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required={formData.is_paid}
                  min="0"
                  data-testid="task-price-input"
                />
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading} data-testid="submit-task-button">
            {loading ? 'Үүсгэж байна...' : '✅ Тусламж нэмэх'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskPage;