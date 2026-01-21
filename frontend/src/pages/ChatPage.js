import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';
import { ArrowLeft, Send } from 'lucide-react';

const ChatPage = ({ user, token }) => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const ws = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    connectWebSocket();
    return () => { if (ws.current) ws.current.close(); };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const response = await fetch(`${API}/chat/${roomId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) setMessages(await response.json());
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    try {
      const wsUrl = `${API.replace('https://', 'wss://').replace('http://', 'ws://').replace('/api', '')}/ws/chat/${roomId}`;
      ws.current = new WebSocket(wsUrl);
      ws.current.onmessage = (event) => {
        const message = JSON.parse(event.data);
        setMessages(prev => [...prev, message]);
      };
    } catch (error) {
      console.error('WebSocket error:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      const response = await fetch(`${API}/chat/${roomId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: newMessage })
      });
      if (response.ok) setNewMessage('');
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="loading" style={{ minHeight: '100vh' }}>Ачааллаж байна...</div>;

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      background: 'var(--background)'
    }}>
      {/* Header */}
      <div style={{ 
        background: 'var(--background-paper)', 
        padding: '12px 16px',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div className="flex items-center gap-3" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm" data-testid="close-chat-button">
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ fontSize: '18px', fontWeight: '700' }}>Чат</h1>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          {messages.length === 0 ? (
            <div className="empty-state">
              <p>Эхний зурвасаа илгээнэ үү</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.sender_id === user.id;
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    justifyContent: isOwn ? 'flex-end' : 'flex-start',
                    marginBottom: '12px'
                  }}
                  data-testid={`message-${msg.id}`}
                >
                  <div style={{
                    maxWidth: '75%',
                    padding: '12px 16px',
                    borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: isOwn ? 'var(--primary)' : 'var(--background-paper)',
                    color: isOwn ? 'white' : 'var(--text-primary)',
                    border: isOwn ? 'none' : '1px solid var(--border)'
                  }}>
                    {!isOwn && (
                      <p style={{ fontSize: '12px', fontWeight: '600', marginBottom: '4px', color: 'var(--primary)' }}>
                        {msg.sender_name}
                      </p>
                    )}
                    <p style={{ margin: 0, wordBreak: 'break-word', lineHeight: 1.5 }}>{msg.message}</p>
                    <p style={{ 
                      fontSize: '11px', 
                      marginTop: '4px', 
                      opacity: 0.7,
                      textAlign: 'right'
                    }}>
                      {new Date(msg.timestamp).toLocaleTimeString('mn-MN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{ 
        background: 'var(--background-paper)', 
        padding: '12px 16px',
        borderTop: '1px solid var(--border)'
      }}>
        <form onSubmit={handleSendMessage} style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="flex gap-2">
            <input
              type="text"
              className="input"
              placeholder="Зурвас бичих..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              disabled={sending}
              style={{ flex: 1 }}
              data-testid="message-input"
            />
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={sending || !newMessage.trim()} 
              data-testid="send-message-button"
              style={{ width: '48px', padding: 0 }}
            >
              <Send size={20} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;
