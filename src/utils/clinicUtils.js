import * as XLSX from 'xlsx';

// ─── Constants ────────────────────────────────────────────────────────────────
export const COUNTRIES = ['USA', 'CAN', 'DUB', 'UAER', 'UK', 'AUS', 'IRE', 'SL', 'IND', 'NZ', 'SAR', 'ITALY', 'FRC', 'CHI', 'JPN', 'SK', 'PAK', 'SGP'];
export const RESPONSES = ['Positive', 'Negative'];
export const YES_NO = ['Yes', 'No'];
export const YES_NO_PENDING = ['Yes', 'No', 'Pending'];

// ─── Display Helper ──────────────────────────────────────────────────────────
export const displayValue = (value) => {
  if (!value || String(value).trim() === '') return '-';
  const lower = String(value).toLowerCase().trim();
  if (lower === 'yes') return 'Yes';
  if (lower === 'no') return 'No';
  if (lower === 'pending') return 'Pending';
  if (lower === 'positive') return 'Positive';
  if (lower === 'negative') return 'Negative';
  if (lower === 'waiting for manager') return 'Waiting for manager';
  if (lower === 'presentation positive') return 'Presentation positive';
  if (lower === 'deal closed') return 'Deal closed';
  if (lower === 'subscribed') return 'Subscribed';
  if (lower === 'ai') return 'AI';
  return String(value).charAt(0).toUpperCase() + String(value).slice(1);
};

// ─── Bucket definitions ──────────────────────────────────────────────────────
export const BUCKETS = {
  // Response Empty = ALWAYS GREY
  GREY: {
    label: 'Not Contacted / No Response',
    color: '#E0E0E0',
    textColor: '#555',
    borderColor: '#BDBDBD',
    bg: 'rgba(224,224,224,0.25)',
  },
  // Positive + (blank) = GREEN
  GREEN: {
    label: 'Positive – No Proposal',
    color: '#C8E6C9',
    textColor: '#2E7D32',
    borderColor: '#81C784',
    bg: 'rgba(200,230,201,0.3)',
  },
  // Positive + Yes + Yes = AMBER
  AMBER: {
    label: 'Won – Fully Converted',
    color: '#FFF3CD',
    textColor: '#856404',
    borderColor: '#FFD54F',
    bg: 'rgba(255,243,205,0.35)',
  },
  // Positive + Yes + No = PURPLE
  PURPLE: {
    label: 'Proposal Sent – Waiting',
    color: '#D1C4E9',
    textColor: '#4A148C',
    borderColor: '#B39DDB',
    bg: 'rgba(209,196,233,0.35)',
  },
  // Positive + Yes + (blank) = LIGHT BLUE
  LIGHT_BLUE: {
    label: 'Proposal Sent – Status Unknown',
    color: '#BBDEFB',
    textColor: '#1565C0',
    borderColor: '#64B5F6',
    bg: 'rgba(187,222,251,0.25)',
  },
  // Positive + No + (blank) = BLUE
  BLUE: {
    label: 'Interested – Not Sent',
    color: '#4FC3F7',
    textColor: '#0D47A1',
    borderColor: '#4FC3F7',
    bg: 'rgba(79,195,247,0.2)',
  },
  // Positive + No + No = SKY BLUE
  SKY_BLUE: {
    label: 'Interested – Proposal Rejected',
    color: '#81D4FA',
    textColor: '#0D47A1',
    borderColor: '#4FC3F7',
    bg: 'rgba(129,212,250,0.25)',
  },
  // Positive + (blank) + Yes = MINT
  MINT: {
    label: 'Accepted – No Formal Sent',
    color: '#81C784',
    textColor: '#1B5E20',
    borderColor: '#66BB6A',
    bg: 'rgba(129,199,132,0.3)',
  },
  // Positive + (blank) + No = TEAL
  TEAL: {
    label: 'Rejected – No Formal Sent',
    color: '#4DB6AC',
    textColor: '#004D40',
    borderColor: '#26A69A',
    bg: 'rgba(77,182,172,0.25)',
  },
  // Negative + (blank) = RED
  RED: {
    label: 'Dead – No Reason',
    color: '#FFCDD2',
    textColor: '#B71C1C',
    borderColor: '#EF9A9A',
    bg: 'rgba(255,205,210,0.3)',
  },
  // Negative + Yes + Yes = ORANGE
  ORANGE: {
    label: 'Lost – But Accepted',
    color: '#FFE0B2',
    textColor: '#E65100',
    borderColor: '#FFB74D',
    bg: 'rgba(255,224,178,0.35)',
  },
  // Negative + Yes + No = PINK
  PINK: {
    label: 'Lost – After Proposal',
    color: '#F8BBD0',
    textColor: '#880E4F',
    borderColor: '#F48FB1',
    bg: 'rgba(248,187,208,0.35)',
  },
  // Negative + Yes + (blank) = YELLOW
  YELLOW: {
    label: 'Lost – Sent, Status Unknown',
    color: '#FFF9C4',
    textColor: '#F57F17',
    borderColor: '#FFF176',
    bg: 'rgba(255,249,196,0.35)',
  },
  // Negative + No + (blank) = PEACH
  PEACH: {
    label: 'Lost – Quickly',
    color: '#FFCCBC',
    textColor: '#BF360C',
    borderColor: '#FF8A65',
    bg: 'rgba(255,204,188,0.3)',
  },
  // Negative + No + No = LIGHT RED
  LIGHT_RED: {
    label: 'Lost – Proposal Rejected',
    color: '#EF9A9A',
    textColor: '#B71C1C',
    borderColor: '#EF9A9A',
    bg: 'rgba(239,154,154,0.25)',
  },
  // Negative + (blank) + Yes = LAVENDER
  LAVENDER: {
    label: 'Lost – But Accepted',
    color: '#E1BEE7',
    textColor: '#4A148C',
    borderColor: '#CE93D8',
    bg: 'rgba(225,190,231,0.3)',
  },
  // Negative + (blank) + No = ROSE
  ROSE: {
    label: 'Lost – Rejected',
    color: '#EF5350',
    textColor: '#B71C1C',
    borderColor: '#E53935',
    bg: 'rgba(239,83,80,0.2)',
  },
};

/**
 * Returns the bucket object for a given response, proposalSent, proposalAccepted.
 */
export function getBucket(response = '', proposalSent = '', proposalAccepted = '') {
  const r = (response || '').trim().toLowerCase();
  const sent = (proposalSent || '').trim().toLowerCase();
  const accepted = (proposalAccepted || '').trim().toLowerCase();

  // Rule 1: Response Empty = ALWAYS GREY
  if (!r) return BUCKETS.GREY;

  // ─── POSITIVE RESPONSE ──────────────────────────────────────────────────────
  if (r === 'positive') {
    // Positive + Yes + Yes = AMBER (Won)
    if (sent === 'yes' && accepted === 'yes') return BUCKETS.AMBER;
    // Positive + Yes + No = PURPLE (Proposal Sent, Waiting)
    if (sent === 'yes' && accepted === 'no') return BUCKETS.PURPLE;
    // Positive + Yes + (blank) = LIGHT BLUE
    if (sent === 'yes' && !accepted) return BUCKETS.LIGHT_BLUE;
    // Positive + No + (blank) = BLUE
    if (sent === 'no' && !accepted) return BUCKETS.BLUE;
    // Positive + No + No = SKY BLUE
    if (sent === 'no' && accepted === 'no') return BUCKETS.SKY_BLUE;
    // Positive + (blank) + Yes = MINT
    if (!sent && accepted === 'yes') return BUCKETS.MINT;
    // Positive + (blank) + No = TEAL
    if (!sent && accepted === 'no') return BUCKETS.TEAL;
    // Positive + (blank) + (blank) = GREEN
    if (!sent && !accepted) return BUCKETS.GREEN;
  }

  // ─── NEGATIVE RESPONSE ──────────────────────────────────────────────────────
  if (r === 'negative') {
    // Negative + Yes + Yes = ORANGE
    if (sent === 'yes' && accepted === 'yes') return BUCKETS.ORANGE;
    // Negative + Yes + No = PINK
    if (sent === 'yes' && accepted === 'no') return BUCKETS.PINK;
    // Negative + Yes + (blank) = YELLOW
    if (sent === 'yes' && !accepted) return BUCKETS.YELLOW;
    // Negative + No + (blank) = PEACH
    if (sent === 'no' && !accepted) return BUCKETS.PEACH;
    // Negative + No + No = LIGHT RED
    if (sent === 'no' && accepted === 'no') return BUCKETS.LIGHT_RED;
    // Negative + (blank) + Yes = LAVENDER
    if (!sent && accepted === 'yes') return BUCKETS.LAVENDER;
    // Negative + (blank) + No = ROSE
    if (!sent && accepted === 'no') return BUCKETS.ROSE;
    // Negative + (blank) + (blank) = RED
    if (!sent && !accepted) return BUCKETS.RED;
  }

  return BUCKETS.GREY;
}

// ─── SharePoint / Excel color → Response / Status mapping ───────────────────
// Maps approximate background RGB values from SharePoint color-coded rows.
export const COLOR_RULES = [
  // Green → Response = Positive
  { r: [0, 180], g: [100, 255], b: [0, 130], response: 'Positive', proposalSent: '', proposalAccepted: '' },
  // Red → Response = Negative
  { r: [180, 255], g: [0, 100], b: [0, 100], response: 'Negative', proposalSent: '', proposalAccepted: '' },
  // Yellow → Proposal Sent = Yes
  { r: [200, 255], g: [180, 255], b: [0, 130], response: '', proposalSent: 'Yes', proposalAccepted: '' },
  // Blue → Proposal Accepted = Yes
  { r: [0, 130], g: [100, 220], b: [180, 255], response: '', proposalSent: '', proposalAccepted: 'Yes' },
  // Purple → Paid = Yes
  { r: [100, 220], g: [0, 130], b: [150, 255], response: '', proposalSent: '', proposalAccepted: '', paid: 'Yes' },
  // Orange → Pending
  { r: [200, 255], g: [100, 200], b: [0, 80], response: '', proposalSent: '', proposalAccepted: '', paid: 'Pending' },
];

/**
 * Given an XLSX cell style argb string (e.g. "FF92D050"), returns
 * { response, proposalSent, proposalAccepted, paid } inferred from the color.
 */
export function colorToStatus(argb) {
  if (!argb || argb.length < 8) return null;
  const hex = argb.slice(-6);
  const rVal = parseInt(hex.slice(0, 2), 16);
  const gVal = parseInt(hex.slice(2, 4), 16);
  const bVal = parseInt(hex.slice(4, 6), 16);

  for (const rule of COLOR_RULES) {
    if (
      rVal >= rule.r[0] && rVal <= rule.r[1] &&
      gVal >= rule.g[0] && gVal <= rule.g[1] &&
      bVal >= rule.b[0] && bVal <= rule.b[1]
    ) {
      return {
        response: rule.response || '',
        proposalSent: rule.proposalSent || '',
        proposalAccepted: rule.proposalAccepted || '',
        paid: rule.paid || '',
      };
    }
  }
  return null;
}

/**
 * Parses an Excel/SharePoint file and returns an array of business row objects.
 * Reads cell background colors to infer Response/Status when columns are blank.
 */
export function parsePoolExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, {
          type: 'array',
          cellStyles: true,
          cellDates: true,
          defval: '',
          raw: true
        });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        console.log('=== CLINIC UTILS PARSER DEBUG ===');
        console.log('First row raw data:', jsonData[0]);

        if (jsonData.length === 0) {
          reject(new Error('No data found in file'));
          return;
        }

        // Build color map
        const rowColorMap = {};
        Object.keys(sheet).forEach((addr) => {
          if (addr.startsWith('!')) return;
          const cell = sheet[addr];
          const argb =
            cell?.s?.fgColor?.argb ||
            cell?.s?.bgColor?.argb ||
            cell?.s?.fill?.fgColor?.argb;
          if (!argb || argb === 'FF000000' || argb === 'FFFFFFFF' || argb.length < 6) return;

          const rowNum = parseInt(addr.replace(/[A-Z]+/, ''), 10);
          const dataIdx = rowNum - 2;
          if (dataIdx >= 0 && !rowColorMap[dataIdx]) {
            rowColorMap[dataIdx] = argb;
          }
        });

        const rows = jsonData.map((row, idx) => {
          const textResponse = (row['Response'] || '').trim();
          const textProposalSent = (row['Proposal Sent'] || '').trim();
          const textProposalAccepted = (row['Proposal Accepted'] || '').trim();
          const textPaid = (row['Paid'] || '').trim();
          const textCaller = (row['Caller'] || '').trim();

          let inferredResponse = '';
          let inferredProposalSent = '';
          let inferredProposalAccepted = '';
          let inferredPaid = '';
          const argb = rowColorMap[idx];
          if (argb) {
            const inferred = colorToStatus(argb);
            if (inferred) {
              inferredResponse = inferred.response;
              inferredProposalSent = inferred.proposalSent;
              inferredProposalAccepted = inferred.proposalAccepted;
              inferredPaid = inferred.paid;
            }
          }

          // Text takes priority over color
          const finalResponse = textResponse || inferredResponse;
          const finalProposalSent = textProposalSent || inferredProposalSent;
          const finalProposalAccepted = textProposalAccepted || inferredProposalAccepted;
          const finalPaid = textPaid || inferredPaid;

          return {
            businessName: row['Business Name'] || '',
            industry: row['Industry'] || '',
            country: row['Country'] || '',
            city: row['City'] || '',
            tel: row['Tel'] || '',
            email: row['Email'] || '',
            ownerOriented: row['Owner-Orineted'] || '',
            workingHours: row['Working Hours'] || '',
            ownerName: row['Owner Name'] || '',
            managerName: row['Manager Name'] || '',
            response: finalResponse,
            proposalSent: finalProposalSent,
            proposalAccepted: finalProposalAccepted,
            paid: finalPaid,
            paidDate: row['Paid Date'] || '',
            caller: textCaller,
            engineersInvolved: row['Engineers Involved'] || '',
            numberIsNotWorking: row['Number is Not working'] || '',
            domain: row['Domain'] || '',
            renewalDate: row['Renewal Date'] || '',
            googleLink: row['Google Link'] || '',
            notes: row['Notes'] || '',
            lastUpdated: new Date().toISOString(),
            _colorInferred: !textResponse && !textProposalSent && !textProposalAccepted && !textPaid && (!!inferredResponse || !!inferredProposalSent || !!inferredProposalAccepted || !!inferredPaid),
          };
        });

        console.log('=== CLINIC UTILS PARSED DATA DEBUG ===');
        console.log('First parsed row:', rows[0]);

        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Downloads an array of business rows as an .xlsx file.
 */
export function exportPoolToExcel(rows, filename = 'business_pool') {
  const data = rows.map((r) => ({
    'Business Name': displayValue(r.businessName),
    'Industry': displayValue(r.industry),
    'Country': displayValue(r.country),
    'City': displayValue(r.city),
    'Tel': displayValue(r.tel),
    'Email': displayValue(r.email),
    'Owner-Orineted': displayValue(r.ownerOriented),
    'Working Hours': displayValue(r.workingHours),
    'Owner Name': displayValue(r.ownerName),
    'Manager Name': displayValue(r.managerName),
    'Response': displayValue(r.response),
    'Proposal Sent': displayValue(r.proposalSent),
    'Proposal Accepted': displayValue(r.proposalAccepted),
    'Paid': displayValue(r.paid),
    'Paid Date': displayValue(r.paidDate),
    'Caller': displayValue(r.caller),
    'Engineers Involved': displayValue(r.engineersInvolved),
    'Number is Not working': displayValue(r.numberIsNotWorking),
    'Domain': displayValue(r.domain),
    'Renewal Date': displayValue(r.renewalDate),
    'Google Link': displayValue(r.googleLink),
    'Notes': displayValue(r.notes),
    'Last Updated': displayValue(r.lastUpdated),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Business Pool');
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filename}_${dateStr}.xlsx`);
}