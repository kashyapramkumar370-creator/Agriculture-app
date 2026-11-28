export type LanguageCode = 'hi' | 'en' | 'mr' | 'pa';

export type ConfidenceLevel = 'high' | 'moderate' | 'low';

export type ProgressStatus =
  | 'initial'
  | 'improving'
  | 'worsening'
  | 'no_change'
  | 'unable_to_determine';

export type ExpertCaseStatus = 'pending' | 'active' | 'needs_followup' | 'completed';

export type AppScreen =
  | 'welcome'
  | 'home'
  | 'assistant'
  | 'upload'
  | 'analysis'
  | 'history'
  | 'report-detail'
  | 'community'
  | 'shared-report'
  | 'expert-connect'
  | 'expert-status'
  | 'expert-response'
  | 'profile'
  | 'new-crop-guide'
  | 'expert-dashboard'
  | 'expert-review';

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video';
  url: string;
  mimeType?: string;
  caption?: string;
  createdAt: string;
}

export interface PossibleCause {
  name: string;
  likelihood: 'possible' | 'less_likely';
  category: 'disease' | 'pest' | 'nutrition' | 'stress' | 'irrigation' | 'other';
  explanation: string;
}

export interface CropAnalysisResult {
  cropIdentified: string;
  confidence: ConfidenceLevel;
  recommendExpert: boolean;
  uncertaintyReason?: string;
  symptomsObserved: string[];
  possibleCauses: PossibleCause[];
  followUpQuestions: string[];
  preventiveMeasures: string[];
  practicalNextSteps: string[];
  safetyPrecautions: string[];
  credibleSourceNote: string;
  spokenSummary: string;
  hasSeriousDamageRisk?: boolean;
  needsChemicalCaution?: boolean;
}

export interface DesiCropRecommendation {
  name: string;
  whyBest: string;
  seasonAndDuration: string;
  profitPotential: string;
}

export interface DesiCultivationStage {
  stage: string;
  timing: string;
  instructions: string;
}

export interface DesiFormulation {
  name: string;
  ingredients: string;
  howToMakeAndUse: string;
}

export interface DesiCropPlanResult {
  planTitle: string;
  spokenSummary: string;
  recommendedCrops: DesiCropRecommendation[];
  seedAndInputSources: string[];
  stepByStepDesiGuide: DesiCultivationStage[];
  desiFormulations: DesiFormulation[];
  yieldAndProfitTips: string[];
  followUpQuestions: string[];
}

export interface ConversationMessage {
  id: string;
  role: 'farmer' | 'assistant';
  text: string;
  createdAt: string;
  suggestedFollowUp?: string[];
}

export interface TimelineEntry {
  id: string;
  date: string;
  note: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  progressStatus: ProgressStatus;
  comparisonSummary: string;
  confidenceNote: string;
}

export interface ExpertGuidance {
  id: string;
  expertId: string;
  expertName: string;
  expertTitle: string;
  submittedAt: string;
  verifiedObservations: string;
  possibleDiagnosis: string;
  recommendedNextSteps: string[];
  preventiveMeasures: string[];
  treatmentGuidance: string;
  safetyInstructions: string;
  followUpInstructions: string;
  audioSummaryText: string;
  isDemoResponse: boolean;
}

export interface CropReport {
  id: string;
  farmerId: string;
  farmerName: string;
  village: string;
  district: string;
  state: string;
  cropName: string;
  language: LanguageCode;
  createdAt: string;
  updatedAt: string;
  description: string;
  media: MediaAttachment[];
  preliminaryAssessment: CropAnalysisResult;
  followUpMessages: ConversationMessage[];
  timeline: TimelineEntry[];
  expertCaseId?: string;
  sharedPostId?: string;
}

export interface ExpertCase {
  id: string;
  reportId: string;
  farmerId: string;
  farmerName: string;
  farmerDistrict: string;
  farmerState: string;
  cropName: string;
  createdAt: string;
  updatedAt: string;
  status: ExpertCaseStatus;
  consentApproved: boolean;
  farmerVoiceTranscript: string;
  media: MediaAttachment[];
  aiAssessment: CropAnalysisResult;
  aiUncertaintyReason: string;
  previousReportsCount: number;
  followUpMedia: MediaAttachment[];
  followUpRequestNote?: string;
  expertResponses: ExpertGuidance[];
  isDemoWorkflow: boolean;
}

export interface CommunityReply {
  id: string;
  authorName: string;
  district: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  reportId?: string;
  authorName: string;
  isAnonymous: boolean;
  district: string;
  state: string;
  cropName: string;
  shareAudience: 'community' | 'friends' | 'whatsapp' | 'anonymous';
  title: string;
  summary: string;
  symptoms: string[];
  mediaUrl?: string;
  createdAt: string;
  similarReportsCount: number;
  similarReporters: string[];
  reportedCount?: number;
  replies: CommunityReply[];
}

export interface CommunityAlert {
  id: string;
  district: string;
  state: string;
  cropName: string;
  symptomCluster: string;
  reportCount: number;
  createdAt: string;
  advisoryTextHi: string;
  advisoryTextEn: string;
  disclaimerHi: string;
  disclaimerEn: string;
}

export interface FarmerProfile {
  id: string;
  name: string;
  avatarUrl: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: LanguageCode;
  primaryCrops: string[];
  communityAlertsOptIn: boolean;
  locationConsent: boolean;
  voiceSpeed: 'slow' | 'normal';
}

export interface ExpertProfile {
  id: string;
  name: string;
  title: string;
  institution: string;
  avatarUrl: string;
  specialization: string;
}

export interface BootstrapPayload {
  farmer: FarmerProfile;
  expert: ExpertProfile;
  reports: CropReport[];
  expertCases: ExpertCase[];
  communityPosts: CommunityPost[];
  communityAlerts: CommunityAlert[];
}
