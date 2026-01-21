import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';
import RatingModal from '../components/RatingModal';
import { ArrowLeft, MapPin, User, MessageCircle, Check, X, Clock, Banknote, Gift, Star, Home, Truck, Sparkles, Car, ShoppingBag } from 'lucide-react';

const categoryIcons = {
  home_repair: Home,
  delivery: Truck,
  cleaning: Sparkles,
  auto_help: Car,
  store_pickup: ShoppingBag,
  hourly_jobs: Clock
};

const categoryColors = {
  home_repair: '#0F766E',
  delivery: '#EA580C',
  cleaning: '#3B82F6',
  auto_help: '#10B981',
  store_pickup: '#8B5CF6',
  hourly_jobs: '#F59E0B'
};

const TaskDetailPage = ({ user, token }) => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showPaymentRequestModal, setShowPaymentRequestModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [paymentRequestData, setPaymentRequestData] = useState({ amount: '', reason: '' });
  const [tipAmount, setTipAmount] = useState('');

  useEffect(() => {
    fetchTask();
    fetchCategories();
  }, [taskId]);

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

  const fetchTask = async () => {
    try {
      const response = await fetch(`${API}/tasks/${taskId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setTask(await response.json());
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (endpoint, method = 'PUT', body = null) => {
    setActionLoading(true);
    try {
      const options = {
        method,
        headers: { 'Authorization': `Bearer ${token}` }
      };
      if (body) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
      
      const response = await fetch(`${API}/tasks/${taskId}/${endpoint}`, options);
      const data = await response.json();
      
      if (response.ok) {
        if (data.message) alert(data.message);
        fetchTask();
        return true;
      } else {
        alert(data.detail || 'Алдаа гарлаа');
        return false;
      }
    } catch (error) {
      alert('Холболтын алдаа');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptTask = () => handleAction('accept');
  const handleCompleteTask = () => {
    if (window.confirm('Task дууссан гэж баталгаажуулах уу?')) {
      handleAction('complete').then(success => {
        if (success && !task.is_paid) setShowRatingModal(true);
      });
    }
  };
  const handleCancelTask = () => {
    if (window.confirm('Task цуцлах уу?')) handleAction('cancel');
  };
  const handleMarkPaid = () => handleAction('mark-paid');
  const handleConfirmPayment = () => {
    handleAction('confirm-payment').then(success => {
      if (success) setShowRatingModal(true);
    });
  };
  const handleApprovePaymentRequest = () => handleAction('approve-payment-request');
  const handleRejectPaymentRequest = () => handleAction('reject-payment-request');
  
  const handleRequestAdditionalPayment = async () => {
    if (!paymentRequestData.amount || !paymentRequestData.reason) {
      alert('Бүх талбарыг бөглөнө үү');
      return;
    }
    const success = await handleAction('request-additional-payment', 'POST', {
      amount: parseFloat(paymentRequestData.amount),
      reason: paymentRequestData.reason
    });
    if (success) {
      setShowPaymentRequestModal(false);
      setPaymentRequestData({ amount: '', reason: '' });
    }
  };

  const handleAddTip = async () => {
    if (!tipAmount) {
      alert('Дүнг оруулна уу');
      return;
    }
    const success = await handleAction('add-tip', 'POST', { amount: parseFloat(tipAmount) });
    if (success) {
      setShowTipModal(false);
      setTipAmount('');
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

  if (loading) return <div className="loading" style={{ minHeight: '100vh' }}>Ачааллаж байна...</div>;
  if (!task) return (
    <div className="app-container">
      <div className="card text-center">
        <p>Тусламж олдсонгүй</p>
        <button onClick={() => navigate('/dashboard')} className="btn btn-primary mt-4">Буцах</button>
      </div>
    </div>
  );

  const isCreator = task.creator_id === user.id;
  const isHelper = task.helper_id === user.id;
  const canAccept = task.status === 'open' && !isCreator;
  const canComplete = ['accepted', 'in_progress'].includes(task.status) && (isCreator || isHelper);
  const canCancel = task.status === 'open' && isCreator;
  const canChat = ['accepted', 'in_progress', 'completed'].includes(task.status) && (isCreator || isHelper);
  const canMarkPaid = task.status === 'completed' && isCreator && task.is_paid && task.payment_status === 'pending';
  const canConfirmPayment = task.status === 'completed' && isHelper && task.is_paid && task.payment_status === 'paid';
  const canRate = task.status === 'completed' && (!task.is_paid || task.payment_status === 'confirmed');
  const canRequestPayment = ['accepted', 'in_progress'].includes(task.status) && isHelper && task.is_paid && !task.payment_request;
  const canAddTip = task.status === 'completed' && isCreator && task.is_paid;

  const CategoryIcon = categoryIcons[task.category] || Home;
  const color = categoryColors[task.category] || '#0F766E';
  const categoryName = categories[task.category]?.name || task.category;
  const subcategoryName = categories[task.category]?.subcategories?.find(s => s.value === task.subcategory)?.label || task.subcategory;

  const statusConfig = {
    open: { bg: '#DBEAFE', color: '#1E40AF', text: 'Нээлттэй' },
    accepted: { bg: '#FEF3C7', color: '#92400E', text: 'Хүлээн авсан' },
    completed: { bg: '#D1FAE5', color: '#065F46', text: 'Дууссан' },
    cancelled: { bg: '#FEE2E2', color: '#991B1B', text: 'Цуцлагдсан' }
  }[task.status];

  return (
    <div className="app-container" style={{ maxWidth: '800px' }}>
      {/* Header */}
      <div className="header">
        <div className="flex justify-between items-center">
          <h1 style={{ fontSize: '20px', fontWeight: '700' }}>Дэлгэрэнгүй</h1>
          <button onClick={() => navigate('/dashboard')} className="btn btn-ghost btn-sm" data-testid="back-to-dashboard-button">
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>

      <div className="card animate-fade-in">
        {/* Task Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-4">
            <div style={{
              width: '56px', height: '56px', borderRadius: '14px',
              background: `${color}15`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <CategoryIcon size={28} color={color} strokeWidth={1.5} />
            </div>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '4px' }}>{task.title}</h2>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>{categoryName} • {subcategoryName}</p>
            </div>
          </div>
          <span style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '600', background: statusConfig.bg, color: statusConfig.color }} data-testid="task-status-badge">
            {statusConfig.text}
          </span>
        </div>

        {/* Description */}
        <div className="info-box mb-4">
          <p style={{ fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{task.description}</p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-2 mb-4" style={{ gap: '12px' }}>
          <div className="info-box" style={{ marginBottom: 0 }}>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>Төрөл</p>
            <span style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '14px', fontWeight: '600',
              background: task.is_paid ? '#D1FAE5' : '#EDE9FE',
              color: task.is_paid ? '#065F46' : '#5B21B6'
            }} data-testid="task-payment-type">
              {task.is_paid ? `${task.price?.toLocaleString()}₮` : 'Сайн дурын'}
            </span>
          </div>
          <div className="info-box" style={{ marginBottom: 0 }}>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>Байршил</p>
            <p className="flex items-center gap-1" style={{ fontWeight: '600' }}>
              <MapPin size={16} /> {task.location?.address || 'Улаанбаатар'}
            </p>
          </div>
        </div>

        {/* Delivery Info */}
        {task.location?.from_address && task.location?.to_address && (
          <div className="info-box mb-4" style={{ background: 'rgba(234, 88, 12, 0.05)' }}>
            <p className="flex items-center gap-2 mb-3" style={{ fontWeight: '600', color: 'var(--secondary)' }}>
              <Truck size={18} /> Хүргэлт
            </p>
            <div className="flex items-center gap-3">
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Хаанаас</p>
                <p style={{ fontWeight: '600' }}>{task.location.from_address}</p>
              </div>
              <div style={{ color: 'var(--secondary)', fontSize: '18px' }}>→</div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Хаашаа</p>
                <p style={{ fontWeight: '600' }}>{task.location.to_address}</p>
              </div>
            </div>
          </div>
        )}

        {/* Schedule */}
        {(task.scheduled_start_time || task.scheduled_end_time) && (
          <div className="info-box mb-4">
            <p className="flex items-center gap-2 mb-3" style={{ fontWeight: '600', color: 'var(--primary)' }}>
              <Clock size={18} /> Хугацаа
            </p>
            <div className="flex items-center gap-3">
              {task.scheduled_start_time && (
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Эхлэх</p>
                  <p style={{ fontWeight: '600' }}>{new Date(task.scheduled_start_time).toLocaleString('mn-MN')}</p>
                </div>
              )}
              {task.scheduled_start_time && task.scheduled_end_time && <div style={{ color: 'var(--primary)' }}>→</div>}
              {task.scheduled_end_time && (
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Дуусах</p>
                  <p style={{ fontWeight: '600' }}>{new Date(task.scheduled_end_time).toLocaleString('mn-MN')}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Creator */}
        <div className="info-box info-box-primary mb-4">
          <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--primary)', marginBottom: '8px' }}>Үүсгэгч</p>
          <div className="flex items-center gap-3">
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={20} color="white" />
            </div>
            <div>
              <p style={{ fontWeight: '600' }}>{task.creator_name}</p>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                {task.creator_phone === '***-****' ? 'Тусламж авсны дараа харагдана' : task.creator_phone}
              </p>
            </div>
          </div>
        </div>

        {/* Helper */}
        {task.helper_name && (
          <div className="info-box info-box-success mb-4">
            <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--success)', marginBottom: '8px' }}>Helper</p>
            <div className="flex items-center gap-3">
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={20} color="white" />
              </div>
              <p style={{ fontWeight: '600' }}>{task.helper_name}</p>
            </div>
          </div>
        )}

        {/* Payment Request */}
        {task.is_paid && task.payment_request && (
          <div className="info-box info-box-warning mb-4">
            <p className="flex items-center gap-2 mb-2" style={{ fontWeight: '600' }}>
              <Banknote size={18} /> Нэмэлт хөлсний хүсэлт
            </p>
            <p style={{ fontWeight: '600' }}>+{task.payment_request.amount?.toLocaleString()}₮</p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{task.payment_request.reason}</p>
            
            {task.payment_request.status === 'pending' && isCreator && (
              <div className="flex gap-2 mt-3">
                <button onClick={handleApprovePaymentRequest} className="btn btn-success btn-sm" disabled={actionLoading}>
                  <Check size={16} /> Зөвшөөрөх
                </button>
                <button onClick={handleRejectPaymentRequest} className="btn btn-danger btn-sm" disabled={actionLoading}>
                  <X size={16} /> Татгалзах
                </button>
              </div>
            )}
            {task.payment_request.status !== 'pending' && (
              <p style={{ fontSize: '13px', marginTop: '8px', color: task.payment_request.status === 'approved' ? 'var(--success)' : 'var(--error)' }}>
                {task.payment_request.status === 'approved' ? '✓ Батлагдсан' : '✗ Татгалзсан'}
              </p>
            )}
          </div>
        )}

        {/* Payment Status for completed tasks */}
        {task.is_paid && task.status === 'completed' && (
          <div className={`info-box mb-4 ${task.payment_status === 'confirmed' ? 'info-box-success' : 'info-box-warning'}`}>
            <p className="flex items-center gap-2 mb-2" style={{ fontWeight: '600' }}>
              <Banknote size={18} /> Төлбөрийн төлөв
            </p>
            {task.payment_status === 'pending' && <p>Төлбөр хүлээгдэж байна</p>}
            {task.payment_status === 'paid' && <p>Creator төлсөн гэж баталгаажууллаа</p>}
            {task.payment_status === 'confirmed' && <p style={{ color: 'var(--success)' }}>✓ Төлбөр бүрэн баталгаажсан</p>}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 flex-wrap">
          {canAccept && (
            <button onClick={handleAcceptTask} className="btn btn-primary" disabled={actionLoading} data-testid="accept-task-button">
              <Check size={18} /> Тусламж өгөх
            </button>
          )}
          {canComplete && (
            <button onClick={handleCompleteTask} className="btn btn-success" disabled={actionLoading} data-testid="complete-task-button">
              <Check size={18} /> Дуусгах
            </button>
          )}
          {canRequestPayment && (
            <button onClick={() => setShowPaymentRequestModal(true)} className="btn btn-secondary" data-testid="request-payment-button">
              <Banknote size={18} /> Нэмэлт хөлс
            </button>
          )}
          {canMarkPaid && (
            <button onClick={handleMarkPaid} className="btn btn-primary" disabled={actionLoading} data-testid="mark-paid-button">
              <Check size={18} /> Төлсөн
            </button>
          )}
          {canConfirmPayment && (
            <button onClick={handleConfirmPayment} className="btn btn-success" disabled={actionLoading} data-testid="confirm-payment-button">
              <Check size={18} /> Хүлээн авсан
            </button>
          )}
          {canAddTip && (
            <button onClick={() => setShowTipModal(true)} className="btn btn-secondary" data-testid="add-tip-button">
              <Gift size={18} /> Тип
            </button>
          )}
          {canRate && (
            <button onClick={() => setShowRatingModal(true)} className="btn btn-primary" data-testid="rate-button">
              <Star size={18} /> Үнэлгээ
            </button>
          )}
          {canCancel && (
            <button onClick={handleCancelTask} className="btn btn-danger" disabled={actionLoading} data-testid="cancel-task-button">
              <X size={18} /> Цуцлах
            </button>
          )}
          {canChat && (
            <button onClick={handleOpenChat} className="btn btn-secondary" data-testid="open-chat-button">
              <MessageCircle size={18} /> Чат
            </button>
          )}
        </div>
      </div>

      {/* Modals */}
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
        <div className="modal-overlay" onClick={() => setShowPaymentRequestModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px' }}>Нэмэлт хөлс хүсэх</h2>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500' }}>Дүн (₮)</label>
              <input type="number" className="input" placeholder="20000" value={paymentRequestData.amount} onChange={e => setPaymentRequestData({ ...paymentRequestData, amount: e.target.value })} />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500' }}>Шалтгаан</label>
              <textarea className="textarea" placeholder="Шалтгаан..." value={paymentRequestData.reason} onChange={e => setPaymentRequestData({ ...paymentRequestData, reason: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowPaymentRequestModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>Болих</button>
              <button onClick={handleRequestAdditionalPayment} className="btn btn-primary" style={{ flex: 1 }} disabled={actionLoading}>Илгээх</button>
            </div>
          </div>
        </div>
      )}

      {showTipModal && (
        <div className="modal-overlay" onClick={() => setShowTipModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px' }}>Тип өгөх</h2>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500' }}>Дүн (₮)</label>
              <input type="number" className="input" placeholder="10000" value={tipAmount} onChange={e => setTipAmount(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowTipModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>Болих</button>
              <button onClick={handleAddTip} className="btn btn-primary" style={{ flex: 1 }} disabled={actionLoading}>Өгөх</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskDetailPage;
