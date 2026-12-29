import React from 'react';

export const Card = ({ children, style }) => (
  <div style={{ backgroundColor: '#FFF', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #F1F5F9', ...style }}>
    {children}
  </div>
);

export const Input = (props) => (
  <input
    {...props}
    style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '15px', outline: 'none', backgroundColor: '#F8FAFC', marginBottom: '10px', boxSizing: 'border-box', transition: 'border 0.2s', ...props.style }}
    onFocus={(e) => (e.target.style.borderColor = '#6366F1')}
    onBlur={(e) => (e.target.style.borderColor = '#E2E8F0')}
  />
);

export const Button = ({ children, onClick, type = 'button', variant = 'primary', style, disabled }) => {
  const base = { padding: '10px 16px', borderRadius: '10px', border: 'none', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '14px', transition: 'all 0.2s' };
  const variants = {
    primary: { backgroundColor: '#6366F1', color: 'white' },
    danger: { backgroundColor: '#F43F5E', color: 'white' },
    secondary: { backgroundColor: '#F1F5F9', color: '#334155' },
    success: { backgroundColor: '#10B981', color: 'white' },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ ...base, ...variants[variant], ...style }}
      onMouseOver={(e) => { if (!disabled) e.currentTarget.style.opacity = '0.9'; }}
      onMouseOut={(e) => { e.currentTarget.style.opacity = '1'; }}
    >
      {children}
    </button>
  );
};

export const Badge = ({ type }) => {
  const styles = {
    reading:    { bg: '#E0F2FE', text: '#0284C7', label: 'Reading' },
    grammar:    { bg: '#F3E8FF', text: '#9333EA', label: 'Grammar' },
    listening:  { bg: '#FEF9C3', text: '#CA8A04', label: 'Listening' },
    fill_blank: { bg: '#DCFCE7', text: '#16A34A', label: 'Fill Blank' },
  };
  const current = styles[type] || styles.reading;
  return (
    <span style={{ backgroundColor: current.bg, color: current.text, padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
      {current.label}
    </span>
  );
};

export const TableWrap = ({ children }) => (
  <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>{children}</div>
);

export const Modal = ({ isOpen, onClose, title, children, maxWidth = '700px' }) => {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
      <div style={{ backgroundColor: '#FFF', borderRadius: '20px', width: '100%', maxWidth, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: '#0F172A', fontWeight: '800' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#94A3B8' }}>✕</button>
        </div>
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>{children}</div>
      </div>
    </div>
  );
};

export const Pagination = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #F1F5F9' }}>
      <Button variant="secondary" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} style={{ opacity: currentPage === 1 ? 0.5 : 1 }}>← Previous</Button>
      <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#64748B' }}>Page {currentPage} of {totalPages}</span>
      <Button variant="secondary" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} style={{ opacity: currentPage === totalPages ? 0.5 : 1 }}>Next →</Button>
    </div>
  );
};