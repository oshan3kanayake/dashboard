import { useState } from 'react';
import { parsePoolExcelFile } from '../utils/clinicUtils';
import { batchUploadBusinesses } from '../poolAPI';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D', goldLight:'#87CEEB',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white:'#fff', bg:'#F5F0E6', border:'#d4cfc6', muted:'#888',
  success:'#2E7D32', error:'#C62828',
  navy:'#1B2A4A', teal:'#2A7D7D', sky:'#87CEEB',
};

const TEMPLATE_LINK =
  'https://docs.google.com/spreadsheets/d/1zJJB2KftdokqQoa6Nr67Jrpb1jKZjXpqvxlRos0JM3A/edit?gid=0#gid=0';

export default function EmployeeSubmit({ pool, onRefresh, onToast, user }) {
  const [excelFile,    setExcelFile]    = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [note,         setNote]         = useState('');
  const [dragOver,     setDragOver]     = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [mergeResult,  setMergeResult]  = useState(null);
  const [colorInfo,    setColorInfo]    = useState(null);
  const [showGuidance, setShowGuidance] = useState(false);

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) { setExcelFile(file); setMergeResult(null); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!excelFile) { onToast('⚠️ Please select a file', 'warning'); return; }

    setLoading(true);
    setMergeResult(null);
    setColorInfo(null);

    try {
      // Parse Excel — includes SharePoint color extraction
      const rows = await parsePoolExcelFile(excelFile);

      console.log('=== SUBMIT DEBUG ===');
      console.log('Imported rows count:', rows.length);
      console.log('First row from parser:', rows[0]);

      const colorInferred = rows.filter(r => r._colorInferred).length;
      if (colorInferred > 0) {
        setColorInfo(colorInferred);
      }

      // Prepare businesses for batch upload
      const businessesToUpload = rows.map(row => ({
        businessName: row.businessName || row['Business Name'] || '',
        industry: row.industry || row['Industry'] || '',
        country: row.country || row['Country'] || '',
        city: row.city || row['City'] || '',
        tel: row.tel || row['Tel'] || '',
        email: row.email || row['Email'] || '',
        ownerOriented: row.ownerOriented || row['Owner-Orineted'] || '',
        workingHours: row.workingHours || row['Working Hours'] || '',
        ownerName: row.ownerName || row['Owner Name'] || '',
        managerName: row.managerName || row['Manager Name'] || '',
        response: row.response || row['Response'] || '',
        proposalSent: row.proposalSent || row['Proposal Sent'] || '',
        proposalAccepted: row.proposalAccepted || row['Proposal Accepted'] || '',
        paid: row.paid || row['Paid'] || '',
        paidDate: row.paidDate || row['Paid Date'] || '',
        caller: row.caller || row['Caller'] || (user ? user.name || '' : ''),
        engineersInvolved: row.engineersInvolved || row['Engineers Involved'] || '',
        numberIsNotWorking: row.numberIsNotWorking || row['Number is Not working'] || '',
        domain: row.domain || row['Domain'] || '',
        renewalDate: row.renewalDate || row['Renewal Date'] || '',
        googleLink: row.googleLink || row['Google Link'] || '',
        notes: row.notes || row['Notes'] || '',
      }));

      console.log('=== BUSINESSES TO UPLOAD DEBUG ===');
      console.log('First business:', businessesToUpload[0]);

      // ✅ BATCH UPLOAD - 1 API call for ALL businesses
      if (businessesToUpload.length > 0) {
        await batchUploadBusinesses(businessesToUpload);
      }
      
      const addedCount = businessesToUpload.length;

      setMergeResult({ updated: 0, added: addedCount, unchanged: 0 });

      onRefresh();
      onToast(
        `✅ Import complete: ${addedCount} new businesses added`,
        'success'
      );
      setExcelFile(null);
      setNote('');
      setSelectedDate('');
      const fi = document.getElementById('pool-file-upload');
      if (fi) fi.value = '';
    } catch (err) {
      console.error(err);
      onToast(`❌ Import failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width:'100%', padding:'10px 14px', border:`1.5px solid ${C.border}`,
    borderRadius:'8px', fontSize:'14px', fontFamily:"'Poppins',sans-serif",
    color:C.dark, background:'#fafaf8', boxSizing:'border-box',
    outline:'none', transition:'border-color 0.2s',
  };

  return (
    <div style={{ fontFamily:"'Poppins',sans-serif", maxWidth:'680px', margin:'0 auto' }}>
      <style>{`
        .submit-input:focus { border-color:#2A7D7D !important; box-shadow:0 0 0 3px rgba(42,125,125,0.12); }
        .submit-file-box:hover { border-color:#2A7D7D !important; background:#eef7f7 !important; }
        .submit-file-box.drag-over { border-color:#2A7D7D !important; background:#d9f0f0 !important; }
      `}</style>

      {/* Import Card */}
      <div style={{
        background:C.white, borderRadius:'18px', padding:'28px',
        boxShadow:'0 3px 24px rgba(27,42,74,0.08)', borderTop:`4px solid ${C.teal}`,
        border:`1px solid rgba(42,125,125,0.15)`, borderTopWidth:'4px',
      }}>
        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'20px', fontWeight:'700', color:C.navy, margin:'0 0 4px' }}>
          📤 Import / Merge Business Data
        </h2>
        <p style={{ fontSize:'13px', color:C.muted, margin:'0 0 24px', lineHeight:'1.6' }}>
          Upload an Excel file (including colour-coded SharePoint exports). Rows will be matched on
          <strong> Business Name + Tel</strong> and merged into the master pool.
        </p>

        {/* Buttons */}
        <div style={{ display:'flex', gap:'10px', marginBottom:'22px', flexWrap:'wrap' }}>
          <a
            href={TEMPLATE_LINK}
            target="_blank"
            rel="noreferrer"
            style={{
              background:C.goldGrad, color:'#fff', border:'none', borderRadius:'8px',
              padding:'9px 18px', fontSize:'13px', fontWeight:'600',
              fontFamily:"'Poppins',sans-serif", cursor:'pointer', textDecoration:'none',
              display:'inline-flex', alignItems:'center', gap:'6px',
              boxShadow:'0 4px 12px rgba(42,125,125,0.3)',
            }}
          >
            📥 Download Template
          </a>
          <button
            onClick={() => setShowGuidance(true)}
            style={{
              background:'transparent', color:C.teal, border:`1.5px solid ${C.teal}`,
              borderRadius:'8px', padding:'9px 18px', fontSize:'13px', fontWeight:'600',
              fontFamily:"'Poppins',sans-serif", cursor:'pointer',
              display:'inline-flex', alignItems:'center', gap:'6px',
            }}
          >
            📖 Guidance
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>

          {/* Date */}
          <div>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.teal, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
              📅 Report Date
            </label>
            <input
              type="date"
              className="submit-input"
              style={inputStyle}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          {/* File dropzone */}
          <div>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.teal, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
              📎 Excel / SharePoint File
            </label>
            <div
              className={`submit-file-box${dragOver ? ' drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById('pool-file-upload').click()}
              style={{
                border:`2px dashed ${C.teal}`, borderRadius:'12px', padding:'28px',
                textAlign:'center', background:'#f5f0e6', cursor:'pointer',
                transition:'all 0.2s',
              }}
            >
              {excelFile ? (
                <div>
                  <span style={{ fontSize:'28px' }}>📊</span>
                  <p style={{ margin:'8px 0 0', fontWeight:'600', color:C.dark, fontSize:'14px' }}>{excelFile.name}</p>
                  <p style={{ margin:'4px 0 0', fontSize:'12px', color:C.muted }}>{(excelFile.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div>
                  <span style={{ fontSize:'36px' }}>📁</span>
                  <p style={{ margin:'10px 0 4px', fontWeight:'600', color:C.dark, fontSize:'14px' }}>
                    Drop your Excel file here
                  </p>
                  <p style={{ margin:0, fontSize:'12px', color:C.muted }}>or click to browse (.xlsx, .xls)</p>
                  <p style={{ margin:'8px 0 0', fontSize:'11px', color:C.teal }}>
                    ✨ SharePoint color-coded files are supported
                  </p>
                </div>
              )}
            </div>
            <input
              id="pool-file-upload"
              type="file"
              accept=".xlsx,.xls"
              style={{ display:'none' }}
              onChange={(e) => { setExcelFile(e.target.files[0] || null); setMergeResult(null); }}
            />
          </div>

          {/* SharePoint color info */}
          <div style={{
            background:'linear-gradient(135deg,#eef7f7,#e0f0f0)', border:`1px solid rgba(42,125,125,0.3)`,
            borderRadius:'10px', padding:'14px 16px', fontSize:'12px', color:C.dark, lineHeight:'1.6',
          }}>
            <strong style={{ color:C.teal }}>🎨 SharePoint Colour Extraction</strong>
            <br />
            The importer will automatically read cell background colours from SharePoint files:
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 16px', marginTop:'8px' }}>
              {[
                ['🟢 Green', 'Response = Positive'],
                ['🔴 Red', 'Response = Negative'],
                ['🟡 Yellow', 'Proposal Sent = Yes'],
                ['🔵 Blue', 'Proposal Accepted = Yes'],
                ['🟣 Purple', 'Paid = Yes'],
                ['🟠 Orange', 'Paid = Pending'],
              ].map(([color, label]) => (
                <span key={color}><strong>{color}</strong> → {label}</span>
              ))}
            </div>
            <div style={{ marginTop:'8px', fontSize:'11px', color:C.muted }}>
              If both a colour and a text value exist in the same row, the text value takes priority.
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.teal, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
              📝 Note (optional)
            </label>
            <textarea
              className="submit-input"
              style={{ ...inputStyle, minHeight:'80px', resize:'vertical' }}
              placeholder="Any notes about this import…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !excelFile}
            style={{
              background: (!excelFile || loading) ? '#ccc' : C.goldGrad,
              color:'#fff', border:'none', borderRadius:'10px',
              padding:'13px', fontWeight:'700', fontSize:'15px',
              cursor: (!excelFile || loading) ? 'not-allowed' : 'pointer',
              fontFamily:"'Poppins',sans-serif",
              boxShadow: excelFile && !loading ? '0 4px 16px rgba(42,125,125,0.35)' : 'none',
              transition:'all 0.2s',
            }}
          >
            {loading ? '⏳ Importing & Merging…' : '🚀 Import & Merge into Pool'}
          </button>
        </form>
      </div>

      {mergeResult && (
        <div style={{
          marginTop:'20px', background:C.white, borderRadius:'14px',
          padding:'22px', boxShadow:'0 2px 16px rgba(0,0,0,0.07)',
          border:`1px solid #A5D6A7`, borderTop:`4px solid #4CAF50`,
        }}>
          <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 16px' }}>
            ✅ Import Summary
          </h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px', marginBottom: colorInfo ? '16px' : 0 }}>
            {[
              { label:'Updated', value: mergeResult.updated, color:'#1565C0', bg:'#E3F2FD' },
              { label:'Added',   value: mergeResult.added,   color:'#2E7D32', bg:'#E8F5E9' },
              { label:'Unchanged', value: mergeResult.unchanged, color:C.muted, bg:C.bg },
            ].map(({ label, value, color, bg }) => (
              <div key={label} style={{
                textAlign:'center', background:bg, borderRadius:'10px', padding:'14px',
              }}>
                <div style={{ fontFamily:"'Playfair Display',serif", fontSize:'28px', fontWeight:'700', color }}>{value}</div>
                <div style={{ fontSize:'11px', fontWeight:'700', color, textTransform:'uppercase', letterSpacing:'0.7px' }}>{label}</div>
              </div>
            ))}
          </div>
          {colorInfo && (
            <div style={{ fontSize:'12px', color:C.teal, background:'#eef7f7', padding:'10px 14px', borderRadius:'8px' }}>
              🎨 <strong>{colorInfo}</strong> row{colorInfo !== 1 ? 's' : ''} had Response/Status auto-populated from SharePoint cell colours.
            </div>
          )}
        </div>
      )}

      {/* ── Employee Guidance Modal ── */}
      {showGuidance && (
        <div
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, padding: '20px',
          }}
          onClick={() => setShowGuidance(false)}
        >
          <div
            style={{
              background: 'white', borderRadius: '16px', padding: '36px',
              maxWidth: '640px', width: '100%', maxHeight: '85vh', overflowY: 'auto',
              borderTop: `6px solid ${C.teal}`,
              boxShadow: '0 20px 60px rgba(27,42,74,0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: '700', color: C.navy, margin: 0 }}>
                📋 Excel Column Guidance - Employee
              </h2>
              <button
                onClick={() => setShowGuidance(false)}
                style={{ background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: '#999' }}
              >✕</button>
            </div>

            <div style={{ fontFamily: "'Poppins', sans-serif", color: '#333', fontSize: '13px', lineHeight: '1.7' }}>
              <p style={{ marginBottom: '16px', color: '#555' }}>
                Use this template to submit your daily business outreach data. Each row represents one business.
              </p>

              <div style={{ fontWeight: '700', color: C.teal, marginBottom: '12px', fontSize: '14px' }}>📋 COLUMN GUIDELINES:</div>

              {[
                ['🏢 Business Name', 'Name of the business you contacted'],
                ['🏭 Industry', 'Industry type (Healthcare, Tech, etc.)'],
                ['🌍 Country', 'Country where the business is located'],
                ['🏙️ City', 'City where the business is located'],
                ['📞 Tel', 'Phone number of the business'],
                ['📧 Email', 'Email address'],
                ['👤 Owner-Oriented', 'Any notes about the owner'],
                ['🕐 Working Hours', 'Business working hours'],
                ['👔 Owner Name', "Owner's full name"],
                ['👤 Manager Name', "Manager's full name"],
                ['✅ Response', 'Type "positive" or "negative" (case insensitive)\n\u2022 positive = call went well, business is a lead\n\u2022 negative = call went badly, business is a dead lead'],
                ['📤 Proposal Sent', 'Type "Yes" or "No" (case insensitive)\n\u2022 Yes = a proposal was sent\n\u2022 No = no proposal was sent'],
                ['📥 Proposal Accepted', 'Type "Yes" or "No" (case insensitive)\n\u2022 Yes = the proposal was accepted\n\u2022 No = the proposal was rejected'],
                ['💰 Paid', 'Type "Yes", "No", or "Pending" (case insensitive)\n\u2022 Yes = payment received\n\u2022 No = payment not received\n\u2022 Pending = awaiting payment'],
                ['📅 Paid Date', 'Date when payment was received'],
                ['📞 Caller', 'Your name (Sachin, Hiruna, Aabid, etc.)'],
                ['🔧 Engineers Involved', 'Names of engineers involved'],
                ['📞 Number is Not working', 'Type "Yes" or "No" (case insensitive)'],
                ['🌐 Domain', 'Business website domain'],
                ['📅 Renewal Date', 'Domain renewal date'],
                ['🔗 Google Link', 'Google Maps link'],
                ['📝 Notes', 'Any additional comments'],
              ].map(([col, desc]) => (
                <div key={col} style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ fontWeight: '700', color: C.navy, marginBottom: '2px' }}>{col}</div>
                  <div style={{ color: '#555', whiteSpace: 'pre-line', fontSize: '12px' }}>{desc}</div>
                </div>
              ))}

              <div style={{ marginTop: '16px', padding: '12px 16px', background: '#eef7f7', borderRadius: '8px', border: `1px solid ${C.teal}` }}>
                <span style={{ fontSize: '13px', color: C.teal, fontWeight: '600' }}>
                  💡 TIP: All keywords are case-insensitive. "Positive" = "POSITIVE" = "positive"
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}