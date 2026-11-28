import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Loader2,
  Minus,
  Share2,
  Stethoscope,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type { CropReport, ExpertCase, LanguageCode, ProgressStatus } from '../shared/types';
import { buildFullSpokenReportScript } from '../utils/agriLogic';
import { AudioActionBar, SpeakButton } from './AudioActionBar';

interface CropHistoryAndTimelineProps {
  language: LanguageCode;
  strings: UIStrings;
  reports: CropReport[];
  expertCases: ExpertCase[];
  selectedReportId: string | null;
  autoSpeak: boolean;
  isComparing: boolean;
  isPlayingAudio: boolean;
  isGeneratingAudio: boolean;
  activeAudioId: string | null;
  onSelectReport: (id: string | null) => void;
  onUploadFollowUpTimeline: (
    reportId: string,
    payload: { note: string; mediaUrl?: string; mediaType: 'image' | 'video' }
  ) => Promise<void>;
  onOpenFollowUpChat: (report: CropReport) => void;
  onOpenExpertConnect: (report: CropReport) => void;
  onOpenExpertResponse: (caseId: string) => void;
  onOpenShare: (report: CropReport) => void;
  onPlayAudio: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onStartNewCheck: () => void;
}

function getStatusMeta(status: ProgressStatus, strings: UIStrings) {
  switch (status) {
    case 'improving':
      return { label: strings.statusImproving, color: 'text-[#15803D]', Icon: TrendingUp };
    case 'worsening':
      return { label: strings.statusWorsening, color: 'text-[#B91C1C]', Icon: TrendingDown };
    case 'no_change':
      return { label: strings.statusNoChange, color: 'text-[#B45309]', Icon: Minus };
    case 'unable_to_determine':
      return { label: strings.statusUnable, color: 'text-[#4D5A4B]', Icon: HelpCircle };
    default:
      return { label: strings.statusInitial, color: 'text-[#1B5E3A]', Icon: CheckCircle2 };
  }
}

export function CropHistoryAndTimeline({
  language,
  strings,
  reports,
  expertCases,
  selectedReportId,
  autoSpeak,
  isComparing,
  isPlayingAudio,
  isGeneratingAudio,
  activeAudioId,
  onSelectReport,
  onUploadFollowUpTimeline,
  onOpenFollowUpChat,
  onOpenExpertConnect,
  onOpenExpertResponse,
  onOpenShare,
  onPlayAudio,
  onStopAudio,
  onStartNewCheck,
}: CropHistoryAndTimelineProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpMediaUrl, setFollowUpMediaUrl] = useState<string | undefined>();
  const [followUpMediaType, setFollowUpMediaType] = useState<'image' | 'video'>('image');
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const lastTimelineLenRef = useRef<number>(0);

  const selectedReport = reports.find((r) => r.id === selectedReportId) || null;
  const linkedExpertCase = selectedReport?.expertCaseId
    ? expertCases.find((c) => c.id === selectedReport.expertCaseId)
    : undefined;

  useEffect(() => {
    if (!selectedReport) {
      lastTimelineLenRef.current = 0;
      return;
    }
    const len = selectedReport.timeline.length;
    if (lastTimelineLenRef.current > 0 && len > lastTimelineLenRef.current && autoSpeak) {
      const latest = selectedReport.timeline[len - 1];
      if (latest) {
        onPlayAudio(
          `${latest.note}। ${latest.comparisonSummary}`,
          `tl-${latest.id}`
        );
      }
    }
    lastTimelineLenRef.current = len;
  }, [autoSpeak, onPlayAudio, selectedReport]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    reader.onload = () => {
      setFollowUpMediaUrl(String(reader.result));
      setFollowUpMediaType(isVideo ? 'video' : 'image');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTimelineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    if (!followUpMediaUrl && !followUpNote.trim()) {
      setTimelineError(
        language === 'hi'
          ? 'कृपया नई फोटो/वीडियो चुनें या बदलाव का विवरण लिखें।'
          : 'Please attach a follow-up photo/video or write a brief observation.'
      );
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setTimelineError(
        language === 'hi'
          ? 'तस्वीरों की एआई तुलना के लिए इंटरनेट आवश्यक है। कृपया इंटरनेट आने पर पुनः प्रयास करें।'
          : 'Internet is required for AI photo timeline comparison. Please retry once connected.'
      );
      return;
    }
    setTimelineError(null);
    await onUploadFollowUpTimeline(selectedReport.id, {
      note: followUpNote.trim(),
      mediaUrl: followUpMediaUrl,
      mediaType: followUpMediaType,
    });
    setFollowUpNote('');
    setFollowUpMediaUrl(undefined);
  };

  if (!selectedReport) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1C241B] sm:text-3xl">
              {strings.cropHistoryTitle}
            </h1>
            <p className="mt-1 text-sm text-[#4D5A4B]">
              {language === 'hi'
                ? 'अपनी पिछली फसल रिपोर्ट देखें और समय के साथ सुधार की तुलना करें।'
                : 'Revisit your saved crop reports and compare progress over time.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewCheck}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14472B]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{strings.uploadPhotoVideo}</span>
          </button>
        </div>

        {reports.length === 0 ? (
          <div className="rounded-3xl border border-[#DCE3D5] bg-white p-8 text-center">
            <p className="text-base font-semibold text-[#1C241B]">
              {language === 'hi' ? 'अभी कोई फसल रिपोर्ट नहीं है।' : 'No crop reports saved yet.'}
            </p>
            <button
              type="button"
              onClick={onStartNewCheck}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {strings.tapToSpeak}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reports.map((rep) => {
              const latestTimeline = rep.timeline[rep.timeline.length - 1];
              const meta = getStatusMeta(latestTimeline?.progressStatus || 'initial', strings);
              const StatusIcon = meta.Icon;
              const thumb = rep.media[0]?.url;

              return (
                <div
                  key={rep.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#DCE3D5] bg-white transition-colors hover:border-[#1B5E3A]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectReport(rep.id)}
                    className="flex w-full gap-4 p-5 text-left"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={rep.cropName}
                        referrerPolicy="no-referrer"
                        className="h-24 w-24 shrink-0 rounded-2xl object-cover border border-[#DCE3D5]"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4EC] text-xs font-semibold text-[#1B5E3A]">
                        {rep.cropName}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="truncate text-lg font-bold text-[#1C241B]">{rep.cropName}</h2>
                        <ChevronRight className="h-5 w-5 shrink-0 text-[#4D5A4B]" aria-hidden="true" />
                      </div>
                      <div className="mt-1 text-xs text-[#4D5A4B] tabular-nums">
                        {new Date(rep.createdAt).toLocaleDateString()} · {rep.timeline.length}{' '}
                        {language === 'hi' ? 'अपडेट' : 'updates'}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-[#354233]">{rep.description}</p>
                      <div className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${meta.color}`}>
                        <StatusIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center justify-between border-t border-[#E7ECE2] px-5 py-2.5">
                    <SpeakButton
                      text={`${rep.cropName}। ${rep.preliminaryAssessment.spokenSummary}`}
                      audioId={`card-${rep.id}`}
                      label={strings.listenShortBtn}
                      isPlaying={isPlayingAudio}
                      activeAudioId={activeAudioId}
                      onPlay={onPlayAudio}
                      onStop={onStopAudio}
                    />
                    <button
                      type="button"
                      onClick={() => onSelectReport(rep.id)}
                      className="min-h-[40px] text-xs font-semibold text-[#1B5E3A] hover:underline"
                    >
                      {language === 'hi' ? 'पूरी रिपोर्ट खोलें' : 'Open full report'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectReport(null)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm font-medium text-[#1C241B] hover:bg-[#F7F8F5]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.cropHistoryTitle}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenFollowUpChat(selectedReport)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1C241B] hover:bg-[#F7F8F5]"
          >
            <span>{strings.askAnotherBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenShare(selectedReport)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1C241B] hover:bg-[#F7F8F5]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{strings.shareCommunityBtn}</span>
          </button>
        </div>
      </div>

      {/* Report Summary Header */}
      <section className="space-y-4 rounded-3xl border border-[#DCE3D5] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs text-[#4D5A4B] tabular-nums">
              {new Date(selectedReport.createdAt).toLocaleDateString()} · {selectedReport.village},{' '}
              {selectedReport.district}
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#1C241B] sm:text-3xl">
              {selectedReport.cropName}
            </h1>
          </div>

          {linkedExpertCase ? (
            <button
              type="button"
              onClick={() => onOpenExpertResponse(linkedExpertCase.id)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14472B]"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>
                {linkedExpertCase.status === 'completed'
                  ? language === 'hi'
                    ? 'विशेषज्ञ सलाह देखें'
                    : 'View Expert Guidance'
                  : language === 'hi'
                  ? 'विशेषज्ञ केस स्थिति'
                  : 'Expert Case Status'}
              </span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenExpertConnect(selectedReport)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14472B]"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>{strings.connectExpertBtn}</span>
            </button>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#354233]">
          <span className="font-semibold text-[#1C241B]">
            {language === 'hi' ? 'किसान विवरण: ' : 'Farmer Description: '}
          </span>
          {selectedReport.description}
        </p>

        <AudioActionBar
          text={buildFullSpokenReportScript(selectedReport.preliminaryAssessment, language)}
          audioId={`rep-${selectedReport.id}`}
          language={language}
          strings={strings}
          isPlaying={isPlayingAudio}
          isGenerating={isGeneratingAudio}
          activeAudioId={activeAudioId}
          onPlay={onPlayAudio}
          onStop={onStopAudio}
          label={strings.playFullAudioBtn}
        />
      </section>

      {/* Crop Health Progress Timeline */}
      <section className="space-y-5 rounded-3xl border border-[#DCE3D5] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1C241B]">{strings.timelineTitle}</h2>

        <div className="space-y-5">
          {selectedReport.timeline.map((entry, idx) => {
            const meta = getStatusMeta(entry.progressStatus, strings);
            const StatusIcon = meta.Icon;
            return (
              <div
                key={entry.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E7ECE2] bg-[#FAFBF9] p-4 sm:flex-row"
              >
                {entry.mediaUrl && (
                  <div className="sm:w-44 shrink-0 overflow-hidden rounded-xl border border-[#DCE3D5] bg-white">
                    {entry.mediaType === 'video' ? (
                      <video src={entry.mediaUrl} controls className="h-32 w-full object-cover" />
                    ) : (
                      <img
                        src={entry.mediaUrl}
                        alt={`Timeline entry ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-32 w-full object-cover"
                      />
                    )}
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#4D5A4B] tabular-nums">
                      {new Date(entry.date).toLocaleDateString()} · #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${meta.color}`}>
                        <StatusIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                      <SpeakButton
                        text={`${meta.label}। ${entry.note}। ${entry.comparisonSummary}`}
                        audioId={`tl-${entry.id}`}
                        label={strings.listenShortBtn}
                        isPlaying={isPlayingAudio}
                        activeAudioId={activeAudioId}
                        onPlay={onPlayAudio}
                        onStop={onStopAudio}
                      />
                    </div>
                  </div>
                  <p className="text-sm font-medium text-[#1C241B]">{entry.note}</p>
                  <p className="text-sm text-[#354233]">{entry.comparisonSummary}</p>
                  <div className="text-xs text-[#4D5A4B]">{entry.confidenceNote}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Upload Follow-up Photo for AI Comparison */}
        <form onSubmit={handleTimelineSubmit} className="space-y-4 border-t border-[#E7ECE2] pt-5">
          <h3 className="text-base font-bold text-[#1C241B]">{strings.uploadFollowUpBtn}</h3>
          <p className="text-xs text-[#4D5A4B]">
            {language === 'hi'
              ? 'पुरानी और नई तस्वीर की तुलना करके फसल की स्थिति (सुधार / बढ़ोतरी / स्पष्ट नहीं) देखें।'
              : 'Upload a new photo or video of the same crop so AI can compare changes over time.'}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2 text-sm font-semibold text-[#1C241B] hover:border-[#1B5E3A]"
            >
              <Camera className="h-4 w-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>
                {strings.chooseImageBtn} / {language === 'hi' ? 'वीडियो' : 'Video'}
              </span>
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFilePick}
              className="hidden"
            />
          </div>

          {followUpMediaUrl && (
            <div className="w-48 overflow-hidden rounded-xl border border-[#DCE3D5]">
              {followUpMediaType === 'video' ? (
                <video src={followUpMediaUrl} controls className="h-28 w-full object-cover" />
              ) : (
                <img
                  src={followUpMediaUrl}
                  alt="New follow-up preview"
                  referrerPolicy="no-referrer"
                  className="h-28 w-full object-cover"
                />
              )}
            </div>
          )}

          <div>
            <label htmlFor="timeline-note" className="block text-xs font-semibold text-[#4D5A4B]">
              {language === 'hi' ? 'आज खेत की स्थिति बताएं' : 'Describe what changed today'}
            </label>
            <input
              id="timeline-note"
              type="text"
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'जैसे: नए पत्ते हरे आ रहे हैं या दाग अभी भी हैं...'
                  : 'e.g. New leaves look greener or spots remain...'
              }
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
            />
          </div>

          {timelineError && <p className="text-xs font-medium text-[#B91C1C]">{timelineError}</p>}

          <button
            type="submit"
            disabled={isComparing}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-60"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{strings.comparingText}</span>
              </>
            ) : (
              <span>{strings.uploadFollowUpBtn}</span>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
