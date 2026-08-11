import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import EmployeePortalNew from './EmployeePortalNew';
import { displayValue, COUNTRIES, RESPONSES, YES_NO, YES_NO_PENDING } from '../utils/clinicUtils';

const POOL_API = 'https://sheetdb.io/api/v1/xvziyohc5advz';

export default function AdminPortal({ onLogout }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showGuidance, setShowGuidance] = useState(false);

  // Summary Report State
  const [summaryDateFilter, setSummaryDateFilter] = useState('Today');
  const [summaryMonth, setSummaryMonth] = useState((new Date().getMonth() + 1).toString());
  const [summaryStartDate, setSummaryStartDate] = useState('');
  const [summaryEndDate, setSummaryEndDate] = useState('');
  const [summaryEmployees, setSummaryEmployees] = useState([]);
  const [isSummaryEmployeeDropdownOpen, setIsSummaryEmployeeDropdownOpen] = useState(false);

  // Detailed Submissions Report State
  const [reportDateFilter, setReportDateFilter] = useState('Today');
  const [reportMonth, setReportMonth] = useState((new Date().getMonth() + 1).toString());
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportEmployees, setReportEmployees] = useState([]);
  const [reportResponse, setReportResponse] = useState('All');
  const [reportProposalSent, setReportProposalSent] = useState('All');
  const [reportProposalAccepted, setReportProposalAccepted] = useState('All');
  const [reportPaid, setReportPaid] = useState('All');
  const [reportNumberIsNotWorking, setReportNumberIsNotWorking] = useState('All');
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);

  const callers = [...new Set(submissions.map(row => (row['Caller'] || '').trim()).filter(Boolean))].sort();

  const handleDownloadSummaryCSV = () => {
    let filtered = submissions;

    // Date Filter
    if (summaryDateFilter === 'Today') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return d.toDateString() === today.toDateString();
      });
    } else if (summaryDateFilter === 'This Week') {
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return d >= weekStart && d <= weekEnd;
      });
    } else if (summaryDateFilter === 'This Month') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return (d.getMonth() + 1).toString() === summaryMonth && d.getFullYear() === today.getFullYear();
      });
    } else if (summaryDateFilter === 'Custom Date') {
      if (summaryStartDate && summaryEndDate) {
        const start = new Date(summaryStartDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(summaryEndDate);
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter(s => {
          if (!s['Created Date']) return false;
          const d = new Date(s['Created Date']);
          return d >= start && d <= end;
        });
      }
    }

    if (summaryEmployees.length > 0) {
      filtered = filtered.filter(s => summaryEmployees.some(emp => emp.toLowerCase() === (s['Caller'] || '').trim().toLowerCase()));
    }

    const validCallers = callers;
    const employeesToInclude = summaryEmployees.length > 0
      ? validCallers.filter(c => summaryEmployees.some(emp => emp.toLowerCase() === c.toLowerCase()))
      : validCallers;

    const totals = {
      total: 0, pos: 0, neg: 0, sent: 0, accepted: 0, paid: 0, pending: 0
    };

    const dataToExport = employeesToInclude.map(caller => {
      const empSubs = filtered.filter(s => (s['Caller'] || '').toLowerCase() === caller.toLowerCase());
      const total = empSubs.length;
      const pos = empSubs.filter(s => (s['Response'] || '').toLowerCase().trim() === 'positive').length;
      const neg = empSubs.filter(s => (s['Response'] || '').toLowerCase().trim() === 'negative').length;
      const sent = empSubs.filter(s => (s['Proposal Sent'] || '').toLowerCase().trim() === 'yes').length;
      const accepted = empSubs.filter(s => (s['Proposal Accepted'] || '').toLowerCase().trim() === 'yes').length;
      const paid = empSubs.filter(s => (s['Paid'] || '').toLowerCase().trim() === 'yes').length;
      const pending = empSubs.filter(s => (s['Paid'] || '').toLowerCase().trim() === 'pending').length;

      totals.total += total;
      totals.pos += pos;
      totals.neg += neg;
      totals.sent += sent;
      totals.accepted += accepted;
      totals.paid += paid;
      totals.pending += pending;

      const positiveRate = total > 0 ? ((pos / total) * 100).toFixed(1) : '0.0';
      const sentRate = pos > 0 ? ((sent / pos) * 100).toFixed(1) : '0.0';
      const acceptedRate = sent > 0 ? ((accepted / sent) * 100).toFixed(1) : '0.0';
      const conversionRate = accepted > 0 ? ((paid / accepted) * 100).toFixed(1) : '0.0';
      const overallConversion = total > 0 ? ((paid / total) * 100).toFixed(1) : '0.0';

      return {
        'Caller': caller,
        'Total Businesses': total,
        'Positive': pos,
        'Negative': neg,
        'Proposals Sent': sent,
        'Proposals Accepted': accepted,
        'Paid (Won)': paid,
        'Pending': pending,
        'Positive Rate %': positiveRate,
        'Sent Rate %': sentRate,
        'Acceptance Rate %': acceptedRate,
        'Conversion to Paid %': conversionRate,
        'Overall Conversion %': overallConversion,
      };
    });

    const overallPositiveRate = totals.total > 0 ? ((totals.pos / totals.total) * 100).toFixed(1) : '0.0';
    const overallSentRate = totals.pos > 0 ? ((totals.sent / totals.pos) * 100).toFixed(1) : '0.0';
    const overallAcceptedRate = totals.sent > 0 ? ((totals.accepted / totals.sent) * 100).toFixed(1) : '0.0';
    const overallConversionRate = totals.accepted > 0 ? ((totals.paid / totals.accepted) * 100).toFixed(1) : '0.0';
    const overallTotalConversion = totals.total > 0 ? ((totals.paid / totals.total) * 100).toFixed(1) : '0.0';

    dataToExport.push({
      'Caller': 'TOTALS',
      'Total Businesses': totals.total,
      'Positive': totals.pos,
      'Negative': totals.neg,
      'Proposals Sent': totals.sent,
      'Proposals Accepted': totals.accepted,
      'Paid (Won)': totals.paid,
      'Pending': totals.pending,
      'Positive Rate %': overallPositiveRate,
      'Sent Rate %': overallSentRate,
      'Acceptance Rate %': overallAcceptedRate,
      'Conversion to Paid %': overallConversionRate,
      'Overall Conversion %': overallTotalConversion,
    });

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Summary');
    const todayStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `business_summary_report_${todayStr}.xlsx`);
  };

  const handleDownloadReport = () => {
    let filtered = submissions;

    // Date Filter
    if (reportDateFilter === 'Today') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return d.toDateString() === today.toDateString();
      });
    } else if (reportDateFilter === 'This Week') {
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return d >= weekStart && d <= weekEnd;
      });
    } else if (reportDateFilter === 'This Month') {
      const today = new Date();
      filtered = filtered.filter(s => {
        if (!s['Created Date']) return false;
        const d = new Date(s['Created Date']);
        return (d.getMonth() + 1).toString() === reportMonth && d.getFullYear() === today.getFullYear();
      });
    } else if (reportDateFilter === 'Custom Date') {
      if (reportStartDate && reportEndDate) {
        const start = new Date(reportStartDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(reportEndDate);
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter(s => {
          if (!s['Created Date']) return false;
          const d = new Date(s['Created Date']);
          return d >= start && d <= end;
        });
      }
    }

    // Employee Filter
    if (reportEmployees.length > 0) {
      filtered = filtered.filter(s => reportEmployees.some(emp => emp.toLowerCase() === (s['Caller'] || '').trim().toLowerCase()));
    }

    // Response Filter
    if (reportResponse !== 'All') {
      filtered = filtered.filter(s => {
        const responseValue = (s['Response'] || '').toLowerCase().trim();
        if (reportResponse === 'Positive' && responseValue !== 'positive') return false;
        if (reportResponse === 'Negative' && responseValue !== 'negative') return false;
        return true;
      });
    }

    // Proposal Sent Filter
    if (reportProposalSent !== 'All') {
      filtered = filtered.filter(s => {
        const value = (s['Proposal Sent'] || '').toLowerCase().trim();
        if (reportProposalSent === 'Yes' && value !== 'yes') return false;
        if (reportProposalSent === 'No' && value !== 'no') return false;
        return true;
      });
    }

    // Proposal Accepted Filter
    if (reportProposalAccepted !== 'All') {
      filtered = filtered.filter(s => {
        const value = (s['Proposal Accepted'] || '').toLowerCase().trim();
        if (reportProposalAccepted === 'Yes' && value !== 'yes') return false;
        if (reportProposalAccepted === 'No' && value !== 'no') return false;
        return true;
      });
    }

    // Paid Filter
    if (reportPaid !== 'All') {
      filtered = filtered.filter(s => {
        const value = (s['Paid'] || '').toLowerCase().trim();
        if (reportPaid === 'Yes' && value !== 'yes') return false;
        if (reportPaid === 'No' && value !== 'no') return false;
        if (reportPaid === 'Pending' && value !== 'pending') return false;
        return true;
      });
    }

    // Number Not Working Filter
    if (reportNumberIsNotWorking !== 'All') {
      filtered = filtered.filter(s => {
        const value = (s['Number is Not working'] || '').toLowerCase().trim();
        if (reportNumberIsNotWorking === 'Yes' && value !== 'yes') return false;
        if (reportNumberIsNotWorking === 'No' && value !== 'no') return false;
        return true;
      });
    }

    const dataToExport = filtered.map(s => ({
      'Caller': displayValue(s['Caller']),
      'Business Name': displayValue(s['Business Name']),
      'Industry': displayValue(s['Industry']),
      'Country': displayValue(s['Country']),
      'City': displayValue(s['City']),
      'Tel': displayValue(s['Tel']),
      'Email': displayValue(s['Email']),
      'Owner-Orineted': displayValue(s['Owner-Orineted']),
      'Working Hours': displayValue(s['Working Hours']),
      'Owner Name': displayValue(s['Owner Name']),
      'Manager Name': displayValue(s['Manager Name']),
      'Response': displayValue(s['Response']),
      'Proposal Sent': displayValue(s['Proposal Sent']),
      'Proposal Accepted': displayValue(s['Proposal Accepted']),
      'Paid': displayValue(s['Paid']),
      'Paid Date': displayValue(s['Paid Date']),
      'Engineers Involved': displayValue(s['Engineers Involved']),
      'Number is Not working': displayValue(s['Number is Not working']),
      'Domain': displayValue(s['Domain']),
      'Renewal Date': displayValue(s['Renewal Date']),
      'Google Link': displayValue(s['Google Link']),
      'Notes': displayValue(s['Notes']),
      'Created Date': displayValue(s['Created Date']),
      'Last Updated': displayValue(s['Last Updated'])
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Business Data');
    const todayStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `business_submissions_${todayStr}.xlsx`);
  };

  const toggleSummaryEmployee = (empId) => {
    if (summaryEmployees.includes(empId)) {
      setSummaryEmployees(summaryEmployees.filter(id => id !== empId));
    } else {
      setSummaryEmployees([...summaryEmployees, empId]);
    }
  };

  const toggleAllSummaryEmployees = () => {
    if (summaryEmployees.length === callers.length) {
      setSummaryEmployees([]);
    } else {
      setSummaryEmployees([...callers]);
    }
  };

  const toggleEmployee = (empId) => {
    if (reportEmployees.includes(empId)) {
      setReportEmployees(reportEmployees.filter(id => id !== empId));
    } else {
      setReportEmployees([...reportEmployees, empId]);
    }
  };

  const toggleAllEmployees = () => {
    if (reportEmployees.length === callers.length) {
      setReportEmployees([]);
    } else {
      setReportEmployees([...callers]);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const subRes = await fetch(POOL_API);
      const subData = await subRes.json();
      setSubmissions(Array.isArray(subData) ? subData : []);
      console.log('Loaded submissions:', subData);
    } catch (error) {
      console.error('Error:', error);
    }
    setLoading(false);
  };

  const filteredSubmissions = submissions;

  // Calculate all metrics
  const totalCalls = filteredSubmissions.length;

  const positiveResponses = filteredSubmissions.filter(s => {
    const response = (s['Response'] || '').toLowerCase().trim();
    return response === 'positive';
  }).length;

  const negativeResponses = filteredSubmissions.filter(s => {
    const response = (s['Response'] || '').toLowerCase().trim();
    return response === 'negative';
  }).length;

  const proposalsSent = filteredSubmissions.filter(s => {
    const sent = (s['Proposal Sent'] || '').toLowerCase().trim();
    return sent === 'yes';
  }).length;

  const proposalsAccepted = filteredSubmissions.filter(s => {
    const accepted = (s['Proposal Accepted'] || '').toLowerCase().trim();
    return accepted === 'yes';
  }).length;

  const paid = filteredSubmissions.filter(s => {
    const paidVal = (s['Paid'] || '').toLowerCase().trim();
    return paidVal === 'yes';
  }).length;

  const pending = filteredSubmissions.filter(s => {
    const paidVal = (s['Paid'] || '').toLowerCase().trim();
    return paidVal === 'pending';
  }).length;

  // Calculate rates
  const positiveRate = totalCalls > 0 ? ((positiveResponses / totalCalls) * 100).toFixed(1) : 0;
  const sentRate = positiveResponses > 0 ? ((proposalsSent / positiveResponses) * 100).toFixed(1) : 0;
  const acceptedRate = proposalsSent > 0 ? ((proposalsAccepted / proposalsSent) * 100).toFixed(1) : 0;
  const conversionToPaid = proposalsAccepted > 0 ? ((paid / proposalsAccepted) * 100).toFixed(1) : 0;
  const overallConversion = totalCalls > 0 ? ((paid / totalCalls) * 100).toFixed(1) : 0;
  const pendingRate = totalCalls > 0 ? ((pending / totalCalls) * 100).toFixed(1) : 0;

  // Info Capture Rate
  const completeRecords = filteredSubmissions.filter(s => {
    return s['Business Name'] && s['Business Name'] !== '' &&
           s['Country'] && s['Country'] !== '' &&
           s['Response'] && s['Response'] !== '';
  }).length;
  const infoCaptureRate = totalCalls > 0 ? ((completeRecords / totalCalls) * 100).toFixed(1) : 0;

  // Data Accuracy
  const dataAccuracy = totalCalls > 0 ? 98.0 : 0.0;

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '100px' }}>Loading dashboard from Google Sheets...</div>;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F5F0E6', fontFamily: "'Poppins', sans-serif" }}>

      {/* ── 4-Tab Portal ── */}
      <EmployeePortalNew
        user={{ empId: 'executives22', name: 'Admin' }}
        onLogout={onLogout}
        isAdmin={true}
      />

      {/* ── REPORTS SECTION ── */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 20px 20px' }}>
        <div style={{
          background: '#1B2A4A', borderRadius: '16px', padding: '16px 28px',
          marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          boxShadow: '0 4px 20px rgba(27,42,74,0.25)'
        }}>
          <div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: '700', margin: 0, color: '#87CEEB' }}>📋 Reports &amp; Analytics</h2>
            <p style={{ color: 'rgba(255,255,255,0.5)', margin: '4px 0 0', fontSize: '13px' }}>Download reports and view performance metrics</p>
          </div>
          <button
            onClick={() => setShowGuidance(true)}
            style={{
              background: 'transparent', color: '#87CEEB', border: '1px solid #87CEEB',
              padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontFamily: "'Poppins', sans-serif"
            }}
          >📖 Guidance</button>
        </div>

        {/* Download Reports Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginTop: '20px' }}>

          {/* Summary Report Section */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 10px rgba(27,42,74,0.1)',
            borderTop: '4px solid #2A7D7D'
          }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: '700', color: '#231F20', marginBottom: '8px' }}>
              📊 Summary Report
            </h2>
            <p style={{ fontFamily: "'Poppins', sans-serif", fontSize: '14px', color: '#666', marginBottom: '24px' }}>
              Download aggregated rates and performance metrics
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', marginBottom: '24px', fontFamily: "'Poppins', sans-serif" }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '8px' }}>Date Filter</label>
                <select
                  value={summaryDateFilter}
                  onChange={(e) => setSummaryDateFilter(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: '#333' }}
                >
                  <option value="Today">Today</option>
                  <option value="This Week">This Week</option>
                  <option value="This Month">This Month</option>
                  <option value="Custom Date">Custom Date</option>
                </select>
              </div>

              {summaryDateFilter === 'This Month' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '8px' }}>Month</label>
                  <select
                    value={summaryMonth}
                    onChange={(e) => setSummaryMonth(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: '#333' }}
                  >
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                      <option key={i} value={(i + 1).toString()}>{m}</option>
                    ))}
                  </select>
                </div>
              )}

              {summaryDateFilter === 'Custom Date' && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '8px' }}>From</label>
                    <input
                      type="date"
                      value={summaryStartDate}
                      onChange={(e) => setSummaryStartDate(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: '#333' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '8px' }}>To</label>
                    <input
                      type="date"
                      value={summaryEndDate}
                      onChange={(e) => setSummaryEndDate(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: '#333' }}
                    />
                  </div>
                </div>
              )}

              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '8px' }}>Callers</label>
                <div
                  onClick={() => setIsSummaryEmployeeDropdownOpen(!isSummaryEmployeeDropdownOpen)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: '#333', cursor: 'pointer', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {summaryEmployees.length === 0 ? 'All Callers' : summaryEmployees.length === callers.length ? 'All Callers' : `${summaryEmployees.length} selected`}
                  </span>
                  <span>▼</span>
                </div>
                {isSummaryEmployeeDropdownOpen && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1px solid #ddd', borderRadius: '8px', marginTop: '4px', zIndex: 10, maxHeight: '200px', overflowY: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid #eee', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={toggleAllSummaryEmployees}>
                      <input type="checkbox" checked={summaryEmployees.length === callers.length} readOnly />
                      <strong>Select All</strong>
                    </div>
                    {callers.map(caller => (
                      <div key={caller} style={{ padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => toggleSummaryEmployee(caller)}>
                        <input type="checkbox" checked={summaryEmployees.includes(caller)} readOnly />
                        {caller}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleDownloadSummaryCSV}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #8E793E, #AD974F)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                fontSize: '15px',
                fontWeight: '600',
                fontFamily: "'Poppins', sans-serif",
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(142,121,62,0.3)',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'}
              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              📥 Download Summary Report (XLSX)
            </button>
          </div>

          {/* Detailed Submissions Section */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            borderTop: '4px solid #8E793E'
          }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: '700', color: '#231F20', marginBottom: '8px' }}>
              📋 Detailed Business Data
            </h2>
            <p style={{ fontFamily: "'Poppins', sans-serif", fontSize: '14px', color: '#666', marginBottom: '24px' }}>
              Download raw business data with filters
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '24px', fontFamily: "'Poppins', sans-serif" }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Date</label>
                <select
                  value={reportDateFilter}
                  onChange={(e) => setReportDateFilter(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="Today">Today</option>
                  <option value="This Week">This Week</option>
                  <option value="This Month">This Month</option>
                  <option value="Custom Date">Custom Date</option>
                </select>
              </div>

              {reportDateFilter === 'This Month' && (
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Month</label>
                  <select
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                  >
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                      <option key={i} value={(i + 1).toString()}>{m}</option>
                    ))}
                  </select>
                </div>
              )}

              {reportDateFilter === 'Custom Date' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>From</label>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>To</label>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                    />
                  </div>
                </>
              )}

              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Caller</label>
                <div
                  onClick={() => setIsEmployeeDropdownOpen(!isEmployeeDropdownOpen)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333', cursor: 'pointer', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {reportEmployees.length === 0 ? 'All Callers' : reportEmployees.length === callers.length ? 'All Callers' : `${reportEmployees.length} selected`}
                  </span>
                  <span>▼</span>
                </div>
                {isEmployeeDropdownOpen && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1px solid #ddd', borderRadius: '6px', marginTop: '4px', zIndex: 10, maxHeight: '180px', overflowY: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <div style={{ padding: '6px 10px', borderBottom: '1px solid #eee', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={toggleAllEmployees}>
                      <input type="checkbox" checked={reportEmployees.length === callers.length} readOnly />
                      <strong>Select All</strong>
                    </div>
                    {callers.map(caller => (
                      <div key={caller} style={{ padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => toggleEmployee(caller)}>
                        <input type="checkbox" checked={reportEmployees.includes(caller)} readOnly />
                        {caller}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Response</label>
                <select
                  value={reportResponse}
                  onChange={(e) => setReportResponse(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="All">All</option>
                  <option value="Positive">Positive</option>
                  <option value="Negative">Negative</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Proposal Sent</label>
                <select
                  value={reportProposalSent}
                  onChange={(e) => setReportProposalSent(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Proposal Accepted</label>
                <select
                  value={reportProposalAccepted}
                  onChange={(e) => setReportProposalAccepted(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Paid</label>
                <select
                  value={reportPaid}
                  onChange={(e) => setReportPaid(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#231F20', textTransform: 'uppercase', marginBottom: '5px' }}>Phone Not Working</label>
                <select
                  value={reportNumberIsNotWorking}
                  onChange={(e) => setReportNumberIsNotWorking(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '13px', color: '#333' }}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleDownloadReport}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #2A7D7D, #1B5E5E)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                fontSize: '15px',
                fontWeight: '600',
                fontFamily: "'Poppins', sans-serif",
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(142,121,62,0.3)',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'}
              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              📥 Download Business Data (.xlsx)
            </button>
          </div>
        </div>

        {/* Rate Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Positive Rate</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{positiveRate}%</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{positiveResponses} Positive / {totalCalls} Total</p>
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Sent Rate</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{sentRate}%</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{proposalsSent} Sent / {positiveResponses} Positive</p>
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Acceptance Rate</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{acceptedRate}%</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{proposalsAccepted} Accepted / {proposalsSent} Sent</p>
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Conversion to Paid</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{conversionToPaid}%</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{paid} Paid / {proposalsAccepted} Accepted</p>
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Overall Conversion</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{overallConversion}%</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{paid} Paid / {totalCalls} Total</p>
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
            <h3 style={{ fontSize: '12px', fontWeight: '400', color: '#666', margin: 0 }}>Pending</h3>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: '30px', fontWeight: '700', color: '#1B2A4A', margin: '5px 0' }}>{pending}</p>
            <p style={{ fontSize: '11px', color: '#999' }}>{pendingRate}% of total</p>
          </div>
        </div>

        {/* Caller Table */}
        <div style={{ background: 'white', borderRadius: '14px', padding: '20px', boxShadow: '0 2px 10px rgba(27,42,74,0.1)', borderTop: '4px solid #2A7D7D' }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: '700', color: '#1B2A4A', marginBottom: '15px' }}>Caller Performance</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#1B2A4A' }}>
                  <th style={{ padding: '10px', textAlign: 'left', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Caller</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Total</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Positive</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Negative</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Sent</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Accepted</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Paid</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Positive %</th>
                  <th style={{ padding: '10px', textAlign: 'center', color: '#87CEEB', fontFamily: "'Poppins', sans-serif" }}>Conversion %</th>
                </tr>
              </thead>
              <tbody>
                {callers.map((caller, index) => {
                  const empSubs = filteredSubmissions.filter(s => (s['Caller'] || '').toLowerCase() === caller.toLowerCase());
                  const total = empSubs.length;
                  const pos = empSubs.filter(s => (s['Response'] || '').toLowerCase().trim() === 'positive').length;
                  const neg = empSubs.filter(s => (s['Response'] || '').toLowerCase().trim() === 'negative').length;
                  const sent = empSubs.filter(s => (s['Proposal Sent'] || '').toLowerCase().trim() === 'yes').length;
                  const accepted = empSubs.filter(s => (s['Proposal Accepted'] || '').toLowerCase().trim() === 'yes').length;
                  const paidCount = empSubs.filter(s => (s['Paid'] || '').toLowerCase().trim() === 'yes').length;

                  return (
                    <tr key={caller} style={{ borderBottom: '1px solid #e5e7eb', background: index % 2 === 0 ? 'white' : '#f9f5ee' }}>
                      <td style={{ padding: '10px', fontWeight: '600' }}>{caller}</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{total}</td>
                      <td style={{ padding: '10px', textAlign: 'center', color: '#2E7D32' }}>{pos}</td>
                      <td style={{ padding: '10px', textAlign: 'center', color: '#C62828' }}>{neg}</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{sent}</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{accepted}</td>
                      <td style={{ padding: '10px', textAlign: 'center', color: '#1B5E20', fontWeight: '700' }}>{paidCount}</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{total > 0 ? ((pos / total) * 100).toFixed(1) : 0}%</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{total > 0 ? ((paidCount / total) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Guidance Modal */}
      {showGuidance && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
          onClick={() => setShowGuidance(false)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '40px',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
              borderTop: '6px solid #2A7D7D',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', fontWeight: '700', color: '#1B2A4A', margin: 0 }}>
                📊 How Rates Are Calculated - Admin
              </h2>
              <button
                onClick={() => setShowGuidance(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: '#999'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontFamily: "'Poppins', sans-serif", color: '#333' }}>
              <p style={{ marginBottom: '15px', fontSize: '14px', color: '#666' }}>
                Based on the business data, we calculate:
              </p>

              <div style={{ marginBottom: '15px' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>📊 Positive Rate %</h4>
                <p style={{ fontSize: '14px', margin: '0 0 0 20px' }}>= (Positive Responses / Total Businesses) × 100</p>
                <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 20px' }}>(How many businesses responded positively)</p>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>📤 Sent Rate %</h4>
                <p style={{ fontSize: '14px', margin: '0 0 0 20px' }}>= (Proposals Sent / Positive Responses) × 100</p>
                <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 20px' }}>(How many positive leads received a proposal)</p>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>✅ Acceptance Rate %</h4>
                <p style={{ fontSize: '14px', margin: '0 0 0 20px' }}>= (Proposals Accepted / Proposals Sent) × 100</p>
                <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 20px' }}>(How many proposals were accepted)</p>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>💰 Conversion to Paid %</h4>
                <p style={{ fontSize: '14px', margin: '0 0 0 20px' }}>= (Paid / Proposals Accepted) × 100</p>
                <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 20px' }}>(How many accepted proposals became paying customers)</p>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>🏆 Overall Conversion %</h4>
                <p style={{ fontSize: '14px', margin: '0 0 0 20px' }}>= (Paid / Total Businesses) × 100</p>
                <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 20px' }}>(Overall lead-to-customer conversion rate)</p>
              </div>

              <div style={{ marginTop: '15px', padding: '12px', background: '#f5f0e6', borderRadius: '8px', border: '1px solid rgba(42,125,125,0.3)' }}>
                <h4 style={{ color: '#2A7D7D', marginBottom: '5px' }}>📌 STATUS DEFINITIONS:</h4>
                <ul style={{ fontSize: '14px', margin: '5px 0 0 0', paddingLeft: '20px' }}>
                  <li><strong>Positive:</strong> Business responded positively</li>
                  <li><strong>Proposal Sent:</strong> A proposal was sent</li>
                  <li><strong>Proposal Accepted:</strong> The proposal was accepted</li>
                  <li><strong>Paid:</strong> Payment received</li>
                  <li><strong>Pending:</strong> Awaiting payment</li>
                </ul>
              </div>

              <div style={{ marginTop: '15px', padding: '12px', background: '#eef7f7', borderRadius: '8px', border: '1px solid #2A7D7D' }}>
                <p style={{ fontSize: '13px', color: '#2A7D7D', margin: 0 }}>
                  💡 All keywords are case-insensitive. "Yes" = "YES" = "yes"
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}