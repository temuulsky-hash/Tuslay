import React, { useState } from 'react';
import { API } from '../App';
import { Phone, Shield, User, ArrowLeft } from 'lucide-react';

const AuthPage = ({ onLogin }) => {
  const [step, setStep] = useState('phone');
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
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: '20px',
      background: 'linear-gradient(135deg, rgba(15, 118, 110, 0.05) 0%, rgba(234, 88, 12, 0.05) 100%)'
    }}>
      <div className="card animate-fade-in" style={{ maxWidth: '400px', width: '100%', padding: '32px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ 
            fontSize: '36px', 
            fontWeight: '800', 
            color: 'var(--primary)',
            marginBottom: '8px'
          }}>
            Tuslay24
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
            Нэг товших. Бодит тусламж.
          </p>
        </div>

        {error && (
          <div style={{ 
            background: 'rgba(239, 68, 68, 0.1)', 
            color: 'var(--error)', 
            padding: '12px 16px', 
            borderRadius: '10px', 
            marginBottom: '20px',
            fontSize: '14px',
            border: '1px solid rgba(239, 68, 68, 0.2)'
          }}>
            {error}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handleRequestOTP}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                marginBottom: '10px', 
                fontWeight: '600',
                fontSize: '14px',
                color: 'var(--text-primary)'
              }}>
                <Phone size={18} />
                Утасны дугаар
              </label>
              <input
                type="tel"
                className="input"
                placeholder="99001122"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                data-testid="phone-input"
                style={{ fontSize: '18px', letterSpacing: '1px' }}
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', height: '52px' }} 
              disabled={loading} 
              data-testid="request-otp-button"
            >
              {loading ? 'Түр хүлээнэ үү...' : 'Үргэлжлүүлэх'}
            </button>
            <p style={{ 
              marginTop: '20px', 
              fontSize: '13px', 
              color: 'var(--text-muted)', 
              textAlign: 'center',
              background: 'var(--background-subtle)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              Demo: Ямар ч дугаар оруулаад <strong>"123456"</strong> код ашиглана уу
            </p>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP}>
            <button 
              type="button" 
              onClick={() => setStep('phone')}
              className="btn btn-ghost"
              style={{ marginBottom: '16px', padding: '8px 0' }}
            >
              <ArrowLeft size={18} /> Буцах
            </button>
            
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                marginBottom: '10px', 
                fontWeight: '600',
                fontSize: '14px',
                color: 'var(--text-primary)'
              }}>
                <Shield size={18} />
                OTP код
              </label>
              <input
                type="text"
                className="input"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                maxLength={6}
                data-testid="otp-input"
                style={{ fontSize: '24px', letterSpacing: '8px', textAlign: 'center' }}
              />
              <p style={{ marginTop: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                {phone} дугаарт код илгээсэн
              </p>
            </div>
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', height: '52px' }} 
              disabled={loading} 
              data-testid="verify-otp-button"
            >
              {loading ? 'Шалгаж байна...' : 'Баталгаажуулах'}
            </button>
          </form>
        )}

        {step === 'register' && (
          <form onSubmit={handleRegister}>
            <button 
              type="button" 
              onClick={() => setStep('otp')}
              className="btn btn-ghost"
              style={{ marginBottom: '16px', padding: '8px 0' }}
            >
              <ArrowLeft size={18} /> Буцах
            </button>

            <div style={{ 
              textAlign: 'center', 
              marginBottom: '24px',
              padding: '16px',
              background: 'rgba(15, 118, 110, 0.05)',
              borderRadius: '12px'
            }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                Та шинэ хэрэглэгч байна
              </p>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                marginBottom: '10px', 
                fontWeight: '600',
                fontSize: '14px'
              }}>
                <User size={18} />
                Таны нэр
              </label>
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
            
            <div style={{ marginBottom: '24px' }}>
              <label style={{ 
                display: 'block',
                marginBottom: '10px', 
                fontWeight: '600',
                fontSize: '14px'
              }}>
                Та юу болох вэ?
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { value: 'both', label: 'Аль аль нь', desc: 'Тусламж авах & үзүүлэх' },
                  { value: 'seeker', label: 'Seeker', desc: 'Тусламж хүсэх' },
                  { value: 'helper', label: 'Helper', desc: 'Тусламж үзүүлэх' }
                ].map((option) => (
                  <label 
                    key={option.value}
                    style={{ 
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '14px 16px',
                      border: `2px solid ${role === option.value ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: '10px',
                      cursor: 'pointer',
                      background: role === option.value ? 'rgba(15, 118, 110, 0.05)' : 'transparent',
                      transition: 'border-color 0.2s, background 0.2s'
                    }}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={option.value}
                      checked={role === option.value}
                      onChange={(e) => setRole(e.target.value)}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                    />
                    <div>
                      <p style={{ fontWeight: '600', fontSize: '15px', marginBottom: '2px' }}>{option.label}</p>
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{option.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', height: '52px' }} 
              disabled={loading} 
              data-testid="register-button"
            >
              {loading ? 'Бүртгэж байна...' : 'Бүртгүүлэх'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
