const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5001;

app.use(cors());

// Track request count
let requestCount = 0;

// API endpoint with simulated processing delay
app.get('/api', async (req, res) => {
  requestCount++;
  const reqNumber = requestCount;

  // Random delay between 300–800ms to simulate processing
  const delay = Math.floor(Math.random() * 501) + 300;

  console.log(`[Server 2] Request #${reqNumber} received — processing (${delay}ms)...`);

  await new Promise((resolve) => setTimeout(resolve, delay));

  console.log(`[Server 2] Request #${reqNumber} completed.`);

  res.json({
    server: 'Server 2',
    port: PORT,
    message: `Handled by Server 2`,
    requestNumber: reqNumber,
    processingTime: delay,
    timestamp: new Date().toISOString(),
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', server: 'Server 2', port: PORT, uptime: process.uptime() });
});

// Stats endpoint
app.get('/stats', (req, res) => {
  res.json({ server: 'Server 2', totalRequests: requestCount, uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(`\n🟢 Server 2 is running on http://localhost:${PORT}`);
  console.log(`   API endpoint: http://localhost:${PORT}/api`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});
