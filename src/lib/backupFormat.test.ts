import { describe, expect, it } from '@jest/globals';

import { BackupError, parseBackup } from './backupFormat';

const valid = {
  app: 'slipcard',
  version: 1,
  exportedAt: '2026-12-16T09:00:00.000Z',
  business: [{ id: 1, name: 'Ade Fabrics' }],
  clients: [{ id: 'c1', name: 'Kola' }],
  savedItems: [],
  documents: [{ id: 'd1', number: 'INV-0001' }],
  lineItems: [{ id: 'l1', documentId: 'd1' }],
};

describe('parseBackup', () => {
  it('reads a backup made by backupJson', () => {
    const data = parseBackup(JSON.stringify(valid, null, 2));
    expect(data.exportedAt).toBe(valid.exportedAt);
    expect(data.business).toHaveLength(1);
    expect(data.documents[0]).toEqual({ id: 'd1', number: 'INV-0001' });
  });

  it.each([
    ['plain text', 'hello'],
    ['another app', JSON.stringify({ ...valid, app: 'other' })],
    ['an array', '[]'],
    ['null', 'null'],
  ])('rejects %s as not a backup', (_: string, text: string) => {
    expect(() => parseBackup(text)).toThrow(new BackupError('This file is not a Slipcard backup.'));
  });

  it('asks for an update when the backup is newer', () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, version: 2 }))).toThrow(/newer version/);
  });

  it.each([
    ['a missing table', { ...valid, lineItems: undefined }],
    ['a table that is not a list', { ...valid, clients: {} }],
    ['a row that is not an object', { ...valid, documents: [1] }],
    ['no business', { ...valid, business: [] }],
  ])('rejects %s as damaged', (_: string, o: object) => {
    expect(() => parseBackup(JSON.stringify(o))).toThrow(/incomplete or damaged/);
  });
});
