import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { getPool } from '../poolAPI';
import EmployeeOverview from './EmployeeOverview';
import EmployeePool from './EmployeePool';
import EmployeeCallers from './EmployeeCallers';
import EmployeeSubmit from './EmployeeSubmit';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D', goldLight:'#87CEEB',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white:'#fff', bg:'#F5F0E6', border:'#d4cfc6', muted:'#888',
  navy:'#1B2A4A', teal:'#2A7D7D', sky:'#87CEEB', beige:'#F5F0E6',
};

const TABS = [
  { key:'overview', label:'📊 Overview' },
  { key:'pool',     label:'🏢 Pool' },
  { key:'callers',  label:'👤 Callers' },
  { key:'submit',   label:'📤 Submit' },
];

// ── Toast System ──────────────────────────────────────────────────────────────
function ToastContainer({ toasts }) {
  return (
    <div style={{
      position:'fixed', top:'20px', right:'20px', zIndex:9999,
      display:'flex', flexDirection:'column', gap:'8px', pointerEvents:'none',
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            background: t.type === 'success' ? '#1B5E20' : t.type === 'error' ? '#B71C1C' : t.type === 'warning' ? '#E65100' : C.dark,
            color:'#fff', padding:'12px 20px', borderRadius:'10px',
            fontFamily:"'Poppins',sans-serif", fontSize:'13px', fontWeight:'600',
            boxShadow:'0 4px 20px rgba(0,0,0,0.2)',
            animation:'toastIn 0.25s ease',
            maxWidth:'360px', pointerEvents:'auto',
          }}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Skeleton Loader ───────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div style={{ display:'flex', gap:'12px', padding:'10px 0', borderBottom:`1px solid ${C.border}` }}>
      {[2, 1, 1.5, 1, 1, 1, 1.5, 1].map((w, i) => (
        <div key={i} style={{ flex:w, height:'14px', background:'#e0e0e0', borderRadius:'4px', animation:'shimmer 1.4s infinite' }} />
      ))}
    </div>
  );
}

export default function EmployeePortalNew({ user, onLogout, isAdmin }) {
  const [activeTab, setActiveTab]       = useState('overview');
  const [pool, setPool]                 = useState([]);
  const [loading, setLoading]           = useState(true);
  const [toasts, setToasts]             = useState([]);
  const [stageFilter, setStageFilter]   = useState(null);
  const [dateFilter, setDateFilter]     = useState('All Time');
  const [monthFilter, setMonthFilter]   = useState((new Date().getMonth() + 1).toString());
  const [startDate, setStartDate]       = useState('');
  const [endDate, setEndDate]           = useState('');
  const toastTimer = useRef({});

  // ── Toast helper ───────────────────────────────────────────────────────────
  const showToast = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts((t) => [...t, { id, msg, type }]);
    toastTimer.current[id] = setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  }, []);

  // ── Load Pool ──────────────────────────────────────────────────────────────
  const loadPool = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPool();
      const allowedData = isAdmin 
        ? data 
        : data.filter(c => (c.caller || '').trim().toLowerCase() === (user?.name || '').trim().toLowerCase());
      setPool(allowedData);
    } catch (err) {
      console.error('Failed to load pool:', err);
      showToast('❌ Failed to load business pool', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, isAdmin, user]);

  useEffect(() => { loadPool(); }, [loadPool]);

  // ── Funnel stage click → switch to Pool tab with pre-filter ───────────────
  const handleFilterStage = useCallback((stage) => {
    setStageFilter(stage);
    setActiveTab('pool');
  }, []);

  // Reset stage filter when user manually changes Pool tab filters
  const handlePoolFilterReset = useCallback(() => {
    setStageFilter(null);
  }, []);

  // ── Date Filtering ──────────────────────────────────────────────────────────
  const filteredPool = useMemo(() => {
    let filtered = pool;
    if (dateFilter === 'Today') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s.createdDate) return false;
        const d = new Date(s.createdDate);
        return d.toDateString() === today.toDateString();
      });
    } else if (dateFilter === 'This Week') {
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      weekStart.setHours(0,0,0,0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23,59,59,999);
      filtered = filtered.filter(s => {
        if (!s.createdDate) return false;
        const d = new Date(s.createdDate);
        return d >= weekStart && d <= weekEnd;
      });
    } else if (dateFilter === 'This Month') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s.createdDate) return false;
        const d = new Date(s.createdDate);
        return (d.getMonth() + 1).toString() === monthFilter && d.getFullYear() === today.getFullYear();
      });
    } else if (dateFilter === 'Custom Date') {
      if (startDate && endDate) {
        const start = new Date(startDate);
        start.setHours(0,0,0,0);
        const end = new Date(endDate);
        end.setHours(23,59,59,999);
        filtered = filtered.filter(s => {
          if (!s.createdDate) return false;
          const d = new Date(s.createdDate);
          return d >= start && d <= end;
        });
      }
    }
    return filtered;
  }, [pool, dateFilter, monthFilter, startDate, endDate]);

  const displayName = user?.name || user?.empId || 'User';
  const initials = displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  // Determine portal title
  const portalTitle = isAdmin ? 'Business Command Center' : `Welcome, ${displayName} 👋`;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Lora:wght@400;500;600&family=Poppins:wght@300;400;500;600;700&display=swap');
        @keyframes toastIn { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
        @keyframes shimmer { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes epFadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .ep-new-tab-btn {
          padding:10px 20px; border:none; background:transparent;
          font-family:'Poppins',sans-serif; font-size:13px; font-weight:600;
          cursor:pointer; position:relative; transition:color 0.2s; white-space:nowrap;
          color:${C.muted};
        }
        .ep-new-tab-btn.active { color:${C.teal}; }
        .ep-new-tab-btn::after {
          content:''; position:absolute; bottom:0; left:0; right:0; height:3px;
          background:${C.goldGrad}; border-radius:2px 2px 0 0;
          transform:scaleX(0); transition:transform 0.25s ease;
        }
        .ep-new-tab-btn.active::after { transform:scaleX(1); }
        .ep-new-tab-btn:hover { color:${C.teal}; }
        .ep-tab-content { animation:epFadeIn 0.3s ease; }
      `}</style>

      <ToastContainer toasts={toasts} />

      <div style={{ minHeight:'100vh', background:C.beige, fontFamily:"'Poppins',sans-serif" }}>
        <div style={{ maxWidth:'1480px', margin:'0 auto', padding:'20px 20px' }}>

          {/* ── Header ── */}
          <div style={{
            background:C.navy, borderRadius:'16px', padding:'18px 28px',
            marginBottom:'20px', display:'flex', justifyContent:'space-between',
            alignItems:'center', flexWrap:'wrap', gap:'12px',
            boxShadow:'0 4px 24px rgba(27,42,74,0.25)',
          }}>
            <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
              <div style={{
                width:'44px', height:'44px', borderRadius:'50%',
                background:C.goldGrad, display:'flex', alignItems:'center',
                justifyContent:'center', color:'#fff', fontWeight:'800', fontSize:'16px',
                boxShadow:'0 3px 12px rgba(42,125,125,0.4)', flexShrink:0,
              }}>
                {initials}
              </div>
              <div>
                <div style={{ fontFamily:"'Playfair Display',serif", fontSize:'22px', fontWeight:'700', color:C.sky }}>
                  {portalTitle}
                </div>
                <div style={{ fontSize:'12px', color:'rgba(255,255,255,0.5)', marginTop:'2px' }}>
                  {isAdmin ? 'ADMIN PORTAL' : `Employee ID: ${user?.empId}`}
                </div>
              </div>
            </div>
            <div style={{ display:'flex', gap:'10px', flexWrap:'wrap' }}>
              <button
                onClick={loadPool}
                style={{
                  background:'transparent', color:C.teal, border:`1px solid ${C.teal}`,
                  padding:'8px 16px', borderRadius:'8px', cursor:'pointer',
                  fontFamily:"'Poppins',sans-serif", fontSize:'13px',
                }}
              >
                🔄 Refresh
              </button>
              {onLogout && (
                <button
                  onClick={onLogout}
                  style={{
                    background:'transparent', color:'#ef4444', border:'1px solid #ef4444',
                    padding:'8px 16px', borderRadius:'8px', cursor:'pointer',
                    fontFamily:"'Poppins',sans-serif", fontSize:'13px',
                  }}
                >
                  ⏻ Logout
                </button>
              )}
            </div>
          </div>

          {/* ── Tab Bar ── */}
          <div style={{
            background:C.white, borderRadius:'12px 12px 0 0',
            padding:'0 16px', display:'flex', gap:'4px',
            borderBottom:`2px solid ${C.border}`, overflowX:'auto',
            boxShadow:'0 2px 10px rgba(27,42,74,0.06)',
          }}>
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                className={`ep-new-tab-btn${activeTab === key ? ' active' : ''}`}
                onClick={() => {
                  setActiveTab(key);
                  if (key !== 'pool') handlePoolFilterReset();
                }}
              >
                {label}
              </button>
            ))}
            {loading && (
              <div style={{ marginLeft:'auto', alignSelf:'center', fontSize:'12px', color:C.muted, padding:'10px 12px' }}>
                ⏳ Loading pool…
              </div>
            )}
          </div>

          {/* ── Date Filter Bar ── */}
          <div style={{
            background:C.white, padding:'12px 16px', display:'flex', gap:'12px',
            alignItems:'center', borderLeft:`1px solid ${C.border}`, borderRight:`1px solid ${C.border}`,
            flexWrap:'wrap', fontFamily:"'Poppins',sans-serif",
          }}>
            <div style={{ fontSize:'12px', fontWeight:'600', color:C.navy, fontFamily:"'Poppins',sans-serif" }}>📅 Date Filter:</div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ padding:'6px 10px', borderRadius:'6px', border:`1px solid ${C.border}`, fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark, cursor:'pointer' }}
            >
              <option value="All Time">All Time</option>
              <option value="Today">Today</option>
              <option value="This Week">This Week</option>
              <option value="This Month">This Month</option>
              <option value="Custom Date">Custom Date</option>
            </select>
            {dateFilter === 'This Month' && (
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                style={{ padding:'6px 10px', borderRadius:'6px', border:`1px solid ${C.border}`, fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark, cursor:'pointer' }}
              >
                {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                  <option key={i} value={(i + 1).toString()}>{m}</option>
                ))}
              </select>
            )}
            {dateFilter === 'Custom Date' && (
              <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding:'6px 10px', borderRadius:'6px', border:`1px solid ${C.border}`, fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark }} />
                <span style={{ fontSize:'12px', color:C.muted }}>to</span>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding:'6px 10px', borderRadius:'6px', border:`1px solid ${C.border}`, fontSize:'12px', fontFamily:"'Poppins',sans-serif", color:C.dark }} />
              </div>
            )}
          </div>

          {/* ── Tab Content ── */}
          <div style={{
            background:C.white, borderRadius:'0 0 16px 16px',
            padding:'24px', marginBottom:'20px',
            boxShadow:'0 4px 20px rgba(0,0,0,0.07)',
            border:`1px solid ${C.border}`, borderTopWidth:0,
          }}>
            {loading && activeTab !== 'submit' ? (
              <div>
                <div style={{ fontSize:'13px', color:C.muted, marginBottom:'16px', fontWeight:'600' }}>
                  ⏳ Loading business pool…
                </div>
                {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
              </div>
            ) : (
              <div className="ep-tab-content" key={activeTab}>
                {activeTab === 'overview' && (
                  <EmployeeOverview
                    pool={filteredPool}
                    onFilterStage={handleFilterStage}
                    loading={false}
                  />
                )}
                {activeTab === 'pool' && (
                  <EmployeePool
                    pool={filteredPool}
                    onRefresh={loadPool}
                    onToast={showToast}
                    initialStageFilter={stageFilter}
                    isAdmin={isAdmin}
                  />
                )}
                {activeTab === 'callers' && (
                  <EmployeeCallers pool={filteredPool} isAdmin={isAdmin} />
                )}
                {activeTab === 'submit' && (
                  <EmployeeSubmit
                    pool={pool}
                    onRefresh={loadPool}
                    onToast={showToast}
                    user={user}
                  />
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}