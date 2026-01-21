import React, { useState } from 'react';
import { API } from '../App';

const RatingModal = ({ taskId, reviewedUserId, reviewedUserName, token, onClose }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch(`${API}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          task_id: taskId,
          reviewed_user_id: reviewedUserId,
          rating,
          comment
        })
      });

      if (response.ok) {
        alert('Үнэлгээ амжилттай өгөгдлөө! Баярлалаа! 🙏');
        onClose();
      } else {
        const data = await response.json();
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div 
      style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        background: 'rgba(0,0,0,0.7)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px'
      }}
      onClick={onClose}
      data-testid="rating-modal"
    >
      <div 
        className="card" 
        style={{ maxWidth: '500px', width: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px', textAlign: 'center' }}>
          🌟 Үнэлгээ өгөх
        </h2>

        <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: '24px' }}>
          <strong>{reviewedUserName}</strong>-д үнэлгээ өгнө үү
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '12px', fontWeight: '600', textAlign: 'center' }}>
              Од сонгоно уу
            </label>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', fontSize: '40px' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    cursor: 'pointer',
                    transition: 'transform 0.2s',
                    transform: rating >= star ? 'scale(1.2)' : 'scale(1)'
                  }}
                  data-testid={`star-${star}`}
                >
                  {rating >= star ? '⭐' : '☆'}
                </button>
              ))}
            </div>
            <p style={{ textAlign: 'center', marginTop: '8px', color: '#667eea', fontWeight: '600' }}>
              {rating} од
            </p>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
              Сэтгэгдэл
            </label>
            <textarea
              className="textarea"
              placeholder="Таны сэтгэгдлийг бичнэ үү..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
              data-testid="review-comment-input"
            />
          </div>

          <div className="flex gap-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="btn btn-secondary" 
              style={{ flex: 1 }}
              disabled={submitting}
              data-testid="cancel-rating-button"
            >
              Болих
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ flex: 1 }}
              disabled={submitting}
              data-testid="submit-rating-button"
            >
              {submitting ? 'Илгээж байна...' : 'Өгөх'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RatingModal;