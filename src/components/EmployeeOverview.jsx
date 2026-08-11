import { useMemo } from 'react';
import { getBucket, BUCKETS, displayValue } from '../utils/clinicUtils';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D', goldLight:'#87CEEB',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white:'#fff', bg:'#F5F0E6', border:'#d4cfc6', muted:'#888',
  navy:'#1B2A4A', teal:'#2A7D7D', sky:'#87CEEB',
};

function KPICard({ label, value, icon, color, sub }) {
  return (
    <div style={{
      background:C.white, borderRadius:'14px', padding:'18px 20px',
      boxShadow:'0 2px 16px rgba(27,42,74,0.07)', borderTop:`4px solid ${color || C.teal}`,
      flex:'1 1 0', minWidth:'130px',
    }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
        <span style={{ fontSize:'11px', fontWeight:'700', color:C.muted, textTransform:'uppercase', letterSpacing:'0.8px', fontFamily:"'Poppins',sans-serif" }}>
          {label}
        </span>
        <span style={{ fontSize:'20px' }}>{icon}</span>
      </div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:'34px', fontWeight:'700', color:C.navy, lineHeight:1 }}>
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
    const total = pool.length;
    const notContacted = pool.filter(c => !c.response).length;
    const activeLeads = pool.filter(c => (c.response || '').toLowerCase() === 'positive').length;
    const deadLeads = pool.filter(c => (c.response || '').toLowerCase() === 'negative').length;
    const proposalsSent = pool.filter(c => (c.proposalSent || '').toLowerCase() === 'yes').length;
    const proposalsAccepted = pool.filter(c => (c.proposalAccepted || '').toLowerCase() === 'yes').length;
    const paid = pool.filter(c => (c.paid || '').toLowerCase() === 'yes').length;
    const pending = pool.filter(c => (c.paid || '').toLowerCase() === 'pending').length;

    // Pipeline stages for funnel
    const positive = pool.filter(c => (c.response || '').toLowerCase() === 'positive').length;
    const sent = pool.filter(c => (c.proposalSent || '').toLowerCase() === 'yes').length;
    const accepted = pool.filter(c => (c.proposalAccepted || '').toLowerCase() === 'yes').length;
    const won = pool.filter(c => (c.paid || '').toLowerCase() === 'yes').length;

    const managers = pool.filter(c => c.managerName || c.managerName !== '');
    const recent = [...pool]
      .filter(c => c.lastUpdated)
      .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated))
      .slice(0, 10);

    // Conversion rates
    const positiveRate = total > 0 ? ((activeLeads / total) * 100).toFixed(1) : 0;
    const sentRate = activeLeads > 0 ? ((proposalsSent / activeLeads) * 100).toFixed(1) : 0;
    const acceptedRate = proposalsSent > 0 ? ((proposalsAccepted / proposalsSent) * 100).toFixed(1) : 0;
    const conversionRate = proposalsAccepted > 0 ? ((paid / proposalsAccepted) * 100).toFixed(1) : 0;
    const overallConversion = total > 0 ? ((paid / total) * 100).toFixed(1) : 0;

    return { 
      total, notContacted, activeLeads, deadLeads, 
      proposalsSent, proposalsAccepted, paid, pending,
      positive, sent, accepted, won,
      managers, recent,
      positiveRate, sentRate, acceptedRate, conversionRate, overallConversion
    };
  }, [pool]);

  const funnelStages = [
    { label:'Not Contacted',    count: stats.notContacted,  color: BUCKETS.GREY.color,      textColor: BUCKETS.GREY.textColor, borderColor: BUCKETS.GREY.borderColor, filter:'not_contacted' },
    { label:'Positive Response', count: stats.positive,      color: BUCKETS.GREEN.color,     textColor: BUCKETS.GREEN.textColor, borderColor: BUCKETS.GREEN.borderColor, filter:'positive' },
    { label:'Proposal Sent',    count: stats.sent,          color: BUCKETS.LIGHT_BLUE.color, textColor: BUCKETS.LIGHT_BLUE.textColor, borderColor: BUCKETS.LIGHT_BLUE.borderColor, filter:'proposal_sent' },
    { label:'Proposal Accepted', count: stats.accepted,      color: BUCKETS.AMBER.color,     textColor: BUCKETS.AMBER.textColor, borderColor: BUCKETS.AMBER.borderColor, filter:'proposal_accepted' },
    { label:'Won (Paid)',       count: stats.won,           color: BUCKETS.MINT.color,      textColor: BUCKETS.MINT.textColor, borderColor: BUCKETS.MINT.borderColor, filter:'paid' },
  ];

  const totalFunnel = stats.total;

  if (loading) return (
    <div style={{ padding:'40px', textAlign:'center' }}>
      <div style={{ fontSize:'32px', marginBottom:'12px' }}>⏳</div>
      <div style={{ color:C.muted, fontFamily:"'Poppins',sans-serif" }}>Loading business data…</div>
    </div>
  );

  return (
    <div style={{ fontFamily:"'Poppins',sans-serif" }}>

      {/* ── KPI Cards ── */}
      <div style={{ display:'flex', gap:'14px', flexWrap:'wrap', marginBottom:'24px' }}>
        <KPICard label="Total Businesses"     value={stats.total}            icon="🏢" color={C.teal} />
        <KPICard label="Not Contacted"       value={stats.notContacted}      icon="⚪" color="#9E9E9E" />
        <KPICard label="Active Leads"        value={stats.activeLeads}       icon="🔵" color="#1565C0" />
        <KPICard label="Dead Leads"          value={stats.deadLeads}         icon="🔴" color="#B71C1C" />
        <KPICard label="Proposals Sent"      value={stats.proposalsSent}     icon="📤" color={C.teal} />
        <KPICard label="Proposals Accepted"  value={stats.proposalsAccepted} icon="✅" color={C.green} />
        <KPICard label="Paid (Won)"          value={stats.paid}              icon="💰" color="#1B5E20" />
        <KPICard label="Pending"             value={stats.pending}           icon="⏳" color="#F57F17" />
      </div>

      {/* ── Conversion Rates ── */}
      <div style={{ display:'flex', gap:'14px', flexWrap:'wrap', marginBottom:'24px' }}>
        <KPICard label="Positive Rate"       value={`${stats.positiveRate}%`}     icon="📊" color={C.teal} />
        <KPICard label="Proposal Sent Rate"  value={`${stats.sentRate}%`}         icon="📤" color={C.teal} />
        <KPICard label="Acceptance Rate"     value={`${stats.acceptedRate}%`}     icon="✅" color={C.green} />
        <KPICard label="Conversion to Paid"  value={`${stats.conversionRate}%`}   icon="💰" color="#1B5E20" />
        <KPICard label="Overall Conversion"  value={`${stats.overallConversion}%`} icon="🏆" color={C.teal} />
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px', marginBottom:'24px' }}>

        {/* ── Pipeline Funnel ── */}
        <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(27,42,74,0.07)', borderTop:`4px solid ${C.teal}` }}>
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
        <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(27,42,74,0.07)', borderTop:`4px solid ${C.teal}` }}>
          <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
            📞 Contactable Managers
          </h3>
          <p style={{ fontSize:'12px', color:C.muted, margin:'0 0 14px' }}>
            {stats.managers.length} businesses have manager contact info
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
                    {['Business','Country','Manager','Caller'].map(h => (
                      <th key={h} style={{ padding:'6px 8px', textAlign:'left', color:C.muted, fontWeight:'600', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.6px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stats.managers.slice(0, 20).map((c, i) => (
                    <tr key={i} style={{ borderBottom:`1px solid ${C.border}`, background: i % 2 === 0 ? C.white : C.bg }}>
                      <td style={{ padding:'7px 8px', fontWeight:'600', color:C.dark, maxWidth:'120px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{displayValue(c.businessName)}</td>
                      <td style={{ padding:'7px 8px' }}>
                        <span style={{ background:'#E3F2FD', color:'#1565C0', padding:'1px 7px', borderRadius:'10px', fontSize:'11px', fontWeight:'600' }}>{displayValue(c.country)}</span>
                      </td>
                      <td style={{ padding:'7px 8px', color:c.managerName ? '#2E7D32' : C.muted }}>{displayValue(c.managerName) || '—'}</td>
                      <td style={{ padding:'7px 8px', color:C.muted }}>{displayValue(c.caller) || '—'}</td>
                    </tr>
                  ))}
                  {stats.managers.length > 20 && (
                    <tr><td colSpan="4" style={{ padding:'8px', textAlign:'center', color:C.muted, fontSize:'11px' }}>+{stats.managers.length - 20} more</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Updates Feed ── */}
      <div style={{ background:C.white, borderRadius:'16px', padding:'22px', boxShadow:'0 2px 16px rgba(27,42,74,0.07)', borderTop:`4px solid ${C.teal}` }}>
        <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:'17px', fontWeight:'700', color:C.dark, margin:'0 0 4px' }}>
          🕒 Recent Updates
        </h3>
        <p style={{ fontSize:'12px', color:C.muted, margin:'0 0 16px' }}>10 most recently modified businesses</p>
        {stats.recent.length === 0 ? (
          <div style={{ textAlign:'center', padding:'24px', color:C.muted, fontSize:'13px' }}>No recent updates</div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {stats.recent.map((c, i) => {
              const bucket = getBucket(c.response, c.proposalSent, c.proposalAccepted);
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
                      {displayValue(c.businessName)}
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
                      {displayValue(c.country)} • {displayValue(c.caller) || 'Unassigned'}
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