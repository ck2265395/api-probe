import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { relative, resolve, sep } from 'path';
import { DataSource } from 'typeorm';
import { PlatformModel } from '../../platform/platform.model';
import { ScenarioModel } from '../scenario.model';
import { ScenarioVersionModel } from '../scenario-version.model';
import { compileScenarioTemplateContent } from './scenario-template.compiler';

export type SyncScenarioStatus = 'CREATED' | 'UPDATED' | 'UNCHANGED';
export interface SyncScenarioResult { sourceKey: string; scenarioId: string; version: number; status: SyncScenarioStatus }
export interface SyncSummary { created: number; updated: number; unchanged: number; results: SyncScenarioResult[] }

@Injectable()
export class ScenarioTemplateSyncService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async syncContent(content: string, sourceKey: string): Promise<SyncScenarioResult> {
    const compiled = compileScenarioTemplateContent(content, sourceKey);
    return this.dataSource.transaction(async (manager) => {
      const platform = await manager.findOne(PlatformModel, { where: { code: compiled.platformCode } });
      if (!platform) throw new Error(`${sourceKey}: 平台 ${compiled.platformCode} 不存在`);
      let scenario = await manager.findOne(ScenarioModel, { where: { source: 'GIT', sourceKey: compiled.key } });
      if (scenario?.sourceHash === compiled.sourceHash) {
        return { sourceKey, scenarioId: scenario.id, version: scenario.currentVersion, status: 'UNCHANGED' };
      }
      const status: SyncScenarioStatus = scenario ? 'UPDATED' : 'CREATED';
      if (!scenario) {
        scenario = manager.create(ScenarioModel, {
          platformId: platform.id, name: compiled.definition.name, currentVersion: 1,
          source: 'GIT', sourceKey: compiled.key, sourceHash: compiled.sourceHash,
          description: compiled.description, requiredVariables: compiled.requiredVariables,
        });
      } else {
        scenario.platformId = platform.id;
        scenario.name = compiled.definition.name;
        scenario.currentVersion += 1;
        scenario.sourceHash = compiled.sourceHash;
        scenario.description = compiled.description;
        scenario.requiredVariables = compiled.requiredVariables;
      }
      scenario = await manager.save(ScenarioModel, scenario);
      await manager.save(ScenarioVersionModel, manager.create(ScenarioVersionModel, {
        scenarioId: scenario.id, version: scenario.currentVersion, definition: compiled.definition,
      }));
      return { sourceKey, scenarioId: scenario.id, version: scenario.currentVersion, status };
    });
  }

  async syncDirectory(directory: string): Promise<SyncSummary> {
    const root = resolve(directory);
    const files = (await fs.readdir(root, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile() && /\.ya?ml$/i.test(entry.name))
      .map((entry) => resolve(entry.parentPath, entry.name)).sort();
    const results: SyncScenarioResult[] = [];
    for (const file of files) {
      const sourceKey = relative(root, file).split(sep).join('/');
      results.push(await this.syncContent(await fs.readFile(file, 'utf8'), sourceKey));
    }
    return {
      created: results.filter((item) => item.status === 'CREATED').length,
      updated: results.filter((item) => item.status === 'UPDATED').length,
      unchanged: results.filter((item) => item.status === 'UNCHANGED').length,
      results,
    };
  }
}
