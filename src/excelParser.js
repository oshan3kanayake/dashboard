import * as XLSX from 'xlsx';

export const parseExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { 
          type: 'array',
          cellDates: true,
          defval: '',
          raw: true  // ← ADD THIS TO READ RAW VALUES
        });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);
        
        // 🔍 DEBUG: Log the raw data from Excel
        console.log('=== PARSER DEBUG ===');
        console.log('First row raw data:', jsonData[0]);
        console.log('Email Sent from Excel:', jsonData[0]['Email Sent']);
        console.log('Email Notes from Excel:', jsonData[0]['Email Notes']);
        console.log('All column names in Excel:', Object.keys(jsonData[0] || {}));
        
        if (jsonData.length === 0) {
          reject(new Error('No data found in Excel file'));
          return;
        }
        
        // Parse ALL rows
        const allRows = jsonData.map(row => ({
          medicalCenterName:           row['Medical Center Name'] || '',
          state:                       row['State'] || '',
          mainPhone:                   row['Main Phone Number'] || '',
          email:                       row['Email'] || '',
          numberOfDoctors:             parseInt(row['Number of Doctors']) || 0,
          workingHours:                row['Working Hours'] || '',
          ownerName:                   row['Owner Name'] || '',
          ownerDirectNumber:           row['Owner Direct Number'] || '',
          practiceManagerName:         row['Practice Manager Name'] || '',
          practiceManagerDirectNumber: row['Practice Manager Direct Number'] || '',
          otherDecisionMaker:          row['Other Decision Maker'] || '',
          position:                    row['Position'] || '',
          otherDecisionMakerNumber:    row['Other Decision Maker Number'] || '',
          response: (row['Response'] || '').toLowerCase().trim(),  // case-insensitive
          status:   (row['Status']   || '').toLowerCase().trim(),  // case-insensitive
          notes:                       row['Notes'] || '',
          caller:                      row['Caller'] || '',
          emailSent:                   row['Email Sent'] || '',
          emailNotes:                  row['Email Notes'] || '',
        }));
        
        // 🔍 DEBUG: Log the parsed data
        console.log('=== PARSED DATA DEBUG ===');
        console.log('First parsed row:', allRows[0]);
        console.log('emailSent from parsed:', allRows[0]?.emailSent);
        console.log('emailNotes from parsed:', allRows[0]?.emailNotes);
        
        resolve(allRows);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
};