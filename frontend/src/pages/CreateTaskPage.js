import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API } from '../App';
import { ArrowLeft, Check, Home, Truck, Sparkles, Car, ShoppingBag, Clock, MapPin, Banknote } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const CreateTaskPage = ({ user, token }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState({});
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState(location.state?.selectedCategory || '');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [formData, setFormData] = useState({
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (location.state?.selectedCategory && Object.keys(categories).length > 0) {
      setSelectedCategory(location.state.selectedCategory);
    }
  }, [categories, location.state]);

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
    setStep(2);
  };

  const handleBackToCategories = () => {
    setStep(1);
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
  const CategoryIcon = categoryIcons[selectedCategory] || Home;

  return (
    <div className="app-container" style={{ maxWidth: '800px' }}>
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '22px', fontWeight: '700' }}>Тусламж хүсэх</h1>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="btn btn-ghost btn-sm" 
            data-testid="back-button"
          >
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-6">
        <div style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: 'var(--primary)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: '600',
          fontSize: '14px'
        }}>
          {step > 1 ? <Check size={16} /> : '1'}
        </div>
        <div style={{ flex: 1, height: '2px', background: step > 1 ? 'var(--primary)' : 'var(--border)' }} />
        <div style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: step === 2 ? 'var(--primary)' : 'var(--border)',
          color: step === 2 ? 'white' : 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: '600',
          fontSize: '14px'
        }}>
          2
        </div>
      </div>

      {/* STEP 1: Category Selection */}
      {step === 1 && (
        <div className="animate-fade-in">
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
            Категори сонгох
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(categories).map(([key, cat]) => {
              const IconComp = categoryIcons[key] || Home;
              const isSelected = selectedCategory === key;
              
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => handleCategorySelect(key)}
                    className="card"
                    style={{
                      width: '100%',
                      padding: '16px',
                      border: isSelected ? `2px solid ${cat.color}` : '2px solid var(--border)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      background: isSelected ? `${cat.color}08` : 'var(--background-paper)'
                    }}
                    data-testid={`category-${key}`}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: `${cat.color}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <IconComp size={24} color={cat.color} strokeWidth={1.5} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: '600', fontSize: '16px', color: 'var(--text-primary)' }}>{cat.name}</p>
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {cat.subcategories?.length || 0} дэд ангилал
                      </p>
                    </div>
                  </button>
                  
                  {/* Subcategories */}
                  {isSelected && (
                    <div style={{ 
                      marginTop: '12px', 
                      marginLeft: '24px',
                      paddingLeft: '24px',
                      borderLeft: `2px solid ${cat.color}`
                    }}>
                      <p style={{ fontSize: '13px', fontWeight: '600', color: cat.color, marginBottom: '10px' }}>
                        Дэд ангилал сонгох:
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {subcategories.map((sub) => (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => handleSubcategorySelect(sub.value)}
                            className="btn btn-secondary"
                            style={{
                              justifyContent: 'flex-start',
                              borderColor: cat.color,
                              color: cat.color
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
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 2: Task Form */}
      {step === 2 && (
        <div className="animate-fade-in">
          {/* Selected Category Info */}
          <div className="info-box info-box-primary" style={{ marginBottom: '20px' }}>
            <div className="flex items-center gap-3">
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <CategoryIcon size={20} color="white" />
              </div>
              <div>
                <p style={{ fontWeight: '600', color: 'var(--primary)' }}>{categoryName}</p>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{subcategoryName}</p>
              </div>
              <button 
                onClick={handleBackToCategories}
                className="btn btn-ghost btn-sm"
                style={{ marginLeft: 'auto' }}
              >
                Өөрчлөх
              </button>
            </div>
          </div>

          {error && (
            <div className="info-box" style={{ 
              background: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: 'var(--error)',
              marginBottom: '20px'
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Delivery addresses */}
            {isDeliveryCategory && (
              <div className="info-box" style={{ marginBottom: '20px', background: 'rgba(234, 88, 12, 0.05)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <Truck size={18} color="var(--secondary)" />
                  <span style={{ fontWeight: '600', color: 'var(--secondary)' }}>Хүргэлтийн мэдээлэл</span>
                </div>
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                    Хаанаас авах
                  </label>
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
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                    Хаашаа хүргэх
                  </label>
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

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                Гарчиг
              </label>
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

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                Дэлгэрэнгүй
              </label>
              <textarea
                className="textarea"
                placeholder="Тусламжийн талаар дэлгэрэнгүй бичнэ үү..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                data-testid="task-description-input"
              />
            </div>

            {!isDeliveryCategory && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                  <MapPin size={16} />
                  Хаяг
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Жнь: СБД, 3-р хороо"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  data-testid="task-address-input"
                />
              </div>
            )}

            {/* Schedule */}
            <div className="info-box" style={{ marginBottom: '20px' }}>
              <div className="flex items-center gap-2 mb-3">
                <Clock size={18} color="var(--primary)" />
                <span style={{ fontWeight: '600', color: 'var(--primary)' }}>Хугацаа (сонголттой)</span>
              </div>
              <div className="grid grid-2" style={{ gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>
                    Эхлэх
                  </label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={formData.scheduled_start_time}
                    onChange={(e) => setFormData({ ...formData, scheduled_start_time: e.target.value })}
                    data-testid="start-time-input"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>
                    Дуусах
                  </label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={formData.scheduled_end_time}
                    onChange={(e) => setFormData({ ...formData, scheduled_end_time: e.target.value })}
                    data-testid="end-time-input"
                  />
                </div>
              </div>
            </div>

            {/* Payment */}
            <div className="card" style={{ marginBottom: '24px', padding: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formData.is_paid}
                  onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                  style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }}
                  data-testid="task-is-paid-checkbox"
                />
                <div className="flex items-center gap-2">
                  <Banknote size={18} color="var(--success)" />
                  <span style={{ fontWeight: '600' }}>Төлбөртэй тусламж</span>
                </div>
              </label>

              {formData.is_paid && (
                <div style={{ marginTop: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                    Үнэ (₮)
                  </label>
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

            <div className="flex gap-3">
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
                {loading ? 'Үүсгэж байна...' : 'Тусламж нэмэх'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CreateTaskPage;
