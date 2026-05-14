// ─── Auto Scaling Simulator — Frontend App ─────────────────────────────────
const API_BASE = 'http://localhost:4000';

// ─── State ─────────────────────────────────────────────────────────────────
const state = {
  logs: [],
  server1Count: 0,
  server2Count: 0,
  failedCount: 0,
  responseTimes: [],
  isSimulating: false,
};

// ─── DOM Elements ──────────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const sendRequestBtn = $('#sendRequestBtn');
const simulateBtn = $('#simulateBtn');
const refreshServersBtn = $('#refreshServersBtn');
const clearLogBtn = $('#clearLogBtn');
const clearStatsBtn = $('#clearStatsBtn');
const logContainer = $('#logContainer');
const serversGrid = $('#serversGrid');
const requestCountSlider = $('#requestCount');
const requestDelaySlider = $('#requestDelay');
const requestCountValue = $('#requestCountValue');
const requestDelayValue = $('#requestDelayValue');
const progressSection = $('#progressSection');
const progressLabel = $('#progressLabel');
const progressCount = $('#progressCount');
const progressFill = $('#progressFill');

// ─── Slider Listeners ─────────────────────────────────────────────────────
requestCountSlider.addEventListener('input', () => {
  requestCountValue.textContent = requestCountSlider.value;
});
requestDelaySlider.addEventListener('input', () => {
  requestDelayValue.textContent = requestDelaySlider.value;
});

// ─── Send a Single Request ─────────────────────────────────────────────────
async function sendRequest() {
  try {
    const startTime = Date.now();
    const res = await fetch(`${API_BASE}/api`);
    const elapsed = Date.now() - startTime;

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    state.responseTimes.push(elapsed);

    if (data.server === 'Server 1') state.server1Count++;
    else if (data.server === 'Server 2') state.server2Count++;

    addLogEntry({
      server: data.server,
      message: data.message,
      processingTime: data.processingTime,
      totalTime: elapsed,
      timestamp: data.timestamp,
      success: true,
    });

    return { success: true, data };
  } catch (err) {
    state.failedCount++;
    addLogEntry({
      server: 'Error',
      message: err.message,
      processingTime: 0,
      totalTime: 0,
      timestamp: new Date().toISOString(),
      success: false,
    });
    return { success: false, error: err.message };
  }
}

// ─── Add Log Entry ─────────────────────────────────────────────────────────
function addLogEntry(entry) {
  state.logs.unshift(entry);

  // Remove empty placeholder
  const empty = logContainer.querySelector('.log-empty');
  if (empty) empty.remove();

  const el = document.createElement('div');
  el.className = 'log-entry';

  let badgeClass = 'failed';
  let badgeText = 'ERROR';
  if (entry.success) {
    badgeClass = entry.server === 'Server 1' ? 'server1' : 'server2';
    badgeText = entry.server;
  }

  const time = new Date(entry.timestamp).toLocaleTimeString();

  el.innerHTML = `
    <span class="log-badge ${badgeClass}">${badgeText}</span>
    <span class="log-message">${entry.message} — <strong>${entry.totalTime}ms</strong> total (${entry.processingTime}ms processing)</span>
    <span class="log-time">${time}</span>
  `;

  logContainer.prepend(el);

  // Keep max 200 entries in DOM
  while (logContainer.children.length > 200) {
    logContainer.lastChild.remove();
  }

  updateStats();
}

// ─── Update Stats & Charts ─────────────────────────────────────────────────
function updateStats() {
  const total = state.server1Count + state.server2Count + state.failedCount;
  const successRate = total > 0 ? Math.round(((total - state.failedCount) / total) * 100) : 100;

  $('#totalRequestsStat').textContent = total;
  $('#successRateStat').textContent = `${successRate}%`;
  $('#logCount').textContent = `${state.logs.length} entries`;

  // Bar chart
  const maxCount = Math.max(state.server1Count, state.server2Count, state.failedCount, 1);
  $('#bar1').style.height = `${(state.server1Count / maxCount) * 100}%`;
  $('#bar2').style.height = `${(state.server2Count / maxCount) * 100}%`;
  $('#barFailed').style.height = `${(state.failedCount / maxCount) * 100}%`;
  $('#barValue1').textContent = state.server1Count;
  $('#barValue2').textContent = state.server2Count;
  $('#barValueFailed').textContent = state.failedCount;

  // Response time stats
  if (state.responseTimes.length > 0) {
    const avg = Math.round(state.responseTimes.reduce((a, b) => a + b, 0) / state.responseTimes.length);
    const max = Math.max(...state.responseTimes);
    $('#avgResponse').textContent = `${avg}ms`;
    $('#maxResponse').textContent = `${max}ms`;
  }
}

// ─── Simulate High Traffic ─────────────────────────────────────────────────
async function simulateTraffic() {
  if (state.isSimulating) return;

  state.isSimulating = true;
  simulateBtn.disabled = true;
  sendRequestBtn.disabled = true;
  simulateBtn.textContent = '⏳ Simulating...';

  const count = parseInt(requestCountSlider.value);
  const delay = parseInt(requestDelaySlider.value);

  progressSection.style.display = 'block';
  progressFill.style.width = '0%';
  progressLabel.textContent = `Sending ${count} requests...`;
  progressCount.textContent = `0 / ${count}`;

  for (let i = 0; i < count; i++) {
    await sendRequest();

    const progress = ((i + 1) / count) * 100;
    progressFill.style.width = `${progress}%`;
    progressCount.textContent = `${i + 1} / ${count}`;

    if (delay > 0) {
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  progressLabel.textContent = `✅ Completed ${count} requests!`;
  state.isSimulating = false;
  simulateBtn.disabled = false;
  sendRequestBtn.disabled = false;
  simulateBtn.textContent = '⚡ Simulate High Traffic';

  setTimeout(() => { progressSection.style.display = 'none'; }, 3000);
}

// ─── Fetch & Render Server Status ──────────────────────────────────────────
async function refreshServers() {
  try {
    const res = await fetch(`${API_BASE}/servers`);
    const data = await res.json();
    renderServers(data.servers);
  } catch {
    serversGrid.innerHTML = `<div class="log-empty"><p>Cannot reach Load Balancer at <code>${API_BASE}</code>. Ensure all servers are running.</p></div>`;
  }
}

function renderServers(servers) {
  serversGrid.innerHTML = servers.map((s) => {
    const statusClass = s.enabled ? (s.healthy ? 'healthy' : 'unhealthy') : 'unhealthy';
    const dotClass = s.enabled && s.healthy ? 'online' : 'offline';
    const statusText = s.enabled ? (s.healthy ? 'Online' : 'Unreachable') : 'Disabled';
    const toggleClass = s.enabled ? 'active' : 'inactive';
    const toggleText = s.enabled ? 'Enabled' : 'Disabled';
    const reqCount = s.stats ? s.stats.totalRequests : 0;
    const uptime = s.stats ? Math.round(s.stats.uptime) : 0;

    return `
      <div class="server-card ${statusClass}">
        <div class="server-card-header">
          <span class="server-name">${s.name}</span>
          <span class="server-status">
            <span class="status-dot ${dotClass}"></span>
            ${statusText}
          </span>
        </div>
        <div class="server-info">
          <div class="server-info-row"><span>URL</span><span>${s.url}</span></div>
          <div class="server-info-row"><span>Requests Handled</span><span>${reqCount}</span></div>
          <div class="server-info-row"><span>Uptime</span><span>${uptime}s</span></div>
        </div>
        <button class="btn btn-toggle ${toggleClass}" onclick="toggleServer(${s.id})">
          ${toggleText}
        </button>
      </div>
    `;
  }).join('');
}

// ─── Toggle Server ─────────────────────────────────────────────────────────
async function toggleServer(id) {
  try {
    await fetch(`${API_BASE}/servers/${id}/toggle`, { method: 'POST' });
    refreshServers();
  } catch (err) {
    console.error('Toggle failed:', err);
  }
}

// ─── Clear Actions ─────────────────────────────────────────────────────────
clearLogBtn.addEventListener('click', () => {
  state.logs = [];
  logContainer.innerHTML = `<div class="log-empty"><p>No requests yet. Click <strong>Send Request</strong> to begin.</p></div>`;
  $('#logCount').textContent = '0 entries';
});

clearStatsBtn.addEventListener('click', () => {
  state.server1Count = 0;
  state.server2Count = 0;
  state.failedCount = 0;
  state.responseTimes = [];
  updateStats();
});

// ─── Event Listeners ───────────────────────────────────────────────────────
sendRequestBtn.addEventListener('click', sendRequest);
simulateBtn.addEventListener('click', simulateTraffic);
refreshServersBtn.addEventListener('click', refreshServers);

// ─── Init ──────────────────────────────────────────────────────────────────
refreshServers();
setInterval(refreshServers, 5000);
