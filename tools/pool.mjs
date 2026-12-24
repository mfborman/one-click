// Run fn(item) for every item across all cores. The calling script re-runs itself as the worker.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
export async function pool(url, items, fn) {
  if (!isMainThread) { parentPort.on('message', i => i === null ? process.exit() : Promise.resolve(fn(workerData[i])).then(v => parentPort.postMessage([i, v]))); parentPort.postMessage(null); return new Promise(() => {}); }
  const out = []; let next = 0;
  await Promise.all(Array.from({ length: Math.min(items.length, availableParallelism()) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(url), { workerData: items, argv: process.argv.slice(2) });
    w.on('error', no).on('exit', ok).on('message', m => { if (m) out[m[0]] = m[1]; w.postMessage(next < items.length ? next++ : null); });
  })));
  return out;
}
