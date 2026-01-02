import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API } from '../App';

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

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [roomId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    try {
      const response = await fetch(`${API}/chat/${roomId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    const wsUrl = `${API.replace('https://', 'wss://').replace('http://', 'ws://').replace('/api', '')}/ws/chat/${roomId}`;
    
    try {
      ws.current = new WebSocket(wsUrl);

      ws.current.onmessage = (event) => {
        const message = JSON.parse(event.data);
        setMessages((prev) => [...prev, message]);
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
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

      if (response.ok) {
        setNewMessage('');
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="loading">Ачааллаж байна...</div>;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      {/* Header */}
      <div style={{ background: 'white', padding: '16px 20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <div className="flex justify-between items-center" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold' }}>💬 Чат</h1>
          <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" data-testid="close-chat-button">
            ← Буцах
          </button>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'white', marginTop: '40px' }}>
              <p>Зурвас байхгүй байна. Эхний зурвасаа илгээнэ үү! 👋</p>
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
                    marginBottom: '16px'
                  }}
                  data-testid={`message-${msg.id}`}
                >
                  <div
                    style={{
                      maxWidth: '70%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      background: isOwn ? '#667eea' : 'white',
                      color: isOwn ? 'white' : 'black',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}
                  >
                    {!isOwn && (
                      <p style={{ fontSize: '12px', fontWeight: '600', marginBottom: '4px', opacity: 0.8 }}>
                        {msg.sender_name}
                      </p>
                    )}
                    <p style={{ margin: 0, wordWrap: 'break-word' }}>{msg.message}</p>
                    <p style={{ fontSize: '10px', marginTop: '4px', opacity: 0.7 }}>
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
      <div style={{ background: 'white', padding: '16px 20px', boxShadow: '0 -2px 4px rgba(0,0,0,0.1)' }}>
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
            <button type="submit" className="btn btn-primary" disabled={sending || !newMessage.trim()} data-testid="send-message-button">
              {sending ? '...' : '✈️'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;