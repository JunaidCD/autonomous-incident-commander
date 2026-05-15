// ============================================================
//  ASCIC — Autonomous Smart Contract Incident Commander
//  Main Application Logic
// ============================================================

'use strict';

// ---- STATE ----
const APP = {
  currentModule: 'overview',
  currentScenario: 'reentrancy',
  agentFeedInterval: null,
  blockInterval: null,
  timeInterval: null,
  actionLogEntries: [],
};

// ---- SCENARIO DATA ----
const SCENARIOS = {
  reentrancy: {
    label: 'Reentrancy Exploit',
    threat: '9.4', contracts: '1,247', txns: '847', funds: '$4.2M',
    severity: 'CRITICAL',
    kpiClass: 'critical',
    incidentTitle: 'Reentrancy Attack — LendingPool',
    incidentAddr: '0x7a2f...3e91',
    incidentFunds: '$4.2M ETH',
    attackTxHash: '0xd4f78a3e2b91cc44a8f1e7c2d3b4e5f6a7b8c9d0',
    cvssScore: '9.4',
    exploitProb: '97%',
  },
  flashloan: {
    label: 'Flash Loan Attack',
    threat: '8.1', contracts: '893', txns: '1,204', funds: '$2.1M',
    severity: 'HIGH',
    kpiClass: 'warning',
    incidentTitle: 'Flash Loan Price Manipulation',
    incidentAddr: '0x4f1a...88c2',
    incidentFunds: '$2.1M',
    attackTxHash: '0xa7b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1',
    cvssScore: '8.1',
    exploitProb: '84%',
  },
  governance: {
    label: 'Governance Treasury Drain',
    threat: '7.8', contracts: '342', txns: '23', funds: '$8.7M',
    severity: 'HIGH',
    kpiClass: 'warning',
    incidentTitle: 'Malicious Governance Proposal',
    incidentAddr: '0x9b3e...f22a',
    incidentFunds: '$8.7M DAO Treasury',
    attackTxHash: '0xf1e2d3c4b5a6978869504132231415161718192a',
    cvssScore: '7.8',
    exploitProb: '73%',
  },
  proxy: {
    label: 'Proxy Admin Takeover',
    threat: '9.1', contracts: '67', txns: '14', funds: '$11.3M',
    severity: 'CRITICAL',
    kpiClass: 'critical',
    incidentTitle: 'Proxy Implementation Override',
    incidentAddr: '0xc0de...d3ad',
    incidentFunds: '$11.3M TVL',
    attackTxHash: '0xdeadbeef1234567890abcdef1234567890abcdef',
    cvssScore: '9.1',
    exploitProb: '92%',
  }
};

// ---- AGENT MESSAGES ----
const AGENT_MESSAGES = {
  reentrancy: [
    { agent: 'threat', name: 'ThreatBot-7', msg: 'Reentrancy pattern detected in withdraw() at call depth 8. CEI violation confirmed.' },
    { agent: 'severity', name: 'RiskAgent-3', msg: 'CVSS base score calculated: 9.4 / CRITICAL. Attack complexity: LOW.' },
    { agent: 'tx', name: 'TraceBot-2', msg: 'Attacker contract 0xdead...beef deployed 4 blocks prior. Funding source: Tornado Cash withdrawal.' },
    { agent: 'mitigation', name: 'GuardAgent-1', msg: 'Emergency pause recommendation issued. Reentrancy guard patch ready for deployment.' },
    { agent: 'governance', name: 'GovBot-5', msg: 'Protocol multisig notified. 3/5 signers online. Timelock override available.' },
    { agent: 'report', name: 'ReportBot-9', msg: 'Incident report IR-2024-089 initialized. Timeline reconstruction at 67%.' },
    { agent: 'threat', name: 'ThreatBot-7', msg: 'Monitoring attacker wallet 0xdead...beef. Funds moving to intermediate contract.' },
    { agent: 'tx', name: 'TraceBot-2', msg: 'Cross-chain bridge activity detected. Attacker bridging to Arbitrum via Stargate.' },
    { agent: 'severity', name: 'RiskAgent-3', msg: 'Additional 127 ETH drained in secondary recursive call. Total loss updated: 847 ETH.' },
    { agent: 'mitigation', name: 'GuardAgent-1', msg: 'Protocol successfully paused. All withdrawals halted. Remaining TVL secured: 3,200 ETH.' },
    { agent: 'report', name: 'ReportBot-9', msg: 'Etherscan tags updated. Attacker address flagged as malicious on-chain.' },
    { agent: 'threat', name: 'ThreatBot-7', msg: 'Scanning 847 similar protocols for same vulnerability pattern. 3 additional at-risk contracts found.' },
  ],
  flashloan: [
    { agent: 'tx', name: 'TraceBot-2', msg: 'Flash loan initiated: 12,000 WETH borrowed from AAVE V3 in single block.' },
    { agent: 'threat', name: 'ThreatBot-7', msg: 'Uniswap V3 pool liquidity manipulated. USDC/WETH price shifted -34.2% within 2 transactions.' },
    { agent: 'severity', name: 'RiskAgent-3', msg: 'Price oracle deviation exceeds 30% threshold. Liquidation cascade risk: HIGH.' },
    { agent: 'mitigation', name: 'GuardAgent-1', msg: 'TWAP oracle fallback recommended. Spot price feeds should be disabled immediately.' },
    { agent: 'tx', name: 'TraceBot-2', msg: 'Arbitrage profit extracted: 1,847 ETH. Flash loan repaid in same transaction.' },
    { agent: 'governance', name: 'GovBot-5', msg: 'Protocol reserve factor insufficient to cover liquidation gap. Treasury intervention required.' },
  ],
  governance: [
    { agent: 'governance', name: 'GovBot-5', msg: 'Proposal #147 detected: Grants ADMIN role to unverified multisig. Quorum threshold artificially met.' },
    { agent: 'threat', name: 'ThreatBot-7', msg: 'Voting power concentration: Top 3 wallets control 67% of vote. Whale coordination suspected.' },
    { agent: 'severity', name: 'RiskAgent-3', msg: 'Treasury drain vector confirmed. Proposal execution would transfer 8,700 ETH to attacker-controlled address.' },
    { agent: 'mitigation', name: 'GuardAgent-1', msg: 'Emergency timelock extension proposed. Requires 4/7 guardian multisig approval.' },
    { agent: 'report', name: 'ReportBot-9', msg: 'On-chain governance attack pattern matches known MEV bot cluster from 2024-01.' },
  ],
  proxy: [
    { agent: 'threat', name: 'ThreatBot-7', msg: 'ProxyAdmin ownership transfer detected. New owner is unverified EOA, not DAO multisig.' },
    { agent: 'tx', name: 'TraceBot-2', msg: 'upgradeTo() called with malicious implementation contract. Backdoor function detected in bytecode.' },
    { agent: 'severity', name: 'RiskAgent-3', msg: 'Implementation override gives attacker full control. All user funds at immediate risk: $11.3M TVL.' },
    { agent: 'mitigation', name: 'GuardAgent-1', msg: 'Transparent proxy admin cannot be changed without owner key. Hardware wallet lockdown required.' },
    { agent: 'governance', name: 'GovBot-5', msg: 'Guardian veto period: 48 hours. Emergency council must vote within 6 hours to prevent drain.' },
  ]
};

// ---- INITIALIZATION ----
document.addEventListener('DOMContentLoaded', () => {
  initTime();
  initBlockTicker();
  renderIncidentList();
  renderAgentFeed();
  renderThreatTopology();
  renderRiskRadar();
  renderAttackTimeline();
  renderSeverityModule();
  renderGovernanceModule();
  renderTransactionModule();
  renderMitigationModule();
  renderIncidentReports();
  startLiveUpdates();
});

// ---- TIME ----
function initTime() {
  const update = () => {
    const now = new Date();
    const ts = now.toUTCString().split(' ');
    const timeStr = ts[4];
    document.getElementById('live-time').textContent = timeStr + ' UTC';
  };
  update();
  APP.timeInterval = setInterval(update, 1000);
}

// ---- BLOCK TICKER ----
function initBlockTicker() {
  let block = 19847332;
  const el = document.getElementById('block-num');
  const gasEl = document.getElementById('gas-price');
  APP.blockInterval = setInterval(() => {
    if (Math.random() > 0.85) {
      block += 1;
      el.textContent = block.toLocaleString();
      const gas = Math.floor(18 + Math.random() * 14);
      gasEl.textContent = gas;
    }
  }, 3000);
}

// ---- MODULE SWITCHING ----
function switchModule(name, btn) {
  // Hide all
  document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target
  const target = document.getElementById('module-' + name);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');

  // Update breadcrumb
  const names = {
    overview: 'Overview', threat: 'Threat Analysis', severity: 'Severity Assessment',
    governance: 'Governance Risk', transaction: 'Transaction Trace',
    mitigation: 'Emergency Mitigation', incident: 'Incident Reports'
  };
  const bc = document.getElementById('breadcrumb-current');
  if (bc) bc.textContent = names[name] || name;

  APP.currentModule = name;

  // Scroll to top
  const content = document.querySelector('.content');
  if (content) content.scrollTop = 0;
}

// ---- SCENARIO LOADING ----
function loadScenario(scenario, btn) {
  document.querySelectorAll('.scenario-pill').forEach(p => p.classList.remove('active'));
  if (btn) btn.classList.add('active');

  APP.currentScenario = scenario;
  const sc = SCENARIOS[scenario];

  // Update label
  document.getElementById('scenario-name-label').textContent = 'Running: ' + sc.label;

  // Update KPIs
  animateValue('kpi-threat', parseFloat(sc.threat));
  animateCountValue('kpi-txns', parseInt(sc.txns.replace(/,/g, '')));
  document.getElementById('kpi-funds').textContent = sc.funds;
  document.getElementById('kpi-contracts').textContent = sc.contracts;

  // Refresh feed
  renderAgentFeed();
  renderIncidentList();
  renderThreatTopology();
  renderAttackTimeline();

  showToast(`Scenario loaded: ${sc.label}`, 'info');
}

function animateValue(elId, target) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = parseFloat(el.textContent) || 0;
  const dur = 600;
  const startTime = performance.now();
  const tick = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / dur, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    el.textContent = (start + (target - start) * ease).toFixed(1);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function animateCountValue(elId, target) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = parseInt(el.textContent.replace(/[^0-9]/g, '')) || 0;
  const dur = 800;
  const startTime = performance.now();
  const tick = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / dur, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    const val = Math.round(start + (target - start) * ease);
    el.textContent = val.toLocaleString();
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ---- INCIDENTS ----
const INCIDENTS_DATA = {
  reentrancy: [
    { title: 'Reentrancy Attack — LendingPool', addr: '0x7a2f...3e91', time: '00:03:47 ago', funds: '$4.2M', sev: 'critical', count: '3 Open' },
    { title: 'Suspicious Withdrawal Pattern', addr: '0x4f1a...88c2', time: '00:07:22 ago', funds: '$890K', sev: 'high', count: '' },
    { title: 'Abnormal Gas Usage Spike', addr: '0x9b3e...f22a', time: '00:11:05 ago', funds: '$120K', sev: 'medium', count: '' },
  ],
  flashloan: [
    { title: 'Flash Loan Price Manipulation', addr: '0x4f1a...88c2', time: '00:02:15 ago', funds: '$2.1M', sev: 'critical', count: '2 Open' },
    { title: 'Oracle Price Deviation >30%', addr: '0x7a2f...3e91', time: '00:05:33 ago', funds: 'N/A', sev: 'high', count: '' },
  ],
  governance: [
    { title: 'Malicious Governance Proposal #147', addr: '0x9b3e...f22a', time: '00:18:02 ago', funds: '$8.7M', sev: 'critical', count: '2 Open' },
    { title: 'Voting Power Concentration Alert', addr: 'DAO Contract', time: '00:22:41 ago', funds: 'N/A', sev: 'high', count: '' },
  ],
  proxy: [
    { title: 'Proxy Admin Ownership Transfer', addr: '0xc0de...d3ad', time: '00:01:09 ago', funds: '$11.3M', sev: 'critical', count: '3 Open' },
    { title: 'Malicious Implementation Detected', addr: '0xdead...beef', time: '00:01:47 ago', funds: '$11.3M', sev: 'critical', count: '' },
    { title: 'Backdoor Function in Bytecode', addr: '0xc0de...d3ad', time: '00:03:22 ago', funds: 'All TVL', sev: 'critical', count: '' },
  ]
};

function renderIncidentList() {
  const container = document.getElementById('incident-list');
  if (!container) return;
  const items = INCIDENTS_DATA[APP.currentScenario] || INCIDENTS_DATA.reentrancy;

  container.innerHTML = items.map(item => `
    <div class="incident-item" onclick="switchModule('incident', document.querySelector('[data-module=incident]'))">
      <div class="incident-sev-bar ${item.sev}"></div>
      <div class="incident-body">
        <div class="incident-title">${item.title}</div>
        <div class="incident-meta">
          <span class="incident-addr">${item.addr}</span>
          <span class="incident-time">${item.time}</span>
        </div>
      </div>
      <div class="incident-right">
        <div class="severity-badge ${item.sev}">${item.sev.toUpperCase()}</div>
        ${item.funds !== 'N/A' ? `<div class="incident-funds">${item.funds}</div>` : ''}
      </div>
    </div>
  `).join('');

  // Update badge
  const badge = document.getElementById('incident-count-badge');
  if (badge) badge.textContent = items[0].count || (items.length + ' Open');
}

// ---- AGENT FEED ----
let feedIdx = 0;
function renderAgentFeed() {
  const container = document.getElementById('agent-feed');
  if (!container) return;
  const msgs = AGENT_MESSAGES[APP.currentScenario] || AGENT_MESSAGES.reentrancy;
  container.innerHTML = '';
  feedIdx = 0;

  // Render initial batch
  const initial = msgs.slice(0, 5);
  initial.forEach((m, i) => {
    setTimeout(() => addAgentEvent(m, container), i * 180);
  });
  feedIdx = 5;
}

function addAgentEvent(m, container) {
  if (!container) return;
  const now = new Date();
  const ts = now.toTimeString().split(' ')[0];
  const el = document.createElement('div');
  el.className = 'agent-event';
  el.innerHTML = `
    <div class="event-time">${ts}</div>
    <div class="event-body">
      <div class="event-agent ${m.agent}">[${m.name}]</div>
      <div class="event-msg">${m.msg}</div>
    </div>
  `;
  container.insertBefore(el, container.firstChild);
  // Cap at 20 items
  while (container.children.length > 20) {
    container.removeChild(container.lastChild);
  }
}

function startLiveUpdates() {
  APP.agentFeedInterval = setInterval(() => {
    if (APP.currentModule !== 'overview' && APP.currentModule !== 'mitigation') return;
    const container = document.getElementById('agent-feed');
    if (!container) return;
    const msgs = AGENT_MESSAGES[APP.currentScenario] || AGENT_MESSAGES.reentrancy;
    if (feedIdx < msgs.length) {
      addAgentEvent(msgs[feedIdx], container);
      feedIdx++;
    } else {
      feedIdx = 0;
    }
  }, 4500);
}

// ---- THREAT TOPOLOGY ----
const TOPOLOGY_DATA = {
  reentrancy: [
    { name: 'Reentrancy', val: 94, sev: 'critical' },
    { name: 'Access Control', val: 62, sev: 'medium' },
    { name: 'Oracle Manipulation', val: 38, sev: 'medium' },
    { name: 'Arithmetic Overflow', val: 15, sev: 'low' },
    { name: 'Front-running', val: 71, sev: 'high' },
    { name: 'Flash Loan', val: 44, sev: 'medium' },
  ],
  flashloan: [
    { name: 'Flash Loan', val: 91, sev: 'critical' },
    { name: 'Oracle Manipulation', val: 84, sev: 'critical' },
    { name: 'Price Impact', val: 76, sev: 'high' },
    { name: 'Liquidation Risk', val: 88, sev: 'critical' },
    { name: 'MEV Extraction', val: 65, sev: 'high' },
    { name: 'Reentrancy', val: 22, sev: 'low' },
  ],
  governance: [
    { name: 'Vote Manipulation', val: 87, sev: 'critical' },
    { name: 'Treasury Drain', val: 95, sev: 'critical' },
    { name: 'Sybil Attack', val: 72, sev: 'high' },
    { name: 'Proposal Injection', val: 68, sev: 'high' },
    { name: 'Timelock Bypass', val: 45, sev: 'medium' },
    { name: 'Oracle Risk', val: 30, sev: 'medium' },
  ],
  proxy: [
    { name: 'Proxy Override', val: 98, sev: 'critical' },
    { name: 'Admin Takeover', val: 91, sev: 'critical' },
    { name: 'Backdoor Deploy', val: 88, sev: 'critical' },
    { name: 'Upgrade Attack', val: 85, sev: 'critical' },
    { name: 'Logic Corruption', val: 74, sev: 'high' },
    { name: 'Storage Collision', val: 52, sev: 'medium' },
  ]
};

function renderThreatTopology() {
  const container = document.getElementById('threat-topology');
  if (!container) return;
  const data = TOPOLOGY_DATA[APP.currentScenario] || TOPOLOGY_DATA.reentrancy;
  container.innerHTML = data.map(item => `
    <div class="topology-item">
      <div class="topology-name">${item.name}</div>
      <div class="topology-bar-wrap">
        <div class="topology-bar ${item.sev}" style="width: 0%" data-target="${item.val}"></div>
      </div>
      <div class="topology-val">${item.val}</div>
    </div>
  `).join('');

  // Animate bars
  setTimeout(() => {
    container.querySelectorAll('.topology-bar').forEach(bar => {
      bar.style.width = bar.dataset.target + '%';
    });
  }, 100);
}

// ---- RISK RADAR ----
function renderRiskRadar() {
  const canvas = document.getElementById('riskRadar');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const cx = 120, cy = 120, r = 90;
  const labels = ['Reentrancy', 'Oracle', 'Access\nControl', 'Flash Loan', 'Governance', 'Arithmetic'];
  const dataPoints = [0.94, 0.38, 0.62, 0.44, 0.35, 0.15];
  const n = labels.length;

  // Clear
  ctx.clearRect(0, 0, 240, 240);

  // Draw grid rings
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    for (let j = 0; j < n; j++) {
      const angle = (j * 2 * Math.PI / n) - Math.PI / 2;
      const x = cx + (r * i / 4) * Math.cos(angle);
      const y = cy + (r * i / 4) * Math.sin(angle);
      if (j === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Draw spokes
  for (let j = 0; j < n; j++) {
    const angle = (j * 2 * Math.PI / n) - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Draw data polygon
  ctx.beginPath();
  for (let j = 0; j < n; j++) {
    const angle = (j * 2 * Math.PI / n) - Math.PI / 2;
    const x = cx + r * dataPoints[j] * Math.cos(angle);
    const y = cy + r * dataPoints[j] * Math.sin(angle);
    if (j === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,229,204,0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,229,204,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draw dots
  for (let j = 0; j < n; j++) {
    const angle = (j * 2 * Math.PI / n) - Math.PI / 2;
    const x = cx + r * dataPoints[j] * Math.cos(angle);
    const y = cy + r * dataPoints[j] * Math.sin(angle);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#00e5cc';
    ctx.fill();
  }

  // Draw labels
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(139,146,168,0.8)';
  ctx.textAlign = 'center';
  for (let j = 0; j < n; j++) {
    const angle = (j * 2 * Math.PI / n) - Math.PI / 2;
    const lx = cx + (r + 16) * Math.cos(angle);
    const ly = cy + (r + 16) * Math.sin(angle);
    const lines = labels[j].split('\n');
    lines.forEach((line, li) => {
      ctx.fillText(line, lx, ly + li * 12);
    });
  }

  // Render legend
  const legend = document.getElementById('risk-legend');
  if (legend) {
    legend.innerHTML = [
      { label: 'Reentrancy', dot: 'var(--critical)' },
      { label: 'Flash Loan', dot: 'var(--high)' },
      { label: 'Access Control', dot: 'var(--medium)' },
      { label: 'Oracle', dot: 'var(--cyan)' },
    ].map(l => `
      <div class="risk-legend-item">
        <div class="legend-dot" style="background:${l.dot}"></div>
        <span>${l.label}</span>
      </div>
    `).join('');
  }
}

// ---- ATTACK TIMELINE ----
const TIMELINES = {
  reentrancy: [
    { time: '14:32:01', dot: 'info', event: 'Attacker Preparation', desc: 'Malicious contract deployed. Exploit contract verified on-chain.' },
    { time: '14:33:47', dot: 'high', event: 'Initial Position', desc: 'Attacker deposits 10 ETH into LendingPool to establish victim state.' },
    { time: '14:34:12', dot: 'critical', event: 'Attack Initiated', desc: 'withdraw() called triggering recursive external call. Reentrancy loop begins.', detail: 'TX: 0xd4f7...c9d0' },
    { time: '14:34:13', dot: 'critical', event: 'Funds Drained', desc: '720 ETH drained across 8 recursive calls before gas exhaustion.', detail: '720 ETH stolen' },
    { time: '14:34:15', dot: 'critical', event: 'Secondary Attack', desc: 'Second exploit transaction drains remaining 127 ETH from liquidity pool.', detail: '127 ETH stolen' },
    { time: '14:35:02', dot: 'medium', event: 'ASCIC Detection', desc: 'Anomalous call depth pattern detected. Alert raised to incident commander.' },
    { time: '14:36:18', dot: 'info', event: 'Protocol Paused', desc: 'Emergency pause executed by guardian multisig. Withdrawals halted.' },
  ],
  flashloan: [
    { time: '09:14:22', dot: 'info', event: 'Flash Loan Borrow', desc: '12,000 WETH borrowed from AAVE V3 flash loan pool in single transaction.' },
    { time: '09:14:22', dot: 'high', event: 'Pool Manipulation', desc: 'Uniswap V3 USDC/WETH pool drained to shift spot price by -34.2%.' },
    { time: '09:14:22', dot: 'critical', event: 'Oracle Exploit', desc: 'On-chain oracle reads manipulated spot price. Positions marked for liquidation.', detail: '$2.1M at risk' },
    { time: '09:14:22', dot: 'critical', event: 'Profit Extraction', desc: 'Arbitrage executed against liquidated positions. 1,847 ETH profit secured.' },
    { time: '09:14:22', dot: 'info', event: 'Loan Repaid', desc: 'Flash loan repaid + 0.09% fee. Net profit: 1,836 ETH ($2.1M).' },
    { time: '09:15:04', dot: 'medium', event: 'ASCIC Alert', desc: 'Price deviation anomaly triggered real-time alert. TWAP cross-validation failed.' },
  ],
  governance: [
    { time: '3d ago', dot: 'info', event: 'Token Accumulation', desc: 'Attacker accumulates 15% of governance token supply via OTC deals and DEX.' },
    { time: '2d ago', dot: 'high', event: 'Proposal Submitted', desc: 'Proposal #147 submitted: "Treasury Management Optimization" — deceptive title.' },
    { time: '1d ago', dot: 'critical', event: 'Sybil Voting', desc: 'Coordinated whale voting pushes proposal to 78% approval. Quorum met.', detail: '15 wallets coordinated' },
    { time: '6h ago', dot: 'critical', event: 'ASCIC Detection', desc: 'Voting pattern anomaly detected. Wallet clustering analysis confirms coordination.' },
    { time: '4h ago', dot: 'medium', event: 'Guardian Veto', desc: 'Security council initiates emergency veto. Timelock extension requested.' },
    { time: 'Now', dot: 'info', event: 'Resolution Pending', desc: 'Proposal execution paused. DAO vote on emergency measures in progress.' },
  ],
  proxy: [
    { time: '00:01:09 ago', dot: 'critical', event: 'Admin Transfer', desc: 'ProxyAdmin.transferOwnership() called. New owner is unverified EOA.', detail: 'Critical: Admin lost' },
    { time: '00:01:47 ago', dot: 'critical', event: 'Implementation Override', desc: 'upgradeTo() executed with malicious bytecode contract as new implementation.' },
    { time: '00:02:13 ago', dot: 'critical', event: 'Backdoor Activated', desc: 'Hidden drainFunds() function called. Begins transferring all protocol assets.' },
    { time: '00:03:22 ago', dot: 'critical', event: 'ASCIC Detection', desc: 'Bytecode anomaly detected in new implementation. Emergency shutdown initiated.' },
    { time: 'Now', dot: 'medium', event: 'Partial Recovery', desc: 'Guardian multisig attempting to roll back implementation. Requires hardware wallet.' },
  ]
};

function renderAttackTimeline() {
  const container = document.getElementById('attack-timeline');
  if (!container) return;
  const items = TIMELINES[APP.currentScenario] || TIMELINES.reentrancy;

  container.innerHTML = items.map(item => `
    <div class="timeline-item">
      <div class="timeline-left">
        <div class="timeline-time">${item.time}</div>
        <div class="timeline-dot ${item.dot}"></div>
        <div class="timeline-line"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-event-name">${item.event}</div>
        <div class="timeline-event-desc">${item.desc}</div>
        ${item.detail ? `<div class="timeline-event-detail">${item.detail}</div>` : ''}
      </div>
    </div>
  `).join('');
}

// ---- SEVERITY MODULE ----
function renderSeverityModule() {
  renderCVSSBreakdown();
  renderImpactMatrix();
  renderExploitProb();
  renderComparisonTable();
}

function renderCVSSBreakdown() {
  const container = document.getElementById('cvss-breakdown');
  if (!container) return;
  const metrics = [
    { name: 'Attack Vector: Network', score: 3.9, max: 3.9, color: 'var(--critical)' },
    { name: 'Attack Complexity: Low', score: 3.9, max: 3.9, color: 'var(--critical)' },
    { name: 'Privileges Required: None', score: 3.9, max: 3.9, color: 'var(--critical)' },
    { name: 'User Interaction: None', score: 3.9, max: 3.9, color: 'var(--critical)' },
    { name: 'Confidentiality Impact: High', score: 3.5, max: 3.9, color: 'var(--high)' },
    { name: 'Integrity Impact: High', score: 3.5, max: 3.9, color: 'var(--high)' },
    { name: 'Availability Impact: High', score: 3.5, max: 3.9, color: 'var(--high)' },
    { name: 'Scope: Changed', score: 2.2, max: 3.9, color: 'var(--medium)' },
  ];
  container.innerHTML = metrics.map(m => `
    <div class="cvss-item">
      <div class="cvss-metric">${m.name}</div>
      <div class="cvss-bar-wrap">
        <div class="cvss-bar" style="width:${(m.score/m.max*100).toFixed(0)}%; background:${m.color}"></div>
      </div>
      <div class="cvss-score" style="color:${m.color}">${m.score.toFixed(1)}</div>
    </div>
  `).join('');
}

function renderImpactMatrix() {
  const container = document.getElementById('impact-matrix');
  if (!container) return;
  container.innerHTML = `
    <div class="impact-cell"><div class="impact-cell-label">Financial Impact</div><div class="impact-cell-value critical">CRITICAL</div></div>
    <div class="impact-cell"><div class="impact-cell-label">Protocol Integrity</div><div class="impact-cell-value critical">CRITICAL</div></div>
    <div class="impact-cell"><div class="impact-cell-label">User Data Risk</div><div class="impact-cell-value medium">MEDIUM</div></div>
    <div class="impact-cell"><div class="impact-cell-label">Reputational</div><div class="impact-cell-value high">HIGH</div></div>
    <div class="impact-cell"><div class="impact-cell-label">Regulatory</div><div class="impact-cell-value high">HIGH</div></div>
    <div class="impact-cell"><div class="impact-cell-label">Recovery Cost</div><div class="impact-cell-value critical">CRITICAL</div></div>
  `;
}

function renderExploitProb() {
  const container = document.getElementById('exploit-prob');
  if (!container) return;
  container.innerHTML = `
    <div class="prob-gauge">
      <div class="prob-number">97%</div>
      <div class="prob-label">Exploit Probability (AI Model v2.4)</div>
    </div>
    <div class="prob-factors">
      ${[
        { name: 'Code Reproducibility', val: 98 },
        { name: 'Attack Complexity', val: 15 },
        { name: 'On-chain Visibility', val: 100 },
        { name: 'Prior Exploit Pattern', val: 87 },
        { name: 'Available POC', val: 94 },
      ].map(f => `
        <div class="prob-factor">
          <div class="prob-factor-name">${f.name}</div>
          <div class="prob-factor-bar-wrap">
            <div class="prob-factor-bar" style="width:${f.val}%; background: ${f.val > 70 ? 'var(--critical)' : f.val > 40 ? 'var(--high)' : 'var(--low)'}"></div>
          </div>
          <div class="prob-factor-val">${f.val}%</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderComparisonTable() {
  const container = document.getElementById('comparison-table');
  if (!container) return;
  const rows = [
    { name: 'The DAO Hack (2016)', protocol: 'The DAO', type: 'Reentrancy', loss: '$60M', cvss: '9.8', sev: 'critical', match: '96%' },
    { name: 'Cream Finance (2021)', protocol: 'Cream', type: 'Flash Loan', loss: '$130M', cvss: '9.1', sev: 'critical', match: '84%' },
    { name: 'Euler Finance (2023)', protocol: 'Euler', type: 'Reentrancy', loss: '$197M', cvss: '9.4', sev: 'critical', match: '91%', highlight: true },
    { name: 'Beanstalk (2022)', protocol: 'Beanstalk', type: 'Governance', loss: '$182M', cvss: '8.9', sev: 'critical', match: '72%' },
    { name: 'Parity Wallet (2017)', protocol: 'Parity', type: 'Access Control', loss: '$150M', cvss: '9.0', sev: 'critical', match: '67%' },
  ];
  container.innerHTML = `
    <table class="comp-table">
      <thead>
        <tr>
          <th>Incident</th>
          <th>Protocol</th>
          <th>Attack Type</th>
          <th>Total Loss</th>
          <th>CVSS</th>
          <th>Severity</th>
          <th>Pattern Match</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => `
          <tr ${r.highlight ? 'class="highlight-row"' : ''}>
            <td>${r.name}${r.highlight ? ' <span style="font-size:9px;color:var(--cyan);font-family:var(--font-mono);background:var(--cyan-dim);padding:1px 5px;border-radius:3px;margin-left:4px;">CLOSEST MATCH</span>' : ''}</td>
            <td>${r.protocol}</td>
            <td class="mono">${r.type}</td>
            <td class="mono critical-text">${r.loss}</td>
            <td class="mono">${r.cvss}</td>
            <td><span class="severity-badge ${r.sev}">${r.sev.toUpperCase()}</span></td>
            <td class="mono cyan-text">${r.match}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ---- GOVERNANCE MODULE ----
function renderGovernanceModule() {
  renderProposalsList();
  renderTreasuryMonitor();
  renderVoteDistribution();
}

function renderProposalsList() {
  const container = document.getElementById('proposals-list');
  if (!container) return;
  const proposals = [
    {
      id: '#147',
      title: 'Treasury Management Optimization',
      desc: 'Proposes to transfer 8,700 ETH from protocol reserve to "yield optimization" strategy managed by new multisig.',
      risk: 'critical',
      forPct: 78,
      against: 22,
      quorum: '68%',
      timeLeft: '4h 22m',
      treasury: '8,700 ETH',
      flags: ['Unverified beneficiary', 'No audit trail', 'Rushed timelock'],
    },
    {
      id: '#148',
      title: 'Emergency Admin Role Grant',
      desc: 'Grants ADMIN_ROLE to EOA 0x9b3e...f22a without standard multisig procedure or community review period.',
      risk: 'high',
      forPct: 54,
      against: 46,
      quorum: '52%',
      timeLeft: '18h 11m',
      treasury: 'Full Access',
      flags: ['EOA recipient', 'No timelock delay'],
    }
  ];

  container.innerHTML = proposals.map(p => `
    <div class="proposal-item">
      <div class="proposal-header">
        <span class="proposal-id">Proposal ${p.id}</span>
        <div class="severity-badge ${p.risk}">${p.risk.toUpperCase()} RISK</div>
      </div>
      <div class="proposal-title">${p.title}</div>
      <div class="proposal-desc">${p.desc}</div>
      <div style="margin-bottom:8px;">
        ${p.flags.map(f => `<span style="font-size:10px;font-family:var(--font-mono);color:var(--critical);background:var(--critical-dim);padding:2px 7px;border-radius:3px;margin-right:4px;">⚠ ${f}</span>`).join('')}
      </div>
      <div class="proposal-stats">
        <div class="prop-stat"><div class="prop-stat-label">For</div><div class="prop-stat-val ${p.forPct > 60 ? 'danger' : 'warning'}">${p.forPct}%</div></div>
        <div class="prop-stat"><div class="prop-stat-label">Against</div><div class="prop-stat-val">${p.against}%</div></div>
        <div class="prop-stat"><div class="prop-stat-label">Quorum</div><div class="prop-stat-val">${p.quorum}</div></div>
        <div class="prop-stat"><div class="prop-stat-label">Time Left</div><div class="prop-stat-val warning">${p.timeLeft}</div></div>
        <div class="prop-stat"><div class="prop-stat-label">At Risk</div><div class="prop-stat-val danger">${p.treasury}</div></div>
      </div>
    </div>
  `).join('');
}

function renderTreasuryMonitor() {
  const container = document.getElementById('treasury-monitor');
  if (!container) return;
  container.innerHTML = `
    <div class="treasury-total">
      <div class="treasury-label">Total DAO Treasury</div>
      <div class="treasury-value">$127.4M</div>
      <div class="treasury-change">⚠ $8.7M at immediate risk</div>
    </div>
    <div class="treasury-assets">
      ${[
        { sym: 'ETH', name: 'Ethereum', amount: '8,700 ETH', usd: '$29.4M', color: '#627eea' },
        { sym: 'USDC', name: 'USD Coin', amount: '45,200,000', usd: '$45.2M', color: '#2775ca' },
        { sym: 'WBTC', name: 'Wrapped BTC', amount: '623 WBTC', usd: '$38.1M', color: '#f7931a' },
        { sym: 'GOV', name: 'Protocol Token', amount: '8,400,000', usd: '$14.7M', color: '#00e5cc' },
      ].map(a => `
        <div class="asset-row">
          <div class="asset-icon" style="color:${a.color}">${a.sym.slice(0,2)}</div>
          <div class="asset-name">${a.name}</div>
          <div class="asset-amount">${a.amount}</div>
          <div class="asset-usd">${a.usd}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderVoteDistribution() {
  const container = document.getElementById('vote-distribution');
  if (!container) return;
  const holders = [
    { addr: '0x9b3e...f22a', pct: 23.4, type: 'whale', bar: 'danger' },
    { addr: '0x4f1a...88c2', pct: 19.1, type: 'whale', bar: 'warning' },
    { addr: '0x7a2f...3e91', pct: 14.8, type: 'protocol', bar: 'warning' },
    { addr: '0xc0de...d3ad', pct: 10.2, type: 'whale', bar: '' },
    { addr: '0xabcd...1234', pct: 8.7, type: 'protocol', bar: '' },
    { addr: '0xef01...5678', pct: 6.3, type: '', bar: '' },
    { addr: '0x2345...9abc', pct: 4.1, type: '', bar: '' },
    { addr: 'Community (5,247)', pct: 13.4, type: '', bar: '' },
  ];
  container.innerHTML = `
    <div class="vote-title">Top 7 holders control 86.6% of voting power — High centralization risk</div>
    <div class="vote-holders">
      ${holders.map((h, i) => `
        <div class="vote-holder">
          <div class="holder-rank">${(i+1).toString().padStart(2,'0')}</div>
          <div class="holder-addr">${h.addr}</div>
          <div class="holder-bar-wrap">
            <div class="holder-bar ${h.bar}" style="width:${Math.min(h.pct * 4, 100)}%"></div>
          </div>
          <div class="holder-pct">${h.pct}%</div>
          ${h.type ? `<span class="holder-badge ${h.type}">${h.type}</span>` : '<span style="width:52px"></span>'}
        </div>
      `).join('')}
    </div>
  `;
}

// ---- TRANSACTION MODULE ----
function renderTransactionModule() {
  renderTxOverview();
  renderFundFlow();
  renderExecutionTrace();
}

function renderTxOverview() {
  const container = document.getElementById('tx-overview');
  if (!container) return;
  const fields = [
    { label: 'Transaction Hash', val: '0xd4f78a3e2b91cc44a8f1e7c2d3b4e5f6a7b8c9d0' },
    { label: 'Block Number', val: '19,847,331' },
    { label: 'Timestamp', val: '2024-01-15 14:34:12 UTC' },
    { label: 'From (Attacker)', val: '0xdeadbeef1234567890abcdef1234567890ab', cls: 'critical' },
    { label: 'To (Contract)', val: '0x7a2f3e918bc44a8f1e7c2d3b4e5f6a7b3e91' },
    { label: 'Value', val: '10.00 ETH (initial deposit)' },
    { label: 'Gas Used', val: '847,293 / 900,000 (94.1%)', cls: 'high' },
    { label: 'Gas Price', val: '45 gwei ($182.40 total)' },
    { label: 'Status', val: '✓ SUCCESS', cls: 'critical' },
    { label: 'Net ETH Stolen', val: '847.3 ETH ($2.88M USD)', cls: 'critical' },
  ];
  container.innerHTML = fields.map(f => `
    <div class="tx-field">
      <div class="tx-field-label">${f.label}</div>
      <div class="tx-field-val ${f.cls || ''} mono">${f.val}</div>
    </div>
  `).join('');
}

function renderFundFlow() {
  const container = document.getElementById('fund-flow');
  if (!container) return;
  container.innerHTML = `
    <div class="flow-node">
      <div class="flow-node-type attacker">ATTACKER</div>
      <div class="flow-node-addr">0xdeadbeef...1234 (Exploit Contract)</div>
    </div>
    <div class="flow-connector">
      <div class="flow-arrow">↓</div>
      <div class="flow-amount">CALL: withdraw(10 ETH)</div>
    </div>
    <div class="flow-node">
      <div class="flow-node-type target">VICTIM</div>
      <div class="flow-node-addr">LendingPool: 0x7a2f...3e91</div>
    </div>
    <div class="flow-connector">
      <div class="flow-arrow">↓</div>
      <div class="flow-amount critical">847.3 ETH DRAINED (8× recursion)</div>
    </div>
    <div class="flow-node">
      <div class="flow-node-type attacker">ATTACKER</div>
      <div class="flow-node-addr">Exploit Contract ← 847.3 ETH</div>
    </div>
    <div class="flow-connector">
      <div class="flow-arrow">↓</div>
      <div class="flow-amount">Bridge to Arbitrum via Stargate</div>
    </div>
    <div class="flow-node">
      <div class="flow-node-type dex">DEX/BRIDGE</div>
      <div class="flow-node-addr">Stargate Finance Router</div>
    </div>
    <div class="flow-connector">
      <div class="flow-arrow">↓</div>
      <div class="flow-amount">ETH → USDC → Tornado</div>
    </div>
    <div class="flow-node">
      <div class="flow-node-type mixer">MIXER</div>
      <div class="flow-node-addr">Tornado Cash (Arbitrum)</div>
    </div>
  `;
}

function renderExecutionTrace() {
  const container = document.getElementById('execution-trace');
  if (!container) return;
  const traces = [
    { idx: '0001', depth: '  ', op: 'CALL', fn: 'LendingPool.withdraw(uint256)', gas: '847,293', val: '10 ETH', crit: false },
    { idx: '0002', depth: '  ·', op: 'SLOAD', fn: 'balances[msg.sender] → 857.3 ETH', gas: '800 g', val: '', crit: false },
    { idx: '0003', depth: '  ·', op: 'CALL', fn: 'ERC20.transfer(attacker, 857.3 ETH)', gas: '841,200', val: '857 ETH', crit: false },
    { idx: '0004', depth: '  · ·', op: 'CALL', fn: '⚡ ExploitContract.receive() — CALLBACK', gas: '838,400', val: '', crit: true },
    { idx: '0005', depth: '  · · ·', op: 'CALL', fn: '↺ LendingPool.withdraw(uint256) [REENTRY #1]', gas: '831,000', val: '', crit: true },
    { idx: '0006', depth: '  · · · ·', op: 'SLOAD', fn: 'balances[msg.sender] → 857.3 ETH [NOT YET UPDATED]', gas: '800 g', val: '', crit: true },
    { idx: '0007', depth: '  · · · ·', op: 'CALL', fn: 'ERC20.transfer(attacker, 857.3 ETH) [AGAIN]', gas: '823,600', val: '857 ETH', crit: true },
    { idx: '...', depth: '', op: '...', fn: 'Recursion continues × 8 iterations', gas: '...', val: '', crit: false },
    { idx: '0049', depth: '  ·', op: 'SSTORE', fn: 'balances[msg.sender] ← 0 [TOO LATE — already drained]', gas: '5,000 g', val: '', crit: true },
    { idx: '0050', depth: '', op: 'RETURN', fn: 'Transaction complete. 847.3 ETH stolen.', gas: '0', val: '847 ETH', crit: false },
  ];
  container.innerHTML = traces.map(t => `
    <div class="trace-row ${t.crit ? 'critical-row' : ''}">
      <div class="trace-idx">${t.idx}</div>
      <div class="trace-depth">${t.depth}</div>
      <div class="trace-op" style="${t.crit ? 'color:var(--critical)' : ''}">${t.op}</div>
      <div class="trace-fn" style="${t.crit ? 'color:var(--critical)' : ''}">${t.fn}</div>
      <div class="trace-gas">${t.gas}</div>
      <div class="trace-val" style="color:${t.val ? 'var(--high)' : 'transparent'};font-family:var(--font-mono);font-size:11px;">${t.val || '-'}</div>
    </div>
  `).join('');
}

// ---- MITIGATION MODULE ----
function renderMitigationModule() {
  renderRecommendations();
  renderPlaybookSteps();
  renderActionLog();
}

function renderRecommendations() {
  const container = document.getElementById('recommendations-list');
  if (!container) return;
  const recs = [
    {
      priority: 'P1', cls: 'critical-rec', pClass: 'p1',
      title: 'Immediate Protocol Pause',
      time: 'Immediate',
      desc: 'Halt all withdrawals and deposits via emergencyPause(). Prevents further fund drainage during incident response window.',
      code: 'LendingPool.emergencyPause(); // Guardian multisig required\n// 3/5 signatures needed\n// Estimated: 2-4 minutes',
      effort: 'Effort: Minimal · Impact: Maximum',
    },
    {
      priority: 'P1', cls: 'critical-rec', pClass: 'p1',
      title: 'Deploy Reentrancy Guard Patch',
      time: 'Within 1 hour',
      desc: 'Apply ReentrancyGuard modifier to all state-changing external calls. Follow CEI pattern strictly. Verified patch ready.',
      code: 'modifier nonReentrant() {\n  require(!_locked, "Reentrant call");\n  _locked = true; _; _locked = false;\n}',
      effort: 'Effort: Medium · Impact: Critical Fix',
    },
    {
      priority: 'P2', cls: 'high-rec', pClass: 'p2',
      title: 'Revoke All External Allowances',
      time: 'Within 2 hours',
      desc: 'Use batch approval revocation to prevent attacker from exploiting any remaining ERC20 allowances against victim contracts.',
      code: 'token.approve(attackerContract, 0);\n// Revoke all 23 active allowances',
      effort: 'Effort: Low · Impact: High',
    },
    {
      priority: 'P2', cls: 'high-rec', pClass: 'p2',
      title: 'Freeze Attacker Assets',
      time: 'Immediate',
      desc: 'Submit on-chain reports to Etherscan and blockchain analytics providers. Contact Tornado Cash community to flag attacker wallet.',
      code: '// Attacker: 0xdeadbeef...1234\n// Bridge tx: 0xa7b3...c9d0\n// Report to: Chainalysis, TRM Labs',
      effort: 'Effort: Low · Impact: Medium',
    },
    {
      priority: 'P3', cls: 'medium-rec', pClass: 'p3',
      title: 'Deploy Updated Implementation',
      time: 'Within 24 hours',
      desc: 'After audit verification, upgrade proxy implementation with patched contract. Requires governance vote or emergency multisig.',
      code: 'proxy.upgradeTo(address(patchedImpl));\n// Requires: 4/7 guardian multisig\n// Timelock: 24 hours (or emergency bypass)',
      effort: 'Effort: High · Impact: Permanent Fix',
    },
  ];
  container.innerHTML = recs.map(r => `
    <div class="rec-item ${r.cls}">
      <div class="rec-header">
        <span class="rec-priority ${r.pClass}">${r.priority}</span>
        <div class="rec-title">${r.title}</div>
        <div class="rec-time">${r.time}</div>
      </div>
      <div class="rec-desc">${r.desc}</div>
      <pre class="rec-code">${r.code}</pre>
      <div class="rec-footer">
        <span class="rec-effort">${r.effort}</span>
        <button class="rec-btn" onclick="executeRecommendation('${r.title}')">Execute →</button>
      </div>
    </div>
  `).join('');
}

function renderPlaybookSteps() {
  const container = document.getElementById('playbook-steps');
  if (!container) return;
  const steps = [
    { num: 1, name: 'Alert Triage', desc: 'Acknowledge and classify incident severity', status: 'done', statusLabel: '✓ Completed 00:04:12 ago' },
    { num: 2, name: 'Protocol Pause', desc: 'Execute emergency pause via multisig', status: 'active', statusLabel: '⟳ Awaiting 2/3 signatures' },
    { num: 3, name: 'Funds Assessment', desc: 'Determine exact loss and at-risk balances', status: 'active', statusLabel: '⟳ In progress — 67%' },
    { num: 4, name: 'Root Cause Analysis', desc: 'Identify exact exploit vector and code path', status: 'pending', statusLabel: '○ Pending' },
    { num: 5, name: 'Patch Development', desc: 'Develop and audit vulnerability fix', status: 'pending', statusLabel: '○ Pending' },
    { num: 6, name: 'Disclosure', desc: 'Publish post-mortem and notify stakeholders', status: 'pending', statusLabel: '○ Pending' },
    { num: 7, name: 'Protocol Restart', desc: 'Resume operations with patched contracts', status: 'pending', statusLabel: '○ Pending' },
  ];
  container.innerHTML = `<div style="padding:4px 8px 0">` + steps.map(s => `
    <div class="playbook-step">
      <div class="step-num ${s.status}">${s.num}</div>
      <div class="step-body">
        <div class="step-name">${s.name}</div>
        <div class="step-desc">${s.desc}</div>
        <div class="step-status ${s.status}">${s.statusLabel}</div>
      </div>
    </div>
  `).join('') + `</div>`;
}

function renderActionLog() {
  const container = document.getElementById('action-log');
  if (!container) return;
  const entries = [
    { ts: '14:36:18', icon: 'success', label: '✓', title: 'Protocol Pause Initiated', detail: 'emergencyPause() submitted to mempool. Awaiting confirmation.', hash: '0xe1f2...3a4b' },
    { ts: '14:35:02', icon: 'info', label: 'ℹ', title: 'ASCIC Alert Generated', detail: 'Reentrancy pattern detected. IR-2024-089 created. Team notified.', hash: '' },
    { ts: '14:34:58', icon: 'warning', label: '⚠', title: 'Guardian Multisig Triggered', detail: '3/5 required signers notified via Telegram + PagerDuty.', hash: '' },
    { ts: '14:34:15', icon: 'success', label: '✓', title: 'Attacker Wallet Flagged', detail: '0xdead...beef reported to Etherscan, TRM Labs, and Chainalysis.', hash: '' },
    { ts: '14:34:12', icon: 'warning', label: '⚠', title: 'Anomalous Transaction Detected', detail: 'Call depth ≥8 with state mutation. CVSS: 9.4 CRITICAL.', hash: '0xd4f7...c9d0' },
  ];
  container.innerHTML = entries.map(e => `
    <div class="action-entry">
      <div class="action-ts">${e.ts}</div>
      <div class="action-icon ${e.icon}">${e.label}</div>
      <div class="action-body">
        <div class="action-title">${e.title}</div>
        <div class="action-detail">${e.detail}</div>
        ${e.hash ? `<div class="action-hash">${e.hash}</div>` : ''}
      </div>
    </div>
  `).join('');
}

// ---- INCIDENT REPORTS ----
const REPORTS = [
  {
    id: 'IR-2024-089', title: 'Reentrancy Exploit — LendingPool V2',
    date: '2024-01-15', sev: 'critical', status: 'Active',
    protocol: 'LendingPool Finance', loss: '$4.2M (847.3 ETH)', chain: 'Ethereum Mainnet',
    summary: 'A reentrancy vulnerability in the LendingPool V2 withdraw() function was exploited by a sophisticated attacker. The attacker deployed a custom exploit contract that bypassed balance checks through recursive external calls, draining 847.3 ETH before the pool\'s gas limit was exhausted. The CEI (Checks-Effects-Interactions) pattern was not followed, allowing the attacker to re-enter the withdraw function 8 times before state was updated.',
    timeline: [
      { time: '14:32:01 UTC', event: 'Attacker deploys exploit contract: 0xdeadbeef...1234' },
      { time: '14:33:47 UTC', event: 'Attacker deposits 10 ETH as initial position' },
      { time: '14:34:12 UTC', event: 'Attack transaction submitted: 0xd4f78a3e...c9d0' },
      { time: '14:34:13 UTC', event: '720 ETH drained in first reentrancy sequence' },
      { time: '14:34:15 UTC', event: 'Secondary attack drains 127.3 ETH' },
      { time: '14:35:02 UTC', event: 'ASCIC detection alert triggered' },
      { time: '14:36:18 UTC', event: 'Emergency pause executed by 3/5 guardian multisig' },
    ],
    rootCause: 'The withdraw() function in LendingPool.sol:L247 transferred ETH to the caller before updating the internal balance mapping. This allowed the attacker\'s receive() fallback to recursively call withdraw() while the balance remained unchanged.',
    codeRef: 'LendingPool.sol:L247 — withdraw() calls transfer() before zeroing balances[msg.sender]',
    remediation: [
      'Apply ReentrancyGuard to all external call functions',
      'Refactor withdraw() to follow CEI pattern: zero balance BEFORE transfer',
      'Add emergency pause with multisig authorization',
      'Implement function-level call depth limits',
      'Deploy circuit breaker with withdrawal rate limits',
    ],
  },
  {
    id: 'IR-2024-088', title: 'Flash Loan Oracle Manipulation — DeFiX',
    date: '2024-01-12', sev: 'high', status: 'Resolved',
    protocol: 'DeFiX Protocol', loss: '$2.1M', chain: 'Ethereum Mainnet',
    summary: 'Flash loan-based price oracle manipulation attack exploited reliance on spot price from a single Uniswap V3 pool. Attacker borrowed 12,000 WETH, manipulated pool ratio, and triggered mass liquidations at artificial prices.',
    timeline: [
      { time: '09:14:22 UTC', event: 'Flash loan of 12,000 WETH from AAVE V3' },
      { time: '09:14:22 UTC', event: 'Pool manipulation: USDC/WETH price shifted -34.2%' },
      { time: '09:14:22 UTC', event: 'Liquidations triggered at manipulated price' },
      { time: '09:14:22 UTC', event: 'Flash loan repaid. Net profit: $2.1M' },
      { time: '09:15:04 UTC', event: 'ASCIC oracle deviation alert triggered' },
    ],
    rootCause: 'Protocol relied on single Uniswap V3 spot price without TWAP validation or cross-source aggregation.',
    codeRef: 'PriceOracle.sol:L89 — getPrice() uses slot0() without TWAP averaging',
    remediation: [
      'Implement TWAP oracle with 30-minute averaging window',
      'Add secondary price source with median aggregation',
      'Set maximum acceptable price deviation threshold (e.g., 5%)',
      'Implement per-block flash loan detection guards',
    ],
  },
  {
    id: 'IR-2024-082', title: 'Governance Proposal Treasury Drain',
    date: '2024-01-08', sev: 'high', status: 'Mitigated',
    protocol: 'GovernX DAO', loss: '$0 (Prevented)', chain: 'Ethereum Mainnet',
    summary: 'Malicious governance proposal designed to drain 8,700 ETH from DAO treasury was detected and vetoed before execution. Coordinated whale voting attack nearly achieved quorum.',
    timeline: [
      { time: '3 days prior', event: 'Token accumulation phase begins' },
      { time: '2 days prior', event: 'Proposal #147 submitted with deceptive title' },
      { time: '1 day prior', event: 'Coordinated voting by 15 wallets' },
      { time: '6 hours ago', event: 'ASCIC voting pattern anomaly detected' },
      { time: '4 hours ago', event: 'Emergency guardian veto initiated' },
    ],
    rootCause: 'Insufficient governance safeguards: no minimum proposal review period, no whale concentration limits, no DAO security council integration.',
    codeRef: 'Governor.sol — Missing timelock extension and guardian veto mechanism',
    remediation: [
      'Implement 7-day mandatory review period for treasury proposals',
      'Add voting power cap per address (e.g., max 15%)',
      'Require security council approval for treasury transfers >$1M',
      'Deploy on-chain clustering detection for coordinated voting',
    ],
  },
  {
    id: 'IR-2024-071', title: 'Proxy Admin Takeover — VaultX',
    date: '2023-12-28', sev: 'critical', status: 'Resolved',
    protocol: 'VaultX Protocol', loss: '$3.4M', chain: 'Ethereum Mainnet',
    summary: 'Private key compromise of ProxyAdmin contract led to unauthorized implementation upgrade. Malicious bytecode was deployed as new implementation, enabling asset drain from protocol vaults.',
    timeline: [
      { time: '02:17:33 UTC', event: 'Admin private key exfiltrated (phishing)' },
      { time: '02:24:11 UTC', event: 'ProxyAdmin.upgradeTo() called with malicious impl' },
      { time: '02:25:00 UTC', event: 'drainFunds() function activated' },
      { time: '02:31:44 UTC', event: 'ASCIC bytecode anomaly detection alert' },
      { time: '02:42:18 UTC', event: 'Protocol frozen by emergency multisig' },
    ],
    rootCause: 'Single private key controlled ProxyAdmin without hardware security or multisig protection. No time delay on upgrades.',
    codeRef: 'ProxyAdmin — Single EOA owner with no timelock or multisig',
    remediation: [
      'Transfer ProxyAdmin ownership to 4/7 guardian multisig',
      'Add 48-hour timelock on all upgrade proposals',
      'Implement on-chain upgrade proposals with community veto',
      'Deploy continuous bytecode monitoring for all proxy implementations',
    ],
  },
];

function renderIncidentReports() {
  const container = document.getElementById('report-list');
  if (!container) return;
  container.innerHTML = REPORTS.map((r, i) => `
    <div class="report-item ${i === 0 ? 'active' : ''}" onclick="viewReport(${i}, this)">
      <div class="report-item-header">
        <span class="report-item-id">${r.id}</span>
        <span class="severity-badge ${r.sev}">${r.sev.toUpperCase()}</span>
      </div>
      <div class="report-item-title">${r.title}</div>
      <div class="report-item-meta">
        <span>${r.date}</span>
        <span>·</span>
        <span style="color:${r.status === 'Active' ? 'var(--critical)' : r.status === 'Resolved' ? 'var(--low)' : 'var(--high)'}">${r.status}</span>
      </div>
    </div>
  `).join('');

  // Load first report
  viewReport(0, container.querySelector('.report-item'));
}

function viewReport(idx, el) {
  document.querySelectorAll('.report-item').forEach(r => r.classList.remove('active'));
  if (el) el.classList.add('active');

  const report = REPORTS[idx];
  if (!report) return;

  const title = document.getElementById('report-viewer-title');
  const actions = document.getElementById('report-viewer-actions');
  const content = document.getElementById('report-content');

  if (title) title.textContent = report.id;
  if (actions) actions.innerHTML = `
    <span class="severity-badge ${report.sev}">${report.sev.toUpperCase()}</span>
    <span style="font-size:11px;color:${report.status === 'Active' ? 'var(--critical)' : report.status === 'Resolved' ? 'var(--low)' : 'var(--high)'};font-family:var(--font-mono);">${report.status}</span>
    <button class="btn-ghost" style="font-size:11px;padding:4px 10px;">Export PDF</button>
  `;

  if (content) content.innerHTML = `
    <div class="report-section">
      <div class="report-section-title">INCIDENT OVERVIEW</div>
      <div class="report-data-row"><div class="report-data-label">Incident ID</div><div class="report-data-val mono">${report.id}</div></div>
      <div class="report-data-row"><div class="report-data-label">Protocol</div><div class="report-data-val">${report.protocol}</div></div>
      <div class="report-data-row"><div class="report-data-label">Detection Time</div><div class="report-data-val mono">${report.date}</div></div>
      <div class="report-data-row"><div class="report-data-label">Chain</div><div class="report-data-val">${report.chain}</div></div>
      <div class="report-data-row"><div class="report-data-label">Total Loss</div><div class="report-data-val critical mono">${report.loss}</div></div>
      <div class="report-data-row"><div class="report-data-label">CVSS Score</div><div class="report-data-val critical mono">9.4 / CRITICAL</div></div>
    </div>

    <div class="report-section">
      <div class="report-section-title">EXECUTIVE SUMMARY</div>
      <div class="report-text">${report.summary}</div>
    </div>

    <div class="report-section">
      <div class="report-section-title">ATTACK TIMELINE</div>
      ${report.timeline.map(t => `
        <div class="report-data-row">
          <div class="report-data-label mono" style="font-size:10px;">${t.time}</div>
          <div class="report-data-val" style="font-size:12px;">${t.event}</div>
        </div>
      `).join('')}
    </div>

    <div class="report-section">
      <div class="report-section-title">ROOT CAUSE ANALYSIS</div>
      <div class="report-text">${report.rootCause}</div>
      <div class="report-highlight">
        <p><strong style="color:var(--critical);">Vulnerable Code:</strong> <code>${report.codeRef}</code></p>
      </div>
    </div>

    <div class="report-section">
      <div class="report-section-title">REMEDIATION RECOMMENDATIONS</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:4px;">
        ${report.remediation.map((r, i) => `
          <div style="display:flex;align-items:flex-start;gap:10px;padding:8px 10px;background:var(--bg-elevated);border-radius:var(--r-sm);border:1px solid var(--bg-border);">
            <span style="font-family:var(--font-mono);font-size:10px;color:var(--cyan);background:var(--cyan-dim);padding:1px 6px;border-radius:3px;flex-shrink:0;margin-top:1px;">${i+1}</span>
            <span style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${r}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="report-section">
      <div class="report-section-title">DISCLOSURE STATUS</div>
      <div class="report-text">This report is classified as <strong>CONFIDENTIAL — INTERNAL USE ONLY</strong> until public disclosure is coordinated with protocol team, security researchers, and affected users. Estimated public disclosure: 72 hours post-remediation.</div>
    </div>
  `;
}

// ---- AI ANALYSIS ----
function runAIAnalysis(module) {
  const overlay = document.getElementById('ai-overlay');
  const text = document.getElementById('ai-overlay-text');
  const sub = document.getElementById('ai-overlay-sub');

  const messages = {
    threat: ['Scanning 1,247 monitored contracts...', 'Running pattern matching against 2,400+ exploit signatures...', 'Cross-referencing MEV activity and unusual gas patterns...', 'Analysis complete. 3 critical threats identified.'],
    severity: ['Calculating CVSS v3.1 base score...', 'Running AI impact probability model...', 'Cross-referencing against 847 historical incidents...', 'Score finalized: 9.4 CRITICAL'],
    governance: ['Fetching active proposals from Snapshot + on-chain governor...', 'Analyzing voting patterns for Sybil activity...', 'Clustering wallet addresses for coordination detection...', 'Governance risk assessment complete.'],
    transaction: ['Decoding transaction calldata...', 'Reconstructing EVM execution trace...', 'Mapping fund flow across 14 contracts...', 'Trace complete. Exploit vector confirmed.'],
    mitigation: ['Generating countermeasures for reentrancy vulnerability...', 'Analyzing protocol architecture for safest pause vector...', 'Preparing 5 prioritized remediation actions...', 'Recommendations ready.'],
  };

  const msgs = messages[module] || messages.threat;
  let step = 0;

  if (text) text.textContent = msgs[0];
  if (sub) sub.textContent = 'Initializing AI agent cluster...';
  if (overlay) overlay.classList.add('active');

  const interval = setInterval(() => {
    step++;
    if (step < msgs.length) {
      if (text) text.textContent = msgs[step];
    } else {
      clearInterval(interval);
      setTimeout(() => {
        if (overlay) overlay.classList.remove('active');
        showToast(`AI analysis complete for ${module}`, 'success');
        // Refresh relevant data
        if (module === 'threat') renderAttackTimeline();
        if (module === 'governance') renderProposalsList();
      }, 600);
    }
  }, 900);
}

// ---- EMERGENCY ACTIONS ----
function executeAction(action) {
  const labels = {
    pause: 'Protocol Pause', freeze: 'Fund Freeze',
    revoke: 'Allowance Revocation', upgrade: 'Emergency Upgrade'
  };
  const colors = {
    pause: 'error', freeze: 'warning', revoke: 'info', upgrade: 'success'
  };

  showToast(`Executing: ${labels[action]}...`, colors[action]);

  // Add to action log
  const container = document.getElementById('action-log');
  if (container) {
    const now = new Date().toTimeString().split(' ')[0];
    const entry = document.createElement('div');
    entry.className = 'action-entry';
    entry.innerHTML = `
      <div class="action-ts">${now}</div>
      <div class="action-icon info">⟳</div>
      <div class="action-body">
        <div class="action-title">${labels[action]} — Pending Signature</div>
        <div class="action-detail">Transaction submitted to mempool. Awaiting guardian signatures.</div>
        <div class="action-hash">0x${Math.random().toString(16).slice(2,10)}...${Math.random().toString(16).slice(2,6)}</div>
      </div>
    `;
    container.insertBefore(entry, container.firstChild);
  }

  setTimeout(() => {
    showToast(`${labels[action]} confirmed on-chain ✓`, 'success');
  }, 3000);
}

function executeRecommendation(title) {
  showToast(`Queued: ${title}`, 'info');
}

// ---- GENERATE REPORT ----
function generateReport() {
  runAIAnalysis('mitigation');
  setTimeout(() => {
    showToast('Incident report IR-2024-090 generated', 'success');
    const container = document.getElementById('report-list');
    if (container) {
      const newItem = document.createElement('div');
      newItem.className = 'report-item';
      newItem.innerHTML = `
        <div class="report-item-header">
          <span class="report-item-id">IR-2024-090</span>
          <span class="severity-badge critical">CRITICAL</span>
        </div>
        <div class="report-item-title">AI-Generated: ${SCENARIOS[APP.currentScenario].label}</div>
        <div class="report-item-meta">
          <span>${new Date().toISOString().slice(0,10)}</span>
          <span>·</span>
          <span style="color:var(--cyan)">New</span>
        </div>
      `;
      newItem.onclick = () => viewReport(0, newItem);
      container.insertBefore(newItem, container.firstChild);
    }
  }, 3600);
}

// ---- RUN THREAT SCAN ----
function runThreatScan() {
  runAIAnalysis('threat');
}

// ---- TOAST ----
function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = { success: '✓', error: '⚠', warning: '⚡', info: 'ℹ' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ'}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

// ---- SIDEBAR TOGGLE ----
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const isOpen = sidebar.classList.toggle('open');

  // Backdrop
  let backdrop = document.querySelector('.sidebar-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    backdrop.onclick = toggleSidebar;
    document.body.appendChild(backdrop);
  }
  backdrop.classList.toggle('active', isOpen);
}

// ---- INITIAL TOAST ----
setTimeout(() => {
  showToast('ASCIC monitoring active — Reentrancy scenario loaded', 'warning');
}, 1200);

setTimeout(() => {
  showToast('3 critical incidents require immediate attention', 'error');
}, 3000);
