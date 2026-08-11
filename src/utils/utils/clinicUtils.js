import * as XLSX from 'xlsx';

export const STATES    = ['VIC', 'SA', 'WA', 'TAS', 'NSW', 'ACT', 'QLD', 'NT'];
export const RESPONSES = ['Positive', 'Negative'];
export const STATUSES  = [
  'Waiting for manager',
  'Presentation positive',
  'Deal closed',
  'Subscribed',
  'AI',
];

export const displayValue = (value) => {
  if (!value || String(value).trim() === '') return '-';
  const lower = String(value).toLowerCase().trim();
  if (lower === 'yes') return 'Yes';
  if (lower === 'no') return 'No';
  if (lower === 'positive') return 'Positive';
  if (lower === 'negative') return 'Negative';
  if (lower === 'waiting for manager') return 'Waiting for manager';
  if (lower === 'presentation positive') return 'Presentation positive';
  if (lower === 'deal closed') return 'Deal closed';
  if (lower === 'subscribed') return 'Subscribed';
  if (lower === 'ai') return 'AI';
  
  return String(value).charAt(0).toUpperCase() + String(value).slice(1);
};

// ─── Bucket definitions ───────────────────────────────────────────────────────
// ─── Bucket definitions ───────────────────────────────────────────────────────
export const BUCKETS = {
  NOT_CONTACTED: {
    label: 'Not Contacted',
    color: '#E0E0E0',
    textColor: '#555',
    borderColor: '#BDBDBD',
    bg: 'rgba(224,224,224,0.25)',
  },
  ACTIVE_FOLLOWUP: {
    label: 'Active – Follow Up',
    color: '#C8E6C9', // Green
    textColor: '#2E7D32',
    borderColor: '#81C784',
    bg: 'rgba(200,230,201,0.3)',
  },
  ACTIVE_PRESENTATION: {
    label: 'Active – Presentation',
    color: '#FFF3CD', // Amber
    textColor: '#856404',
    borderColor: '#FFD54F',
    bg: 'rgba(255,243,205,0.35)',
  },
  ACTIVE_CLOSING: {
    label: 'Active – Closing',
    color: '#D1C4E9', // Purple
    textColor: '#4A148C',
    borderColor: '#B39DDB',
    bg: 'rgba(209,196,233,0.35)',
  },
  WON: {
    label: 'Won',
    color: '#A5D6A7', // Dark Green
    textColor: '#1B5E20',
    borderColor: '#4CAF50',
    bg: 'rgba(165,214,167,0.35)',
  },
  ACTIVE_AI: {
    label: 'Active – AI',
    color: '#BBDEFB', // Blue
    textColor: '#1565C0',
    borderColor: '#64B5F6',
    bg: 'rgba(187,222,251,0.25)',
  },
  DEAD: {
    label: 'Dead',
    color: '#FFCDD2', // Default Red
    textColor: '#B71C1C',
    borderColor: '#EF9A9A',
    bg: 'rgba(255,205,210,0.3)',
  },
  DEAD_FOLLOWUP: {
    label: 'Dead – Follow Up',
    color: '#F8BBD0', // Pink
    textColor: '#880E4F',
    borderColor: '#F48FB1',
    bg: 'rgba(248,187,208,0.35)',
  },
  DEAD_PRESENTATION: {
    label: 'Dead – Presentation',
    color: '#FFE0B2', // Orange
    textColor: '#E65100',
    borderColor: '#FFB74D',
    bg: 'rgba(255,224,178,0.35)',
  },
  DEAD_CLOSING: {
    label: 'Dead – Closing',
    color: '#EF5350', // Deep Red
    textColor: '#B71C1C',
    borderColor: '#E53935',
    bg: 'rgba(239,83,80,0.2)',
  },
  DEAD_SUBSCRIBED: {
    label: 'Dead – Subscribed',
    color: '#C62828', // Dark Red
    textColor: '#FFF',
    borderColor: '#B71C1C',
    bg: 'rgba(198,40,40,0.2)',
  },
  DEAD_AI: {
    label: 'Dead – AI',
    color: '#FFCDD2', // Light Red
    textColor: '#B71C1C',
    borderColor: '#EF9A9A',
    bg: 'rgba(255,205,210,0.3)',
  },
};

/**
 * Returns the bucket object for a given response + status.
 */
export function getBucket(response = '', status = '') {
  const r = (response || '').trim().toLowerCase();
  const s = (status  || '').trim().toLowerCase();

  if (r === 'negative') {
    if (s === 'waiting for manager') return BUCKETS.DEAD_FOLLOWUP;
    if (s === 'presentation positive') return BUCKETS.DEAD_PRESENTATION;
    if (s === 'deal closed') return BUCKETS.DEAD_CLOSING;
    if (s === 'subscribed') return BUCKETS.DEAD_SUBSCRIBED;
    if (s === 'ai') return BUCKETS.DEAD_AI;
    return BUCKETS.DEAD;
  }
  
  if (s === 'subscribed') return BUCKETS.WON;
  
  if (r === 'positive' || s !== '') {
    if (s === 'deal closed') return BUCKETS.ACTIVE_CLOSING;
    if (s === 'presentation positive') return BUCKETS.ACTIVE_PRESENTATION;
    if (s === 'waiting for manager') return BUCKETS.ACTIVE_FOLLOWUP;
    if (s === 'ai') return BUCKETS.ACTIVE_AI;
    if (r === 'positive') return BUCKETS.ACTIVE_FOLLOWUP;
  }
  
  return BUCKETS.NOT_CONTACTED;
}

// ─── SharePoint / Excel color → Response / Status mapping ───────────────────
// Maps approximate background RGB values from SharePoint color-coded rows.
// Colors are detected by the closest match to these reference values.

const COLOR_RULES = [
  // Green  → Response = Positive
  { r:[0,180],   g:[100,255], b:[0,130],   response: 'Positive', status: '' },
  // Red    → Response = Negative
  { r:[180,255], g:[0,100],   b:[0,100],   response: 'Negative', status: '' },
  // Yellow → Status = Waiting for manager
  { r:[200,255], g:[180,255], b:[0,130],   response: '',         status: 'Waiting for manager' },
  // Blue   → Status = Presentation positive
  { r:[0,130],   g:[100,220], b:[180,255], response: '',         status: 'Presentation positive' },
  // Purple → Status = Deal closed
  { r:[100,220], g:[0,130],   b:[150,255], response: '',         status: 'Deal closed' },
  // Orange → Status = Subscribed
  { r:[200,255], g:[100,200], b:[0,80],    response: '',         status: 'Subscribed' },
];

/**
 * Given an XLSX cell style argb string (e.g. "FF92D050"), returns
 * { response, status } inferred from the color, or null if no match.
 */
export function colorToStatus(argb) {
  if (!argb || argb.length < 8) return null;
  // ARGB: first 2 chars = alpha, next 6 = RGB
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
      return { response: rule.response, status: rule.status };
    }
  }
  return null;
}

/**
 * Parses an Excel/SharePoint file and returns an array of clinic row objects.
 * Reads cell background colors to infer Response/Status when those columns
 * are blank (SharePoint color extraction). If both color and text exist,
 * the text value (manual edit) takes priority.
 *
 * @param {File} file
 * @returns {Promise<Array>}
 */
export function parsePoolExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        // cellStyles: true is needed to read fill colors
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
        
        // 🔍 DEBUG: Log the raw data from Excel
        console.log('=== CLINIC UTILS PARSER DEBUG ===');
        console.log('First row raw data:', jsonData[0]);
        console.log('Email Sent from Excel:', jsonData[0]['Email Sent']);
        console.log('Email Notes from Excel:', jsonData[0]['Email Notes']);
        console.log('All column names in Excel:', Object.keys(jsonData[0] || {}));

        if (jsonData.length === 0) {
          reject(new Error('No data found in file'));
          return;
        }

        // Build a map: row index → cell address → argb fill color
        // XLSX encodes row 1 as data row index 0 (header is row 1).
        // We iterate all cell addresses and extract fill info.
        const rowColorMap = {}; // rowIndex (0-based data row) → argb

        Object.keys(sheet).forEach((addr) => {
          if (addr.startsWith('!')) return;
          const cell = sheet[addr];
          const argb =
            cell?.s?.fgColor?.argb ||
            cell?.s?.bgColor?.argb ||
            cell?.s?.fill?.fgColor?.argb;
          if (!argb || argb === 'FF000000' || argb === 'FFFFFFFF' || argb.length < 6) return;

          // Extract row number from address (e.g. "A3" → row 3)
          const rowNum = parseInt(addr.replace(/[A-Z]+/, ''), 10);
          // Row 1 is header, so data rows start at index 0 = sheet row 2
          const dataIdx = rowNum - 2;
          if (dataIdx >= 0 && !rowColorMap[dataIdx]) {
            rowColorMap[dataIdx] = argb;
          }
        });

        const rows = jsonData.map((row, idx) => {
          const textResponse = (row['Response'] || '').trim();
          const textStatus   = (row['Status']   || '').trim();
          const textCaller   = (row['Caller']   || '').trim();

          // Infer from color only when the text field is blank
          let inferredResponse = '';
          let inferredStatus   = '';
          const argb = rowColorMap[idx];
          if (argb) {
            const inferred = colorToStatus(argb);
            if (inferred) {
              inferredResponse = inferred.response;
              inferredStatus   = inferred.status;
            }
          }

          // Text takes priority over color (manual edit > color)
          const finalResponse = textResponse || inferredResponse;
          const finalStatus   = textStatus   || inferredStatus;

          return {
            medicalCenterName:           row['Medical Center Name']          || '',
            state:                        row['State']                         || '',
            mainPhone:                    row['Main Phone Number']             || '',
            email:                        row['Email']                         || '',
            numberOfDoctors:              row['Number of Doctors']             || '',
            workingHours:                 row['Working Hours']                 || '',
            ownerName:                    row['Owner Name']                    || '',
            ownerDirectNumber:            row['Owner Direct Number']           || '',
            practiceManagerName:          row['Practice Manager Name']         || '',
            practiceManagerDirectNumber:  row['Practice Manager Direct Number']|| '',
            otherDecisionMaker:           row['Other Decision Maker']          || '',
            position:                     row['Position']                      || '',
            otherDecisionMakerNumber:     row['Other Decision Maker Number']   || '',
            response:                     finalResponse,
            status:                       finalStatus,
            notes:                        row['Notes']                         || '',
            caller:                       textCaller,
            emailSent:                    row['Email Sent']                    || '',
            emailNotes:                   row['Email Notes']                   || '',
            numberIsNotWorking:           row['Number is Not working']         || '',
            lastUpdated:                  new Date().toISOString(),
            _colorInferred:               !textResponse && !textStatus && (!!inferredResponse || !!inferredStatus),
          };
        });
        
        // 🔍 DEBUG: Log the parsed data
        console.log('=== CLINIC UTILS PARSED DATA DEBUG ===');
        console.log('First parsed row:', rows[0]);
        console.log('emailSent from parsed:', rows[0]?.emailSent);
        console.log('emailNotes from parsed:', rows[0]?.emailNotes);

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
 * Downloads an array of clinic rows as an .xlsx file.
 */
export function exportPoolToExcel(rows, filename = 'clinic_pool') {
  const data = rows.map((r) => ({
    'Medical Center Name':           displayValue(r.medicalCenterName),
    'State':                          displayValue(r.state),
    'Main Phone Number':              displayValue(r.mainPhone),
    'Email':                          displayValue(r.email),
    'Number of Doctors':              displayValue(r.numberOfDoctors),
    'Working Hours':                  displayValue(r.workingHours),
    'Owner Name':                     displayValue(r.ownerName),
    'Owner Direct Number':            displayValue(r.ownerDirectNumber),
    'Practice Manager Name':          displayValue(r.practiceManagerName),
    'Practice Manager Direct Number': displayValue(r.practiceManagerDirectNumber),
    'Other Decision Maker':           displayValue(r.otherDecisionMaker),
    'Position':                       displayValue(r.position),
    'Other Decision Maker Number':    displayValue(r.otherDecisionMakerNumber),
    'Response':                       displayValue(r.response),
    'Status':                         displayValue(r.status),
    'Notes':                          displayValue(r.notes),
    'Caller':                         displayValue(r.caller),
    'Email Sent':                     displayValue(r.emailSent),
    'Email Notes':                    displayValue(r.emailNotes),
    'Number is Not working':          displayValue(r.numberIsNotWorking),
    'Last Updated':                   displayValue(r.lastUpdated),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pool');
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filename}_${dateStr}.xlsx`);
}
