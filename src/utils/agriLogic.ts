import type {
  CommunityAlert,
  CommunityPost,
  ConfidenceLevel,
  CropAnalysisResult,
  CropReport,
  DesiCropPlanResult,
  LanguageCode,
  ProgressStatus,
} from '../shared/types';

export interface UncertaintyCheckInput {
  confidence: ConfidenceLevel;
  hasVisualMedia: boolean;
  descriptionLength: number;
  hasSeriousDamageRisk?: boolean;
  needsChemicalCaution?: boolean;
  aiRecommendExpert?: boolean;
  existingUncertaintyReason?: string;
  language: LanguageCode;
}

export interface UncertaintyCheckOutput {
  recommendExpert: boolean;
  uncertaintyReason: string;
}

export function assessUncertaintyAndReferral(
  input: UncertaintyCheckInput
): UncertaintyCheckOutput {
  const reasons: string[] = [];

  if (input.existingUncertaintyReason?.trim()) {
    reasons.push(input.existingUncertaintyReason.trim());
  }

  if (input.confidence === 'low') {
    reasons.push(
      input.language === 'hi'
        ? 'फसल की सटीक पहचान के लिए पर्याप्त स्पष्ट जानकारी उपलब्ध नहीं है।'
        : 'Visual and descriptive evidence is not conclusive enough for high-confidence guidance.'
    );
  }

  if (input.descriptionLength < 12 && !input.hasVisualMedia) {
    reasons.push(
      input.language === 'hi'
        ? 'विवरण बहुत संक्षिप्त है, कृपया थोड़ा और बताएं या पौधे की साफ तस्वीर भेजें।'
        : 'The crop description is very brief; more context or a clear photograph will help.'
    );
  }

  if (input.hasSeriousDamageRisk) {
    reasons.push(
      input.language === 'hi'
        ? 'फसल में गंभीर नुकसान का संकेत है, इसलिए कृषि विशेषज्ञ से जांच कराना सुरक्षित रहेगा।'
        : 'Potential serious crop damage detected; human agricultural expert verification is advised.'
    );
  }

  if (input.needsChemicalCaution) {
    reasons.push(
      input.language === 'hi'
        ? 'किसी भी दवा के छिड़काव से पहले कृषि विशेषज्ञ की सलाह जरूर लें।'
        : 'Verify any chemical or pesticide intervention with an agricultural expert before application.'
    );
  }

  const recommendExpert =
    Boolean(input.aiRecommendExpert) ||
    input.confidence === 'low' ||
    (input.descriptionLength < 12 && !input.hasVisualMedia) ||
    Boolean(input.hasSeriousDamageRisk) ||
    Boolean(input.needsChemicalCaution);

  return {
    recommendExpert,
    uncertaintyReason: reasons.join(' '),
  };
}

export function buildFullSpokenReportScript(
  analysis: CropAnalysisResult,
  language: LanguageCode
): string {
  const parts: string[] = [];

  if (analysis.spokenSummary?.trim()) {
    parts.push(analysis.spokenSummary.trim());
  }

  if (analysis.possibleCauses.length > 0) {
    const causeText = analysis.possibleCauses
      .slice(0, 3)
      .map((c) => `${c.name}: ${c.explanation}`)
      .join(' ');
    parts.push(
      language === 'hi'
        ? `संभावित कारण। ${causeText}`
        : `Possible causes. ${causeText}`
    );
  }

  if (analysis.practicalNextSteps.length > 0) {
    const stepsText = analysis.practicalNextSteps.join(' ');
    parts.push(
      language === 'hi'
        ? `अब क्या करें। ${stepsText}`
        : `Practical next steps. ${stepsText}`
    );
  }

  if (analysis.preventiveMeasures.length > 0) {
    const prevText = analysis.preventiveMeasures.join(' ');
    parts.push(
      language === 'hi'
        ? `बचाव के उपाय। ${prevText}`
        : `Preventive measures. ${prevText}`
    );
  }

  if (analysis.safetyPrecautions.length > 0) {
    const safetyText = analysis.safetyPrecautions.join(' ');
    parts.push(
      language === 'hi'
        ? `सुरक्षा सावधानी। ${safetyText}`
        : `Safety precautions. ${safetyText}`
    );
  }

  if (analysis.followUpQuestions.length > 0) {
    const qText = analysis.followUpQuestions.join(' ');
    parts.push(
      language === 'hi'
        ? `बेहतर सलाह के लिए एक बात बताएं। ${qText}`
        : `To guide you better, please tell me. ${qText}`
    );
  }

  if (analysis.recommendExpert && analysis.uncertaintyReason) {
    parts.push(analysis.uncertaintyReason);
  }

  return parts.join(' ').trim();
}

export interface TimelineGuardInput {
  hasPreviousImage: boolean;
  hasCurrentMedia: boolean;
  rawStatus: ProgressStatus;
  noteLength: number;
}

export function evaluateTimelineProgressGuard(
  input: TimelineGuardInput
): ProgressStatus {
  if (!input.hasCurrentMedia) {
    return 'unable_to_determine';
  }
  if (
    !input.hasPreviousImage &&
    (input.rawStatus === 'improving' || input.rawStatus === 'worsening')
  ) {
    return 'unable_to_determine';
  }
  if (input.noteLength < 3 && !input.hasPreviousImage) {
    return 'unable_to_determine';
  }
  return input.rawStatus;
}

export function detectCommunityAlertClusters(
  posts: CommunityPost[],
  threshold = 2
): CommunityAlert[] {
  const buckets = new Map<string, CommunityPost[]>();

  for (const post of posts) {
    const key = `${post.district.trim().toLowerCase()}__${post.cropName.trim().toLowerCase()}`;
    const list = buckets.get(key) ?? [];
    list.push(post);
    buckets.set(key, list);
  }

  const alerts: CommunityAlert[] = [];

  for (const [, group] of buckets.entries()) {
    const totalObservations = group.reduce(
      (sum, item) => sum + Math.max(1, item.similarReportsCount + 1),
      0
    );

    if (group.length >= threshold || totalObservations >= threshold + 1) {
      const latest = group[0];
      const symptomsList = Array.from(
        new Set(group.flatMap((p) => p.symptoms).filter(Boolean))
      ).slice(0, 3);

      const symptomSummary =
        symptomsList.length > 0 ? symptomsList.join(', ') : latest.title;

      alerts.push({
        id: `alert-${latest.district.toLowerCase().replace(/\s+/g, '-')}-${latest.cropName
          .toLowerCase()
          .replace(/\s+/g, '-')}`,
        district: latest.district,
        state: latest.state,
        cropName: latest.cropName,
        symptomCluster: symptomSummary,
        reportCount: totalObservations,
        createdAt: latest.createdAt,
        advisoryTextHi: `${latest.district} क्षेत्र के कई किसानों ने हाल ही में ${latest.cropName} की फसल में मिलते-जुलते लक्षण (${symptomSummary}) देखे हैं। कृपया अपने खेत की जांच करें और जरूरत हो तो विशेषज्ञ से पूछें।`,
        advisoryTextEn: `Farmers in ${latest.district} have recently reported similar symptoms in ${latest.cropName} crops (${symptomSummary}). Check your crops for similar signs and report any observations.`,
        disclaimerHi:
          'यह केवल किसानों की साझा जानकारी है, किसी बीमारी की पक्की पुष्टि नहीं।',
        disclaimerEn:
          'This is an observational community notice based on farmer reports, not a confirmed disease outbreak.',
      });
    }
  }

  return alerts;
}

export function buildWhatsAppShareText(
  report: Pick<
    CropReport,
    'id' | 'cropName' | 'district' | 'description' | 'preliminaryAssessment'
  >,
  lang: LanguageCode,
  anonymous = false
): string {
  const locationLabel = anonymous ? 'Local Farming Area' : report.district;
  const cause = report.preliminaryAssessment.possibleCauses[0]?.name ?? 'Under review';

  if (lang === 'hi') {
    return [
      `🌾 कृषिवाणी फसल रिपोर्ट (${report.cropName})`,
      `📍 क्षेत्र: ${anonymous ? 'साझा किसान क्षेत्र' : report.district}`,
      `📝 लक्षण: ${report.description.slice(0, 140)}`,
      `🔍 संभावित कारण (प्रारंभिक): ${cause}`,
      `⚠️ यह प्रारंभिक AI अवलोकन है। कृपया अपने खेत की भी जांच करें और कृषि विशेषज्ञ से सलाह लें।`,
    ].join('\n');
  }

  return [
    `🌾 KrishiVaani Crop Observation (${report.cropName})`,
    `📍 Area: ${locationLabel}`,
    `📝 Observation: ${report.description.slice(0, 140)}`,
    `🔍 Possible Cause (Preliminary): ${cause}`,
    `⚠️ Preliminary AI observation only — please inspect your crop and consult an agricultural expert.`,
  ].join('\n');
}

export function sanitizeAnalysisResult(
  raw: Partial<CropAnalysisResult>,
  hasVisualMedia: boolean,
  descriptionLength: number,
  language: LanguageCode
): CropAnalysisResult {
  const confidence: ConfidenceLevel =
    raw.confidence === 'high' || raw.confidence === 'moderate' || raw.confidence === 'low'
      ? raw.confidence
      : hasVisualMedia
      ? 'moderate'
      : 'moderate';

  const uncertainty = assessUncertaintyAndReferral({
    confidence,
    hasVisualMedia,
    descriptionLength,
    hasSeriousDamageRisk: raw.hasSeriousDamageRisk,
    needsChemicalCaution: raw.needsChemicalCaution,
    aiRecommendExpert: raw.recommendExpert,
    existingUncertaintyReason: raw.uncertaintyReason,
    language,
  });

  return {
    cropIdentified:
      raw.cropIdentified?.trim() ||
      (language === 'hi' ? 'फसल सलाह' : 'Crop Guidance'),
    confidence,
    recommendExpert: uncertainty.recommendExpert,
    uncertaintyReason: uncertainty.uncertaintyReason || undefined,
    symptomsObserved: Array.isArray(raw.symptomsObserved)
      ? raw.symptomsObserved.filter(Boolean)
      : [],
    possibleCauses: Array.isArray(raw.possibleCauses) ? raw.possibleCauses : [],
    followUpQuestions: Array.isArray(raw.followUpQuestions)
      ? raw.followUpQuestions.filter(Boolean)
      : [],
    preventiveMeasures: Array.isArray(raw.preventiveMeasures)
      ? raw.preventiveMeasures.filter(Boolean)
      : [],
    practicalNextSteps: Array.isArray(raw.practicalNextSteps)
      ? raw.practicalNextSteps.filter(Boolean)
      : [],
    safetyPrecautions:
      Array.isArray(raw.safetyPrecautions) && raw.safetyPrecautions.length > 0
        ? raw.safetyPrecautions.filter(Boolean)
        : [
            language === 'hi'
              ? 'कृषि विशेषज्ञ या नजदीकी कृषि विज्ञान केंद्र (KVK) की सलाह के बिना किसी रासायनिक कीटनाशक का छिड़काव न करें।'
              : 'Do not apply chemical pesticides without consulting an agricultural expert or nearby Krishi Vigyan Kendra (KVK).',
          ],
    credibleSourceNote:
      raw.credibleSourceNote?.trim() ||
      (language === 'hi'
        ? 'प्रारंभिक AI अवलोकन — खेत की स्थिति के अनुसार स्थानीय कृषि विशेषज्ञ या KVK से पुष्टि करें।'
        : 'Preliminary AI observation aligned with general agricultural principles; verify with a local expert or KVK.'),
    spokenSummary:
      raw.spokenSummary?.trim() ||
      (language === 'hi'
        ? 'यह एक प्रारंभिक जानकारी है। कृपया नीचे बताए गए आसान कदम देखें और जरूरत होने पर कृषि विशेषज्ञ से जुड़ें।'
        : 'This is a preliminary observation. Please review the next steps and connect with an agricultural expert if needed.'),
    hasSeriousDamageRisk: Boolean(raw.hasSeriousDamageRisk),
    needsChemicalCaution: Boolean(raw.needsChemicalCaution),
  };
}

export function sanitizeDesiCropPlan(
  raw: Partial<DesiCropPlanResult>,
  language: LanguageCode
): DesiCropPlanResult {
  const isHi = language === 'hi';
  return {
    planTitle:
      raw.planTitle?.trim() ||
      (isHi
        ? 'नए किसान के लिए 100% देसी व बिना केमिकल खेती गाइड'
        : '100% Desi Chemical-Free New Crop Guide'),
    spokenSummary:
      raw.spokenSummary?.trim() ||
      (isHi
        ? 'बिना किसी रासायनिक खाद या जहरीली दवा के, सड़ी गोबर खाद, बीजामृत और जीवामृत की मदद से आप बहुत बढ़िया उपज और अच्छा मुनाफा पा सकते हैं।'
        : 'You can grow a healthy, high-yield, profitable crop completely chemical-free using aged cow dung manure, Beejamrut, Jeevamrut, and Neem-based natural sprays.'),
    recommendedCrops:
      Array.isArray(raw.recommendedCrops) && raw.recommendedCrops.length > 0
        ? raw.recommendedCrops.filter((c) => c && c.name)
        : [
            {
              name: isHi ? 'सब्जियां या दलहन (मौसम अनुसार)' : 'Seasonal Vegetables or Pulses',
              whyBest: isHi
                ? 'कम लागत, देसी खाद में बढ़िया बढ़वार और बाजार में जल्दी बिक्री।'
                : 'Low input cost, thrives in organic manure, quick market return.',
              seasonAndDuration: isHi ? '60 से 110 दिन' : '60 to 110 days',
              profitPotential: isHi
                ? 'जैविक उत्पाद होने से मंडी व सीधे ग्राहकों से बेहतर दाम।'
                : 'Strong local market demand and better margins for chemical-free produce.',
            },
          ],
    seedAndInputSources:
      Array.isArray(raw.seedAndInputSources) && raw.seedAndInputSources.length > 0
        ? raw.seedAndInputSources.filter(Boolean)
        : [
            isHi
              ? 'नजदीकी कृषि विज्ञान केंद्र (KVK) या सरकारी बीज भंडार से प्रमाणित/देसी बीज लें।'
              : 'Collect certified or heirloom desi seeds from your nearest Krishi Vigyan Kendra (KVK) or government seed center.',
          ],
    stepByStepDesiGuide:
      Array.isArray(raw.stepByStepDesiGuide) && raw.stepByStepDesiGuide.length > 0
        ? raw.stepByStepDesiGuide.filter((s) => s && s.stage && s.instructions)
        : [],
    desiFormulations:
      Array.isArray(raw.desiFormulations) && raw.desiFormulations.length > 0
        ? raw.desiFormulations.filter((f) => f && f.name)
        : [
            {
              name: isHi ? 'जीवामृत (मिट्टी व पौधे की ताकत)' : 'Jeevamrut (Desi Soil Booster)',
              ingredients: isHi
                ? '200 लीटर पानी, 10 किलो देसी गाय का ताजा गोबर, 5-10 लीटर गोमूत्र, 2 किलो गुड़, 2 किलो बेसन और मुट्ठी भर मेड़ की मिट्टी।'
                : '200L water, 10 kg fresh desi cow dung, 5-10L cow urine, 2 kg jaggery, 2 kg gram flour, handful of native bund soil.',
              howToMakeAndUse: isHi
                ? 'छाया में ढककर 48 घंटे सड़ाएं, सुबह-शाम लकड़ी से चलाएं और सिंचाई के पानी के साथ हर 15 दिन में खेत में दें।'
                : 'Ferment in shade for 48 hours, stir twice daily, and apply with irrigation water every 15 days.',
            },
          ],
    yieldAndProfitTips:
      Array.isArray(raw.yieldAndProfitTips) && raw.yieldAndProfitTips.length > 0
        ? raw.yieldAndProfitTips.filter(Boolean)
        : [
            isHi
              ? 'फसल के साथ गेंदा या दलहन की सह-फसल लगाएं — कीट कम लगेंगे और अतिरिक्त कमाई भी होगी।'
              : 'Intercrop marigold or pulses alongside main crops to repel pests naturally and earn extra income.',
          ],
    followUpQuestions: Array.isArray(raw.followUpQuestions)
      ? raw.followUpQuestions.filter(Boolean)
      : [],
  };
}

export function buildFullDesiGuideScript(
  plan: DesiCropPlanResult,
  language: LanguageCode
): string {
  const isHi = language === 'hi';
  const parts: string[] = [];

  if (plan.spokenSummary?.trim()) {
    parts.push(plan.spokenSummary.trim());
  }

  if (plan.recommendedCrops.length > 0) {
    const cropsText = plan.recommendedCrops
      .slice(0, 2)
      .map((c) => `${c.name}: ${c.whyBest} ${c.profitPotential}`)
      .join(' ');
    parts.push(isHi ? `कौन सी फसल उगाएं। ${cropsText}` : `Best crops to grow. ${cropsText}`);
  }

  if (plan.seedAndInputSources.length > 0) {
    parts.push(
      isHi
        ? `बीज और सामान कहाँ से लाएं। ${plan.seedAndInputSources.slice(0, 3).join(' ')}`
        : `Where to get seeds and desi inputs. ${plan.seedAndInputSources.slice(0, 3).join(' ')}`
    );
  }

  if (plan.stepByStepDesiGuide.length > 0) {
    const stagesText = plan.stepByStepDesiGuide
      .slice(0, 5)
      .map((s) => `${s.stage} (${s.timing}): ${s.instructions}`)
      .join(' ');
    parts.push(
      isHi ? `पूरी देसी खेती का तरीका। ${stagesText}` : `Step by step desi farming method. ${stagesText}`
    );
  }

  if (plan.desiFormulations.length > 0) {
    const recText = plan.desiFormulations
      .slice(0, 2)
      .map((f) => `${f.name}: ${f.ingredients}। ${f.howToMakeAndUse}`)
      .join(' ');
    parts.push(
      isHi ? `देसी खाद और देसी कीटनाशक बनाने की विधि। ${recText}` : `Desi organic preparations. ${recText}`
    );
  }

  if (plan.yieldAndProfitTips.length > 0) {
    parts.push(
      isHi
        ? `ज्यादा उपज और बढ़िया फायदे के उपाय। ${plan.yieldAndProfitTips.slice(0, 3).join(' ')}`
        : `Yield and profit tips. ${plan.yieldAndProfitTips.slice(0, 3).join(' ')}`
    );
  }

  return parts.join(' ').trim();
}

export function extractMimeAndBase64(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;,]+)(?:;[^;]+)*?;base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1].trim(), data: match[2].trim() };
}
