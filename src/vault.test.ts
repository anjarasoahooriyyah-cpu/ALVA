import { describe, expect, it } from 'vitest';
import { Secret, combine, deriveKey, newSalt, seal, unseal } from './vault';

const secret: Secret = { pausePrayers: false, periods: [{ id: '1', start: '2027-01-02', end: '', notes: 'mot secret', updated: 1 }] };

describe('coffre chiffré', () => {
  it('relit avec le bon code, sans texte lisible dans le résultat', async () => {
    const salt = newSalt(), box = await seal(secret, await deriveKey('123456', salt), salt);
    expect(JSON.stringify(box)).not.toContain('secret');
    expect(await unseal(box, await deriveKey('123456', box.salt))).toEqual(secret);
    await expect(unseal(box, await deriveKey('123457', box.salt))).rejects.toThrow();
  });
  it('garde la modification la plus récente, y compris une suppression', () => {
    const removed = { ...secret.periods[0], deleted: true, updated: 2 };
    expect(combine(secret, { ...secret, periods: [removed] }).periods).toEqual([removed]);
    expect(combine({ ...secret, periods: [removed] }, secret).periods).toEqual([removed]);
  });
});
