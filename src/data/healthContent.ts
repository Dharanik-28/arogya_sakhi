export interface HealthTopicCard {
  id: string;
  module:
    | 'women_health'
    | 'nutrition_anaemia'
    | 'menstrual_health'
    | 'adolescent_support'
    | 'anganwadi_services'
    | 'women_safety';
  titleTe: string;
  titleEn: string;
  summaryTe: string;
  summaryEn: string;
  pointsTe: string[];
  pointsEn: string[];
  actionNoteTe: string;
  actionNoteEn: string;
}

export const HEALTH_TOPICS: HealthTopicCard[] = [
  // Module 1: Women Health Assistance
  {
    id: 'wh-1',
    module: 'women_health',
    titleTe: 'గర్భధారణలో క్రమమైన పరీక్షలు (ANC)',
    titleEn: 'Regular Antenatal Check-Ups (ANC)',
    summaryTe: 'తల్లి మరియు బిడ్డ ఆరోగ్యం కోసం కనీసం 4 ప్రసవ పూర్వ పరీక్షలు సమయానికి చేయించుకోవాలి.',
    summaryEn: 'At least four timely antenatal check-ups help monitor maternal and newborn wellbeing.',
    pointsTe: [
      'మొదటి త్రైమాసికంలోనే అంగన్‌వాడీ లేదా PHC వద్ద పేరు నమోదు చేయండి.',
      'ప్రతి పరీక్షలో బరువు, రక్తపోటు (BP) మరియు హీమోగ్లోబిన్ (Hb) తనిఖీ చేయించుకోండి.',
      'ప్రతి నెల 9న ప్రభుత్వ PHC లో జరిగే PMSMA పరీక్షల గురించి ANM ను అడగండి.',
    ],
    pointsEn: [
      'Register early in the first trimester at your local Anganwadi or PHC.',
      'Track weight, blood pressure (BP), and haemoglobin (Hb) at every visit.',
      'Ask your ANM about scheduled PMSMA specialist antenatal check-up clinics.',
    ],
    actionNoteTe: 'పరీక్ష తేదీ మిస్ అయితే వెంటనే ASHA లేదా ANM ను సంప్రదించండి.',
    actionNoteEn: 'If a scheduled check-up is missed, contact your ASHA or ANM right away.',
  },
  {
    id: 'wh-2',
    module: 'women_health',
    titleTe: 'గర్భధారణలో అత్యవసర హెచ్చరిక సంకేతాలు',
    titleEn: 'Pregnancy Danger Signs Requiring Immediate Care',
    summaryTe: 'ఈ లక్షణాలలో ఏ ఒక్కటి కనిపించినా ఆలస్యం చేయకుండా ప్రభుత్వ ఆసుపత్రికి వెళ్ళండి.',
    summaryEn: 'If any of these warning signs appear, seek urgent medical care at a PHC or hospital immediately.',
    pointsTe: [
      'యోని నుండి రక్తస్రావం లేదా నీరు కారడం.',
      'తీవ్రమైన తలనొప్పి, కళ్ళు మసకబారడం, ముఖం లేదా చేతులు తీవ్రంగా ఉబ్బడం.',
      'తీవ్రమైన కడుపునొప్పి, ఎక్కువ జ్వరం, మూర్ఛ లేదా బిడ్డ కదలికలు తగ్గడం.',
    ],
    pointsEn: [
      'Any vaginal bleeding or leaking of fluid.',
      'Severe headache, blurred vision, or sudden swelling of face and hands.',
      'Severe abdominal pain, high fever, convulsions, or reduced baby movement.',
    ],
    actionNoteTe: 'తక్షణ సహాయం కోసం 108 అంబులెన్స్‌కు కాల్ చేయండి.',
    actionNoteEn: 'Call 108 Ambulance immediately for emergency transport.',
  },

  // Module 4: Nutrition & Anaemia Awareness
  {
    id: 'na-1',
    module: 'nutrition_anaemia',
    titleTe: 'రక్తహీనత నివారణకు స్థానిక పోషకాహారం',
    titleEn: 'Locally Available Iron-Rich Foods for Anaemia Prevention',
    summaryTe: 'ఆంధ్రప్రదేశ్ గ్రామీణ మరియు గిరిజన ప్రాంతాల్లో లభించే పోషక ఆహారాలతో రక్తహీనతను తగ్గించవచ్చు.',
    summaryEn: 'Locally accessible Andhra Pradesh foods help support healthy haemoglobin levels alongside routine care.',
    pointsTe: [
      'ఆకుకూరలు: మునగాకు, తోటకూర, పాలకూర మరియు గోంగూరను వారానికి కనీసం 4 సార్లు తీసుకోండి.',
      'రాగులు (రాగి జావ), సజ్జలు, నువ్వుల ఉండలు, వేరుశనగ-బెల్లం చిక్కీ, గుడ్లు మరియు పప్పులు.',
      'విటమిన్ C ఉన్న నిమ్మరసం, ఉసిరి లేదా జామకాయతో ఇనుము శోషణ మెరుగుపడుతుంది.',
    ],
    pointsEn: [
      'Leafy greens: Drumstick leaves (munagaku), amaranth, spinach, and gongura regularly.',
      'Finger millet (ragi malt), pulses, sesame-jaggery balls, groundnut chikki, and eggs.',
      'Pair iron-rich meals with Vitamin C foods (lemon, amla, guava); avoid tea/coffee immediately with meals.',
    ],
    actionNoteTe: 'IFA మాత్రల సమయం మరియు పరీక్షల కోసం ANM / PHC వైద్యుడిని సంప్రదించండి.',
    actionNoteEn: 'Consult your ANM or PHC doctor for haemoglobin testing and IFA supplementation guidance.',
  },
  {
    id: 'na-2',
    module: 'nutrition_anaemia',
    titleTe: 'బాలింతలు మరియు శిశు పోషణ',
    titleEn: 'Breastfeeding & Complementary Feeding Basics',
    summaryTe: 'మొదటి 6 నెలలు కేవలం తల్లిపాలు మరియు 6 నెలల తర్వాత పోషక అనుబంధ ఆహారం అవసరం.',
    summaryEn: 'Exclusive breastfeeding for the first 6 months followed by timely, nutrient-dense complementary foods.',
    pointsTe: [
      'పుట్టిన గంటలోపే తల్లిపాలు ప్రారంభించండి; మొదటి 6 నెలలు నీరు కూడా అవసరం లేదు.',
      '6 నెలల నుండి మెత్తని అన్నం-పప్పు, రాగి జావ, ఉడికించిన కూరగాయలు మరియు గుడ్డు పచ్చసొన (వైద్య సలహా ప్రకారం) ఇవ్వండి.',
      'ప్రతి నెలా అంగన్‌వాడీ కేంద్రంలో బిడ్డ బరువు మరియు ఎత్తు కొలిపించండి.',
    ],
    pointsEn: [
      'Initiate breastfeeding within 1 hour of birth; exclusive breastfeeding for the first 6 months.',
      'At 6 months, introduce mashed dal-rice, ragi porridge, soft vegetables, and age-appropriate protein.',
      'Track monthly child weight and height at your local Anganwadi Centre.',
    ],
    actionNoteTe: 'బిడ్డ బరువు తగ్గినా లేదా ఆహారం తీసుకోకపోయినా AWW/ANM ను కలవండి.',
    actionNoteEn: 'Visit your AWW or ANM if child weight falters or feeding reduces.',
  },

  // Module 5: Menstrual Health Awareness (Phase 2)
  {
    id: 'mh-1',
    module: 'menstrual_health',
    titleTe: 'సురక్షిత రుతుక్రమ పరిశుభ్రత పద్ధతులు',
    titleEn: 'Safe Menstrual Hygiene Practices',
    summaryTe: 'రుతుక్రమం ఒక సహజమైన శారీరక ప్రక్రియ; సరైన పరిశుభ్రతతో ఇన్ఫెక్షన్లను నివారించవచ్చు.',
    summaryEn: 'Menstruation is a natural biological process; clean hygiene practices prevent discomfort and infections.',
    pointsTe: [
      'ప్రతి 4–6 గంటలకు ఒకసారి శుభ్రమైన శానిటరీ ప్యాడ్ లేదా ఎండలో ఆరబెట్టిన శుభ్రమైన కాటన్ వస్త్రాన్ని మార్చండి.',
      'వాడిన ప్యాడ్లను కాగితంలో చుట్టి సురక్షితంగా డస్ట్‌బిన్‌లో వేయండి; టాయిలెట్లలో వేయకండి.',
      'రుతుక్రమ సమయంలో తగినంత నీరు, వెచ్చని ఆహారం మరియు విశ్రాంతి తీసుకోండి.',
    ],
    pointsEn: [
      'Change clean sanitary pads or sun-dried clean cotton cloths every 4 to 6 hours.',
      'Wrap used disposable pads in paper and place in covered waste bins—never flush.',
      'Stay hydrated, eat iron-rich warm meals, and rest when experiencing cramps.',
    ],
    actionNoteTe: 'అధిక రక్తస్రావం లేదా తీవ్రమైన నొప్పి ఉంటే PHC వైద్యుడిని సంప్రదించండి.',
    actionNoteEn: 'Seek PHC medical advice if bleeding is unusually heavy, irregular, or severely painful.',
  },

  // Module 6: Adolescent Girls Support (Phase 2)
  {
    id: 'ag-1',
    module: 'adolescent_support',
    titleTe: 'కిశోర బాలికల ఆరోగ్యం, విద్య & రక్తహీనత నివారణ',
    titleEn: 'Adolescent Nutrition, Wellbeing & Support Pathways',
    summaryTe: '10–19 ఏళ్ల బాలికలకు సరైన పోషకాహారం, రక్తహీనత నివారణ మరియు సురక్షిత మార్గదర్శనం ముఖ్యం.',
    summaryEn: 'Adolescent girls (ages 10–19) benefit from strong nutrition, anaemia screening, and trusted support.',
    pointsTe: [
      'రోజువారీ ఆహారంలో ఆకుకూరలు, పప్పులు, పాలు/పెరుగు మరియు రాగులు చేర్చండి.',
      'పాఠశాల లేదా అంగన్‌వాడీలో అందించే వారపు IFA మరియు ఆరోగ్య అవగాహన కార్యక్రమాల్లో పాల్గొనండి.',
      'బాల్యవివాహం, వేధింపులు లేదా భద్రతా సమస్యల కోసం 1098 (చైల్డ్‌లైన్) లేదా 181 కు గోప్యంగా కాల్ చేయవచ్చు.',
    ],
    pointsEn: [
      'Include iron-rich greens, lentils, millets, and dairy in daily meals to support growth.',
      'Participate in school or Anganwadi anaemia screening and weekly IFA wellness programmes.',
      'For child protection, safety, or distress, call 1098 (Childline) or 181 (Women Helpline) confidentially.',
    ],
    actionNoteTe: 'కిశోర బాలికల గోప్యతను కాపాడుతూ అధీకృత ANM/కౌన్సెలర్ ద్వారా మాత్రమే రిఫరల్ అందుతుంది.',
    actionNoteEn: 'Confidential referrals are handled exclusively through trained ANM/counsellor channels.',
  },

  // Module 8: Anganwadi Services (Phase 2)
  {
    id: 'aw-1',
    module: 'anganwadi_services',
    titleTe: 'అంగన్‌వాడీ కేంద్రం (AWC) ప్రధాన సేవలు',
    titleEn: 'Core Services at Your Local Anganwadi Centre',
    summaryTe: 'సక్షమ్ అంగన్‌వాడీ మరియు పోషణ్ 2.0 కింద గర్భిణీలు, బాలింతలు మరియు 0–6 ఏళ్ల పిల్లలకు సేవలు.',
    summaryEn: 'Services under Saksham Anganwadi & Poshan 2.0 for mothers and children aged 0–6 years.',
    pointsTe: [
      'అనుబంధ పోషకాహారం (Take-Home Ration / వేడి భోజనం — స్థానిక కేంద్రం నిబంధనల ప్రకారం).',
      'నెలవారీ పిల్లల బరువు, ఎత్తు, MUAC కొలతలు మరియు ఎదుగుదల పర్యవేక్షణ.',
      'టీకాల రోజు (VHND), పోషకాహార కౌన్సెలింగ్ మరియు పూర్వ-ప్రాథమిక విద్య.',
    ],
    pointsEn: [
      'Supplementary nutrition support (confirm local Take-Home Ration / hot meal schedule at your AWC).',
      'Monthly child weight, height, and MUAC growth monitoring.',
      'Village Health & Nutrition Day (VHND) coordination, counselling, and early childhood education.',
    ],
    actionNoteTe: 'డెమో కేంద్రాలు: AWC Paderu Demo Centre 01 (9:00 AM–4:00 PM) · AWC Araku Demo Centre 02.',
    actionNoteEn: 'Synthetic Demo Centres: AWC Paderu Demo Centre 01 (9:00 AM–4:00 PM) · AWC Araku Demo Centre 02.',
  },

  // Module 10: Women Safety Support (MVP — information only)
  {
    id: 'ws-1',
    module: 'women_safety',
    titleTe: 'మహిళా భద్రత & గోప్య సహాయ హెల్ప్‌లైన్లు',
    titleEn: 'Confidential Women Safety Information & Helplines',
    summaryTe: 'మీరు లేదా మీకు తెలిసిన ఎవరైనా అసురక్షితంగా భావిస్తే, 24×7 ఉచిత మరియు గోప్య సహాయం అందుబాటులో ఉంది.',
    summaryEn: 'If you or someone you know feels unsafe, free 24×7 confidential help is available without paperwork.',
    pointsTe: [
      '181 — మహిళా హెల్ప్‌లైన్ (వన్ స్టాప్ సెంటర్, ఆశ్రయం, న్యాయ మరియు వైద్య సహాయం).',
      '112 — జాతీయ అత్యవసర పోలీసు/రక్షణ సహాయం.',
      '1098 — చైల్డ్‌లైన్ (18 ఏళ్ల లోపు బాలికలు మరియు పిల్లల రక్షణ కోసం).',
    ],
    pointsEn: [
      '181 — Women Helpline (One Stop Centre, shelter, counselling, legal and medical support).',
      '112 — National Emergency Response Support System (Police / immediate safety).',
      '1098 — Childline (24×7 protection for adolescent girls and children under 18).',
    ],
    actionNoteTe: 'గమనిక: మహిళా భద్రతా రికార్డులు శిక్షణ పొందిన అధికారులకు మాత్రమే పరిమితం; ఈ పేజీ సమాచారం మరియు హెల్ప్‌లైన్ల కోసం మాత్రమే.',
    actionNoteEn: 'Privacy note: Sensitive safety cases are restricted to designated trained responders; this hub provides confidential guidance and direct helpline numbers.',
  },
];

export const EMERGENCY_HELPLINES = [
  {
    number: '108',
    nameTe: '108 అత్యవసర అంబులెన్స్',
    nameEn: '108 Emergency Ambulance',
    descTe: 'ప్రసవ అత్యవసరం, తీవ్ర రక్తస్రావం, ప్రమాదాల కోసం 24×7 ఉచిత అంబులెన్స్.',
    descEn: '24×7 free emergency ambulance for obstetric danger signs, bleeding, and medical emergencies.',
    priority: 'urgent' as const,
  },
  {
    number: '104',
    nameTe: '104 ఆరోగ్య సహాయ కేంద్రం',
    nameEn: '104 Health Advice Helpline',
    descTe: 'ఆరోగ్య సలహాలు, PHC వివరాలు మరియు ప్రసవ పూర్వ మార్గదర్శనం కోసం.',
    descEn: 'Medical guidance, PHC facility information, and maternal health advice.',
    priority: 'info' as const,
  },
  {
    number: '181',
    nameTe: '181 మహిళా హెల్ప్‌లైన్',
    nameEn: '181 Women Helpline (Mission Shakti)',
    descTe: 'మహిళా భద్రత, గృహ హింస రక్షణ మరియు వన్ స్టాప్ సెంటర్ సహాయం.',
    descEn: 'Confidential 24×7 women protection, counselling, and One Stop Centre referral.',
    priority: 'urgent' as const,
  },
  {
    number: '1098',
    nameTe: '1098 చైల్డ్‌లైన్',
    nameEn: '1098 Childline',
    descTe: 'పిల్లలు మరియు కిశోర బాలికల రక్షణ కోసం 24×7 హెల్ప్‌లైన్.',
    descEn: '24×7 emergency outreach and protection for children and adolescent girls.',
    priority: 'urgent' as const,
  },
  {
    number: '112',
    nameTe: '112 జాతీయ అత్యవసర నంబర్',
    nameEn: '112 National Emergency',
    descTe: 'పోలీసు, అగ్నిమాపక మరియు తక్షణ అత్యవసర స్పందన.',
    descEn: 'Unified emergency response for immediate police and rescue assistance.',
    priority: 'urgent' as const,
  },
];
