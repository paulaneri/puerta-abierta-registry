import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';

// Keep the ordinary Lovable build unchanged. Self-hosting must be explicit.
const root = resolve(import.meta.dir, '..');
const output = resolve(root, process.argv[2] || 'dist-php');
if (existsSync(output)) {
  throw new Error(`La carpeta de salida ya existe: ${output}. Elegí una carpeta nueva para no sobrescribir archivos.`);
}
mkdirSync(dirname(output), { recursive: true });
const vite = join(root, 'node_modules/vite/bin/vite.js');
const result = spawnSync(process.execPath, [vite, 'build', '--outDir', output], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, VITE_BACKEND_MODE: 'php', VITE_PHP_API_URL: '/api' },
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

const javascript = files(output).filter(file => file.endsWith('.js'))
  .map(file => readFileSync(file, 'utf8')).join('\n');
// Setup and the legacy backup screen still contain cloud URLs. They are not
// the active data client: verify the PHP branch, not the absence of all URLs.
if (!javascript.includes('Using PHP backend at:') || !javascript.includes('/auth/login') ||
    !javascript.includes('/rest/v1/')) {
  throw new Error('La compilación no confirmó el uso exclusivo del cliente PHP. No subas esta carpeta.');
}

// Explicit allow-list: never copy config.php, installers or stored user files.
const serverFiles = [
  '.htaccess', 'api/.htaccess', 'api/auth.php', 'api/index.php',
  'api/jwt.php', 'api/storage.php', 'storage/.htaccess',
];
for (const relative of serverFiles) {
  if (isAbsolute(relative)) throw new Error('Ruta inválida');
  const destination = join(output, relative);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(join(root, 'server', relative), destination);
}
for (const forbidden of ['api/config.php', 'install.php', '.env', '.git']) {
  if (existsSync(join(output, forbidden))) {
    throw new Error(`Archivo privado o de instalación en el paquete: ${forbidden}. No lo subas.`);
  }
}
console.log(`Preparación PHP verificada: ${output}`);
console.log('No incluye datos ni contraseñas. No subas el sitio hasta completar el traslado y comprobar api/config.php en el hosting.');