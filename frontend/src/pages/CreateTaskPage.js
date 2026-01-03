import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';

const CreateTaskPage = ({ user, token }) => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState({});
  const [step, setStep] = useState(1); // 1: category selection, 2: task form
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    is_paid: false,
    price: '',
    from_address: '',
    to_address: '',
    address: '',
    urgency_type: 'urgent', // 'urgent' or 'scheduled'
    scheduled_start_time: '',
    scheduled_end_time: ''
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

  const handleCategorySelect = (categoryKey) => {
    setSelectedCategory(categoryKey);
    setSelectedSubcategory('');
  };

  const handleSubcategorySelect = (subcategoryValue) => {
    setSelectedSubcategory(subcategoryValue);
    // Move to step 2 (form) after subcategory selection
    setStep(2);
  };

  const handleBackToCategories = () => {
    setStep(1);
    setSelectedCategory('');
    setSelectedSubcategory('');
    setFormData({
      title: '',
      description: '',
      is_paid: false,
      price: '',
      from_address: '',
      to_address: '',
      address: '',
      scheduled_start_time: '',
      scheduled_end_time: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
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
        category: selectedCategory,
        subcategory: selectedSubcategory,
        is_paid: formData.is_paid,
        price: formData.is_paid ? parseFloat(formData.price) : null,
        location,
        scheduled_start_time: formData.scheduled_start_time || null,
        scheduled_end_time: formData.scheduled_end_time || null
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

  const categoryData = categories[selectedCategory];
  const subcategories = categoryData?.subcategories || [];
  const isDeliveryCategory = selectedCategory === 'delivery';
  const categoryName = categoryData?.name || '';
  const subcategoryName = subcategories.find(s => s.value === selectedSubcategory)?.label || '';

  return (
    <div className="app-container">
      {/* Header */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Тусламж хүсэх</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm" data-testid="back-button">
            ← Буцах
          </button>
        </div>
      </div>

      {/* STEP 1: Category Selection */}
      {step === 1 && (
        <div className="card" style={{ maxWidth: '900px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px', textAlign: 'center' }}>
            Үндсэн категори сонгох
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            {Object.entries(categories).map(([key, cat]) => (
              <div key={key}>
                <button
                  type="button"
                  onClick={() => handleCategorySelect(key)}
                  style={{
                    width: '100%',
                    padding: '20px',
                    border: selectedCategory === key ? '3px solid #667eea' : '2px solid #e5e7eb',
                    borderRadius: '12px',
                    background: selectedCategory === key ? '#f0f9ff' : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    textAlign: 'center'
                  }}
                  data-testid={`category-${key}`}
                >
                  <div style={{ fontSize: '48px', marginBottom: '12px' }}>{cat.icon}</div>
                  <div style={{ fontWeight: '600', fontSize: '16px', color: '#374151' }}>{cat.name}</div>
                </button>
                
                {/* Subcategories immediately under selected category */}
                {selectedCategory === key && (
                  <div style={{ marginTop: '16px', padding: '16px', background: '#f9fafb', borderRadius: '12px', border: '2px solid #667eea' }}>
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#667eea', marginBottom: '12px', textAlign: 'center' }}>
                      Дэд ангилал сонгох:
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {subcategories.map((sub) => (
                        <button
                          key={sub.value}
                          type="button"
                          onClick={() => handleSubcategorySelect(sub.value)}
                          style={{
                            padding: '12px 16px',
                            border: '2px solid #667eea',
                            borderRadius: '8px',
                            background: 'white',
                            color: '#667eea',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            textAlign: 'left',
                            fontSize: '14px',
                            fontWeight: '600'
                          }}
                          onMouseOver={(e) => {
                            e.target.style.background = '#667eea';
                            e.target.style.color = 'white';
                          }}
                          onMouseOut={(e) => {
                            e.target.style.background = 'white';
                            e.target.style.color = '#667eea';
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
      )}

      {/* STEP 2: Task Form (New Window Style) */}
      {step === 2 && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(102, 126, 234, 0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 1000,
          overflowY: 'auto'
        }}>
          <div className="card" style={{ maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto', margin: '20px' }}>
            {/* Form Header */}
            <div style={{ borderBottom: '2px solid #e5e7eb', paddingBottom: '16px', marginBottom: '20px' }}>
              <div className="flex justify-between items-center">
                <div>
                  <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
                    Ажлын даалгавар бүртгэх
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ padding: '4px 12px', background: '#f0f9ff', color: '#667eea', borderRadius: '12px', fontSize: '14px', fontWeight: '600' }}>
                      {categoryData?.icon} {categoryName}
                    </span>
                    <span style={{ color: '#9ca3af' }}>→</span>
                    <span style={{ padding: '4px 12px', background: '#f0fdf4', color: '#166534', borderRadius: '12px', fontSize: '14px', fontWeight: '600' }}>
                      {subcategoryName}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={handleBackToCategories} 
                  className="btn btn-secondary btn-sm"
                  style={{ minWidth: 'auto' }}
                >
                  ← Буцах
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Delivery addresses */}
              {isDeliveryCategory && (
                <div style={{ marginBottom: '20px', padding: '16px', background: '#f0f9ff', borderRadius: '8px' }}>
                  <p style={{ fontWeight: '600', marginBottom: '12px', color: '#1e40af', fontSize: '16px' }}>🚚 Хүргэлтийн мэдээлэл</p>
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

              {/* Schedule Time Section */}
              <div style={{ marginBottom: '20px', padding: '16px', background: '#f0fdf4', borderRadius: '8px' }}>
                <p style={{ fontWeight: '600', marginBottom: '12px', color: '#166534', fontSize: '16px' }}>
                  🕐 Хугацааны мэдээлэл
                </p>
                
                <div className="grid grid-2 gap-4" style={{ marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>
                      Эхлэх огноо ба цаг
                    </label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={formData.scheduled_start_time}
                      onChange={(e) => setFormData({ ...formData, scheduled_start_time: e.target.value })}
                      data-testid="start-time-input"
                      style={{ fontSize: '14px' }}
                    />
                  </div>
                  
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>
                      Дуусах огноо ба цаг
                    </label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={formData.scheduled_end_time}
                      onChange={(e) => setFormData({ ...formData, scheduled_end_time: e.target.value })}
                      data-testid="end-time-input"
                      style={{ fontSize: '14px' }}
                    />
                  </div>
                </div>

                {formData.scheduled_start_time && formData.scheduled_end_time && (
                  <div style={{ padding: '8px 12px', background: '#dcfce7', borderRadius: '6px' }}>
                    <p style={{ fontSize: '13px', color: '#166534' }}>
                      ⏱️ Үргэлжлэх хугацаа: {(() => {
                        const start = new Date(formData.scheduled_start_time);
                        const end = new Date(formData.scheduled_end_time);
                        const hours = ((end - start) / (1000 * 60 * 60)).toFixed(1);
                        return `${hours} цаг`;
                      })()}
                    </p>
                  </div>
                )}

                <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
                  Хугацаа зааж өгөхгүй бол ямар ч үед хийгдэнэ
                </p>
              </div>

              <div style={{ marginBottom: '20px', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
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

              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={handleBackToCategories} 
                  className="btn btn-secondary" 
                  style={{ flex: 1 }}
                  disabled={loading}
                >
                  Буцах
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ flex: 2 }} 
                  disabled={loading} 
                  data-testid="submit-task-button"
                >
                  {loading ? 'Үүсгэж байна...' : '✅ Тусламж нэмэх'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateTaskPage;
