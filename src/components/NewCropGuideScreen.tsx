import {
  ArrowLeft,
  Check,
  Copy,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sprout,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type {
  ConversationMessage,
  DesiCropPlanResult,
  FarmerProfile,
} from '../shared/types';
import { buildFullDesiGuideScript } from '../utils/agriLogic';
import type { CachedDesiGuideEntry } from '../utils/offlineCache';
import { AudioActionBar, SpeakButton } from './AudioActionBar';

interface NewCropGuideScreenProps {
  farmer: FarmerProfile;
  strings: UIStrings;
  guide: DesiCropPlanResult | null;
  savedOfflineGuides: CachedDesiGuideEntry[];
  lastGoalQuery: string;
  followUpMessages: ConversationMessage[];
  autoSpeak: boolean;
  isGenerating: boolean;
  error: string | null;
  isListening: boolean;
  isTranscribing: boolean;
  isSendingFollowUp: boolean;
  isPlayingAudio: boolean;
  isGeneratingAudio: boolean;
  activeAudioId: string | null;
  onGenerateGuide: (goalText: string, soilType?: string, waterAvailability?: string) => void;
  onOpenCachedGuide: (entry: CachedDesiGuideEntry) => void;
  onResetGuide: () => void;
  onToggleStarterMic: (onText: (t: string) => void, onFinal: (t: string) => void) => void;
  onSendFollowUp: (reply: string) => Promise<void>;
  onToggleFollowUpMic: (onText: (t: string) => void, onFinal: (t: string) => void) => void;
  onPlayAudio: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onBack: () => void;
}

export function NewCropGuideScreen({
  farmer,
  strings,
  guide,
  savedOfflineGuides,
  lastGoalQuery,
  followUpMessages,
  autoSpeak,
  isGenerating,
  error,
  isListening,
  isTranscribing,
  isSendingFollowUp,
  isPlayingAudio,
  isGeneratingAudio,
  activeAudioId,
  onGenerateGuide,
  onOpenCachedGuide,
  onResetGuide,
  onToggleStarterMic,
  onSendFollowUp,
  onToggleFollowUpMic,
  onPlayAudio,
  onStopAudio,
  onBack,
}: NewCropGuideScreenProps) {
  const isHi = farmer.preferredLanguage === 'hi';
  const [customGoal, setCustomGoal] = useState('');
  const [showTextBox, setShowTextBox] = useState(false);
  const [soilType, setSoilType] = useState(isHi ? 'सामान्य दोमट मिट्टी' : 'Loamy normal soil');
  const [waterType, setWaterType] = useState(isHi ? 'सामान्य सिंचाई उपलब्ध' : 'Moderate irrigation');
  const [followUpInput, setFollowUpInput] = useState('');
  const [copiedGuide, setCopiedGuide] = useState(false);
  const autoPlayedRef = useRef<string | null>(null);

  const fullScript = guide ? buildFullDesiGuideScript(guide, farmer.preferredLanguage) : '';

  const handleCopyGuide = async () => {
    if (!guide) return;
    const shareText = [
      `KrishiVaani — ${guide.planTitle}`,
      '',
      guide.spokenSummary,
      '',
      isHi ? '1. उपयुक्त फसलें:' : '1. Recommended Crops:',
      ...guide.recommendedCrops.map((c) => `- ${c.name} (${c.seasonAndDuration}): ${c.whyBest} ${c.profitPotential}`),
      '',
      isHi ? '2. असली बीज व सामग्री स्रोत:' : '2. Seed & Input Sources:',
      ...guide.seedAndInputSources.map((s, idx) => `${idx + 1}. ${s}`),
      '',
      isHi ? '3. देसी खाद व घोल:' : '3. Desi Formulations:',
      ...guide.desiFormulations.map((f) => `- ${f.name}: ${f.ingredients} | ${f.howToMakeAndUse}`),
    ].join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const el = document.createElement('textarea');
        el.value = shareText;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedGuide(true);
      window.setTimeout(() => setCopiedGuide(false), 2500);
    } catch {
      // Ignore clipboard failure silently in restricted contexts
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [guide]);

  useEffect(() => {
    if (!guide) return;
    const key = `${guide.planTitle}-${lastGoalQuery}`;
    if (autoSpeak && autoPlayedRef.current !== key && guide.spokenSummary) {
      autoPlayedRef.current = key;
      const t = window.setTimeout(() => {
        onPlayAudio(fullScript || guide.spokenSummary, `desi-guide-full-${guide.planTitle.slice(0, 12)}`);
      }, 280);
      return () => window.clearTimeout(t);
    }
  }, [guide, lastGoalQuery, autoSpeak, fullScript, onPlayAudio]);

  const soilChoices = isHi
    ? ['सामान्य दोमट मिट्टी', 'काली / भारी मिट्टी', 'रेतीली / हल्की मिट्टी']
    : ['Loamy normal soil', 'Black / clay soil', 'Sandy / light soil'];

  const waterChoices = isHi
    ? ['पर्याप्त पानी (सिंचाई)', 'सामान्य सिंचाई उपलब्ध', 'कम पानी / बारिश आधारित']
    : ['Good irrigation', 'Moderate irrigation', 'Rainfed / low water'];

  const handleSendFollowUpClick = async () => {
    const trimmed = followUpInput.trim();
    if (!trimmed || isSendingFollowUp) return;
    setFollowUpInput('');
    await onSendFollowUp(trimmed);
  };

  if (!guide) {
    return (
      <div className="kv-enter mx-auto max-w-2xl space-y-5 px-4 py-5 pb-24 sm:px-6 md:pb-12">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1C241B] transition-colors hover:border-[#1B5E3A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isHi ? 'वापस जाएं' : 'Back'}</span>
          </button>

          <SpeakButton
            text={
              isHi
                ? 'नमस्ते किसान भाई। अगर आप पहली बार कोई नई फसल शुरू कर रहे हैं, तो नीचे हरा माइक दबाकर बोलें। हम बिना केमिकल के शुद्ध देसी तरीके से बीज से लेकर मंडी कमाई तक पूरी गाइड बोलकर बताएंगे।'
                : 'Namaste. Tap the green microphone and tell us what you want to grow for a complete 100 percent desi chemical-free farming plan.'
            }
            audioId="new-crop-intro"
            label={isHi ? 'सुनें' : 'Listen'}
            isPlaying={isPlayingAudio}
            activeAudioId={activeAudioId}
            onPlay={onPlayAudio}
            onStop={onStopAudio}
          />
        </div>

        <section className="kv-card flex flex-col items-center rounded-3xl px-5 py-7 text-center sm:px-8 sm:py-9">
          <p className="text-xs font-semibold text-[#1B5E3A]">
            {isHi ? '100% देसी व बिना केमिकल खेती गाइड' : '100% Desi Chemical-Free Crop Mentor'}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#1C241B] sm:text-3xl text-balance">
            {isHi ? 'नए किसान के लिए देसी फसल गाइड' : 'Beginner Desi Crop Mentor'}
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-[#4D5A4B]">
            {isHi
              ? 'कौन सी फसल उगाएं और बिना केमिकल के बढ़िया मुनाफा कैसे कमाएं — बोलकर पूछें।'
              : 'Speak what you want to grow to get a complete chemical-free guide from seed to profit.'}
          </p>

          {/* Voice-First Green Mic Button */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() =>
                onToggleStarterMic(
                  (text) => setCustomGoal(text),
                  (finalText) => {
                    if (finalText.trim()) {
                      onGenerateGuide(finalText, soilType, waterType);
                    }
                  }
                )
              }
              aria-label={isListening ? (isHi ? 'बोलना पूरा हुआ' : 'Done speaking') : isHi ? 'बोलकर पूछें' : 'Speak your goal'}
              className={`flex h-36 w-36 flex-col items-center justify-center rounded-full text-white shadow-sm transition-transform active:scale-95 ${
                isListening
                  ? 'kv-listening-halo bg-[#B91C1C]'
                  : 'bg-[#1B5E3A] ring-8 ring-[#DCEBD9] hover:bg-[#14472B]'
              } disabled:opacity-60`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-11 w-11 animate-spin" aria-hidden="true" />
                  <span className="mt-2 px-3 text-xs font-bold">
                    {isHi ? 'गाइड बन रही है...' : 'Preparing...'}
                  </span>
                </>
              ) : isListening ? (
                <>
                  <MicOff className="h-11 w-11" aria-hidden="true" />
                  <span className="mt-2 px-3 text-xs font-bold">
                    {isHi ? 'बोलना पूरा हुआ' : 'Done Speaking'}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-12 w-12" aria-hidden="true" />
                  <span className="mt-2 px-3 text-xs font-bold leading-tight">
                    {isHi ? 'बोलकर बताएं' : 'Tap to Speak'}
                  </span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2 text-xs font-semibold text-[#1B5E3A]" aria-live="polite">
              {(isListening || isPlayingAudio) && (
                <span className="inline-flex h-4 items-center gap-1" aria-hidden="true">
                  <span className={`kv-wave-bar h-3.5 w-1 rounded-full ${isListening ? 'bg-[#B91C1C]' : 'bg-[#1B5E3A]'}`} />
                  <span className={`kv-wave-bar kv-wave-bar-delay-1 h-4 w-1 rounded-full ${isListening ? 'bg-[#B91C1C]' : 'bg-[#1B5E3A]'}`} />
                  <span className={`kv-wave-bar kv-wave-bar-delay-2 h-3 w-1 rounded-full ${isListening ? 'bg-[#B91C1C]' : 'bg-[#1B5E3A]'}`} />
                </span>
              )}
              <span>
                {isTranscribing
                  ? isHi
                    ? 'आपकी आवाज़ समझ रहे हैं...'
                    : 'Understanding your voice...'
                  : isListening
                  ? isHi
                    ? 'सुन रहे हैं — बोलें कि आप क्या उगाना चाहते हैं'
                    : 'Listening — tell us what you want to grow'
                  : isHi
                  ? 'बोलने के बाद फिर दबाएं'
                  : 'Tap again when done'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowTextBox((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#4D5A4B] hover:text-[#1B5E3A]"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'लिखकर बताएं' : 'Type instead'}</span>
            </button>
          </div>

          {(customGoal || showTextBox) && (
            <div className="mt-4 flex w-full max-w-lg gap-2">
              <input
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && customGoal.trim() && !isGenerating) {
                    onGenerateGuide(customGoal, soilType, waterType);
                  }
                }}
                placeholder={
                  isHi
                    ? 'जैसे: मुझे बिना केमिकल सब्जी या गेहूं उगाना है...'
                    : 'e.g. I want to grow organic vegetables or wheat...'
                }
                className="min-h-[48px] flex-1 rounded-2xl border border-[#DCE3D5] bg-[#FAFBF9] px-4 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
              />
              <button
                type="button"
                disabled={isGenerating || !customGoal.trim()}
                onClick={() => onGenerateGuide(customGoal, soilType, waterType)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1B5E3A] px-5 text-sm font-bold text-white hover:bg-[#14472B] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'गाइड पाएं' : 'Get Guide'}</span>
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 w-full max-w-lg rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              {error}
            </div>
          )}

          {/* Compact Soil & Water Selection */}
          <div className="mt-6 w-full max-w-lg space-y-2 border-t border-[#E7ECE2] pt-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4D5A4B]">
                {isHi ? 'मिट्टी:' : 'Soil:'}
              </span>
              <div className="flex flex-wrap gap-1 rounded-xl bg-[#EEF2E8] p-1">
                {soilChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setSoilType(choice)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      soilType === choice
                        ? 'bg-white text-[#1B5E3A] shadow-xs'
                        : 'text-[#4D5A4B]'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4D5A4B]">
                {isHi ? 'पानी:' : 'Water:'}
              </span>
              <div className="flex flex-wrap gap-1 rounded-xl bg-[#EEF2E8] p-1">
                {waterChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setWaterType(choice)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      waterType === choice
                        ? 'bg-white text-[#1B5E3A] shadow-xs'
                        : 'text-[#4D5A4B]'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Saved Offline Critical Crop Guides */}
          {savedOfflineGuides.length > 0 && (
            <div className="mt-5 w-full max-w-lg space-y-2.5 border-t border-[#E7ECE2] pt-4 text-left">
              <div className="text-center text-xs font-semibold text-[#1B5E3A]">
                {isHi
                  ? 'प्रमुख फसल गाइड (ऑफ़लाइन भी उपलब्ध):'
                  : 'Saved Crop Guides (available offline too):'}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {savedOfflineGuides.slice(0, 4).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenCachedGuide(entry)}
                    className="flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#DCE3D5] bg-[#FAFBF9] px-3.5 py-2.5 text-left text-xs font-bold text-[#143622] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
                  >
                    <Sprout className="h-4 w-4 shrink-0 text-[#1B5E3A]" aria-hidden="true" />
                    <span className="line-clamp-2">{entry.guide.planTitle}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="kv-enter mx-auto max-w-3xl space-y-5 px-4 py-5 pb-24 sm:px-6 md:pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1C241B] transition-colors hover:border-[#1B5E3A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{isHi ? 'वापस जाएं' : 'Back'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyGuide}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-xs font-bold text-[#1C241B] transition-colors hover:border-[#1B5E3A]"
          >
            {copiedGuide ? (
              <>
                <Check className="h-4 w-4 text-[#1B5E3A]" aria-hidden="true" />
                <span className="text-[#1B5E3A]">{isHi ? 'कॉपी हो गया' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#1B5E3A]" aria-hidden="true" />
                <span>{isHi ? 'गाइड कॉपी करें' : 'Copy Guide'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetGuide}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-xs font-bold text-[#1C241B] transition-colors hover:border-[#1B5E3A]"
          >
            <RotateCcw className="h-4 w-4 text-[#1B5E3A]" aria-hidden="true" />
            <span>{isHi ? 'दूसरी फसल पूछें' : 'Ask Another Crop'}</span>
          </button>
        </div>
      </div>

      {/* Overview Hero Card */}
      <section className="kv-card space-y-4 rounded-3xl p-5 sm:p-7">
        <p className="text-xs font-semibold text-[#1B5E3A]">
          {isHi
            ? `100% देसी व बिना केमिकल गाइड · ${farmer.district}, ${farmer.state}`
            : `100% Desi & Chemical-Free Guide · ${farmer.district}, ${farmer.state}`}
        </p>
        <h1 className="text-2xl font-bold text-[#1C241B] sm:text-3xl text-balance">
          {guide.planTitle}
        </h1>
        <p className="text-base leading-relaxed text-[#2D382B]">{guide.spokenSummary}</p>

        <AudioActionBar
          text={fullScript || guide.spokenSummary}
          audioId={`desi-guide-full-${guide.planTitle.slice(0, 12)}`}
          language={farmer.preferredLanguage}
          strings={strings}
          label={isHi ? 'पूरी देसी गाइड सुनें' : 'Listen to Complete Guide'}
          isPlaying={isPlayingAudio}
          isGenerating={isGeneratingAudio}
          activeAudioId={activeAudioId}
          onPlay={onPlayAudio}
          onStop={onStopAudio}
        />
      </section>

      {/* Complete Guide Sections Separated by Hairline Dividers */}
      <section className="kv-card divide-y divide-[#E7ECE2] rounded-3xl px-5 py-2 sm:px-7">
        {/* 01. Best Crops & Profit */}
        <div className="space-y-3 py-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C241B]">
              {isHi
                ? '01. कौन सी फसल सबसे बेस्ट रहेगी और मुनाफा कैसे मिलेगा'
                : '01. Best Crops & Profit Potential'}
            </h2>
            <SpeakButton
              text={guide.recommendedCrops
                .map((c) => `${c.name}: ${c.whyBest} ${c.seasonAndDuration}। ${c.profitPotential}`)
                .join(' ')}
              audioId="desi-sec-crops"
              label={isHi ? 'सुनें' : 'Listen'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>
          <div className="space-y-3">
            {guide.recommendedCrops.map((crop) => (
              <div key={crop.name} className="rounded-2xl bg-[#FAFBF9] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-[#143622]">{crop.name}</h3>
                  <span className="text-xs font-medium text-[#4D5A4B]">{crop.seasonAndDuration}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2D382B]">{crop.whyBest}</p>
                <p className="mt-1.5 text-xs font-semibold text-[#1B5E3A]">{crop.profitPotential}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 02. Where to Get Seeds & Desi Inputs */}
        <div className="space-y-3 py-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C241B]">
              {isHi
                ? '02. असली बीज और देसी सामग्री कहाँ से लाएं'
                : '02. Where to Source Seeds & Desi Inputs'}
            </h2>
            <SpeakButton
              text={guide.seedAndInputSources.join(' ')}
              audioId="desi-sec-sources"
              label={isHi ? 'सुनें' : 'Listen'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#2D382B]">
            {guide.seedAndInputSources.map((src, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="font-bold text-[#1B5E3A]">{i + 1}.</span>
                <span>{src}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 03. Step-by-Step Desi Farming Plan */}
        {guide.stepByStepDesiGuide.length > 0 && (
          <div className="space-y-3 py-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#1C241B]">
                {isHi
                  ? '03. खेत तैयारी से कटाई तक — पूरा देसी तरीका'
                  : '03. Step-by-Step Desi Farming Guide'}
              </h2>
              <SpeakButton
                text={guide.stepByStepDesiGuide
                  .map((s) => `${s.stage} (${s.timing}): ${s.instructions}`)
                  .join(' ')}
                audioId="desi-sec-steps"
                label={isHi ? 'सुनें' : 'Listen'}
                isPlaying={isPlayingAudio}
                activeAudioId={activeAudioId}
                onPlay={onPlayAudio}
                onStop={onStopAudio}
              />
            </div>
            <ol className="space-y-3">
              {guide.stepByStepDesiGuide.map((step, i) => (
                <li key={i} className="rounded-2xl bg-[#FAFBF9] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1C241B]">{step.stage}</h3>
                    <span className="text-xs font-medium text-[#4D5A4B]">{step.timing}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2D382B]">
                    {step.instructions}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* 04. Home-Made Chemical-Free Desi Formulations */}
        <div className="space-y-3 py-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C241B]">
              {isHi
                ? '04. घर पर देसी खाद व देसी दवाई (बिना केमिकल)'
                : '04. Home-Made Desi Manure & Natural Sprays (Zero Chemical)'}
            </h2>
            <SpeakButton
              text={guide.desiFormulations
                .map((f) => `${f.name}। सामग्री: ${f.ingredients}। तरीका: ${f.howToMakeAndUse}`)
                .join(' ')}
              audioId="desi-sec-recipes"
              label={isHi ? 'सुनें' : 'Listen'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>
          <div className="space-y-3">
            {guide.desiFormulations.map((recipe) => (
              <div key={recipe.name} className="rounded-2xl bg-[#EEF4EC]/60 p-4">
                <h3 className="text-sm font-bold text-[#143622]">{recipe.name}</h3>
                <p className="mt-1 text-xs font-semibold text-[#354233]">
                  {isHi ? 'सामग्री: ' : 'Ingredients: '}
                  {recipe.ingredients}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2D382B]">
                  {recipe.howToMakeAndUse}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 05. Yield & Profit Tips */}
        <div className="space-y-3 py-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C241B]">
              {isHi
                ? '05. ज्यादा पैदावार और बढ़िया मुनाफे के उपाय'
                : '05. Tips for Best Yield & Maximum Profit'}
            </h2>
            <SpeakButton
              text={guide.yieldAndProfitTips.join(' ')}
              audioId="desi-sec-profit"
              label={isHi ? 'सुनें' : 'Listen'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#2D382B]">
            {guide.yieldAndProfitTips.map((tip, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="font-bold text-[#1B5E3A]">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live Voice Follow-Up Conversation */}
      <section className="kv-card space-y-3 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#1C241B]">
            {isHi
              ? 'इस फसल के बारे में और कुछ पूछना हो तो बोलें'
              : 'Ask Follow-Up Questions by Voice'}
          </h2>
          {guide.followUpQuestions.length > 0 && (
            <SpeakButton
              text={guide.followUpQuestions.join(' ')}
              audioId="desi-followup-prompts"
              label={isHi ? 'सवाल सुनें' : 'Listen'}
              isPlaying={isPlayingAudio}
              activeAudioId={activeAudioId}
              onPlay={onPlayAudio}
              onStop={onStopAudio}
            />
          )}
        </div>

        {guide.followUpQuestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {guide.followUpQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSendingFollowUp}
                onClick={() => onSendFollowUp(q)}
                className="min-h-[40px] rounded-xl border border-[#DCE3D5] bg-[#FAFBF9] px-3.5 py-2 text-left text-xs font-semibold text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC] disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {followUpMessages.length > 0 && (
          <div className="space-y-2.5 pt-2">
            {followUpMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
                  msg.role === 'farmer'
                    ? 'ml-6 bg-[#EEF4EC] text-[#143622]'
                    : 'mr-6 border border-[#DCE3D5] bg-[#FAFBF9] text-[#1C241B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4D5A4B]">
                    {msg.role === 'farmer' ? (isHi ? 'आप' : 'You') : isHi ? 'कृषिवाणी' : 'KrishiVaani'}
                  </span>
                  {msg.role === 'assistant' && (
                    <SpeakButton
                      text={msg.text}
                      audioId={`desi-msg-${msg.id}`}
                      label={isHi ? 'सुनें' : 'Listen'}
                      isPlaying={isPlayingAudio}
                      activeAudioId={activeAudioId}
                      onPlay={onPlayAudio}
                      onStop={onStopAudio}
                    />
                  )}
                </div>
                <p className="mt-1">{msg.text}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            disabled={isSendingFollowUp}
            onClick={() =>
              onToggleFollowUpMic(
                (t) => setFollowUpInput(t),
                async (spoken) => {
                  if (spoken.trim()) {
                    setFollowUpInput('');
                    await onSendFollowUp(spoken);
                  }
                }
              )
            }
            aria-label={isListening ? (isHi ? 'बोलना पूरा हुआ' : 'Stop voice') : isHi ? 'बोलकर पूछें' : 'Speak follow-up'}
            className={`inline-flex min-h-[48px] items-center justify-center rounded-2xl px-4 text-white ${
              isListening ? 'bg-[#B91C1C]' : 'bg-[#1B5E3A] hover:bg-[#14472B]'
            }`}
          >
            {isListening ? (
              <MicOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <input
            type="text"
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendFollowUpClick();
            }}
            placeholder={isHi ? 'बोलें या यहाँ सवाल लिखें...' : 'Speak or type a question...'}
            className="min-h-[48px] flex-1 rounded-2xl border border-[#DCE3D5] bg-[#FAFBF9] px-4 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
          />

          <button
            type="button"
            disabled={isSendingFollowUp || !followUpInput.trim()}
            onClick={handleSendFollowUpClick}
            aria-label={isHi ? 'भेजें' : 'Send'}
            className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#1B5E3A] px-4 text-sm font-bold text-white hover:bg-[#14472B] disabled:opacity-50"
          >
            {isSendingFollowUp ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
