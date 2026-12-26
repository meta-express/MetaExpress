// Vite is only used by the local dev server, never inside the Worker.
export function createServer(): never {
  throw new Error('Vite dev server is not available in Workers');
}
