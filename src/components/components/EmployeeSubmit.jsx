import { useState } from 'react';
import { parsePoolExcelFile } from '../utils/clinicUtils';
import { batchUploadClinics } from '../poolAPI';

const C = {
  dark:'#231F20', gold:'#8E793E', goldLight:'#AD974F',
  goldGrad:'linear-gradient(135deg, #8E793E 0%, #AD974F 100%)',
  white:'#fff', bg:'#f8f7f5', border:'#e8e2d8', muted:'#888',
  success:'#2E7D32', error:'#C62828',
};

const TEMPLATE_LINK =
  'https://docs.google.com/spreadsheets/d/1SIMR_fMNIQ9fh8IksoeglS0MGFCUQBT3IcuSMwyhjEU/edit?gid=0#gid=0';

export default function EmployeeSubmit({ pool, onRefresh, onToast, user }) {
  const [excelFile,    setExcelFile]    = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [note,         setNote]         = useState('');
  const [dragOver,     setDragOver]     = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [mergeResult,  setMergeResult]  = useState(null); // { updated, added, unchanged }
  const [colorInfo,    setColorInfo]    = useState(null); // color-inferred count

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

      // 🔍 DEBUG: Log the imported rows
      console.log('=== SUBMIT DEBUG ===');
      console.log('Imported rows count:', rows.length);
      console.log('First row from parser:', rows[0]);
      console.log('First row emailSent:', rows[0]?.emailSent);
      console.log('First row emailNotes:', rows[0]?.emailNotes);

      const colorInferred = rows.filter(r => r._colorInferred).length;
      if (colorInferred > 0) {
        setColorInfo(colorInferred);
      }

      // Prepare clinics for batch upload
      const clinicsToUpload = rows.map(row => ({
        medicalCenterName: row.medicalCenterName || row['Medical Center Name'] || '',
        state: row.state || row['State'] || '',
        mainPhone: row.mainPhone || row['Main Phone Number'] || '',
        email: row.email || row['Email'] || '',
        numberOfDoctors: row.numberOfDoctors || row['Number of Doctors'] || '',
        workingHours: row.workingHours || row['Working Hours'] || '',
        ownerName: row.ownerName || row['Owner Name'] || '',
        ownerDirectNumber: row.ownerDirectNumber || row['Owner Direct Number'] || '',
        practiceManagerName: row.practiceManagerName || row['Practice Manager Name'] || '',
        practiceManagerDirectNumber: row.practiceManagerDirectNumber || row['Practice Manager Direct Number'] || '',
        otherDecisionMaker: row.otherDecisionMaker || row['Other Decision Maker'] || '',
        position: row.position || row['Position'] || '',
        otherDecisionMakerNumber: row.otherDecisionMakerNumber || row['Other Decision Maker Number'] || '',
        response: row.response || row['Response'] || '',
        status: row.status || row['Status'] || '',
        notes: row.notes || row['Notes'] || '',
        caller: row.caller || row['Caller'] || '',
        emailSent: row.emailSent || row['Email Sent'] || '',
        emailNotes: row.emailNotes || row['Email Notes'] || '',
        numberIsNotWorking: row.numberIsNotWorking || row['Number is Not working'] || '',
      }));

      // 🔍 DEBUG: Log the clinics to upload
      console.log('=== CLINICS TO UPLOAD DEBUG ===');
      console.log('First clinic:', clinicsToUpload[0]);
      console.log('First clinic emailSent:', clinicsToUpload[0]?.emailSent);
      console.log('First clinic emailNotes:', clinicsToUpload[0]?.emailNotes);

      // ✅ BATCH UPLOAD - 1 API call for ALL clinics
      if (clinicsToUpload.length > 0) {
        await batchUploadClinics(clinicsToUpload);
      }
      
      const addedCount = clinicsToUpload.length;

      setMergeResult({ updated: 0, added: addedCount, unchanged: 0 });

      onRefresh();
      onToast(
        `✅ Import complete: ${addedCount} new clinics added`,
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
        .submit-input:focus { border-color:${C.gold} !important; box-shadow:0 0 0 3px rgba(142,121,62,0.12); }
        .submit-file-box:hover { border-color:${C.gold} !important; background:#fdf8ec !important; }
        .submit-file-box.drag-over { border-color:${C.gold} !important; background:#fdf3d7 !important; }
      `}</style>

      {/* Import Card */}
      <div style={{
        background:C.white, borderRadius:'18px', padding:'28px',
        boxShadow:'0 3px 24px rgba(0,0,0,0.08)', borderTop:`4px solid ${C.gold}`,
        border:`1px solid rgba(142,121,62,0.15)`, borderTopWidth:'4px',
      }}>
        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'20px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
          📤 Import / Merge Pool Data
        </h2>
        <p style={{ fontSize:'13px', color:C.muted, margin:'0 0 24px', lineHeight:'1.6' }}>
          Upload an Excel file (including colour-coded SharePoint exports). Rows will be matched on
          <strong> Clinic Name + Phone</strong> and merged into the master pool.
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
              boxShadow:'0 4px 12px rgba(142,121,62,0.3)',
            }}
          >
            📥 Download Template
          </a>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>

          {/* Date */}
          <div>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.gold, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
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
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.gold, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
              📎 Excel / SharePoint File
            </label>
            <div
              className={`submit-file-box${dragOver ? ' drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById('pool-file-upload').click()}
              style={{
                border:`2px dashed ${C.border}`, borderRadius:'12px', padding:'28px',
                textAlign:'center', background:'#fafaf8', cursor:'pointer',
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
                  <p style={{ margin:'8px 0 0', fontSize:'11px', color:C.goldLight }}>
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
            background:'linear-gradient(135deg,#fdf8ec,#fef6e0)', border:`1px solid rgba(142,121,62,0.3)`,
            borderRadius:'10px', padding:'14px 16px', fontSize:'12px', color:C.dark, lineHeight:'1.6',
          }}>
            <strong style={{ color:C.gold }}>🎨 SharePoint Colour Extraction</strong>
            <br />
            The importer will automatically read cell background colours from SharePoint files:
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 16px', marginTop:'8px' }}>
              {[
                ['🟢 Green', 'Response = Positive'],
                ['🔴 Red', 'Response = Negative'],
                ['🟡 Yellow', 'Status = Waiting for manager'],
                ['🔵 Blue', 'Status = Presentation positive'],
                ['🟣 Purple', 'Status = Deal closed'],
                ['🟠 Orange', 'Status = Subscribed'],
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
            <label style={{ display:'block', fontSize:'11px', fontWeight:'700', color:C.gold, textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:'6px' }}>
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
              boxShadow: excelFile && !loading ? '0 4px 16px rgba(142,121,62,0.35)' : 'none',
              transition:'all 0.2s',
            }}
          >
            {loading ? '⏳ Importing & Merging…' : '🚀 Import & Merge into Pool'}
          </button>
        </form>
      </div>

      {/* ── Merge Result Card ── */}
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
            <div style={{ fontSize:'12px', color:C.goldLight, background:'#fdf8ec', padding:'10px 14px', borderRadius:'8px' }}>
              🎨 <strong>{colorInfo}</strong> row{colorInfo !== 1 ? 's' : ''} had Response/Status auto-populated from SharePoint cell colours.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
