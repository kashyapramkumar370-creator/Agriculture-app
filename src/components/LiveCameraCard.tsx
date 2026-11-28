import {
  Camera,
  ImagePlus,
  Loader2,
  Square,
  Trash2,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../shared/types';
import { compressImageFileToDataUrl, readFileAsDataUrl } from '../utils/mediaUtils';
import type { DraftMediaItem } from './VoiceAssistantAndUpload';

interface LiveCameraCardProps {
  language: LanguageCode;
  description: string;
  draftMedia: DraftMediaItem[];
  isAnalyzing: boolean;
  onChangeDescription: (val: string) => void;
  onAddMedia: (item: DraftMediaItem) => void;
  onRemoveMedia: (id: string) => void;
  onAnalyzeMediaNow: () => void;
  onClose: () => void;
}

const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_RAW_BYTES = 25 * 1024 * 1024;

export function LiveCameraCard({
  language,
  description,
  draftMedia,
  isAnalyzing,
  onChangeDescription,
  onAddMedia,
  onRemoveMedia,
  onAnalyzeMediaNow,
  onClose,
}: LiveCameraCardProps) {
  const isHi = language === 'hi';
  const [cardMode, setCardMode] = useState<'photo' | 'video'>('photo');
  const [cameraActive, setCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraNote, setCameraNote] = useState<string | null>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const mountedRef = useRef(true);

  const cameraCaptureInputRef = useRef<HTMLInputElement>(null);
  const galleryPhotoInputRef = useRef<HTMLInputElement>(null);
  const videoUploadRef = useRef<HTMLInputElement>(null);

  const stopCamera = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setIsRecordingVideo(false);
    setVideoReady(false);
    setCameraActive(false);
    setIsStartingCamera(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  // Attach active MediaStream after React mounts the <video> element
  useEffect(() => {
    const videoEl = videoElRef.current;
    const stream = streamRef.current;
    if (!cameraActive || !videoEl || !stream) return;

    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay may wait briefly until metadata loads
      });
    }
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      setVideoReady(true);
    }
  }, [cameraActive, cardMode]);

  const requestStreamWithFallback = async (mode: 'photo' | 'video') => {
    const attempts: Array<{
      constraints: MediaStreamConstraints;
      withoutAudio?: boolean;
    }> = [
      {
        constraints: {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: mode === 'video',
        },
      },
      {
        constraints: {
          video: true,
          audio: mode === 'video',
        },
      },
    ];

    if (mode === 'video') {
      attempts.push({
        constraints: { video: true, audio: false },
        withoutAudio: true,
      });
    }

    let lastErr: unknown = null;
    for (const attempt of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(attempt.constraints);
        return { stream, withoutAudio: Boolean(attempt.withoutAudio) };
      } catch (err) {
        lastErr = err;
        const errName = (err as DOMException)?.name || '';
        // If user explicitly denied camera permission, don't loop further
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          break;
        }
      }
    }
    throw lastErr;
  };

  const startLiveCamera = async (mode: 'photo' | 'video') => {
    setCameraError(null);
    setCameraNote(null);
    setCardMode(mode);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isHi
          ? 'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। नीचे "कैमरे से फोटो" या "गैलरी से फोटो चुनें" का उपयोग करें।'
          : 'Live camera preview is unavailable in this browser. Use "Camera Photo" or "Choose from Gallery" below.'
      );
      return;
    }

    stopCamera();
    setIsStartingCamera(true);
    try {
      const { stream, withoutAudio } = await requestStreamWithFallback(mode);
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setVideoReady(false);
      setCameraActive(true);
      if (withoutAudio) {
        setCameraNote(
          isHi
            ? 'माइक उपलब्ध नहीं है — वीडियो बिना आवाज़ के रिकॉर्ड होगा।'
            : 'Microphone unavailable — video will record without audio.'
        );
      }
    } catch (err) {
      const errName = (err as DOMException)?.name || '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraError(
          isHi
            ? 'कैमरे की अनुमति बंद है। ब्राउज़र से अनुमति दें या नीचे "गैलरी से फोटो चुनें" दबाएं।'
            : 'Camera permission was denied. Allow camera access or tap "Choose from Gallery" below.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraError(
          isHi
            ? 'इस डिवाइस में कैमरा नहीं मिला। नीचे से फोन की फोटो या वीडियो चुनें।'
            : 'No camera device found. Choose a photo or video from your device below.'
        );
      } else {
        setCameraError(
          isHi
            ? 'लाइव कैमरा चालू नहीं हो सका। आप नीचे "कैमरे से फोटो" या "गैलरी से फोटो चुनें" से तुरंत फोटो भेज सकते हैं।'
            : 'Could not start live camera preview. You can still use "Camera Photo" or "Choose from Gallery" below.'
        );
      }
    } finally {
      if (mountedRef.current) {
        setIsStartingCamera(false);
      }
    }
  };

  const captureLivePhoto = () => {
    setCameraError(null);
    const video = videoElRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError(
        isHi
          ? 'कैमरा अभी तैयार हो रहा है — कृपया 1 सेकंड रुककर दोबारा "फोटो खींचें" दबाएं।'
          : 'Camera is still warming up — please wait 1 second and tap Capture again.'
      );
      return;
    }

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const targetW = Math.max(1, Math.round(video.videoWidth * scale));
    const targetH = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, targetW, targetH);
    const url = canvas.toDataURL('image/jpeg', 0.82);
    onAddMedia({
      id: `live-photo-${Date.now()}`,
      type: 'image',
      url,
      mimeType: 'image/jpeg',
      label: isHi ? 'लाइव फोटो' : 'Live photo',
    });
  };

  const toggleRecordVideo = () => {
    setCameraError(null);
    if (isRecordingVideo && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecordingVideo(false);
      return;
    }
    if (!streamRef.current || typeof MediaRecorder === 'undefined') {
      videoUploadRef.current?.click();
      return;
    }

    recordedChunksRef.current = [];
    const preferredTypes = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const supportedType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = supportedType
      ? new MediaRecorder(streamRef.current, { mimeType: supportedType })
      : new MediaRecorder(streamRef.current);

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const rawMime = recorder.mimeType || 'video/webm';
      const baseMime = rawMime.split(';')[0] || 'video/webm';
      const blob = new Blob(recordedChunksRef.current, { type: baseMime });
      if (blob.size === 0) {
        setCameraError(
          isHi
            ? 'वीडियो रिकॉर्डिंग खाली रही। कृपया 2-3 सेकंड रिकॉर्ड करें या फोन से वीडियो चुनें।'
            : 'Recorded video was empty. Record for 2-3 seconds or pick a video from your device.'
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        onAddMedia({
          id: `live-video-${Date.now()}`,
          type: 'video',
          url: String(reader.result),
          mimeType: baseMime,
          label: isHi ? 'लाइव वीडियो' : 'Live video',
        });
      };
      reader.readAsDataURL(blob);
    };
    recorderRef.current = recorder;
    recorder.start(250);
    setIsRecordingVideo(true);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    const maxBytes = type === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_RAW_BYTES;
    if (file.size > maxBytes) {
      setCameraError(
        isHi
          ? 'फ़ाइल 25 MB से छोटी होनी चाहिए।'
          : 'Please select a photo or short video under 25 MB.'
      );
      return;
    }

    setIsProcessingFile(true);
    try {
      if (type === 'image') {
        const compressed = await compressImageFileToDataUrl(file);
        onAddMedia({
          id: `pick-${Date.now()}`,
          type: 'image',
          url: compressed.url,
          mimeType: compressed.mimeType,
          label: file.name,
        });
      } else {
        const url = await readFileAsDataUrl(file);
        onAddMedia({
          id: `pick-${Date.now()}`,
          type: 'video',
          url,
          mimeType: file.type || 'video/mp4',
          label: file.name,
        });
      }
    } catch {
      setCameraError(
        isHi
          ? 'फ़ाइल पढ़ी नहीं जा सकी। कृपया दूसरी फोटो या वीडियो चुनें।'
          : 'Could not load that file. Please try another photo or video.'
      );
    } finally {
      if (mountedRef.current) {
        setIsProcessingFile(false);
      }
    }
  };

  return (
    <section
      aria-label={isHi ? 'लाइव फोटो और वीडियो कार्ड' : 'Live Photo and Video Card'}
      className="space-y-4 border border-[#1b5e3a] bg-white p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="kv-meta">MEDIA INPUT // LIVE &amp; GALLERY</div>
          <div className="text-base font-bold text-[#1a1c19]">
            {isHi ? 'फोटो / वीडियो कार्ड' : 'Photo & Video Card'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label={isHi ? 'बंद करें' : 'Close'}
          className="inline-flex h-10 w-10 items-center justify-center border border-[#e0e2df] text-[#1a1c19]/70 hover:border-[#1a1c19] hover:text-[#1a1c19]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Photo Card vs Video Card Tabs */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={isStartingCamera}
          onClick={() => startLiveCamera('photo')}
          className={`flex min-h-[52px] items-center justify-center gap-2.5 border px-4 py-3 text-sm font-bold transition-colors ${
            cardMode === 'photo' && cameraActive
              ? 'border-[#1b5e3a] bg-[#e8f5e9] text-[#1a1c19]'
              : 'border-[#e0e2df] bg-[#fdfcf9] text-[#1a1c19] hover:border-[#1b5e3a]'
          }`}
        >
          {isStartingCamera && cardMode === 'photo' ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#1b5e3a]" aria-hidden="true" />
          ) : (
            <Camera className="h-5 w-5 text-[#1b5e3a]" aria-hidden="true" />
          )}
          <span>{isHi ? 'फोटो कार्ड (लाइव)' : 'Photo Card (Live)'}</span>
        </button>

        <button
          type="button"
          disabled={isStartingCamera}
          onClick={() => startLiveCamera('video')}
          className={`flex min-h-[52px] items-center justify-center gap-2.5 border px-4 py-3 text-sm font-bold transition-colors ${
            cardMode === 'video' && cameraActive
              ? 'border-[#1b5e3a] bg-[#e8f5e9] text-[#1a1c19]'
              : 'border-[#e0e2df] bg-[#fdfcf9] text-[#1a1c19] hover:border-[#1b5e3a]'
          }`}
        >
          {isStartingCamera && cardMode === 'video' ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#1b5e3a]" aria-hidden="true" />
          ) : (
            <Video className="h-5 w-5 text-[#1b5e3a]" aria-hidden="true" />
          )}
          <span>{isHi ? 'वीडियो कार्ड (लाइव)' : 'Video Card (Live)'}</span>
        </button>
      </div>

      {/* Live Camera Viewport when active */}
      {cameraActive && (
        <div className="space-y-3 overflow-hidden border border-[#e0e2df] bg-black p-2">
          <div className="relative">
            <video
              ref={videoElRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => {
                videoElRef.current?.play().catch(() => {});
                if ((videoElRef.current?.videoWidth ?? 0) > 0) {
                  setVideoReady(true);
                }
              }}
              onCanPlay={() => {
                if ((videoElRef.current?.videoWidth ?? 0) > 0) {
                  setVideoReady(true);
                }
              }}
              className="h-56 w-full object-cover"
            />
            {!videoReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-semibold text-white">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isHi ? 'कैमरा शुरू हो रहा है...' : 'Starting camera...'}</span>
              </div>
            )}
          </div>

          {cameraNote && (
            <p className="px-2 text-[11px] text-amber-200">{cameraNote}</p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 pb-1">
            {cardMode === 'photo' ? (
              <button
                type="button"
                onClick={captureLivePhoto}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#1b5e3a] px-5 py-2 text-sm font-bold text-white hover:bg-[#13462b]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'फोटो खींचें' : 'Capture Photo'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleRecordVideo}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[4px] px-5 py-2 text-sm font-bold text-white ${
                  isRecordingVideo ? 'bg-[#B91C1C]' : 'bg-[#1b5e3a]'
                }`}
              >
                {isRecordingVideo ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{isHi ? 'वीडियो रोकें' : 'Stop Recording'}</span>
                  </>
                ) : (
                  <>
                    <Video className="h-4 w-4" aria-hidden="true" />
                    <span>{isHi ? 'वीडियो रिकॉर्ड करें' : 'Start Video'}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
            >
              <VideoOff className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'कैमरा बंद करें' : 'Stop Camera'}</span>
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <p role="alert" className="border border-[#E7C697] bg-[#FDF6EB] px-3.5 py-2.5 text-xs font-medium text-[#78350F]">
          {cameraError}
        </p>
      )}

      {/* Reliable Camera Capture vs Gallery Photo vs Video Pickers */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isProcessingFile}
          onClick={() => cameraCaptureInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[#e0e2df] bg-[#fdfcf9] px-3.5 py-2 text-xs font-semibold text-[#1a1c19] hover:border-[#1b5e3a] hover:bg-[#e8f5e9] disabled:opacity-60"
        >
          <Camera className="h-4 w-4 text-[#1b5e3a]" aria-hidden="true" />
          <span>{isHi ? 'कैमरे से फोटो' : 'Camera Photo'}</span>
        </button>

        <button
          type="button"
          disabled={isProcessingFile}
          onClick={() => galleryPhotoInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[#e0e2df] bg-[#fdfcf9] px-3.5 py-2 text-xs font-semibold text-[#1a1c19] hover:border-[#1b5e3a] hover:bg-[#e8f5e9] disabled:opacity-60"
        >
          <ImagePlus className="h-4 w-4 text-[#1b5e3a]" aria-hidden="true" />
          <span>{isHi ? 'गैलरी से फोटो चुनें' : 'Choose from Gallery'}</span>
        </button>

        <button
          type="button"
          disabled={isProcessingFile}
          onClick={() => videoUploadRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[#e0e2df] bg-[#fdfcf9] px-3.5 py-2 text-xs font-semibold text-[#1a1c19] hover:border-[#1b5e3a] hover:bg-[#e8f5e9] disabled:opacity-60"
        >
          <Video className="h-4 w-4 text-[#1b5e3a]" aria-hidden="true" />
          <span>{isHi ? 'वीडियो चुनें' : 'Pick Video'}</span>
        </button>

        {isProcessingFile && (
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-[#1b5e3a]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{isHi ? 'तैयार हो रहा है...' : 'Preparing...'}</span>
          </span>
        )}

        <input
          ref={cameraCaptureInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={isHi ? 'कैमरे से फोटो' : 'Camera Photo'}
          onChange={(e) => handleFilePick(e, 'image')}
          className="hidden"
        />
        <input
          ref={galleryPhotoInputRef}
          type="file"
          accept="image/*"
          aria-label={isHi ? 'गैलरी से फोटो चुनें' : 'Choose from Gallery'}
          onChange={(e) => handleFilePick(e, 'image')}
          className="hidden"
        />
        <input
          ref={videoUploadRef}
          type="file"
          accept="video/*"
          aria-label={isHi ? 'वीडियो चुनें' : 'Pick Video'}
          onChange={(e) => handleFilePick(e, 'video')}
          className="hidden"
        />
      </div>

      {/* Attached Preview + Optional Problem Note + 1-Tap Instant Check */}
      {draftMedia.length > 0 && (
        <div className="space-y-3 border-t border-[#e0e2df] pt-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {draftMedia.map((m) => (
              <div
                key={m.id}
                className="relative overflow-hidden border border-[#e0e2df] bg-[#fdfcf9]"
              >
                {m.type === 'video' ? (
                  <video src={m.url} controls className="h-24 w-full object-cover" />
                ) : (
                  <img
                    src={m.url}
                    alt={m.label}
                    className="h-24 w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onRemoveMedia(m.id)}
                  aria-label={`Remove ${m.label}`}
                  className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center bg-black/70 text-white"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="camera-card-problem-input" className="block text-xs font-semibold text-[#1a1c19]/80">
              {isHi
                ? 'फसल में क्या समस्या दिख रही है? (लिखें या माइक से बोलें)'
                : 'What problem do you see in the crop? (optional)'}
            </label>
            <input
              id="camera-card-problem-input"
              type="text"
              value={description}
              onChange={(e) => onChangeDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isAnalyzing) {
                  onAnalyzeMediaNow();
                }
              }}
              placeholder={
                isHi
                  ? 'जैसे: पत्तियां पीली पड़ रही हैं, कीड़े या धब्बे दिख रहे हैं...'
                  : 'e.g., leaves turning yellow, spots or pests visible...'
              }
              className="mt-1.5 min-h-[44px] w-full border border-[#e0e2df] bg-[#fdfcf9] px-3.5 text-sm text-[#1a1c19] focus:border-[#1b5e3a] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isAnalyzing || isProcessingFile}
            onClick={onAnalyzeMediaNow}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#1b5e3a] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#13462b] disabled:opacity-60"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isHi ? 'फसल देख रहे हैं...' : 'Checking crop...'}</span>
              </>
            ) : (
              <span>
                {isHi ? 'इस फोटो / वीडियो को अभी दिखाएं' : 'Analyze Photo / Video Now'}
              </span>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
