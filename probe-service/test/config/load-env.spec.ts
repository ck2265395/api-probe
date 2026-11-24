import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { loadEnvironmentFiles } from '../../src/config/load-env';

describe('loadEnvironmentFiles', () => {
  let rootDir: string;

  beforeEach(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'api-probe-env-'));
  });

  afterEach(() => {
    rmSync(rootDir, { recursive: true, force: true });
  });

  it('loads .env and defaults to .env.local with environment overrides', () => {
    writeFileSync(join(rootDir, '.env'), 'SHARED=base\nBASE_ONLY=base\n');
    writeFileSync(join(rootDir, '.env.local'), 'SHARED=local\nLOCAL_ONLY=local\n');
    const target: NodeJS.ProcessEnv = {};

    loadEnvironmentFiles({ rootDir, target });

    expect(target).toMatchObject({ SHARED: 'local', BASE_ONLY: 'base', LOCAL_ONLY: 'local' });
  });

  it('loads .env.test for the test environment', () => {
    writeFileSync(join(rootDir, '.env.test'), 'ENV_NAME=test\n');
    const target: NodeJS.ProcessEnv = {};

    loadEnvironmentFiles({ rootDir, nodeEnv: 'test', target });

    expect(target.ENV_NAME).toBe('test');
  });

  it.each(['prod', 'production'])('loads .env.prod for %s', (nodeEnv) => {
    writeFileSync(join(rootDir, '.env.prod'), 'ENV_NAME=prod\n');
    const target: NodeJS.ProcessEnv = {};

    loadEnvironmentFiles({ rootDir, nodeEnv, target });

    expect(target.ENV_NAME).toBe('prod');
  });

  it('selects the environment file from NODE_ENV declared in .env', () => {
    writeFileSync(join(rootDir, '.env'), 'NODE_ENV=prod\n');
    writeFileSync(join(rootDir, '.env.local'), 'ENV_NAME=local\n');
    writeFileSync(join(rootDir, '.env.prod'), 'ENV_NAME=prod\n');
    const target: NodeJS.ProcessEnv = {};

    loadEnvironmentFiles({ rootDir, target });

    expect(target).toMatchObject({ NODE_ENV: 'prod', ENV_NAME: 'prod' });
  });

  it('does not overwrite values supplied by the process', () => {
    writeFileSync(join(rootDir, '.env'), 'DATABASE_URL=from-file\n');
    writeFileSync(join(rootDir, '.env.local'), 'DATABASE_URL=from-local-file\n');
    const target: NodeJS.ProcessEnv = { DATABASE_URL: 'from-process' };

    loadEnvironmentFiles({ rootDir, target });

    expect(target.DATABASE_URL).toBe('from-process');
  });

  it('does not overwrite a process value whose key uses different casing', () => {
    writeFileSync(join(rootDir, '.env'), 'DATABASE_URL=from-file\n');
    const target: NodeJS.ProcessEnv = { database_url: 'from-process' };

    loadEnvironmentFiles({ rootDir, target });

    expect(target).toEqual({ database_url: 'from-process' });
  });

  it('skips missing files', () => {
    const target: NodeJS.ProcessEnv = {};

    expect(() => loadEnvironmentFiles({ rootDir, nodeEnv: 'test', target })).not.toThrow();
    expect(target).toEqual({});
  });
});
