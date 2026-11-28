import { ArrowLeft, Camera, ImagePlus, Loader2, Mic, MicOff, RotateCcw, Send, Trash2, Video } from 'lucide-react';
import { useRef, useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type { LanguageCode } from '../shared/types';
import { compressImageFileToDataUrl, readFileAsDataUrl } from '../utils/mediaUtils';
import { SpeakButton } from './AudioActionBar';

export interface DraftMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  mimeType?: string;
  label: string;
}

interface VoiceAssistantAndUploadProps {
  mode: 'assistant' | 'upload';
  language: LanguageCode;
  strings: UIStrings;
  description: string;
  cropHint: string;
  draftMedia: DraftMediaItem[];
  isListening: boolean;
  isTranscribing: boolean;
  voiceModeNote: string | null;
  isAnalyzing: boolean;
  analyzeError: string | null;
  isPlayingAudio: boolean;
  activeAudioId: string | null;
  onSpeakText: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onChangeDescription: (val: string) => void;
  onChangeCropHint: (val: string) => void;
  onToggleListening: () => void;
  onAddMedia: (item: DraftMediaItem) => void;
  onRemoveMedia: (id: string) => void;
  onSubmitAnalyze: () => void;
  onOpenOfflineFallback?: () => void;
  onBack: () => void;
}

const SAMPLE_FIELD_IMAGES = [
  {
    id: 'sample-paddy',
    url: '/src/assets/images/crop_paddy_spots_1795851254294.jpg',
    labelHi: 'नमूना: धान की पत्ती',
    labelEn: 'Sample: Paddy Leaf Spots',
    cropHi: 'धान',
    cropEn: 'Paddy',
  },
  {
    id: 'sample-wheat',
    url: '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
    labelHi: 'नमूना: गेहूं की पत्ती',
    labelEn: 'Sample: Wheat Yellow Rust',
    cropHi: 'गेहूं',
    cropEn: 'Wheat',
  },
];

export function VoiceAssistantAndUpload({
  mode,
  language,
  strings,
  description,
  cropHint,
  draftMedia,
  isListening,
  isTranscribing,
  voiceModeNote,
  isAnalyzing,
  analyzeError,
  isPlayingAudio,
  activeAudioId,
  onSpeakText,
  onStopAudio,
  onChangeDescription,
  onChangeCropHint,
  onToggleListening,
  onAddMedia,
  onRemoveMedia,
  onSubmitAnalyze,
  onOpenOfflineFallback,
  onBack,
}: VoiceAssistantAndUploadProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const isHi = language === 'hi';

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaType: 'image' | 'video'
  ) => {
    setFileError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      setFileError(
        isHi
          ? 'फ़ाइल 25 MB से छोटी होनी चाहिए।'
          : 'Please choose a photo or short video under 25 MB.'
      );
      return;
    }

    setIsProcessingFile(true);
    try {
      if (mediaType === 'image') {
        const compressed = await compressImageFileToDataUrl(file);
        onAddMedia({
          id: `draft-${Date.now()}`,
          type: 'image',
          url: compressed.url,
          mimeType: compressed.mimeType,
          label: file.name,
        });
      } else {
        const url = await readFileAsDataUrl(file);
        onAddMedia({
          id: `draft-${Date.now()}`,
          type: 'video',
          url,
          mimeType: file.type || 'video/mp4',
          label: file.name,
        });
      }
    } catch {
      setFileError(
        isHi
          ? 'फ़ाइल पढ़ी नहीं जा सकी। कृपया दूसरी फोटो या वीडियो चुनें।'
          : 'Could not load that file. Please try another photo or video.'
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-5 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm font-medium text-[#1C241B] hover:bg-[#F7F8F5]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{strings.backBtn}</span>
          </button>
          <h1 className="text-xl font-bold text-[#1C241B] sm:text-2xl">
            {mode === 'assistant' ? strings.voiceAssistantTitle : strings.uploadScreenTitle}
          </h1>
        </div>

        <SpeakButton
          text={mode === 'assistant' ? strings.voiceAssistantHint : strings.uploadScreenSubtitle}
          audioId="assistant-guide"
          label={strings.listenShortBtn}
          isPlaying={isPlayingAudio}
          activeAudioId={activeAudioId}
          onPlay={onSpeakText}
          onStop={onStopAudio}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Top: Giant Mic + Spoken Question */}
        <section className="space-y-4 rounded-3xl border border-[#DCE3D5] bg-white p-5 sm:p-6 lg:col-span-7">
          <p className="text-sm text-[#4D5A4B]">
            {mode === 'assistant' ? strings.voiceAssistantHint : strings.uploadScreenSubtitle}
          </p>

          <div className="flex flex-col items-center rounded-2xl border border-[#DCE3D5] bg-[#F7F8F5] p-6 text-center">
            <button
              type="button"
              onClick={onToggleListening}
              aria-label={isListening ? strings.tapToStop : strings.tapToSpeak}
              className={`flex h-28 w-28 items-center justify-center rounded-full text-white transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                isListening
                  ? 'bg-[#B91C1C] ring-8 ring-[#FEE2E2] focus-visible:outline-[#B91C1C]'
                  : 'bg-[#1B5E3A] ring-8 ring-[#DCEBD9] hover:bg-[#14472B] focus-visible:outline-[#1B5E3A]'
              }`}
            >
              {isListening ? (
                <MicOff className="h-11 w-11" aria-hidden="true" />
              ) : (
                <Mic className="h-11 w-11" aria-hidden="true" />
              )}
            </button>
            <div className="mt-3 text-base font-bold text-[#1C241B]" aria-live="polite">
              {isTranscribing
                ? isHi
                  ? 'आपकी आवाज़ समझ रहे हैं...'
                  : 'Understanding your voice...'
                : isListening
                ? strings.listeningNow
                : strings.tapToSpeak}
            </div>
            <div className="mt-1 text-[11px] text-[#4D5A4B]">
              {isHi
                ? 'बोलने के लिए माइक दबाएं (जेमिनी वॉइस सहायक)'
                : 'Tap microphone to speak naturally'}
            </div>
            {voiceModeNote && (
              <p className="mt-2 max-w-sm text-xs font-medium text-[#92400E]">{voiceModeNote}</p>
            )}
          </div>

          {/* Sample Voice Questions with Speaker Buttons */}
          <div>
            <div className="text-xs font-semibold text-[#4D5A4B]">{strings.sampleVoiceLabel}</div>
            <div className="mt-2 flex flex-col gap-2">
              {strings.samplePrompts.map((sample, idx) => (
                <div key={sample} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDescription(sample)}
                    className="min-h-[44px] flex-1 rounded-xl border border-[#DCE3D5] bg-[#FAFBF9] px-3.5 py-2 text-left text-xs font-medium text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
                  >
                    “{sample}”
                  </button>
                  <SpeakButton
                    text={sample}
                    audioId={`sample-q-${idx}`}
                    label={strings.listenShortBtn}
                    isPlaying={isPlayingAudio}
                    activeAudioId={activeAudioId}
                    onPlay={onSpeakText}
                    onStop={onStopAudio}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="crop-hint-input" className="block text-xs font-semibold text-[#4D5A4B]">
                {isHi ? 'फसल का नाम (जरूरी नहीं)' : 'Crop name (optional)'}
              </label>
              <input
                id="crop-hint-input"
                type="text"
                value={cropHint}
                onChange={(e) => onChangeCropHint(e.target.value)}
                placeholder={isHi ? 'जैसे: धान, गेहूं, टमाटर' : 'e.g. Paddy, Wheat, Tomato'}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] bg-white px-3.5 py-2 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="voice-desc-textarea" className="block text-xs font-semibold text-[#4D5A4B]">
                {isHi ? 'आपका सवाल या समस्या' : 'Your spoken or typed question'}
              </label>
              <textarea
                id="voice-desc-textarea"
                rows={3}
                value={description}
                onChange={(e) => onChangeDescription(e.target.value)}
                placeholder={strings.typeOptional}
                className="mt-1 w-full rounded-xl border border-[#DCE3D5] bg-white p-3.5 text-sm text-[#1C241B] focus:border-[#1B5E3A] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Right/Bottom: Simple Photo / Video Capture */}
        <section className="flex flex-col justify-between space-y-5 rounded-3xl border border-[#DCE3D5] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#1C241B]">{strings.uploadPhotoVideo}</h2>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2.5 text-sm font-semibold text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
              >
                <Camera className="h-5 w-5 text-[#1B5E3A]" aria-hidden="true" />
                <span>{strings.takePhotoBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2.5 text-sm font-semibold text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
              >
                <ImagePlus className="h-5 w-5 text-[#1B5E3A]" aria-hidden="true" />
                <span>{strings.chooseImageBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="flex min-h-[48px] items-center gap-3 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2.5 text-sm font-semibold text-[#1C241B] hover:border-[#1B5E3A] hover:bg-[#EEF4EC]"
              >
                <Video className="h-5 w-5 text-[#1B5E3A]" aria-hidden="true" />
                <span>{strings.chooseVideoBtn}</span>
              </button>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileChange(e, 'image')}
                className="hidden"
                aria-label={strings.takePhotoBtn}
              />
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'image')}
                className="hidden"
                aria-label={strings.chooseImageBtn}
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => handleFileChange(e, 'video')}
                className="hidden"
                aria-label={strings.chooseVideoBtn}
              />
            </div>

            <div>
              <div className="text-xs font-medium text-[#4D5A4B]">
                {isHi ? 'आज़माने के लिए नमूना फोटो:' : 'Sample crop photos to test:'}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {SAMPLE_FIELD_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      onAddMedia({
                        id: `${sample.id}-${Date.now()}`,
                        type: 'image',
                        url: sample.url,
                        mimeType: 'image/jpeg',
                        label: isHi ? sample.labelHi : sample.labelEn,
                      });
                      if (!cropHint.trim()) {
                        onChangeCropHint(isHi ? sample.cropHi : sample.cropEn);
                      }
                    }}
                    className="overflow-hidden rounded-xl border border-[#DCE3D5] bg-white text-left hover:border-[#1B5E3A]"
                  >
                    <img
                      src={sample.url}
                      alt={isHi ? sample.labelHi : sample.labelEn}
                      referrerPolicy="no-referrer"
                      className="h-16 w-full object-cover"
                    />
                    <div className="truncate px-2 py-1.5 text-[11px] font-semibold text-[#1C241B]">
                      {isHi ? sample.labelHi : sample.labelEn}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {fileError && <p className="text-xs font-medium text-[#B91C1C]">{fileError}</p>}

            {draftMedia.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#4D5A4B]">
                  {isHi ? 'जोड़ी गई फोटो / वीडियो' : 'Attached media'} ({draftMedia.length})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {draftMedia.map((m) => (
                    <div
                      key={m.id}
                      className="relative overflow-hidden rounded-xl border border-[#DCE3D5] bg-[#F7F8F5]"
                    >
                      {m.type === 'video' ? (
                        <video src={m.url} controls className="h-24 w-full object-cover" />
                      ) : (
                        <img
                          src={m.url}
                          alt={m.label}
                          referrerPolicy="no-referrer"
                          className="h-24 w-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveMedia(m.id)}
                        aria-label={`Remove ${m.label}`}
                        className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white hover:bg-black"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            {analyzeError && (
              <div role="alert" className="space-y-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]">
                <p className="font-medium leading-relaxed">{analyzeError}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onSubmitAnalyze}
                    disabled={isAnalyzing}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#991B1B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#7F1D1D] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isHi ? 'दोबारा कोशिश करें' : 'Retry'}</span>
                  </button>
                  {onOpenOfflineFallback && (
                    <button
                      type="button"
                      onClick={onOpenOfflineFallback}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-[#1B5E3A] bg-white px-3 py-1.5 text-xs font-bold text-[#1B5E3A] hover:bg-[#EEF4EC]"
                    >
                      {isHi ? 'ऑफ़लाइन सहेजी गाइड देखें' : 'Open Saved Offline Guide'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onSubmitAnalyze}
              disabled={isAnalyzing || isProcessingFile || (!description.trim() && draftMedia.length === 0)}
              className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1B5E3A] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#14472B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <span>{strings.analyzingText}</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" aria-hidden="true" />
                  <span>{strings.analyzeNowBtn}</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
