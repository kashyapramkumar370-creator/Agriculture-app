import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Share2,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type {
  ConversationMessage,
  CropAnalysisResult,
  LanguageCode,
  MediaAttachment,
} from '../shared/types';
import { buildFullSpokenReportScript } from '../utils/agriLogic';
import { AudioActionBar, SpeakButton } from './AudioActionBar';

interface AnalysisResultScreenProps {
  language: LanguageCode;
  strings: UIStrings;
  cropName: string;
  description: string;
  media: MediaAttachment[];
  analysis: CropAnalysisResult;
  followUpMessages: ConversationMessage[];
  autoSpeak: boolean;
  isSaved: boolean;
  isSaving: boolean;
  isSendingFollowUp: boolean;
  isListeningFollowUp: boolean;
  isPlayingAudio: boolean;
  isGeneratingAudio: boolean;
  activeAudioId: string | null;
  onPlayAudio: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onSaveReport: () => void;
  onSendFollowUp: (reply: string) => Promise<void>;
  onToggleFollowUpMic: (onText: (t: string) => void, onFinal: (t: string) => void) => void;
  onConnectExpert: () => void;
  onUploadAnother: () => void;
  onShareCommunity: () => void;
  onBack: () => void;
}

export function AnalysisResultScreen({
  language,
  strings,
  cropName,
  description,
  media,
  analysis,
  followUpMessages,
  autoSpeak,
  isSaved,
  isSaving,
  isSendingFollowUp,
  isListeningFollowUp,
  isPlayingAudio,
  isGeneratingAudio,
  activeAudioId,
  onPlayAudio,
  onStopAudio,
  onSaveReport,
  onSendFollowUp,
  onToggleFollowUpMic,
  onConnectExpert,
  onUploadAnother,
  onShareCommunity,
  onBack,
}: AnalysisResultScreenProps) {
  const [replyInput, setReplyInput] = useState('');
  const autoSpokenKeyRef = useRef<string | null>(null);
  const lastSpokenReplyIdRef = useRef<string | null>(null);
  const isHi = language === 'hi';

  const fullSpokenScript = useMemo(
    () => buildFullSpokenReportScript(analysis, language),
    [analysis, language]
  );

  // Auto-speak complete answer when new analysis is displayed
  useEffect(() => {
    const key = `${cropName}:${analysis.spokenSummary}`;
    if (autoSpeak && fullSpokenScript && autoSpokenKeyRef.current !== key) {
      autoSpokenKeyRef.current = key;
      onPlayAudio(fullSpokenScript, 'analysis-full');
    }
  }, [analysis.spokenSummary, autoSpeak, cropName, fullSpokenScript, onPlayAudio]);

  // Auto-speak new assistant follow-up replies
  useEffect(() => {
    const last = followUpMessages[followUpMessages.length - 1];
    if (
      autoSpeak &&
      last &&
      last.role === 'assistant' &&
      lastSpokenReplyIdRef.current !== last.id
    ) {
      lastSpokenReplyIdRef.current = last.id;
      onPlayAudio(last.text, last.id);
    }
  }, [autoSpeak, followUpMessages, onPlayAudio]);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim() || isSendingFollowUp) return;
    const text = replyInput.trim();
    setReplyInput('');
    await onSendFollowUp(text);
  };

  const causesText = analysis.possibleCauses
    .map((c) => `${c.name}। ${c.explanation}`)
    .join(' ');
  const nextStepsText = analysis.practicalNextSteps.join(' ');
  const preventiveText = analysis.preventiveMeasures.join(' ');
  const safetyText = analysis.safetyPrecautions.join(' ');

  return (
    <div className="kv-enter mx-auto max-w-4xl space-y-5 px-4 py-5 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm font-medium text-[#1C241B] hover:bg-[#F7F8F5]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.backBtn}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!isSaved ? (
            <button
              type="button"
              onClick={onSaveReport}
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-60"
            >
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              <span>{strings.saveReportBtn}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5E3A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{strings.savedNotice}</span>
            </span>
          )}

          <button
            type="button"
            onClick={onShareCommunity}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1C241B] hover:bg-[#F7F8F5]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{strings.shareCommunityBtn}</span>
          </button>
        </div>
      </div>

      {/* Main Answer + Full Spoken Playback */}
      <section className="kv-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="text-xs font-semibold text-[#B45309]">{strings.preliminaryBadge}</div>
        <h1 className="text-2xl font-bold text-[#1C241B] sm:text-3xl">
          {analysis.cropIdentified || cropName}
        </h1>

        <p className="text-base leading-relaxed text-[#1C241B] sm:text-lg">
          {analysis.spokenSummary}
        </p>

        <AudioActionBar
          text={fullSpokenScript}
          audioId="analysis-full"
          language={language}
          strings={strings}
          isPlaying={isPlayingAudio}
          isGenerating={isGeneratingAudio}
          activeAudioId={activeAudioId}
          onPlay={onPlayAudio}
          onStop={onStopAudio}
          label={strings.playFullAudioBtn}
        />

        {media.length > 0 && (
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
            {media.map((m) => (
              <div
                key={m.id}
                className="overflow-hidden rounded-2xl border border-[#DCE3D5] bg-[#F7F8F5]"
              >
                {m.type === 'video' ? (
                  <video src={m.url} controls className="h-32 w-full object-cover" />
                ) : (
                  <img
                    src={m.url}
                    alt={m.caption || analysis.cropIdentified}
                    referrerPolicy="no-referrer"
                    className="h-32 w-full object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Honest Expert Referral Banner when needed */}
      {analysis.recommendExpert && (
        <section className="space-y-4 rounded-3xl border border-[#E7C697] bg-[#FDF6EB] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#B45309]" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-[#78350F]">{strings.uncertaintyTitle}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#78350F]">
                  {analysis.uncertaintyReason ||
                    (isHi
                      ? 'सटीक सलाह के लिए अपने नजदीकी कृषि डॉक्टर से पुष्टि कराना सबसे सुरक्षित रहेगा।'
                      : 'For complete certainty, connecting with an agricultural expert is recommended.')}
                </p>
              </div>
            </div>
            <SpeakButton
              text={
                strings.uncertaintyTitle +
                '। ' +
                (analysis.uncertaintyReason || '')
              }
              audioId="analysis-uncertainty"
              label={strings.listenShortBtn}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onConnectExpert}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B]"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>{strings.connectExpertBtn}</span>
            </button>

            <a
              href="#followup-chat-box"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D4B483] bg-white px-4 py-2.5 text-sm font-semibold text-[#78350F] hover:bg-[#FAF3E6]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{strings.askAnotherBtn}</span>
            </a>

            <button
              type="button"
              onClick={onUploadAnother}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D4B483] bg-white px-4 py-2.5 text-sm font-semibold text-[#78350F] hover:bg-[#FAF3E6]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{strings.uploadAnotherBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* Simple Section-by-Section Guidance (each with a Speak button) */}
      <section className="kv-card divide-y divide-[#E7ECE2] rounded-3xl">
        {analysis.possibleCauses.length > 0 && (
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1C241B]">{strings.possibleCausesLabel}</h2>
              <SpeakButton
                text={causesText}
                audioId="sec-causes"
                label={strings.listenShortBtn}
                isPlaying={isPlayingAudio}
                activeAudioId={activeAudioId}
                onPlay={onPlayAudio}
                onStop={onStopAudio}
              />
            </div>
            <div className="mt-3 space-y-3">
              {analysis.possibleCauses.map((cause, idx) => (
                <div key={idx} className="rounded-2xl bg-[#F7F8F5] p-4">
                  <div className="text-sm font-bold text-[#1C241B]">{cause.name}</div>
                  <p className="mt-1 text-sm text-[#354233]">{cause.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 divide-y divide-[#E7ECE2] md:grid-cols-2 md:divide-x md:divide-y-0">
          {analysis.practicalNextSteps.length > 0 && (
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1C241B]">{strings.nextStepsLabel}</h2>
                <SpeakButton
                  text={nextStepsText}
                  audioId="sec-steps"
                  label={strings.listenShortBtn}
                  isPlaying={isPlayingAudio}
                  activeAudioId={activeAudioId}
                  onPlay={onPlayAudio}
                  onStop={onStopAudio}
                />
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#354233]">
                {analysis.practicalNextSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {analysis.preventiveMeasures.length > 0 && (
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1C241B]">{strings.preventiveLabel}</h2>
                <SpeakButton
                  text={preventiveText}
                  audioId="sec-prev"
                  label={strings.listenShortBtn}
                  isPlaying={isPlayingAudio}
                  activeAudioId={activeAudioId}
                  onPlay={onPlayAudio}
                  onStop={onStopAudio}
                />
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#354233]">
                {analysis.preventiveMeasures.map((pm, i) => (
                  <li key={i}>{pm}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-[#FFFBEB] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#78350F]">{strings.safetyLabel}</h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#78350F]">
                  {analysis.safetyPrecautions.map((sp, i) => (
                    <li key={i}>{sp}</li>
                  ))}
                </ul>
              </div>
            </div>
            <SpeakButton
              text={safetyText}
              audioId="sec-safety"
              label={strings.listenShortBtn}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>
        </div>

        <div className="p-5 text-xs text-[#4D5A4B] sm:px-6">
          <span className="font-semibold text-[#1C241B]">{strings.sourceLabel}:</span>{' '}
          {analysis.credibleSourceNote}
        </div>
      </section>

      {/* Conversational Follow-up Section WITH Direct Voice Mic Input */}
      <section
        id="followup-chat-box"
        className="space-y-4 rounded-3xl border border-[#DCE3D5] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1C241B]">{strings.followUpQuestionsLabel}</h2>
          {analysis.followUpQuestions.length > 0 && (
            <SpeakButton
              text={analysis.followUpQuestions.join(' ')}
              audioId="sec-questions"
              label={isHi ? 'सवाल सुनें' : 'Hear questions'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          )}
        </div>

        {analysis.followUpQuestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {analysis.followUpQuestions.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setReplyInput(q)}
                className="min-h-[44px] rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-3.5 py-2 text-left text-xs font-medium text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {description && (
            <div className="rounded-2xl bg-[#EEF4EC] p-3.5 text-sm text-[#143622]">
              <div className="text-xs font-semibold text-[#1B5E3A]">
                {isHi ? 'आपका सवाल' : 'Your question'}
              </div>
              <p className="mt-1">{description}</p>
            </div>
          )}

          {followUpMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-4 text-sm ${
                msg.role === 'farmer'
                  ? 'ml-4 bg-[#EEF4EC] text-[#143622] sm:ml-8'
                  : 'mr-4 border border-[#DCE3D5] bg-[#FAFBF9] text-[#1C241B] sm:mr-8'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4D5A4B]">
                  {msg.role === 'farmer' ? (isHi ? 'आप' : 'You') : strings.brandName}
                </span>
                {msg.role === 'assistant' && (
                  <SpeakButton
                    text={msg.text}
                    audioId={msg.id}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    onStop={onStopAudio}
                  />
                )}
              </div>
              <p className="mt-1.5 leading-relaxed">{msg.text}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmitReply} className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              onToggleFollowUpMic(
                (t) => setReplyInput(t),
                async (finalText) => {
                  if (finalText.trim()) {
                    setReplyInput('');
                    await onSendFollowUp(finalText.trim());
                  }
                }
              )
            }
            aria-label={isListeningFollowUp ? strings.tapToStop : strings.tapToSpeak}
            className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 ${
              isListeningFollowUp ? 'bg-[#B91C1C]' : 'bg-[#1B5E3A] hover:bg-[#14472B]'
            }`}
          >
            {isListeningFollowUp ? (
              <>
                <MicOff className="h-4 w-4" aria-hidden="true" />
                <span>{strings.tapToStop}</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'बोलकर पूछें' : 'Speak'}</span>
              </>
            )}
          </button>

          <input
            type="text"
            value={replyInput}
            onChange={(e) => setReplyInput(e.target.value)}
            placeholder={
              isHi
                ? 'माइक दबाकर बोलें या यहाँ लिखें...'
                : 'Tap Speak or type your follow-up question...'
            }
            className="min-h-[48px] flex-1 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2.5 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSendingFollowUp || !replyInput.trim()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{strings.sendBtn}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
