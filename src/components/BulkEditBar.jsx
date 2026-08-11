import { useState } from 'react';
import { RESPONSES, YES_NO, YES_NO_PENDING } from '../utils/clinicUtils';
import { bulkUpdateClinics } from '../poolAPI';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white:'#fff', border:'#d4cfc6', muted:'#888',
  navy:'#1B2A4A', teal:'#2A7D7D', sky:'#87CEEB',
};

export default function BulkEditBar({ selectedNames, onDone, onToast, onClear }) {
  const [response, setResponse]         = useState('');
  const [proposalSent, setProposalSent] = useState('');
  const [proposalAccepted, setProposalAccepted] = useState('');
  const [paid, setPaid]                 = useState('');
  const [numberIsNotWorking, setNumberIsNotWorking] = useState('');
  const [applying, setApplying]         = useState(false);

  const count = selectedNames.length;

  const handleApply = async () => {
    if (!response && !proposalSent && !proposalAccepted && !paid && !numberIsNotWorking) {
      onToast('⚠️ Select at least one field to update', 'warning');
      return;
    }
    setApplying(true);
    try {
      const updates = {};
      if (response) updates.response = response;
      if (proposalSent) updates.proposalSent = proposalSent;
      if (proposalAccepted) updates.proposalAccepted = proposalAccepted;
      if (paid) updates.paid = paid;
      if (numberIsNotWorking) updates.numberIsNotWorking = numberIsNotWorking;
      
      const { success, failed } = await bulkUpdateClinics(selectedNames, updates);
      onToast(
        failed > 0
          ? `⚠️ Updated ${success}, ${failed} failed`
          : `✅ Updated ${success} businesses`,
        failed > 0 ? 'warning' : 'success'
      );
      setResponse(''); setProposalSent(''); setProposalAccepted(''); setPaid(''); setNumberIsNotWorking('');
      onDone();
    } catch {
      onToast('❌ Bulk update failed', 'error');
    } finally {
      setApplying(false);
    }
  };

  const sel = { 
    padding:'8px 12px', border:`1.5px solid ${C.border}`, borderRadius:'8px',
    fontSize:'13px', fontFamily:"'Poppins',sans-serif", color:C.dark, background:C.white, cursor:'pointer' 
  };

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
          background:`linear-gradient(135deg, ${C.navy} 0%, #0f1d35 100%)`,
          padding:'14px 24px', zIndex:900,
          display:'flex', alignItems:'center', gap:'12px', flexWrap:'wrap',
          boxShadow:'0 -4px 24px rgba(27,42,74,0.3)',
        }}
      >
        <div style={{ fontFamily:"'Poppins',sans-serif", color:C.sky, fontWeight:'700', fontSize:'14px', flexShrink:0 }}>
          ✓ {count} row{count !== 1 ? 's' : ''} selected
        </div>

        <div style={{ width:'1px', height:'24px', background:'rgba(255,255,255,0.15)', flexShrink:0 }} />

        {/* Response */}
        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Response:
        </label>
        <select style={sel} value={response} onChange={(e) => setResponse(e.target.value)}>
          <option value="">— unchanged —</option>
          {RESPONSES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        {/* Proposal Sent */}
        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Sent:
        </label>
        <select style={sel} value={proposalSent} onChange={(e) => setProposalSent(e.target.value)}>
          <option value="">— unchanged —</option>
          {YES_NO.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        {/* Proposal Accepted */}
        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Accepted:
        </label>
        <select style={sel} value={proposalAccepted} onChange={(e) => setProposalAccepted(e.target.value)}>
          <option value="">— unchanged —</option>
          {YES_NO.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        {/* Paid */}
        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Paid:
        </label>
        <select style={sel} value={paid} onChange={(e) => setPaid(e.target.value)}>
          <option value="">— unchanged —</option>
          {YES_NO_PENDING.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>

        {/* Number Not Working */}
        <label style={{ color:'rgba(255,255,255,0.7)', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.7px', flexShrink:0 }}>
          Phone Not Working:
        </label>
        <select style={sel} value={numberIsNotWorking} onChange={(e) => setNumberIsNotWorking(e.target.value)}>
          <option value="">— unchanged —</option>
          {YES_NO.map((r) => <option key={r} value={r}>{r}</option>)}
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