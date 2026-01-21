import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API } from '../App';
import { ArrowLeft, Bell, Check, Home, Truck, Sparkles, Car, ShoppingBag, Save, Clock } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const SettingsPage = ({ user, token, onUserUpdate }) => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState({});
  const [selectedCategories, setSelectedCategories] = useState(user.helper_categories || []);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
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

  const toggleCategory = (categoryKey) => {
    setSelectedCategories(prev => 
      prev.includes(categoryKey) 
        ? prev.filter(c => c !== categoryKey)
        : [...prev, categoryKey]
    );
    setSaved(false);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/auth/helper-categories`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ helper_categories: selectedCategories })
      });

      if (response.ok) {
        setSaved(true);
        if (onUserUpdate) {
          onUserUpdate({ ...user, helper_categories: selectedCategories });
        }
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ maxWidth: '600px' }}>
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '20px', fontWeight: '700' }}>Тохиргоо</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-ghost btn-sm" data-testid="back-button">
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>

      <div className="card animate-fade-in">
        {/* Section Title */}
        <div className="flex items-center gap-3" style={{ marginBottom: '20px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'rgba(15, 118, 110, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Bell size={22} color="var(--primary)" />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '2px' }}>Мэдэгдэл авах категориуд</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
              Сонгосон категоридоо шинэ зар орохоор мэдэгдэл авна
            </p>
          </div>
        </div>

        {/* Category Selection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
          {Object.entries(categories).map(([key, cat]) => {
            const IconComp = categoryIcons[key] || Home;
            const isSelected = selectedCategories.includes(key);
            
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleCategory(key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  border: `2px solid ${isSelected ? cat.color : 'var(--border)'}`,
                  borderRadius: '12px',
                  background: isSelected ? `${cat.color}08` : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
                data-testid={`settings-category-${key}`}
              >
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  background: `${cat.color}15`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <IconComp size={22} color={cat.color} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: '600', fontSize: '15px', marginBottom: '2px' }}>{cat.name}</p>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    {cat.subcategories?.length || 0} дэд ангилал
                  </p>
                </div>
                {isSelected && (
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: cat.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Check size={16} color="white" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Save Button */}
        <button 
          onClick={handleSave}
          className={`btn ${saved ? 'btn-success' : 'btn-primary'}`}
          style={{ width: '100%', height: '52px' }}
          disabled={loading}
          data-testid="save-settings-button"
        >
          {loading ? (
            'Хадгалж байна...'
          ) : saved ? (
            <><Check size={18} /> Хадгалагдлаа!</>
          ) : (
            <><Save size={18} /> Хадгалах</>
          )}
        </button>

        {selectedCategories.length === 0 && (
          <p style={{ 
            marginTop: '16px', 
            fontSize: '13px', 
            color: 'var(--warning)', 
            textAlign: 'center',
            background: 'rgba(245, 158, 11, 0.1)',
            padding: '12px',
            borderRadius: '8px'
          }}>
            ⚠️ Ямар ч категори сонгоогүй байна. Мэдэгдэл авахгүй.
          </p>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
