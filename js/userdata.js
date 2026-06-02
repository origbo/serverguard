// ===== ServerGuard SME — User Data Profiles =====
// 5 demo users with unique server configurations and metrics

const USER_PROFILES = {
  adaeze: {
    company: 'TechSME Lagos',
    industry: 'Information Technology',
    servers: [
      { id: 'web01', name: 'Web Server 01', role: 'Nginx/PHP', ip: '192.168.1.10', os: 'Ubuntu 22.04' },
      { id: 'db01',  name: 'Database Server', role: 'MySQL 8.0', ip: '192.168.1.20', os: 'Ubuntu 22.04' },
      { id: 'app01', name: 'App Server', role: 'Node.js API', ip: '192.168.1.30', os: 'Ubuntu 20.04' },
      { id: 'bkp01', name: 'Backup Server', role: 'rsync/NAS', ip: '192.168.1.40', os: 'Debian 11' }
    ],
    baseMetrics: {
      web01: { cpu:72, mem:65, disk:58, net:8,  temp:58 },
      db01:  { cpu:88, mem:79, disk:82, net:12, temp:66 },  // DB under pressure
      app01: { cpu:45, mem:52, disk:44, net:5,  temp:50 },
      bkp01: { cpu:20, mem:35, disk:91, net:3,  temp:42 }   // Disk critically high
    },
    alertSeed: 3,
    uptime: '99.1%',
    incidents30d: 4
  },
  emeka: {
    company: 'FinTech Abuja',
    industry: 'Financial Technology',
    servers: [
      { id: 'pay01',  name: 'Payment Gateway', role: 'Java Spring Boot', ip: '10.0.1.5',  os: 'RHEL 8' },
      { id: 'api01',  name: 'API Server',       role: 'Python FastAPI',   ip: '10.0.1.6',  os: 'RHEL 8' },
      { id: 'db01',   name: 'Postgres Primary', role: 'PostgreSQL 15',    ip: '10.0.1.10', os: 'RHEL 8' },
      { id: 'db02',   name: 'Postgres Replica', role: 'PostgreSQL 15 RO', ip: '10.0.1.11', os: 'RHEL 8' },
      { id: 'cache01',name: 'Cache Server',     role: 'Redis 7',          ip: '10.0.1.15', os: 'Ubuntu 22.04' }
    ],
    baseMetrics: {
      pay01:  { cpu:55, mem:60, disk:45, net:30, temp:55 },
      api01:  { cpu:62, mem:70, disk:40, net:25, temp:58 },
      db01:   { cpu:78, mem:85, disk:70, net:20, temp:64 },  // Memory pressure
      db02:   { cpu:40, mem:55, disk:70, net:18, temp:52 },
      cache01:{ cpu:25, mem:92, disk:30, net:40, temp:48 }   // Redis memory critical
    },
    alertSeed: 2,
    uptime: '99.8%',
    incidents30d: 1
  },
  fatima: {
    company: 'RetailCo Kano',
    industry: 'Retail & E-Commerce',
    servers: [
      { id: 'pos01',  name: 'POS Server',       role: 'Windows Server 2019', ip: '172.16.0.5', os: 'Windows Server 2019' },
      { id: 'inv01',  name: 'Inventory Server',  role: 'SQL Server 2019',     ip: '172.16.0.6', os: 'Windows Server 2019' },
      { id: 'web01',  name: 'E-Commerce Web',   role: 'IIS/ASP.NET',          ip: '172.16.0.7', os: 'Windows Server 2022' },
      { id: 'bkp01',  name: 'Tape Backup',       role: 'Veritas BE',          ip: '172.16.0.8', os: 'Windows Server 2016' }
    ],
    baseMetrics: {
      pos01: { cpu:95, mem:88, disk:72, net:15, temp:72 },  // POS overloaded
      inv01: { cpu:60, mem:65, disk:85, net:10, temp:60 },
      web01: { cpu:48, mem:55, disk:60, net:20, temp:52 },
      bkp01: { cpu:30, mem:40, disk:88, net:5,  temp:44 }
    },
    alertSeed: 4,
    uptime: '97.2%',
    incidents30d: 8
  },
  tunde: {
    company: 'MedPlus Port Harcourt',
    industry: 'Healthcare IT',
    servers: [
      { id: 'ehr01',  name: 'EHR Application',  role: 'Java Tomcat',    ip: '192.168.10.5',  os: 'CentOS 7' },
      { id: 'img01',  name: 'DICOM Imaging',     role: 'Orthanc Server', ip: '192.168.10.10', os: 'Ubuntu 20.04' },
      { id: 'db01',   name: 'Medical DB',        role: 'Oracle 19c',     ip: '192.168.10.20', os: 'Oracle Linux 8' },
      { id: 'vpn01',  name: 'VPN Gateway',       role: 'OpenVPN',        ip: '192.168.10.30', os: 'Ubuntu 22.04' },
      { id: 'mail01', name: 'Mail Server',       role: 'Postfix/Dovecot',ip: '192.168.10.35', os: 'Debian 11' }
    ],
    baseMetrics: {
      ehr01:  { cpu:65, mem:73, disk:62, net:18, temp:61 },
      img01:  { cpu:42, mem:68, disk:94, net:50, temp:55 },  // Imaging disk critical
      db01:   { cpu:80, mem:82, disk:75, net:22, temp:68 },
      vpn01:  { cpu:35, mem:45, disk:35, net:85, temp:48 },  // High network
      mail01: { cpu:28, mem:40, disk:55, net:12, temp:44 }
    },
    alertSeed: 3,
    uptime: '99.5%',
    incidents30d: 2
  },
  ngozi: {
    company: 'EduTech Enugu',
    industry: 'Education Technology',
    servers: [
      { id: 'lms01',  name: 'LMS Platform',  role: 'Moodle/PHP',       ip: '10.10.1.5',  os: 'Ubuntu 22.04' },
      { id: 'vid01',  name: 'Video CDN',     role: 'Nginx/HLS',        ip: '10.10.1.10', os: 'Ubuntu 22.04' },
      { id: 'db01',   name: 'MariaDB',       role: 'MariaDB 10.11',    ip: '10.10.1.20', os: 'Ubuntu 20.04' },
      { id: 'stor01', name: 'Object Storage',role: 'MinIO',            ip: '10.10.1.30', os: 'Ubuntu 22.04' }
    ],
    baseMetrics: {
      lms01:  { cpu:58, mem:70, disk:65, net:22, temp:56 },
      vid01:  { cpu:82, mem:75, disk:78, net:90, temp:70 },  // High CPU+net stream load
      db01:   { cpu:50, mem:60, disk:72, net:15, temp:54 },
      stor01: { cpu:22, mem:38, disk:88, net:30, temp:46 }
    },
    alertSeed: 2,
    uptime: '98.7%',
    incidents30d: 3
  }
};

// Export for use in dashboard
if (typeof module !== 'undefined') module.exports = USER_PROFILES;
