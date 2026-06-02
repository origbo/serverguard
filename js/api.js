const SG_API = {
  tokenKey: 'sg_token',

  getToken() {
    return sessionStorage.getItem(this.tokenKey) || localStorage.getItem(this.tokenKey) || '';
  },

  setToken(token, remember = false) {
    sessionStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.tokenKey);
    if (!token) return;
    (remember ? localStorage : sessionStorage).setItem(this.tokenKey, token);
  },

  clearToken() {
    sessionStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.tokenKey);
  },

  async request(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(path, { ...opts, headers });
    const ct = res.headers.get('content-type') || '';
    const isJson = ct.includes('application/json');
    const body = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null);
    if (!res.ok) {
      const msg = (body && body.detail) ? body.detail : (typeof body === 'string' ? body : 'Request failed');
      const err = new Error(msg);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body;
  },

  async signup(payload, remember = false) {
    const out = await this.request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) });
    this.setToken(out.token, remember);
    return out.user;
  },

  async login(payload, remember = false) {
    const out = await this.request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    this.setToken(out.token, remember);
    return out.user;
  },

  async me() {
    return await this.request('/me', { method: 'GET' });
  },

  async listConnections() {
    return await this.request('/connections', { method: 'GET' });
  },

  async createConnection(payload) {
    return await this.request('/connections', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteConnection(id) {
    await this.request(`/connections/${id}`, { method: 'DELETE' });
  },

  async testConnection(id) {
    return await this.request(`/connections/${id}/test`, { method: 'POST' });
  }
};

if (typeof window !== 'undefined') window.SG_API = SG_API;

