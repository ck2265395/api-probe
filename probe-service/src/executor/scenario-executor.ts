import { Injectable } from '@nestjs/common';
import { CompiledScenario, ScenarioStepDefinition } from '../scenario/scenario.types';

export type RunStatus = 'SUCCESS' | 'FAILED' | 'CLEANUP_FAILED';

export interface StepExecutionResult {
  stepId?: string;
  stepName?: string;
  stepGroup?: string;
  stepSummary?: string;
  status: 'SUCCESS' | 'FAILED';
  extracted: Record<string, unknown>;
  sensitiveValues: string[];
}

export abstract class StepExecutionPort {
  abstract execute(step: ScenarioStepDefinition, context: Record<string, unknown>): Promise<StepExecutionResult>;
}

export abstract class RunPersistencePort {
  abstract saveStep(runId: string, result: StepExecutionResult & { stepId: string }): Promise<void>;
  abstract saveRecoveryContext(runId: string, context: Record<string, unknown>): Promise<void>;
}

@Injectable()
export class ScenarioExecutor {
  constructor(
    private readonly steps: StepExecutionPort,
    private readonly persistence: RunPersistencePort,
  ) {}

  async execute(runId: string, scenario: CompiledScenario, initialContext: Record<string, unknown>) {
    const context = { ...scenario.variables, ...initialContext };
    const skippedStepIds: string[] = [];
    let normalFailed = false;
    let cleanupFailed = false;

    for (const [index, step] of scenario.normalSteps.entries()) {
      if (normalFailed) {
        skippedStepIds.push(step.id);
        continue;
      }
      const result = await this.executeOne(runId, step, context);
      normalFailed = result.status === 'FAILED';
      if (!normalFailed && index < scenario.normalSteps.length - 1) await this.waitBetweenSteps(scenario.stepDelayMs);
    }

    for (const [index, step] of scenario.cleanupSteps.entries()) {
      const createStep = scenario.normalSteps.find((candidate) => candidate.id === step.cleanupForStepId);
      const resourceIdVariable = createStep?.lifecycle?.resourceIdVariable;
      if (resourceIdVariable && (context[resourceIdVariable] === undefined || context[resourceIdVariable] === null || context[resourceIdVariable] === '')) {
        skippedStepIds.push(step.id);
        continue;
      }
      const result = await this.executeOne(runId, step, context);
      const httpStatus = (result as StepExecutionResult & { response?: { status?: number } }).response?.status;
      cleanupFailed ||= result.status === 'FAILED' && httpStatus !== 404;
      if (index < scenario.cleanupSteps.length - 1) await this.waitBetweenSteps(scenario.stepDelayMs);
    }

    const status: RunStatus = cleanupFailed ? 'CLEANUP_FAILED' : normalFailed ? 'FAILED' : 'SUCCESS';
    return { status, skippedStepIds, context };
  }

  private waitBetweenSteps(delayMs = 50) {
    const delay = Math.max(0, Math.min(delayMs, 60000));
    return delay ? new Promise<void>((resolve) => setTimeout(resolve, delay)) : Promise.resolve();
  }

  private async executeOne(runId: string, step: ScenarioStepDefinition, context: Record<string, unknown>) {
    const result = await this.steps.execute(step, context);
    Object.assign(context, result.extracted);
    await this.persistence.saveStep(runId, { ...result, stepId: step.id, stepName: step.name, stepGroup: step.group, stepSummary: step.summary });
    await this.persistence.saveRecoveryContext(runId, context);
    return result;
  }
}
