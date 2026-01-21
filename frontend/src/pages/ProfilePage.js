import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';
import { ArrowLeft, User, Star, Phone, Calendar, Shield } from 'lucide-react';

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
      if (response.ok) setUser(await response.json());
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserReviews = async () => {
    try {
      const response = await fetch(`${API}/users/${userId}/reviews`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) setReviews(await response.json());
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        size={16} 
        fill={i < rating ? '#F59E0B' : 'none'} 
        color={i < rating ? '#F59E0B' : '#D1D5DB'} 
      />
    ));
  };

  if (loading) return <div className="loading" style={{ minHeight: '100vh' }}>Ачааллаж байна...</div>;
  if (!user) return (
    <div className="app-container">
      <div className="card text-center">
        <p>Хэрэглэгч олдсонгүй</p>
        <button onClick={() => navigate('/dashboard')} className="btn btn-primary mt-4">Буцах</button>
      </div>
    </div>
  );

  const roleLabels = {
    both: 'Helper & Seeker',
    helper: 'Helper',
    seeker: 'Seeker'
  };

  return (
    <div className="app-container" style={{ maxWidth: '600px' }}>
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '20px', fontWeight: '700' }}>Профайл</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-ghost btn-sm" data-testid="back-to-dashboard">
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>

      {/* Profile Card */}
      <div className="card animate-fade-in">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <User size={48} color="white" strokeWidth={1.5} />
          </div>
          
          <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px' }}>{user.name}</h2>
          
          <p className="flex items-center justify-center gap-2" style={{ color: 'var(--text-muted)', marginBottom: '12px' }}>
            <Phone size={16} /> {user.phone}
          </p>
          
          <span style={{
            display: 'inline-block',
            padding: '6px 16px',
            background: 'rgba(15, 118, 110, 0.1)',
            color: 'var(--primary)',
            borderRadius: '20px',
            fontSize: '14px',
            fontWeight: '600'
          }}>
            {roleLabels[user.role]}
          </span>
        </div>

        {/* Stats */}
        <div className="flex justify-center items-center gap-8" style={{ marginBottom: '24px' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '32px', fontWeight: '800', color: 'var(--primary)' }}>
              {user.rating.toFixed(1)}
            </p>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Үнэлгээ</p>
          </div>
          <div style={{ width: '1px', height: '48px', background: 'var(--border)' }} />
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '32px', fontWeight: '800', color: 'var(--primary)' }}>
              {user.total_reviews}
            </p>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Сэтгэгдэл</p>
          </div>
        </div>

        {/* Verified Badge */}
        {user.verified && (
          <div className="info-box info-box-success" style={{ textAlign: 'center', marginBottom: '20px' }}>
            <span className="flex items-center justify-center gap-2" style={{ fontWeight: '600', color: 'var(--success)' }}>
              <Shield size={18} /> Баталгаажсан хэрэглэгч
            </span>
          </div>
        )}

        {/* Member Since */}
        <div className="flex items-center justify-center gap-2" style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
          <Calendar size={16} />
          <span>
            {new Date(user.created_at).toLocaleDateString('mn-MN', { year: 'numeric', month: 'long', day: 'numeric' })} -ээс хойш гишүүн
          </span>
        </div>

        {/* Reviews */}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
          <h3 className="section-title flex items-center gap-2">
            <Star size={18} color="var(--warning)" fill="var(--warning)" />
            Үнэлгээнүүд ({reviews.length})
          </h3>

          {reviews.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
              Үнэлгээ байхгүй
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reviews.map((review) => (
                <div 
                  key={review.id} 
                  className="info-box"
                  style={{ marginBottom: 0 }}
                  data-testid={`review-${review.id}`}
                >
                  <div className="flex justify-between items-start" style={{ marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontWeight: '600', marginBottom: '4px' }}>{review.reviewer_name}</p>
                      <div className="flex gap-1">{renderStars(review.rating)}</div>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(review.created_at).toLocaleDateString('mn-MN')}
                    </p>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{review.comment}</p>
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
