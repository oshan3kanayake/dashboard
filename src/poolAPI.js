import axios from 'axios';

export const POOL_API = 'https://sheetdb.io/api/v1/xvziyohc5advz';

// Helper: Generate unique ID
const generateId = () => {
  return `BUS_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
};

/**
 * Returns all rows from the Pool sheet.
 */
export const getPool = async () => {
  try {
    const res = await axios.get(POOL_API);
    const data = Array.isArray(res.data) ? res.data : [];
    return data.map(sheetRowToBusiness);
  } catch (err) {
    console.error('getPool error:', err.message);
    return [];
  }
};

/**
 * Adds a new business row to the Pool sheet.
 */
export const addBusiness = async (business) => {
  try {
    const now = new Date().toISOString();
    const data = {
      'ID': business.id || generateId(),
      ...businessToSheetRow(business),
      'Created Date': now,
      'Last Updated': now
    };
    const res = await axios.post(POOL_API, { data: [data] });
    return res.data;
  } catch (err) {
    console.error('addBusiness error:', err.message);
    throw err;
  }
};

/**
 * Batch upload multiple businesses in 1 API call.
 */
export const batchUploadBusinesses = async (businesses) => {
  try {
    const now = new Date().toISOString();
    const batchData = businesses.map(business => ({
      'ID': business.id || `BUS_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      'Business Name': business.businessName || '',
      'Industry': business.industry || '',
      'Country': business.country || '',
      'City': business.city || '',
      'Tel': business.tel || '',
      'Email': business.email || '',
      'Owner-Orineted': business.ownerOriented || '',
      'Working Hours': business.workingHours || '',
      'Owner Name': business.ownerName || '',
      'Manager Name': business.managerName || '',
      'Response': business.response || '',
      'Proposal Sent': business.proposalSent || '',
      'Proposal Accepted': business.proposalAccepted || '',
      'Paid': business.paid || '',
      'Paid Date': business.paidDate || '',
      'Caller': business.caller || '',
      'Engineers Involved': business.engineersInvolved || '',
      'Number is Not working': business.numberIsNotWorking || '',
      'Domain': business.domain || '',
      'Renewal Date': business.renewalDate || '',
      'Google Link': business.googleLink || '',
      'Notes': business.notes || '',
      'Created Date': now,
      'Last Updated': now,
    }));
    const res = await axios.post(POOL_API, { data: batchData });
    console.log('Batch upload response:', res.data);
    return res.data;
  } catch (err) {
    console.error('batchUploadBusinesses error:', err.message);
    throw err;
  }
};

/**
 * Updates a single business row matched by ID.
 */
export const updateBusiness = async (businessId, updates) => {
  try {
    if (!businessId) {
      console.error('No businessId provided');
      return false;
    }
    console.log('Updating business with ID:', businessId);
    console.log('Update data:', updates);
    
    const updateData = businessToSheetRow(updates);
    updateData['Last Updated'] = new Date().toISOString();
    const res = await axios.patch(`${POOL_API}/ID/${businessId}`, updateData);
    console.log('Update response:', res.data);
    return true;
  } catch (err) {
    console.error('updateBusiness error:', err.message);
    throw err;
  }
};

/**
 * Deletes a business row matched by ID.
 */
export const deleteBusiness = async (businessId) => {
  try {
    if (!businessId) {
      console.error('No businessId provided');
      return false;
    }
    const res = await axios.delete(`${POOL_API}/ID/${businessId}`);
    console.log('Delete response:', res.data);
    return res.data;
  } catch (err) {
    console.error('deleteBusiness error:', err.message);
    throw err;
  }
};

/**
 * Finds a business by Business Name and returns its ID.
 */
export const findBusinessIdByName = async (businessName) => {
  try {
    const response = await axios.get(POOL_API);
    const rows = response.data;
    const row = rows.find(r => r['Business Name'] === businessName);
    return row ? row['ID'] : null;
  } catch (error) {
    console.error('findBusinessIdByName error:', error);
    return null;
  }
};

/**
 * Bulk-updates multiple business rows.
 * @param {string[]} businessNames - Array of business names to update
 * @param {Object} updates - camelCase partial updates applied to all
 */
export const bulkUpdateClinics = async (businessNames, updates) => {
  try {
    const results = [];
    for (const name of businessNames) {
      const id = await findBusinessIdByName(name);
      if (id) {
        const result = await updateBusiness(id, updates);
        results.push({ name, success: result });
      } else {
        results.push({ name, success: false, error: 'Business not found' });
      }
    }
    const successCount = results.filter(r => r.success).length;
    return { success: successCount, failed: results.length - successCount };
  } catch (error) {
    console.error('bulkUpdateClinics error:', error);
    return { success: 0, failed: businessNames.length };
  }
};

/**
 * Merges a list of imported business rows into the Pool sheet.
 * Matches on Business Name + Tel.
 * - Match found → PATCH existing row
 * - No match → POST new row
 * Returns { updated, added, unchanged }
 */
export const mergeIntoPool = async (importedRows, existingPool) => {
  let updated = 0, added = 0, unchanged = 0;

  for (const incoming of importedRows) {
    const match = existingPool.find(
      (p) =>
        p.businessName.trim().toLowerCase() ===
          (incoming.businessName || '').trim().toLowerCase() &&
        p.tel.replace(/\D/g, '') ===
          (incoming.tel || '').replace(/\D/g, '')
    );

    if (match) {
      const changed = Object.keys(incoming).some(
        (k) => k !== 'lastUpdated' && String(match[k] || '') !== String(incoming[k] || '')
      );
      if (changed) {
        await updateBusiness(match.id, incoming);
        updated++;
      } else {
        unchanged++;
      }
    } else {
      await addBusiness({ ...incoming, lastUpdated: new Date().toISOString() });
      added++;
    }

    await new Promise((r) => setTimeout(r, 120));
  }

  return { updated, added, unchanged };
};

// ─── Mapping helpers ──────────────────────────────────────────────────────────

/** Converts SheetDB row to camelCase business object. */
export function sheetRowToBusiness(row) {
  return {
    id: row['ID'] || '',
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
    response: row['Response'] || '',
    proposalSent: row['Proposal Sent'] || '',
    proposalAccepted: row['Proposal Accepted'] || '',
    paid: row['Paid'] || '',
    paidDate: row['Paid Date'] || '',
    caller: row['Caller'] || '',
    engineersInvolved: row['Engineers Involved'] || '',
    numberIsNotWorking: row['Number is Not working'] || '',
    domain: row['Domain'] || '',
    renewalDate: row['Renewal Date'] || '',
    googleLink: row['Google Link'] || '',
    notes: row['Notes'] || '',
    createdDate: row['Created Date'] || '',
    lastUpdated: row['Last Updated'] || '',
  };
}

/** Converts camelCase business object to SheetDB column-name keys. */
export function businessToSheetRow(business) {
  const row = {};
  if (business.id !== undefined) row['ID'] = business.id;
  if (business.businessName !== undefined) row['Business Name'] = business.businessName;
  if (business.industry !== undefined) row['Industry'] = business.industry;
  if (business.country !== undefined) row['Country'] = business.country;
  if (business.city !== undefined) row['City'] = business.city;
  if (business.tel !== undefined) row['Tel'] = business.tel;
  if (business.email !== undefined) row['Email'] = business.email;
  if (business.ownerOriented !== undefined) row['Owner-Orineted'] = business.ownerOriented;
  if (business.workingHours !== undefined) row['Working Hours'] = business.workingHours;
  if (business.ownerName !== undefined) row['Owner Name'] = business.ownerName;
  if (business.managerName !== undefined) row['Manager Name'] = business.managerName;
  if (business.response !== undefined) row['Response'] = business.response;
  if (business.proposalSent !== undefined) row['Proposal Sent'] = business.proposalSent;
  if (business.proposalAccepted !== undefined) row['Proposal Accepted'] = business.proposalAccepted;
  if (business.paid !== undefined) row['Paid'] = business.paid;
  if (business.paidDate !== undefined) row['Paid Date'] = business.paidDate;
  if (business.caller !== undefined) row['Caller'] = business.caller;
  if (business.engineersInvolved !== undefined) row['Engineers Involved'] = business.engineersInvolved;
  if (business.numberIsNotWorking !== undefined) row['Number is Not working'] = business.numberIsNotWorking;
  if (business.domain !== undefined) row['Domain'] = business.domain;
  if (business.renewalDate !== undefined) row['Renewal Date'] = business.renewalDate;
  if (business.googleLink !== undefined) row['Google Link'] = business.googleLink;
  if (business.notes !== undefined) row['Notes'] = business.notes;
  if (business.createdDate !== undefined) row['Created Date'] = business.createdDate;
  if (business.lastUpdated !== undefined) row['Last Updated'] = business.lastUpdated;
  return row;
}