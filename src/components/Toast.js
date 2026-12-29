import { useEffect, useState } from 'react';

const listeners = new Set();

export function toast(message, type = 'info') {
  const item = { id: Date.now() + Math.random(), message, type };
  listeners.forEach((fn) => fn(item));
}

export function ToastHost() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const fn = (item) => {
      setItems((prev) => [...prev, item]);
      setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
      }, 4000);
    };
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  if (items.length === 0) return null;
  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 2000, maxWidth: '360px' }}>
      {items.map((i) => (
        <div
          key={i.id}
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            backgroundColor: i.type === 'error' ? '#F43F5E' : i.type === 'success' ? '#10B981' : '#334155',
            color: 'white',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            wordBreak: 'break-word',
          }}
        >
          {i.message}
        </div>
      ))}
    </div>
  );
}