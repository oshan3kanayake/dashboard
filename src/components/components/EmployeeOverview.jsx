import { useMemo } from 'react';
import { getBucket, BUCKETS } from '../utils/clinicUtils';

const C = {
  dark:'#231F20', gold:'#8E793E', goldLight:'#AD974F',
  goldGrad:'linear-gradient(135deg, #8E793E 0%, #AD974F 100%)',
  white:'#fff', bg:'#f8f7f5', border:'#e8e2d8', muted:'#888',
};

function KPICard({ label, value, icon, color, sub }) {
  return (
    <div style={{
      background:C.white, borderRadius:'14px', padding:'18px 20px',
      boxShadow:'0 2px 16px rgba(0,0,0,0.07)', borderTop:`4px solid ${color || C.gold}`,
      flex:'1 1 0', minWidth:'130px',
    }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
        <span style={{ fontSize:'11px', fontWeight:'700', color:C.muted, textTransform:'uppercase', letterSpacing:'0.8px' }}>
          {label}
        </span>
        <span style={{ fontSize:'20px' }}>{icon}</span>
      </div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:'34px', fontWeight:'700', color:C.dark, lineHeight:1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize:'12px', color:C.muted, marginTop:'5px' }}>{sub}</div>}
    </div>
  );
}

function FunnelBar({ label, count, total, color, textColor, borderColor, onClick }) {
  const pct = total > 0 ? Math.max((count / total) * 100, count > 0 ? 4 : 0) : 0;
  return (
    <div
      onClick={onClick}
      style={{ display:'flex', alignItems:'center', gap:'12px', cursor:'pointer', padding:'6px 0' }}
      title={`Filter by: ${label}`}
    >
      <div style={{ width:'140px', fontSize:'12px', fontWeight:'600', color:C.dark, flexShrink:0 }}>{label}</div>
      <div style={{ flex:1, height:'26px', background:C.border, borderRadius:'6px', overflow:'hidden', position:'relative' }}>
        <div style={{
          width:`${pct}%`, height:'100%', background:color,
          borderRadius:'6px', transition:'width 0.4s ease',
          display:'flex', alignItems:'center', paddingLeft:'8px',
          borderLeft:`3px solid ${borderColor}`,
        }}>
          {count > 0 && (
            <span style={{ fontSize:'11px', fontWeight:'700', color:textColor, whiteSpace:'nowrap' }}>
              {count}
            </span>
          )}
        </div>
        {count === 0 && (
          <span style={{ position:'absolute', left:'10px', top:'50%', transform:'translateY(-50%)', fontSize:'11px', color:C.muted }}>0</span>
        )}
      </div>
      <div style={{ width:'40px', textAlign:'right', fontSize:'12px', fontWeight:'700', color:C.muted }}>{count}</div>
    </div>
  );
}

export default function EmployeeOverview({ pool, onFilterStage, loading }) {
  const stats = useMemo(() => {
    const total         = pool.length;
    const notContacted  = pool.filter(c => !c.response && !c.status).length;
    const activeLeads   = pool.filter(c => (c.response || '').toLowerCase() === 'positive').length;
    const dead          = pool.filter(c => (c.response || '').toLowerCase() === 'negative').length;
    const dealsClosed   = pool.filter(c => ['deal closed','subscribed'].includes((c.status || '').toLowerCase())).length;
    const subscribed    = pool.filter(c => (c.status || '').toLowerCase() === 'subscribed').length;

    const followUp      = pool.filter(c => {
      const r = (c.response || '').toLowerCase(), s = (c.status || '').toLowerCase();
      return r === 'positive' && s === 'waiting for manager';
    }).length;
    const presentation  = pool.filter(c => {
      const r = (c.response || '').toLowerCase(), s = (c.status || '').toLowerCase();
      return r === 'positive' && s === 'presentation positive';
    }).length;
    const closing       = pool.filter(c => {
      const r = (c.response || '').toLowerCase(), s = (c.status || '').toLowerCase();
      return r === 'positive' && s === 'deal closed';
    }).length;
    const won           = pool.filter(c => (c.status || '').toLowerCase() === 'subscribed').length;

    const managers = pool.filter(c => c.practiceManagerName || c.practiceManagerDirectNumber);
    const recent   = [...pool]
      .filter(c => c.lastUpdated)
      .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated))
      .slice(0, 10);

    return { total, notContacted, activeLeads, dead, dealsClosed, subscribed, followUp, presentation, closing, won, managers, recent };
  }, [pool]);

  const funnelStages = [
    { label:'Not Contacted',    count: stats.notContacted,  ...BUCKETS.NOT_CONTACTED,    filter:'not_contacted' },
    { label:'Active Follow-up', count: stats.followUp,      ...BUCKETS.ACTIVE_FOLLOWUP,   filter:'follow_up' },
    { label:'Active Presentation',count:stats.presentation, ...BUCKETS.ACTIVE_PRESENTATION,filter:'presentation' },
    { label:'Active Closing',   count: stats.closing,       ...BUCKETS.ACTIVE_CLOSING,    filter:'closing' },
    { label:'Won (Subscribed)', count: stats.won,           ...BUCKETS.WON,               filter:'won' },
  ];

  const totalFunnel = stats.total;

  if (loading) return (
    <div style={{ padding:'40px', textAlign:'center' }}>
      <div style={{ fontSize:'32px', marginBottom:'12px' }}>⏳</div>
      <div style={{ color:C.muted, fontFamily:"'Poppins',sans-serif" }}>Loading clinic data…</div>
    </div>
  );

  return (
    <div style={{ fontFamily:"'Poppins',sans-serif" }}>

      {/* ── KPI Cards ── */}
      <div style={{ display:'flex', gap:'14px', flexWrap:'wrap', marginBottom:'24px' }}>
        <KPICard label="Total in Pool"     value={stats.total}        icon="🏥" color={C.gold} />
        <KPICard label="Not Contacted"     value={stats.notContacted} icon="⚪" color="#9E9E9E" />
        <KPICard label="Active Leads"      value={stats.activeLeads}  icon="🔵" color="#1565C0" />
        <KPICard label="Dead Leads"        value={stats.dead}         icon="🔴" color="#B71C1C" />
        <KPICard label="Deals Closed"      value={stats.dealsClosed}  icon="🤝" color="#2E7D32" />
        <KPICard label="Won (Subscribed)"  value={stats.subscribed}   icon="🌲" color="#1B5E20" />
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px', marginBottom:'24px' }}>

        {/* ── Pipeline Funnel ── */}
        <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(0,0,0,0.07)', borderTop:`4px solid ${C.gold}` }}>
          <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
            📊 Pipeline Funnel
          </h3>
          <p style={{ fontSize:'12px', color:C.muted, margin:'0 0 18px' }}>Click a stage to filter the Pool tab</p>
          <div>
            {funnelStages.map((stage) => (
              <FunnelBar
                key={stage.label}
                label={stage.label}
                count={stage.count}
                total={totalFunnel}
                color={stage.color}
                textColor={stage.textColor}
                borderColor={stage.borderColor}
                onClick={() => onFilterStage(stage.filter)}
              />
            ))}
          </div>
        </div>

        {/* ── Contactable Managers ── */}
        <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(0,0,0,0.07)', borderTop:`4px solid #4CAF50` }}>
          <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
            📞 Contactable Managers
          </h3>
          <p style={{ fontSize:'12px', color:C.muted, margin:'0 0 14px' }}>
            {stats.managers.length} clinics have manager contact info
          </p>
          {stats.managers.length === 0 ? (
            <div style={{ textAlign:'center', padding:'24px', color:C.muted, fontSize:'13px' }}>
              No manager data available yet
            </div>
          ) : (
            <div style={{ overflowY:'auto', maxHeight:'280px' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'12px' }}>
                <thead style={{ position:'sticky', top:0, background:C.white }}>
                  <tr style={{ borderBottom:`2px solid ${C.border}` }}>
                    {['Clinic','State','Manager','Number','Caller'].map(h => (
                      <th key={h} style={{ padding:'6px 8px', textAlign:'left', color:C.muted, fontWeight:'600', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.6px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stats.managers.map((c, i) => (
                    <tr key={i} style={{ borderBottom:`1px solid ${C.border}`, background: i % 2 === 0 ? C.white : C.bg }}>
                      <td style={{ padding:'7px 8px', fontWeight:'600', color:C.dark, maxWidth:'120px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.medicalCenterName}</td>
                      <td style={{ padding:'7px 8px' }}>
                        <span style={{ background:'#E3F2FD', color:'#1565C0', padding:'1px 7px', borderRadius:'10px', fontSize:'11px', fontWeight:'600' }}>{c.state}</span>
                      </td>
                      <td style={{ padding:'7px 8px', color:c.practiceManagerName ? '#2E7D32' : C.muted }}>{c.practiceManagerName || '—'}</td>
                      <td style={{ padding:'7px 8px' }}>
                        {c.practiceManagerDirectNumber
                          ? <a href={`tel:${c.practiceManagerDirectNumber}`} style={{ color:C.gold, fontWeight:'600' }}>{c.practiceManagerDirectNumber}</a>
                          : <span style={{ color:C.muted }}>—</span>}
                      </td>
                      <td style={{ padding:'7px 8px', color:C.muted }}>{c.caller || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Updates Feed ── */}
      <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(0,0,0,0.07)', borderTop:`4px solid ${C.goldLight}` }}>
        <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
          🕒 Recent Updates
        </h3>
        <p style={{ fontSize:'12px', color:C.muted, margin:'0 0 16px' }}>10 most recently modified clinics</p>
        {stats.recent.length === 0 ? (
          <div style={{ textAlign:'center', padding:'24px', color:C.muted, fontSize:'13px' }}>No recent updates</div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {stats.recent.map((c, i) => {
              const bucket = getBucket(c.response, c.status);
              return (
                <div
                  key={i}
                  style={{
                    display:'flex', alignItems:'center', gap:'12px', padding:'10px 14px',
                    borderRadius:'10px', background:C.bg,
                    borderLeft:`4px solid ${bucket.borderColor}`,
                  }}
                >
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:'600', fontSize:'13px', color:C.dark, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c.medicalCenterName}
                    </div>
                    <div style={{ fontSize:'11px', color:C.muted, marginTop:'2px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c.notes ? c.notes.slice(0, 70) + (c.notes.length > 70 ? '…' : '') : 'No notes'}
                    </div>
                  </div>
                  <div style={{ flexShrink:0, display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'4px' }}>
                    <span style={{
                      background:bucket.color, color:bucket.textColor,
                      padding:'2px 9px', borderRadius:'10px', fontSize:'10px', fontWeight:'700', whiteSpace:'nowrap',
                    }}>
                      {bucket.label}
                    </span>
                    <span style={{ fontSize:'10px', color:C.muted }}>
                      {c.state} • {c.caller || 'Unassigned'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
