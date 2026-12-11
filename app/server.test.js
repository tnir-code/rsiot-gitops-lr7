const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const app = require('./server');

let server;
let url;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
});

after(() => new Promise((resolve) => server.close(resolve)));

test('serves its version and reports ready', async () => {
  const root = await fetch(url);
  assert.equal(root.status, 200);
  const service = await root.json();
  assert.equal(service.service, 'rules');
  assert.equal(service.version, 'local');
  assert.ok(service.message);

  const ready = await fetch(url + '/health/ready');
  assert.equal(ready.status, 200);
  assert.deepEqual(await ready.json(), { status: 'ready' });
});

test('triggers only above the temperature threshold', async () => {
  for (const [value, count] of [[25, 0], [26, 1]]) {
    const response = await fetch(url + '/readings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sensor_type: 'temperature', value }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).triggered_rules.length, count);
  }
});
