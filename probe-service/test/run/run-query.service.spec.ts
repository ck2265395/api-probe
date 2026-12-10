import { RunQueryService } from '../../src/run/run-query.service';

describe('RunQueryService cleanup', () => {
  const buildService = (find: jest.Mock) => new RunQueryService(
    { find } as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  it('removes terminal runs older than the cutoff', async () => {
    const find = jest.fn().mockResolvedValueOnce([{ id: 'old-1' }, { id: 'old-2' }]);
    const service = buildService(find);
    const removeMany = jest.spyOn(service, 'removeMany').mockResolvedValue(undefined);
    const before = new Date('2026-12-01T00:00:00Z');

    await expect(service.cleanup(before)).resolves.toBe(2);

    expect(removeMany).toHaveBeenCalledWith(['old-1', 'old-2']);
    const options = find.mock.calls[0][0] as {
      where: { startedAt: { value: Date }; status: unknown };
      take: number;
      order: { startedAt: string };
    };
    expect(options.take).toBe(500);
    expect(options.order).toEqual({ startedAt: 'ASC' });
    expect(options.where.startedAt.value).toEqual(before);
    expect(options.where.status).toBeDefined();
  });

  it('does nothing when no old runs exist', async () => {
    const find = jest.fn().mockResolvedValue([]);
    const service = buildService(find);
    const removeMany = jest.spyOn(service, 'removeMany');

    await expect(service.cleanup(new Date('2026-12-01T00:00:00Z'))).resolves.toBe(0);

    expect(removeMany).not.toHaveBeenCalled();
  });
});
