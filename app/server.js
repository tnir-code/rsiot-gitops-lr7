const express = require('express');

const port = Number(process.env.PORT || 8090);
const version = process.env.APP_VERSION || 'local';
const threshold = Number(process.env.ALERT_THRESHOLD_C ?? 25);
let stopping = false;

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ service: 'rules', version, message: 'Правила обновлены через GitOps' });
});

app.get('/health/live', (req, res) => {
  res.json({ status: 'alive' });
});

app.get('/health/ready', (req, res) => {
  if (stopping || !Number.isFinite(threshold)) {
    return res.status(503).json({ status: 'not ready' });
  }
  res.json({ status: 'ready' });
});

app.post('/readings', (req, res) => {
  const { sensor_type, value } = req.body ?? {};
  if (typeof sensor_type !== 'string' || !sensor_type.trim() || !Number.isFinite(value)) {
    return res.status(400).json({ error: 'Expected sensor_type and numeric value' });
  }
  const triggered_rules = [];
  if (sensor_type === 'temperature' && value > threshold) {
    triggered_rules.push({ id: 1, sensor_type, threshold, comparison: 'gt' });
  }
  res.json({ status: 'processed', triggered_rules });
});

if (require.main === module) {
  const server = app.listen(port, '0.0.0.0', () => {
    console.log('rules listening on port ' + port + ', version ' + version);
  });
  process.once('SIGTERM', () => {
    stopping = true;
    server.close();
  });
}

module.exports = app;
