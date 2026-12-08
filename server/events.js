const listeners = new Set();

export function registerSseClient(res) {
  listeners.add(res);
  return () => listeners.delete(res);
}

export function emitStoreUpdate(eventType = 'store-updated') {
  const payload = `data: ${JSON.stringify({ type: eventType, ts: Date.now() })}\n\n`;
  for (const res of listeners) {
    try {
      res.write(payload);
    } catch {
      listeners.delete(res);
    }
  }
}
