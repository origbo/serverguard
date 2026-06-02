// Shared demo users for ServerGuard (client-side demo auth)
// NOTE: This is a demo dataset; do not use this pattern for production auth.

const SG_USERS = {
  'adaeze.obi@techsme.ng': {
    password: 'demo123',
    name: 'Adaeze Obi',
    role: 'IT Admin',
    company: 'TechSME Lagos',
    color: '#00d68f',
    colorBg: 'rgba(0,214,143,0.15)',
    initials: 'AO',
    profile: 'adaeze',
    isAdmin: true
  },
  'emeka.chukwu@fintech.ng': {
    password: 'demo123',
    name: 'Emeka Chukwu',
    role: 'Sys Engineer',
    company: 'FinTech Abuja',
    color: '#4d9eff',
    colorBg: 'rgba(77,158,255,0.15)',
    initials: 'EC',
    profile: 'emeka',
    isAdmin: false
  },
  'fatima.bello@retailco.ng': {
    password: 'demo123',
    name: 'Fatima Bello',
    role: 'IT Manager',
    company: 'RetailCo Kano',
    color: '#f5c842',
    colorBg: 'rgba(245,200,66,0.15)',
    initials: 'FB',
    profile: 'fatima',
    isAdmin: false
  },
  'tunde.lagos@medplus.ng': {
    password: 'demo123',
    name: 'Tunde Lagos',
    role: 'DevOps Lead',
    company: 'MedPlus Port Harcourt',
    color: '#ff8c42',
    colorBg: 'rgba(255,140,66,0.15)',
    initials: 'TL',
    profile: 'tunde',
    isAdmin: false
  },
  'ngozi.eze@edutech.ng': {
    password: 'demo123',
    name: 'Ngozi Eze',
    role: 'CTO',
    company: 'EduTech Enugu',
    color: '#ff4d6a',
    colorBg: 'rgba(255,77,106,0.15)',
    initials: 'NE',
    profile: 'ngozi',
    isAdmin: true
  }
};

const SG_REG_USERS_KEY = 'sg_registered_users_v1';

function sgRandomColor() {
  const palette = [
    { c: '#00d68f', bg: 'rgba(0,214,143,0.15)' },
    { c: '#4d9eff', bg: 'rgba(77,158,255,0.15)' },
    { c: '#f5c842', bg: 'rgba(245,200,66,0.15)' },
    { c: '#ff8c42', bg: 'rgba(255,140,66,0.15)' },
    { c: '#ff4d6a', bg: 'rgba(255,77,106,0.15)' }
  ];
  return palette[Math.floor(Math.random() * palette.length)];
}

function sgInitials(nameOrEmail) {
  const s = String(nameOrEmail || '').trim();
  if (!s) return 'U';
  const parts = s.replace(/[^a-zA-Z0-9 ]/g, ' ').split(' ').filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

function sgLoadRegisteredUsers() {
  try {
    const raw = localStorage.getItem(SG_REG_USERS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function sgSaveRegisteredUsers(usersArr) {
  localStorage.setItem(SG_REG_USERS_KEY, JSON.stringify(usersArr));
}

function sgFindUser(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return null;

  const demo = SG_USERS[e];
  if (demo) return { email: e, ...demo, source: 'demo' };

  const reg = sgLoadRegisteredUsers().find(u => String(u.email || '').toLowerCase() === e);
  if (reg) return { ...reg, email: e, source: 'registered' };

  return null;
}

function sgRegisterUser(payload) {
  const email = String(payload?.email || '').trim().toLowerCase();
  const name = String(payload?.name || '').trim();
  const password = String(payload?.password || '');
  const company = String(payload?.company || '').trim();
  const role = String(payload?.role || '').trim() || 'User';

  if (!email || !email.includes('@')) return { ok: false, error: 'Please enter a valid email address.' };
  if (!name) return { ok: false, error: 'Please enter your full name.' };
  if (!password || password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
  if (!company) return { ok: false, error: 'Please enter your company/organisation.' };

  if (SG_USERS[email]) return { ok: false, error: 'This email is reserved for a demo account.' };

  const existing = sgFindUser(email);
  if (existing) return { ok: false, error: 'An account with this email already exists.' };

  const { c, bg } = sgRandomColor();
  const user = {
    email,
    password,
    name,
    role,
    company,
    color: c,
    colorBg: bg,
    initials: sgInitials(name),
    profile: 'adaeze',
    isAdmin: false,
    createdAt: new Date().toISOString()
  };

  const arr = sgLoadRegisteredUsers();
  arr.unshift(user);
  sgSaveRegisteredUsers(arr);
  return { ok: true, user };
}

function sgListUsers() {
  const demo = Object.entries(SG_USERS).map(([email, u]) => ({ email, ...u, source: 'demo' }));
  const reg = (typeof localStorage !== 'undefined') ? sgLoadRegisteredUsers().map(u => ({ ...u, source: 'registered' })) : [];

  // If backend auth is used, passwords are not visible (as expected). We keep this for the demo UI only.
  return [...reg, ...demo];
}

if (typeof window !== 'undefined') {
  window.SG_USERS = SG_USERS;
  window.sgListUsers = sgListUsers;
  window.sgFindUser = sgFindUser;
  window.sgRegisterUser = sgRegisterUser;
  window.sgLoadRegisteredUsers = sgLoadRegisteredUsers;
}

if (typeof module !== 'undefined') module.exports = { SG_USERS, sgListUsers, sgFindUser, sgRegisterUser, sgLoadRegisteredUsers };

