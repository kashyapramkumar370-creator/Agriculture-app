import type {
  BootstrapPayload,
  CropAnalysisResult,
  CropReport,
  DesiCropPlanResult,
  LanguageCode,
} from '../shared/types';

export interface CachedAnalysisEntry {
  id: string;
  query: string;
  language: LanguageCode;
  savedAt: string;
  analysis: CropAnalysisResult;
}

export interface CachedDesiGuideEntry {
  id: string;
  query: string;
  cropKeywords: string[];
  language: LanguageCode;
  savedAt: string;
  isBuiltIn?: boolean;
  guide: DesiCropPlanResult;
}

const KEYS = {
  BOOTSTRAP: 'krishivaani_offline_bootstrap_v1',
  ANALYSES: 'krishivaani_offline_analyses_v1',
  DESI_GUIDES: 'krishivaani_offline_guides_v1',
  PENDING_SYNC: 'krishivaani_pending_sync_v1',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(customStorage?: StorageLike): StorageLike | null {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore private browsing or SSR restrictions
  }
  return null;
}

export function getBuiltInCriticalDesiGuides(language: LanguageCode): CachedDesiGuideEntry[] {
  const isHi = language !== 'en';
  if (isHi) {
    return [
      {
        id: 'builtin-wheat-desi',
        query: 'गेहूं की 100% देसी और बिना केमिकल खेती गाइड',
        cropKeywords: ['गेहूं', 'wheat', 'gehu', 'रबी', 'पानी', 'सिंचाई', 'खाद'],
        language: 'hi',
        savedAt: '2026-11-28T00:00:00.000Z',
        isBuiltIn: true,
        guide: {
          planTitle: 'गेहूं (Wheat) — 100% देसी व बिना केमिकल गाइड',
          spokenSummary:
            'किसान भाई, बिना यूरिया और डीएपी के भी गेहूं की बहुत शानदार फसल निकलती है। सड़ी गोबर खाद, बीजामृत से बीज उपचार, बुवाई के 21 दिन बाद पहले पानी के साथ जीवामृत और खट्टी छाछ के छिड़काव से दाना मोटा, चमकदार और सेहतमंद बनता है, जिससे लागत बहुत कम और मुनाफा ज्यादा होता है।',
          recommendedCrops: [
            {
              name: 'देसी या उन्नत गेहूं (जैसे बंसी, शरबती, एचडी-2967)',
              whyBest: 'जैविक गोबर खाद और जीवामृत में जड़ें गहरी जाती हैं और दाने में बेहतरीन स्वाद व वजन आता है।',
              seasonAndDuration: 'रबी (नवंबर बुवाई) · 125 से 135 दिन',
              profitPotential: 'रासायनिक खाद की बचत और देसी/जैविक गेहूं का सीधा 20-30% बेहतर मंडी भाव।',
            },
          ],
          seedAndInputSources: [
            'नजदीकी कृषि विज्ञान केंद्र (KVK) या सरकारी बीज भंडार से प्रमाणित देसी/उन्नत बीज लें।',
            'गांव की गौशाला या अपने पशुपालन से देसी गाय का ताजा गोबर व गोमूत्र इकट्ठा करें।',
            'खेत की मेड़ से मुट्ठी भर मिट्टी, गुड़ और बेसन स्थानीय किराना या घर से लें।',
          ],
          stepByStepDesiGuide: [
            {
              stage: '1. खेत तैयारी व देसी खाद',
              timing: 'बुवाई से 15 दिन पहले',
              instructions: 'प्रति एकड़ 4 से 5 ट्रॉली अच्छी सड़ी गोबर खाद या 10 क्विंटल केंचुआ खाद डालकर जुताई करें।',
            },
            {
              stage: '2. बीजामृत से बीज उपचार',
              timing: 'बुवाई वाले दिन',
              instructions: 'बीज को बीजामृत से हल्का भिगोकर छाया में सुखाएं, इससे अंकुरण तेज और रोग-मुक्त होता है।',
            },
            {
              stage: '3. पहला पानी व जीवामृत',
              timing: 'बुवाई के 20-25 दिन बाद (ताज जड़ अवस्था)',
              instructions: 'हल्की सिंचाई करें और पानी के साथ प्रति एकड़ 200 लीटर जीवामृत बहाएं ताकि कल्ले भरपूर फूटें।',
            },
            {
              stage: '4. प्राकृतिक सुरक्षा व कटाई',
              timing: '45 से 75 दिन और पकने पर',
              instructions: 'फफूंद व रतुआ से बचाव के लिए 15 लीटर पानी में 1.5 लीटर खट्टी छाछ मिलाकर छिड़काव करें।',
            },
          ],
          desiFormulations: [
            {
              name: 'जीवामृत (यूरिया की जगह ताकत)',
              ingredients: '200 लीटर पानी, 10 किलो देसी गाय का गोबर, 5-10 लीटर गोमूत्र, 2 किलो गुड़, 2 किलो बेसन, मुट्ठी भर मेड़ की मिट्टी',
              howToMakeAndUse: 'छाया में 48 घंटे सड़ाएं, सुबह-शाम चलाएं और सिंचाई के पानी के साथ हर 15 दिन में दें।',
            },
            {
              name: 'खट्टी छाछ (फफूंद व रतुआ से बचाव)',
              ingredients: '5-7 दिन पुरानी 1.5 लीटर खट्टी छाछ और 15 लीटर साफ पानी',
              howToMakeAndUse: 'छानकर सुबह या शाम पत्तों पर छिड़काव करें — पत्ती चमकदार और रोग-मुक्त रहती है।',
            },
          ],
          yieldAndProfitTips: [
            'ताज जड़ अवस्था (21 दिन) पर पहला पानी बिल्कुल न चूकें — यही कल्लों की संख्या तय करता है।',
            'मेड़ पर सरसों या चना लगाने से अतिरिक्त कमाई और प्राकृतिक कीट नियंत्रण दोनों मिलते हैं।',
          ],
          followUpQuestions: [
            'आपकी बुवाई को आज कितने दिन हो गए हैं?',
            'क्या आपके पास घर पर गोबर की खाद या छाछ उपलब्ध है?',
          ],
        },
      },
      {
        id: 'builtin-paddy-desi',
        query: 'धान (Paddy) की देसी व बिना केमिकल देखभाल और खेती गाइड',
        cropKeywords: ['धान', 'paddy', 'rice', 'dhan', 'भूरे', 'दाग', 'पत्ती'],
        language: 'hi',
        savedAt: '2026-11-28T00:00:00.000Z',
        isBuiltIn: true,
        guide: {
          planTitle: 'धान (Paddy) — 100% देसी खेती और रोग बचाव गाइड',
          spokenSummary:
            'धान में भूरे दाग या कीट से घबराने की जरूरत नहीं है। खेत में फालतू भरा पानी निकालें, कतार में रोपाई करें, जीवामृत व घनजीवामृत से मिट्टी की ताकत बढ़ाएं और नीमास्त्र या खट्टी छाछ का देसी छिड़काव करें। इससे बिना जहरीली दवा के बहुत बढ़िया बाली और ज्यादा उपज निकलती है।',
          recommendedCrops: [
            {
              name: 'देसी सुगंधित या प्रमाणित धान',
              whyBest: 'जैविक तरीके से उगाए धान की गुणवत्ता, खुशबू और बाजार में मांग बहुत अच्छी रहती है।',
              seasonAndDuration: 'खरीफ · 115 से 135 दिन',
              profitPotential: 'लागत घटने और जैविक चावल की सीधी बिक्री से 25-35% अधिक मुनाफा।',
            },
          ],
          seedAndInputSources: [
            'कृषि विज्ञान केंद्र (KVK) या प्रमाणित किसान उत्पादक समूह (FPO) से रोग-प्रतिरोधी धान बीज लें।',
            'गांव से देसी नीम की पत्तियां, गाय का गोबर, गोमूत्र और मट्ठा आसानी से जुटाएं।',
          ],
          stepByStepDesiGuide: [
            {
              stage: '1. नर्सरी और बीजामृत उपचार',
              timing: 'बुवाई से पहले',
              instructions: 'बीज को बीजामृत से उपचारित करके नर्सरी डालें ताकि जड़ें मजबूत निकलें।',
            },
            {
              stage: '2. कतार रोपाई और गोबर खाद',
              timing: '21-25 दिन की पौध',
              instructions: 'रोपाई से पहले सड़ी गोबर खाद डालें और पौधों के बीच हवा के लिए सही दूरी रखें।',
            },
            {
              stage: '3. जल प्रबंधन व जीवामृत',
              timing: 'रोपाई के 15 और 35 दिन बाद',
              instructions: 'लगातार गहरा पानी न भरें — हल्की नमी के साथ जीवामृत देने से कल्ले मजबूत आते हैं।',
            },
            {
              stage: '4. नीमास्त्र व छाछ सुरक्षा',
              timing: 'रोग या पत्ती धब्बा दिखते ही',
              instructions: 'पत्तों पर भूरे धब्बे या कीट दिखें तो नीमास्त्र और खट्टी छाछ का 7 दिन के अंतर पर छिड़काव करें।',
            },
          ],
          desiFormulations: [
            {
              name: 'नीमास्त्र (रस चूसने वाले कीटों के लिए)',
              ingredients: '5 किलो हरी नीम पत्ती चटनी, 5 लीटर गोमूत्र, 1 किलो गोबर, 100 लीटर पानी',
              howToMakeAndUse: '48 घंटे छाया में रखकर दिन में दो बार चलाएं, छानकर बिना पानी मिलाए पत्तों पर छिड़कें।',
            },
          ],
          yieldAndProfitTips: [
            'धान में लगातार पानी भरने के बजाय समय-समय पर खेत से हल्का पानी सुखाएं — इससे जड़ों को हवा मिलती है और रोग घटते हैं।',
            'मेड़ पर गेंदा और दलहन लगाकर कीटों को मुख्य फसल से दूर रखें।',
          ],
          followUpQuestions: [
            'क्या धान की निचली पत्तियों पर अंडाकार भूरे दाग दिख रहे हैं?',
            'खेत में अभी कितना पानी भरा हुआ है?',
          ],
        },
      },
      {
        id: 'builtin-veg-desi',
        query: 'टमाटर, मिर्च व मौसमी सब्जी की बिना केमिकल देसी खेती गाइड',
        cropKeywords: ['टमाटर', 'tomato', 'मिर्च', 'सब्जी', 'पत्ते', 'मुड़', 'vegetable'],
        language: 'hi',
        savedAt: '2026-11-28T00:00:00.000Z',
        isBuiltIn: true,
        guide: {
          planTitle: 'टमाटर, मिर्च व मौसमी सब्जियां — 100% देसी गाइड',
          spokenSummary:
            'नए किसानों के लिए बिना केमिकल टमाटर, मिर्च और मौसमी सब्जियां सबसे जल्दी और बढ़िया कमाई देती हैं। मेड़ बनाकर रोपाई करें, पत्तों या पुआल की मल्चिंग बिछाएं, जड़ों में जीवामृत दें और मरोड़िया या सफेद मक्खी से बचाव के लिए नीम तेल व खट्टी छाछ का छिड़काव करें।',
          recommendedCrops: [
            {
              name: 'टमाटर, हरी मिर्च और धनिया-पालक',
              whyBest: '45 से 75 दिन में लगातार तुड़ाई और नकद आमदनी शुरू हो जाती है।',
              seasonAndDuration: '60 से 100 दिन (नियमित तुड़ाई)',
              profitPotential: 'जहर-मुक्त देसी सब्जियों की मंडी व गांव-शहर में तुरंत बिक्री और ऊंचे दाम।',
            },
          ],
          seedAndInputSources: [
            'नजदीकी KVK या विश्वसनीय देसी नर्सरी से स्वस्थ पौध व प्रमाणित बीज लें।',
            'पुआल या सूखी घास (मल्चिंग), गोबर खाद, नीम पत्ती और खट्टी छाछ गांव से जुटाएं।',
          ],
          stepByStepDesiGuide: [
            {
              stage: '1. मेड़ व केंचुआ/गोबर खाद',
              timing: 'रोपाई से पहले',
              instructions: 'उठी हुई मेड़ (बेड) बनाएं और सड़ी गोबर खाद मिलाकर पौध लगाएं ताकि जड़ें न सड़ें।',
            },
            {
              stage: '2. मल्चिंग (पलवार)',
              timing: 'रोपाई के तुरंत बाद',
              instructions: 'पौधों के आसपास सूखा पुआल बिछाएं — इससे पानी 50% बचता है और खरपतवार नहीं उगते।',
            },
            {
              stage: '3. पत्ती मुड़ना व कीट बचाव',
              timing: 'हर 10-12 दिन में',
              instructions: 'नीमास्त्र या नीम तेल + खट्टी छाछ का सुबह छिड़काव करें, इससे सफेद मक्खी और पत्ती मरोड़िया रुकता है।',
            },
          ],
          desiFormulations: [
            {
              name: 'नीम-छाछ सुरक्षा घोल (पत्ती मुड़ने से बचाव)',
              ingredients: '15 लीटर पानी में 1 लीटर खट्टी छाछ और 50 मिली शुद्ध नीम तेल या नीम काढ़ा',
              howToMakeAndUse: 'पत्तों की निचली सतह पर हर 10 दिन में छिड़काव करें।',
            },
          ],
          yieldAndProfitTips: [
            'फसल के चारों ओर पीले गेंदे के फूल लगाएं — कीट गेंदे की ओर आकर्षित होते हैं और टमाटर-मिर्च सुरक्षित रहते हैं।',
            'सुबह ताजी तुड़ाई करके ग्रेडिंग करें, साफ और ताजी देसी सब्जी का दाम ज्यादा मिलता है।',
          ],
          followUpQuestions: [
            'क्या टमाटर के पत्ते ऊपर या नीचे की तरफ मुड़ रहे हैं?',
            'क्या आपके पास सिंचाई और मल्चिंग के लिए पुआल उपलब्ध है?',
          ],
        },
      },
      {
        id: 'builtin-oilseed-pulses-desi',
        query: 'सरसों, चना और मूंग — कम पानी में 100% देसी और मुनाफे वाली फसल',
        cropKeywords: ['सरसों', 'चना', 'मूंग', 'mustard', 'gram', 'दलहन', 'तिलहन', 'मुनाफा', 'फसल'],
        language: 'hi',
        savedAt: '2026-11-28T00:00:00.000Z',
        isBuiltIn: true,
        guide: {
          planTitle: 'सरसों, चना व मूंग — कम खर्च में ज्यादा मुनाफा (देसी गाइड)',
          spokenSummary:
            'अगर आपके खेत में पानी कम है और आप पहली बार खेती शुरू कर रहे हैं, तो देसी सरसों, चना या मूंग सबसे बेहतरीन फसल हैं। ये फसलें खुद मिट्टी में नाइट्रोजन बढ़ाती हैं, बिना केमिकल और कम सिंचाई में शानदार पैदावार देती हैं, और शुद्ध तेल या दाल के रूप में बहुत अच्छा मुनाफा दिलाती हैं।',
          recommendedCrops: [
            {
              name: 'देसी पीली/काली सरसों व देसी चना',
              whyBest: 'सिर्फ 1 से 2 सिंचाई और गोबर खाद में पनपती हैं और कीट भी कम लगते हैं।',
              seasonAndDuration: '100 से 120 दिन',
              profitPotential: 'कच्ची घानी सरसों तेल या साफ देसी चने पर बहुत ऊंचा शुद्ध मुनाफा।',
            },
          ],
          seedAndInputSources: [
            'सरकारी बीज भंडार या कृषि विज्ञान केंद्र (KVK) से प्रमाणित सरसों-चना बीज लें।',
            'देसी गोबर, गोमूत्र, नीम की निंबोली और खट्टी छाछ स्थानीय स्तर पर जुटाएं।',
          ],
          stepByStepDesiGuide: [
            {
              stage: '1. हल्की जुताई व गोबर खाद',
              timing: 'बुवाई से पहले',
              instructions: 'प्रति एकड़ 3-4 ट्रॉली सड़ी गोबर खाद मिलाकर पाटा लगाएं ताकि नमी बनी रहे।',
            },
            {
              stage: '2. बीजामृत उपचार व कतार बुवाई',
              timing: 'बुवाई का समय',
              instructions: 'बीजामृत से बीज उपचारित कर कतारों में बुवाई करें — पौधों को धूप और हवा बराबर मिलेगी।',
            },
            {
              stage: '3. फली बनते समय सिंचाई व नीमास्त्र',
              timing: 'फूल व फली अवस्था',
              instructions: 'माहू (चेपा) से बचाने के लिए नीमास्त्र या लकड़ी की राख + छाछ का छिड़काव करें।',
            },
          ],
          desiFormulations: [
            {
              name: 'बीजामृत (स्वस्थ अंकुरण के लिए)',
              ingredients: '20 लीटर पानी, 5 किलो गोबर, 5 लीटर गोमूत्र, 50 ग्राम चूना, मुट्ठी भर मिट्टी',
              howToMakeAndUse: '24 घंटे रखकर बुवाई से पहले बीजों पर मिलाएं और छाया में सुखाकर बोएं।',
            },
          ],
          yieldAndProfitTips: [
            'सरसों व चने की मिली-जुली खेती (मिश्रित बुवाई) से जमीन की उर्वरता बढ़ती है और एक फसल खराब होने का जोखिम भी घटता है।',
          ],
          followUpQuestions: [
            'आपके खेत में कितनी बार सिंचाई का पानी मिल जाता है?',
            'क्या आप सरसों और चना साथ में बोना चाहते हैं?',
          ],
        },
      },
    ];
  }

  return [
    {
      id: 'builtin-wheat-desi-en',
      query: 'Wheat 100% Desi Chemical-Free Cultivation Guide',
      cropKeywords: ['wheat', 'gehu', 'irrigation', 'water', 'fertilizer', 'rabi'],
      language: 'en',
      savedAt: '2026-11-28T00:00:00.000Z',
      isBuiltIn: true,
      guide: {
        planTitle: 'Wheat — 100% Desi Chemical-Free Farming Guide',
        spokenSummary:
          'You can grow a vigorous, heavy-grain wheat crop without chemical urea or DAP. Enrich soil with aged cow dung manure, coat seeds with Beejamrut, apply Jeevamrut with the first irrigation at 21 days, and spray fermented buttermilk against fungal rust.',
        recommendedCrops: [
          {
            name: 'Heirloom / Certified Wheat (Sharbati, Bansi, HD-2967)',
            whyBest: 'Thrives with organic manure and develops superior grain weight and market value.',
            seasonAndDuration: 'Rabi · 125–135 days',
            profitPotential: 'Lower input costs plus 20–30% premium for chemical-free wheat.',
          },
        ],
        seedAndInputSources: [
          'Source certified or heirloom seed from your nearest Krishi Vigyan Kendra (KVK) or government seed center.',
          'Collect fresh desi cow dung and urine from your farm or local Gaushala.',
        ],
        stepByStepDesiGuide: [
          {
            stage: '1. Soil Prep & Manure',
            timing: '15 days before sowing',
            instructions: 'Incorporate 4–5 trolleys of well-rotted cow dung compost per acre.',
          },
          {
            stage: '2. Beejamrut Seed Coating',
            timing: 'Sowing day',
            instructions: 'Coat seeds in Beejamrut and dry in shade before sowing for strong germination.',
          },
          {
            stage: '3. First Irrigation (CRI) + Jeevamrut',
            timing: '20–25 days after sowing',
            instructions: 'Give light first irrigation along with 200L Jeevamrut per acre to boost tillering.',
          },
        ],
        desiFormulations: [
          {
            name: 'Jeevamrut (Natural Growth Booster)',
            ingredients: '200L water, 10 kg desi cow dung, 5–10L cow urine, 2 kg jaggery, 2 kg gram flour, handful of bund soil',
            howToMakeAndUse: 'Ferment in shade for 48 hours, stir twice daily, and apply with irrigation every 15 days.',
          },
        ],
        yieldAndProfitTips: [
          'Do not miss the 21-day crown root irrigation — it decides final tiller count.',
          'Intercrop mustard on field bunds for extra income and pest balance.',
        ],
        followUpQuestions: [
          'How many days ago was your wheat sown?',
          'Do you have access to cow dung compost or buttermilk locally?',
        ],
      },
    },
    {
      id: 'builtin-veg-desi-en',
      query: 'Seasonal Vegetables (Tomato, Chilli) Chemical-Free Desi Guide',
      cropKeywords: ['tomato', 'vegetable', 'chilli', 'curl', 'leaf', 'new', 'profit'],
      language: 'en',
      savedAt: '2026-11-28T00:00:00.000Z',
      isBuiltIn: true,
      guide: {
        planTitle: 'Seasonal Vegetables — 100% Desi High-Profit Guide',
        spokenSummary:
          'For beginners, seasonal vegetables like tomato, chilli, and leafy greens bring fast cash returns. Grow on raised beds, spread straw mulch to save 50 percent water, feed Jeevamrut, and spray neem extract with sour buttermilk to keep leaves healthy and pest-free.',
        recommendedCrops: [
          {
            name: 'Tomato, Green Chilli & Coriander',
            whyBest: 'Quick harvest starting in 45–70 days with steady local market demand.',
            seasonAndDuration: '60–100 days',
            profitPotential: 'Fresh chemical-free vegetables earn strong direct-to-consumer margins.',
          },
        ],
        seedAndInputSources: [
          'Buy disease-free seedlings or certified seeds from KVK or trusted local nurseries.',
          'Use farm straw for mulching and local neem leaves + buttermilk for natural sprays.',
        ],
        stepByStepDesiGuide: [
          {
            stage: '1. Raised Beds & Compost',
            timing: 'Before transplanting',
            instructions: 'Prepare raised beds mixed with aged compost or vermicompost.',
          },
          {
            stage: '2. Straw Mulching',
            timing: 'Right after planting',
            instructions: 'Cover soil around stems with dry straw to hold moisture and suppress weeds.',
          },
          {
            stage: '3. Natural Neem & Buttermilk Spray',
            timing: 'Every 10–12 days',
            instructions: 'Spray diluted neem extract and sour buttermilk under leaves to prevent leaf curl and whiteflies.',
          },
        ],
        desiFormulations: [
          {
            name: 'Neem-Buttermilk Leaf Protector',
            ingredients: '15L water, 1L fermented buttermilk, 50ml pure neem oil or neem decoction',
            howToMakeAndUse: 'Spray on both sides of leaves early morning every 10 days.',
          },
        ],
        yieldAndProfitTips: [
          'Plant marigold borders around beds to attract pests away from vegetables.',
        ],
        followUpQuestions: [
          'Are leaves curling upwards or showing white spots?',
          'Do you have straw or dry leaves available for mulching?',
        ],
      },
    },
  ];
}

export function saveOfflineBootstrap(payload: BootstrapPayload, customStorage?: StorageLike): void {
  const storage = resolveStorage(customStorage);
  if (!storage) return;
  try {
    storage.setItem(KEYS.BOOTSTRAP, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadOfflineBootstrap(customStorage?: StorageLike): BootstrapPayload | null {
  const storage = resolveStorage(customStorage);
  if (!storage) return null;
  try {
    const raw = storage.getItem(KEYS.BOOTSTRAP);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BootstrapPayload;
    if (!parsed || !parsed.farmer || !Array.isArray(parsed.reports)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveOfflineAnalysis(
  query: string,
  analysis: CropAnalysisResult,
  language: LanguageCode,
  customStorage?: StorageLike
): void {
  const storage = resolveStorage(customStorage);
  if (!storage) return;
  try {
    const existing = loadOfflineAnalyses(storage);
    const next: CachedAnalysisEntry[] = [
      {
        id: `ana-${Date.now()}`,
        query: query.trim() || analysis.cropIdentified,
        language,
        savedAt: new Date().toISOString(),
        analysis,
      },
      ...existing.filter((e) => e.query.toLowerCase() !== query.trim().toLowerCase()),
    ].slice(0, 15);
    storage.setItem(KEYS.ANALYSES, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function loadOfflineAnalyses(customStorage?: StorageLike): CachedAnalysisEntry[] {
  const storage = resolveStorage(customStorage);
  if (!storage) return [];
  try {
    const raw = storage.getItem(KEYS.ANALYSES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineDesiGuide(
  query: string,
  guide: DesiCropPlanResult,
  language: LanguageCode,
  customStorage?: StorageLike
): void {
  const storage = resolveStorage(customStorage);
  if (!storage) return;
  try {
    const existing = loadRawUserGuides(storage);
    const keywords = [
      guide.planTitle,
      ...guide.recommendedCrops.map((c) => c.name),
      ...query.split(/\s+/).filter((w) => w.length > 2),
    ].map((k) => k.toLowerCase());

    const next: CachedDesiGuideEntry[] = [
      {
        id: `guide-${Date.now()}`,
        query: query.trim() || guide.planTitle,
        cropKeywords: Array.from(new Set(keywords)),
        language,
        savedAt: new Date().toISOString(),
        isBuiltIn: false,
        guide,
      },
      ...existing.filter((g) => g.guide.planTitle !== guide.planTitle),
    ].slice(0, 10);

    storage.setItem(KEYS.DESI_GUIDES, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

function loadRawUserGuides(storage: StorageLike): CachedDesiGuideEntry[] {
  try {
    const raw = storage.getItem(KEYS.DESI_GUIDES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadAllOfflineDesiGuides(
  language: LanguageCode,
  customStorage?: StorageLike
): CachedDesiGuideEntry[] {
  const storage = resolveStorage(customStorage);
  const userSaved = storage ? loadRawUserGuides(storage) : [];
  const builtIns = getBuiltInCriticalDesiGuides(language);
  const userTitles = new Set(userSaved.map((g) => g.guide.planTitle));
  return [...userSaved, ...builtIns.filter((b) => !userTitles.has(b.guide.planTitle))];
}

const OFFLINE_STOPWORDS = new Set([
  'मेरे',
  'मेरा',
  'मेरी',
  'हमारा',
  'हमारी',
  'में',
  'पर',
  'को',
  'की',
  'का',
  'के',
  'से',
  'और',
  'है',
  'हैं',
  'था',
  'थे',
  'हो',
  'रहा',
  'रही',
  'रहे',
  'कब',
  'क्या',
  'कैसे',
  'क्यों',
  'कहां',
  'दूं',
  'करें',
  'करना',
  'चाहिए',
  'बताएं',
  'my',
  'in',
  'on',
  'at',
  'the',
  'is',
  'are',
  'to',
  'for',
  'and',
  'or',
  'of',
  'when',
  'how',
  'what',
  'should',
  'can',
  'with',
]);

function extractMeaningfulTokens(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[?,।.!()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !OFFLINE_STOPWORDS.has(t));
}

function scoreTokenOverlap(query: string, haystacks: string[]): number {
  const qTokens = extractMeaningfulTokens(query);
  if (qTokens.length === 0) return 0;
  const combined = haystacks.join(' ').toLowerCase();
  let score = 0;
  for (const token of qTokens) {
    if (combined.includes(token)) score += 1;
  }
  return score;
}

export function findOfflineDesiGuideMatch(
  query: string,
  language: LanguageCode,
  customStorage?: StorageLike
): CachedDesiGuideEntry {
  const guides = loadAllOfflineDesiGuides(language, customStorage);
  let best = guides[0];
  let bestScore = -1;

  for (const g of guides) {
    const keywordBonus = scoreTokenOverlap(query, g.cropKeywords) * 2;
    const score =
      keywordBonus +
      scoreTokenOverlap(query, [g.query, g.guide.planTitle, g.guide.spokenSummary]);
    if (score > bestScore) {
      bestScore = score;
      best = g;
    }
  }
  return best;
}

export function findOfflineAdvisoryMatch(
  query: string,
  language: LanguageCode,
  bootstrap: BootstrapPayload | null,
  customStorage?: StorageLike
): { cropName: string; analysis: CropAnalysisResult; sourceLabel: string } {
  const storage = resolveStorage(customStorage);
  const cachedAnalyses = loadOfflineAnalyses(storage ?? undefined);

  // 1. Check user's recent AI analyses cached locally
  let bestAnalysis: CachedAnalysisEntry | null = null;
  let bestAnalysisScore = 0;
  for (const item of cachedAnalyses) {
    const score =
      scoreTokenOverlap(query, [item.analysis.cropIdentified]) * 2 +
      scoreTokenOverlap(query, [item.query, item.analysis.spokenSummary]);
    if (score > bestAnalysisScore) {
      bestAnalysisScore = score;
      bestAnalysis = item;
    }
  }
  if (bestAnalysis && bestAnalysisScore >= 3) {
    return {
      cropName: bestAnalysis.analysis.cropIdentified,
      analysis: bestAnalysis.analysis,
      sourceLabel: language === 'hi' ? 'सहेजी गई ऑफ़लाइन सलाह' : 'Saved Offline Advice',
    };
  }

  // 2. Score both saved crop reports AND critical Desi crop guides, choosing the stronger crop match
  const matchedGuide = findOfflineDesiGuideMatch(query, language, storage ?? undefined);
  const guideScore =
    scoreTokenOverlap(query, matchedGuide.cropKeywords) * 2 +
    scoreTokenOverlap(query, [matchedGuide.query, matchedGuide.guide.planTitle]);

  if (bootstrap && bootstrap.reports.length > 0) {
    let bestRepScore = 0;
    let bestRep = bootstrap.reports[0];
    for (const rep of bootstrap.reports) {
      const score =
        scoreTokenOverlap(query, [rep.cropName]) * 2 +
        scoreTokenOverlap(query, [
          rep.description,
          rep.preliminaryAssessment.spokenSummary,
        ]);
      if (score > bestRepScore) {
        bestRepScore = score;
        bestRep = rep;
      }
    }
    if (bestRepScore >= 3 && bestRepScore > guideScore) {
      return {
        cropName: bestRep.cropName,
        analysis: bestRep.preliminaryAssessment,
        sourceLabel: language === 'hi' ? 'सहेजी गई फसल रिपोर्ट' : 'Saved Crop Report',
      };
    }
  }

  // 3. Fall back to the best matching built-in / saved critical Desi Crop Guide converted to CropAnalysisResult
  const g = matchedGuide.guide;
  return {
    cropName: g.recommendedCrops[0]?.name || g.planTitle,
    sourceLabel: language === 'hi' ? 'ऑफ़लाइन देसी फसल गाइड' : 'Offline Critical Crop Guide',
    analysis: {
      cropIdentified: g.planTitle,
      confidence: 'moderate',
      recommendExpert: false,
      symptomsObserved: [],
      possibleCauses: g.recommendedCrops.map((c) => ({
        name: c.name,
        likelihood: 'possible' as const,
        category: 'other' as const,
        explanation: `${c.whyBest} (${c.seasonAndDuration})`,
      })),
      followUpQuestions: g.followUpQuestions,
      preventiveMeasures: [
        ...g.desiFormulations.map((f) => `${f.name}: ${f.howToMakeAndUse}`),
        ...g.yieldAndProfitTips,
      ].slice(0, 4),
      practicalNextSteps: g.stepByStepDesiGuide
        .map((s) => `${s.stage} (${s.timing}): ${s.instructions}`)
        .slice(0, 4),
      safetyPrecautions: [
        language === 'hi'
          ? 'यह ऑफ़लाइन सहेजी गई देसी गाइड है। रासायनिक छिड़काव से बचें और जरूरत होने पर इंटरनेट आने पर कृषि डॉक्टर से पुष्टि करें।'
          : 'This advice is loaded from your offline crop guide cache. Avoid synthetic chemicals and sync with an expert when back online.',
      ],
      credibleSourceNote:
        language === 'hi'
          ? 'ऑफ़लाइन कैश की गई देसी व केवीके (KVK) कृषि गाइड'
          : 'Offline cached Desi & KVK agricultural guide',
      spokenSummary: g.spokenSummary,
    },
  };
}

export function loadPendingReportSyncQueue(customStorage?: StorageLike): CropReport[] {
  const storage = resolveStorage(customStorage);
  if (!storage) return [];
  try {
    const raw = storage.getItem(KEYS.PENDING_SYNC);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function queuePendingReportSync(
  report: CropReport,
  customStorage?: StorageLike
): CropReport[] {
  const storage = resolveStorage(customStorage);
  if (!storage) return [report];
  try {
    const current = loadPendingReportSyncQueue(storage);
    const next = [report, ...current.filter((r) => r.id !== report.id)].slice(0, 20);
    storage.setItem(KEYS.PENDING_SYNC, JSON.stringify(next));
    return next;
  } catch {
    return [report];
  }
}

export function removePendingReportSync(
  localReportId: string,
  customStorage?: StorageLike
): CropReport[] {
  const storage = resolveStorage(customStorage);
  if (!storage) return [];
  try {
    const current = loadPendingReportSyncQueue(storage);
    const next = current.filter((r) => r.id !== localReportId);
    storage.setItem(KEYS.PENDING_SYNC, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

