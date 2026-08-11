import { useState, useEffect } from 'react';
import { addBusiness } from '../poolAPI';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D', goldLight:'#87CEEB',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  bg:'#F5F0E6', white:'#fff', border:'#d4cfc6', muted:'#888',
  error:'#C62828',
};

const EMPTY_FORM = {
  businessName: '',
  industry: '',
  country: '',
  city: '',
  tel: '',
  email: '',
  ownerOriented: '',
  workingHours: '',
  ownerName: '',
  managerName: '',
  response: '',
  proposalSent: '',
  proposalAccepted: '',
  paid: '',
  paidDate: '',
  caller: '',
  engineersInvolved: '',
  numberIsNotWorking: '',
  domain: '',
  renewalDate: '',
  googleLink: '',
};

const COUNTRIES = ['USA', 'CAN', 'DUB', 'UAER', 'UK', 'AUS', 'IRE', 'SL', 'IND', 'NZ', 'SAR', 'ITALY', 'FRC', 'CHI', 'JPN', 'SK', 'PAK', 'SGP'];
const RESPONSES = ['Positive', 'Negative'];
const YES_NO = ['Yes', 'No'];
const YES_NO_PENDING = ['Yes', 'No', 'Pending'];

const FIELD_ROWS = [
  [
    { key: 'businessName', label: 'Business Name *', type: 'text', required: true, col: 2 },
  ],
  [
    { key: 'industry', label: 'Industry', type: 'text' },
    { key: 'country', label: 'Country', type: 'select', options: COUNTRIES },
  ],
  [
    { key: 'city', label: 'City', type: 'text' },
    { key: 'tel', label: 'Tel', type: 'text' },
    { key: 'email', label: 'Email', type: 'email' },
  ],
  [
    { key: 'ownerOriented', label: 'Owner-Oriented', type: 'text' },
    { key: 'workingHours', label: 'Working Hours', type: 'text' },
  ],
  [
    { key: 'ownerName', label: 'Owner Name', type: 'text' },
    { key: 'managerName', label: 'Manager Name', type: 'text' },
  ],
  [
    { key: 'response', label: 'Response', type: 'select', options: RESPONSES },
    { key: 'proposalSent', label: 'Proposal Sent', type: 'select', options: YES_NO },
    { key: 'proposalAccepted', label: 'Proposal Accepted', type: 'select', options: YES_NO },
  ],
  [
    { key: 'paid', label: 'Paid', type: 'select', options: YES_NO_PENDING },
    { key: 'paidDate', label: 'Paid Date', type: 'date' },
  ],
  [
    { key: 'caller', label: 'Caller', type: 'select', options: [] },
    { key: 'engineersInvolved', label: 'Engineers Involved', type: 'text' },
  ],
  [
    { key: 'numberIsNotWorking', label: 'Number is Not Working', type: 'select', options: YES_NO },
    { key: 'domain', label: 'Domain', type: 'text' },
    { key: 'renewalDate', label: 'Renewal Date', type: 'date' },
  ],
  [
    { key: 'googleLink', label: 'Google Link', type: 'text', col: 2 },
  ],
];

export default function AddClinicModal({ onClose, onAdded, onToast, callers = [] }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => { requestAnimationFrame(() => setVisible(true)); }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 250);
  };

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.businessName.trim()) {
      onToast('⚠️ Business Name is required', 'warning');
      return;
    }
    setSaving(true);
    try {
      await addBusiness({ ...form, lastUpdated: new Date().toISOString() });
      onToast('✅ Business added successfully', 'success');
      onAdded();
      handleClose();
    } catch {
      onToast('❌ Failed to add business', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <style>{`
        .add-modal-overlay { animation: amFadeIn 0.2s ease; }
        @keyframes amFadeIn { from{opacity:0} to{opacity:1} }
        .add-modal-box {
          transform: scale(${visible ? '1' : '0.94'}) translateY(${visible ? '0' : '18px'});
          opacity: ${visible ? '1' : '0'};
          transition: transform 0.28s cubic-bezier(0.4,0,0.2,1), opacity 0.28s ease;
        }
        .am-input, .am-select, .am-textarea {
          width:100%; padding:9px 12px; border:1.5px solid ${C.border};
          border-radius:8px; font-size:13px; font-family:'Poppins',sans-serif;
          color:${C.dark}; background:#fafaf8; box-sizing:border-box;
          transition:border-color 0.2s;
        }
        .am-input:focus, .am-select:focus, .am-textarea:focus {
          border-color:#2A7D7D; outline:none; box-shadow:0 0 0 3px rgba(42,125,125,0.12);
        }
      `}</style>

      <div
        className="add-modal-overlay"
        onClick={handleClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(35,31,32,0.55)',
          backdropFilter: 'blur(6px)', zIndex: 1100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}
      >
        <div
          className="add-modal-box"
          onClick={(e) => e.stopPropagation()}
          style={{
            background: C.white, borderRadius: '18px',
            width: '100%', maxWidth: '780px', maxHeight: '92vh',
            display: 'flex', flexDirection: 'column',
            boxShadow: '0 24px 80px rgba(27,42,74,0.3)',
            border: `2px solid ${C.gold}`,
          }}
        >
          {/* Modal header */}
          <div style={{
            background: `linear-gradient(135deg, #1B2A4A 0%, #162240 60%, #0f1d35 100%)`,
            padding: '20px 28px', borderRadius: '16px 16px 0 0',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0,
          }}>
            <div style={{ fontFamily: "'Playfair Display',serif", color: '#fff', fontSize: '20px', fontWeight: '700' }}>
              🏢 Add New Business
            </div>
            <button
              onClick={handleClose}
              style={{
                background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff',
                width: '34px', height: '34px', borderRadius: '50%', fontSize: '20px',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >×</button>
          </div>

          {/* Scrollable form body */}
          <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
            {FIELD_ROWS.map((row, ri) => (
              <div
                key={ri}
                style={{ display: 'grid', gridTemplateColumns: `repeat(${row[0]?.col || row.length}, 1fr)`, gap: '14px', marginBottom: '14px' }}
              >
                {row.map(({ key, label, type, options, col }) => (
                  <div key={key} style={{ gridColumn: col ? `span ${col}` : 'span 1' }}>
                    <label style={{
                      display: 'block', fontSize: '11px', fontWeight: '700',
                      color: C.gold, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '5px',
                    }}>{label}</label>
                    {type === 'select' ? (
                      <select className="am-select" value={form[key]} onChange={(e) => set(key, e.target.value)}>
                        <option value="">— blank —</option>
                        {(key === 'caller' ? callers : options).map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : type === 'textarea' ? (
                      <textarea
                        className="am-textarea"
                        value={form[key]}
                        rows={3}
                        onChange={(e) => set(key, e.target.value)}
                        placeholder="Enter notes…"
                      />
                    ) : (
                      <input
                        className="am-input"
                        type={type}
                        value={form[key]}
                        onChange={(e) => set(key, e.target.value)}
                        required={label.includes('*')}
                        min={type === 'number' ? 0 : undefined}
                      />
                    )}
                  </div>
                ))}
              </div>
            ))}

            {/* Footer */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1, background: C.goldGrad, color: '#fff', border: 'none',
                  borderRadius: '10px', padding: '13px', fontWeight: '700',
                  fontSize: '15px', cursor: 'pointer', fontFamily: "'Poppins',sans-serif",
                  boxShadow: '0 4px 16px rgba(42,125,125,0.35)',
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? '⏳ Adding…' : '➕ Add Business'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  padding: '13px 24px', background: 'transparent', border: `1.5px solid ${C.border}`,
                  borderRadius: '10px', cursor: 'pointer', fontFamily: "'Poppins',sans-serif",
                  fontSize: '15px', color: C.muted,
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}