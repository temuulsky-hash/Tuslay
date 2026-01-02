import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';

const CreateTaskPage = ({ user, token }) => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState({});
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    subcategory: '',
    is_paid: false,
    price: '',
    from_address: '',
    to_address: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Location data
      const location = {
        lat: 47.9184,
        lng: 106.9177,
        address: formData.address || 'Улаанбаатар',
        from_address: formData.from_address || null,
        to_address: formData.to_address || null
      };

      const taskData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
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

  const selectedCategory = categories[formData.category];
  const subcategories = selectedCategory?.subcategories || [];
  const isDeliveryCategory = formData.category === 'delivery';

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

      <div className="card" style={{ maxWidth: '700px', margin: '0 auto' }}>
        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '12px', fontWeight: '600', fontSize: '16px' }}>Үндсэн категори сонгох *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              {Object.entries(categories).map(([key, cat]) => (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, category: key, subcategory: '' })}
                    style={{
                      width: '100%',
                      padding: '16px',
                      border: formData.category === key ? '3px solid #667eea' : '2px solid #e5e7eb',
                      borderRadius: '12px',
                      background: formData.category === key ? '#f0f9ff' : 'white',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      textAlign: 'center'
                    }}
                    data-testid={`category-${key}`}
                  >
                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>{cat.icon}</div>
                    <div style={{ fontWeight: '600', fontSize: '14px', color: '#374151' }}>{cat.name}</div>
                  </button>
                  
                  {/* Subcategories immediately under selected category */}
                  {formData.category === key && (
                    <div style={{ marginTop: '12px', padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                      <p style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', marginBottom: '8px' }}>Дэд ангилал:</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {subcategories.map((sub) => (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => setFormData({ ...formData, subcategory: sub.value })}
                            style={{
                              padding: '8px 12px',
                              border: formData.subcategory === sub.value ? '2px solid #667eea' : '1px solid #d1d5db',
                              borderRadius: '6px',
                              background: formData.subcategory === sub.value ? '#667eea' : 'white',
                              color: formData.subcategory === sub.value ? 'white' : '#374151',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              textAlign: 'left',
                              fontSize: '13px',
                              fontWeight: formData.subcategory === sub.value ? '600' : '500'
                            }}
                            data-testid={`subcategory-${sub.value}`}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {formData.subcategory && (
            <>
              {/* Delivery category - From/To addresses */}
              {isDeliveryCategory && (
                <div style={{ marginBottom: '16px', padding: '16px', background: '#f0f9ff', borderRadius: '8px' }}>
                  <p style={{ fontWeight: '600', marginBottom: '12px', color: '#1e40af' }}>🚚 Хүргэлтийн мэдээлэл</p>
                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Хаанаас авах *</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Жнь: Барс маркет, СБД"
                      value={formData.from_address}
                      onChange={(e) => setFormData({ ...formData, from_address: e.target.value })}
                      required
                      data-testid="from-address-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Хаашаа хүргэх *</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Жнь: Баянзүрх дүүрэг, 3-р хороо"
                      value={formData.to_address}
                      onChange={(e) => setFormData({ ...formData, to_address: e.target.value })}
                      required
                      data-testid="to-address-input"
                    />
                  </div>
                </div>
              )}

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
                  style={{ minHeight: '120px' }}
                  data-testid="task-description-input"
                />
              </div>

              {!isDeliveryCategory && (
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
              )}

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
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default CreateTaskPage;
