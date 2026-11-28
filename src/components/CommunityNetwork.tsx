import {
  AlertTriangle,
  Check,
  Copy,
  Flag,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type {
  CommunityAlert,
  CommunityPost,
  CropReport,
  ExpertCase,
  FarmerProfile,
  LanguageCode,
} from '../shared/types';
import { buildWhatsAppShareText } from '../utils/agriLogic';
import { SpeakButton } from './AudioActionBar';

interface CommunityNetworkProps {
  language: LanguageCode;
  strings: UIStrings;
  farmer: FarmerProfile;
  posts: CommunityPost[];
  alerts: CommunityAlert[];
  reports: CropReport[];
  expertCases: ExpertCase[];
  shareDraftReport: CropReport | null;
  isPlayingAudio: boolean;
  activeAudioId: string | null;
  onPlayAudio: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onClearShareDraft: () => void;
  onCreatePost: (payload: {
    reportId?: string;
    isAnonymous: boolean;
    shareAudience: CommunityPost['shareAudience'];
    title: string;
    summary: string;
    cropName: string;
    symptoms: string[];
    mediaUrl?: string;
  }) => Promise<void>;
  onReportSimilar: (postId: string) => Promise<void>;
  onReplyPost: (postId: string, text: string) => Promise<void>;
  onReportPost: (postId: string) => Promise<void>;
}

export function CommunityNetwork({
  language,
  strings,
  farmer,
  posts,
  alerts,
  reports,
  expertCases,
  shareDraftReport,
  isPlayingAudio,
  activeAudioId,
  onPlayAudio,
  onStopAudio,
  onClearShareDraft,
  onCreatePost,
  onReportSimilar,
  onReplyPost,
  onReportPost,
}: CommunityNetworkProps) {
  const [activeTab, setActiveTab] = useState<'reports' | 'alerts'>(
    alerts.length > 0 && !shareDraftReport ? 'reports' : 'reports'
  );
  const [reportedPostIds, setReportedPostIds] = useState<string[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Share Composer state
  const [showComposer, setShowComposer] = useState(Boolean(shareDraftReport));
  const [selectedReportForShare, setSelectedReportForShare] = useState<CropReport | null>(
    shareDraftReport || reports[0] || null
  );
  const [shareAudience, setShareAudience] = useState<CommunityPost['shareAudience']>('community');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [customTitle, setCustomTitle] = useState(
    shareDraftReport
      ? `${shareDraftReport.cropName} — ${shareDraftReport.preliminaryAssessment.possibleCauses[0]?.name || 'फसल समस्या'}`
      : ''
  );
  const [customSummary, setCustomSummary] = useState(shareDraftReport?.description || '');
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  const activePost = posts.find((p) => p.id === selectedPostId) || null;

  const handleOpenShareWithReport = (rep: CropReport | null) => {
    setSelectedReportForShare(rep);
    if (rep) {
      setCustomTitle(
        `${rep.cropName} — ${rep.preliminaryAssessment.possibleCauses[0]?.name || rep.cropName}`
      );
      setCustomSummary(rep.description);
    }
    setShowComposer(true);
  };

  const handleCopyWhatsApp = async () => {
    if (!selectedReportForShare) return;
    const text = buildWhatsAppShareText(selectedReportForShare, language, isAnonymous);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(
        language === 'hi'
          ? 'WhatsApp संदेश कॉपी हो गया! अब आप किसी भी किसान समूह में पेस्ट कर सकते हैं।'
          : 'WhatsApp message copied! You can paste it in any farmer group.'
      );
    } catch {
      setCopiedMsg(text);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?report=${selectedReportForShare?.id || 'shared'}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedMsg(language === 'hi' ? 'रिपोर्ट लिंक कॉपी हो गया।' : 'Report link copied.');
    } catch {
      setCopiedMsg(shareUrl);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customSummary.trim() || isSubmittingPost) return;
    setIsSubmittingPost(true);
    try {
      await onCreatePost({
        reportId: selectedReportForShare?.id,
        isAnonymous: isAnonymous || shareAudience === 'anonymous',
        shareAudience,
        title: customTitle.trim(),
        summary: customSummary.trim(),
        cropName: selectedReportForShare?.cropName || 'फसल (Crop)',
        symptoms: selectedReportForShare?.preliminaryAssessment.symptomsObserved || [],
        mediaUrl: selectedReportForShare?.media[0]?.url,
      });
      setShowComposer(false);
      onClearShareDraft();
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const msg = replyText.trim();
    setReplyText('');
    await onReplyPost(postId, msg);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1C241B] sm:text-3xl">
            {strings.communityTitle}
          </h1>
          <p className="mt-1 text-sm text-[#4D5A4B]">
            {language === 'hi'
              ? 'साथी किसानों के साथ फसल समस्याएं साझा करें और अपने जिले की सूचनाएं देखें।'
              : 'Share crop observations with fellow farmers and view regional notices.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenShareWithReport(reports[0] || null)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14472B]"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>{strings.shareCommunityBtn}</span>
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex rounded-xl bg-[#E7ECE2] p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reports'}
          onClick={() => setActiveTab('reports')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'reports'
              ? 'bg-white text-[#1C241B] shadow-xs'
              : 'text-[#4D5A4B] hover:text-[#1C241B]'
          }`}
        >
          {strings.sharedReportsTab} ({posts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'alerts'}
          onClick={() => setActiveTab('alerts')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'alerts'
              ? 'bg-white text-[#1C241B] shadow-xs'
              : 'text-[#4D5A4B] hover:text-[#1C241B]'
          }`}
        >
          {strings.communityAlertsTab} ({alerts.length})
        </button>
      </div>

      {/* Share Report Modal / Inline Panel */}
      {showComposer && (
        <section className="space-y-4 rounded-3xl border border-[#1B5E3A] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1C241B]">{strings.shareTitle}</h2>
            <button
              type="button"
              onClick={() => {
                setShowComposer(false);
                onClearShareDraft();
              }}
              className="min-h-[40px] rounded-lg px-3 text-sm font-semibold text-[#4D5A4B] hover:bg-[#F7F8F5]"
            >
              ✕
            </button>
          </div>

          {reports.length > 0 && (
            <div>
              <label htmlFor="share-report-select" className="block text-xs font-semibold text-[#4D5A4B]">
                {language === 'hi' ? 'साझा करने के लिए रिपोर्ट चुनें' : 'Select crop report to share'}
              </label>
              <select
                id="share-report-select"
                value={selectedReportForShare?.id || ''}
                onChange={(e) => {
                  const found = reports.find((r) => r.id === e.target.value) || null;
                  handleOpenShareWithReport(found);
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] bg-white px-3.5 text-sm"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.cropName} — {new Date(r.createdAt).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sharing Audience Buttons */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: 'community' as const, label: strings.shareGroup },
              { id: 'friends' as const, label: strings.shareFriends },
              { id: 'whatsapp' as const, label: strings.shareWhatsApp },
              { id: 'anonymous' as const, label: strings.shareAnonymous },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setShareAudience(opt.id);
                  if (opt.id === 'anonymous') setIsAnonymous(true);
                }}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  shareAudience === opt.id
                    ? 'border-[#1B5E3A] bg-[#EEF4EC] text-[#143622]'
                    : 'border-[#DCE3D5] bg-[#F7F8F5] text-[#1C241B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <form onSubmit={handlePublishPost} className="space-y-3">
            <div>
              <label htmlFor="share-title" className="block text-xs font-semibold text-[#4D5A4B]">
                {language === 'hi' ? 'शीर्षक' : 'Title'}
              </label>
              <input
                id="share-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={language === 'hi' ? 'फसल की समस्या लिखें' : 'Summary title'}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="share-summary" className="block text-xs font-semibold text-[#4D5A4B]">
                {language === 'hi' ? 'विवरण' : 'Observation details'}
              </label>
              <textarea
                id="share-summary"
                rows={3}
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-3 text-sm"
              />
            </div>

            <label className="flex min-h-[44px] items-center gap-2.5 text-xs font-medium text-[#354233]">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-4 w-4 accent-[#1B5E3A]"
              />
              <span>
                {language === 'hi'
                  ? 'मेरी व्यक्तिगत पहचान गुप्त रखें (बिना नाम साझा करें)'
                  : 'Hide my name and share anonymously (privacy protected)'}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isSubmittingPost || !customTitle.trim() || !customSummary.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-50"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{strings.shareGroup}</span>
              </button>

              {selectedReportForShare && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-[#EEF4EC] px-4 py-2 text-xs font-semibold text-[#143622]"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>{strings.shareWhatsApp}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-xs font-semibold text-[#1C241B]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{strings.copyLink}</span>
                  </button>
                </>
              )}
            </div>

            {copiedMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-[#EEF4EC] p-3 text-xs font-medium text-[#143622]">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copiedMsg}</span>
              </div>
            )}
          </form>
        </section>
      )}

      {/* Tab 1: Community Alerts */}
      {activeTab === 'alerts' && (
        <section className="space-y-4">
          {!farmer.communityAlertsOptIn ? (
            <div className="rounded-3xl border border-[#DCE3D5] bg-white p-6 text-sm text-[#4D5A4B]">
              {language === 'hi'
                ? 'आपने प्रोफ़ाइल में क्षेत्रीय सूचनाएं बंद कर रखी हैं। आप प्रोफ़ाइल से इसे चालू कर सकते हैं।'
                : 'Regional community alerts are turned off in your Profile preferences.'}
            </div>
          ) : alerts.length === 0 ? (
            <div className="rounded-3xl border border-[#DCE3D5] bg-white p-6 text-sm text-[#4D5A4B]">
              {language === 'hi'
                ? 'अभी आपके चुने हुए क्षेत्र में कोई सामूहिक सूचना दर्ज नहीं है।'
                : 'No recurring regional crop observations reported in your selected area yet.'}
            </div>
          ) : (
            alerts.map((alert) => {
              const advisory = language === 'hi' ? alert.advisoryTextHi : alert.advisoryTextEn;
              const disclaimer = language === 'hi' ? alert.disclaimerHi : alert.disclaimerEn;
              return (
                <div
                  key={alert.id}
                  className="space-y-3 rounded-3xl border border-[#E7C697] bg-[#FDF6EB] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-base font-bold text-[#78350F]">
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                      <span>
                        {alert.district}, {alert.state} · {alert.cropName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#78350F] tabular-nums">
                        {alert.reportCount}{' '}
                        {language === 'hi' ? 'किसानों के अवलोकन' : 'farmer observations'}
                      </span>
                      <SpeakButton
                        text={`${alert.district} ${alert.cropName}। ${advisory} ${disclaimer}`}
                        audioId={`alert-${alert.id}`}
                        label={strings.listenShortBtn}
                        isPlaying={isPlayingAudio}
                        activeAudioId={activeAudioId}
                        onPlay={onPlayAudio}
                        onStop={onStopAudio}
                      />
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[#78350F]">{advisory}</p>
                  <div className="flex items-start gap-2 rounded-2xl bg-white/80 p-3 text-xs text-[#4D5A4B]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E3A]" aria-hidden="true" />
                    <span>{disclaimer}</span>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* Tab 2: Shared Crop Reports */}
      {activeTab === 'reports' && (
        <section className="space-y-4">
          {posts.map((post) => {
            const isExpanded = activePost?.id === post.id;
            const isExpertVerified = Boolean(
              post.reportId &&
                expertCases.some(
                  (c) => c.reportId === post.reportId && c.status === 'completed'
                )
            );
            const hasReported = reportedPostIds.includes(post.id);
            return (
              <article
                key={post.id}
                className="space-y-4 rounded-3xl border border-[#DCE3D5] bg-white p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  {post.mediaUrl && (
                    <img
                      src={post.mediaUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="h-32 w-full rounded-2xl object-cover border border-[#DCE3D5] sm:w-44 shrink-0"
                    />
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4D5A4B]">
                      <span className="font-semibold text-[#1C241B]">{post.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.cropName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isExpertVerified ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {isExpertVerified
                          ? language === 'hi'
                            ? 'विशेषज्ञ सत्यापित केस (डेमो)'
                            : 'Expert-Verified Case (Demo)'
                          : language === 'hi'
                          ? 'किसान अवलोकन (विशेषज्ञ द्वारा अपुष्ट)'
                          : 'Farmer Observation (Unverified)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#1C241B]">{post.title}</h2>
                      <SpeakButton
                        text={`${post.authorName}। ${post.title}। ${post.summary}`}
                        audioId={`post-${post.id}`}
                        label={strings.listenShortBtn}
                        isPlaying={isPlayingAudio}
                        activeAudioId={activeAudioId}
                        onPlay={onPlayAudio}
                        onStop={onStopAudio}
                      />
                    </div>
                    <p className="text-sm leading-relaxed text-[#354233]">{post.summary}</p>

                    {post.symptoms.length > 0 && (
                      <div className="text-xs text-[#4D5A4B]">
                        {language === 'hi' ? 'लक्षण: ' : 'Symptoms: '}
                        {post.symptoms.join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7ECE2] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReportSimilar(post.id)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2 text-xs font-semibold text-[#1B5E3A] hover:border-[#1B5E3A] hover:bg-[#EEF4EC] tabular-nums"
                    >
                      <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {strings.similarSymptomsBtn} ({post.similarReportsCount})
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hasReported}
                      onClick={async () => {
                        await onReportPost(post.id);
                        setReportedPostIds((prev) => [...prev, post.id]);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4D5A4B] hover:bg-[#F7F8F5] disabled:opacity-60"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {hasReported
                          ? language === 'hi'
                            ? 'समीक्षा के लिए रिपोर्ट किया गया'
                            : 'Reported for review'
                          : language === 'hi'
                          ? 'रिपोर्ट करें'
                          : 'Report'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPostId(isExpanded ? null : post.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#4D5A4B] hover:bg-[#F7F8F5] tabular-nums"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {post.replies.length}{' '}
                      {language === 'hi' ? 'किसान टिप्पणियाँ' : 'farmer replies'}
                    </span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-[#E7ECE2] pt-3">
                    {post.replies.map((rep) => (
                      <div key={rep.id} className="flex items-start justify-between gap-2 rounded-2xl bg-[#F7F8F5] p-3.5 text-sm">
                        <div>
                          <div className="text-xs font-semibold text-[#4D5A4B]">
                            {rep.authorName} · {rep.district}
                          </div>
                          <p className="mt-1 text-[#1C241B]">{rep.text}</p>
                        </div>
                        <SpeakButton
                          text={`${rep.authorName}। ${rep.text}`}
                          audioId={`rep-comment-${rep.id}`}
                          label={strings.listenShortBtn}
                          isPlaying={isPlayingAudio}
                          activeAudioId={activeAudioId}
                          onPlay={onPlayAudio}
                          onStop={onStopAudio}
                        />
                      </div>
                    ))}

                    <form
                      onSubmit={(e) => handleReplySubmit(e, post.id)}
                      className="flex flex-col gap-2 sm:flex-row"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={
                          language === 'hi'
                            ? 'अपना अनुभव या सुझाव लिखें...'
                            : 'Share your experience or reply...'
                        }
                        className="min-h-[44px] flex-1 rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={!replyText.trim()}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{strings.sendBtn}</span>
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
