import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import {
  generateGuardedChatReply,
  getDeterministicSafetyReply,
} from '../services/aiAssistant.ts';
import { BeneficiaryRecord } from '../services/demoStore.ts';

type ChatLanguage = 'te' | 'en';
type ChatAudience = 'beneficiary' | 'worker';

function containsPrivateIdentifier(text: string): boolean {
  return (
    /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text) ||
    /\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/.test(text) ||
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text) ||
    /\b(?:BEN|CON)\d{5,}\b/i.test(text) ||
    /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/i.test(text)
  );
}

function isPersonalHealthQuestion(
  message: string,
  audience: ChatAudience,
  hasSelectedWorkerRecord: boolean
): boolean {
  const personalReference =
    /\b(?:my|our|next|appointment|reminder|referral status|my referral|my record|my baby|my child|i have|i feel|i am)\b|(?:నా|నాకు|తదుపరి|రిమైండర్|నా బిడ్డ|నా పిల్ల|నా రిఫరల్)/i;
  const workerRecordReference =
    /\b(?:record|profile|summary|summari[sz]e|home visit|follow.?up|pending task|assigned beneficiary|selected beneficiary|beneficiary|pregnant woman|mother|child|referral status|patient|case|she has|he has)\b|(?:రికార్డు|సారాంశం|ఫాలో.?అప్|పెండింగ్ పని|ఎంచుకున్న లబ్ధిదారు|గర్భిణీ|తల్లి|పిల్ల)/i;
  const clinicalValue =
    /\b(?:hb|hemoglobin|blood pressure|bp|muac|weight|height|edd|lmp)\b[^0-9]{0,12}\d/i;

  if (audience === 'beneficiary') {
    return personalReference.test(message) || clinicalValue.test(message);
  }
  return (
    personalReference.test(message) ||
    clinicalValue.test(message) ||
    workerRecordReference.test(message) ||
    (hasSelectedWorkerRecord && /\b(?:who|what|when|which|how|explain)\b/i.test(message))
  );
}

function privateIdentifierMessage(language: ChatLanguage): string {
  return language === 'te'
    ? 'దయచేసి ఫోన్, ఇమెయిల్, ఆధార్ లేదా రికార్డు IDలను తొలగించి మళ్లీ పంపండి. కేటాయించిన రికార్డును ఎంచుకోవడానికి యాప్‌లోని ఎంపికను ఉపయోగించండి.'
    : 'Remove phone numbers, email addresses, Aadhaar numbers, and record IDs before sending. Use the in-app assigned-record selector instead.';
}

function isAssistantWorker(
  user: NonNullable<AuthenticatedRequest['user']>
): user is NonNullable<AuthenticatedRequest['user']> & { workerType: 'ASHA' | 'ANM' } {
  return user.role === 'field_worker' && (user.workerType === 'ASHA' || user.workerType === 'ANM');
}

async function buildHealthContext(beneficiaries: BeneficiaryRecord[], includeFullRecords = true) {
  const beneficiaryIds = beneficiaries.map((beneficiary) => beneficiary.id);
  const [pregnancies, children, referrals] = await Promise.all([
    healthRepository.listPregnancies(beneficiaryIds),
    healthRepository.listChildren(beneficiaryIds),
    healthRepository.listReferrals(beneficiaryIds),
  ]);
  const [ancVisits, growthRecords] = await Promise.all([
    healthRepository.listAncVisits(pregnancies.map((pregnancy) => pregnancy.id)),
    healthRepository.listGrowthRecords(children.map((child) => child.id)),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const tasks: Array<{ beneficiaryCode: string; kind: string; date: string | null; priority: number }> = [];

  const records = beneficiaries.map((beneficiary) => {
    const beneficiaryPregnancies = pregnancies.filter((p) => p.beneficiaryId === beneficiary.id);
    const beneficiaryChildren = children.filter((child) => child.motherId === beneficiary.id);
    const beneficiaryReferrals = referrals.filter((referral) => referral.beneficiaryId === beneficiary.id);

    for (const referral of beneficiaryReferrals) {
      if (referral.status !== 'closed') {
        tasks.push({
          beneficiaryCode: beneficiary.beneficiaryCode,
          kind: `Referral status: ${referral.status}`,
          date: referral.createdAt.slice(0, 10),
          priority: referral.status === 'escalated' ? 100 : 90,
        });
      }
    }

    for (const pregnancy of beneficiaryPregnancies) {
      if (pregnancy.status === 'active' && pregnancy.riskFlag) {
        tasks.push({
          beneficiaryCode: beneficiary.beneficiaryCode,
          kind: 'Active pregnancy review flag recorded; arrange qualified health-worker review',
          date: pregnancy.edd,
          priority: 95,
        });
      }

      for (const visit of ancVisits.filter((item) => item.pregnancyId === pregnancy.id)) {
        if (visit.status === 'missed' || (visit.status === 'scheduled' && visit.dueDate < today)) {
          tasks.push({
            beneficiaryCode: beneficiary.beneficiaryCode,
            kind: 'Missed or overdue ANC follow-up',
            date: visit.dueDate,
            priority: 80,
          });
        } else if (visit.status === 'scheduled') {
          tasks.push({
            beneficiaryCode: beneficiary.beneficiaryCode,
            kind: 'Scheduled ANC visit',
            date: visit.dueDate,
            priority: 60,
          });
        }
      }
    }

    const childSummaries = beneficiaryChildren.map((child) => {
      const measurements = growthRecords
        .filter((record) => record.childId === child.id)
        .sort((a, b) => a.measuredOn.localeCompare(b.measuredOn));
      const latest = measurements[measurements.length - 1];
      if (latest && latest.flag !== 'normal') {
        tasks.push({
          beneficiaryCode: beneficiary.beneficiaryCode,
          kind: `Growth record marked ${latest.flag}; arrange health-worker review`,
          date: latest.measuredOn,
          priority: latest.flag === 'urgent_review' ? 92 : latest.flag === 'review_required' ? 78 : 55,
        });
      }
      return {
        ageMonths: Math.max(
          0,
          Math.floor((Date.now() - new Date(child.dob).getTime()) / (1000 * 60 * 60 * 24 * 30.4375))
        ),
        measurements: measurements.slice(-3).map((record) => ({
          measuredOn: record.measuredOn,
          weightKg: record.weightKg,
          heightCm: record.heightCm,
          muacCm: record.muacCm,
          recordedFlag: record.flag,
        })),
        immunizationRecords: 'Not tracked in this application',
      };
    });

    return {
      beneficiaryCode: beneficiary.beneficiaryCode,
      category: beneficiary.category,
      pregnancyRecords: beneficiaryPregnancies.map((pregnancy) => ({
        status: pregnancy.status,
        edd: pregnancy.edd,
        gravida: pregnancy.gravida,
        reviewFlagRecorded: pregnancy.riskFlag,
        ancVisits: ancVisits
          .filter((visit) => visit.pregnancyId === pregnancy.id)
          .map((visit) => ({
            dueDate: visit.dueDate,
            visitDate: visit.visitDate,
            status: visit.status,
            hbValue: visit.hbValue,
            bpSystolic: visit.bpSystolic,
            bpDiastolic: visit.bpDiastolic,
            weightKg: visit.weightKg,
            ifaGiven: visit.ifaGiven,
          })),
      })),
      children: childSummaries,
      referrals: beneficiaryReferrals.map((referral) => ({
        status: referral.status,
        source: referral.source,
        createdAt: referral.createdAt,
        closedAt: referral.closedAt,
      })),
    };
  });

  tasks.sort((a, b) => b.priority - a.priority);
  return {
    assignedBeneficiaryCount: beneficiaries.length,
    records: includeFullRecords ? records : [],
    pendingTasks: tasks.slice(0, 20),
    pendingTaskCount: tasks.length,
    immunizationDataNote: 'The application does not store child immunization records or vaccination appointments.',
  };
}

type HealthContext = Awaited<ReturnType<typeof buildHealthContext>>;

function createLocalRecordReply(
  context: HealthContext,
  language: ChatLanguage,
  audience: ChatAudience,
  message: string
): { reply: string; disclaimer: string; escalate: boolean } {
  const lines: string[] = [];

  if (
    audience === 'worker' &&
    context.records.length > 0 &&
    /\b(?:home visit|summary|summari[sz]e)\b|(?:సందర్శన|సారాంశం)/i.test(message)
  ) {
    lines.push(
      language === 'te'
        ? 'ఇంటి సందర్శన సారాంశం — సమీక్ష కోసం మాత్రమే; రికార్డు మార్చబడదు.'
        : 'Home-visit summary draft — review before use; no record is changed.'
    );
  }

  if (context.records.length === 0) {
    if (audience === 'worker' && context.assignedBeneficiaryCount > 0) {
      lines.push(
        language === 'te'
          ? 'ఒక నిర్దిష్ట లబ్ధిదారుని రికార్డు చూడటానికి పై ఎంపికను ఉపయోగించండి.'
          : 'Select an assigned beneficiary above to see a specific record summary.'
      );
    }
    if (context.pendingTasks.length > 0) {
      lines.push(
        language === 'te'
          ? `మీకు కేటాయించిన రికార్డుల్లో ${context.pendingTaskCount} ఫాలో-అప్ పని(లు) ఉన్నాయి:`
          : `Your assigned records contain ${context.pendingTaskCount} follow-up task(s):`
      );
      for (const task of context.pendingTasks) {
        lines.push(`• ${task.beneficiaryCode}: ${task.kind}${task.date ? ` (${task.date})` : ''}`);
      }
      if (context.pendingTaskCount > context.pendingTasks.length) {
        lines.push(
          language === 'te'
            ? 'పెండింగ్ పనుల్లో అత్యధిక ప్రాధాన్యత గల మొదటి 20 పనులు మాత్రమే చూపబడ్డాయి.'
            : 'Showing the 20 highest-priority recorded tasks.'
        );
      }
    } else if (context.assignedBeneficiaryCount === 0) {
      lines.push(
        audience === 'worker'
          ? language === 'te'
            ? 'మీ ఖాతాకు ప్రస్తుతం లబ్ధిదారులు కేటాయించబడలేదు.'
            : 'No beneficiaries are currently assigned to your account.'
          : language === 'te'
            ? 'మీ ఖాతాకు లింక్ చేసిన ఆరోగ్య రికార్డు అందుబాటులో లేదు.'
            : 'No health record is linked to your account in this application.'
      );
    } else {
      lines.push(
        language === 'te'
          ? 'మీకు కేటాయించిన రికార్డుల్లో ప్రస్తుతం పెండింగ్ ఫాలో-అప్ కనిపించలేదు.'
          : 'No pending follow-up is currently recorded for your assigned beneficiaries.'
      );
    }
  }

  for (const record of context.records) {
    lines.push(
      `${record.beneficiaryCode} — ${record.category.replaceAll('_', ' ')}`
    );
    for (const pregnancy of record.pregnancyRecords) {
      lines.push(
        language === 'te'
          ? `గర్భధారణ: స్థితి ${pregnancy.status}; EDD ${pregnancy.edd}; గ్రావిడా ${pregnancy.gravida}; సమీక్ష ఫ్లాగ్ ${pregnancy.reviewFlagRecorded ? 'నమోదైంది' : 'లేదు'}.`
          : `Pregnancy: status ${pregnancy.status}; EDD ${pregnancy.edd}; gravida ${pregnancy.gravida}; review flag recorded: ${pregnancy.reviewFlagRecorded ? 'yes' : 'no'}.`
      );
      for (const visit of pregnancy.ancVisits) {
        const vitals = [
          visit.hbValue !== null ? `Hb ${visit.hbValue}` : null,
          visit.bpSystolic !== null && visit.bpDiastolic !== null
            ? `BP ${visit.bpSystolic}/${visit.bpDiastolic}`
            : null,
          visit.weightKg !== null ? `${visit.weightKg} kg` : null,
        ].filter((value): value is string => value !== null);
        lines.push(
          language === 'te'
            ? `ANC: తేదీ ${visit.dueDate}; స్థితి ${visit.status}; ${visit.ifaGiven ? 'IFA ఇచ్చినట్లు నమోదు' : 'IFA ఇచ్చినట్లు నమోదు లేదు'}${vitals.length ? `; నమోదైన కొలతలు: ${vitals.join(', ')}` : ''}.`
            : `ANC: due ${visit.dueDate}; status ${visit.status}; IFA recorded as ${visit.ifaGiven ? 'given' : 'not given'}${vitals.length ? `; recorded measurements: ${vitals.join(', ')}` : ''}.`
        );
      }
    }

    for (const child of record.children) {
      lines.push(
        language === 'te'
          ? `పిల్లల రికార్డు: వయస్సు సుమారు ${child.ageMonths} నెలలు; టీకా తేదీలు యాప్‌లో ట్రాక్ చేయబడవు.`
          : `Child record: approximately ${child.ageMonths} months old; vaccination dates are not tracked in the app.`
      );
      for (const measurement of child.measurements) {
        lines.push(
          language === 'te'
            ? `ఎదుగుదల ${measurement.measuredOn}: బరువు ${measurement.weightKg} kg, ఎత్తు ${measurement.heightCm} cm${measurement.muacCm !== null ? `, MUAC ${measurement.muacCm} cm` : ''}; రికార్డు ఫ్లాగ్ ${measurement.recordedFlag}.`
            : `Growth ${measurement.measuredOn}: weight ${measurement.weightKg} kg, height ${measurement.heightCm} cm${measurement.muacCm !== null ? `, MUAC ${measurement.muacCm} cm` : ''}; recorded flag ${measurement.recordedFlag}.`
        );
      }
    }

    for (const referral of record.referrals) {
      lines.push(
        language === 'te'
          ? `రిఫరల్: స్థితి ${referral.status}; మూలం ${referral.source}; నమోదు తేదీ ${referral.createdAt.slice(0, 10)}.`
          : `Referral: status ${referral.status}; source ${referral.source}; recorded ${referral.createdAt.slice(0, 10)}.`
      );
    }
  }

  lines.push(
    language === 'te'
      ? 'ఇవి యాప్‌లోని రికార్డు వివరాలు మాత్రమే; ఫ్లాగ్ నిర్ధారణ కాదు. సందేహాలు లేదా అత్యవసర లక్షణాలు ఉంటే ANM/వైద్యుడిని సంప్రదించండి. ఎలాంటి రికార్డు మార్చబడలేదు.'
      : 'These are application record facts only; a flag is not a diagnosis. Consult an ANM/doctor for clinical interpretation or urgent symptoms. No record was changed.'
  );

  return {
    reply: lines.join('\n'),
    disclaimer:
      language === 'te'
        ? 'వ్యక్తిగత రికార్డు సారాంశం మీకు మాత్రమే చూపబడింది; వైద్య నిర్ణయాలను ఆరోగ్య నిపుణుడితో నిర్ధారించండి.'
        : 'This private record summary is shown only to you; verify clinical decisions with a qualified health professional.',
    escalate: false,
  };
}

async function respondWithAi(
  res: Response,
  input: {
    message: string;
    language: ChatLanguage;
    audience: ChatAudience;
    workerType?: 'ASHA' | 'ANM';
  },
  route: string
): Promise<void> {
  try {
    const result = await generateGuardedChatReply(input);
    res.json(result);
  } catch (error) {
    console.error(`[api] ${route} Gemini request failed`, error);
    res.status(503).json({
      error: 'The AI assistant is temporarily unavailable. Please try again shortly.',
    });
  }
}

export async function listWorkerAssistantBeneficiaries(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!isAssistantWorker(req.user)) {
    res.status(403).json({ error: 'This assistant is available only to ASHA Workers and ANM users.' });
    return;
  }

  try {
    await healthRepository.requirePostgresAvailable();
    const assigned = await healthRepository.listBeneficiariesAssignedTo(req.user.id);
    res.json({
      beneficiaries: assigned.map((beneficiary) => ({
        id: beneficiary.id,
        beneficiaryCode: beneficiary.beneficiaryCode,
        category: beneficiary.category,
      })),
    });
  } catch (error) {
    console.error('[api] GET /api/chat/worker/beneficiaries failed', error);
    res.status(500).json({ error: 'Unable to load your assigned beneficiaries.' });
  }
}

export async function handleBeneficiaryChat(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (containsPrivateIdentifier(req.body.message)) {
    res.status(400).json({ error: privateIdentifierMessage(req.body.language) });
    return;
  }

  const safetyReply = getDeterministicSafetyReply({
    message: req.body.message,
    language: req.body.language,
    audience: 'beneficiary',
  });
  if (safetyReply) {
    res.json(safetyReply);
    return;
  }

  try {
    await healthRepository.requirePostgresAvailable();
    const beneficiary = await healthRepository.findBeneficiaryByProfileId(req.user.id);
    const recordContext = beneficiary
      ? await buildHealthContext([beneficiary])
      : await buildHealthContext([]);

    await healthRepository.recordAudit({
      actorId: req.user.id,
      action: 'BENEFICIARY_AI_ASSISTANT_CONTEXT_READ',
      tableName: 'beneficiaries',
      recordId: beneficiary?.id ?? null,
    });

    if (isPersonalHealthQuestion(req.body.message, 'beneficiary', Boolean(beneficiary))) {
      res.json(createLocalRecordReply(
        recordContext,
        req.body.language,
        'beneficiary',
        req.body.message
      ));
      return;
    }

    await respondWithAi(
      res,
      {
        message: req.body.message,
        language: req.body.language,
        audience: 'beneficiary',
      },
      'POST /api/chat/beneficiary'
    );
  } catch (error) {
    console.error('[api] POST /api/chat/beneficiary context failed', error);
    res.status(500).json({ error: 'Unable to load your authorized health information.' });
  }
}

export async function handleWorkerChat(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!isAssistantWorker(req.user)) {
    res.status(403).json({ error: 'This assistant is available only to ASHA Workers and ANM users.' });
    return;
  }
  if (containsPrivateIdentifier(req.body.message)) {
    res.status(400).json({ error: privateIdentifierMessage(req.body.language) });
    return;
  }

  const safetyReply = getDeterministicSafetyReply({
    message: req.body.message,
    language: req.body.language,
    audience: 'worker',
  });
  if (safetyReply) {
    res.json(safetyReply);
    return;
  }

  try {
    await healthRepository.requirePostgresAvailable();
    const assignedBeneficiaries = req.body.beneficiaryId
      ? [await healthRepository.findBeneficiaryById(req.body.beneficiaryId)].filter(
          (beneficiary): beneficiary is BeneficiaryRecord =>
            beneficiary !== null && beneficiary.assignedWorkerId === req.user?.id
        )
      : await healthRepository.listBeneficiariesAssignedTo(req.user.id);

    if (req.body.beneficiaryId && assignedBeneficiaries.length === 0) {
      res.status(404).json({ error: 'That beneficiary is unavailable or is not assigned to you.' });
      return;
    }

    const recordContext = await buildHealthContext(
      assignedBeneficiaries,
      Boolean(req.body.beneficiaryId)
    );
    await healthRepository.recordAudit({
      actorId: req.user.id,
      action: 'WORKER_AI_ASSISTANT_CONTEXT_READ',
      tableName: 'beneficiaries',
      recordId: req.body.beneficiaryId ?? null,
    });

    if (isPersonalHealthQuestion(
      req.body.message,
      'worker',
      Boolean(req.body.beneficiaryId)
    )) {
      res.json(createLocalRecordReply(
        recordContext,
        req.body.language,
        'worker',
        req.body.message
      ));
      return;
    }

    await respondWithAi(
      res,
      {
        message: req.body.message,
        language: req.body.language,
        audience: 'worker',
        workerType: req.user.workerType,
      },
      'POST /api/chat/worker'
    );
  } catch (error) {
    console.error('[api] POST /api/chat/worker context failed', error);
    res.status(500).json({ error: 'Unable to load your authorized work information.' });
  }
}
