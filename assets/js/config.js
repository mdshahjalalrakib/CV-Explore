/* CV-Explore frontend config
 * API_BASE: when the site is served by the Express backend (npm start → http://localhost:5000),
 * the API is on the same origin ("/api"). When you open the HTML with Live Server / file://,
 * requests go to http://localhost:5000/api. Change PROD_API if you host the API elsewhere.
 */
window.CVX_CONFIG = (function () {
  const PROD_API = '/api';
  const { protocol, hostname, port } = window.location;
  const isLocal = protocol === 'file:' || hostname === 'localhost' || hostname === '127.0.0.1';
  const API_BASE = localStorage.getItem('cvx_api_base') || (isLocal && port !== '5000' ? 'http://localhost:5000/api' : PROD_API);
  return { API_BASE, APP_NAME: 'CV-Explore', CURRENCY: '৳' };
})();
