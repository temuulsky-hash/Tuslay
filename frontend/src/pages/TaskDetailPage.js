import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';
import RatingModal from '../components/RatingModal';

const TaskDetailPage = ({ user, token }) => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showPaymentRequestModal, setShowPaymentRequestModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [paymentRequestData, setPaymentRequestData] = useState({ amount: '', reason: '' });
  const [tipAmount, setTipAmount] = useState('');

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  const fetchTask = async () => {
    try {
      const response = await fetch(`${API}/tasks/${taskId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setTask(data);
      }
    } catch (error) {
      console.error('Error fetching task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptTask = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/accept`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchTask();
      } else {
        const data = await response.json();
        alert(data.detail);
      }
    } catch (error) {
      alert('Алдаа гарлаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteTask = async () => {
    if (!window.confirm('Та энэ task дууссан гэж баталгаажуулах уу?')) return;
    
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/complete`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchTask();
        // Don't show rating modal yet - wait for payment confirmation
        if (!task.is_paid) {
          setShowRatingModal(true);
        }
      }
    } catch (error) {
      alert('Алдаа гарлаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkPaid = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/mark-paid`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        alert('✅ Төлбөр баталгаажлаа! Helper төлбөр хүлээн авснаа баталгаажуулах хэрэгтэй.');
        fetchTask();
      } else {
        const data = await response.json();
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/confirm-payment`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        alert('✅ Төлбөр хүлээн авсныг баталгаажууллаа!');
        fetchTask();
        setShowRatingModal(true);
      } else {
        const data = await response.json();
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestAdditionalPayment = async () => {
    if (!paymentRequestData.amount || !paymentRequestData.reason) {
      alert('Дүн болон шалтгааныг бөглөнө үү');
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/request-additional-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(paymentRequestData.amount),
          reason: paymentRequestData.reason
        })
      });

      if (response.ok) {
        alert('✅ Нэмэлт хөлсний хүсэлт илгээгдлээ!');
        setShowPaymentRequestModal(false);
        setPaymentRequestData({ amount: '', reason: '' });
        fetchTask();
      } else {
        const data = await response.json();
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprovePaymentRequest = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/approve-payment-request`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message);
        fetchTask();
      } else {
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPaymentRequest = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/reject-payment-request`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message);
        fetchTask();
      } else {
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddTip = async () => {
    if (!tipAmount) {
      alert('Типийн дүнг оруулна уу');
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/add-tip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: parseFloat(tipAmount) })
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message);
        setShowTipModal(false);
        setTipAmount('');
        fetchTask();
      } else {
        alert(data.detail || 'Алдаа гарлаа');
      }
    } catch (error) {
      alert('Холболтын алдаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelTask = async () => {
    if (!window.confirm('Та уус тусламжийг цуцлах уу?')) return;

    setActionLoading(true);
    try {
      const response = await fetch(`${API}/tasks/${taskId}/cancel`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchTask();
      }
    } catch (error) {
      alert('Алдаа гарлаа');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenChat = async () => {
    try {
      const response = await fetch(`${API}/tasks/${taskId}/chat-room`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        navigate(`/chat/${data.room_id}`);
      }
    } catch (error) {
      alert('Чат нээх алдаа');
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      immediate: '⚡',
      delivery: '🚚',
      cleaning: '🧹',
      personal: '🤝',
      repair: '🔧'
    };
    return icons[category] || '📋';
  };

  const getCategoryName = (category) => {
    const names = {
      immediate: 'Ойр зуурын даалгавар',
      delivery: 'Хүргэлт, зөөвөрлөлт',
      cleaning: 'Гэр ахуйн цэвэрлэгээ',
      personal: 'Хувийн тусламж',
      repair: 'Засвар үйлчилгээ'
    };
    return names[category] || category;
  };

  if (loading) {
    return <div className="loading">Ачааллаж байна...</div>;
  }

  if (!task) {
    return (
      <div className="app-container">
        <div className="card text-center">
          <p>Тусламж олдсонгүй</p>
          <button onClick={() => navigate('/dashboard')} className="btn btn-primary" style={{ marginTop: '16px' }}>
            Буцах
          </button>
        </div>
      </div>
    );
  }

  const isCreator = task.creator_id === user.id;
  const isHelper = task.helper_id === user.id;
  const canAccept = task.status === 'open' && !isCreator;
  const canComplete = (task.status === 'accepted' || task.status === 'in_progress') && (isCreator || isHelper);
  const canCancel = task.status === 'open' && isCreator;
  const canChat = (task.status === 'accepted' || task.status === 'in_progress' || task.status === 'completed') && (isCreator || isHelper);
  const canMarkPaid = task.status === 'completed' && isCreator && task.is_paid && task.payment_status === 'pending';
  const canConfirmPayment = task.status === 'completed' && isHelper && task.is_paid && task.payment_status === 'paid';
  const canRate = task.status === 'completed' && (!task.is_paid || task.payment_status === 'confirmed');
  const canRequestPayment = (task.status === 'accepted' || task.status === 'in_progress') && isHelper && task.is_paid && !task.payment_request;
  const canAddTip = task.status === 'completed' && isCreator && task.is_paid;

  return (
    <div className="app-container">
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Тусламжийн дэлгэрэнгүй</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm" data-testid="back-to-dashboard-button">
            ← Буцах
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div className="flex justify-between items-center" style={{ marginBottom: '20px' }}>
          <div>
            <div className="flex items-center gap-2" style={{ marginBottom: '8px' }}>
              <span style={{ fontSize: '32px' }}>{getCategoryIcon(task.category)}</span>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{task.title}</h2>
                <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>{getCategoryName(task.category)}</p>
              </div>
            </div>
          </div>
          <div>
            <span className={`badge badge-${task.status}`} data-testid="task-status-badge">
              {task.status === 'open' ? 'Нээлттэй' :
               task.status === 'accepted' ? 'Хүлээн авсан' :
               task.status === 'completed' ? 'Дууссан' : 'Цуцлагдсан'}
            </span>
          </div>
        </div>

        <div style={{ marginBottom: '20px', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
          <p style={{ fontSize: '16px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{task.description}</p>
        </div>

        <div className="grid grid-2 gap-4" style={{ marginBottom: '20px' }}>
          <div>
            <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>Төрөл</p>
            <span className={`badge ${task.is_paid ? 'badge-paid' : 'badge-volunteer'}`} data-testid="task-payment-type">
              {task.is_paid ? `💰 ${task.price?.toLocaleString()} ₮` : '❤️ Сайн дурын'}
            </span>
          </div>
          <div>
            <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>Байршил</p>
            <p style={{ fontWeight: '600' }}>📍 {task.location?.address || 'Улаанбаатар'}</p>
          </div>
        </div>

        {/* Delivery addresses */}
        {task.location?.from_address && task.location?.to_address && (
          <div style={{ marginBottom: '20px', padding: '16px', background: '#f0f9ff', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: '#1e40af', fontWeight: '600', marginBottom: '12px' }}>🚚 Хүргэлтийн мэдээлэл</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Хаанаас</p>
                <p style={{ fontWeight: '600', color: '#1e40af' }}>📍 {task.location.from_address}</p>
              </div>
              <div style={{ fontSize: '20px', color: '#667eea' }}>→</div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Хаашаа</p>
                <p style={{ fontWeight: '600', color: '#1e40af' }}>📍 {task.location.to_address}</p>
              </div>
            </div>
          </div>
        )}

        {/* Schedule Time */}
        {(task.scheduled_start_time || task.scheduled_end_time) && (
          <div style={{ marginBottom: '20px', padding: '16px', background: '#f0fdf4', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: '#166534', fontWeight: '600', marginBottom: '12px' }}>🕐 Хугацааны мэдээлэл</p>
            <div style={{ display: 'grid', gridTemplateColumns: task.scheduled_start_time && task.scheduled_end_time ? '1fr auto 1fr' : '1fr', gap: '12px', alignItems: 'center' }}>
              {task.scheduled_start_time && (
                <div>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Эхлэх</p>
                  <p style={{ fontWeight: '600', color: '#166534' }}>
                    📅 {new Date(task.scheduled_start_time).toLocaleDateString('mn-MN', { 
                      year: 'numeric', month: 'long', day: 'numeric' 
                    })}
                  </p>
                  <p style={{ fontSize: '14px', color: '#166534', marginTop: '2px' }}>
                    🕐 {new Date(task.scheduled_start_time).toLocaleTimeString('mn-MN', { 
                      hour: '2-digit', minute: '2-digit' 
                    })}
                  </p>
                </div>
              )}
              
              {task.scheduled_start_time && task.scheduled_end_time && (
                <div style={{ fontSize: '20px', color: '#16a34a' }}>→</div>
              )}
              
              {task.scheduled_end_time && (
                <div>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Дуусах</p>
                  <p style={{ fontWeight: '600', color: '#166534' }}>
                    📅 {new Date(task.scheduled_end_time).toLocaleDateString('mn-MN', { 
                      year: 'numeric', month: 'long', day: 'numeric' 
                    })}
                  </p>
                  <p style={{ fontSize: '14px', color: '#166534', marginTop: '2px' }}>
                    🕐 {new Date(task.scheduled_end_time).toLocaleTimeString('mn-MN', { 
                      hour: '2-digit', minute: '2-digit' 
                    })}
                  </p>
                </div>
              )}
            </div>
            
            {task.duration_hours && (
              <div style={{ marginTop: '12px', padding: '8px 12px', background: '#dcfce7', borderRadius: '6px' }}>
                <p style={{ fontSize: '13px', color: '#166534' }}>
                  ⏱️ Үргэлжлэх хугацаа: {task.duration_hours.toFixed(1)} цаг
                </p>
              </div>
            )}
          </div>
        )}

        <div style={{ marginBottom: '20px', padding: '16px', background: '#f0f9ff', borderRadius: '8px' }}>
          <p style={{ fontSize: '14px', color: '#1e40af', fontWeight: '600', marginBottom: '8px' }}>Үүсгэгч</p>
          <div className="flex items-center gap-2">
            <span style={{ fontSize: '24px' }}>👤</span>
            <div>
              <p style={{ fontWeight: '600' }}>{task.creator_name}</p>
              {(task.status !== 'open' || isCreator) ? (
                <p style={{ fontSize: '14px', color: '#6b7280' }}>{task.creator_phone}</p>
              ) : (
                <p style={{ fontSize: '14px', color: '#9ca3af', fontStyle: 'italic' }}>
                  {task.creator_phone === '***-****' ? '🔒 Тусламж авсны дараа харагдана' : task.creator_phone}
                </p>
              )}
            </div>
          </div>
        </div>

        {task.helper_name && (
          <div style={{ marginBottom: '20px', padding: '16px', background: '#f0fdf4', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: '#166534', fontWeight: '600', marginBottom: '8px' }}>Helper</p>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '24px' }}>👨‍🔧</span>
              <div>
                <p style={{ fontWeight: '600' }}>{task.helper_name}</p>
              </div>
            </div>
          </div>
        )}

        {task.is_paid && task.payment_request && (
          <div style={{ marginBottom: '20px', padding: '16px', background: task.payment_request.status === 'approved' ? '#d1fae5' : task.payment_request.status === 'rejected' ? '#fee2e2' : '#fef3c7', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: task.payment_request.status === 'approved' ? '#065f46' : task.payment_request.status === 'rejected' ? '#991b1b' : '#92400e', fontWeight: '600', marginBottom: '8px' }}>
              💰 Нэмэлт хөлсний хүсэлт
            </p>
            
            <div style={{ marginBottom: '12px' }}>
              <p style={{ fontSize: '14px', fontWeight: '600' }}>Дүн: +{task.payment_request.amount?.toLocaleString()} ₮</p>
              <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>Шалтгаан: {task.payment_request.reason}</p>
            </div>
            
            {task.payment_request.status === 'pending' && isCreator && (
              <div className="flex gap-2" style={{ marginTop: '12px' }}>
                <button onClick={handleApprovePaymentRequest} className="btn btn-success btn-sm" disabled={actionLoading}>
                  ✅ Зөвшөөрөх
                </button>
                <button onClick={handleRejectPaymentRequest} className="btn btn-danger btn-sm" disabled={actionLoading}>
                  ❌ Татгалзах
                </button>
              </div>
            )}
            
            {task.payment_request.status === 'pending' && isHelper && (
              <p style={{ fontSize: '12px', color: '#92400e', marginTop: '8px' }}>
                Creator шийдвэр гаргахыг хүлээж байна...
              </p>
            )}
            
            {task.payment_request.status === 'approved' && (
              <p style={{ fontSize: '12px', color: '#065f46', marginTop: '8px' }}>
                ✅ Батлагдсан. Нийт үнэ: {task.price?.toLocaleString()} ₮
              </p>
            )}
            
            {task.payment_request.status === 'rejected' && (
              <p style={{ fontSize: '12px', color: '#991b1b', marginTop: '8px' }}>
                ❌ Татгалзагдсан. Task үргэлжилнэ.
              </p>
            )}
          </div>
        )}

        {task.tip_amount && task.tip_amount > 0 && (
          <div style={{ marginBottom: '20px', padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: '#92400e', fontWeight: '600', marginBottom: '8px' }}>
              🎁 Тип
            </p>
            <p style={{ fontSize: '14px' }}>Creator {task.tip_amount?.toLocaleString()} ₮ тип өгсөн</p>
            <p style={{ fontSize: '12px', color: '#92400e', marginTop: '4px' }}>Нийт: {task.price?.toLocaleString()} ₮</p>
          </div>
        )}

        {task.is_paid && task.status === 'completed' && (
          <div style={{ marginBottom: '20px', padding: '16px', background: task.payment_status === 'confirmed' ? '#d1fae5' : '#fef3c7', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: task.payment_status === 'confirmed' ? '#065f46' : '#92400e', fontWeight: '600', marginBottom: '8px' }}>
              💰 Төлбөрийн төлөв
            </p>
            
            {task.payment_status === 'pending' && (
              <div>
                <p style={{ fontSize: '14px', color: '#92400e', marginBottom: '8px' }}>
                  ⏳ Төлбөр хүлээгдэж байна
                </p>
                <p style={{ fontSize: '12px', color: '#92400e' }}>
                  {isCreator ? 'Та төлбөр төлсний дараа баталгаажуулна уу.' : 'Creator төлбөр баталгаажуулахыг хүлээж байна.'}
                </p>
              </div>
            )}
            
            {task.payment_status === 'paid' && (
              <div>
                <p style={{ fontSize: '14px', color: '#92400e', marginBottom: '8px' }}>
                  ✅ Creator төлсөн гэж баталгаажууллаа
                </p>
                <p style={{ fontSize: '12px', color: '#92400e' }}>
                  {isHelper ? 'Та төлбөр хүлээн авснаа баталгаажуулна уу.' : 'Helper төлбөр хүлээн авснаа баталгаажуулахыг хүлээж байна.'}
                </p>
              </div>
            )}
            
            {task.payment_status === 'confirmed' && (
              <div>
                <p style={{ fontSize: '14px', color: '#065f46', marginBottom: '8px' }}>
                  ✅ Төлбөр бүрэн баталгаажлаа
                </p>
                <p style={{ fontSize: '12px', color: '#065f46' }}>
                  Хоёр тал төлбөр баталгаажуулсан. Үнэлгээ өгөх боломжтой.
                </p>
              </div>
            )}
            
            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                <p>Үнэ: <strong>{task.price?.toLocaleString()} ₮</strong></p>
              </div>
            </div>
          </div>
        )}

        {task.is_paid && task.status === 'completed' && isCreator && task.payment_status === 'pending' && (
          <div style={{ marginBottom: '20px', padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', color: '#92400e', fontWeight: '600', marginBottom: '8px' }}>
              📝 Төлбөрийн заавар
            </p>
            <ol style={{ fontSize: '14px', color: '#92400e', marginLeft: '20px', lineHeight: '1.6' }}>
              <li>Дараах дансанд мөнгө шилжүүлнэ үү: <strong>{task.creator_phone}</strong></li>
              <li>Утас эсвэл бэлэн мөнгөөр шууд төлнө үү</li>
              <li>Төлсний дараа доорх "💰 Төлсөн" товч дарна уу</li>
            </ol>
            <p style={{ fontSize: '12px', color: '#92400e', marginTop: '8px', fontStyle: 'italic' }}>
              * Одоогоор апп дотор төлбөр төлөх систем байхгүй. Үүнийг удахгүй нэмнэ!
            </p>
          </div>
        )}

        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {canAccept && (
            <button onClick={handleAcceptTask} className="btn btn-primary" disabled={actionLoading} data-testid="accept-task-button">
              🤝 Тусламж өгөх
            </button>
          )}
          {canComplete && (
            <button onClick={handleCompleteTask} className="btn btn-success" disabled={actionLoading} data-testid="complete-task-button">
              ✔️ Дуусгах
            </button>
          )}
          {canRequestPayment && (
            <button onClick={() => setShowPaymentRequestModal(true)} className="btn btn-primary" data-testid="request-payment-button">
              💰 Нэмэлт хөлс хүсэх
            </button>
          )}
          {canMarkPaid && (
            <button onClick={handleMarkPaid} className="btn btn-primary" disabled={actionLoading} data-testid="mark-paid-button">
              💰 Төлсөн
            </button>
          )}
          {canConfirmPayment && (
            <button onClick={handleConfirmPayment} className="btn btn-success" disabled={actionLoading} data-testid="confirm-payment-button">
              ✅ Төлбөр хүлээн авсан
            </button>
          )}
          {canAddTip && (
            <button onClick={() => setShowTipModal(true)} className="btn btn-secondary" data-testid="add-tip-button">
              🎁 Тип өгөх
            </button>
          )}
          {canRate && (
            <button onClick={() => setShowRatingModal(true)} className="btn btn-primary" data-testid="rate-button">
              ⭐ Үнэлгээ өгөх
            </button>
          )}
          {canCancel && (
            <button onClick={handleCancelTask} className="btn btn-danger" disabled={actionLoading} data-testid="cancel-task-button">
              ❌ Цуцлах
            </button>
          )}
          {canChat && (
            <button onClick={handleOpenChat} className="btn btn-secondary" data-testid="open-chat-button">
              💬 Чат
            </button>
          )}
        </div>
      </div>

      {showRatingModal && (
        <RatingModal
          taskId={task.id}
          reviewedUserId={isCreator ? task.helper_id : task.creator_id}
          reviewedUserName={isCreator ? task.helper_name : task.creator_name}
          token={token}
          onClose={() => setShowRatingModal(false)}
        />
      )}

      {showPaymentRequestModal && (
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
          onClick={() => setShowPaymentRequestModal(false)}
        >
          <div 
            className="card" 
            style={{ maxWidth: '500px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
              💰 Нэмэлт хөлс хүсэх
            </h2>
            <p style={{ color: '#6b7280', marginBottom: '16px', fontSize: '14px' }}>
              Хэрэв ажлын явцад нэмэлт хүндрэл гарсан бол нэмэлт хөлс хүсч болно.
            </p>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Дүн (₮) *</label>
              <input
                type="number"
                className="input"
                placeholder="20000"
                value={paymentRequestData.amount}
                onChange={(e) => setPaymentRequestData({ ...paymentRequestData, amount: e.target.value })}
                min="0"
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Шалтгаан *</label>
              <textarea
                className="textarea"
                placeholder="Нэмэлт хүндрэл гарсан шалтгааныг бичнэ үү..."
                value={paymentRequestData.reason}
                onChange={(e) => setPaymentRequestData({ ...paymentRequestData, reason: e.target.value })}
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setShowPaymentRequestModal(false)} 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
              >
                Болих
              </button>
              <button 
                onClick={handleRequestAdditionalPayment} 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                disabled={actionLoading}
              >
                {actionLoading ? 'Илгээж байна...' : 'Илгээх'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showTipModal && (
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
          onClick={() => setShowTipModal(false)}
        >
          <div 
            className="card" 
            style={{ maxWidth: '400px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
              🎁 Тип өгөх
            </h2>
            <p style={{ color: '#6b7280', marginBottom: '16px', fontSize: '14px' }}>
              Хэрэв та сэтгэл хангалуун бол нэмэлт тип өгч болно.
            </p>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Дүн (₮) *</label>
              <input
                type="number"
                className="input"
                placeholder="10000"
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
                min="0"
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setShowTipModal(false)} 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
              >
                Болих
              </button>
              <button 
                onClick={handleAddTip} 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                disabled={actionLoading}
              >
                {actionLoading ? 'Нэмж байна...' : 'Өгөх'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskDetailPage;