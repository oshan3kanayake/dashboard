import axios from 'axios';

// NEW APIs - Business Dashboard
const EMPLOYEES_API = 'https://sheetdb.io/api/v1/tmo9yfumajpaj';
const SUBMISSIONS_API = 'https://sheetdb.io/api/v1/85g35r4uzamwp';

// Get all employees
export const getEmployeesList = async () => {
  try {
    const response = await axios.get(EMPLOYEES_API);
    const data = Array.isArray(response.data) ? response.data : [];
    const employees = data.filter(emp => 
      emp.empId && emp.empId !== '' && 
      emp.password && emp.password !== '' &&
      emp.name && emp.name !== ''
    );
    console.log('✅ Got employees:', employees.length);
    return employees;
  } catch (error) {
    console.error('Error:', error.message);
    return [];
  }
};

// Get all submissions
export const getSubmissionsList = async () => {
  try {
    const response = await axios.get(SUBMISSIONS_API);
    const data = Array.isArray(response.data) ? response.data : [];
    const submissions = data.filter(sub => sub.id && sub.id !== '');
    console.log('✅ Got submissions:', submissions.length);
    return submissions;
  } catch (error) {
    console.error('Error:', error.message);
    return [];
  }
};

// Save submission - goes to Submissions API
export const addSubmission = async (submission) => {
  try {
    const response = await axios.post(SUBMISSIONS_API, submission);
    console.log('✅ Submission saved:', response.data);
    return true;
  } catch (error) {
    console.error('❌ Error:', error.message);
    return false;
  }
};

// Save employee - goes to Employees API
export const saveEmployee = async (employee) => {
  try {
    await axios.post(EMPLOYEES_API, employee);
    console.log('✅ Employee saved');
    return true;
  } catch (error) {
    console.error('❌ Error:', error.message);
    return false;
  }
};

// Login check
export const checkEmployeeLogin = async (empId, password) => {
  try {
    const employees = await getEmployeesList();
    const employee = employees.find(e => 
      e.empId === empId && 
      String(e.password) === String(password)
    );
    return employee || null;
  } catch (error) {
    console.error('Login error:', error);
    return null;
  }
};