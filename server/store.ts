import fs from 'fs';
import path from 'path';
import type {
  BootstrapPayload,
  CommunityPost,
  CropReport,
  ExpertCase,
  ExpertGuidance,
  FarmerProfile,
} from '../src/shared/types';
import { detectCommunityAlertClusters } from '../src/utils/agriLogic';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'krishivaani-db.json');

interface DatabaseState {
  farmer: FarmerProfile;
  expert: BootstrapPayload['expert'];
  reports: CropReport[];
  expertCases: ExpertCase[];
  communityPosts: CommunityPost[];
}

function createInitialSeedData(): DatabaseState {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  return {
    farmer: {
      id: 'farmer-ramesh-01',
      name: 'रमेश कुमार (Ramesh Kumar)',
      avatarUrl: '/src/assets/images/farmer_avatar_ramesh_1795851255728.jpg',
      village: 'चंदौली कलां (Chandauli Kalan)',
      district: 'Varanasi',
      state: 'Uttar Pradesh',
      preferredLanguage: 'hi',
      primaryCrops: ['धान (Paddy)', 'गेहूं (Wheat)', 'टमाटर (Tomato)'],
      communityAlertsOptIn: true,
      locationConsent: true,
      voiceSpeed: 'slow',
    },
    expert: {
      id: 'expert-sharma-01',
      name: 'Dr. Ananya Sharma',
      title: 'Senior Plant Pathologist · KVK Agronomy Desk (Demo)',
      institution: 'Krishi Vigyan Kendra Advisory Network (Prototype)',
      avatarUrl: '/src/assets/images/expert_avatar_sharma_1795851257233.jpg',
      specialization: 'Cereal Crops, Integrated Pest & Disease Management',
    },
    reports: [
      {
        id: 'rep-paddy-01',
        farmerId: 'farmer-ramesh-01',
        farmerName: 'रमेश कुमार',
        village: 'चंदौली कलां',
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        cropName: 'धान (Paddy)',
        language: 'hi',
        createdAt: daysAgo(9),
        updatedAt: daysAgo(2),
        description:
          'मेरे धान के पौधों पर भूरे अंडाकार दाग आ रहे हैं और निचली पत्तियां किनारों से सूख रही हैं।',
        media: [
          {
            id: 'med-paddy-1',
            type: 'image',
            url: '/src/assets/images/crop_paddy_spots_1795851254294.jpg',
            mimeType: 'image/jpeg',
            caption: 'प्रारंभिक तस्वीर — पत्तियों पर भूरे धब्बे',
            createdAt: daysAgo(9),
          },
        ],
        preliminaryAssessment: {
          cropIdentified: 'धान (Rice / Paddy)',
          confidence: 'moderate',
          recommendExpert: true,
          uncertaintyReason:
            'फफूंद जनित भूरा धब्बा रोग (Brown Spot) और पोषक तत्व की कमी के लक्षण आपस में मिल सकते हैं, इसलिए विशेषज्ञ द्वारा पुष्टि की सलाह दी जाती है।',
          symptomsObserved: [
            'पत्तियों पर भूरे अंडाकार धब्बे जिनके किनारे हल्के पीले हैं',
            'पत्तियों के सिरे हल्के पीले व सूखते हुए दिख रहे हैं',
          ],
          possibleCauses: [
            {
              name: 'संभावित भूरा धब्बा रोग (Possible Brown Spot - Bipolaris oryzae)',
              likelihood: 'possible',
              category: 'disease',
              explanation:
                'अधिक नमी या कमजोर मिट्टी में पत्तियों पर ऐसे अंडाकार भूरे दाग दिख सकते हैं।',
            },
            {
              name: 'पोटाश या नाइट्रोजन असंतुलन (Nutrient Stress)',
              likelihood: 'less_likely',
              category: 'nutrition',
              explanation:
                'पोषक तत्व कम होने पर भी पौधे की रोग प्रतिरोधक क्षमता घटती है और पत्ते पीले पड़ते हैं।',
            },
          ],
          followUpQuestions: [
            'क्या आपके खेत में पिछले कुछ दिनों से पानी लगातार भरा हुआ है या खेत सूखा है?',
            'क्या यह दाग पूरे खेत में दिख रहे हैं या केवल एक हिस्से में?',
          ],
          preventiveMeasures: [
            'खेत में जल निकासी की उचित व्यवस्था रखें ताकि पानी जरूरत से ज्यादा न रुके।',
            'मेड़ों के आसपास उगे खरपतवार साफ रखें।',
          ],
          practicalNextSteps: [
            'सबसे ज्यादा प्रभावित 4-5 पौधों की साफ तस्वीरें दिन की रोशनी में लें।',
            'किसी भी दवा के छिड़काव से पहले अपने नजदीकी कृषि विज्ञान केंद्र (KVK) विशेषज्ञ से सलाह लें।',
          ],
          safetyPrecautions: [
            'बिना विशेषज्ञ की जांच और सही मात्रा जाने किसी रासायनिक फफूंदनाशी का छिड़काव न करें।',
            'खेत में काम के बाद हाथ साबुन से अच्छी तरह धोएं।',
          ],
          credibleSourceNote:
            'ICAR एवं राज्य कृषि विश्वविद्यालय के सामान्य धान फसल स्वास्थ्य दिशानिर्देशों पर आधारित प्रारंभिक जानकारी।',
          spokenSummary:
            'रमेश जी, आपकी धान की पत्तियों पर भूरे धब्बे और हल्का पीलापन दिख रहा है। यह संभावित रूप से भूरा धब्बा रोग या पोषण की कमी से हो सकता है। अभी बिना विशेषज्ञ सलाह के कोई दवा न छिड़कें। खेत से फालतू पानी निकालें और नीचे दिए बटन से कृषि विशेषज्ञ से सलाह जरूर लें।',
        },
        followUpMessages: [
          {
            id: 'msg-1',
            role: 'assistant',
            text: 'क्या आपके खेत में पिछले 4-5 दिनों से पानी लगातार रुका हुआ है, और क्या पत्तियों के दाग बढ़ रहे हैं?',
            createdAt: daysAgo(8),
          },
          {
            id: 'msg-2',
            role: 'farmer',
            text: 'बारिश के बाद 3 दिन पानी भरा रहा था। अब पानी निकाल दिया है।',
            createdAt: daysAgo(7),
          },
          {
            id: 'msg-3',
            role: 'assistant',
            text: 'पानी निकालना अच्छा कदम है। विशेषज्ञ की सलाह के अनुसार नई निकलने वाली पत्तियों पर नजर रखें और 5-7 दिन बाद एक नई फोटो अपलोड करें।',
            createdAt: daysAgo(7),
          },
        ],
        timeline: [
          {
            id: 'tl-1',
            date: daysAgo(9),
            note: 'पहली बार निचली पत्तियों पर भूरे दाग देखे गए।',
            mediaUrl: '/src/assets/images/crop_paddy_spots_1795851254294.jpg',
            mediaType: 'image',
            progressStatus: 'initial',
            comparisonSummary: 'प्रारंभिक आधार तस्वीर दर्ज की गई।',
            confidenceNote: 'प्रारंभिक अवलोकन',
          },
          {
            id: 'tl-2',
            date: daysAgo(2),
            note: 'अतिरिक्त पानी निकालने और विशेषज्ञ सलाह अपनाने के 7 दिन बाद नई कोमल पत्तियाँ हरी निकल रही हैं।',
            mediaUrl: '/src/assets/images/crop_paddy_recovering_1795851255625.jpg',
            mediaType: 'image',
            progressStatus: 'improving',
            comparisonSummary:
              'नई पत्तियों में हरापन बेहतर दिख रहा है और नए भूरे धब्बों का फैलाव कम प्रतीत होता है। कृपया निगरानी जारी रखें।',
            confidenceNote: 'दोनों तस्वीरों की दृश्य तुलना पर आधारित (अंतिम प्रयोगशाला पुष्टि नहीं)',
          },
        ],
        expertCaseId: 'exp-case-02',
      },
      {
        id: 'rep-wheat-02',
        farmerId: 'farmer-ramesh-01',
        farmerName: 'रमेश कुमार',
        village: 'चंदौली कलां',
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        cropName: 'गेहूं (Wheat)',
        language: 'hi',
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
        description: 'गेहूं की पत्तियों पर पीली धारियां और हल्का नारंगी पाउडर दिख रहा है।',
        media: [
          {
            id: 'med-wheat-1',
            type: 'image',
            url: '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
            mimeType: 'image/jpeg',
            caption: 'गेहूं की पत्ती पर पीली धारियां',
            createdAt: daysAgo(3),
          },
        ],
        preliminaryAssessment: {
          cropIdentified: 'गेहूं (Wheat)',
          confidence: 'low',
          recommendExpert: true,
          uncertaintyReason:
            'पीला रतुआ (Yellow Rust) और अन्य पत्ती रोगों में सही समय पर पहचान और सटीक दवा मात्रा बेहद जरूरी होती है, इसलिए कृषि विशेषज्ञ की पुष्टि आवश्यक है।',
          symptomsObserved: [
            'पत्तियों की नसों के समानांतर पीले-नारंगी पाउडर जैसी धारियां',
          ],
          possibleCauses: [
            {
              name: 'संभावित पीला रतुआ (Possible Yellow/Stripe Rust)',
              likelihood: 'possible',
              category: 'disease',
              explanation: 'ठंडे व नम मौसम में गेहूं की पत्तियों पर पीले-नारंगी पाउडर की धारियां दिख सकती हैं।',
            },
          ],
          followUpQuestions: [
            'क्या उंगली से छूने पर पत्तियों से पीला पाउडर हाथ पर लगता है?',
            'यह लक्षण खेत के किस कोने या कितने हिस्से में दिख रहे हैं?',
          ],
          preventiveMeasures: [
            'संक्रमित हिस्से से गुजरकर तुरंत स्वस्थ खेत में न जाएं ताकि बीजाणु न फैलें।',
          ],
          practicalNextSteps: [
            'प्रभावित पत्तियों को तोड़कर नजदीकी KVK केंद्र या इस ऐप के कृषि विशेषज्ञ को दिखाएं।',
          ],
          safetyPrecautions: [
            'कृषि विशेषज्ञ द्वारा पुष्टि से पहले मनमाने ढंग से किसी रसायन का छिड़काव न करें।',
          ],
          credibleSourceNote:
            'ICAR-IIWBR (भारतीय गेहूं एवं जौ अनुसंधान संस्थान) के सामान्य जागरूकता सिद्धांतों पर आधारित।',
          spokenSummary:
            'आपकी गेहूं की पत्तियों पर पीली-नारंगी धारियां दिख रही हैं जो संभावित पीला रतुआ के लक्षण हो सकते हैं। चूंकि इसके सही उपचार के लिए सटीक पुष्टि जरूरी है, कृपया अभी इसे हमारे कृषि विशेषज्ञ को भेजें।',
          hasSeriousDamageRisk: true,
          needsChemicalCaution: true,
        },
        followUpMessages: [],
        timeline: [
          {
            id: 'tl-w1',
            date: daysAgo(3),
            note: 'गेहूं के खेत के उत्तरी किनारे पर पीली धारियां देखी गईं।',
            mediaUrl: '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
            mediaType: 'image',
            progressStatus: 'initial',
            comparisonSummary: 'प्रारंभिक अवलोकन दर्ज किया गया।',
            confidenceNote: 'प्रारंभिक रिपोर्ट',
          },
        ],
        expertCaseId: 'exp-case-01',
      },
    ],
    expertCases: [
      {
        id: 'exp-case-01',
        reportId: 'rep-wheat-02',
        farmerId: 'farmer-ramesh-01',
        farmerName: 'रमेश कुमार',
        farmerDistrict: 'Varanasi',
        farmerState: 'Uttar Pradesh',
        cropName: 'गेहूं (Wheat)',
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
        status: 'pending',
        consentApproved: true,
        farmerVoiceTranscript:
          'गेहूं की पत्तियों पर पीली धारियां और हल्का नारंगी पाउडर दिख रहा है। सुबह ओस के बाद यह ज्यादा दिखता है।',
        media: [
          {
            id: 'med-wheat-1',
            type: 'image',
            url: '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
            mimeType: 'image/jpeg',
            caption: 'गेहूं की पत्ती पर पीली धारियां',
            createdAt: daysAgo(3),
          },
        ],
        aiAssessment: {
          cropIdentified: 'गेहूं (Wheat)',
          confidence: 'low',
          recommendExpert: true,
          uncertaintyReason:
            'पीला रतुआ की सटीक पुष्टि और सुरक्षित अनुशंसित उपचार हेतु विशेषज्ञ समीक्षा आवश्यक।',
          symptomsObserved: ['पत्तियों पर पीली-नारंगी पाउडर जैसी समानांतर धारियां'],
          possibleCauses: [
            {
              name: 'संभावित पीला रतुआ (Possible Yellow Rust)',
              likelihood: 'possible',
              category: 'disease',
              explanation: 'ठंडे व नम मौसम में पत्तियों पर पीला पाउडर बनता है।',
            },
          ],
          followUpQuestions: ['क्या उंगली से छूने पर पीला पाउडर हाथ पर लगता है?'],
          preventiveMeasures: ['प्रभावित क्षेत्र को अलग चिन्हित करें।'],
          practicalNextSteps: ['विशेषज्ञ से पुष्टि कराएं।'],
          safetyPrecautions: ['बिना सलाह के रसायन का छिड़काव न करें।'],
          credibleSourceNote: 'ICAR-IIWBR सामान्य दिशानिर्देश',
          spokenSummary: 'विशेषज्ञ सत्यापन के लिए भेजा गया केस।',
          hasSeriousDamageRisk: true,
          needsChemicalCaution: true,
        },
        aiUncertaintyReason:
          'Low AI confidence & potential serious cereal rust risk — chemical treatment decision requires human agronomist review.',
        previousReportsCount: 1,
        followUpMedia: [],
        expertResponses: [],
        isDemoWorkflow: true,
      },
      {
        id: 'exp-case-02',
        reportId: 'rep-paddy-01',
        farmerId: 'farmer-ramesh-01',
        farmerName: 'रमेश कुमार',
        farmerDistrict: 'Varanasi',
        farmerState: 'Uttar Pradesh',
        cropName: 'धान (Paddy)',
        createdAt: daysAgo(9),
        updatedAt: daysAgo(6),
        status: 'completed',
        consentApproved: true,
        farmerVoiceTranscript:
          'मेरे धान के पौधों पर भूरे अंडाकार दाग आ रहे हैं और निचली पत्तियां किनारों से सूख रही हैं।',
        media: [
          {
            id: 'med-paddy-1',
            type: 'image',
            url: '/src/assets/images/crop_paddy_spots_1795851254294.jpg',
            mimeType: 'image/jpeg',
            caption: 'धान की पत्ती पर भूरे दाग',
            createdAt: daysAgo(9),
          },
        ],
        aiAssessment: {
          cropIdentified: 'धान (Rice / Paddy)',
          confidence: 'moderate',
          recommendExpert: true,
          uncertaintyReason: 'भूरा धब्बा रोग और पोषण की कमी में अंतर स्पष्ट करने हेतु।',
          symptomsObserved: ['पत्तियों पर भूरे अंडाकार धब्बे'],
          possibleCauses: [
            {
              name: 'संभावित भूरा धब्बा रोग (Brown Spot)',
              likelihood: 'possible',
              category: 'disease',
              explanation: 'नमी और कमजोर पोषण में यह समस्या बढ़ती है।',
            },
          ],
          followUpQuestions: ['खेत में पानी कितने दिन से रुका है?'],
          preventiveMeasures: ['अतिरिक्त पानी निकालें।'],
          practicalNextSteps: ['KVK विशेषज्ञ की सलाह लें।'],
          safetyPrecautions: ['बिना सलाह रसायन न डालें।'],
          credibleSourceNote: 'ICAR धान फसल दिशानिर्देश',
          spokenSummary: 'प्रारंभिक जांच पूरी।',
        },
        aiUncertaintyReason:
          'Moderate AI confidence; symptom overlap between fungal brown spot and potassium deficiency.',
        previousReportsCount: 0,
        followUpMedia: [
          {
            id: 'med-paddy-2',
            type: 'image',
            url: '/src/assets/images/crop_paddy_recovering_1795851255625.jpg',
            mimeType: 'image/jpeg',
            caption: '7 दिन बाद नई पत्तियाँ',
            createdAt: daysAgo(2),
          },
        ],
        expertResponses: [
          {
            id: 'guid-01',
            expertId: 'expert-sharma-01',
            expertName: 'Dr. Ananya Sharma',
            expertTitle: 'Senior Plant Pathologist · KVK Agronomy Desk (Demo)',
            submittedAt: daysAgo(6),
            verifiedObservations:
              'तस्वीर में धान की निचली पत्तियों पर हल्के पीले किनारों वाले अंडाकार भूरे धब्बे दिख रहे हैं। खेत में जलभराव भी एक कारण रहा है।',
            possibleDiagnosis:
              'प्रारंभिक अवस्था का भूरा धब्बा रोग (Brown Spot) एवं हल्का पोटाश तनाव (Potassium Stress)।',
            recommendedNextSteps: [
              'सबसे पहले खेत से अतिरिक्त जमा पानी बाहर निकालें और मिट्टी को हल्की हवा लगने दें।',
              'यदि मिट्टी परीक्षण उपलब्ध हो तो नजदीकी KVK केंद्र में पोटाश व जिंक स्तर की जांच कराएं।',
              '5-7 दिन बाद नई निकलती पत्तियों की एक और फोटो कृषिवाणी पर जोड़ें।',
            ],
            preventiveMeasures: [
              'अगली बुवाई में प्रमाणित व रोग-रोधी बीज का चयन करें और संतुलित खाद दें।',
              'मेड़ों पर खरपतवार न बढ़ने दें।',
            ],
            treatmentGuidance:
              'यदि धब्बे तेजी से ऊपरी पत्तियों तक फैलें, तो नजदीकी कृषि सेवा केंद्र / KVK की देखरेख में अनुशंसित मात्रा में ही उपचार चुनें। अभी जल निकासी और निगरानी पर्याप्त है।',
            safetyInstructions:
              'किसी भी दवा के छिड़काव के समय दस्ताने व मास्क पहनें और हवा के विपरीत दिशा में छिड़काव न करें। बच्चों और पशुओं को खेत से दूर रखें।',
            followUpInstructions:
              '7 दिन बाद नई पत्तियों की फोटो अपलोड करें ताकि सुधार की स्थिति देखी जा सके।',
            audioSummaryText:
              'नमस्ते रमेश जी, मैं डॉक्टर अनन्या शर्मा बोल रही हूं। आपकी धान की फसल की फोटो देखने के बाद लगता है कि यह शुरुआती भूरा धब्बा रोग और पानी रुकने से हुआ तनाव है। सबसे पहले खेत से फालतू पानी निकाल दें। अभी तुरंत किसी तेज दवा का छिड़काव न करें, बस नई पत्तियों पर नजर रखें और सात दिन बाद फिर एक फोटो भेजें।',
            isDemoResponse: true,
          },
        ],
        isDemoWorkflow: true,
      },
    ],
    communityPosts: [
      {
        id: 'post-wheat-karnal-1',
        authorName: 'सुनीता देवी (Sunita Devi)',
        isAnonymous: false,
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        cropName: 'गेहूं (Wheat)',
        shareAudience: 'community',
        title: 'गेहूं की पत्तियों पर पीली धारियां दिख रही हैं',
        summary:
          'पिछले दो दिनों से सुबह ओस के बाद गेहूं की पत्तियों पर पीला पाउडर जैसा दिख रहा है। मैंने KVK सलाह के लिए केस भेजा है।',
        symptoms: ['पीली-नारंगी धारियां', 'पत्तियों पर पीला पाउडर'],
        mediaUrl: '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
        createdAt: daysAgo(2),
        similarReportsCount: 3,
        similarReporters: ['महेश यादव', 'सुरेश पटेल', 'हरिओम'],
        replies: [
          {
            id: 'rep-c1',
            authorName: 'महेश यादव',
            district: 'Varanasi',
            text: 'मेरे खेत के पश्चिमी हिस्से में भी ऐसे ही पीले निशान दिखे हैं। हमने आज KVK में संपर्क किया है।',
            createdAt: daysAgo(1),
          },
        ],
      },
      {
        id: 'post-wheat-varanasi-2',
        authorName: 'अनाम किसान (Anonymous)',
        isAnonymous: true,
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        cropName: 'गेहूं (Wheat)',
        shareAudience: 'anonymous',
        title: 'गेहूं के खेत के किनारे पत्ते पीले पड़ रहे हैं',
        summary:
          'सिंचाई के बाद ठंडी हवा चलने पर कुछ पौधों पर पीलापन और धारियां बढ़ी हैं।',
        symptoms: ['पीली धारियां', 'पत्तियों का पीला पड़ना'],
        createdAt: daysAgo(1),
        similarReportsCount: 1,
        similarReporters: ['दीपक'],
        replies: [],
      },
      {
        id: 'post-paddy-1',
        reportId: 'rep-paddy-01',
        authorName: 'रमेश कुमार',
        isAnonymous: false,
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        cropName: 'धान (Paddy)',
        shareAudience: 'community',
        title: 'धान में भूरे धब्बे — पानी निकालने से मिला लाभ',
        summary:
          'विशेषज्ञ की सलाह मानकर खेत से रुका पानी निकालने के बाद एक हफ्ते में नई पत्तियां हरी निकलने लगीं।',
        symptoms: ['भूरे अंडाकार दाग', 'सिरे सूखना'],
        mediaUrl: '/src/assets/images/crop_paddy_recovering_1795851255625.jpg',
        createdAt: daysAgo(2),
        similarReportsCount: 2,
        similarReporters: ['रामभरोसे', 'विजय'],
        replies: [
          {
            id: 'rep-c2',
            authorName: 'रामभरोसे',
            district: 'Varanasi',
            text: 'बहुत उपयोगी जानकारी भाई साहब, मैंने भी अपने खेत की नाली साफ की है।',
            createdAt: daysAgo(1),
          },
        ],
      },
    ],
  };
}

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function loadDb(): DatabaseState {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialSeedData();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as DatabaseState;
  } catch {
    const fallback = createInitialSeedData();
    saveDb(fallback);
    return fallback;
  }
}

export function saveDb(state: DatabaseState): void {
  ensureDirectories();
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

export function getBootstrapData(): BootstrapPayload {
  const db = loadDb();
  const communityAlerts = db.farmer.communityAlertsOptIn
    ? detectCommunityAlertClusters(db.communityPosts, 2)
    : [];

  return {
    farmer: db.farmer,
    expert: db.expert,
    reports: db.reports,
    expertCases: db.expertCases,
    communityPosts: db.communityPosts,
    communityAlerts,
  };
}

const ALLOWED_MEDIA_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'webm', 'mp4', 'mov', 'wav', 'ogg', 'm4a']);

export function saveMediaDataUrl(dataUrl: string, prefix = 'crop'): { url: string; mimeType: string } {
  ensureDirectories();
  const match = /^data:([^;,]+)(?:;[^;]+)*?;base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Invalid base64 media payload');
  }
  const mimeType = match[1].trim();
  const base64Data = match[2].trim();
  const rawExt = (mimeType.split('/')[1]?.split('+')[0] || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const safeExt = ALLOWED_MEDIA_EXTS.has(rawExt) ? rawExt : 'bin';
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'crop';
  const filename = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
  return { url: `/uploads/${filename}`, mimeType };
}

export function getUploadsDir(): string {
  ensureDirectories();
  return UPLOADS_DIR;
}

export function addExpertGuidanceToCase(
  caseId: string,
  guidance: ExpertGuidance
): { updatedCase: ExpertCase; updatedReport?: CropReport } {
  const db = loadDb();
  const target = db.expertCases.find((c) => c.id === caseId);
  if (!target) {
    throw new Error('Expert case not found');
  }
  target.expertResponses = [guidance, ...target.expertResponses];
  target.status = 'completed';
  target.updatedAt = new Date().toISOString();

  const linkedReport = db.reports.find((r) => r.id === target.reportId);
  if (linkedReport) {
    linkedReport.expertCaseId = target.id;
    linkedReport.updatedAt = target.updatedAt;
  }

  saveDb(db);
  return { updatedCase: target, updatedReport: linkedReport };
}
