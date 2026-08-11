import { useMemo } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { BUCKETS, displayValue } from '../utils/clinicUtils';

const C = {
  dark:'#1B2A4A', gold:'#2A7D7D', goldLight:'#87CEEB',
  goldGrad:'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
  white:'#fff', bg:'#F5F0E6', border:'#d4cfc6', muted:'#888',
  navy:'#1B2A4A', teal:'#2A7D7D', sky:'#87CEEB',
};

const CALLER_COLORS = [
  { bg:'#E8F5E9', accent:'#2E7D32', border:'#81C784' },
  { bg:'#E3F2FD', accent:'#1565C0', border:'#64B5F6' },
  { bg:'#FFF3E0', accent:'#E65100', border:'#FFB74D' },
  { bg:'#F3E5F5', accent:'#6A1B9A', border:'#CE93D8' },
  { bg:'#E0F2F1', accent:'#00695C', border:'#4DB6AC' },
  { bg:'#FBE9E7', accent:'#D84315', border:'#FF8A65' },
];

function MiniBar({ label, count, color, borderColor }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'4px' }}>
      <div style={{ width:'90px', fontSize:'11px', color:C.muted, flexShrink:0 }}>{label}</div>
      <div style={{ flex:1, height:'14px', background:C.border, borderRadius:'4px', overflow:'hidden' }}>
        <div style={{ width:`${Math.max(count > 0 ? 10 : 0, count * 8)}px`, maxWidth:'100%', height:'100%', background:color, borderLeft:`2px solid ${borderColor}` }} />
      </div>
      <div style={{ width:'24px', textAlign:'right', fontSize:'11px', fontWeight:'700', color:C.dark }}>{count}</div>
    </div>
  );
}

function CallerCard({ caller, clinics, col }) {

  const stats = useMemo(() => {
    // Pipeline stages for this caller
    const notContacted   = clinics.filter(c => !c.response).length;
    const positive       = clinics.filter(c => (c.response||'').toLowerCase() === 'positive').length;
    const proposalSent   = clinics.filter(c => (c.proposalSent||'').toLowerCase() === 'yes').length;
    const proposalAccepted = clinics.filter(c => (c.proposalAccepted||'').toLowerCase() === 'yes').length;
    const paid           = clinics.filter(c => (c.paid||'').toLowerCase() === 'yes').length;
    const dead           = clinics.filter(c => (c.response||'').toLowerCase() === 'negative').length;
    const pending        = clinics.filter(c => (c.paid||'').toLowerCase() === 'pending').length;
    
    const managers       = clinics.filter(c => c.managerName);
    const actionQueue    = clinics.filter(c => c.response === 'Positive' && !c.proposalSent);
    
    const total = clinics.length;
    const positiveCount = clinics.filter(c => (c.response||'').toLowerCase() === 'positive').length;
    const positiveRate = total > 0 ? ((positiveCount / total) * 100).toFixed(1) : 0;
    const negativeRate = total > 0 ? ((dead / total) * 100).toFixed(1) : 0;
    const conversionRate = total > 0 ? ((paid / total) * 100).toFixed(1) : 0;
    const sentRate = positiveCount > 0 ? ((proposalSent / positiveCount) * 100).toFixed(1) : 0;
    const acceptedRate = proposalSent > 0 ? ((proposalAccepted / proposalSent) * 100).toFixed(1) : 0;

    return { 
      notContacted, positive, proposalSent, proposalAccepted, paid, dead, pending,
      managers, actionQueue, 
      total, positiveCount, positiveRate, negativeRate, conversionRate, sentRate, acceptedRate
    };
  }, [clinics]);

  const initials = caller.slice(0, 2).toUpperCase();

  const metrics = {
    total: stats.total,
    positive: stats.positiveCount,
    negative: stats.dead,
    proposalsSent: stats.proposalSent,
    proposalsAccepted: stats.proposalAccepted,
    paid: stats.paid,
    pending: stats.pending,
    positiveRate: stats.positiveRate,
    conversionRate: stats.conversionRate,
    sentRate: stats.sentRate,
    acceptedRate: stats.acceptedRate,
  };

  const generatePDFReport = (callerName, clinicsList, metricsData) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.setTextColor(35, 31, 32);
    doc.text(`Performance Report - ${callerName}`, 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30);
    
    doc.setFontSize(12);
    doc.setTextColor(35, 31, 32);
    doc.text(`Total Businesses: ${metricsData.total}`, 14, 45);
    doc.text(`Positive: ${metricsData.positive}`, 14, 55);
    doc.text(`Negative: ${metricsData.negative}`, 14, 65);
    doc.text(`Proposals Sent: ${metricsData.proposalsSent}`, 14, 75);
    doc.text(`Proposals Accepted: ${metricsData.proposalsAccepted}`, 14, 85);
    doc.text(`Paid: ${metricsData.paid}`, 14, 95);
    doc.text(`Pending: ${metricsData.pending}`, 14, 105);
    
    autoTable(doc, {
      head: [['Business', 'Country', 'Response', 'Proposal Sent', 'Proposal Accepted', 'Paid', 'Caller']],
      body: clinicsList.map(c => [
        displayValue(c.businessName),
        displayValue(c.country),
        displayValue(c.response),
        displayValue(c.proposalSent),
        displayValue(c.proposalAccepted),
        displayValue(c.paid),
        displayValue(c.caller)
      ]),
      startY: 115,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [142, 121, 62] },
    });
    
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Generated by Business Dashboard', 14, doc.internal.pageSize.height - 10);
    
    doc.save(`Performance_Report_${callerName}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportExcel = () => {
    const excelData = [
      { 'Metric': 'Total Businesses', 'Value': metrics.total },
      { 'Metric': 'Positive', 'Value': metrics.positive },
      { 'Metric': 'Negative', 'Value': metrics.negative },
      { 'Metric': 'Proposals Sent', 'Value': metrics.proposalsSent },
      { 'Metric': 'Proposals Accepted', 'Value': metrics.proposalsAccepted },
      { 'Metric': 'Paid', 'Value': metrics.paid },
      { 'Metric': 'Pending', 'Value': metrics.pending },
      { 'Metric': 'Positive Rate %', 'Value': metrics.positiveRate },
      { 'Metric': 'Sent Rate %', 'Value': metrics.sentRate },
      { 'Metric': 'Acceptance Rate %', 'Value': metrics.acceptedRate },
      { 'Metric': 'Conversion Rate %', 'Value': metrics.conversionRate },
    ];

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Performance');
    XLSX.writeFile(wb, `${caller}_Performance_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div style={{
      background:C.white, borderRadius:'18px',
      boxShadow:'0 3px 20px rgba(0,0,0,0.08)',
      border:`1px solid ${col.border}`,
      borderTop:`4px solid ${col.accent}`,
      overflow:'hidden', flex:'1 1 0', minWidth:'240px',
    }}>
      <div style={{ background:col.bg, padding:'18px 20px', borderBottom:`1px solid ${col.border}` }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
          <div style={{
            width:'44px', height:'44px', borderRadius:'50%',
            background:`linear-gradient(135deg, ${col.accent} 0%, ${col.border} 100%)`,
            display:'flex', alignItems:'center', justifyContent:'center',
            color:'#fff', fontWeight:'800', fontSize:'16px',
            boxShadow:`0 3px 10px ${col.border}80`,
          }}>
            {initials}
          </div>
          <div>
            <div style={{ fontFamily:"'Playfair Display',serif", fontSize:'18px', fontWeight:'700', color:col.accent }}>
              {caller}
            </div>
            <div style={{ fontSize:'12px', color:C.muted }}>
              {clinics.length} business{clinics.length !== 1 ? 'es' : ''} assigned
            </div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
            <button
              onClick={handleExportExcel}
              style={{ padding: '6px 12px', background: C.white, border: `1px solid ${col.border}`, borderRadius: '6px', fontSize: '11px', fontWeight: '600', color: col.accent, cursor: 'pointer', fontFamily: "'Poppins',sans-serif" }}
            >
              📥 Excel
            </button>
            <button
              onClick={() => generatePDFReport(caller, clinics, metrics)}
              style={{ padding: '6px 12px', background: col.accent, border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '600', color: '#fff', cursor: 'pointer', fontFamily: "'Poppins',sans-serif" }}
            >
              🖨️ PDF
            </button>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div style={{ padding:'16px 20px', borderBottom:`1px solid ${C.border}`, display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px' }}>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Positive Rate</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:'#2E7D32' }}>{stats.positiveRate}%</div>
        </div>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Sent Rate</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:'#1565C0' }}>{stats.sentRate}%</div>
        </div>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Acceptance Rate</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:'#6A1B9A' }}>{stats.acceptedRate}%</div>
        </div>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Conversion Rate</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:col.accent }}>{stats.conversionRate}%</div>
        </div>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Negative Rate</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:'#D84315' }}>{stats.negativeRate}%</div>
        </div>
        <div>
          <div style={{ fontSize:'10px', color:C.muted, textTransform:'uppercase' }}>Pending</div>
          <div style={{ fontSize:'14px', fontWeight:'700', color:'#F57F17' }}>{stats.pending}</div>
        </div>
      </div>

      {/* Mini Funnel */}
      <div style={{ padding:'16px 20px', borderBottom:`1px solid ${C.border}` }}>
        <div style={{ fontSize:'11px', fontWeight:'700', color:C.muted, textTransform:'uppercase', letterSpacing:'0.7px', marginBottom:'10px' }}>
          Pipeline
        </div>
        <MiniBar label="Not Contacted"   count={stats.notContacted}   color={BUCKETS.GREY.color}        borderColor={BUCKETS.GREY.borderColor} />
        <MiniBar label="Positive"        count={stats.positive}        color={BUCKETS.GREEN.color}       borderColor={BUCKETS.GREEN.borderColor} />
        <MiniBar label="Proposal Sent"   count={stats.proposalSent}    color={BUCKETS.LIGHT_BLUE.color}  borderColor={BUCKETS.LIGHT_BLUE.borderColor} />
        <MiniBar label="Accepted"        count={stats.proposalAccepted} color={BUCKETS.AMBER.color}       borderColor={BUCKETS.AMBER.borderColor} />
        <MiniBar label="Paid"            count={stats.paid}            color={BUCKETS.MINT.color}        borderColor={BUCKETS.MINT.borderColor} />
        <MiniBar label="Dead"            count={stats.dead}            color={BUCKETS.RED.color}         borderColor={BUCKETS.RED.borderColor} />
      </div>

      {/* Action Queue */}
      {stats.actionQueue.length > 0 && (
        <div style={{ padding:'14px 20px', borderBottom:`1px solid ${C.border}` }}>
          <div style={{ fontSize:'11px', fontWeight:'700', color:C.muted, textTransform:'uppercase', letterSpacing:'0.7px', marginBottom:'8px' }}>
            ⚡ Action Queue ({stats.actionQueue.length})
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'5px', maxHeight:'120px', overflowY:'auto' }}>
            {stats.actionQueue.map((c, i) => (
              <div key={i} style={{
                fontSize:'11px', padding:'5px 9px', borderRadius:'7px',
                background:BUCKETS.GREEN.bg, color:BUCKETS.GREEN.textColor,
                borderLeft:`3px solid ${BUCKETS.GREEN.borderColor}`,
                fontWeight:'600', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
              }}>
                📋 {displayValue(c.businessName)} <span style={{ fontWeight:'400', marginLeft:'4px' }}>{displayValue(c.country)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contactable Managers */}
      {stats.managers.length > 0 && (
        <div style={{ padding:'14px 20px' }}>
          <div style={{ fontSize:'11px', fontWeight:'700', color:C.muted, textTransform:'uppercase', letterSpacing:'0.7px', marginBottom:'8px' }}>
            📞 Contactable ({stats.managers.length})
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'5px', maxHeight:'130px', overflowY:'auto' }}>
            {stats.managers.map((c, i) => (
              <div key={i} style={{ fontSize:'11px', display:'flex', justifyContent:'space-between', alignItems:'center', padding:'4px 0', borderBottom:`1px solid ${C.border}` }}>
                <span style={{ fontWeight:'600', color:C.dark, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'60%' }}>
                  {displayValue(c.businessName)}
                </span>
                <span style={{ color:col.accent, fontWeight:'600', flexShrink:0 }}>
                  {displayValue(c.country)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {clinics.length === 0 && (
        <div style={{ padding:'24px', textAlign:'center', color:C.muted, fontSize:'13px' }}>
          No businesses assigned
        </div>
      )}
    </div>
  );
}

export default function EmployeeCallers({ pool, isAdmin }) {
  const callers = useMemo(() => {
    return [...new Set(pool.map(c => (c.caller || '').trim()).filter(Boolean))].sort();
  }, [pool]);

  const callerData = useMemo(() => {
    return callers.reduce((acc, caller) => {
      acc[caller] = pool.filter(c => (c.caller || '').trim().toLowerCase() === caller.toLowerCase());
      return acc;
    }, {});
  }, [pool, callers]);

  const unassigned = pool.filter(c => !(c.caller || '').trim());

  return (
    <div style={{ fontFamily:"'Poppins',sans-serif" }}>
      <div style={{ display:'flex', gap:'18px', flexWrap:'wrap', alignItems:'stretch' }}>
        {callers.map((caller, i) => (
          <CallerCard key={caller} caller={caller} clinics={callerData[caller]} col={CALLER_COLORS[i % CALLER_COLORS.length]} />
        ))}
      </div>

      {isAdmin && unassigned.length > 0 && (
        <div style={{
          marginTop:'20px', background:C.white, borderRadius:'14px',
          padding:'16px 20px', boxShadow:'0 2px 12px rgba(0,0,0,0.06)',
          border:`1px solid ${C.border}`, borderTop:`4px solid ${C.muted}`,
        }}>
          <div style={{ fontSize:'13px', fontWeight:'700', color:C.muted, marginBottom:'10px' }}>
            ⚠️ Unassigned Businesses ({unassigned.length})
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'6px' }}>
            {unassigned.slice(0, 30).map((c, i) => (
              <span key={i} style={{ background:C.bg, padding:'3px 10px', borderRadius:'10px', fontSize:'11px', color:C.dark, border:`1px solid ${C.border}` }}>
                {displayValue(c.businessName)}
              </span>
            ))}
            {unassigned.length > 30 && <span style={{ fontSize:'11px', color:C.muted }}>+{unassigned.length - 30} more</span>}
          </div>
        </div>
      )}
    </div>
  );
}