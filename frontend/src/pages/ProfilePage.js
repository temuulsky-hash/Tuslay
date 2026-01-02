import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';

const ProfilePage = ({ token, currentUser }) => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserProfile();
    fetchUserReviews();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      const response = await fetch(`${API}/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserReviews = async () => {
    try {
      const response = await fetch(`${API}/users/${userId}/reviews`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setReviews(data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  if (loading) {
    return <div className="loading">Ачааллаж байна...</div>;
  }

  if (!user) {
    return (
      <div className="app-container">
        <div className="card text-center">
          <p>Хэрэглэгч олдсонгүй</p>
          <button onClick={() => navigate('/dashboard')} className="btn btn-primary" style={{ marginTop: '16px' }}>
            Буцах
          </button>
        </div>
      </div>
    );
  }

  const isOwnProfile = user.id === currentUser.id;

  return (
    <div className="app-container">
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Профайл</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm" data-testid="back-to-dashboard">
            ← Буцах
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '80px', marginBottom: '16px' }}>👤</div>
          <h2 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '8px' }}>{user.name}</h2>
          <p style={{ color: '#6b7280', marginBottom: '16px' }}>{user.phone}</p>
          
          <div style={{ display: 'inline-block', padding: '8px 16px', background: '#f0f9ff', borderRadius: '20px', marginBottom: '16px' }}>
            <span style={{ fontWeight: '600', color: '#1e40af' }}>
              {user.role === 'both' ? '🤝 Helper & Seeker' :
               user.role === 'helper' ? '👨‍🔧 Helper' : '🔍 Seeker'}
            </span>
          </div>

          <div className="flex justify-center items-center gap-4" style={{ marginTop: '16px' }}>
            <div>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>{user.rating.toFixed(1)}</p>
              <p style={{ fontSize: '14px', color: '#6b7280' }}>Үнэлгээ</p>
            </div>
            <div style={{ width: '1px', height: '40px', background: '#e5e7eb' }} />
            <div>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>{user.total_reviews}</p>
              <p style={{ fontSize: '14px', color: '#6b7280' }}>Сэтгэгдэл</p>
            </div>
          </div>
        </div>

        {user.verified && (
          <div style={{ padding: '12px', background: '#d1fae5', borderRadius: '8px', textAlign: 'center', marginBottom: '20px' }}>
            <span style={{ color: '#065f46', fontWeight: '600' }}>✅ Баталгаажсан хэрэглэгч</span>
          </div>
        )}

        <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px' }}>
            🌟 Үнэлгээ ({reviews.length})
          </h3>

          {reviews.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#6b7280', padding: '20px' }}>
              Үнэлгээ байхгүй байна
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reviews.map((review) => (
                <div key={review.id} style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px' }} data-testid={`review-${review.id}`}>
                  <div className="flex justify-between items-start" style={{ marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontWeight: '600', marginBottom: '4px' }}>{review.reviewer_name}</p>
                      <p style={{ fontSize: '18px', color: '#fbbf24' }}>{renderStars(review.rating)}</p>
                    </div>
                    <p style={{ fontSize: '12px', color: '#6b7280' }}>
                      {new Date(review.created_at).toLocaleDateString('mn-MN')}
                    </p>
                  </div>
                  <p style={{ color: '#374151', lineHeight: '1.5' }}>{review.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;