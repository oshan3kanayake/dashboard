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

  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    marginBottom: '12px',
    border: '1.5px solid #d4cfc6',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: "'Poppins', sans-serif",
    color: '#1B2A4A',
    background: '#fafaf8',
    boxSizing: 'border-box',
    outline: 'none',
    transition: 'border-color 0.2s',
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F5F0E6',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Poppins', sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Lora:wght@400;500;600&family=Poppins:wght@300;400;500;600;700&display=swap');
        .login-input:focus { border-color: #2A7D7D !important; box-shadow: 0 0 0 3px rgba(42,125,125,0.12); }
        .login-toggle-btn:hover { color: #1B2A4A !important; }
      `}</style>

      <div style={{
        background: '#FFFFFF',
        borderRadius: '18px',
        padding: '40px 36px',
        width: '100%',
        maxWidth: '420px',
        boxShadow: '0 8px 40px rgba(27,42,74,0.14)',
        borderTop: '5px solid #2A7D7D',
      }}>
        {/* Logo/Icon area */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '60px', height: '60px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 4px 16px rgba(42,125,125,0.3)',
            fontSize: '24px',
          }}>
            🏢
          </div>
          <h2 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '24px', fontWeight: '700',
            color: '#1B2A4A', margin: '0 0 4px',
          }}>
            {isSignup ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p style={{ fontSize: '13px', color: '#888', margin: 0 }}>
            {isSignup ? 'Register your employee account' : 'Sign in to your portal'}
          </p>
        </div>

        {error && (
          <div style={{
            background: '#FFEBEE', color: '#C62828',
            padding: '10px 14px', borderRadius: '8px',
            marginBottom: '14px', fontSize: '13px',
            border: '1px solid #FFCDD2', fontFamily: "'Poppins', sans-serif",
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <input
            className="login-input"
            type="text"
            placeholder="Employee ID (Emp1 to Emp30)"
            value={empId}
            onChange={(e) => setEmpId(e.target.value)}
            style={inputStyle}
            required
          />
          {isSignup && (
            <>
              <input
                className="login-input"
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
                required
              />
              <input
                className="login-input"
                type="text"
                placeholder="Department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                style={inputStyle}
                required
              />
            </>
          )}
          <input
            className="login-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
            required
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #2A7D7D 0%, #1B5E5E 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              fontFamily: "'Poppins', sans-serif",
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: loading ? 'none' : '0 4px 16px rgba(42,125,125,0.3)',
              transition: 'all 0.2s',
              marginTop: '4px',
            }}
          >
            {loading ? 'Processing...' : (isSignup ? 'Sign Up' : 'Login')}
          </button>
        </form>

        <button
          className="login-toggle-btn"
          onClick={() => { setIsSignup(!isSignup); setError(''); }}
          style={{
            width: '100%',
            marginTop: '14px',
            padding: '10px',
            background: 'transparent',
            border: 'none',
            color: '#2A7D7D',
            cursor: 'pointer',
            fontSize: '13px',
            fontFamily: "'Poppins', sans-serif",
            fontWeight: '500',
          }}
        >
          {isSignup ? 'Already have an account? Login' : 'Need an account? Sign Up'}
        </button>
      </div>
    </div>
  );
}