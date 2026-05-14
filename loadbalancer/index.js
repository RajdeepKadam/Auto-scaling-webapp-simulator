const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// Serve the frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ─── Server Pool Configuration ────────────────────────────────────────────────
const servers = [
  { id: 1, name: 'Server 1', url: 'http://localhost:5002', enabled: true },
  { id: 2, name: 'Server 2', url: 'http://localhost:5001', enabled: true },
];

// Round-robin index
let currentIndex = 0;

// Stats tracking
let totalRequests = 0;
let successfulRequests = 0;
let failedRequests = 0;

// ─── Helper: Get Next Server (Round-Robin) ────────────────────────────────────
function getNextServer() {
  const enabledServers = servers.filter((s) => s.enabled);
  if (enabledServers.length === 0) return null;

  // Find the next enabled server using round-robin
  let attempts = 0;
  while (attempts < servers.length) {
    const server = servers[currentIndex % servers.length];
    currentIndex++;
    attempts++;
    if (server.enabled) return server;
  }
  return null;
}

// ─── Load Balanced API Endpoint ───────────────────────────────────────────────
app.get('/api', async (req, res) => {
  totalRequests++;
  const reqNumber = totalRequests;

  const server = getNextServer();

  if (!server) {
    failedRequests++;
    console.log(`[Load Balancer] ❌ Request #${reqNumber} — No servers available!`);
    return res.status(503).json({
      error: 'No backend servers available',
      message: 'All servers are currently disabled or unreachable.',
    });
  }

  console.log(`[Load Balancer] ➡️  Request #${reqNumber} → ${server.name} (${server.url})`);

  try {
    const startTime = Date.now();
    const response = await axios.get(`${server.url}/api`, { timeout: 10000 });
    const totalTime = Date.now() - startTime;

    successfulRequests++;

    console.log(`[Load Balancer] ✅ Request #${reqNumber} ← ${server.name} (${totalTime}ms)`);

    res.json({
      ...response.data,
      loadBalancer: {
        requestNumber: reqNumber,
        routedTo: server.name,
        totalTime,
      },
    });
  } catch (error) {
    failedRequests++;
    console.log(`[Load Balancer] ❌ Request #${reqNumber} — ${server.name} failed: ${error.message}`);

    res.status(502).json({
      error: `${server.name} is unreachable`,
      message: error.message,
      server: server.name,
    });
  }
});

// ─── Server Status Endpoint ───────────────────────────────────────────────────
app.get('/servers', async (req, res) => {
  const statuses = await Promise.all(
    servers.map(async (server) => {
      let healthy = false;
      let stats = null;

      if (server.enabled) {
        try {
          const healthRes = await axios.get(`${server.url}/health`, { timeout: 2000 });
          healthy = healthRes.status === 200;
          const statsRes = await axios.get(`${server.url}/stats`, { timeout: 2000 });
          stats = statsRes.data;
        } catch {
          healthy = false;
        }
      }

      return {
        id: server.id,
        name: server.name,
        url: server.url,
        enabled: server.enabled,
        healthy,
        stats,
      };
    })
  );

  res.json({
    servers: statuses,
    loadBalancer: {
      totalRequests,
      successfulRequests,
      failedRequests,
      algorithm: 'Round-Robin',
    },
  });
});

// ─── Toggle Server Endpoint ───────────────────────────────────────────────────
app.post('/servers/:id/toggle', (req, res) => {
  const serverId = parseInt(req.params.id);
  const server = servers.find((s) => s.id === serverId);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  server.enabled = !server.enabled;
  const status = server.enabled ? 'ENABLED' : 'DISABLED';
  console.log(`[Load Balancer] 🔄 ${server.name} has been ${status}`);

  res.json({
    id: server.id,
    name: server.name,
    enabled: server.enabled,
    message: `${server.name} is now ${status}`,
  });
});

// ─── Load Balancer Stats ──────────────────────────────────────────────────────
app.get('/stats', (req, res) => {
  res.json({
    totalRequests,
    successfulRequests,
    failedRequests,
    algorithm: 'Round-Robin',
    uptime: process.uptime(),
  });
});

// ─── Serve Frontend ───────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n⚡ Load Balancer is running on http://localhost:${PORT}`);
  console.log(`   Dashboard: http://localhost:${PORT}`);
  console.log(`   API proxy: http://localhost:${PORT}/api`);
  console.log(`   Servers:   http://localhost:${PORT}/servers`);
  console.log(`\n   Backend servers:`);
  servers.forEach((s) => console.log(`     • ${s.name}: ${s.url} [${s.enabled ? 'ENABLED' : 'DISABLED'}]`));
  console.log('');
});
