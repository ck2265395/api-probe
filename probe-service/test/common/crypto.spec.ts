import { Test } from '@nestjs/testing';
import { CryptoService } from '../../src/common/crypto.service';

describe('CryptoService', () => {
  const key = Buffer.alloc(32, 7).toString('base64');
  const crypto = new CryptoService(key);

  it('encrypts values with a unique nonce and decrypts them', () => {
    const first = crypto.encrypt('probe-password');
    const second = crypto.encrypt('probe-password');

    expect(first).not.toBe(second);
    expect(crypto.decrypt(first)).toBe('probe-password');
    expect(crypto.decrypt(second)).toBe('probe-password');
  });

  it('rejects ciphertext modified after encryption', () => {
    const encrypted = crypto.encrypt('probe-password');
    const parts = encrypted.split('.');
    parts[3] = `${parts[3][0] === 'A' ? 'B' : 'A'}${parts[3].slice(1)}`;
    const tampered = parts.join('.');

    expect(() => crypto.decrypt(tampered)).toThrow();
  });

  it('can be created by the Nest container from PROBE_MASTER_KEY', async () => {
    const previous = process.env.PROBE_MASTER_KEY;
    process.env.PROBE_MASTER_KEY = key;
    try {
      const module = await Test.createTestingModule({ providers: [CryptoService] }).compile();
      expect(module.get(CryptoService).decrypt(module.get(CryptoService).encrypt('value'))).toBe('value');
    } finally {
      if (previous === undefined) delete process.env.PROBE_MASTER_KEY;
      else process.env.PROBE_MASTER_KEY = previous;
    }
  });
});
