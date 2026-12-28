import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { loadNetworkLatencies } = await server.ssrLoadModule('/src/api.ts');
  const fixtures = {
    cn: {
      tasks: [{ id: 1, name: '移动', avg: 69 }, { id: 2, name: '电信', avg: 0 }, { id: 3, name: '联通', avg: 219 }],
    },
    de: {
      tasks: [{ id: 4, name: '德国', avg: 80 }],
      records: [{ task_id: 4, value: -1, time: '2026-01-01T00:02Z' }, { task_id: 4, value: 80, time: '2026-01-01T00:01Z' }],
    },
    mixed: { tasks: [{ id: 5, name: '德国', total: 0, avg: 0 }, { id: 1, name: '移动', avg: 40 }] },
    empty: { tasks: [] },
  };
  globalThis.fetch = async url => Response.json({ data: fixtures[new URL(url, 'http://localhost').searchParams.get('uuid')] });
  const result = await loadNetworkLatencies(Object.keys(fixtures), ['联通', '电信', '移动']);
  assert.deepEqual(result.cn.map(t => t.latency), [219, 0, 69]);
  assert.deepEqual(result.de, [{ taskId: 4, name: '德国', latency: -1 }]);
  assert.deepEqual(result.mixed.map(t => t.latency), [40, null]);
  assert.deepEqual(result.empty, []);
  assert.deepEqual((await loadNetworkLatencies(['cn'], [])).cn.map(t => t.taskId), [1, 2, 3]);
  console.log('Per-node latency checks passed');
} finally {
  await server.close();
}
