import { useEffect, useRef, useState } from 'react';
import { getBucket, COUNTRIES, RESPONSES, YES_NO, YES_NO_PENDING, displayValue } from '../utils/clinicUtils';
import { updateBusiness } from '../poolAPI';

const C = {
  dark: '#1B2A4A', gold: '#2A7D7D', goldLight: '#87CEEB',
  goldGrad: 'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  bg: '#F5F0E6', white: '#fff', border: '#d4cfc6', muted: '#888',
  navy: '#1B2A4A', teal: '#2A7D7D',
};

const FIELD_DEFS = [
  { key: 'businessName',           label: 'Business Name',            type: 'text' },
  { key: 'industry',                label: 'Industry',                  type: 'text' },
  { key: 'country',                 label: 'Country',                   type: 'select', options: COUNTRIES },
  { key: 'city',                    label: 'City',                      type: 'text' },
  { key: 'tel',                     label: 'Tel',                       type: 'text' },
  { key: 'email',                   label: 'Email',                     type: 'email' },
  { key: 'ownerOriented',           label: 'Owner-Oriented',            type: 'text' },
  { key: 'workingHours',            label: 'Working Hours',             type: 'text' },
  { key: 'ownerName',               label: 'Owner Name',                type: 'text' },
  { key: 'managerName',             label: 'Manager Name',              type: 'text' },
  { key: 'response',                label: 'Response',                  type: 'select', options: RESPONSES },
  { key: 'proposalSent',            label: 'Proposal Sent',             type: 'select', options: YES_NO },
  { key: 'proposalAccepted',        label: 'Proposal Accepted',         type: 'select', options: YES_NO },
  { key: 'paid',                    label: 'Paid',                      type: 'select', options: YES_NO_PENDING },
  { key: 'paidDate',                label: 'Paid Date',                 type: 'date' },
  { key: 'caller',                  label: 'Caller',                    type: 'select', options: [] },
  { key: 'engineersInvolved',       label: 'Engineers Involved',        type: 'text' },
  { key: 'numberIsNotWorking',      label: 'Number is Not working',     type: 'select', options: YES_NO },
  { key: 'domain',                  label: 'Domain',                    type: 'text' },
  { key: 'renewalDate',             label: 'Renewal Date',              type: 'date' },
  { key: 'googleLink',              label: 'Google Link',               type: 'text' },
  { key: 'notes',                   label: 'Notes',                     type: 'textarea' },
];

export default function ClinicDetailSlideOut({ business, onClose, onSave, onToast, callers = [] }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({});
  const [saving, setSaving]   = useState(false);
  const [visible, setVisible] = useState(false);
  const panelRef = useRef(null);

  // Animate in
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  useEffect(() => {
    if (business) setForm({ ...business });
  }, [business]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateBusiness(business.id, form);
      onSave(form);
      onToast('✅ Business updated successfully', 'success');
      setEditing(false);
    } catch {
      onToast('❌ Failed to save changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!business) return null;

  const bucket = getBucket(form.response, form.proposalSent, form.proposalAccepted);

  return (
    <>
      <style>{`
        .slideout-overlay { animation: fadeInOverlay 0.25s ease; }
        @keyframes fadeInOverlay { from{opacity:0} to{opacity:1} }
        .slideout-panel {
          transform: translateX(${visible ? '0' : '100%'});
          transition: transform 0.32s cubic-bezier(0.4,0,0.2,1);
        }
        .slideout-field input, .slideout-field select, .slideout-field textarea {
          width:100%; padding:9px 12px; border:1.5px solid ${C.border};
          borderRadius:8px; font-size:13px; font-family:'Poppins',sans-serif;
          color:${C.dark}; background:#fafaf8; box-sizing:border-box;
          transition:border-color 0.2s;
        }
        .slideout-field input:focus, .slideout-field select:focus, .slideout-field textarea:focus {
          border-color:#2A7D7D; outline:none; box-shadow:0 0 0 3px rgba(42,125,125,0.12);
        }
        .slideout-field .read-val {
          font-size:14px; color:${C.dark}; padding:5px 0; word-break:break-word;
        }
      `}</style>

      {/* Overlay */}
      <div
        className="slideout-overlay"
        onClick={handleClose}
        style={{
          position:'fixed', inset:0, background:'rgba(35,31,32,0.45)',
          backdropFilter:'blur(4px)', zIndex:1000,
        }}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className="slideout-panel"
        style={{
          position:'fixed', top:0, right:0, bottom:0,
          width:'clamp(340px, 45vw, 620px)',
          background:C.white, zIndex:1001,
          display:'flex', flexDirection:'column',
          boxShadow:'-8px 0 40px rgba(0,0,0,0.18)',
        }}
      >
        {/* Header */}
        <div style={{
          background: `linear-gradient(135deg, #1B2A4A 0%, #162240 60%, #0f1d35 100%)`,
          padding:'20px 24px', flexShrink:0,
        }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <div>
              <div style={{ fontFamily:"'Playfair Display',serif", color:'#fff', fontSize:'18px', fontWeight:'700', marginBottom:'6px' }}>
                🏢 {displayValue(business.businessName)}
              </div>
              <div style={{
                display:'inline-flex', alignItems:'center', gap:'6px',
                background: bucket.color, color: bucket.textColor,
                padding:'3px 10px', borderRadius:'12px', fontSize:'11px', fontWeight:'700',
              }}>
                {bucket.label}
              </div>
            </div>
            <button
              onClick={handleClose}
              style={{
                background:'rgba(255,255,255,0.12)', border:'none', color:'#fff',
                width:'32px', height:'32px', borderRadius:'50%', fontSize:'18px',
                cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
                flexShrink:0,
              }}
            >×</button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex:1, overflowY:'auto', padding:'20px 24px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px' }}>
            {FIELD_DEFS.map(({ key, label, type, options }) => (
              <div
                key={key}
                className="slideout-field"
                style={{ gridColumn: ['notes','businessName'].includes(key) ? 'span 2' : 'span 1' }}
              >
                <div style={{ fontSize:'11px', fontWeight:'700', color:C.gold, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'5px' }}>
                  {label}
                </div>
                {editing ? (
                  type === 'select' ? (
                    <select
                      value={form[key] || ''}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    >
                      <option value="">— blank —</option>
                      {key === 'caller' ? callers.map((o) => <option key={o} value={o}>{o}</option>) : options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : type === 'textarea' ? (
                    <textarea
                      value={form[key] || ''}
                      rows={4}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  ) : (
                    <input
                      type={type}
                      value={form[key] || ''}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  )
                ) : (
                  <div className="read-val">
                    {key === 'tel' && form[key] ? (
                      <a href={`tel:${form[key]}`} style={{ color: C.teal }}>{displayValue(form[key])}</a>
                    ) : key === 'email' && form[key] ? (
                      <a href={`mailto:${form[key]}`} style={{ color: C.teal }}>{displayValue(form[key])}</a>
                    ) : key === 'response' && form[key] ? (
                      <span style={{
                        background: form[key].toLowerCase() === 'positive' ? '#C8E6C9' : '#FFCDD2',
                        color: form[key].toLowerCase() === 'positive' ? '#2E7D32' : '#B71C1C',
                        padding:'2px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'600',
                      }}>{displayValue(form[key])}</span>
                    ) : key === 'proposalSent' && form[key] ? (
                      <span style={{
                        background: form[key].toLowerCase() === 'yes' ? '#C8E6C9' : '#FFCDD2',
                        color: form[key].toLowerCase() === 'yes' ? '#2E7D32' : '#B71C1C',
                        padding:'2px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'600',
                      }}>{displayValue(form[key])}</span>
                    ) : key === 'proposalAccepted' && form[key] ? (
                      <span style={{
                        background: form[key].toLowerCase() === 'yes' ? '#C8E6C9' : '#FFCDD2',
                        color: form[key].toLowerCase() === 'yes' ? '#2E7D32' : '#B71C1C',
                        padding:'2px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'600',
                      }}>{displayValue(form[key])}</span>
                    ) : key === 'paid' && form[key] ? (
                      <span style={{
                        background: form[key].toLowerCase() === 'yes' ? '#C8E6C9' : form[key].toLowerCase() === 'pending' ? '#FFF3CD' : '#FFCDD2',
                        color: form[key].toLowerCase() === 'yes' ? '#2E7D32' : form[key].toLowerCase() === 'pending' ? '#F57F17' : '#B71C1C',
                        padding:'2px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'600',
                      }}>{displayValue(form[key])}</span>
                    ) : key === 'numberIsNotWorking' && form[key] ? (
                      <span style={{
                        background: form[key].toLowerCase() === 'yes' ? '#C8E6C9' : '#FFCDD2',
                        color: form[key].toLowerCase() === 'yes' ? '#2E7D32' : '#B71C1C',
                        padding:'2px 10px', borderRadius:'12px', fontSize:'12px', fontWeight:'600',
                      }}>{displayValue(form[key])}</span>
                    ) : (
                      <span style={{ color: form[key] ? C.dark : C.muted }}>
                        {displayValue(form[key])}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Last updated */}
          {business.lastUpdated && (
            <div style={{ marginTop:'16px', fontSize:'12px', color:C.muted, textAlign:'right' }}>
              Last updated: {new Date(business.lastUpdated).toLocaleString()}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div style={{
          padding:'16px 24px', borderTop:`1px solid ${C.border}`,
          display:'flex', gap:'10px', flexShrink:0, background:C.bg,
        }}>
          {editing ? (
            <>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  flex:1, background:C.goldGrad, color:'#fff', border:'none',
                  borderRadius:'8px', padding:'11px', fontWeight:'600',
                  fontSize:'14px', cursor:'pointer', fontFamily:"'Poppins',sans-serif",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? '⏳ Saving…' : '💾 Save Changes'}
              </button>
              <button
                onClick={() => { setEditing(false); setForm({ ...business }); }}
                style={{
                  padding:'11px 18px', background:'transparent', border:`1.5px solid ${C.border}`,
                  borderRadius:'8px', cursor:'pointer', fontFamily:"'Poppins',sans-serif",
                  fontSize:'14px', color:C.muted,
                }}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditing(true)}
                style={{
                  flex:1, background:C.goldGrad, color:'#fff', border:'none',
                  borderRadius:'8px', padding:'11px', fontWeight:'600',
                  fontSize:'14px', cursor:'pointer', fontFamily:"'Poppins',sans-serif",
                }}
              >
                ✏️ Edit Business
              </button>
              <button
                onClick={handleClose}
                style={{
                  padding:'11px 18px', background:'transparent', border:`1.5px solid ${C.border}`,
                  borderRadius:'8px', cursor:'pointer', fontFamily:"'Poppins',sans-serif",
                  fontSize:'14px', color:C.muted,
                }}
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}