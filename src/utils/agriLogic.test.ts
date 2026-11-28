import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessUncertaintyAndReferral,
  buildFullDesiGuideScript,
  buildFullSpokenReportScript,
  buildWhatsAppShareText,
  detectCommunityAlertClusters,
  evaluateTimelineProgressGuard,
  extractMimeAndBase64,
  sanitizeAnalysisResult,
  sanitizeDesiCropPlan,
} from './agriLogic';
import type { CommunityPost } from '../shared/types';

test('assessUncertaintyAndReferral recommends expert when confidence is low, brief without media, or risky', () => {
  const briefNoMedia = assessUncertaintyAndReferral({
    confidence: 'moderate',
    hasVisualMedia: false,
    descriptionLength: 6,
    language: 'hi',
  });
  assert.equal(briefNoMedia.recommendExpert, true);
  assert.ok(briefNoMedia.uncertaintyReason.length > 0);

  const serious = assessUncertaintyAndReferral({
    confidence: 'high',
    hasVisualMedia: true,
    descriptionLength: 80,
    hasSeriousDamageRisk: true,
    language: 'en',
  });
  assert.equal(serious.recommendExpert, true);
});

test('assessUncertaintyAndReferral allows direct helpful voice answers when description is detailed and low-risk', () => {
  const clearQuestion = assessUncertaintyAndReferral({
    confidence: 'moderate',
    hasVisualMedia: false,
    descriptionLength: 55,
    hasSeriousDamageRisk: false,
    needsChemicalCaution: false,
    aiRecommendExpert: false,
    language: 'hi',
  });
  assert.equal(clearQuestion.recommendExpert, false);
});

test('buildFullSpokenReportScript compiles full answer including causes, steps, safety, and questions', () => {
  const script = buildFullSpokenReportScript(
    {
      cropIdentified: 'धान',
      confidence: 'moderate',
      recommendExpert: false,
      symptomsObserved: ['भूरे दाग'],
      possibleCauses: [
        {
          name: 'भूरा धब्बा',
          likelihood: 'possible',
          category: 'disease',
          explanation: 'अधिक नमी से हो सकता है।',
        },
      ],
      followUpQuestions: ['क्या खेत में पानी रुका है?'],
      preventiveMeasures: ['मेड़ साफ रखें।'],
      practicalNextSteps: ['फालतू पानी निकालें।'],
      safetyPrecautions: ['बिना सलाह दवा न डालें।'],
      credibleSourceNote: 'KVK',
      spokenSummary: 'आपकी धान की फसल में भूरा धब्बा हो सकता है।',
    },
    'hi'
  );
  assert.ok(script.includes('संभावित कारण'));
  assert.ok(script.includes('अब क्या करें'));
  assert.ok(script.includes('बचाव के उपाय'));
  assert.ok(script.includes('सुरक्षा सावधानी'));
  assert.ok(script.includes('क्या खेत में पानी रुका है?'));
});

test('evaluateTimelineProgressGuard blocks unverified recovery or deterioration claims', () => {
  assert.equal(
    evaluateTimelineProgressGuard({
      hasPreviousImage: true,
      hasCurrentMedia: false,
      rawStatus: 'improving',
      noteLength: 20,
    }),
    'unable_to_determine'
  );

  assert.equal(
    evaluateTimelineProgressGuard({
      hasPreviousImage: false,
      hasCurrentMedia: true,
      rawStatus: 'worsening',
      noteLength: 20,
    }),
    'unable_to_determine'
  );

  assert.equal(
    evaluateTimelineProgressGuard({
      hasPreviousImage: true,
      hasCurrentMedia: true,
      rawStatus: 'improving',
      noteLength: 25,
    }),
    'improving'
  );
});

test('detectCommunityAlertClusters creates non-alarmist observational alerts when threshold is met', () => {
  const samplePosts: CommunityPost[] = [
    {
      id: 'p1',
      authorName: 'Sunita',
      isAnonymous: false,
      district: 'Karnal',
      state: 'Haryana',
      cropName: 'Wheat',
      shareAudience: 'community',
      title: 'Yellow stripes on wheat',
      summary: 'Yellow rust-like stripes observed',
      symptoms: ['Yellow stripes on leaves'],
      createdAt: '2026-11-20T09:00:00Z',
      similarReportsCount: 2,
      similarReporters: ['Harpreet', 'Mohan'],
      replies: [],
    },
    {
      id: 'p2',
      authorName: 'Baldev',
      isAnonymous: true,
      district: 'Karnal',
      state: 'Haryana',
      cropName: 'Wheat',
      shareAudience: 'anonymous',
      title: 'Orange dust on wheat leaves',
      summary: 'Similar spots spreading on edges',
      symptoms: ['Orange powder on leaf'],
      createdAt: '2026-11-21T08:00:00Z',
      similarReportsCount: 1,
      similarReporters: ['Raju'],
      replies: [],
    },
  ];

  const alerts = detectCommunityAlertClusters(samplePosts, 2);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].district, 'Karnal');
  assert.equal(alerts[0].cropName, 'Wheat');
  assert.ok(alerts[0].disclaimerEn.includes('not a confirmed disease outbreak'));
});

test('buildWhatsAppShareText respects anonymity and includes disclaimer', () => {
  const text = buildWhatsAppShareText(
    {
      id: 'r1',
      cropName: 'Paddy',
      district: 'Varanasi',
      description: 'Brown spots on leaves',
      preliminaryAssessment: {
        cropIdentified: 'Paddy',
        confidence: 'moderate',
        recommendExpert: true,
        symptomsObserved: [],
        possibleCauses: [
          {
            name: 'Possible Brown Spot',
            likelihood: 'possible',
            category: 'disease',
            explanation: 'Fungal leaf spots',
          },
        ],
        followUpQuestions: [],
        preventiveMeasures: [],
        practicalNextSteps: [],
        safetyPrecautions: [],
        credibleSourceNote: 'ICAR',
        spokenSummary: 'Check field',
      },
    },
    'en',
    true
  );
  assert.ok(!text.includes('Varanasi'));
  assert.ok(text.includes('Preliminary AI observation only'));
});

test('sanitizeAnalysisResult fills safe defaults and preserves mime parsing', () => {
  const sanitized = sanitizeAnalysisResult(
    { cropIdentified: 'Rice', confidence: 'high' },
    false,
    8,
    'hi'
  );
  assert.equal(sanitized.recommendExpert, true);
  assert.ok(sanitized.safetyPrecautions.length > 0);

  const parsed = extractMimeAndBase64('data:image/jpeg;base64,AQID');
  assert.deepEqual(parsed, { mimeType: 'image/jpeg', data: 'AQID' });
  const codecParsed = extractMimeAndBase64('data:video/webm;codecs=vp8,opus;base64,GkXf');
  assert.deepEqual(codecParsed, { mimeType: 'video/webm', data: 'GkXf' });
  assert.equal(extractMimeAndBase64('invalid'), null);
});

test('sanitizeDesiCropPlan and buildFullDesiGuideScript provide 100% chemical-free desi guidance', () => {
  const plan = sanitizeDesiCropPlan(
    {
      planTitle: 'रबी में देसी सरसों व चना खेती',
      spokenSummary: 'नए किसान बिना केमिकल के सरसों और चना उगाकर अच्छा मुनाफा कमा सकते हैं।',
      recommendedCrops: [
        {
          name: 'देसी सरसों',
          whyBest: 'कम पानी और गोबर खाद में बढ़िया उपज।',
          seasonAndDuration: 'रबी · 110 दिन',
          profitPotential: 'शुद्ध कच्ची घानी तेल से ऊंचा दाम।',
        },
      ],
      seedAndInputSources: ['नजदीकी कृषि विज्ञान केंद्र (KVK) से प्रमाणित देसी बीज लें।'],
      stepByStepDesiGuide: [
        {
          stage: '1. खेत तैयारी',
          timing: 'बुवाई से 15 दिन पहले',
          instructions: 'प्रति एकड़ 4 ट्रॉली सड़ी गोबर खाद मिलाकर गहरी जुताई करें।',
        },
      ],
      desiFormulations: [
        {
          name: 'बीजामृत',
          ingredients: 'गोबर, गोमूत्र, चूना, पानी',
          howToMakeAndUse: 'बुवाई से पहले बीज को बीजामृत से उपचारित करें।',
        },
      ],
      yieldAndProfitTips: ['मेड़ पर गेंदा लगाएं और मंडी भाव देखकर बेचें।'],
    },
    'hi'
  );

  assert.equal(plan.recommendedCrops[0].name, 'देसी सरसों');
  assert.ok(plan.desiFormulations.length > 0);
  const script = buildFullDesiGuideScript(plan, 'hi');
  assert.ok(script.includes('कौन सी फसल उगाएं'));
  assert.ok(script.includes('बीज और सामान कहाँ से लाएं'));
  assert.ok(script.includes('पूरी देसी खेती का तरीका'));
  assert.ok(script.includes('देसी खाद और देसी कीटनाशक बनाने की विधि'));
  assert.ok(script.includes('ज्यादा उपज और बढ़िया फायदे के उपाय'));
});

test('multi-crop query separates wheat yellowing diagnosis and pea cultivation without premature remedies', () => {
  const sanitized = sanitizeAnalysisResult(
    {
      cropIdentified: 'गेहूं (Wheat) एवं मटर (Peas)',
      confidence: 'low',
      recommendExpert: true,
      uncertaintyReason: 'गेहूं में पीलापन कई कारणों से हो सकता है। सटीक पुष्टि के लिए पौधे की स्थिति व फोटो जरूरी है।',
      symptomsObserved: ['पत्तियों का पीला पड़ना'],
      possibleCauses: [
        {
          name: 'सिंचाई तनाव या पोषक तत्व कमी',
          likelihood: 'possible',
          category: 'stress',
          explanation: 'अतिरिक्त पानी, सूखापन या नाइट्रोजन की कमी से पीलापन आ सकता है।',
        },
      ],
      followUpQuestions: ['क्या पीलापन पुरानी पत्तियों पर है या नई पत्तियों पर?', 'खेत में पानी रुका है या सूखा है?'],
      practicalNextSteps: ['खेत की नमी जांचें और पानी की निकासी देखें।', 'मटर की बुवाई के लिए पाले से सुरक्षित हल्की दोमट मिट्टी तैयार करें।'],
      safetyPrecautions: ['पुष्टि से पहले बिना सोचे-समझे रासायनिक कीटनाशक या अत्यधिक पानी न दें।'],
      credibleSourceNote: 'प्रारंभिक AI अवलोकन',
      spokenSummary: 'गेहूं में पीलापन और मटर की खेती के संबंध में। गेहूं के पीलेपन के कई कारण हो सकते हैं, कृपया जांचें कि पानी रुका है या सूखा है। मटर की खेती के लिए अक्टूबर-नवंबर में बुवाई और बीज उपचार उपयुक्त है।',
    },
    false,
    60,
    'hi'
  );

  assert.equal(sanitized.recommendExpert, true);
  assert.ok(sanitized.followUpQuestions.length > 0);
  assert.ok(sanitized.practicalNextSteps.some((s) => s.includes('मटर')));
  assert.ok(sanitized.safetyPrecautions.some((s) => s.includes('रासायनिक')));
});

