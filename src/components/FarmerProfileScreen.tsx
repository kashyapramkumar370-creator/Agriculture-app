import { Check, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import { SUPPORTED_LANGUAGES, type UIStrings } from '../i18n/translations';
import type { FarmerProfile, LanguageCode } from '../shared/types';
import { SpeakButton } from './AudioActionBar';

interface FarmerProfileScreenProps {
  farmer: FarmerProfile;
  strings: UIStrings;
  isPlayingAudio: boolean;
  activeAudioId: string | null;
  onSpeakText: (text: string, audioId: string) => void;
  onStopAudio: () => void;
  onSaveProfile: (updates: Partial<FarmerProfile>) => Promise<void>;
  onOpenExpertPortal: () => void;
}

export function FarmerProfileScreen({
  farmer,
  strings,
  isPlayingAudio,
  activeAudioId,
  onSpeakText,
  onStopAudio,
  onSaveProfile,
  onOpenExpertPortal,
}: FarmerProfileScreenProps) {
  const [name, setName] = useState(farmer.name);
  const [village, setVillage] = useState(farmer.village);
  const [district, setDistrict] = useState(farmer.district);
  const [stateName, setStateName] = useState(farmer.state);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    farmer.preferredLanguage
  );
  const [voiceSpeed, setVoiceSpeed] = useState<'slow' | 'normal'>(farmer.voiceSpeed);
  const [communityAlertsOptIn, setCommunityAlertsOptIn] = useState(farmer.communityAlertsOptIn);
  const [locationConsent, setLocationConsent] = useState(farmer.locationConsent);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      await onSaveProfile({
        name,
        village,
        district,
        state: stateName,
        preferredLanguage,
        voiceSpeed,
        communityAlertsOptIn,
        locationConsent,
      });
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={farmer.avatarUrl}
            alt={farmer.name}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-2xl object-cover border border-[#DCE3D5]"
          />
          <div>
            <h1 className="text-2xl font-bold text-[#1C241B]">{strings.profileTitle}</h1>
            <p className="text-xs text-[#4D5A4B]">
              {farmer.village} · {farmer.district}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpeakButton
            text={
              preferredLanguage === 'hi'
                ? `यहाँ आप अपना नाम ${name}, गाँव ${village}, जिला ${district}, भाषा और आवाज़ की गति बदल सकते हैं।`
                : `Here you can update your name, village, district, language, and slow clear voice speed.`
            }
            audioId="profile-guide"
            label={strings.listenShortBtn}
            isPlaying={isPlayingAudio}
            activeAudioId={activeAudioId}
            onPlay={onSpeakText}
            onStop={onStopAudio}
          />
          <button
            type="button"
            onClick={onOpenExpertPortal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-white px-4 py-2 text-sm font-semibold text-[#1B5E3A] hover:bg-[#EEF4EC]"
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            <span>{strings.expertModeLabel}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5 rounded-3xl border border-[#DCE3D5] bg-white p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#4D5A4B]">
              {preferredLanguage === 'hi' ? 'किसान का नाम' : 'Farmer Name'}
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-village" className="block text-xs font-semibold text-[#4D5A4B]">
              {preferredLanguage === 'hi' ? 'गाँव' : 'Village'}
            </label>
            <input
              id="prof-village"
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-district" className="block text-xs font-semibold text-[#4D5A4B]">
              {preferredLanguage === 'hi' ? 'जिला' : 'District'}
            </label>
            <input
              id="prof-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-state" className="block text-xs font-semibold text-[#4D5A4B]">
              {preferredLanguage === 'hi' ? 'राज्य' : 'State'}
            </label>
            <input
              id="prof-state"
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] px-3.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-lang" className="block text-xs font-semibold text-[#4D5A4B]">
            {strings.chooseLanguage}
          </label>
          <select
            id="prof-lang"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DCE3D5] bg-white px-3.5 text-sm"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.englishName})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#4D5A4B]">
            {preferredLanguage === 'hi' ? 'आवाज़ की गति' : 'Voice Response Speed'}
          </span>
          <div className="mt-2 flex gap-2">
            {(['slow', 'normal'] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setVoiceSpeed(spd)}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold ${
                  voiceSpeed === spd
                    ? 'border-[#1B5E3A] bg-[#EEF4EC] text-[#143622]'
                    : 'border-[#DCE3D5] bg-white text-[#4D5A4B]'
                }`}
              >
                {spd === 'slow'
                  ? preferredLanguage === 'hi'
                    ? 'धीमी और स्पष्ट (अनुशंसित)'
                    : 'Slow & Clear (Recommended)'
                  : preferredLanguage === 'hi'
                  ? 'सामान्य गति'
                  : 'Normal Speed'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E7ECE2] pt-4">
          <label className="flex min-h-[44px] items-start gap-3 text-sm text-[#1C241B]">
            <input
              type="checkbox"
              checked={communityAlertsOptIn}
              onChange={(e) => setCommunityAlertsOptIn(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1B5E3A]"
            />
            <span>
              {preferredLanguage === 'hi'
                ? 'अपने जिले की क्षेत्रीय किसान सूचनाएं (Community Alerts) प्राप्त करें'
                : 'Receive optional regional farmer observation alerts for my district'}
            </span>
          </label>

          <label className="flex min-h-[44px] items-start gap-3 text-sm text-[#1C241B]">
            <input
              type="checkbox"
              checked={locationConsent}
              onChange={(e) => setLocationConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1B5E3A]"
            />
            <span>
              {preferredLanguage === 'hi'
                ? 'समुदाय पोस्ट में केवल जिले का नाम दिखाने की अनुमति दें (व्यक्तिगत पता सुरक्षित रहेगा)'
                : 'Allow district-level area label on shared posts (exact location remains private)'}
            </span>
          </label>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 rounded-xl bg-[#EEF4EC] p-3 text-xs font-semibold text-[#143622]">
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>
              {preferredLanguage === 'hi' ? 'पसंद सुरक्षित हो गई।' : 'Preferences saved.'}
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#1B5E3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-60"
        >
          {strings.savePreferencesBtn}
        </button>
      </form>
    </div>
  );
}
