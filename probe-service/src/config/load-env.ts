import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { parseEnv } from 'util';

interface LoadEnvironmentFilesOptions {
  rootDir?: string;
  nodeEnv?: string;
  target?: NodeJS.ProcessEnv;
}

function environmentFile(nodeEnv: string): string {
  switch (nodeEnv.toLowerCase()) {
    case 'test': return '.env.test';
    case 'prod':
    case 'production': return '.env.prod';
    default: return '.env.local';
  }
}

export function loadEnvironmentFiles(options: LoadEnvironmentFilesOptions = {}): void {
  const rootDir = options.rootDir || resolve(__dirname, '../../..');
  const target = options.target || process.env;
  const initialKeys = new Set(Object.keys(target).map((key) => key.toLowerCase()));
  const commonPath = resolve(rootDir, '.env');
  const values = existsSync(commonPath)
    ? parseEnv(readFileSync(commonPath, 'utf8'))
    : {};
  const nodeEnv = options.nodeEnv || target.NODE_ENV || values.NODE_ENV || 'local';
  const environmentPath = resolve(rootDir, environmentFile(nodeEnv));

  if (existsSync(environmentPath)) Object.assign(values, parseEnv(readFileSync(environmentPath, 'utf8')));

  for (const [key, value] of Object.entries(values)) {
    if (!initialKeys.has(key.toLowerCase())) target[key] = value;
  }
}
