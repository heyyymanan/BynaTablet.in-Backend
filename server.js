const express = require('express');
const mongoose = require('mongoose');
const mqtt = require('mqtt');
const cors = require('cors');

// --- CONFIGURATION ---
const PORT = 3000;
const MONGO_URI = 'mongodb://mongo:27017/watertank'; // 'mongo' is the docker service name
const MQTT_BROKER = 'mqtt://mosquitto:1883';         // 'mosquitto' is the docker service name

// ⚠️ SECURITY: Change this key to something random!
const API_KEY = 'ThatCoolSecretKeyvmcoprate'; 

// MQTT CREDENTIALS (Must match what you set in Docker)
const MQTT_USER = 'MananVyas'; 
const MQTT_PASS = '@ThatCoolDockER59792502'; // <--- UPDATE THIS

// --- MONGODB SCHEMA ---
const logSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  tank0: Number, // Small Tank %
  tank1: Number, // Main Tank %
  pump: Boolean, // Pump Status
  auto: Boolean  // Auto Mode Status
});
const TankLog = mongoose.model('TankLog', logSchema);

// --- SETUP EXPRESS ---
const app = express();
app.use(cors());
app.use(express.json());

// --- SECURITY MIDDLEWARE ---
// This blocks anyone who doesn't have the key
const authMiddleware = (req, res, next) => {
  const clientKey = req.headers['x-api-key'];
  
  // Check if key matches
  if (clientKey === API_KEY) {
    next(); // Allowed
  } else {
    console.log(`Blocked unauthorized access from: ${req.ip}`);
    res.status(403).json({ error: "Access Denied: Missing or Invalid API Key" });
  }
};

// Apply security to all /api routes
app.use('/api', authMiddleware);

// --- CONNECT TO DATABASE ---
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ Mongo Error:', err));

// --- MQTT LISTENER (DATA INGESTION) ---
const client = mqtt.connect(MQTT_BROKER, {
  username: MQTT_USER,
  password: MQTT_PASS
});

client.on('connect', () => {
  console.log('✅ Backend connected to MQTT Broker');
  client.subscribe('tank/data');
});

client.on('message', async (topic, message) => {
  if (topic === 'tank/data') {
    try {
      const data = JSON.parse(message.toString());
      
      // Validation: Only save if data makes sense
      if (data.tank0 !== undefined && data.tank1 !== undefined) {
        const newLog = new TankLog({
          tank0: data.tank0,
          tank1: data.tank1,
          pump: data.pump === 1,
          auto: data.auto === 1
        });
        
        await newLog.save();
        console.log(`[LOG SAVED] T0:${data.tank0}% T1:${data.tank1}% Pump:${data.pump}`);
      }
    } catch (err) {
      console.error('Error saving MQTT data:', err);
    }
  }
});

// --- API ENDPOINTS (NOW SECURE) ---

// 1. Get Recent Logs
app.get('/api/logs', async (req, res) => {
  try {
    // Fetch last 100 entries, sorted newest first
    const logs = await TankLog.find().sort({ timestamp: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Clear Logs (Optional - good for testing)
app.delete('/api/logs', async (req, res) => {
  try {
    await TankLog.deleteMany({});
    res.json({ message: "All logs cleared" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`🚀 Secure API running on port ${PORT}`));