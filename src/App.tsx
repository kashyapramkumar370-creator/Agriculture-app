import { useEffect, useMemo, useRef, useState } from 'react';
import { History, Keyboard, Loader2, Mic, MicOff, Stethoscope, User, Users } from 'lucide-react';
import { AnalysisResultScreen } from './components/AnalysisResultScreen';
import { CommunityNetwork } from './components/CommunityNetwork';
import { CropHistoryAndTimeline } from './components/CropHistoryAndTimeline';
import { ExpertConnectFarmer } from './components/ExpertConnectFarmer';
import { ExpertDashboard } from './components/ExpertDashboard';
import { FarmerProfileScreen } from './components/FarmerProfileScreen';
import { LiveFarmerScreen } from './components/LiveFarmerScreen';
import { NewCropGuideScreen } from './components/NewCropGuideScreen';
import { VoiceAssistantAndUpload, type DraftMediaItem } from './components/VoiceAssistantAndUpload';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useVoice } from './hooks/useVoice';
import { getStrings, SUPPORTED_LANGUAGES } from './i18n/translations';
import {
  findOfflineAdvisoryMatch,
  findOfflineDesiGuideMatch,
  loadAllOfflineDesiGuides,
  loadOfflineBootstrap,
  loadPendingReportSyncQueue,
  queuePendingReportSync,
  removePendingReportSync,
  saveOfflineAnalysis,
  saveOfflineBootstrap,
  saveOfflineDesiGuide,
} from './utils/offlineCache';
import type {
  AppScreen,
  BootstrapPayload,
  CommunityPost,
  ConversationMessage,
  CropAnalysisResult,
  CropReport,
  DesiCropPlanResult,
  ExpertCaseStatus,
  ExpertGuidance,
  FarmerProfile,
  LanguageCode,
  MediaAttachment,
} from './shared/types';

interface DraftAnalysisSession {
  cropName: string;
  description: string;
  media: MediaAttachment[];
  analysis: CropAnalysisResult;
  followUpMessages: ConversationMessage[];
  savedReportId: string | null;
}

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Open straight onto the simple Live Voice + Live Photo/Video screen (no gate/submit friction)
  const [screen, setScreen] = useState<AppScreen>('home');

  // Voice / Upload Draft state
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCropHint, setDraftCropHint] = useState('');
  const [draftMedia, setDraftMedia] = useState<DraftMediaItem[]>([]);
  const [showHomeTextBox, setShowHomeTextBox] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Active Analysis Session
  const [analysisSession, setAnalysisSession] = useState<DraftAnalysisSession | null>(null);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false);

  // Crop History / Timeline state
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isComparingTimeline, setIsComparingTimeline] = useState(false);

  // Expert Connect / Response state
  const [expertTargetReport, setExpertTargetReport] = useState<CropReport | null>(null);
  const [selectedExpertCaseId, setSelectedExpertCaseId] = useState<string | null>(null);

  // Community Share Draft
  const [shareDraftReport, setShareDraftReport] = useState<CropReport | null>(null);

  // Beginner Farmer 100% Desi New-Crop Guide state
  const [desiGuide, setDesiGuide] = useState<DesiCropPlanResult | null>(null);
  const [desiGuideQuery, setDesiGuideQuery] = useState('');
  const [desiGuideFollowUps, setDesiGuideFollowUps] = useState<ConversationMessage[]>([]);
  const [isGeneratingDesiGuide, setIsGeneratingDesiGuide] = useState(false);
  const [desiGuideError, setDesiGuideError] = useState<string | null>(null);

  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [pendingSyncReports, setPendingSyncReports] = useState<CropReport[]>(() =>
    loadPendingReportSyncQueue()
  );
  const [isSyncingPending, setIsSyncingPending] = useState(false);
  const isSyncingRef = useRef(false);

  const language: LanguageCode = data?.farmer.preferredLanguage ?? 'hi';
  const strings = useMemo(() => getStrings(language), [language]);
  const savedOfflineGuides = useMemo(
    () => loadAllOfflineDesiGuides(language),
    // re-compute whenever a new desiGuide is generated or language switches
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, desiGuide]
  );

  const voice = useVoice({
    language,
    slowSpeech: data?.farmer.voiceSpeed !== 'normal',
    onTranscript: (text) => setDraftDescription(text),
  });

  const syncPendingReports = async () => {
    if (isSyncingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const queue = loadPendingReportSyncQueue();
    if (queue.length === 0) {
      setPendingSyncReports([]);
      return;
    }

    isSyncingRef.current = true;
    setIsSyncingPending(true);
    let syncedAny = false;
    try {
      for (const localRep of queue) {
        const res = await fetch('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cropName: localRep.cropName,
            language: localRep.language,
            description: localRep.description,
            media: localRep.media,
            preliminaryAssessment: localRep.preliminaryAssessment,
            followUpMessages: localRep.followUpMessages,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          const remaining = removePendingReportSync(localRep.id);
          setPendingSyncReports(remaining);
          syncedAny = true;
          setAnalysisSession((prev) =>
            prev && prev.savedReportId === localRep.id
              ? { ...prev, savedReportId: json.report.id }
              : prev
          );
        }
      }
      if (syncedAny) {
        await refreshBootstrap();
      }
    } finally {
      isSyncingRef.current = false;
      setIsSyncingPending(false);
    }
  };

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => {
      setIsOffline(false);
      syncPendingReports().then(() => refreshBootstrap());
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  useEffect(() => {
    if (data) {
      saveOfflineBootstrap(data);
    }
  }, [data]);

  const refreshBootstrap = async () => {
    const cached = loadOfflineBootstrap();
    const pending = loadPendingReportSyncQueue();
    setPendingSyncReports(pending);

    const mergePending = (payload: BootstrapPayload): BootstrapPayload => {
      if (pending.length === 0) return payload;
      const existingIds = new Set(payload.reports.map((r) => r.id));
      const unsynced = pending.filter((p) => !existingIds.has(p.id));
      return unsynced.length > 0
        ? { ...payload, reports: [...unsynced, ...payload.reports] }
        : payload;
    };

    if (cached && !data) {
      setData(mergePending(cached));
      setLoading(false);
    }

    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load KrishiVaani data');
      const payload = mergePending((await res.json()) as BootstrapPayload);
      setData(payload);
      saveOfflineBootstrap(payload);
      setLoadError(null);
    } catch (err) {
      if (cached) {
        setData(mergePending(cached));
        setLoadError(null);
      } else {
        setLoadError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshBootstrap();
    if (typeof navigator === 'undefined' || navigator.onLine) {
      syncPendingReports();
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);

  const handleUpdateProfile = async (updates: Partial<FarmerProfile>) => {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Could not save preferences');
    const json = await res.json();
    setData((prev) =>
      prev
        ? {
            ...prev,
            farmer: json.farmer,
            communityAlerts: json.communityAlerts,
          }
        : prev
    );
  };

  const handleSelectLanguage = async (lang: LanguageCode) => {
    if (!data) return;
    setData({ ...data, farmer: { ...data.farmer, preferredLanguage: lang } });
    await handleUpdateProfile({ preferredLanguage: lang });
  };

  const parseSafeJson = async (res: Response): Promise<Record<string, any>> => {
    const rawText = await res.text();
    if (!rawText) return {};
    try {
      return JSON.parse(rawText) as Record<string, any>;
    } catch {
      return {};
    }
  };

  const handleOpenOfflineFallbackForDraft = () => {
    const questionToAsk =
      draftDescription.trim() ||
      draftCropHint.trim() ||
      (language === 'hi' ? 'फसल की समस्या और देसी उपचार' : 'Crop problem and desi care');
    const offlineMatch = findOfflineAdvisoryMatch(questionToAsk, language, data);
    setAnalyzeError(null);
    setAnalysisSession({
      cropName: draftCropHint.trim() || offlineMatch.cropName,
      description: draftDescription.trim() || questionToAsk,
      media: draftMedia.map((m) => ({
        id: m.id,
        type: m.type,
        url: m.url,
        mimeType: m.mimeType,
        createdAt: new Date().toISOString(),
      })),
      analysis: offlineMatch.analysis,
      followUpMessages: [],
      savedReportId: null,
    });
    setScreen('analysis');
  };

  const handleAnalyzeCrop = async (overrideDescription?: string) => {
    const questionToAsk = (overrideDescription ?? draftDescription).trim();
    if (!questionToAsk && draftMedia.length === 0) return;

    if (overrideDescription !== undefined) {
      setDraftDescription(overrideDescription);
    }

    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('OFFLINE_FALLBACK');
      }
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: questionToAsk,
          cropHint: draftCropHint,
          language,
          media: draftMedia.map((m) => ({
            url: m.url,
            mimeType: m.mimeType,
            type: m.type,
          })),
        }),
      });
      const json = await parseSafeJson(res);
      if (!res.ok || !json.analysis) {
        throw new Error(
          json.error ||
            (language === 'hi'
              ? 'फसल की जांच अभी पूरी नहीं हो सकी। कृपया "दोबारा कोशिश करें" दबाएं।'
              : 'Could not complete crop analysis right now. Please tap Retry.')
        );
      }

      saveOfflineAnalysis(questionToAsk, json.analysis, language);

      setAnalysisSession({
        cropName: json.analysis.cropIdentified || draftCropHint || 'Crop',
        description: questionToAsk,
        media: json.media || [],
        analysis: json.analysis,
        followUpMessages: [],
        savedReportId: null,
      });
      setScreen('analysis');
    } catch (err) {
      const isNetworkOrOffline =
        isOffline ||
        (err instanceof Error &&
          (err.message === 'OFFLINE_FALLBACK' ||
            err.name === 'TypeError' ||
            err.message.toLowerCase().includes('fetch') ||
            err.message.toLowerCase().includes('network')));

      if (isNetworkOrOffline) {
        handleOpenOfflineFallbackForDraft();
      } else {
        setAnalyzeError(
          (err as Error).message ||
            (language === 'hi'
              ? 'फसल की जांच अभी पूरी नहीं हो सकी। कृपया दोबारा कोशिश करें।'
              : 'Could not complete crop analysis right now. Please try again.')
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveCurrentAnalysis = async (): Promise<CropReport | null> => {
    if (!analysisSession) return null;
    if (analysisSession.savedReportId && data) {
      return data.reports.find((r) => r.id === analysisSession.savedReportId) || null;
    }

    setIsSavingReport(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('OFFLINE_SAVE');
      }
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName: analysisSession.cropName,
          language,
          description: analysisSession.description,
          media: analysisSession.media,
          preliminaryAssessment: analysisSession.analysis,
          followUpMessages: analysisSession.followUpMessages,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save report');
      const saved: CropReport = json.report;

      setData((prev) => (prev ? { ...prev, reports: [saved, ...prev.reports] } : prev));
      setAnalysisSession((prev) => (prev ? { ...prev, savedReportId: saved.id } : prev));
      return saved;
    } catch (err) {
      const isNetworkOrOffline =
        isOffline ||
        (err instanceof Error &&
          (err.message === 'OFFLINE_SAVE' ||
            err.name === 'TypeError' ||
            err.message.toLowerCase().includes('fetch') ||
            err.message.toLowerCase().includes('network')));

      if (isNetworkOrOffline && data) {
        const nowIso = new Date().toISOString();
        const localSaved: CropReport = {
          id: `rep-local-${Date.now()}`,
          farmerId: data.farmer.id,
          farmerName: data.farmer.name,
          village: data.farmer.village,
          district: data.farmer.district,
          state: data.farmer.state,
          cropName: analysisSession.cropName,
          language,
          createdAt: nowIso,
          updatedAt: nowIso,
          description: analysisSession.description,
          media: analysisSession.media,
          preliminaryAssessment: analysisSession.analysis,
          followUpMessages: analysisSession.followUpMessages,
          timeline: [],
        };
        const nextQueue = queuePendingReportSync(localSaved);
        setPendingSyncReports(nextQueue);
        setData((prev) => (prev ? { ...prev, reports: [localSaved, ...prev.reports] } : prev));
        setAnalysisSession((prev) => (prev ? { ...prev, savedReportId: localSaved.id } : prev));
        return localSaved;
      }
      throw err;
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleSendFollowUp = async (replyText: string) => {
    if (!analysisSession) return;
    setIsSendingFollowUp(true);
    const farmerMsg: ConversationMessage = {
      id: `msg-${Date.now()}-f`,
      role: 'farmer',
      text: replyText,
      createdAt: new Date().toISOString(),
    };
    try {
      if (analysisSession.savedReportId) {
        const res = await fetch(`/api/reports/${analysisSession.savedReportId}/followup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ farmerReply: replyText, language }),
        });
        const json = await parseSafeJson(res);
        if (res.ok && json.report) {
          const updated: CropReport = json.report;
          setAnalysisSession((prev) =>
            prev ? { ...prev, followUpMessages: updated.followUpMessages } : prev
          );
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  reports: prev.reports.map((r) => (r.id === updated.id ? updated : r)),
                }
              : prev
          );
          return;
        }
        throw new Error(json.error || 'Follow-up error');
      } else {
        const res = await fetch('/api/ai/followup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cropName: analysisSession.cropName,
            initialDescription: analysisSession.description,
            assessmentSummary: analysisSession.analysis.spokenSummary,
            history: analysisSession.followUpMessages,
            farmerReply: replyText,
            language,
          }),
        });
        const json = await parseSafeJson(res);
        if (res.ok && json.reply) {
          const assistantMsg: ConversationMessage = {
            id: `msg-${Date.now()}-a`,
            role: 'assistant',
            text: json.reply,
            createdAt: new Date().toISOString(),
          };
          setAnalysisSession((prev) =>
            prev
              ? {
                  ...prev,
                  followUpMessages: [...prev.followUpMessages, farmerMsg, assistantMsg],
                  analysis: json.suggestExpert
                    ? { ...prev.analysis, recommendExpert: true }
                    : prev.analysis,
                }
              : prev
          );
          return;
        }
        throw new Error(json.error || 'Follow-up error');
      }
    } catch (err) {
      const msgText =
        err instanceof Error && err.message && err.message !== 'Follow-up error'
          ? err.message
          : language === 'hi'
          ? 'अभी AI से जुड़ने में थोड़ी दिक्कत आई। कृपया कुछ सेकंड बाद दोबारा पूछें या नजदीकी कृषि विशेषज्ञ से सलाह लें।'
          : 'Could not reach AI right now. Please try again in a few seconds or connect with an agricultural expert.';
      const fallbackAssistantMsg: ConversationMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        text: msgText,
        createdAt: new Date().toISOString(),
      };
      setAnalysisSession((prev) =>
        prev
          ? {
              ...prev,
              followUpMessages: [...prev.followUpMessages, farmerMsg, fallbackAssistantMsg],
            }
          : prev
      );
    } finally {
      setIsSendingFollowUp(false);
    }
  };

  const handleConnectExpertFromAnalysis = async () => {
    const saved = await handleSaveCurrentAnalysis();
    if (saved) {
      setExpertTargetReport(saved);
      setScreen('expert-connect');
    }
  };

  const handleShareFromAnalysis = async () => {
    const saved = await handleSaveCurrentAnalysis();
    if (saved) {
      setShareDraftReport(saved);
      setScreen('community');
    }
  };

  const handleUploadTimeline = async (
    reportId: string,
    payload: { note: string; mediaUrl?: string; mediaType: 'image' | 'video' }
  ) => {
    setIsComparingTimeline(true);
    try {
      const res = await fetch(`/api/reports/${reportId}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, language }),
      });
      const json = await res.json();
      if (res.ok && json.report) {
        const updated: CropReport = json.report;
        setData((prev) =>
          prev
            ? {
                ...prev,
                reports: prev.reports.map((r) => (r.id === updated.id ? updated : r)),
              }
            : prev
        );
      }
    } finally {
      setIsComparingTimeline(false);
    }
  };

  const handleSubmitExpertCase = async (payload: {
    reportId: string;
    consentApproved: boolean;
    farmerNote: string;
  }) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error(
        language === 'hi'
          ? 'आप अभी ऑफ़लाइन हैं। इंटरनेट जुड़ते ही आपकी रिपोर्ट सिंक होकर विशेषज्ञ को भेजी जा सकेगी।'
          : 'You are currently offline. Please sync your report once internet reconnects before sending to an expert.'
      );
    }

    let resolvedReportId = payload.reportId;
    if (resolvedReportId.startsWith('rep-local-')) {
      const localRep =
        data?.reports.find((r) => r.id === resolvedReportId) ||
        loadPendingReportSyncQueue().find((r) => r.id === resolvedReportId);
      if (localRep) {
        const repRes = await fetch('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cropName: localRep.cropName,
            language: localRep.language,
            description: localRep.description,
            media: localRep.media,
            preliminaryAssessment: localRep.preliminaryAssessment,
            followUpMessages: localRep.followUpMessages,
          }),
        });
        const repJson = await repRes.json();
        if (!repRes.ok) throw new Error(repJson.error || 'Could not sync offline report');
        resolvedReportId = repJson.report.id;
        setPendingSyncReports(removePendingReportSync(localRep.id));
      }
    }

    const res = await fetch('/api/expert-cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, reportId: resolvedReportId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Could not submit expert case');

    await refreshBootstrap();
    setSelectedExpertCaseId(json.expertCase.id);
    setScreen('expert-response');
  };

  const handleExpertUpdateStatus = async (caseId: string, status: ExpertCaseStatus) => {
    const res = await fetch(`/api/expert-cases/${caseId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleExpertRequestFollowUp = async (caseId: string, note: string) => {
    const res = await fetch(`/api/expert-cases/${caseId}/request-followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to request follow-up photos');
    await refreshBootstrap();
  };

  const handleExpertSubmitResponse = async (
    caseId: string,
    guidance: Omit<
      ExpertGuidance,
      'id' | 'expertId' | 'expertName' | 'expertTitle' | 'submittedAt' | 'isDemoResponse'
    >
  ) => {
    const res = await fetch(`/api/expert-cases/${caseId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(guidance),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to submit expert response');
    await refreshBootstrap();
  };

  const handleCreateCommunityPost = async (payload: {
    reportId?: string;
    isAnonymous: boolean;
    shareAudience: CommunityPost['shareAudience'];
    title: string;
    summary: string;
    cropName: string;
    symptoms: string[];
    mediaUrl?: string;
  }) => {
    const res = await fetch('/api/community/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleReportSimilar = async (postId: string) => {
    const res = await fetch(`/api/community/posts/${postId}/similar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reporterName: data?.farmer.name }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleReplyPost = async (postId: string, text: string) => {
    const res = await fetch(`/api/community/posts/${postId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleReportCommunityPost = async (postId: string) => {
    const res = await fetch(`/api/community/posts/${postId}/report`, {
      method: 'POST',
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fdfcf9] text-sm font-medium text-[#1a1c19]/70">
        Loading KrishiVaani...
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#fdfcf9] px-4 text-center">
        <p className="text-base font-semibold text-[#1a1c19]">
          Unable to load KrishiVaani ({loadError})
        </p>
        <button
          type="button"
          onClick={refreshBootstrap}
          className="min-h-[44px] rounded-[4px] bg-[#1b5e3a] px-5 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const isExpertMode = screen === 'expert-dashboard' || screen === 'expert-review';
  const showFarmerNav = screen !== 'welcome' && !isExpertMode;
  const farmerShortName = data.farmer.name.split('(')[0].trim();

  const toggleMainVoiceMic = () => {
    if (voice.isListening) {
      voice.stopListening();
      return;
    }
    if (screen !== 'home') {
      setScreen('home');
    }
    voice.startListening({
      onUpdate: (t) => setDraftDescription(t),
      onFinal: (spokenText) => handleAnalyzeCrop(spokenText),
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfcf9] text-[#1a1c19]">
      {/* Variation 6 Editorial Top Header */}
      <header className="border-b border-[#e0e2df] bg-[#fdfcf9] px-5 py-4 sm:px-8 sm:py-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="kv-meta">
              {language === 'hi' ? 'वॉइस-फर्स्ट कृषि सहायक' : 'Voice-First Agri Assistant'}
            </div>
            <button
              type="button"
              onClick={() => setScreen(isExpertMode ? 'expert-dashboard' : 'home')}
              className="mt-1 font-display text-3xl font-semibold leading-none tracking-tight text-[#1a1c19] sm:text-[2.2rem]"
            >
              {strings.brandName}
            </button>
          </div>

          {isExpertMode ? (
            <button
              type="button"
              onClick={() => setScreen('home')}
              className="min-h-[40px] rounded-[4px] bg-[#1b5e3a] px-4 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 hover:bg-[#13462b]"
            >
              {strings.farmerModeLabel}
            </button>
          ) : (
            <div className="text-right">
              <div className="kv-meta">
                {data.farmer.district} / India
              </div>
              <div className="mt-0.5 text-sm font-medium text-[#1a1c19] sm:text-base">
                {farmerShortName}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Editorial Split Grid */}
      <div
        className={`flex-1 grid grid-cols-1 ${
          showFarmerNav ? 'lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px]' : ''
        }`}
      >
        <main className="min-w-0 bg-[#fdfcf9]">
        {(isOffline || pendingSyncReports.length > 0) && (
          <div
            role="status"
            className="mx-auto mt-3 max-w-3xl px-4 sm:px-6"
          >
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#E7C697] bg-[#FDF6EB] px-4 py-2.5 text-center text-xs font-semibold text-[#78350F]">
              <span>
                {isOffline
                  ? language === 'hi'
                    ? `आप अभी ऑफ़लाइन हैं — सहेजी गई गाइड काम कर रही हैं${
                        pendingSyncReports.length > 0
                          ? ` (${pendingSyncReports.length} रिपोर्ट सिंक के लिए सुरक्षित)`
                          : '।'
                      }`
                    : `Offline mode — saved guides are ready${
                        pendingSyncReports.length > 0
                          ? ` (${pendingSyncReports.length} report queued to sync)`
                          : '.'
                      }`
                  : language === 'hi'
                  ? `${pendingSyncReports.length} ऑफ़लाइन रिपोर्ट सिंक के लिए तैयार है।`
                  : `${pendingSyncReports.length} offline report(s) ready to sync.`}
              </span>
              {!isOffline && pendingSyncReports.length > 0 && (
                <button
                  type="button"
                  onClick={syncPendingReports}
                  disabled={isSyncingPending}
                  className="rounded-lg bg-[#1B5E3A] px-3 py-1 text-xs font-bold text-white hover:bg-[#14472B] disabled:opacity-60"
                >
                  {isSyncingPending
                    ? language === 'hi'
                      ? 'सिंक हो रहा है...'
                      : 'Syncing...'
                    : language === 'hi'
                    ? 'अभी सिंक करें'
                    : 'Sync Now'}
                </button>
              )}
            </div>
          </div>
        )}
        {screen === 'welcome' && (
          <WelcomeScreen
            selectedLanguage={language}
            strings={strings}
            onSelectLanguage={handleSelectLanguage}
            onContinue={() => setScreen('home')}
            onPlayGreeting={() =>
              voice.speakText(
                language === 'hi'
                  ? 'कृषिवाणी में आपका स्वागत है। कृपया अपनी भाषा चुनें और आगे बढ़ें।'
                  : 'Welcome to KrishiVaani. Please select your language and tap continue.',
                'welcome-greeting'
              )
            }
          />
        )}

        {screen === 'home' && (
          <LiveFarmerScreen
            farmer={data.farmer}
            strings={strings}
            description={draftDescription}
            draftMedia={draftMedia}
            showTextBox={showHomeTextBox}
            isListening={voice.isListening}
            isTranscribing={voice.isTranscribing}
            isAnalyzing={isAnalyzing}
            analyzeError={analyzeError}
            voiceModeNote={voice.voiceModeNote}
            isPlayingAudio={voice.isPlayingAudio}
            onChangeDescription={setDraftDescription}
            onToggleLiveMic={toggleMainVoiceMic}
            onAddMedia={(item) => setDraftMedia((prev) => [...prev, item])}
            onRemoveMedia={(id) =>
              setDraftMedia((prev) => prev.filter((item) => item.id !== id))
            }
            onAnalyzeNow={() => handleAnalyzeCrop()}
            onOpenOfflineFallback={handleOpenOfflineFallbackForDraft}
            onNavigate={(s) => {
              if (s === 'history') setSelectedReportId(null);
              setScreen(s);
            }}
          />
        )}

        {(screen === 'assistant' || screen === 'upload') && (
          <VoiceAssistantAndUpload
            mode={screen}
            language={language}
            strings={strings}
            description={draftDescription}
            cropHint={draftCropHint}
            draftMedia={draftMedia}
            isListening={voice.isListening}
            isTranscribing={voice.isTranscribing}
            voiceModeNote={voice.voiceModeNote}
            isAnalyzing={isAnalyzing}
            analyzeError={analyzeError}
            isPlayingAudio={voice.isPlayingAudio}
            activeAudioId={voice.activeAudioId}
            onSpeakText={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onChangeDescription={setDraftDescription}
            onChangeCropHint={setDraftCropHint}
            onToggleListening={() =>
              voice.isListening
                ? voice.stopListening()
                : voice.startListening({
                    onUpdate: (t) => setDraftDescription(t),
                    onFinal: (spokenText) => handleAnalyzeCrop(spokenText),
                  })
            }
            onAddMedia={(item) => setDraftMedia((prev) => [...prev, item])}
            onRemoveMedia={(id) =>
              setDraftMedia((prev) => prev.filter((item) => item.id !== id))
            }
            onSubmitAnalyze={() => handleAnalyzeCrop()}
            onOpenOfflineFallback={handleOpenOfflineFallbackForDraft}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'analysis' && analysisSession && (
          <AnalysisResultScreen
            language={language}
            strings={strings}
            cropName={analysisSession.cropName}
            description={analysisSession.description}
            media={analysisSession.media}
            analysis={analysisSession.analysis}
            followUpMessages={analysisSession.followUpMessages}
            autoSpeak={voice.autoSpeak}
            isSaved={Boolean(analysisSession.savedReportId)}
            isSaving={isSavingReport}
            isSendingFollowUp={isSendingFollowUp}
            isListeningFollowUp={voice.isListening}
            isPlayingAudio={voice.isPlayingAudio}
            isGeneratingAudio={voice.isGeneratingAudio}
            activeAudioId={voice.activeAudioId}
            onPlayAudio={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onSaveReport={handleSaveCurrentAnalysis}
            onSendFollowUp={handleSendFollowUp}
            onToggleFollowUpMic={(onText, onFinal) =>
              voice.isListening
                ? voice.stopListening()
                : voice.startListening({ onUpdate: onText, onFinal })
            }
            onConnectExpert={handleConnectExpertFromAnalysis}
            onUploadAnother={() => setScreen('home')}
            onShareCommunity={handleShareFromAnalysis}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'history' && (
          <CropHistoryAndTimeline
            language={language}
            strings={strings}
            reports={data.reports}
            expertCases={data.expertCases}
            selectedReportId={selectedReportId}
            autoSpeak={voice.autoSpeak}
            isComparing={isComparingTimeline}
            isPlayingAudio={voice.isPlayingAudio}
            isGeneratingAudio={voice.isGeneratingAudio}
            activeAudioId={voice.activeAudioId}
            onSelectReport={setSelectedReportId}
            onUploadFollowUpTimeline={handleUploadTimeline}
            onOpenFollowUpChat={(rep) => {
              setAnalysisSession({
                cropName: rep.cropName,
                description: rep.description,
                media: rep.media,
                analysis: rep.preliminaryAssessment,
                followUpMessages: rep.followUpMessages,
                savedReportId: rep.id,
              });
              setScreen('analysis');
            }}
            onOpenExpertConnect={(rep) => {
              setExpertTargetReport(rep);
              setScreen('expert-connect');
            }}
            onOpenExpertResponse={(caseId) => {
              setSelectedExpertCaseId(caseId);
              setScreen('expert-response');
            }}
            onOpenShare={(rep) => {
              setShareDraftReport(rep);
              setScreen('community');
            }}
            onPlayAudio={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onStartNewCheck={() => setScreen('home')}
          />
        )}

        {screen === 'community' && (
          <CommunityNetwork
            language={language}
            strings={strings}
            farmer={data.farmer}
            posts={data.communityPosts}
            alerts={data.communityAlerts}
            reports={data.reports}
            expertCases={data.expertCases}
            shareDraftReport={shareDraftReport}
            isPlayingAudio={voice.isPlayingAudio}
            activeAudioId={voice.activeAudioId}
            onPlayAudio={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onClearShareDraft={() => setShareDraftReport(null)}
            onCreatePost={handleCreateCommunityPost}
            onReportSimilar={handleReportSimilar}
            onReplyPost={handleReplyPost}
            onReportPost={handleReportCommunityPost}
          />
        )}

        {(screen === 'expert-connect' ||
          screen === 'expert-status' ||
          screen === 'expert-response') && (
          <ExpertConnectFarmer
            mode={
              screen === 'expert-connect'
                ? 'connect'
                : screen === 'expert-response'
                ? 'response'
                : 'status'
            }
            language={language}
            strings={strings}
            expertProfile={data.expert}
            targetReport={expertTargetReport}
            expertCases={data.expertCases}
            selectedCaseId={selectedExpertCaseId}
            isPlayingAudio={voice.isPlayingAudio}
            isGeneratingAudio={voice.isGeneratingAudio}
            activeAudioId={voice.activeAudioId}
            onSelectCase={(id) => {
              setSelectedExpertCaseId(id);
              setScreen('expert-response');
            }}
            onSubmitExpertCase={handleSubmitExpertCase}
            onUploadFollowUpForReport={(repId) => {
              setSelectedReportId(repId);
              setScreen('history');
            }}
            onOpenDemoExpertPortal={() => setScreen('expert-dashboard')}
            onPlayAudio={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onBack={() =>
              screen === 'expert-response' ? setScreen('expert-status') : setScreen('home')
            }
          />
        )}

        {screen === 'profile' && (
          <FarmerProfileScreen
            farmer={data.farmer}
            strings={strings}
            isPlayingAudio={voice.isPlayingAudio}
            activeAudioId={voice.activeAudioId}
            onSpeakText={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onSaveProfile={handleUpdateProfile}
            onOpenExpertPortal={() => setScreen('expert-dashboard')}
          />
        )}

        {screen === 'new-crop-guide' && (
          <NewCropGuideScreen
            farmer={data.farmer}
            strings={strings}
            guide={desiGuide}
            savedOfflineGuides={savedOfflineGuides}
            lastGoalQuery={desiGuideQuery}
            followUpMessages={desiGuideFollowUps}
            autoSpeak={voice.autoSpeak}
            isGenerating={isGeneratingDesiGuide}
            error={desiGuideError}
            isListening={voice.isListening}
            isTranscribing={voice.isTranscribing}
            isSendingFollowUp={isSendingFollowUp}
            isPlayingAudio={voice.isPlayingAudio}
            isGeneratingAudio={voice.isGeneratingAudio}
            activeAudioId={voice.activeAudioId}
            onGenerateGuide={async (goalText, soilType, waterAvailability) => {
              setIsGeneratingDesiGuide(true);
              setDesiGuideError(null);
              try {
                if (typeof navigator !== 'undefined' && !navigator.onLine) {
                  throw new Error('OFFLINE_FALLBACK');
                }
                const res = await fetch('/api/ai/new-crop-guide', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    goalOrCrop: goalText,
                    soilType,
                    waterAvailability,
                    language,
                  }),
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Could not generate guide');
                saveOfflineDesiGuide(goalText, json.guide, language);
                setDesiGuide(json.guide);
                setDesiGuideQuery(goalText);
                setDesiGuideFollowUps([]);
              } catch (err) {
                const isNetworkOrOffline =
                  isOffline ||
                  (err instanceof Error &&
                    (err.message === 'OFFLINE_FALLBACK' ||
                      err.name === 'TypeError' ||
                      err.message.toLowerCase().includes('fetch') ||
                      err.message.toLowerCase().includes('network')));
                if (isNetworkOrOffline) {
                  const matched = findOfflineDesiGuideMatch(goalText, language);
                  setDesiGuide(matched.guide);
                  setDesiGuideQuery(goalText);
                  setDesiGuideFollowUps([]);
                } else {
                  setDesiGuideError((err as Error).message);
                }
              } finally {
                setIsGeneratingDesiGuide(false);
              }
            }}
            onOpenCachedGuide={(entry) => {
              setDesiGuideError(null);
              setDesiGuide(entry.guide);
              setDesiGuideQuery(entry.query);
              setDesiGuideFollowUps([]);
            }}
            onResetGuide={() => {
              voice.stopSpeaking();
              setDesiGuide(null);
              setDesiGuideFollowUps([]);
              setDesiGuideError(null);
            }}
            onToggleStarterMic={(onText, onFinal) =>
              voice.isListening
                ? voice.stopListening()
                : voice.startListening({ onUpdate: onText, onFinal })
            }
            onSendFollowUp={async (reply) => {
              if (!desiGuide) return;
              const userMsg: ConversationMessage = {
                id: `dfu-${Date.now()}`,
                role: 'farmer',
                text: reply,
                createdAt: new Date().toISOString(),
              };
              const updatedHistory = [...desiGuideFollowUps, userMsg];
              setDesiGuideFollowUps(updatedHistory);
              setIsSendingFollowUp(true);
              try {
                if (typeof navigator !== 'undefined' && !navigator.onLine) {
                  throw new Error('OFFLINE_FALLBACK');
                }
                const res = await fetch('/api/ai/followup', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    cropName: desiGuide.recommendedCrops[0]?.name || desiGuide.planTitle,
                    initialDescription: desiGuideQuery,
                    assessmentSummary: desiGuide.spokenSummary,
                    history: updatedHistory,
                    farmerReply: reply,
                    language,
                  }),
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Follow-up failed');
                const aiMsg: ConversationMessage = {
                  id: `dfu-ai-${Date.now()}`,
                  role: 'assistant',
                  text: json.reply,
                  createdAt: new Date().toISOString(),
                };
                setDesiGuideFollowUps([...updatedHistory, aiMsg]);
                if (voice.autoSpeak) {
                  voice.speakText(json.reply, `desi-msg-${aiMsg.id}`);
                }
              } catch {
                const offlineTip =
                  desiGuide.desiFormulations[0]?.howToMakeAndUse ||
                  desiGuide.yieldAndProfitTips[0] ||
                  desiGuide.spokenSummary;
                const fallbackText =
                  language === 'hi'
                    ? `ऑफ़लाइन सहेजी गई सलाह: ${offlineTip} इंटरनेट जुड़ते ही आप और विस्तार से पूछ सकते हैं।`
                    : `Saved offline tip: ${offlineTip} You can ask in more detail once internet reconnects.`;
                const aiMsg: ConversationMessage = {
                  id: `dfu-ai-${Date.now()}`,
                  role: 'assistant',
                  text: fallbackText,
                  createdAt: new Date().toISOString(),
                };
                setDesiGuideFollowUps([...updatedHistory, aiMsg]);
                if (voice.autoSpeak) {
                  voice.speakText(fallbackText, `desi-msg-${aiMsg.id}`);
                }
              } finally {
                setIsSendingFollowUp(false);
              }
            }}
            onToggleFollowUpMic={(onText, onFinal) =>
              voice.isListening
                ? voice.stopListening()
                : voice.startListening({ onUpdate: onText, onFinal })
            }
            onPlayAudio={voice.speakText}
            onStopAudio={voice.stopSpeaking}
            onBack={() => {
              voice.stopSpeaking();
              setScreen('home');
            }}
          />
        )}

        {screen === 'expert-dashboard' && (
          <ExpertDashboard
            strings={strings}
            expert={data.expert}
            cases={data.expertCases}
            onUpdateStatus={handleExpertUpdateStatus}
            onRequestFollowUp={handleExpertRequestFollowUp}
            onSubmitResponse={handleExpertSubmitResponse}
            onSwitchToFarmerApp={() => setScreen('home')}
          />
        )}
      </main>

      {/* Variation 6 Desktop Right Interaction & Navigation Pane */}
      {showFarmerNav && (
        <aside className="hidden border-l border-[#e0e2df] bg-white px-8 py-10 lg:flex lg:flex-col lg:justify-between lg:gap-8 xl:px-10 xl:py-12">
          <div>
            <div className="kv-meta mb-5">Main Navigation</div>
            <nav aria-label="Primary navigation" className="flex flex-col items-start gap-5">
              <button
                type="button"
                onClick={() => setScreen('home')}
                className={`text-left text-base font-medium transition-opacity ${
                  screen === 'home' || screen === 'assistant' || screen === 'upload' || screen === 'analysis'
                    ? 'font-semibold text-[#1b5e3a] opacity-100'
                    : 'text-[#1a1c19] opacity-60 hover:opacity-100'
                }`}
              >
                {strings.navHome}
              </button>
              <button
                type="button"
                onClick={() => setScreen('new-crop-guide')}
                className={`text-left text-base font-medium transition-opacity ${
                  screen === 'new-crop-guide'
                    ? 'font-semibold text-[#1b5e3a] opacity-100'
                    : 'text-[#1a1c19] opacity-60 hover:opacity-100'
                }`}
              >
                {strings.navNewCropGuide}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedReportId(null);
                  setScreen('history');
                }}
                className={`text-left text-base font-medium transition-opacity ${
                  screen === 'history' || screen === 'report-detail'
                    ? 'font-semibold text-[#1b5e3a] opacity-100'
                    : 'text-[#1a1c19] opacity-60 hover:opacity-100'
                }`}
              >
                {strings.navCrops}
              </button>
              <button
                type="button"
                onClick={() => setScreen('community')}
                className={`text-left text-base font-medium transition-opacity ${
                  screen === 'community'
                    ? 'font-semibold text-[#1b5e3a] opacity-100'
                    : 'text-[#1a1c19] opacity-60 hover:opacity-100'
                }`}
              >
                {strings.navCommunity}
              </button>
              <button
                type="button"
                onClick={() => setScreen('profile')}
                className={`text-left text-base font-medium transition-opacity ${
                  screen === 'profile'
                    ? 'font-semibold text-[#1b5e3a] opacity-100'
                    : 'text-[#1a1c19] opacity-60 hover:opacity-100'
                }`}
              >
                {strings.navProfile}
              </button>
            </nav>
          </div>

          <div className="mt-auto">
            <button
              type="button"
              onClick={toggleMainVoiceMic}
              disabled={isAnalyzing}
              aria-label={voice.isListening ? strings.tapToStop : strings.tapToSpeak}
              className={`w-full rounded-[4px] px-6 py-9 text-center text-white transition-colors disabled:opacity-60 ${
                voice.isListening
                  ? 'kv-listening-halo bg-[#B91C1C]'
                  : 'bg-[#1b5e3a] hover:bg-[#13462b]'
              }`}
            >
              {isAnalyzing ? (
                <Loader2 className="mx-auto mb-3.5 h-10 w-10 animate-spin" aria-hidden="true" />
              ) : voice.isListening ? (
                <MicOff className="mx-auto mb-3.5 h-10 w-10" aria-hidden="true" />
              ) : (
                <Mic className="mx-auto mb-3.5 h-10 w-10" aria-hidden="true" />
              )}
              <div className="text-lg font-bold leading-snug">
                {isAnalyzing
                  ? language === 'hi'
                    ? 'जवाब बन रहा है...'
                    : 'Thinking...'
                  : voice.isListening
                  ? strings.tapToStop
                  : strings.tapToSpeak}
              </div>
              <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/75">
                {voice.isTranscribing
                  ? language === 'hi'
                    ? 'आवाज़ समझ रहे हैं...'
                    : 'Transcribing voice...'
                  : voice.isListening
                  ? strings.listeningNow
                  : 'Press again to end'}
              </div>
            </button>
          </div>
        </aside>
      )}
      </div>

      {/* Variation 6 Editorial Footer */}
      {showFarmerNav && (
        <footer className="border-t border-[#e0e2df] bg-[#fdfcf9] px-5 py-4 pb-20 sm:px-8 sm:py-5 lg:pb-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={() => voice.setAutoSpeak((v) => !v)}
                aria-pressed={voice.autoSpeak}
                aria-label={voice.autoSpeak ? 'Mute auto voice' : 'Enable auto voice'}
                className="kv-meta inline-flex items-center gap-1.5 !opacity-90 hover:!opacity-100"
              >
                <span>Status:</span>
                <span className={voice.autoSpeak ? 'text-[#1b5e3a]' : 'text-[#78350F]'}>
                  ●{' '}
                  {language === 'hi'
                    ? voice.autoSpeak
                      ? 'Voice Active'
                      : 'Voice Muted'
                    : voice.autoSpeak
                    ? 'Voice Active'
                    : 'Voice Muted'}
                </span>
              </button>
              <div className="hidden sm:block kv-meta">
                {data.farmer.primaryCrops[0] || data.farmer.district}
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={() => {
                  if (screen !== 'home') {
                    setScreen('home');
                    setShowHomeTextBox(true);
                  } else {
                    setShowHomeTextBox((v) => !v);
                  }
                }}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#1a1c19] hover:text-[#1b5e3a] sm:text-sm"
              >
                <Keyboard className="h-4 w-4" aria-hidden="true" />
                <span>{language === 'hi' ? 'लिखकर पूछें' : 'Type instead'}</span>
              </button>

              <div className="flex items-center gap-1.5" role="group" aria-label="Language switch">
                {SUPPORTED_LANGUAGES.slice(0, 2).map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelectLanguage(lang.code)}
                    className={`border px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors ${
                      language === lang.code
                        ? 'border-[#1a1c19] bg-[#1a1c19] text-white'
                        : 'border-[#e0e2df] bg-transparent text-[#1a1c19] hover:border-[#1a1c19]'
                    }`}
                  >
                    {lang.code === 'hi' ? 'HIN' : 'ENG'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Fixed Mobile Bottom Thumb Navigation (< lg) */}
      {showFarmerNav && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-40 grid h-[60px] grid-cols-5 border-t border-[#e0e2df] bg-white/95 backdrop-blur-md lg:hidden"
        >
          <button
            type="button"
            onClick={() => setScreen('home')}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold ${
              screen === 'home' || screen === 'assistant' || screen === 'upload' || screen === 'analysis'
                ? 'text-[#1b5e3a]'
                : 'text-[#1a1c19]/65'
            }`}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-[64px]">{strings.navHome}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedReportId(null);
              setScreen('history');
            }}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold ${
              screen === 'history' ? 'text-[#1b5e3a]' : 'text-[#1a1c19]/65'
            }`}
          >
            <History className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-[64px]">{strings.navCrops}</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('community')}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold ${
              screen === 'community' ? 'text-[#1b5e3a]' : 'text-[#1a1c19]/65'
            }`}
          >
            <Users className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-[64px]">{strings.navCommunity}</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('expert-status')}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold ${
              screen === 'expert-status' || screen === 'expert-response' || screen === 'expert-connect'
                ? 'text-[#1b5e3a]'
                : 'text-[#1a1c19]/65'
            }`}
          >
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-[64px]">
              {language === 'hi' ? 'विशेषज्ञ' : 'Expert'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('profile')}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold ${
              screen === 'profile' ? 'text-[#1b5e3a]' : 'text-[#1a1c19]/65'
            }`}
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-[64px]">{strings.navProfile}</span>
          </button>
        </nav>
      )}
    </div>
  );
}
