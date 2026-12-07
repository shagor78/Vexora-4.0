import type { HealthCheckVerdict, MonitorConfig } from './types.ts';

export interface RecoveryEvaluation {
  effectiveStatus: 'healthy' | 'degraded' | 'offline';
  consecutiveSuccesses: number;
  consecutiveFailures: number;
  recoveredNow: boolean;
  recoveryNote: string | null;
}

export class SourceRecoveryManager {
  evaluateRecovery(params: {
    previousStatus: string;
    previousConsecutiveSuccesses: number;
    previousConsecutiveFailures: number;
    verdict: HealthCheckVerdict;
    config: MonitorConfig;
    bypassThreshold?: boolean;
  }): RecoveryEvaluation {
    const {
      previousStatus,
      previousConsecutiveSuccesses,
      previousConsecutiveFailures,
      verdict,
      config,
      bypassThreshold = false,
    } = params;

    if (!verdict.isPlayable || verdict.healthStatus === 'offline') {
      const isTransientNetworkTimeout =
        verdict.httpStatus === null &&
        /timed out|timeout|network/i.test(verdict.details || '');
      const wasPlayable = previousStatus === 'healthy' || previousStatus === 'degraded';
      const maxGraceFailures = Math.max(1, (config.stabilityChecks || 2) - 1);

      if (
        !bypassThreshold &&
        wasPlayable &&
        isTransientNetworkTimeout &&
        previousConsecutiveFailures < maxGraceFailures
      ) {
        return {
          effectiveStatus: 'degraded',
          consecutiveSuccesses: 0,
          consecutiveFailures: previousConsecutiveFailures + 1,
          recoveredNow: false,
          recoveryNote: 'Transient network timeout detected; keeping source available while verifying',
        };
      }

      return {
        effectiveStatus: 'offline',
        consecutiveSuccesses: 0,
        consecutiveFailures: previousConsecutiveFailures + 1,
        recoveredNow: false,
        recoveryNote: null,
      };
    }

    if (verdict.healthStatus === 'degraded') {
      if (previousStatus === 'offline' && !bypassThreshold) {
        const nextSuccesses = previousConsecutiveSuccesses + 1;
        const threshold = Math.max(1, config.recoveryThreshold || 3);
        if (nextSuccesses < threshold) {
          return {
            effectiveStatus: 'offline',
            consecutiveSuccesses: nextSuccesses,
            consecutiveFailures: 0,
            recoveredNow: false,
            recoveryNote: `Recovering (${nextSuccesses}/${threshold} playable checks passed)`,
          };
        }
        return {
          effectiveStatus: 'degraded',
          consecutiveSuccesses: nextSuccesses,
          consecutiveFailures: 0,
          recoveredNow: true,
          recoveryNote: `Recovered to degraded after ${nextSuccesses} playable checks`,
        };
      }

      return {
        effectiveStatus: 'degraded',
        consecutiveSuccesses: 0,
        consecutiveFailures: 0,
        recoveredNow: previousStatus === 'offline',
        recoveryNote: null,
      };
    }

    const nextSuccesses = previousConsecutiveSuccesses + 1;
    const threshold = Math.max(1, config.recoveryThreshold || 3);

    // Offline sources must pass N consecutive healthy probes before re-entering the healthy pool
    // unless explicitly overridden by an admin manual test.
    if (previousStatus === 'offline' && !bypassThreshold && nextSuccesses < threshold) {
      return {
        effectiveStatus: 'offline',
        consecutiveSuccesses: nextSuccesses,
        consecutiveFailures: 0,
        recoveredNow: false,
        recoveryNote: `Recovering (${nextSuccesses}/${threshold} healthy checks passed)`,
      };
    }

    return {
      effectiveStatus: 'healthy',
      consecutiveSuccesses: nextSuccesses,
      consecutiveFailures: 0,
      recoveredNow: previousStatus === 'offline' || previousStatus === 'degraded',
      recoveryNote:
        previousStatus === 'offline'
          ? `Recovered after ${nextSuccesses} consecutive healthy checks`
          : null,
    };
  }
}

export const sourceRecoveryManager = new SourceRecoveryManager();
