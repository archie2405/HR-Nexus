const DEFAULT_API_URL = process.env.NODE_ENV === 'development'
  ? 'http://localhost:5000'
  : 'https://hr-nexus-elbz.onrender.com';

const API_URL = (process.env.REACT_APP_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export default API_URL;
