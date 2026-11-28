import {
  Camera,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sprout,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type { AppScreen, FarmerProfile } from '../shared/types';
import { LiveCameraCard } from './LiveCameraCard';
import type { DraftMediaItem } from './VoiceAssistantAndUpload';

interface LiveFarmerScreenProps {
  farmer: FarmerProfile;
  strings: UIStrings;
  description: string;
  draftMedia: DraftMediaItem[];
  showTextBox: boolean;
  isListening: boolean;
  isTranscribing: boolean;
  isAnalyzing: boolean;
  analyzeError: string | null;
  voiceModeNote: string | null;
  isPlayingAudio: boolean;
  onChangeDescription: (val: string) => void;
  onToggleLiveMic: () => void;
  onAddMedia: (item: DraftMediaItem) => void;
  onRemoveMedia: (id: string) => void;
  onAnalyzeNow: () => void;
  onOpenOfflineFallback?: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function LiveFarmerScreen({
  farmer,
  strings,
  description,
  draftMedia,
  showTextBox,
  isListening,
  isTranscribing,
  isAnalyzing,
  analyzeError,
  voiceModeNote,
  isPlayingAudio,
  onChangeDescription,
  onToggleLiveMic,
  onAddMedia,
  onRemoveMedia,
  onAnalyzeNow,
  onOpenOfflineFallback,
  onNavigate,
}: LiveFarmerScreenProps) {
  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const cameraPanelRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showLiveCamera && cameraPanelRef.current) {
      cameraPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showLiveCamera]);

  useEffect(() => {
    if (showTextBox && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [showTextBox]);

  const isHi = farmer.preferredLanguage === 'hi';

  return (
    <div className="kv-enter flex h-full flex-col justify-center px-5 py-10 pb-24 sm:px-10 sm:py-12 lg:px-16 lg:py-14 lg:pb-14">
      <div className="max-w-3xl">
        <div className="kv-meta mb-5">
          {isHi ? `VOICE-FIRST PORTAL // ${strings.navHome}` : `VOICE-FIRST PORTAL // ${strings.navHome}`}
        </div>

        <h1 className="font-display text-4xl font-semibold leading-[0.98] tracking-tight text-[#1a1c19] sm:text-6xl lg:text-[4.25rem]">
          {isHi ? 'बोलकर पूछें या फसल दिखाएं' : 'Speak Live or Show Your Crop'}
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-[#1a1c19]/75 sm:text-xl">
          {isHi
            ? 'माइक दबाकर अपना सवाल बोलें — जवाब अपने आप सुनाई देगा।'
            : 'Tap the mic and ask naturally — your answer speaks automatically.'}
        </p>

        {/* Mobile-only prominent rectangular Mic Trigger (Desktop uses the right Interaction Pane) */}
        <div className="mt-8 lg:hidden">
          <button
            type="button"
            onClick={onToggleLiveMic}
            disabled={isAnalyzing}
            aria-label={isListening ? strings.tapToStop : strings.tapToSpeak}
            className={`w-full rounded-[4px] px-6 py-7 text-center text-white transition-colors disabled:opacity-60 ${
              isListening
                ? 'kv-listening-halo bg-[#B91C1C]'
                : 'bg-[#1b5e3a] hover:bg-[#13462b]'
            }`}
          >
            {isAnalyzing ? (
              <Loader2 className="mx-auto mb-3 h-9 w-9 animate-spin" aria-hidden="true" />
            ) : isListening ? (
              <MicOff className="mx-auto mb-3 h-9 w-9" aria-hidden="true" />
            ) : (
              <Mic className="mx-auto mb-3 h-9 w-9" aria-hidden="true" />
            )}
            <div className="text-lg font-bold">
              {isAnalyzing
                ? isHi
                  ? 'जवाब बन रहा है...'
                  : 'Thinking...'
                : isListening
                ? strings.tapToStop
                : strings.tapToSpeak}
            </div>
            <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/75">
              {isTranscribing
                ? isHi
                  ? 'आपकी आवाज़ समझ रहे हैं...'
                  : 'Understanding your voice...'
                : isListening
                ? strings.listeningNow
                : isHi
                ? 'Press again to end'
                : 'Press again to end'}
            </div>
          </button>
        </div>

        {/* Live Voice Status Indicator on Canvas when active */}
        {(isListening || isTranscribing || isPlayingAudio || voiceModeNote) && (
          <div className="mt-6 flex flex-wrap items-center gap-3" aria-live="polite">
            {(isListening || isPlayingAudio) && (
              <span className="inline-flex h-4 items-center gap-0.5" aria-hidden="true">
                <span
                  className={`kv-wave-bar h-3.5 w-1 rounded-full ${
                    isListening ? 'bg-[#B91C1C]' : 'bg-[#1b5e3a]'
                  }`}
                />
                <span
                  className={`kv-wave-bar kv-wave-bar-delay-1 h-4 w-1 rounded-full ${
                    isListening ? 'bg-[#B91C1C]' : 'bg-[#1b5e3a]'
                  }`}
                />
                <span
                  className={`kv-wave-bar kv-wave-bar-delay-2 h-3 w-1 rounded-full ${
                    isListening ? 'bg-[#B91C1C]' : 'bg-[#1b5e3a]'
                  }`}
                />
              </span>
            )}
            {voiceModeNote && (
              <p className="border border-[#E7C697] bg-[#FDF6EB] px-3.5 py-2 text-xs font-medium text-[#78350F]">
                {voiceModeNote}
              </p>
            )}
          </div>
        )}

        {/* Variation 6 Crisp Outlined Action Pair */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            aria-expanded={showLiveCamera}
            onClick={() => setShowLiveCamera((v) => !v)}
            className={`flex min-h-[56px] w-full items-center gap-3.5 border px-5 py-4 text-left text-sm font-semibold transition-colors ${
              showLiveCamera
                ? 'border-[#1b5e3a] bg-[#e8f5e9] text-[#1a1c19]'
                : 'border-[#e0e2df] bg-transparent text-[#1a1c19] hover:border-[#1b5e3a] hover:bg-[#e8f5e9]'
            }`}
          >
            <Camera className="h-5 w-5 shrink-0 text-[#1b5e3a]" aria-hidden="true" />
            <span className="flex-1">
              {isHi ? 'फोटो / वीडियो कार्ड' : 'Live Photo & Video'}
            </span>
            {draftMedia.length > 0 && (
              <span className="font-mono text-xs font-bold text-[#1b5e3a]">
                ({draftMedia.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('new-crop-guide')}
            className="flex min-h-[56px] w-full items-center gap-3.5 border border-[#e0e2df] bg-transparent px-5 py-4 text-left text-sm font-semibold text-[#1a1c19] transition-colors hover:border-[#1b5e3a] hover:bg-[#e8f5e9]"
          >
            <Sprout className="h-5 w-5 shrink-0 text-[#1b5e3a]" aria-hidden="true" />
            <span>{isHi ? 'नई फसल देसी गाइड' : 'New Crop Desi Guide'}</span>
          </button>
        </div>

        {draftMedia.length > 0 && !showLiveCamera && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-[#1b5e3a]/30 bg-[#e8f5e9] px-4 py-3">
            <span className="text-xs font-semibold text-[#1a1c19]">
              {isHi
                ? `${draftMedia.length} फोटो/वीडियो जुड़ी है`
                : `${draftMedia.length} photo/video attached`}
            </span>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onAnalyzeNow}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] bg-[#1b5e3a] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#13462b] disabled:opacity-60"
            >
              {isAnalyzing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isAnalyzing
                  ? isHi
                    ? 'फसल देख रहे हैं...'
                    : 'Checking crop...'
                  : isHi
                  ? 'अभी फसल दिखाएं'
                  : 'Check Now'}
              </span>
            </button>
          </div>
        )}

        {/* Optional Type / Live Transcript Bar */}
        {(description || showTextBox) && (
          <div className="mt-6 w-full">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={textInputRef}
                id="live-question-input"
                type="text"
                value={description}
                onChange={(e) => onChangeDescription(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && description.trim() && !isAnalyzing) {
                    onAnalyzeNow();
                  }
                }}
                placeholder={strings.typeOptional}
                className="min-h-[48px] flex-1 border border-[#e0e2df] bg-white px-4 text-sm text-[#1a1c19] focus:border-[#1b5e3a] focus:outline-none"
              />
              <button
                type="button"
                disabled={isAnalyzing || (!description.trim() && draftMedia.length === 0)}
                onClick={onAnalyzeNow}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[4px] bg-[#1b5e3a] px-6 text-sm font-bold text-white hover:bg-[#13462b] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'पूछें' : 'Ask'}</span>
              </button>
            </div>
          </div>
        )}

        {analyzeError && (
          <div
            role="alert"
            className="mt-5 space-y-2.5 border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
          >
            <p className="font-medium leading-relaxed">{analyzeError}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onAnalyzeNow}
                disabled={isAnalyzing}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] bg-[#991B1B] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#7F1D1D] disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? 'दोबारा कोशिश करें' : 'Retry'}</span>
              </button>
              {onOpenOfflineFallback && (
                <button
                  type="button"
                  onClick={onOpenOfflineFallback}
                  className="inline-flex min-h-[38px] items-center rounded-[4px] border border-[#1b5e3a] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1b5e3a] hover:bg-[#e8f5e9]"
                >
                  {isHi ? 'ऑफ़लाइन सहेजी गाइड देखें' : 'Open Saved Offline Guide'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Expandable Live Photo & Video Card */}
        {showLiveCamera && (
          <div ref={cameraPanelRef} className="mt-6 w-full">
            <LiveCameraCard
              language={farmer.preferredLanguage}
              description={description}
              draftMedia={draftMedia}
              isAnalyzing={isAnalyzing}
              onChangeDescription={onChangeDescription}
              onAddMedia={onAddMedia}
              onRemoveMedia={onRemoveMedia}
              onAnalyzeMediaNow={onAnalyzeNow}
              onClose={() => setShowLiveCamera(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
