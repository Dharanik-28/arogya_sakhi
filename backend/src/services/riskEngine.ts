/**
 * Deterministic, configurable clinical risk-flagging engine.
 * IMPORTANT (Section 15 & Section 22):
 * - These thresholds are configurable prototype placeholders and MUST be reviewed
 *   and set by a qualified health adviser using current official clinical guidelines.
 * - Flags are routed strictly for human worker/ANM/doctor review — never automated diagnoses.
 * - The LLM is never allowed to compute or alter these flags.
 */

export const RISK_THRESHOLDS = {
  hbSevereLow: 7.0, // g/dL (urgent human review placeholder)
  hbLow: 11.0, // g/dL (anaemia review placeholder)
  bpSystolicHigh: 140, // mmHg
  bpDiastolicHigh: 90, // mmHg
  muacUrgent: 11.5, // cm (placeholder for urgent nutrition review)
  muacReview: 12.5, // cm (placeholder for nutrition review)
  muacMonitor: 13.0, // cm
};

export interface AncRiskEvaluation {
  riskFlag: boolean;
  reasons: string[];
  severity: 'none' | 'review' | 'urgent';
}

export function evaluateAncRisk(visit: {
  status: string;
  dueDate: string;
  visitDate?: string | null;
  hbValue?: number | null;
  bpSystolic?: number | null;
  bpDiastolic?: number | null;
}): AncRiskEvaluation {
  const reasons: string[] = [];
  let severity: 'none' | 'review' | 'urgent' = 'none';

  const todayIso = new Date().toISOString().slice(0, 10);
  if (visit.status === 'missed' || (visit.status === 'scheduled' && visit.dueDate < todayIso)) {
    reasons.push(`Missed or overdue antenatal visit (due ${visit.dueDate}).`);
    severity = 'review';
  }

  if (typeof visit.hbValue === 'number') {
    if (visit.hbValue < RISK_THRESHOLDS.hbSevereLow) {
      reasons.push(
        `Very low haemoglobin recorded (${visit.hbValue} g/dL < ${RISK_THRESHOLDS.hbSevereLow} placeholder threshold). Urgent ANM/medical officer review required.`
      );
      severity = 'urgent';
    } else if (visit.hbValue < RISK_THRESHOLDS.hbLow) {
      reasons.push(
        `Low haemoglobin indicator (${visit.hbValue} g/dL < ${RISK_THRESHOLDS.hbLow} placeholder threshold). Route for anaemia review.`
      );
      if (severity === 'none') severity = 'review';
    }
  }

  if (
    (typeof visit.bpSystolic === 'number' && visit.bpSystolic >= RISK_THRESHOLDS.bpSystolicHigh) ||
    (typeof visit.bpDiastolic === 'number' && visit.bpDiastolic >= RISK_THRESHOLDS.bpDiastolicHigh)
  ) {
    reasons.push(
      `Elevated blood pressure indicator (${visit.bpSystolic ?? '?'}/${visit.bpDiastolic ?? '?'} mmHg >= ${RISK_THRESHOLDS.bpSystolicHigh}/${RISK_THRESHOLDS.bpDiastolicHigh} placeholder threshold). Urgent ANM/doctor review required.`
    );
    severity = 'urgent';
  }

  return {
    riskFlag: reasons.length > 0,
    reasons,
    severity,
  };
}

export type GrowthFlag = 'normal' | 'monitor' | 'review_required' | 'urgent_review';

export function evaluateChildGrowthFlag(
  current: { weightKg: number; heightCm: number; muacCm?: number | null },
  previousWeightKg?: number | null
): GrowthFlag {
  if (typeof current.muacCm === 'number') {
    if (current.muacCm < RISK_THRESHOLDS.muacUrgent) {
      return 'urgent_review';
    }
    if (current.muacCm < RISK_THRESHOLDS.muacReview) {
      return 'review_required';
    }
  }

  if (typeof previousWeightKg === 'number' && current.weightKg < previousWeightKg) {
    return 'review_required';
  }

  if (typeof previousWeightKg === 'number' && current.weightKg === previousWeightKg) {
    return 'monitor';
  }

  if (typeof current.muacCm === 'number' && current.muacCm < RISK_THRESHOLDS.muacMonitor) {
    return 'monitor';
  }

  return 'normal';
}

export function calculateEddFromLmp(lmpIso: string): string {
  const date = new Date(`${lmpIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 280);
  return date.toISOString().slice(0, 10);
}
