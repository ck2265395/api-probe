import { getMetadataArgsStorage } from 'typeorm';
import { NotificationModel } from '../../src/notification/notification.model';
import { RunModel } from '../../src/run/run.model';
import { ScheduleModel } from '../../src/schedule/schedule.model';

function columnType(target: Function, propertyName: string) {
  return getMetadataArgsStorage().columns.find((column) => column.target === target && column.propertyName === propertyName)?.options.type;
}

describe('nullable entity column types', () => {
  it('declares concrete PostgreSQL types instead of reflected Object types', () => {
    expect(columnType(NotificationModel, 'responseStatus')).toBe('integer');
    expect(columnType(RunModel, 'lockToken')).toBe('varchar');
    expect(columnType(ScheduleModel, 'cronExpression')).toBe('varchar');
  });
});
