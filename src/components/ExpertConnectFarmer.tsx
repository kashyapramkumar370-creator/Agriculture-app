import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type {
  CropReport,
  ExpertCase,
  ExpertProfile,
  LanguageCode,
} from '../shared/types';
import { AudioActionBar, SpeakButton } from './AudioActionBar';

interface ExpertConnectFarmerProps {
  mode: 'connect' | 'status' | 'response';
  language: LanguageCode;
  strings: UIStrings;
  expertProfile: ExpertProfile;
  targetReport: CropReport | null;
  expertCases: ExpertCase[];
  selectedCaseId: string | null;
  isPlayingAudio: boolean;
  isGeneratingAudio: boolean;
  activeAudioId: string | null;
  onSelectCase: (caseId: string) => void;
  onSubmitExpertCase: (payload: {
    reportId: string;
    consentApproved: boolean;
    farmerNote: string;
  }) => Promise<void>;
  onUploadFollowUpForReport: (reportId: string) => void;
  onOpenDemoExpertPortal?: () => void;
  onPlayAudio: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onBack: () => void;
}

export function ExpertConnectFarmer({
  mode,
  language,
  strings,
  expertProfile,
  targetReport,
  expertCases,
  selectedCaseId,
  isPlayingAudio,
  isGeneratingAudio,
  activeAudioId,
  onSelectCase,
  onSubmitExpertCase,
  onUploadFollowUpForReport,
  onOpenDemoExpertPortal,
  onPlayAudio,
  onStopAudio,
  onBack,
}: ExpertConnectFarmerProps) {
  const [consentChecked, setConsentChecked] = useState(false);
  const [farmerNote, setFarmerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedCase =
    expertCases.find((c) => c.id === selectedCaseId) || expertCases[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetReport) return;
    if (!consentChecked) {
      setSubmitError(
        language === 'hi'
          ? 'आगे बढ़ने के लिए कृपया जानकारी साझा करने की सहमति चुनें।'
          : 'Please tick the consent box before submitting your case.'
      );
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onSubmitExpertCase({
        reportId: targetReport.id,
        consentApproved: true,
        farmerNote,
      });
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'connect' && targetReport) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm font-medium text-[#1C241B]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.backBtn}</span>
        </button>

        <section className="space-y-5 rounded-3xl border border-[#DCE3D5] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4EC] text-[#1B5E3A]">
                <Stethoscope className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#1C241B]">{strings.expertConnectTitle}</h1>
                <p className="mt-1 text-sm text-[#4D5A4B]">{strings.expertConnectNotice}</p>
              </div>
            </div>
            <SpeakButton
              text={`${strings.expertConnectTitle}। ${strings.expertConnectNotice}। ${strings.consentCheckboxLabel}`}
              audioId="expert-connect-guide"
              label={strings.listenShortBtn}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>

          <div className="space-y-2 rounded-2xl bg-[#F7F8F5] p-4 text-sm">
            <div className="font-bold text-[#1C241B]">
              {targetReport.cropName} · {targetReport.district}
            </div>
            <p className="text-[#354233]">{targetReport.description}</p>
            <div className="text-xs text-[#4D5A4B]">
              {targetReport.media.length}{' '}
              {language === 'hi' ? 'फोटो/वीडियो संलग्न किए जाएंगे' : 'photo/video attachments included'}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="expert-farmer-note" className="block text-xs font-semibold text-[#4D5A4B]">
                {language === 'hi'
                  ? 'विशेषज्ञ के लिए अतिरिक्त जानकारी (वैकल्पिक)'
                  : 'Additional note for the agricultural expert (optional)'}
              </label>
              <textarea
                id="expert-farmer-note"
                rows={3}
                value={farmerNote}
                onChange={(e) => setFarmerNote(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'जैसे: पिछली सिंचाई या खाद की जानकारी...'
                    : 'e.g. Recent irrigation, fertilizer applied, weather...'
                }
                className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-3 text-sm"
              />
            </div>

            <label className="flex min-h-[48px] items-start gap-3 rounded-2xl border border-[#DCE3D5] bg-[#FAFBF9] p-4 text-sm text-[#1C241B]">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#1B5E3A]"
              />
              <span>{strings.consentCheckboxLabel}</span>
            </label>

            {submitError && <p className="text-xs font-semibold text-[#B91C1C]">{submitError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B5E3A] px-6 py-3 text-base font-semibold text-white hover:bg-[#14472B] disabled:opacity-60"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>{strings.submitToExpertBtn}</span>
            </button>
          </form>
        </section>
      </div>
    );
  }

  if (mode === 'response' && selectedCase) {
    const guidance = selectedCase.expertResponses[0];
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm font-medium text-[#1C241B]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.expertCasesTitle}</span>
        </button>

        <section className="space-y-4 rounded-3xl border border-[#DCE3D5] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={expertProfile.avatarUrl}
                alt={expertProfile.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-2xl object-cover border border-[#DCE3D5]"
              />
              <div>
                <h1 className="text-xl font-bold text-[#1C241B]">
                  {guidance?.expertName || expertProfile.name}
                </h1>
                <p className="text-xs text-[#4D5A4B]">
                  {guidance?.expertTitle || expertProfile.title}
                </p>
              </div>
            </div>
            <div className="text-xs font-semibold text-[#1B5E3A]">
              {selectedCase.cropName} ·{' '}
              {selectedCase.status === 'completed'
                ? language === 'hi'
                  ? 'विशेषज्ञ सलाह प्राप्त (डेमो)'
                  : 'Guidance Received (Demo)'
                : selectedCase.status === 'needs_followup'
                ? language === 'hi'
                  ? 'अतिरिक्त फोटो आवश्यक'
                  : 'More Photos Requested'
                : language === 'hi'
                ? 'समीक्षा लंबित'
                : 'Awaiting Expert Review'}
            </div>
          </div>

          {!guidance ? (
            <div className="space-y-3 rounded-2xl bg-[#FDF6EB] p-5 text-sm text-[#78350F]">
              {selectedCase.status === 'needs_followup' && selectedCase.followUpRequestNote ? (
                <>
                  <p className="font-semibold">
                    {language === 'hi'
                      ? 'कृषि विशेषज्ञ ने आपसे अतिरिक्त जानकारी / साफ फोटो मांगी है:'
                      : 'The agricultural expert requested additional photos or details:'}
                  </p>
                  <p>{selectedCase.followUpRequestNote}</p>
                  <button
                    type="button"
                    onClick={() => onUploadFollowUpForReport(selectedCase.reportId)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>{strings.uploadFollowUpBtn}</span>
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {language === 'hi'
                      ? 'आपका केस डेमो विशेषज्ञ डैशबोर्ड पर भेज दिया गया है। आप प्रोफ़ाइल से या नीचे दिए बटन से डेमो विशेषज्ञ पोर्टल खोलकर इसका जवाब दे सकते हैं।'
                      : 'Your case is waiting in the Demo Expert Dashboard queue. You can open the Demo Expert Portal below or from Profile to review and respond.'}
                  </p>
                  {onOpenDemoExpertPortal && (
                    <button
                      type="button"
                      onClick={onOpenDemoExpertPortal}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D4B483] bg-white px-4 py-2 text-xs font-bold text-[#78350F] hover:bg-[#FAF3E6]"
                    >
                      {language === 'hi' ? 'डेमो विशेषज्ञ पोर्टल खोलें' : 'Open Demo Expert Portal'}
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <AudioActionBar
                text={guidance.audioSummaryText}
                audioId={`exp-resp-${guidance.id}`}
                language={language}
                strings={strings}
                isPlaying={isPlayingAudio}
                isGenerating={isGeneratingAudio}
                activeAudioId={activeAudioId}
                onPlay={onPlayAudio}
                onStop={onStopAudio}
                label={
                  language === 'hi' ? 'विशेषज्ञ की पूरी सलाह सुनें' : 'Listen to Expert Guidance'
                }
              />

              <div className="divide-y divide-[#E7ECE2] rounded-2xl border border-[#E7ECE2]">
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      {language === 'hi' ? 'विशेषज्ञ अवलोकन' : 'Verified Observations'}
                    </div>
                    <p className="mt-1 text-sm text-[#1C241B]">{guidance.verifiedObservations}</p>
                  </div>
                  <SpeakButton
                    text={guidance.verifiedObservations}
                    audioId={`exp-obs-${guidance.id}`}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    onStop={onStopAudio}
                  />
                </div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      {language === 'hi' ? 'संभावित पहचान' : 'Possible Diagnosis'}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1C241B]">
                      {guidance.possibleDiagnosis}
                    </p>
                  </div>
                  <SpeakButton
                    text={guidance.possibleDiagnosis}
                    audioId={`exp-diag-${guidance.id}`}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    onStop={onStopAudio}
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      {strings.nextStepsLabel}
                    </div>
                    <SpeakButton
                      text={guidance.recommendedNextSteps.join(' ')}
                      audioId={`exp-steps-${guidance.id}`}
                      label={strings.listenShortBtn}
                      isPlaying={isPlayingAudio}
                      activeAudioId={activeAudioId}
                      onPlay={onPlayAudio}
                      onStop={onStopAudio}
                    />
                  </div>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#354233]">
                    {guidance.recommendedNextSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      {language === 'hi' ? 'उपचार व सावधानियां' : 'Treatment & Safety Instructions'}
                    </div>
                    <p className="mt-1 text-sm text-[#354233]">{guidance.treatmentGuidance}</p>
                    <p className="mt-2 text-sm font-medium text-[#78350F]">
                      {guidance.safetyInstructions}
                    </p>
                  </div>
                  <SpeakButton
                    text={`${guidance.treatmentGuidance} ${guidance.safetyInstructions}`}
                    audioId={`exp-treat-${guidance.id}`}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    onStop={onStopAudio}
                  />
                </div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      {language === 'hi' ? 'फॉलो-अप निर्देश' : 'Follow-up Instructions'}
                    </div>
                    <p className="mt-1 text-sm text-[#354233]">{guidance.followUpInstructions}</p>
                  </div>
                  <SpeakButton
                    text={guidance.followUpInstructions}
                    audioId={`exp-fu-${guidance.id}`}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    onStop={onStopAudio}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUploadFollowUpForReport(selectedCase.reportId)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{strings.uploadFollowUpBtn}</span>
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Case Status List
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C241B] sm:text-3xl">
            {strings.expertCasesTitle}
          </h1>
          <p className="mt-1 text-sm text-[#4D5A4B]">{strings.expertDemoNote}</p>
        </div>
      </div>

      <div className="space-y-4">
        {expertCases.map((c) => {
          const isCompleted = c.status === 'completed';
          const statusSpeech = isCompleted
            ? language === 'hi'
              ? `${c.cropName} की विशेषज्ञ सलाह उपलब्ध है। ${c.expertResponses[0]?.audioSummaryText || ''}`
              : `Expert guidance ready for ${c.cropName}. ${c.expertResponses[0]?.audioSummaryText || ''}`
            : language === 'hi'
            ? `${c.cropName} का केस अभी जांच में है।`
            : `${c.cropName} case is currently under review.`;
          return (
            <div
              key={c.id}
              className="flex w-full flex-col justify-between gap-4 rounded-3xl border border-[#DCE3D5] bg-white p-5 hover:border-[#1B5E3A] sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => onSelectCase(c.id)}
                className="flex flex-1 items-start gap-4 text-left"
              >
                {c.media[0]?.url && (
                  <img
                    src={c.media[0].url}
                    alt={c.cropName}
                    referrerPolicy="no-referrer"
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover border border-[#DCE3D5]"
                  />
                )}
                <div>
                  <div className="text-lg font-bold text-[#1C241B]">{c.cropName}</div>
                  <div className="mt-1 text-xs text-[#4D5A4B] tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString()} · {c.farmerDistrict}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[#354233]">
                    {c.farmerVoiceTranscript}
                  </p>
                </div>
              </button>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <SpeakButton
                  text={statusSpeech}
                  audioId={`exp-case-${c.id}`}
                  label={strings.listenShortBtn}
                  isPlaying={isPlayingAudio}
                  activeAudioId={activeAudioId}
                  onPlay={onPlayAudio}
                  onStop={onStopAudio}
                />

                <button
                  type="button"
                  onClick={() => onSelectCase(c.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5"
                >
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#15803D]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      <span>
                        {language === 'hi' ? 'सलाह उपलब्ध' : 'Response Ready'}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309]">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                      <span>
                        {c.status === 'needs_followup'
                          ? language === 'hi'
                            ? 'नई फोटो आवश्यक'
                            : 'Follow-up Needed'
                          : c.status === 'active'
                          ? language === 'hi'
                            ? 'समीक्षा जारी'
                            : 'In Review'
                          : language === 'hi'
                          ? 'प्रतीक्षा में'
                          : 'Pending'}
                      </span>
                    </span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
