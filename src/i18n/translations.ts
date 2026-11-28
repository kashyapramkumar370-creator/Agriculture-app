import type { LanguageCode } from '../shared/types';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  speechLocale: string;
  regionHint: string;
  supportedLevel: 'full' | 'beta';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    speechLocale: 'hi-IN',
    regionHint: 'उत्तर एवं मध्य भारत',
    supportedLevel: 'full',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    speechLocale: 'en-IN',
    regionHint: 'All India',
    supportedLevel: 'full',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    speechLocale: 'mr-IN',
    regionHint: 'महाराष्ट्र',
    supportedLevel: 'beta',
  },
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    speechLocale: 'pa-IN',
    regionHint: 'ਪੰਜਾਬ',
    supportedLevel: 'beta',
  },
];

export interface UIStrings {
  brandName: string;
  navHome: string;
  navNewCropGuide: string;
  navVoice: string;
  navCrops: string;
  navCommunity: string;
  navExpertPortal: string;
  navProfile: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomePhilosophy: string;
  chooseLanguage: string;
  continueBtn: string;
  greetingMorning: string;
  homePromptTitle: string;
  homePromptSubtitle: string;
  tapToSpeak: string;
  listeningNow: string;
  tapToStop: string;
  uploadPhotoVideo: string;
  cropHistoryTitle: string;
  communityTitle: string;
  expertHelpTitle: string;
  alertBannerTitle: string;
  viewAlerts: string;
  voiceAssistantTitle: string;
  voiceAssistantHint: string;
  typeOptional: string;
  sendBtn: string;
  attachMediaBtn: string;
  sampleVoiceLabel: string;
  samplePrompts: string[];
  uploadScreenTitle: string;
  uploadScreenSubtitle: string;
  takePhotoBtn: string;
  chooseImageBtn: string;
  chooseVideoBtn: string;
  analyzeNowBtn: string;
  analyzingText: string;
  playAudioBtn: string;
  playFullAudioBtn: string;
  listenShortBtn: string;
  stopAudioBtn: string;
  replayAudioBtn: string;
  loadingAudioText: string;
  preliminaryBadge: string;
  cropIdentifiedLabel: string;
  possibleCausesLabel: string;
  symptomsLabel: string;
  followUpQuestionsLabel: string;
  nextStepsLabel: string;
  preventiveLabel: string;
  safetyLabel: string;
  sourceLabel: string;
  uncertaintyTitle: string;
  connectExpertBtn: string;
  askAnotherBtn: string;
  uploadAnotherBtn: string;
  saveReportBtn: string;
  savedNotice: string;
  shareCommunityBtn: string;
  timelineTitle: string;
  uploadFollowUpBtn: string;
  comparingText: string;
  statusImproving: string;
  statusWorsening: string;
  statusNoChange: string;
  statusUnable: string;
  statusInitial: string;
  communityAlertsTab: string;
  sharedReportsTab: string;
  similarSymptomsBtn: string;
  shareTitle: string;
  shareFriends: string;
  shareGroup: string;
  shareWhatsApp: string;
  shareAnonymous: string;
  copyLink: string;
  expertConnectTitle: string;
  expertConnectNotice: string;
  consentCheckboxLabel: string;
  submitToExpertBtn: string;
  expertCasesTitle: string;
  expertDashboardTitle: string;
  expertPending: string;
  expertActive: string;
  expertCompleted: string;
  expertDemoNote: string;
  backBtn: string;
  profileTitle: string;
  savePreferencesBtn: string;
  farmerModeLabel: string;
  expertModeLabel: string;
}

const HI_STRINGS: UIStrings = {
  brandName: 'कृषिवाणी',
  navHome: 'लाइव बात',
  navNewCropGuide: 'नई फसल गाइड',
  navVoice: 'पूछें',
  navCrops: 'मेरी फसल',
  navCommunity: 'किसान चौपाल',
  navExpertPortal: 'विशेषज्ञ चैनल',
  navProfile: 'प्रोफ़ाइल',
  welcomeTitle: 'कृषिवाणी में आपका स्वागत है',
  welcomeSubtitle: 'सिर्फ बोलकर या फसल की फोटो दिखाकर अपनी खेती का पूरा और आसान जवाब सुनें।',
  welcomePhilosophy: 'तकनीक किसानों को समझने के लिए बनी है — सरल, बोलने वाली और आपकी अपनी भाषा में।',
  chooseLanguage: 'अपनी भाषा चुनें',
  continueBtn: 'आगे बढ़ें',
  greetingMorning: 'नमस्ते',
  homePromptTitle: 'अपना सवाल या समस्या बोलकर बताएं',
  homePromptSubtitle: 'बड़ा हरा बटन दबाएं और अपनी फसल के बारे में आराम से बोलें — हम पूरा जवाब बोलकर सुनाएंगे',
  tapToSpeak: 'बोलने के लिए दबाएं',
  listeningNow: 'सुन रहे हैं... अब बोलें (रोकने के लिए फिर दबाएं)',
  tapToStop: 'बोलना पूरा हुआ',
  uploadPhotoVideo: 'फोटो या वीडियो दिखाएं',
  cropHistoryTitle: 'मेरी फसल की पुरानी रिपोर्ट',
  communityTitle: 'अन्य किसानों की बात',
  expertHelpTitle: 'कृषि डॉक्टर से पूछें',
  alertBannerTitle: 'आपके क्षेत्र की जरूरी सूचना',
  viewAlerts: 'सूचना सुनें / देखें',
  voiceAssistantTitle: 'बोलकर फसल की सलाह लें',
  voiceAssistantHint: 'माइक दबाकर अपना सवाल पूछें। आप चाहें तो फसल की फोटो भी जोड़ सकते हैं।',
  typeOptional: 'चाहें तो यहाँ लिखें (जरूरी नहीं)...',
  sendBtn: 'भेजें',
  attachMediaBtn: 'फोटो जोड़ें',
  sampleVoiceLabel: 'बोलने में दिक्कत हो तो नीचे कोई भी सवाल दबाएं:',
  samplePrompts: [
    'मैं नया किसान हूँ — बिना केमिकल के देसी तरीके से कौन सी नई फसल उगाऊँ जिससे बढ़िया मुनाफा हो?',
    'मेरे धान के पौधों पर भूरे दाग आ रहे हैं और पत्तियां सूख रही हैं।',
    'गेहूं में पहला पानी कब देना चाहिए और देसी खाद कितनी डालें?',
    'टमाटर के पत्ते ऊपर की तरफ मुड़ रहे हैं, बिना केमिकल देसी इलाज बताएं?',
  ],
  uploadScreenTitle: 'फसल की फोटो या वीडियो दिखाएं',
  uploadScreenSubtitle: 'साफ रोशनी में फसल की तस्वीर लें और बोलकर समस्या बताएं।',
  takePhotoBtn: 'कैमरे से फोटो लें',
  chooseImageBtn: 'फोन से फोटो चुनें',
  chooseVideoBtn: 'छोटा वीडियो चुनें',
  analyzeNowBtn: 'पूरा जवाब पाएं और सुनें',
  analyzingText: 'आपकी बात और तस्वीर समझ रहे हैं...',
  playAudioBtn: 'जवाब सुनें',
  playFullAudioBtn: 'पूरा जवाब सुनें',
  listenShortBtn: 'सुनें',
  stopAudioBtn: 'रोकें',
  replayAudioBtn: 'फिर से सुनें',
  loadingAudioText: 'आवाज़ तैयार हो रही है...',
  preliminaryBadge: 'प्रारंभिक सलाह (अंतिम जांच नहीं)',
  cropIdentifiedLabel: 'फसल',
  possibleCausesLabel: 'क्या कारण हो सकते हैं',
  symptomsLabel: 'दिखने वाले लक्षण',
  followUpQuestionsLabel: 'आपका अगला सवाल या जवाब (बोलकर या लिखकर)',
  nextStepsLabel: 'अभी क्या करें (कदम-दर-कदम)',
  preventiveLabel: 'आगे बचाव के तरीके',
  safetyLabel: 'जरूरी सावधानी',
  sourceLabel: 'जानकारी का आधार',
  uncertaintyTitle: 'कृषि विशेषज्ञ से बात करना बेहतर रहेगा',
  connectExpertBtn: 'कृषि डॉक्टर को भेजें',
  askAnotherBtn: 'बोलकर और पूछें',
  uploadAnotherBtn: 'दूसरी फोटो भेजें',
  saveReportBtn: 'फसल इतिहास में सहेजें',
  savedNotice: 'आपकी रिपोर्ट सुरक्षित हो गई है।',
  shareCommunityBtn: 'किसान भाइयों को भेजें',
  timelineTitle: 'फसल की सेहत का बदलाव',
  uploadFollowUpBtn: 'आज की नई फोटो जोड़ें',
  comparingText: 'पुरानी और नई फोटो की तुलना हो रही है...',
  statusImproving: 'फसल में सुधार दिख रहा है',
  statusWorsening: 'समस्या बढ़ रही है',
  statusNoChange: 'स्थिति पहले जैसी है',
  statusUnable: 'तुलना साफ नहीं है',
  statusInitial: 'पहली रिपोर्ट',
  communityAlertsTab: 'क्षेत्रीय सूचनाएं',
  sharedReportsTab: 'किसानों की रिपोर्ट',
  similarSymptomsBtn: 'मेरे खेत में भी ऐसा ही है',
  shareTitle: 'अन्य किसानों के साथ साझा करें',
  shareFriends: 'किसान मित्रों को भेजें',
  shareGroup: 'किसान चौपाल में डालें',
  shareWhatsApp: 'व्हाट्सऐप पर भेजें',
  shareAnonymous: 'बिना नाम बताए डालें',
  copyLink: 'लिंक कॉपी करें',
  expertConnectTitle: 'कृषि विशेषज्ञ को केस भेजें',
  expertConnectNotice: 'डेमो कार्यप्रवाह: आपका सवाल और फोटो कृषि विज्ञान केंद्र के डेमो विशेषज्ञ डैशबोर्ड पर जाएगा।',
  consentCheckboxLabel: 'मैं अपनी फसल की फोटो, आवाज़ और जिले की जानकारी विशेषज्ञ जांच के लिए भेजने की अनुमति देता हूँ।',
  submitToExpertBtn: 'विशेषज्ञ को भेजें',
  expertCasesTitle: 'मेरी विशेषज्ञ सलाह स्थिति',
  expertDashboardTitle: 'कृषि विशेषज्ञ डैशबोर्ड',
  expertPending: 'नए केस',
  expertActive: 'जांच जारी',
  expertCompleted: 'सलाह भेजी गई',
  expertDemoNote: 'प्रोटोटाइप डेमो विशेषज्ञ डैशबोर्ड — वास्तविक परामर्श के लिए नजदीकी कृषि विज्ञान केंद्र से भी संपर्क करें।',
  backBtn: 'पीछे जाएं',
  profileTitle: 'मेरी जानकारी और भाषा',
  savePreferencesBtn: 'जानकारी सहेजें',
  farmerModeLabel: 'किसान पोर्टल',
  expertModeLabel: 'विशेषज्ञ चैनल',
};

const EN_STRINGS: UIStrings = {
  brandName: 'KrishiVaani',
  navHome: 'Live Voice',
  navNewCropGuide: 'New Crop Guide',
  navVoice: 'Ask',
  navCrops: 'My Crops',
  navCommunity: 'Community',
  navExpertPortal: 'Expert Channel',
  navProfile: 'Profile',
  welcomeTitle: 'Welcome to KrishiVaani',
  welcomeSubtitle: 'Get clear, spoken farming guidance simply by talking or showing a crop photo.',
  welcomePhilosophy: 'Technology should understand farmers — simple, spoken aloud, and in your language.',
  chooseLanguage: 'Choose Your Language',
  continueBtn: 'Continue',
  greetingMorning: 'Namaste',
  homePromptTitle: 'Ask your farming question by voice',
  homePromptSubtitle: 'Tap the big green button and speak freely — we will read the complete answer aloud',
  tapToSpeak: 'Tap to Speak',
  listeningNow: 'Listening... Please speak (tap again to finish)',
  tapToStop: 'Done Speaking',
  uploadPhotoVideo: 'Show Photo or Video',
  cropHistoryTitle: 'My Crop Reports',
  communityTitle: 'Farmer Community',
  expertHelpTitle: 'Ask an Agricultural Expert',
  alertBannerTitle: 'Area Farmer Notice',
  viewAlerts: 'Listen / View',
  voiceAssistantTitle: 'Voice Crop Assistant',
  voiceAssistantHint: 'Tap the microphone to ask any farming question, or attach a crop photo.',
  typeOptional: 'Optional: type here if you prefer...',
  sendBtn: 'Send',
  attachMediaBtn: 'Add Photo',
  sampleVoiceLabel: 'Or tap a sample question to test:',
  samplePrompts: [
    'I am a new farmer — which crop should I grow using 100% desi chemical-free farming for best profit?',
    'Mere dhan ke paudhon par daag aa rahe hain aur pattiyan sookh rahi hain.',
    'When should I give first irrigation and desi manure to wheat crop?',
    'Tomato leaves are curling upwards, what is the natural desi remedy?',
  ],
  uploadScreenTitle: 'Show a Crop Photo or Short Video',
  uploadScreenSubtitle: 'Take a clear daylight photo of affected leaves and tell us what you see.',
  takePhotoBtn: 'Take Photo with Camera',
  chooseImageBtn: 'Upload Photo',
  chooseVideoBtn: 'Upload Short Video',
  analyzeNowBtn: 'Get & Listen to Full Answer',
  analyzingText: 'Understanding your question and photo...',
  playAudioBtn: 'Listen to Answer',
  playFullAudioBtn: 'Listen to Complete Answer',
  listenShortBtn: 'Listen',
  stopAudioBtn: 'Stop',
  replayAudioBtn: 'Replay',
  loadingAudioText: 'Preparing clear voice...',
  preliminaryBadge: 'Preliminary Advice (Not a Final Diagnosis)',
  cropIdentifiedLabel: 'Crop / Topic',
  possibleCausesLabel: 'Possible Reasons',
  symptomsLabel: 'Visible Signs',
  followUpQuestionsLabel: 'Your Follow-up Question or Reply (Speak or Type)',
  nextStepsLabel: 'What To Do Next (Step-by-Step)',
  preventiveLabel: 'How To Prevent',
  safetyLabel: 'Safety Precautions',
  sourceLabel: 'Knowledge Basis',
  uncertaintyTitle: 'Expert Verification Recommended',
  connectExpertBtn: 'Send to Agricultural Expert',
  askAnotherBtn: 'Ask More by Voice',
  uploadAnotherBtn: 'Upload Another Photo',
  saveReportBtn: 'Save to My Crops',
  savedNotice: 'Saved in your Crop Reports.',
  shareCommunityBtn: 'Share with Farmers',
  timelineTitle: 'Crop Health Progress',
  uploadFollowUpBtn: 'Add New Follow-up Photo',
  comparingText: 'Comparing previous and new photos...',
  statusImproving: 'Improving',
  statusWorsening: 'Worsening',
  statusNoChange: 'No significant visible change',
  statusUnable: 'Unable to determine',
  statusInitial: 'Initial Report',
  communityAlertsTab: 'Area Alerts',
  sharedReportsTab: 'Shared Reports',
  similarSymptomsBtn: 'I see this in my field too',
  shareTitle: 'Share with Fellow Farmers',
  shareFriends: 'Share with Friends',
  shareGroup: 'Post to Community',
  shareWhatsApp: 'Send on WhatsApp',
  shareAnonymous: 'Share Anonymously',
  copyLink: 'Copy Link',
  expertConnectTitle: 'Send Case to Agricultural Expert',
  expertConnectNotice: 'Demo Workflow: Your question and photos will be placed in the KVK prototype expert dashboard.',
  consentCheckboxLabel: 'I consent to sharing my crop photos, voice note, and district name for expert review.',
  submitToExpertBtn: 'Submit to Expert',
  expertCasesTitle: 'My Expert Case Status',
  expertDashboardTitle: 'Agricultural Expert Dashboard',
  expertPending: 'Pending Cases',
  expertActive: 'In Review',
  expertCompleted: 'Completed',
  expertDemoNote: 'Prototype Demo Expert Dashboard — consult your local KVK center for real-world field decisions.',
  backBtn: 'Back',
  profileTitle: 'My Profile & Language',
  savePreferencesBtn: 'Save Preferences',
  farmerModeLabel: 'Farmer Portal',
  expertModeLabel: 'Expert Channel',
};

const MR_OVERRIDES: Partial<UIStrings> = {
  welcomeTitle: 'कृषिवाणीमध्ये आपले स्वागत आहे',
  chooseLanguage: 'तुमची भाषा निवडा',
  continueBtn: 'पुढे जा',
  greetingMorning: 'नमस्कार',
  tapToSpeak: 'बोलण्यासाठी दाबा',
  homePromptTitle: 'तुमच्या पिकाबद्दल बोलून विचारा',
};

const PA_OVERRIDES: Partial<UIStrings> = {
  welcomeTitle: 'ਕ੍ਰਿਸ਼ੀਵਾਣੀ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ',
  chooseLanguage: 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ',
  continueBtn: 'ਅੱਗੇ ਵਧੋ',
  greetingMorning: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ',
  tapToSpeak: 'ਬੋਲਣ ਲਈ ਦਬਾਓ',
  homePromptTitle: 'ਆਪਣੀ ਫ਼ਸਲ ਬਾਰੇ ਬੋਲ ਕੇ ਪੁੱਛੋ',
};

export function getStrings(lang: LanguageCode): UIStrings {
  if (lang === 'hi') return HI_STRINGS;
  if (lang === 'mr') return { ...HI_STRINGS, ...MR_OVERRIDES };
  if (lang === 'pa') return { ...HI_STRINGS, ...PA_OVERRIDES };
  return EN_STRINGS;
}

export function getSpeechLocale(lang: LanguageCode): string {
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  return found?.speechLocale ?? 'hi-IN';
}
