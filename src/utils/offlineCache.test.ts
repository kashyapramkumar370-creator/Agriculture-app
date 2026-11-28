import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findOfflineAdvisoryMatch,
  findOfflineDesiGuideMatch,
  getBuiltInCriticalDesiGuides,
  loadAllOfflineDesiGuides,
  loadOfflineAnalyses,
  loadOfflineBootstrap,
  loadPendingReportSyncQueue,
  queuePendingReportSync,
  removePendingReportSync,
  saveOfflineAnalysis,
  saveOfflineBootstrap,
  saveOfflineDesiGuide,
  type StorageLike,
} from './offlineCache';
import type { BootstrapPayload, CropReport } from '../shared/types';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
  };
}

test('offline bootstrap and recent analyses persist cleanly in localStorage', () => {
  const storage = createMemoryStorage();
  const sampleBootstrap: BootstrapPayload = {
    farmer: {
      id: 'f1',
      name: 'Ramesh',
      avatarUrl: '',
      village: 'Chandauli',
      district: 'Varanasi',
      state: 'UP',
      preferredLanguage: 'hi',
      primaryCrops: ['Wheat'],
      communityAlertsOptIn: true,
      locationConsent: true,
      voiceSpeed: 'slow',
    },
    expert: {
      id: 'e1',
      name: 'Dr. Sharma',
      title: 'Agronomist',
      institution: 'KVK',
      avatarUrl: '',
      specialization: 'Crops',
    },
    reports: [],
    expertCases: [],
    communityPosts: [],
    communityAlerts: [],
  };

  saveOfflineBootstrap(sampleBootstrap, storage);
  const loaded = loadOfflineBootstrap(storage);
  assert.equal(loaded?.farmer.district, 'Varanasi');

  saveOfflineAnalysis(
    'गेहूं में पहला पानी कब देना चाहिए',
    {
      cropIdentified: 'गेहूं',
      confidence: 'high',
      recommendExpert: false,
      symptomsObserved: [],
      possibleCauses: [],
      followUpQuestions: [],
      preventiveMeasures: ['मेड़ साफ रखें'],
      practicalNextSteps: ['21 दिन बाद पहला पानी दें'],
      safetyPrecautions: ['सड़ी गोबर खाद ही प्रयोग करें'],
      credibleSourceNote: 'KVK',
      spokenSummary: 'बुवाई के 21 दिन बाद पहला पानी और जीवामृत दें।',
    },
    'hi',
    storage
  );

  const analyses = loadOfflineAnalyses(storage);
  assert.equal(analyses.length, 1);
  assert.equal(analyses[0].analysis.cropIdentified, 'गेहूं');
});

test('offline guides ship pre-seeded critical desi crop guides and save user guides', () => {
  const storage = createMemoryStorage();
  const builtIns = getBuiltInCriticalDesiGuides('hi');
  assert.ok(builtIns.length >= 4);

  saveOfflineDesiGuide(
    'हल्दी की देसी खेती',
    {
      planTitle: 'हल्दी — 100% देसी खेती गाइड',
      spokenSummary: 'हल्दी को छायादार दोमट मिट्टी में गोबर खाद और मल्चिंग से उगाएं।',
      recommendedCrops: [
        {
          name: 'देसी हल्दी',
          whyBest: 'अच्छा भाव और कम कीट',
          seasonAndDuration: 'खरीफ · 8 माह',
          profitPotential: 'सीधी बिक्री से दोगुना लाभ',
        },
      ],
      seedAndInputSources: ['KVK से गांठ बीज लें'],
      stepByStepDesiGuide: [
        { stage: '1. खेत तैयारी', timing: 'मई', instructions: 'गोबर खाद डालें' },
      ],
      desiFormulations: [],
      yieldAndProfitTips: ['मल्चिंग जरूर करें'],
      followUpQuestions: [],
    },
    'hi',
    storage
  );

  const allGuides = loadAllOfflineDesiGuides('hi', storage);
  assert.ok(allGuides.some((g) => g.guide.planTitle.includes('हल्दी')));

  const matched = findOfflineDesiGuideMatch('हल्दी कैसे उगाएं', 'hi', storage);
  assert.equal(matched.guide.planTitle, 'हल्दी — 100% देसी खेती गाइड');
});

test('findOfflineAdvisoryMatch returns cached analysis or critical crop guide when offline', () => {
  const storage = createMemoryStorage();
  const match = findOfflineAdvisoryMatch(
    'मेरे धान के पौधों पर भूरे दाग आ रहे हैं',
    'hi',
    null,
    storage
  );
  assert.ok(match.analysis.spokenSummary.includes('धान'));
  assert.ok(match.analysis.practicalNextSteps.length > 0);
});

test('offline report sync queue queues, deduplicates, and removes reports cleanly', () => {
  const storage = createMemoryStorage();
  const localReport: CropReport = {
    id: 'rep-local-1001',
    farmerId: 'f1',
    farmerName: 'Ramesh',
    village: 'Chandauli',
    district: 'Varanasi',
    state: 'UP',
    cropName: 'गेहूं',
    language: 'hi',
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
    description: 'पत्ते पीले हो रहे हैं',
    media: [],
    preliminaryAssessment: {
      cropIdentified: 'गेहूं',
      confidence: 'moderate',
      recommendExpert: false,
      symptomsObserved: [],
      possibleCauses: [],
      followUpQuestions: [],
      preventiveMeasures: [],
      practicalNextSteps: ['जीवामृत दें'],
      safetyPrecautions: [],
      credibleSourceNote: 'Offline cache',
      spokenSummary: 'पहली सिंचाई के साथ जीवामृत दें।',
    },
    followUpMessages: [],
    timeline: [],
  };

  queuePendingReportSync(localReport, storage);
  queuePendingReportSync(localReport, storage);
  assert.equal(loadPendingReportSyncQueue(storage).length, 1);

  const secondReport: CropReport = { ...localReport, id: 'rep-local-1002', cropName: 'धान' };
  queuePendingReportSync(secondReport, storage);
  assert.equal(loadPendingReportSyncQueue(storage).length, 2);

  const remaining = removePendingReportSync('rep-local-1001', storage);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, 'rep-local-1002');
});

test('findOfflineAdvisoryMatch matches wheat query to wheat guide even when paddy report exists', () => {
  const storage = createMemoryStorage();
  const bootstrapWithPaddy: BootstrapPayload = {
    farmer: {
      id: 'f1',
      name: 'Ramesh',
      avatarUrl: '',
      village: 'Chandauli',
      district: 'Varanasi',
      state: 'UP',
      preferredLanguage: 'hi',
      primaryCrops: ['Paddy', 'Wheat'],
      communityAlertsOptIn: true,
      locationConsent: true,
      voiceSpeed: 'slow',
    },
    expert: {
      id: 'e1',
      name: 'Dr. Sharma',
      title: 'Agronomist',
      institution: 'KVK',
      avatarUrl: '',
      specialization: 'Crops',
    },
    reports: [
      {
        id: 'rep-paddy-01',
        farmerId: 'f1',
        farmerName: 'Ramesh',
        village: 'Chandauli',
        district: 'Varanasi',
        state: 'UP',
        cropName: 'धान (Paddy)',
        language: 'hi',
        createdAt: '2026-11-28T00:00:00.000Z',
        updatedAt: '2026-11-28T00:00:00.000Z',
        description: 'मेरे धान के पौधों में पानी भरा है और भूरे दाग हैं',
        media: [],
        preliminaryAssessment: {
          cropIdentified: 'धान',
          confidence: 'moderate',
          recommendExpert: true,
          symptomsObserved: [],
          possibleCauses: [],
          followUpQuestions: [],
          preventiveMeasures: [],
          practicalNextSteps: [],
          safetyPrecautions: [],
          credibleSourceNote: 'ICAR',
          spokenSummary: 'धान के खेत से पानी निकालें।',
        },
        followUpMessages: [],
        timeline: [],
      },
    ],
    expertCases: [],
    communityPosts: [],
    communityAlerts: [],
  };

  const match = findOfflineAdvisoryMatch(
    'मेरे गेहूं में पहला पानी कब दूं',
    'hi',
    bootstrapWithPaddy,
    storage
  );
  assert.ok(match.cropName.includes('गेहूं'));
});
