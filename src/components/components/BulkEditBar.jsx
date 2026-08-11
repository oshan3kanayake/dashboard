import { useState } from 'react';
import { RESPONSES, STATUSES } from '../utils/clinicUtils';
import { bulkUpdateClinics } from '../poolAPI';

const C = {
  dark:'#231F20', gold:'#8E793E',
  goldGrad:'linear-gradient(135deg, #8E793E 0%, #AD974F 100%)',
  white:'#fff', border:'#e8e2d8', muted:'#888',
};

export default function BulkEditBar({ selectedNames, onDone, onToast, onClear }) {
  const [response, setResponse]   = useState('');
  const [status, setStatus]       = useState('');
  const [applying, setApplying]   = useState(false);

  const count = selectedNames.length;

  const handleApply = async () => {
    if (!response && !status) {
      onToast('⚠️ Select at least one field to update', 'warning');
      return;
    }
    setApplying(true);
    try {
      const updates = {};
      if (response) updates.response = response;
      if (status)   updates.status   = status;
      const { success, failed } = await bulkUpdateClinics(selectedNames, updates);
      onToast(
        failed > 0
          ? `⚠️ Updated ${success}, ${failed} failed`
          : `✅ Updated ${success} clinics`,
        failed > 0 ? 'warning' : 'success'
      );
      setResponse(''); setStatus('');
      onDone();
    } catch {
      onToast('❌ Bulk update failed', 'error');
    } finally {
      setApplying(false);
    }
  };

  const sel = { padding:'8px 12px', border:`1.5px solid ${C.border}`, borderRadius:'8px',
    fontSize:'13px', fontFamily:"'Poppins',sans-serif", color:C.dark, background:C.white, cursor:'pointer' };

  return (
    <>
      <style>{`
        .bulk-bar { animation: bulkSlideUp 0.25s ease; }
        @keyframes bulkSlideUp { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
      `}</style>
      <div
        className="bulk-bar"
        style={{
          position:'fixed', bottom:0, left:0, right:0,
          background:`linear-gradient(135deg, ${C.dark} 0%, #2d2626 100%)`,
          padding:'14px 24px', zIndex:900,
          display:'flex', alignItems:'center', gap:'16px', flexWrap:'wrap',
          boxShadow:'0 -4px 24px rgba(0,0,0,0.25)',
        }}
      >
        <div style={{ fontFamily:"'Poppins',sans-serif", color:'#AD974F', fontWeight:'700', fontSize:'14px', flexShrink:0 }}>
          ✓ {count} row{count !== 1 ? 's' : ''} selected
        </div>

        <div style={{ width:'1px', height:'24px', background:'rgba(255,255,255,0.15)', flexShrink:0 }} />

        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'12px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Set Response:
        </label>
        <select style={sel} value={response} onChange={(e) => setResponse(e.target.value)}>
          <option value="">— unchanged —</option>
          <option value="">— blank —</option>
          {RESPONSES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'12px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Set Status:
        </label>
        <select style={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">— unchanged —</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <div style={{ display:'flex', gap:'10px', marginLeft:'auto' }}>
          <button
            onClick={handleApply}
            disabled={applying}
            style={{
              background:C.goldGrad, color:'#fff', border:'none', borderRadius:'8px',
              padding:'9px 20px', fontWeight:'700', fontSize:'13px',
              cursor:'pointer', fontFamily:"'Poppins',sans-serif",
              opacity: applying ? 0.7 : 1,
            }}
          >
            {applying ? '⏳ Applying…' : '⚡ Apply to All'}
          </button>
          <button
            onClick={onClear}
            style={{
              background:'transparent', color:'rgba(255,255,255,0.6)', border:'1px solid rgba(255,255,255,0.25)',
              borderRadius:'8px', padding:'9px 16px', fontSize:'13px',
              cursor:'pointer', fontFamily:"'Poppins',sans-serif",
            }}
          >
            Deselect All
          </button>
        </div>
      </div>
    </>
  );
}
