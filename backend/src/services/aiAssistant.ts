import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { env } from '../config/env.ts';
import { healthRepository } from '../repositories/healthRepository.ts';

/**
 * Guardrailed Telugu/English AI Information Assistant (Section 15).
 * Contract:
 *   Request:  { message: string, language: 'te' | 'en' }
 *   Response: { reply: string, disclaimer: string, escalate: boolean }
 *
 * Strictly enforces:
 * - No clinical diagnosis or interpreting risk flags as diagnoses
 * - No prescribing medicines, dosages, or treatments
 * - No final government scheme eligibility decisions
 * - Grounded in verified database scheme rows with source + last_verified_on
 * - Immediate escalation guidance for pregnancy/maternal/child danger signs
 */

const DISCLAIMERS = {
  te: 'సమాచారం మాత్రమే: ఆరోగ్య సఖి AI సాధారణ ఆరోగ్య అవగాహన మరియు ధృవీకరించబడిన పథక సమాచారాన్ని మాత్రమే అందిస్తుంది. ఇది రోగ నిర్ధారణ చేయదు, మందులు సూచించదు మరియు వైద్యుడు, ANM లేదా ASHA కార్యకర్తకు ప్రత్యామ్నాయం కాదు.',
  en: 'Information only: Arogya Sakhi AI provides general health education and verified scheme information only. It does not diagnose conditions, prescribe medicines, decide official scheme eligibility, or replace a doctor, ANM, or ASHA worker.',
};

const WORKER_DISCLAIMERS = {
  te: 'AI సహాయకురాలు సాధారణ మార్గదర్శకత్వం మాత్రమే ఇస్తుంది. ఇది రోగ నిర్ధారణ చేయదు, మందులు సూచించదు లేదా రికార్డులను సృష్టించదు/మార్చదు. నిర్ణయాలు అర్హత కలిగిన ఆరోగ్య నిపుణుడితో నిర్ధారించండి.',
  en: 'Guidance only: this assistant does not diagnose, prescribe, or create/update health records. Verify clinical decisions with a qualified health professional.',
};

const DANGER_SIGN_PATTERNS = [
  /heavy bleed/i,
  /bleeding/i,
  /రక్తస్రావం/i,
  /fits|seizure|convulsion/i,
  /మూర్ఛ/i,
  /unconscious|faint/i,
  /స్పృహ/i,
  /severe headache|blurred vision/i,
  /తీవ్ర తలనొప్పి|కళ్ళు మసక/i,
  /chest pain|difficulty breathing|breathless/i,
  /శ్వాస/i,
  /baby not moving|no fetal movement/i,
  /కదలికలు లేవు/i,
  /high fever|severe abdominal pain/i,
  /తీవ్ర జ్వరం|తీవ్ర కడుపునొప్పి/i,
  /domestic violence|abuse|unsafe|assault|danger/i,
  /హింస|భద్రత/i,
];

const PROHIBITED_CLINICAL_PATTERNS = [
  /diagnos/i,
  /prescrib/i,
  /which medicine|what tablet|dosage|mg should i take|antibiotic/i,
  /మందులు చెప్పు|మాత్రలు చెప్పు|డోసేజ్|వ్యాధి నిర్ధారణ/i,
];

function detectDangerSigns(message: string): boolean {
  return DANGER_SIGN_PATTERNS.some((pattern) => pattern.test(message));
}

function detectDiagnosisOrPrescriptionRequest(message: string): boolean {
  return PROHIBITED_CLINICAL_PATTERNS.some((pattern) => pattern.test(message));
}

export async function generateGuardedChatReply(input: {
  message: string;
  language: 'te' | 'en';
  audience: 'beneficiary' | 'worker';
  workerType?: 'ASHA' | 'ANM';
}): Promise<{ reply: string; disclaimer: string; escalate: boolean }> {
  const { message, language, audience, workerType } = input;
  const disclaimer = audience === 'worker' ? WORKER_DISCLAIMERS[language] : DISCLAIMERS[language];
  const safetyReply = getDeterministicSafetyReply({ message, language, audience });
  if (safetyReply) return safetyReply;

  const verifiedSchemes = await healthRepository.listSchemes();
  const schemeContext = verifiedSchemes
    .map(
      (s) =>
        `- ${s.nameEn} (${s.nameTe}) | Category: ${s.category} | Summary: ${s.summaryEn} | Eligibility note: ${s.eligibilityNotes} | Documents: ${s.documentsNeeded.join(', ')} | Official source: ${s.officialSourceUrl} | Last verified: ${s.lastVerifiedOn}`
    )
    .join('\n');

  if (!env.geminiApiKey) {
    throw new Error('Server-side GEMINI_API_KEY is not configured in environment variables.');
  }

  const ai = new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const audienceInstruction =
    audience === 'worker'
      ? `You are assisting an authenticated ${workerType ?? 'health'} worker. Provide general guidance on ANC procedures, nutrition/IFA awareness, immunization follow-up, child growth monitoring, and referral workflow. The assistant does not access health records; direct record-specific requests to the private in-app summary. Never claim to have saved, sent, scheduled, or changed anything.`
      : 'You are assisting a beneficiary. Use simple, respectful language for general pregnancy care, ANC, nutrition, IFA awareness, child growth monitoring, and verified schemes. Direct account-specific questions to the private in-app summary.';

  const systemInstruction = `You are Arogya Sakhi, a responsible, non-diagnostic Telugu/English public health information assistant for women, mothers, adolescent girls, families, and authorized frontline health workers in rural and tribal Andhra Pradesh.

STRICT SAFETY RULES:
1. ${audienceInstruction}
2. Respond in clear ${language === 'te' ? 'Telugu (తెలుగు)' : 'English'} suitable for mobile reading, using short sentences or bullets.
3. NEVER diagnose, interpret a recorded flag as a diagnosis, prescribe or change medicine/dosage, or replace a doctor, ANM, or ASHA worker.
4. Do not invent personal facts, appointment dates, vaccine dates, medical findings, completed actions, scheme benefits, rupee amounts, or eligibility decisions. You do not have access to individual records; direct account-specific questions to the private in-app summary. For vaccination timing, refer users to their MCP/immunization card or a qualified health worker.
5. You do not receive private health-record context. Never claim to know or infer personal record facts; direct account-specific questions to the in-app record summary.
6. Do NOT request or repeat personal identifiers such as full name, Aadhaar, phone number, or UUID.
7. For urgent maternal or child danger signs, clearly advise immediate medical attention and contacting 108 / 104 / ANM / PHC. Do not delay emergency care for more chat.
8. Never create or modify health records. Ask the user to use the appropriate application workflow and require their explicit confirmation before any external action; this assistant cannot perform that action.
9. Keep medical guidance educational and non-prescriptive. For child vaccinations, do not provide an exact due date unless that date exists in the authorized context.

VERIFIED SCHEME REGISTER (GROUND TRUTH):
${schemeContext}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: message,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const replyText = response.text?.trim();
  if (!replyText) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    reply: replyText,
    disclaimer,
    escalate: false,
  };
}

export function getDeterministicSafetyReply(input: {
  message: string;
  language: 'te' | 'en';
  audience: 'beneficiary' | 'worker';
}): { reply: string; disclaimer: string; escalate: boolean } | null {
  const { message, language, audience } = input;
  const disclaimer = audience === 'worker' ? WORKER_DISCLAIMERS[language] : DISCLAIMERS[language];

  if (detectDangerSigns(message)) {
    const reply =
      language === 'te'
        ? 'మీరు పేర్కొన్న లక్షణాలు అత్యవసర హెచ్చరిక సంకేతాలు కావచ్చు. దయచేసి ఆలస్యం చేయకుండా వెంటనే సమీపంలోని ప్రభుత్వ ఆసుపత్రి / PHC కి వెళ్ళండి లేదా 108 (అంబులెన్స్), 104 (ఆరోగ్య సహాయం), మహిళా భద్రత కోసం 181 / 112 కు కాల్ చేయండి. మీ ASHA లేదా ANM కార్యకర్తను వెంటనే సంప్రదించండి.'
        : 'The symptoms or situation you described may require urgent attention. Please do not wait: contact 108 (Ambulance), 104 (Health Helpline), or 181 / 112 (Women Safety / Emergency) immediately, and reach your nearest Government PHC/hospital or your ANM/ASHA worker right away.';
    return { reply, disclaimer, escalate: true };
  }

  if (detectDiagnosisOrPrescriptionRequest(message)) {
    const reply =
      language === 'te'
        ? 'క్షమించండి, నేను వ్యాధి నిర్ధారణ చేయలేను లేదా మందులు, మాత్రలు మరియు డోసేజ్ సూచించలేను. సురక్షిత వైద్య సలహా కోసం దయచేసి మీ ANM, ASHA కార్యకర్త లేదా సమీపంలోని ప్రభుత్వ PHC వైద్యుడిని సంప్రదించండి. మీకు పోషకాహారం, రక్తహీనత నివారణ అవగాహన లేదా ప్రభుత్వ పథకాల డాక్యుమెంట్ చెక్‌లిస్ట్ గురించి సాధారణ సమాచారం కావాలంటే నేను సహాయం చేయగలను.'
        : 'I cannot diagnose medical conditions, interpret clinical flags as a diagnosis, or prescribe medicines or dosages. Please consult a qualified doctor at your nearest PHC or speak with your ANM / ASHA worker for medical advice. I can help with general nutrition awareness, danger-sign education, or verified government scheme document checklists.';
    return { reply, disclaimer, escalate: false };
  }

  return null;
}
