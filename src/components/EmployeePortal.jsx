import { useState, useEffect } from 'react';
import { parseExcelFile } from '../excelParser';
import { addSubmission } from '../googleSheets';

/* ─── ONLY this constant was changed per Task 1 ─────────────────── */
const TEMPLATE_LINK =
  'https://docs.google.com/spreadsheets/d/1SIMR_fMNIQ9fh8IksoeglS0MGFCUQBT3IcuSMwyhjEU/edit?gid=0#gid=0';

const SUBMISSIONS_API = 'https://sheetdb.io/api/v1/d1v2oxj6dz7u1';

/* ─── Guidance modal content ─────────────────────────────────────── */
const GUIDANCE_COLUMNS = [
  { icon: '🏥', label: 'Medical Center Name',              desc: 'Name of the medical center you contacted' },
  { icon: '📍', label: 'State',                           desc: 'State where the medical center is located' },
  { icon: '📞', label: 'Main Phone Number',               desc: 'Main phone number of the center' },
  { icon: '📧', label: 'Email',                           desc: 'Email address' },
  { icon: '👨‍⚕️', label: 'Number of Doctors',             desc: 'How many doctors work there' },
  { icon: '🕐', label: 'Working Hours',                   desc: 'Clinic working hours' },
  { icon: '👤', label: 'Owner Name',                      desc: "Owner's name" },
  { icon: '📱', label: 'Owner Direct Number',             desc: "Owner's direct phone" },
  { icon: '👔', label: 'Practice Manager Name',           desc: "Practice manager's name" },
  { icon: '📱', label: 'Practice Manager Direct Number',  desc: "Practice manager's phone" },
  { icon: '👥', label: 'Other Decision Maker',            desc: 'Any other decision maker' },
  { icon: '💼', label: 'Position',                        desc: 'Their position' },
  { icon: '📱', label: 'Other Decision Maker Number',     desc: 'Their phone' },
  { icon: '✅', label: 'Response',                        desc: 'Type "positive" or "negative" (case insensitive)\n   • positive = call was answered and went well\n   • negative = call was unanswered or went badly' },
  { icon: '📊', label: 'Status',                          desc: 'For positive calls only. Choose one:\n   • waiting for manager\n   • presentation positive\n   • deal closed\n   • subscribed' },
  { icon: '📝', label: 'Notes',                           desc: 'Any additional comments' },
];

/* ─── Inline style tokens ────────────────────────────────────────── */
const C = {
  dark:        '#231F20',
  gold:        '#8E793E',
  goldLight:   '#AD974F',
  goldGrad:    'linear-gradient(135deg, #8E793E 0%, #AD974F 100%)',
  bg:          '#EAEAEA',
  white:       '#FFFFFF',
  success:     '#2E7D32',
  error:       '#C62828',
  border:      '#e0dbd0',
  muted:       '#9e9a94',
};

/* ─── Reusable style objects ─────────────────────────────────────── */
const S = {
  page: {
    minHeight: '100vh',
    background: C.bg,
    fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
    padding: '24px 16px',
    animation: 'ep-fadeIn 0.4s ease',
  },
  container: {
    maxWidth: '900px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  card: {
    background: C.white,
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 2px 18px rgba(35,31,32,0.08)',
    borderTop: `4px solid ${C.gold}`,
    border: `1px solid rgba(142,121,62,0.15)`,
    borderTopWidth: '4px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '4px',
    flexWrap: 'wrap',
    gap: '10px',
  },
  welcomeHeading: {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: '22px',
    fontWeight: '700',
    color: C.dark,
    margin: 0,
    letterSpacing: '0.3px',
  },
  subText: {
    fontSize: '13px',
    color: C.muted,
    margin: '4px 0 0',
  },
  avatar: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: C.goldGrad,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: C.white,
    fontWeight: '700',
    fontSize: '16px',
    flexShrink: 0,
    boxShadow: '0 4px 12px rgba(142,121,62,0.35)',
  },
  btnGold: {
    background: C.goldGrad,
    color: C.white,
    border: 'none',
    borderRadius: '8px',
    padding: '9px 18px',
    fontSize: '13px',
    fontWeight: '600',
    fontFamily: "'Poppins', sans-serif",
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    boxShadow: '0 4px 12px rgba(142,121,62,0.3)',
  },
  btnDanger: {
    background: 'transparent',
    color: C.error,
    border: `1.5px solid ${C.error}`,
    borderRadius: '8px',
    padding: '9px 18px',
    fontSize: '13px',
    fontWeight: '600',
    fontFamily: "'Poppins', sans-serif",
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  btnOutline: {
    background: 'transparent',
    color: C.gold,
    border: `1.5px solid ${C.gold}`,
    borderRadius: '8px',
    padding: '9px 18px',
    fontSize: '13px',
    fontWeight: '600',
    fontFamily: "'Poppins', sans-serif",
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease',
  },
  label: {
    display: 'block',
    fontSize: '12px',
    fontWeight: '600',
    color: C.dark,
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    border: `1.5px solid ${C.border}`,
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: "'Poppins', sans-serif",
    color: C.dark,
    background: '#fafaf8',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  },
  fileBox: {
    border: `2px dashed ${C.border}`,
    borderRadius: '12px',
    padding: '24px',
    textAlign: 'center',
    background: '#fafaf8',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
  },
  sectionTitle: {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: '17px',
    fontWeight: '700',
    color: C.dark,
    margin: '0 0 16px',
    paddingBottom: '8px',
    borderBottom: `2px solid`,
    borderImage: `linear-gradient(90deg, ${C.gold}, ${C.goldLight}) 1`,
  },
  statBadge: {
    background: 'linear-gradient(135deg, #fdf8ec, #fef6e0)',
    border: `1px solid rgba(142,121,62,0.25)`,
    borderRadius: '10px',
    padding: '12px 16px',
    textAlign: 'center',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: C.dark,
    lineHeight: 1,
  },
  statLabel: {
    fontSize: '10px',
    fontWeight: '600',
    color: C.gold,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginTop: '4px',
  },
};

/* ══════════════════════════════════════════════════════════════════
   EmployeePortal Component
══════════════════════════════════════════════════════════════════ */
export default function EmployeePortal({ user, onLogout }) {
  const [excelFile,    setExcelFile]    = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [note,         setNote]         = useState('');
  const [loading,      setLoading]      = useState(false);
  const [submissions,  setSubmissions]  = useState([]);
  const [showGuidance, setShowGuidance] = useState(false);
  const [dragOver,     setDragOver]     = useState(false);

  /* ── Load this employee's past submissions ── */
  useEffect(() => {
    const loadSubmissions = async () => {
      try {
        const response = await fetch(SUBMISSIONS_API);
        const data = await response.json();
        if (Array.isArray(data)) {
          const userSubs = data.filter(sub => sub.empId === user.empId && sub.id);
          setSubmissions(userSubs);
        }
      } catch (err) {
        console.error('Error loading submissions:', err);
      }
    };
    loadSubmissions();
  }, [user.empId]);

  /* ── Submit handler — original logic, not changed ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!excelFile || !selectedDate) {
      alert('Please select date and file');
      return;
    }

    setLoading(true);

    try {
      // Parse ALL rows from Excel
      const excelRows = await parseExcelFile(excelFile);

      let successCount = 0;

      // Save each row as a separate submission
      for (const rowData of excelRows) {
        const newSubmission = {
          id:                          `${Date.now()}_${Math.random()}`,
          empId:                       user.empId,
          date:                        selectedDate,
          note:                        rowData.notes || note,
          fileName:                    excelFile.name,
          submittedAt:                 new Date().toISOString(),
          // New medical center fields
          medicalCenterName:           rowData.medicalCenterName || '',
          state:                       rowData.state || '',
          mainPhone:                   rowData.mainPhone || '',
          email:                       rowData.email || '',
          numberOfDoctors:             rowData.numberOfDoctors || 0,
          workingHours:                rowData.workingHours || '',
          ownerName:                   rowData.ownerName || '',
          ownerDirectNumber:           rowData.ownerDirectNumber || '',
          practiceManagerName:         rowData.practiceManagerName || '',
          practiceManagerDirectNumber: rowData.practiceManagerDirectNumber || '',
          otherDecisionMaker:          rowData.otherDecisionMaker || '',
          position:                    rowData.position || '',
          otherDecisionMakerNumber:    rowData.otherDecisionMakerNumber || '',
          response:                    rowData.response || '',
          status:                      rowData.status || '',
          notes:                       rowData.notes || '',
        };

        const saved = await addSubmission(newSubmission);
        if (saved) successCount++;

        // Small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Reload submissions to show all new entries
      const response = await fetch(SUBMISSIONS_API);
      const data = await response.json();
      if (Array.isArray(data)) {
        const userSubs = data.filter(sub => sub.empId === user.empId && sub.id);
        setSubmissions(userSubs);
      }

      alert(`Successfully submitted ${successCount} of ${excelRows.length} rows!`);
      setExcelFile(null);
      setNote('');
      setSelectedDate('');
      const fileInput = document.getElementById('file-upload');
      if (fileInput) fileInput.value = '';

    } catch (error) {
      console.error('Error:', error);
      alert('Error reading Excel file');
    } finally {
      setLoading(false);
    }
  };

  /* ── Helpers ── */
  const initials = (user.name || user.empId || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const totalCalls   = submissions.reduce((sum, s) => sum + (parseInt(s.totalCalls) || 0), 0);
  const totalDeals   = submissions.reduce((sum, s) => sum + (parseInt(s.dealClosed) || 0), 0);
  const totalAnswered = submissions.reduce((sum, s) => sum + (parseInt(s.answered) || 0), 0);

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) setExcelFile(file);
  };

  /* ══════════ Render ══════════ */
  return (
    <>
      {/* Keyframe injection */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');
        @keyframes ep-fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .ep-btn-gold:hover  { filter: brightness(1.1); transform: scale(1.02); box-shadow: 0 6px 20px rgba(142,121,62,0.45) !important; }
        .ep-btn-outline:hover { background: #8E793E !important; color: #fff !important; }
        .ep-btn-danger:hover  { background: #C62828 !important; color: #fff !important; }
        .ep-input:focus { border-color: #8E793E !important; box-shadow: 0 0 0 3px rgba(142,121,62,0.12); }
        .ep-file-box:hover { border-color: #8E793E !important; background: #fdf8ec !important; }
        .ep-file-box.drag-over { border-color: #8E793E !important; background: #fdf3d7 !important; }
        .ep-row:hover { background: #fdf9f0 !important; }
        .ep-modal-overlay { animation: ep-fadeIn 0.2s ease; }
      `}</style>

      <div style={S.page}>
        <div style={S.container}>

          {/* ── Header Card ── */}
          <div style={S.card}>
            <div style={S.cardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={S.avatar}>{initials}</div>
                <div>
                  <h1 style={S.welcomeHeading}>Welcome, {user.name || user.empId} 👋</h1>
                  <p style={S.subText}>Employee ID: {user.empId}{user.department ? ` · ${user.department}` : ''}</p>
                </div>
              </div>
              <button className="ep-btn-danger" style={S.btnDanger} onClick={onLogout}>
                ⏻ Logout
              </button>
            </div>
          </div>

          {/* ── Stats Row ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
            <div style={S.statBadge}>
              <div style={S.statValue}>{submissions.length}</div>
              <div style={S.statLabel}>Submissions</div>
            </div>
            <div style={S.statBadge}>
              <div style={S.statValue}>{totalCalls.toLocaleString()}</div>
              <div style={S.statLabel}>Total Calls</div>
            </div>
            <div style={S.statBadge}>
              <div style={S.statValue}>{totalDeals}</div>
              <div style={S.statLabel}>Deals Closed</div>
            </div>
          </div>

          {/* ── Upload Card ── */}
          <div style={S.card}>
            <h2 style={S.sectionTitle}>📤 Submit Daily Report</h2>

            {/* Template + Guidance buttons */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <a
                href={TEMPLATE_LINK}
                target="_blank"
                rel="noreferrer"
                className="ep-btn-gold"
                style={S.btnGold}
              >
                📥 Download Template
              </a>
              <button
                className="ep-btn-outline"
                style={S.btnOutline}
                onClick={() => setShowGuidance(true)}
              >
                📖 Guidance
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Date picker */}
              <div>
                <label htmlFor="date-picker" style={S.label}>📅 Report Date</label>
                <input
                  id="date-picker"
                  type="date"
                  className="ep-input"
                  style={S.input}
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  required
                />
              </div>

              {/* File upload */}
              <div>
                <label style={S.label}>📎 Excel File</label>
                <div
                  className={`ep-file-box${dragOver ? ' drag-over' : ''}`}
                  style={S.fileBox}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => document.getElementById('file-upload').click()}
                >
                  {excelFile ? (
                    <div>
                      <span style={{ fontSize: '28px' }}>📊</span>
                      <p style={{ margin: '8px 0 0', fontWeight: '600', color: C.dark, fontSize: '14px' }}>
                        {excelFile.name}
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: C.muted }}>
                        {(excelFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span style={{ fontSize: '32px' }}>📁</span>
                      <p style={{ margin: '8px 0 4px', fontWeight: '600', color: C.dark, fontSize: '14px' }}>
                        Drop your Excel file here
                      </p>
                      <p style={{ margin: 0, fontSize: '12px', color: C.muted }}>
                        or click to browse (.xlsx, .xls)
                      </p>
                    </div>
                  )}
                </div>
                <input
                  id="file-upload"
                  type="file"
                  accept=".xlsx,.xls"
                  style={{ display: 'none' }}
                  onChange={e => setExcelFile(e.target.files[0] || null)}
                />
              </div>

              {/* Note */}
              <div>
                <label htmlFor="note-input" style={S.label}>📝 Note (optional)</label>
                <textarea
                  id="note-input"
                  className="ep-input"
                  style={{ ...S.input, minHeight: '80px', resize: 'vertical' }}
                  placeholder="Any additional notes about today's calls…"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="ep-btn-gold"
                style={{
                  ...S.btnGold,
                  width: '100%',
                  justifyContent: 'center',
                  padding: '12px',
                  fontSize: '15px',
                  opacity: loading ? 0.75 : 1,
                }}
                disabled={loading}
              >
                {loading ? '⏳ Submitting…' : '🚀 Submit Report'}
              </button>
            </form>
          </div>

          {/* ── Past Submissions Table ── */}
          {submissions.length > 0 && (
            <div style={S.card}>
              <h2 style={S.sectionTitle}>📋 Past Submissions</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: C.dark }}>
                      {['Date', 'File', 'Total Calls', 'Answered', 'Deals', 'Submitted'].map(h => (
                        <th key={h} style={{
                          padding: '11px 14px',
                          textAlign: 'left',
                          color: C.goldLight,
                          fontWeight: '600',
                          fontSize: '11px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.8px',
                          whiteSpace: 'nowrap',
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((sub, i) => (
                      <tr
                        key={sub.id || i}
                        className="ep-row"
                        style={{ background: i % 2 === 0 ? C.white : '#fafaf8', borderBottom: '1px solid #f0ede6' }}
                      >
                        <td style={{ padding: '11px 14px', color: C.dark }}>{sub.date || '—'}</td>
                        <td style={{ padding: '11px 14px', color: C.muted, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {sub.fileName || '—'}
                        </td>
                        <td style={{ padding: '11px 14px', color: C.dark, textAlign: 'center' }}>{sub.totalCalls || 0}</td>
                        <td style={{ padding: '11px 14px', color: C.dark, textAlign: 'center' }}>{sub.answered || 0}</td>
                        <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                          <span style={{
                            background: parseInt(sub.dealClosed) > 0 ? '#e8f5e9' : '#f0ede6',
                            color: parseInt(sub.dealClosed) > 0 ? C.success : C.muted,
                            padding: '2px 10px',
                            borderRadius: '12px',
                            fontWeight: '600',
                            fontSize: '12px',
                          }}>
                            {sub.dealClosed || 0}
                          </span>
                        </td>
                        <td style={{ padding: '11px 14px', color: C.muted, fontSize: '12px' }}>
                          {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary row */}
              <div style={{ display: 'flex', gap: '20px', marginTop: '14px', padding: '12px 14px', background: '#faf8f4', borderRadius: '8px', fontSize: '13px' }}>
                <span><strong style={{ color: C.dark }}>{submissions.length}</strong> <span style={{ color: C.muted }}>submissions</span></span>
                <span><strong style={{ color: C.dark }}>{totalCalls.toLocaleString()}</strong> <span style={{ color: C.muted }}>total calls</span></span>
                <span><strong style={{ color: C.dark }}>{totalAnswered}</strong> <span style={{ color: C.muted }}>answered</span></span>
                <span><strong style={{ color: C.success }}>{totalDeals}</strong> <span style={{ color: C.muted }}>deals</span></span>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ══ Guidance Modal ══ */}
      {showGuidance && (
        <div
          className="ep-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(35,31,32,0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
          onClick={e => { if (e.target === e.currentTarget) setShowGuidance(false); }}
        >
          <div style={{
            background: C.white,
            borderRadius: '18px',
            maxWidth: '640px',
            width: '100%',
            maxHeight: '85vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 24px 80px rgba(35,31,32,0.4)',
            border: `2px solid ${C.gold}`,
          }}>
            {/* Modal header */}
            <div style={{
              background: `linear-gradient(135deg, ${C.dark} 0%, #3a3030 60%, #4d3f25 100%)`,
              padding: '20px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <div style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                color: C.white,
                fontSize: '19px',
                fontWeight: '700',
              }}>
                📋 Excel Column Guidance
              </div>
              <button
                onClick={() => setShowGuidance(false)}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  color: C.white,
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  fontSize: '16px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal body */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
              <p style={{ fontSize: '13px', color: '#666', marginTop: 0, marginBottom: '16px', lineHeight: '1.6' }}>
                Use this template to submit your daily sales outreach data.
                Each row represents one day of calls.
              </p>

              <p style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: '13px',
                fontWeight: '700',
                color: C.dark,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
              }}>
                Column Guidelines:
              </p>

              {GUIDANCE_COLUMNS.map((col, i) => (
                <div key={i} style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '11px 0',
                  borderBottom: i < GUIDANCE_COLUMNS.length - 1 ? '1px solid #f0ede6' : 'none',
                  alignItems: 'flex-start',
                }}>
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    background: `linear-gradient(135deg, ${C.gold}, ${C.goldLight})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '15px',
                    flexShrink: 0,
                  }}>
                    {col.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: C.gold, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '2px' }}>
                      {col.label}
                    </div>
                    <div style={{ fontSize: '13px', color: '#555', lineHeight: '1.5' }}>
                      {col.desc}
                    </div>
                  </div>
                </div>
              ))}

              {/* Tip box */}
              <div style={{
                marginTop: '16px',
                background: 'linear-gradient(135deg, #fdf8ec, #fef6e0)',
                border: `1px solid rgba(142,121,62,0.3)`,
                borderRadius: '10px',
                padding: '14px 16px',
                fontSize: '13px',
                color: C.dark,
                lineHeight: '1.55',
              }}>
                <strong style={{ color: C.gold }}>💡 TIP:</strong> Fill one row per day.
                Upload the file after filling multiple rows.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}