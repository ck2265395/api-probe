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
  const values: Record<string, string> = {};

  for (const filename of ['.env', environmentFile(options.nodeEnv || target.NODE_ENV || 'local')]) {
    const path = resolve(rootDir, filename);
    if (existsSync(path)) Object.assign(values, parseEnv(readFileSync(path, 'utf8')));
  }

  for (const [key, value] of Object.entries(values)) {
    if (!initialKeys.has(key.toLowerCase())) target[key] = value;
  }
}
