import { useState, useCallback, useMemo } from 'react';
import { getBucket, STATES, RESPONSES, STATUSES, exportPoolToExcel, displayValue } from '../utils/clinicUtils';
import { updateClinic, deleteClinic } from '../poolAPI';
import ClinicDetailSlideOut from './ClinicDetailSlideOut';
import AddClinicModal from './AddClinicModal';
import BulkEditBar from './BulkEditBar';

const C = {
  dark:'#231F20', gold:'#8E793E', goldLight:'#AD974F',
  goldGrad:'linear-gradient(135deg, #8E793E 0%, #AD974F 100%)',
  white:'#fff', bg:'#f8f7f5', border:'#e8e2d8', muted:'#888',
};

const FILTER_DEFAULTS = { search:'', response:'', status:'', state:'', caller:'', emailSent:'', numberIsNotWorking:'' };

// Map funnel stage key → filter state
const STAGE_FILTER_MAP = {
  not_contacted:  { response:'', status:'__not_contacted' },
  follow_up:      { response:'Positive', status:'Waiting for manager' },
  presentation:   { response:'Positive', status:'Presentation positive' },
  closing:        { response:'Positive', status:'Deal closed' },
  won:            { response:'', status:'Subscribed' },
};

function InlineDropdown({ value, options, onChange, placeholder='— —' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      style={{
        padding:'3px 6px', border:`1px solid ${C.border}`, borderRadius:'6px',
        fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark,
        background:C.white, cursor:'pointer', minWidth:'110px',
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function StatusBadge({ value, options, onSave, type }) {
  const [open, setOpen] = useState(false);
  if (!value) return (
    <span
      onClick={() => setOpen(!open)}
      style={{ fontSize:'11px', color:C.muted, cursor:'pointer', padding:'2px 6px', border:`1px dashed ${C.border}`, borderRadius:'8px' }}
    >
      Set {type}
      {open && (
        <select
          autoFocus
          defaultValue=""
          onBlur={() => setOpen(false)}
          onChange={(e) => { onSave(e.target.value); setOpen(false); }}
          onClick={(e) => e.stopPropagation()}
          style={{ position:'absolute', zIndex:10, marginLeft:'4px' }}
        >
          <option value="">— blank —</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
    </span>
  );
  const isResponse = type === 'Response';
  const bg = isResponse
    ? (value.toLowerCase() === 'positive' ? '#C8E6C9' : '#FFCDD2')
    : (() => {
        const s = value.toLowerCase();
        if (s === 'subscribed') return '#A5D6A7';
        if (s === 'deal closed') return '#C8E6C9';
        if (s === 'presentation positive') return '#FFF3CD';
        return '#BBDEFB';
      })();
  const txt = isResponse
    ? (value.toLowerCase() === 'positive' ? '#2E7D32' : '#B71C1C')
    : '#1565C0';
  return (
    <select
      value={value}
      onChange={(e) => onSave(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      style={{
        background:bg, color:txt, border:`1px solid transparent`,
        padding:'3px 6px', borderRadius:'10px', fontSize:'11px',
        fontWeight:'700', fontFamily:"'Poppins',sans-serif", cursor:'pointer',
      }}
    >
      <option value="">— blank —</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export default function EmployeePool({ pool, onRefresh, onToast, initialStageFilter, isAdmin }) {
  const [filters, setFilters]           = useState(() => {
    if (initialStageFilter && STAGE_FILTER_MAP[initialStageFilter]) {
      return { ...FILTER_DEFAULTS, ...STAGE_FILTER_MAP[initialStageFilter] };
    }
    return { ...FILTER_DEFAULTS };
  });
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [showAddModal, setShowAddModal]     = useState(false);
  const [selected, setSelected]             = useState(new Set());
  const [expandedNotes, setExpandedNotes]   = useState(new Set());
  const [savingRow, setSavingRow]           = useState(null);

  const callers = useMemo(() => [...new Set(pool.map(c => c.caller).filter(Boolean))], [pool]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val }));

  // ── Filter logic ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const s = filters.search.toLowerCase();
    return pool.filter((c) => {
      if (s && !Object.values(c).some((v) => String(v).toLowerCase().includes(s))) return false;
      if (filters.response && (c.response || '').toLowerCase() !== filters.response.toLowerCase()) return false;
      if (filters.state    && (c.state    || '') !== filters.state)    return false;
      if (filters.caller   && (c.caller   || '').toLowerCase() !== filters.caller.toLowerCase())   return false;
      if (filters.emailSent && (c.emailSent || '').toLowerCase() !== filters.emailSent.toLowerCase()) return false;
      if (filters.numberIsNotWorking && (c.numberIsNotWorking || '').toLowerCase() !== filters.numberIsNotWorking.toLowerCase()) return false;
      if (filters.status === '__not_contacted') {
        return !c.response && !c.status;
      }
      if (filters.status && (c.status || '').toLowerCase() !== filters.status.toLowerCase()) return false;
      return true;
    });
  }, [pool, filters]);

  // ── Inline field save ─────────────────────────────────────────────────────
  const handleInlineSave = useCallback(async (clinicId, field, value) => {
    console.log('Updating ID:', clinicId, 'Data:', { [field]: value });
    setSavingRow(clinicId);
    try {
      await updateClinic(clinicId, { [field]: value, lastUpdated: new Date().toISOString() });
      onRefresh();
      onToast('✅ Saved', 'success');
    } catch {
      onToast('❌ Failed to save', 'error');
    } finally {
      setSavingRow(null);
    }
  }, [onRefresh, onToast]);

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (clinic) => {
    console.log('Row ID:', clinic.id);
    if (!window.confirm(`Delete "${clinic.medicalCenterName}"? This cannot be undone.`)) return;
    try {
      await deleteClinic(clinic.id);
      onRefresh();
      onToast('🗑️ Clinic deleted', 'success');
    } catch {
      onToast('❌ Delete failed', 'error');
    }
  };

  // ── Mark Dead ────────────────────────────────────────────────────────────
  const handleMarkDead = async (clinic) => {
    try {
      await updateClinic(clinic.id, { response:'Negative', lastUpdated: new Date().toISOString() });
      onRefresh();
      onToast('☠️ Marked as Dead', 'success');
    } catch {
      onToast('❌ Failed', 'error');
    }
  };

  // ── Selection ─────────────────────────────────────────────────────────────
  const toggleSelect = (name) => setSelected((s) => {
    const n = new Set(s);
    n.has(name) ? n.delete(name) : n.add(name);
    return n;
  });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((c) => c.medicalCenterName)));
  };

  const thStyle = {
    padding:'10px 12px', textAlign:'left', fontSize:'10px', fontWeight:'700',
    color:'#AD974F', textTransform:'uppercase', letterSpacing:'0.8px',
    whiteSpace:'nowrap', borderBottom:`2px solid rgba(173,151,79,0.3)`, position:'sticky', top:0,
    background:'#231F20',
  };

  const tdStyle = { padding:'10px 12px', fontSize:'12px', color:C.dark, verticalAlign:'middle' };

  return (
    <div style={{ fontFamily:"'Poppins',sans-serif" }}>
      <style>{`
        .pool-row { transition: background 0.15s; }
        .pool-row:hover { filter: brightness(0.97); }
        .pool-row td { border-bottom: 1px solid ${C.border}; }
        .pool-action-btn {
          padding:4px 10px; border-radius:6px; font-size:11px; font-weight:600;
          cursor:pointer; border:1px solid; font-family:'Poppins',sans-serif;
          transition: all 0.15s;
        }
        .pool-action-btn:hover { opacity:0.8; }
      `}</style>

      {/* ── Toolbar ── */}
      <div style={{
        display:'flex', gap:'10px', flexWrap:'wrap', marginBottom:'16px',
        background:C.white, padding:'14px 16px', borderRadius:'14px',
        boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:`1px solid ${C.border}`,
        alignItems:'center',
      }}>
        {/* Search */}
        <div style={{ position:'relative', flex:'1', minWidth:'180px' }}>
          <input
            type="text"
            placeholder="🔍 Search all fields…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            style={{
              width:'100%', padding:'8px 12px 8px 12px', border:`1.5px solid ${C.border}`,
              borderRadius:'8px', fontSize:'13px', fontFamily:"'Poppins',sans-serif",
              color:C.dark, background:'#fafaf8', boxSizing:'border-box',
            }}
          />
        </div>

        {/* Filter dropdowns */}
        {[
          { label:'Response', key:'response', opts:RESPONSES },
          { label:'Status',   key:'status',   opts:STATUSES },
          { label:'State',    key:'state',    opts:STATES },
          ...(isAdmin ? [{ label:'Caller',   key:'caller',   opts:callers }] : []),
          { label:'Email Sent', key:'emailSent', opts:['Yes', 'No'] },
          { label:'Phone Not Working', key:'numberIsNotWorking', opts:['Yes', 'No'] },
        ].map(({ label, key, opts }) => (
          <select
            key={key}
            value={filters[key]}
            onChange={(e) => setFilter(key, e.target.value)}
            style={{
              padding:'8px 10px', border:`1.5px solid ${C.border}`, borderRadius:'8px',
              fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark, background:C.white,
              cursor:'pointer',
            }}
          >
            <option value="">All {label}</option>
            {opts.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}

        <div style={{ display:'flex', gap:'8px', marginLeft:'auto' }}>
          <button
            onClick={() => exportPoolToExcel(filtered)}
            style={{
              padding:'8px 14px', background:'transparent', border:`1.5px solid ${C.gold}`,
              borderRadius:'8px', color:C.gold, fontSize:'12px', fontWeight:'600',
              cursor:'pointer', fontFamily:"'Poppins',sans-serif",
            }}
          >
            📥 Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              padding:'8px 16px', background:C.goldGrad, border:'none',
              borderRadius:'8px', color:'#fff', fontSize:'12px', fontWeight:'700',
              cursor:'pointer', fontFamily:"'Poppins',sans-serif",
              boxShadow:'0 2px 10px rgba(142,121,62,0.3)',
            }}
          >
            ➕ Add Clinic
          </button>
        </div>
      </div>

      {/* Count */}
      <div style={{ fontSize:'12px', color:C.muted, marginBottom:'10px', paddingLeft:'4px' }}>
        Showing {filtered.length} of {pool.length} clinics
        {selected.size > 0 && <span style={{ color:C.gold, marginLeft:'8px', fontWeight:'600' }}>• {selected.size} selected</span>}
      </div>

      {/* ── Table ── */}
      {filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'60px 24px', background:C.white, borderRadius:'16px', color:C.muted }}>
          <div style={{ fontSize:'40px', marginBottom:'12px' }}>🔍</div>
          <div style={{ fontWeight:'600', fontSize:'15px', marginBottom:'6px' }}>No clinics found</div>
          <div style={{ fontSize:'13px' }}>Try adjusting your search or filters</div>
        </div>
      ) : (
        <div style={{ overflowX:'auto', borderRadius:'16px', boxShadow:'0 2px 16px rgba(0,0,0,0.08)', border:`1px solid ${C.border}` }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'1100px' }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width:'36px' }}>
                  <input
                    type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll}
                    style={{ cursor:'pointer' }}
                  />
                </th>
                {['Clinic Name','State','Phone','Email','Manager','Response','Status','Notes','Email Sent','Email Notes','Number Not Working', ...(isAdmin ? ['Caller'] : []),'Created Date','Last Updated','Actions'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((clinic, i) => {
                const bucket = getBucket(clinic.response, clinic.status);
                const isSelected = selected.has(clinic.medicalCenterName);
                const notesFull = clinic.notes || '';
                const notesExpanded = expandedNotes.has(clinic.medicalCenterName);
                const notesDisplay = notesExpanded ? notesFull : notesFull.slice(0, 60);
                const isSaving = savingRow === clinic.id;

                return (
                  <tr
                    key={clinic.id + '-' + i}
                    className="pool-row"
                    style={{
                      background: isSelected ? bucket.color : bucket.bg,
                      borderLeft:`4px solid ${bucket.color}`,
                      opacity: isSaving ? 0.6 : 1,
                      transition:'opacity 0.2s, background 0.2s',
                    }}
                  >
                    {/* Checkbox */}
                    <td style={{ ...tdStyle, textAlign:'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(clinic.medicalCenterName)}
                        style={{ cursor:'pointer' }}
                      />
                    </td>

                    {/* Clinic Name */}
                    <td style={{ ...tdStyle, maxWidth:'160px' }}>
                      <button
                        onClick={() => setSelectedClinic(clinic)}
                        style={{
                          background:'none', border:'none', padding:0, cursor:'pointer',
                          color:C.gold, fontWeight:'700', fontSize:'12px',
                          textAlign:'left', fontFamily:"'Poppins',sans-serif",
                          textDecoration:'underline', textUnderlineOffset:'2px',
                        }}
                      >
                        {displayValue(clinic.medicalCenterName)}
                      </button>
                    </td>

                    {/* State */}
                    <td style={tdStyle}>
                      {clinic.state ? (
                        <span style={{ background:'#E3F2FD', color:'#1565C0', padding:'2px 8px', borderRadius:'10px', fontSize:'11px', fontWeight:'700' }}>
                          {displayValue(clinic.state)}
                        </span>
                      ) : displayValue('')}
                    </td>

                    {/* Phone */}
                    <td style={tdStyle}>
                      {clinic.mainPhone
                        ? <a href={`tel:${clinic.mainPhone}`} style={{ color:C.gold, fontWeight:'600', textDecoration:'none', fontSize:'12px' }}>{displayValue(clinic.mainPhone)}</a>
                        : <span style={{ color:C.muted }}>{displayValue('')}</span>}
                    </td>

                    {/* Email */}
                    <td style={{ ...tdStyle, maxWidth:'140px' }}>
                      {clinic.email
                        ? <a href={`mailto:${clinic.email}`} style={{ color:C.gold, textDecoration:'none', fontSize:'11px', overflow:'hidden', textOverflow:'ellipsis', display:'block' }}>{displayValue(clinic.email)}</a>
                        : <span style={{ color:C.muted }}>{displayValue('')}</span>}
                    </td>

                    {/* Manager */}
                    <td style={{ ...tdStyle, minWidth:'120px' }}>
                      {clinic.practiceManagerName || clinic.practiceManagerDirectNumber ? (
                        <div style={{ color:'#2E7D32' }}>
                          {clinic.practiceManagerName && <div style={{ fontWeight:'600', fontSize:'11px' }}>{displayValue(clinic.practiceManagerName)}</div>}
                          {clinic.practiceManagerDirectNumber && (
                            <a href={`tel:${clinic.practiceManagerDirectNumber}`} style={{ color:'#2E7D32', fontSize:'11px', textDecoration:'none' }}>
                              {displayValue(clinic.practiceManagerDirectNumber)}
                            </a>
                          )}
                        </div>
                      ) : <span style={{ color:C.muted, fontSize:'11px' }}>{displayValue('')}</span>}
                    </td>

                    {/* Response inline dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={displayValue(clinic.response) === '-' ? '' : displayValue(clinic.response)}
                        options={RESPONSES}
                        type="Response"
                        onSave={(val) => handleInlineSave(clinic.id, 'response', val)}
                      />
                    </td>

                    {/* Status inline dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={displayValue(clinic.status) === '-' ? '' : displayValue(clinic.status)}
                        options={STATUSES}
                        type="Status"
                        onSave={(val) => handleInlineSave(clinic.id, 'status', val)}
                      />
                    </td>

                    {/* Notes */}
                    <td style={{ ...tdStyle, maxWidth:'160px' }}>
                      <span style={{ fontSize:'11px', color:C.dark }}>
                        {displayValue(notesDisplay) === '-' ? displayValue('') : notesDisplay}
                        {notesFull.length > 60 && (
                          <button
                            onClick={() => setExpandedNotes((s) => {
                              const n = new Set(s);
                              n.has(clinic.medicalCenterName) ? n.delete(clinic.medicalCenterName) : n.add(clinic.medicalCenterName);
                              return n;
                            })}
                            style={{ marginLeft:'4px', background:'none', border:'none', color:C.gold, fontSize:'11px', cursor:'pointer', fontFamily:"'Poppins',sans-serif", fontWeight:'600' }}
                          >
                            {notesExpanded ? 'Show less' : '…more'}
                          </button>
                        )}
                      </span>
                    </td>

                    {/* Email Sent inline edit */}
                    <td style={{ ...tdStyle, fontWeight:(clinic.emailSent||'').toLowerCase() === 'yes' ? '700' : '400', color:(clinic.emailSent||'').toLowerCase() === 'yes' ? '#2E7D32' : C.muted }}>
                      <InlineDropdown
                        value={displayValue(clinic.emailSent) === '-' ? '' : displayValue(clinic.emailSent)}
                        options={['Yes', 'No']}
                        onChange={(val) => handleInlineSave(clinic.id, 'emailSent', val)}
                        placeholder="—"
                      />
                    </td>

                    {/* Email Notes inline edit (basic) */}
                    <td style={{ ...tdStyle, maxWidth:'160px' }}>
                      <input
                        type="text"
                        defaultValue={clinic.emailNotes}
                        onBlur={(e) => {
                          if (e.target.value !== clinic.emailNotes) {
                            handleInlineSave(clinic.id, 'emailNotes', e.target.value);
                          }
                        }}
                        style={{ width:'100%', border:'none', background:'transparent', fontSize:'11px', color:C.dark, outline:'none', borderBottom:`1px dashed ${C.border}` }}
                        placeholder="…"
                      />
                    </td>

                    {/* Number Not Working */}
                    <td style={tdStyle}>
                      <select
                        value={displayValue(clinic.numberIsNotWorking) === '-' ? '' : displayValue(clinic.numberIsNotWorking)}
                        onChange={(e) => handleInlineSave(clinic.id, 'numberIsNotWorking', e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          padding: '4px 8px', borderRadius: '4px', border: '1px solid #ddd', width: '100%',
                          fontWeight: (clinic.numberIsNotWorking||'').toLowerCase() === 'yes' ? 'bold' : 'normal',
                          color: (clinic.numberIsNotWorking||'').toLowerCase() === 'yes' ? '#2E7D32' : '#999'
                        }}
                      >
                        <option value="">-</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>

                    {/* Caller inline dropdown */}
                    {isAdmin && (
                      <td style={tdStyle}>
                        <InlineDropdown
                          value={displayValue(clinic.caller) === '-' ? '' : displayValue(clinic.caller)}
                          options={callers}
                          onChange={(val) => handleInlineSave(clinic.id, 'caller', val)}
                          placeholder="Assign…"
                        />
                      </td>
                    )}

                    {/* Created Date */}
                    <td style={{ ...tdStyle, fontSize:'11px', color:C.muted, whiteSpace:'nowrap' }}>
                      {clinic.createdDate ? new Date(clinic.createdDate).toLocaleDateString() : displayValue('')}
                    </td>

                    {/* Last Updated */}
                    <td style={{ ...tdStyle, fontSize:'11px', color:C.muted, whiteSpace:'nowrap' }}>
                      {clinic.lastUpdated ? new Date(clinic.lastUpdated).toLocaleDateString() : displayValue('')}
                    </td>

                    {/* Actions */}
                    <td style={{ ...tdStyle, whiteSpace:'nowrap' }}>
                      <div style={{ display:'flex', gap:'4px' }}>
                        <button
                          className="pool-action-btn"
                          onClick={() => setSelectedClinic(clinic)}
                          style={{ borderColor:C.gold, color:C.gold, background:'transparent' }}
                        >Edit</button>
                        <button
                          className="pool-action-btn"
                          onClick={() => handleMarkDead(clinic)}
                          style={{ borderColor:'#EF9A9A', color:'#B71C1C', background:'transparent' }}
                        >☠️</button>
                        <button
                          className="pool-action-btn"
                          onClick={() => handleDelete(clinic)}
                          style={{ borderColor:'#EF9A9A', color:'#B71C1C', background:'transparent' }}
                        >🗑️</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Slide-out ── */}
      {selectedClinic && (
        <ClinicDetailSlideOut
          clinic={selectedClinic}
          onClose={() => setSelectedClinic(null)}
          onSave={() => { setSelectedClinic(null); onRefresh(); }}
          onToast={onToast}
          callers={callers}
        />
      )}

      {/* ── Add Clinic Modal ── */}
      {showAddModal && (
        <AddClinicModal
          onClose={() => setShowAddModal(false)}
          onAdded={() => { setShowAddModal(false); onRefresh(); }}
          onToast={onToast}
          callers={callers}
        />
      )}

      {/* ── Bulk Edit Bar ── */}
      {selected.size > 0 && (
        <BulkEditBar
          selectedNames={[...selected]}
          onDone={() => { setSelected(new Set()); onRefresh(); }}
          onClear={() => setSelected(new Set())}
          onToast={onToast}
        />
      )}
    </div>
  );
}
