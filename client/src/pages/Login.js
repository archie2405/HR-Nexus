import API_URL from '../api';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const AUTH_URL = `${API_URL}/api/auth`;

const readAuthResponse = async (response) => {
  const responseText = await response.text();

  try {
    return JSON.parse(responseText);
  } catch {
    const contentType = response.headers.get('content-type') || 'unknown content type';
    console.error('Authentication endpoint returned a non-JSON response.', {
      status: response.status,
      contentType
    });

    if (response.status === 404) {
      throw new Error('The authentication endpoint was not found. Check the deployed API URL and backend route.');
    }

    throw new Error(`The HR server returned an unexpected response (HTTP ${response.status}, ${contentType}). Check the deployed API URL and Render service.`);
  }
};

const Login = () => {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('token')) navigate('/dashboard');
  }, [navigate]);

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Please provide your registered email address.');
        return;
      }
    } else if (!email.trim() || !password || (mode === 'register' && !employeeId.trim())) {
      setError('Please fill in all fields.');
      return;
    }

    if (mode === 'register') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? 'register' : mode === 'forgot' ? 'forgot-password' : 'login';
      const body = mode === 'register'
        ? { employee_id: employeeId.trim(), email: email.trim(), password }
        : mode === 'forgot'
          ? { email: email.trim() }
          : { email: email.trim(), password };
      const response = await fetch(`${AUTH_URL}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const result = await readAuthResponse(response);
      if (!response.ok) throw new Error(result.message || 'Request failed.');

      if (mode === 'login') {
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        setSuccess('Sign in successful. Redirecting...');
        setTimeout(() => navigate('/dashboard'), 700);
      } else if (mode === 'register') {
        setSuccess(result.message);
        setPassword('');
        setConfirmPassword('');
        setMode('login');
      } else {
        setSuccess(result.message);
      }
    } catch (requestError) {
      setError(requestError instanceof TypeError
        ? 'Could not reach the HR API. Verify the Vercel API URL, that the Render service is live, and that Render CORS allows this site. Browsers report CORS and network failures with the same connection error.'
        : requestError.message || 'The request could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === 'login';
  const isRegister = mode === 'register';

  return (
    <div className="login-body">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo-container">
            <img src="/logo.png" alt="Nexus HR Logo" className="login-brand-logo" />
          </div>
          <p className="login-subtitle">
            {isLogin ? 'Enter credentials to access corporate portal' : isRegister ? 'Create an employee account' : 'Recover your employee login access'}
          </p>
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: '13px', marginBottom: '20px', border: '1px solid rgba(239,68,68,0.2)' }}>
            <ShieldAlert size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: '13px', marginBottom: '20px', border: '1px solid rgba(16,185,129,0.2)' }}>
            {success}
          </div>
        )}

        <form onSubmit={submit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label" htmlFor="employee-id">Employee ID</label>
              <input id="employee-id" className="form-input" autoComplete="username" placeholder="Your employee ID" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} disabled={loading} required />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">{isRegister ? 'Work Email Address' : 'Email Address'}</label>
            <input id="email" type="email" className="form-input" autoComplete="email" placeholder="e.g. employee@company.com" value={email} onChange={(event) => setEmail(event.target.value)} disabled={loading} required />
          </div>

          {(isLogin || isRegister) && (
            <div className="form-group" style={{ marginBottom: isLogin ? '16px' : '20px' }}>
              <label className="form-label" htmlFor="password">Password</label>
              <input id="password" type="password" className="form-input" autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} value={password} onChange={(event) => setPassword(event.target.value)} disabled={loading} required />
            </div>
          )}

          {isRegister && (
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label" htmlFor="confirm-password">Confirm Password</label>
              <input id="confirm-password" type="password" className="form-input" autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={loading} required />
            </div>
          )}

          {isLogin && (
            <button type="button" className="login-forgot-link" style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer', font: 'inherit' }} onClick={() => changeMode('forgot')}>
              Forgot Password?
            </button>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: isLogin ? '28px' : '8px' }} disabled={loading}>
            {loading ? 'Please wait...' : isLogin ? 'Sign In' : isRegister ? 'Create Account' : 'Get Recovery Instructions'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', color: 'var(--text-secondary)', fontSize: '14px' }}>
          {isLogin ? (
            <>New employee? <button type="button" className="login-forgot-link" style={{ display: 'inline', margin: 0, border: 0, padding: 0, background: 'none', cursor: 'pointer', font: 'inherit' }} onClick={() => changeMode('register')}>Create Account</button></>
          ) : (
            <button type="button" className="login-forgot-link" style={{ display: 'inline', margin: 0, border: 0, padding: 0, background: 'none', cursor: 'pointer', font: 'inherit' }} onClick={() => changeMode('login')}>Back to Sign In</button>
          )}
        </div>

        {isRegister && <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12px', marginTop: '12px', marginBottom: 0 }}>Registration is available only for active employees already added by HR.</p>}
        {mode === 'forgot' && <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12px', marginTop: '12px', marginBottom: 0 }}>Automated recovery email is not configured. HR can securely reset your account.</p>}
      </div>
    </div>
  );
};

export default Login;
