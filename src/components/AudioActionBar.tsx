import { RotateCcw, Square, Volume2 } from 'lucide-react';
import type { UIStrings } from '../i18n/translations';
import type { LanguageCode } from '../shared/types';

interface AudioActionBarProps {
  text: string;
  audioId: string;
  language: LanguageCode;
  strings: UIStrings;
  isPlaying: boolean;
  isGenerating: boolean;
  activeAudioId: string | null;
  onPlay: (text: string, audioId: string) => void;
  onStop: () => void;
  label?: string;
}

export function AudioActionBar({
  text,
  audioId,
  language,
  strings,
  isPlaying,
  isGenerating,
  activeAudioId,
  onPlay,
  onStop,
  label,
}: AudioActionBarProps) {
  const isCurrentPlaying = isPlaying && activeAudioId === audioId;
  const isCurrentLoading = isGenerating && activeAudioId === audioId;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D4DFD0] bg-[#EEF4EC] px-4 py-3">
      <button
        type="button"
        onClick={() => (isCurrentPlaying ? onStop() : onPlay(text, audioId))}
        disabled={isCurrentLoading}
        className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14472B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3A] disabled:opacity-60 whitespace-nowrap shrink-0"
      >
        {isCurrentPlaying ? (
          <>
            <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{strings.stopAudioBtn}</span>
          </>
        ) : (
          <>
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {isCurrentLoading ? strings.loadingAudioText : label || strings.playFullAudioBtn}
            </span>
          </>
        )}
      </button>

      {!isCurrentLoading && (
        <button
          type="button"
          onClick={() => {
            onStop();
            onPlay(text, audioId);
          }}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#C6D5C1] bg-white px-4 py-2 text-sm font-medium text-[#1C241B] transition-colors hover:bg-[#F7F8F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3A] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{strings.replayAudioBtn}</span>
        </button>
      )}

      {isCurrentPlaying && (
        <span className="text-xs font-semibold text-[#1B5E3A]" aria-live="polite">
          {language === 'hi' ? '● धीरे और साफ आवाज़ में बोल रहे हैं...' : '● Speaking slowly & clearly...'}
        </span>
      )}
    </div>
  );
}

interface SpeakButtonProps {
  text: string;
  audioId: string;
  label: string;
  isPlaying: boolean;
  activeAudioId: string | null;
  onPlay: (text: string, audioId: string) => void;
  onStop: () => void;
}

export function SpeakButton({
  text,
  audioId,
  label,
  isPlaying,
  activeAudioId,
  onPlay,
  onStop,
}: SpeakButtonProps) {
  const isActive = isPlaying && activeAudioId === audioId;
  return (
    <button
      type="button"
      onClick={() => (isActive ? onStop() : onPlay(text, audioId))}
      aria-label={label}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
        isActive
          ? 'border-[#1B5E3A] bg-[#1B5E3A] text-white'
          : 'border-[#DCE3D5] bg-[#F7F8F5] text-[#1B5E3A] hover:bg-[#EEF4EC]'
      }`}
    >
      {isActive ? (
        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}
