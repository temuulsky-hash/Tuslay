import React, { useState } from 'react';
import { API } from '../App';

const AuthPage = ({ onLogin }) => {
  const [step, setStep] = useState('phone'); // 'phone', 'otp', 'register'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('both');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });

      if (response.ok) {
        setStep('otp');
      } else {
        setError('Алдаа гарлаа. Дахин оролдоно уу.');
      }
    } catch (err) {
      setError('Холболтын алдаа');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp })
      });

      const data = await response.json();

      if (response.ok) {
        if (data.is_new_user) {
          setStep('register');
        } else {
          onLogin(data.token, data.user);
        }
      } else {
        setError(data.detail || 'Буруу OTP код');
      }
    } catch (err) {
      setError('Холболтын алдаа');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, name, role })
      });

      const data = await response.json();

      if (response.ok) {
        onLogin(data.token, data.user);
      } else {
        setError(data.detail || 'Бүртгэл амжилтгүй');
      }
    } catch (err) {
      setError('Холболтын алдаа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ maxWidth: '400px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 'bold', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Tuslay</h1>
          <p style={{ color: '#6b7280', marginTop: '8px' }}>Нэг товших. Бодит тусламж.</p>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handleRequestOTP}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Утасны дугаар</label>
              <input
                type="tel"
                className="input"
                placeholder="99999999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                data-testid="phone-input"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading} data-testid="request-otp-button">
              {loading ? 'Түр хүлээнэ үү...' : 'OTP код авах'}
            </button>
            <p style={{ marginTop: '16px', fontSize: '14px', color: '#6b7280', textAlign: 'center' }}>
              Demo: Ямар ч дугаар оруулаад "123456" код ашиглана уу
            </p>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>OTP код</label>
              <input
                type="text"
                className="input"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                maxLength={6}
                data-testid="otp-input"
              />
              <p style={{ marginTop: '8px', fontSize: '14px', color: '#6b7280' }}>
                {phone} дугаарт код илгээсэн
              </p>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading} data-testid="verify-otp-button">
              {loading ? 'Шалгаж байна...' : 'Баталгаажуулах'}
            </button>
            <button type="button" className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }} onClick={() => setStep('phone')}>
              Буцах
            </button>
          </form>
        )}

        {step === 'register' && (
          <form onSubmit={handleRegister}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Таны нэр</label>
              <input
                type="text"
                className="input"
                placeholder="Нэрээ оруулна уу"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                data-testid="name-input"
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>Та юу болох вэ?</label>
              <select className="select" value={role} onChange={(e) => setRole(e.target.value)} data-testid="role-select">
                <option value="both">Аль аль нь (Helper & Seeker)</option>
                <option value="helper">Helper - Тусламж үзүүлэх</option>
                <option value="seeker">Seeker - Тусламж авах</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading} data-testid="register-button">
              {loading ? 'Бүртгэж байна...' : 'Бүртгүүлэх'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;