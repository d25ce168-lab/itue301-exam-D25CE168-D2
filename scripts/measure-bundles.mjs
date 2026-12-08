import { createRequire } from 'node:module';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { build } = await import(require.resolve('vite'));
const root = resolve('frontend');
const output = resolve('evidence/measurements');
await mkdir(output, { recursive: true });
const results = [];
for (const mode of ['eager', 'lazy']) {
  const outDir = resolve('tmp', `build-${mode}`);
  console.log(`\n=== ${mode.toUpperCase()} BUILD ===`);
  await build({ root, configFile: resolve(root, 'vite.config.js'),
    plugins: mode === 'eager' ? [{ name: 'measure-eager-doctor-panel', enforce: 'pre',
      transform(source, id) { if (!id.endsWith('/src/App.jsx')) return;
        return source.replace("const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));", "import DoctorPanel from './pages/DoctorPanel';");
      } }] : [], build: { outDir, emptyOutDir: true } });
  const files = await readdir(resolve(outDir, 'assets'));
  const record = { mode, files: [] };
  for (const file of files.filter(f => f.endsWith('.js'))) {
    const content = await readFile(resolve(outDir, 'assets', file));
    record.files.push({ file, bytes: content.length, gzipBytes: gzipSync(content).length });
  }
  results.push(record);
}
await writeFile(resolve(output, 'bundle-sizes.json'), JSON.stringify({ capturedAt: new Date().toISOString(), node: process.version, builds: results }, null, 2) + '\n');
console.log('\nExact byte counts:', JSON.stringify(results, null, 2));
