import { useState } from 'react';
import { saveEmployee, checkEmployeeLogin } from '../googleSheets';

export default function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [empId, setEmpId] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    if (empId === 'executives22' && password === 'Adminvc@22') {
      onLogin({ empId: 'executives22', name: 'Admin', department: 'Admin', isAdmin: true }, true);
      setLoading(false);
      return;
    }
    
    if (!empId.match(/^Emp([1-9]|[1-2][0-9]|30)$/)) {
      setError('Invalid Employee ID. Use Emp1 to Emp30');
      setLoading(false);
      return;
    }
    
    if (isSignup) {
      if (!name || !department) {
        setError('Please fill all fields');
        setLoading(false);
        return;
      }
      
      const newEmployee = { empId, name, department, password };
      const saved = await saveEmployee(newEmployee);
      
      if (saved) {
        alert('Signup successful! Please login.');
        setIsSignup(false);
        setEmpId('');
        setPassword('');
        setName('');
        setDepartment('');
      } else {
        setError('Signup failed');
      }
      setLoading(false);
      
    } else {
      const employee = await checkEmployeeLogin(empId, password);
      
      if (employee) {
        onLogin(employee, false);
      } else {
        setError('Invalid Employee ID or Password');
      }
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '100px auto', padding: '20px', background: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>{isSignup ? 'Sign Up' : 'Login'}</h2>
      {error && <div style={{ background: '#fee', color: '#c00', padding: '10px', borderRadius: '4px', marginBottom: '10px' }}>{error}</div>}
      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Employee ID (Emp1 to Emp30)"
          value={empId}
          onChange={(e) => setEmpId(e.target.value)}
          style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
          required
        />
        {isSignup && (
          <>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
              required
            />
            <input
              type="text"
              placeholder="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
              required
            />
          </>
        )}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
          required
        />
        <button 
          type="submit" 
          disabled={loading}
          style={{ width: '100%', padding: '10px', background: loading ? '#9ca3af' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', fontSize: '16px' }}
        >
          {loading ? 'Processing...' : (isSignup ? 'Sign Up' : 'Login')}
        </button>
      </form>
      <button 
        onClick={() => { setIsSignup(!isSignup); setError(''); }} 
        style={{ width: '100%', marginTop: '10px', padding: '10px', background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer' }}
      >
        {isSignup ? 'Already have an account? Login' : 'Need an account? Sign Up'}
      </button>
    </div>
  );
}