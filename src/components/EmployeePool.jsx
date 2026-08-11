import { useState, useCallback, useMemo } from 'react';
import { getBucket, COUNTRIES, RESPONSES, YES_NO, STATUSES, exportPoolToExcel, displayValue } from '../utils/clinicUtils';
import { updateBusiness, deleteBusiness } from '../poolAPI';
import ClinicDetailSlideOut from './ClinicDetailSlideOut';
import AddClinicModal from './AddClinicModal';
import BulkEditBar from './BulkEditBar';

const C = {
  dark: '#1B2A4A',
  teal: '#2A7D7D',
  sky: '#87CEEB',
  goldGrad: 'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white: '#fff',
  bg: '#F5F0E6',
  border: '#d4cfc6',
  muted: '#888',
  navy: '#1B2A4A',
};

const FILTER_DEFAULTS = {
  search: '',
  response: '',
  proposalSent: '',
  proposalAccepted: '',
  paid: '',
  country: '',
  city: '',
  caller: '',
  numberIsNotWorking: '',
};

// ✅ ADDED: Map funnel stage key → filter state
const STAGE_FILTER_MAP = {
  not_contacted:  { response: '', status: '__not_contacted' },
  follow_up:      { response: 'Positive', status: 'Waiting for manager' },
  presentation:   { response: 'Positive', status: 'Presentation positive' },
  closing:        { response: 'Positive', status: 'Deal closed' },
  won:            { response: '', status: 'Subscribed' },
};

function InlineDropdown({ value, options, onChange, placeholder = '— —' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      style={{
        padding: '3px 6px',
        border: `1px solid ${C.border}`,
        borderRadius: '6px',
        fontSize: '12px',
        fontFamily: "'Poppins',sans-serif",
        color: C.dark,
        background: C.white,
        cursor: 'pointer',
        minWidth: '110px',
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

function StatusBadge({ value, options, onSave, type, colorMap }) {
  const [open, setOpen] = useState(false);
  if (!value) {
    return (
      <span
        onClick={() => setOpen(!open)}
        style={{
          fontSize: '11px',
          color: C.muted,
          cursor: 'pointer',
          padding: '2px 6px',
          border: `1px dashed ${C.border}`,
          borderRadius: '8px',
          fontFamily: "'Poppins',sans-serif",
        }}
      >
        Set {type}
        {open && (
          <select
            autoFocus
            defaultValue=""
            onBlur={() => setOpen(false)}
            onChange={(e) => {
              onSave(e.target.value);
              setOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'absolute', zIndex: 10, marginLeft: '4px' }}
          >
            <option value="">— blank —</option>
            {options.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        )}
      </span>
    );
  }

  const defaultColors = { bg: '#E0E0E0', text: '#555' };
  const colors = colorMap && colorMap[value.toLowerCase()]
    ? colorMap[value.toLowerCase()]
    : defaultColors;

  return (
    <select
      value={value}
      onChange={(e) => onSave(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      style={{
        background: colors.bg || '#E0E0E0',
        color: colors.text || '#555',
        border: '1px solid transparent',
        padding: '3px 6px',
        borderRadius: '10px',
        fontSize: '11px',
        fontWeight: '700',
        fontFamily: "'Poppins',sans-serif",
        cursor: 'pointer',
      }}
    >
      <option value="">— blank —</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export default function EmployeePool({ pool, onRefresh, onToast, initialStageFilter, isAdmin }) {
  const [filters, setFilters] = useState(() => {
    if (initialStageFilter && STAGE_FILTER_MAP[initialStageFilter]) {
      return { ...FILTER_DEFAULTS, ...STAGE_FILTER_MAP[initialStageFilter] };
    }
    return { ...FILTER_DEFAULTS };
  });
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [expandedNotes, setExpandedNotes] = useState(new Set());
  const [savingRow, setSavingRow] = useState(null);

  // Get unique countries and cities for filters
  const countries = useMemo(() => [...new Set(pool.map(c => c.country).filter(Boolean))].sort(), [pool]);
  
  const cities = useMemo(() => {
    // Normalize city names (trim, collapse spaces, Title Case each word)
    const normalizeCity = (city) => {
      if (!city) return '';
      const trimmed = city.trim().replace(/\s+/g, ' ');
      return trimmed.split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ');
    };

    if (filters.country) {
      // Case-insensitive country match, normalized + deduplicated cities
      const citySet = new Set();
      const normalizedCities = [];
      pool
        .filter(c => c.country && c.country.toLowerCase() === filters.country.toLowerCase())
        .forEach(c => {
          if (c.city) {
            const normalized = normalizeCity(c.city);
            if (!citySet.has(normalized)) {
              citySet.add(normalized);
              normalizedCities.push(normalized);
            }
          }
        });
      return normalizedCities.sort();
    }

    // All cities (unique, normalized)
    const citySet = new Set();
    const allCities = [];
    pool.forEach(c => {
      if (c.city) {
        const normalized = normalizeCity(c.city);
        if (!citySet.has(normalized)) {
          citySet.add(normalized);
          allCities.push(normalized);
        }
      }
    });
    return allCities.sort();
  }, [pool, filters.country]);

  const callers = useMemo(() => [...new Set(pool.map(c => c.caller).filter(Boolean))], [pool]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val }));

  // ── Filter logic ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const s = filters.search.toLowerCase();
    return pool.filter((c) => {
      if (s && !Object.values(c).some((v) => String(v).toLowerCase().includes(s))) return false;
      if (filters.response && (c.response || '').toLowerCase() !== filters.response.toLowerCase()) return false;
      if (filters.proposalSent && (c.proposalSent || '').toLowerCase() !== filters.proposalSent.toLowerCase()) return false;
      if (filters.proposalAccepted && (c.proposalAccepted || '').toLowerCase() !== filters.proposalAccepted.toLowerCase()) return false;
      if (filters.paid && (c.paid || '').toLowerCase() !== filters.paid.toLowerCase()) return false;
      if (filters.country && (c.country || '').toLowerCase() !== filters.country.toLowerCase()) return false;
      if (filters.city && (c.city || '').toLowerCase() !== filters.city.toLowerCase()) return false;
      if (filters.caller && (c.caller || '').toLowerCase() !== filters.caller.toLowerCase()) return false;
      if (filters.numberIsNotWorking && (c.numberIsNotWorking || '').toLowerCase() !== filters.numberIsNotWorking.toLowerCase()) return false;
      return true;
    });
  }, [pool, filters]);

  // ── Inline field save ─────────────────────────────────────────────────────
  const handleInlineSave = useCallback(async (businessId, field, value) => {
    console.log('Updating ID:', businessId, 'Data:', { [field]: value });
    setSavingRow(businessId);
    try {
      await updateBusiness(businessId, { [field]: value, lastUpdated: new Date().toISOString() });
      onRefresh();
      onToast('✅ Saved', 'success');
    } catch {
      onToast('❌ Failed to save', 'error');
    } finally {
      setSavingRow(null);
    }
  }, [onRefresh, onToast]);

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (business) => {
    console.log('Row ID:', business.id);
    if (!window.confirm(`Delete "${business.businessName}"? This cannot be undone.`)) return;
    try {
      await deleteBusiness(business.id);
      onRefresh();
      onToast('🗑️ Business deleted', 'success');
    } catch {
      onToast('❌ Delete failed', 'error');
    }
  };

  // ── Mark Dead ────────────────────────────────────────────────────────────
  const handleMarkDead = async (business) => {
    try {
      await updateBusiness(business.id, { response: 'Negative', lastUpdated: new Date().toISOString() });
      onRefresh();
      onToast('☠️ Marked as Dead', 'success');
    } catch {
      onToast('❌ Failed', 'error');
    }
  };

  // ── Selection ─────────────────────────────────────────────────────────────
  const toggleSelect = (name) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(name) ? n.delete(name) : n.add(name);
      return n;
    });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((c) => c.businessName)));
  };

  const thStyle = {
    padding: '10px 12px',
    textAlign: 'left',
    fontSize: '10px',
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    whiteSpace: 'nowrap',
    borderBottom: `2px solid rgba(135,206,235,0.3)`,
    position: 'sticky',
    top: 0,
    background: '#1B2A4A',
    fontFamily: "'Poppins',sans-serif",
  };

  const tdStyle = { padding: '10px 12px', fontSize: '12px', color: C.dark, verticalAlign: 'middle' };

  // Color map for StatusBadge
  const responseColors = {
    positive: { bg: '#C8E6C9', text: '#2E7D32' },
    negative: { bg: '#FFCDD2', text: '#B71C1C' },
  };

  const yesNoColors = {
    yes: { bg: '#C8E6C9', text: '#2E7D32' },
    no: { bg: '#FFCDD2', text: '#B71C1C' },
  };

  const paidColors = {
    yes: { bg: '#C8E6C9', text: '#2E7D32' },
    no: { bg: '#FFCDD2', text: '#B71C1C' },
    pending: { bg: '#FFF3CD', text: '#F57F17' },
  };

  return (
    <div style={{ fontFamily: "'Poppins',sans-serif" }}>
      <style>{`
        .pool-row { transition: background 0.15s; }
        .pool-row:hover { filter: brightness(0.97); background-color: #eef6f6 !important; }
        .pool-row td { border-bottom: 1px solid ${C.border}; }
        .pool-action-btn {
          padding:4px 10px; border-radius:6px; font-size:11px; font-weight:600;
          cursor:pointer; border:1px solid; font-family:'Poppins',sans-serif;
          transition: all 0.15s;
        }
        .pool-action-btn:hover { opacity:0.8; }
      `}</style>

      {/* ── Toolbar ── */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '16px',
          background: C.white,
          padding: '14px 16px',
          borderRadius: '14px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
          border: `1px solid ${C.border}`,
          alignItems: 'center',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', flex: '1', minWidth: '180px' }}>
          <input
            type="text"
            placeholder="🔍 Search all fields…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 12px',
              border: `1.5px solid ${C.border}`,
              borderRadius: '8px',
              fontSize: '13px',
              fontFamily: "'Poppins',sans-serif",
              color: C.dark,
              background: '#fafaf8',
              boxSizing: 'border-box',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#2A7D7D')}
            onBlur={(e) => (e.target.style.borderColor = C.border)}
          />
        </div>

        {/* Filter dropdowns */}
        {[
          { label: 'Response', key: 'response', opts: RESPONSES },
          { label: 'Proposal Sent', key: 'proposalSent', opts: YES_NO },
          { label: 'Proposal Accepted', key: 'proposalAccepted', opts: YES_NO },
          { label: 'Paid', key: 'paid', opts: ['Yes', 'No', 'Pending'] },
          { label: 'Country', key: 'country', opts: countries },
          { label: 'City', key: 'city', opts: cities },
          ...(isAdmin ? [{ label: 'Caller', key: 'caller', opts: callers }] : []),
          { label: 'Phone Not Working', key: 'numberIsNotWorking', opts: ['Yes', 'No'] },
        ].map(({ label, key, opts }) => (
          <select
            key={key}
            value={filters[key]}
            onChange={(e) => setFilter(key, e.target.value)}
            style={{
              padding: '8px 10px',
              border: `1.5px solid ${C.border}`,
              borderRadius: '8px',
              fontSize: '12px',
              fontFamily: "'Poppins',sans-serif",
              color: C.dark,
              background: C.white,
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
          >
            <option value="">All {label}</option>
            {opts.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        ))}

        <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
          <button
            onClick={() => exportPoolToExcel(filtered)}
            style={{
              padding: '8px 14px',
              background: 'transparent',
              border: `1.5px solid ${C.navy}`,
              borderRadius: '8px',
              color: C.navy,
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              fontFamily: "'Poppins',sans-serif",
            }}
          >
            📥 Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              padding: '8px 16px',
              background: C.goldGrad,
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              fontFamily: "'Poppins',sans-serif",
              boxShadow: '0 2px 10px rgba(42,125,125,0.3)',
            }}
          >
            ➕ Add Business
          </button>
        </div>
      </div>

      {/* Count */}
      <div
        style={{
          fontSize: '12px',
          color: C.muted,
          marginBottom: '10px',
          paddingLeft: '4px',
          fontFamily: "'Poppins',sans-serif",
        }}
      >
        Showing {filtered.length} of {pool.length} businesses
        {selected.size > 0 && (
          <span style={{ color: C.teal, marginLeft: '8px', fontWeight: '600' }}>
            • {selected.size} selected
          </span>
        )}
      </div>

      {/* ── Table ── */}
      {filtered.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px 24px',
            background: C.white,
            borderRadius: '16px',
            color: C.muted,
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
          <div style={{ fontWeight: '600', fontSize: '15px', marginBottom: '6px' }}>
            No businesses found
          </div>
          <div style={{ fontSize: '13px' }}>Try adjusting your search or filters</div>
        </div>
      ) : (
        <div
          style={{
            overflowX: 'auto',
            borderRadius: '16px',
            boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
            border: `1px solid ${C.border}`,
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: '36px' }}>
                  <input
                    type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll}
                    style={{ cursor: 'pointer' }}
                  />
                </th>
                {[
                  'Business Name',
                  'Country',
                  'City',
                  'Tel',
                  'Email',
                  'Manager',
                  'Response',
                  'Proposal Sent',
                  'Proposal Accepted',
                  'Paid',
                  'Notes',
                  'Phone Not Working',
                  ...(isAdmin ? ['Caller'] : []),
                  'Created Date',
                  'Last Updated',
                  'Actions',
                ].map((h) => (
                  <th key={h} style={thStyle}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((business, i) => {
                const isSelected = selected.has(business.businessName);
                const notesFull = business.notes || '';
                const notesExpanded = expandedNotes.has(business.businessName);
                const notesDisplay = notesExpanded ? notesFull : notesFull.slice(0, 60);
                const isSaving = savingRow === business.id;

                return (
                  <tr
                    key={business.id + '-' + i}
                    className="pool-row"
                    style={{
                      background: isSelected ? '#E8F0FE' : (getBucket(business.response, business.proposalSent, business.proposalAccepted).bg || 'white'),
                      borderLeft: `6px solid ${getBucket(business.response, business.proposalSent, business.proposalAccepted).color}`,
                      opacity: isSaving ? 0.6 : 1,
                      transition: 'opacity 0.2s, background 0.2s',
                    }}
                  >
                    {/* Checkbox */}
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(business.businessName)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>

                    {/* Business Name */}
                    <td style={{ ...tdStyle, maxWidth: '160px' }}>
                      <button
                        onClick={() => setSelectedBusiness(business)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: C.teal,
                          fontWeight: '700',
                          fontSize: '12px',
                          textAlign: 'left',
                          fontFamily: "'Poppins',sans-serif",
                          textDecoration: 'underline',
                          textUnderlineOffset: '2px',
                        }}
                      >
                        {displayValue(business.businessName)}
                      </button>
                    </td>

                    {/* Country */}
                    <td style={tdStyle}>
                      {business.country ? (
                        <span
                          style={{
                            background: '#E3F2FD',
                            color: '#1565C0',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}
                        >
                          {displayValue(business.country)}
                        </span>
                      ) : (
                        displayValue('')
                      )}
                    </td>

                    {/* City */}
                    <td style={tdStyle}>{displayValue(business.city)}</td>

                    {/* Tel */}
                    <td style={tdStyle}>
                      {business.tel ? (
                        <a
                          href={`tel:${business.tel}`}
                          style={{
                            color: C.teal,
                            fontWeight: '600',
                            textDecoration: 'none',
                            fontSize: '12px',
                          }}
                        >
                          {displayValue(business.tel)}
                        </a>
                      ) : (
                        <span style={{ color: C.muted }}>{displayValue('')}</span>
                      )}
                    </td>

                    {/* Email */}
                    <td style={{ ...tdStyle, maxWidth: '140px' }}>
                      {business.email ? (
                        <a
                          href={`mailto:${business.email}`}
                          style={{
                            color: C.teal,
                            textDecoration: 'none',
                            fontSize: '11px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'block',
                          }}
                        >
                          {displayValue(business.email)}
                        </a>
                      ) : (
                        <span style={{ color: C.muted }}>{displayValue('')}</span>
                      )}
                    </td>

                    {/* Manager */}
                    <td style={{ ...tdStyle, minWidth: '120px' }}>
                      {business.managerName ? (
                        <div style={{ color: '#2E7D32' }}>
                          <div style={{ fontWeight: '600', fontSize: '11px' }}>
                            {displayValue(business.managerName)}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: C.muted, fontSize: '11px' }}>
                          {displayValue('')}
                        </span>
                      )}
                    </td>

                    {/* Response dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={
                          displayValue(business.response) === '-' ? '' : displayValue(business.response)
                        }
                        options={RESPONSES}
                        type="Response"
                        onSave={(val) => handleInlineSave(business.id, 'response', val)}
                        colorMap={responseColors}
                      />
                    </td>

                    {/* Proposal Sent dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={
                          displayValue(business.proposalSent) === '-' ? '' : displayValue(business.proposalSent)
                        }
                        options={YES_NO}
                        type="Proposal Sent"
                        onSave={(val) => handleInlineSave(business.id, 'proposalSent', val)}
                        colorMap={yesNoColors}
                      />
                    </td>

                    {/* Proposal Accepted dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={
                          displayValue(business.proposalAccepted) === '-' ? ''
                          : displayValue(business.proposalAccepted)
                        }
                        options={YES_NO}
                        type="Proposal Accepted"
                        onSave={(val) => handleInlineSave(business.id, 'proposalAccepted', val)}
                        colorMap={yesNoColors}
                      />
                    </td>

                    {/* Paid dropdown */}
                    <td style={tdStyle}>
                      <StatusBadge
                        value={
                          displayValue(business.paid) === '-' ? '' : displayValue(business.paid)
                        }
                        options={['Yes', 'No', 'Pending']}
                        type="Paid"
                        onSave={(val) => handleInlineSave(business.id, 'paid', val)}
                        colorMap={paidColors}
                      />
                    </td>

                    {/* Notes */}
                    <td style={{ ...tdStyle, maxWidth: '160px' }}>
                      <span style={{ fontSize: '11px', color: C.dark }}>
                        {displayValue(notesDisplay) === '-' ? displayValue('') : notesDisplay}
                        {notesFull.length > 60 && (
                          <button
                            onClick={() =>
                              setExpandedNotes((s) => {
                                const n = new Set(s);
                                n.has(business.businessName)
                                  ? n.delete(business.businessName)
                                  : n.add(business.businessName);
                                return n;
                              })
                            }
                            style={{
                              marginLeft: '4px',
                              background: 'none',
                              border: 'none',
                              color: C.teal,
                              fontSize: '11px',
                              cursor: 'pointer',
                              fontFamily: "'Poppins',sans-serif",
                              fontWeight: '600',
                            }}
                          >
                            {notesExpanded ? 'Show less' : '…more'}
                          </button>
                        )}
                      </span>
                    </td>

                    {/* Number Not Working */}
                    <td style={tdStyle}>
                      <select
                        value={
                          displayValue(business.numberIsNotWorking) === '-' ? ''
                          : displayValue(business.numberIsNotWorking)
                        }
                        onChange={(e) =>
                          handleInlineSave(business.id, 'numberIsNotWorking', e.target.value)
                        }
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          border: '1px solid #ddd',
                          width: '100%',
                          fontWeight:
                            (business.numberIsNotWorking || '').toLowerCase() === 'yes'
                              ? 'bold'
                              : 'normal',
                          color:
                            (business.numberIsNotWorking || '').toLowerCase() === 'yes'
                              ? '#2E7D32'
                              : '#999',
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
                          value={
                            displayValue(business.caller) === '-' ? '' : displayValue(business.caller)
                          }
                          options={callers}
                          onChange={(val) => handleInlineSave(business.id, 'caller', val)}
                          placeholder="Assign…"
                        />
                      </td>
                    )}

                    {/* Created Date */}
                    <td
                      style={{
                        ...tdStyle,
                        fontSize: '11px',
                        color: C.muted,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {business.createdDate
                        ? new Date(business.createdDate).toLocaleDateString()
                        : displayValue('')}
                    </td>

                    {/* Last Updated */}
                    <td
                      style={{
                        ...tdStyle,
                        fontSize: '11px',
                        color: C.muted,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {business.lastUpdated
                        ? new Date(business.lastUpdated).toLocaleDateString()
                        : displayValue('')}
                    </td>

                    {/* Actions */}
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          className="pool-action-btn"
                          onClick={() => setSelectedBusiness(business)}
                          style={{
                            borderColor: C.teal,
                            color: C.teal,
                            background: 'transparent',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="pool-action-btn"
                          onClick={() => handleMarkDead(business)}
                          style={{
                            borderColor: '#EF9A9A',
                            color: '#B71C1C',
                            background: 'transparent',
                          }}
                        >
                          ☠️
                        </button>
                        <button
                          className="pool-action-btn"
                          onClick={() => handleDelete(business)}
                          style={{
                            borderColor: '#EF9A9A',
                            color: '#B71C1C',
                            background: 'transparent',
                          }}
                        >
                          🗑️
                        </button>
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
      {selectedBusiness && (
        <ClinicDetailSlideOut
          business={selectedBusiness}
          onClose={() => setSelectedBusiness(null)}
          onSave={() => {
            setSelectedBusiness(null);
            onRefresh();
          }}
          onToast={onToast}
          callers={callers}
        />
      )}

      {/* ── Add Business Modal ── */}
      {showAddModal && (
        <AddClinicModal
          onClose={() => setShowAddModal(false)}
          onAdded={() => {
            setShowAddModal(false);
            onRefresh();
          }}
          onToast={onToast}
          callers={callers}
        />
      )}

      {/* ── Bulk Edit Bar ── */}
      {selected.size > 0 && (
        <BulkEditBar
          selectedNames={[...selected]}
          onDone={() => {
            setSelected(new Set());
            onRefresh();
          }}
          onClear={() => setSelected(new Set())}
          onToast={onToast}
        />
      )}
    </div>
  );
}