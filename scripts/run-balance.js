import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  server: { middlewareMode: true },
  logLevel: 'error',
});
try {
  const mod = await server.ssrLoadModule('/scripts/balance.ts');
  if (typeof mod.main === 'function') await mod.main();
} finally {
  await server.close();
}
