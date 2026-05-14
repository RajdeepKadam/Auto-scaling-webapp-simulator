# ⚡ Auto Scaling Web App Simulation

A simulation of cloud auto-scaling behavior where multiple backend servers handle increasing traffic using a round-robin load balancer.

## 📁 Project Structure

```
CC project/
├── server1/          # Backend Server 1 (port 5000)
│   └── index.js
├── server2/          # Backend Server 2 (port 5001)
│   └── index.js
├── loadbalancer/     # Load Balancer (port 4000)
│   └── index.js
├── frontend/         # Dashboard UI
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── package.json
└── README.md
```

## 🚀 How to Run

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Start all servers at once
```bash
npm run dev
```

This starts Server 1 (`:5000`), Server 2 (`:5001`), and the Load Balancer (`:4000`) concurrently.

### Step 3: Open the Dashboard
Open your browser and go to: **http://localhost:4000**

### Alternative: Run servers individually
```bash
npm run server1       # Start Server 1 on port 5000
npm run server2       # Start Server 2 on port 5001
npm run loadbalancer  # Start Load Balancer on port 4000
```

## 🎮 Features

- **Send Request** — Send a single request through the load balancer
- **Simulate High Traffic** — Send 10–100 requests in rapid succession
- **Server Toggle** — Enable/disable Server 2 to simulate auto-scaling
- **Live Dashboard** — Real-time response log, load distribution chart, and server health
- **Round-Robin Routing** — Requests alternate between servers evenly

## 🛠️ Tech Stack

- **Backend:** Node.js + Express
- **Load Balancer:** Node.js + Express + Axios
- **Frontend:** HTML + CSS + Vanilla JavaScript
