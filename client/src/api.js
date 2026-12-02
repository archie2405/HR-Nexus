const DEFAULT_API_URL = process.env.NODE_ENV === 'development'
  ? 'http://localhost:5000'
  : 'https://hr-nexus-elbz.onrender.com';

// CRA embeds this value at build time. Reject pasted multi-line values so a
// duplicated URL cannot become part of an API path (and produce an HTML 404).
const configuredApiUrl = (process.env.REACT_APP_API_URL || '').trim();
const isValidApiUrl = /^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(configuredApiUrl);
const API_URL = (isValidApiUrl ? configuredApiUrl : DEFAULT_API_URL).replace(/\/+$/, '');

export default API_URL;
