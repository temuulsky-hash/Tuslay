import React, { useState } from 'react';
import { API } from '../App';
import { Star, X } from 'lucide-react';

const RatingModal = ({ taskId, reviewedUserId, reviewedUserName, token, onClose }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      alert('Үнэлгээ сонгоно уу');
      return;
    }

    setLoading(true);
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

      const data = await response.json();

      if (response.ok) {
        alert(data.message || 'Үнэлгээ өгөгдлөө');
        onClose();
      } else {
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center" style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Үнэлгээ өгөх</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            <X size={20} />
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <p style={{ marginBottom: '8px', color: 'var(--text-secondary)' }}>
            <strong>{reviewedUserName}</strong> -д үнэлгээ өгнө үү
          </p>
          
          <div className="flex justify-center gap-2" style={{ marginBottom: '8px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  cursor: 'pointer',
                  padding: '4px',
                  transition: 'transform 0.1s'
                }}
                data-testid={`star-${star}`}
              >
                <Star
                  size={36}
                  fill={(hoverRating || rating) >= star ? '#F59E0B' : 'none'}
                  color={(hoverRating || rating) >= star ? '#F59E0B' : '#D1D5DB'}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            {rating === 0 ? 'Одыг дарж үнэлгээ өгнө үү' : `${rating} од`}
          </p>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
            Сэтгэгдэл (сонголттой)
          </label>
          <textarea
            className="textarea"
            placeholder="Сэтгэгдэлээ бичнэ үү..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            data-testid="review-comment"
          />
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }}>
            Болих
          </button>
          <button 
            onClick={handleSubmit} 
            className="btn btn-primary" 
            style={{ flex: 1 }} 
            disabled={loading || rating === 0}
            data-testid="submit-review-button"
          >
            {loading ? 'Илгээж байна...' : 'Илгээх'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RatingModal;
