import { ArrowRight, Check, Sprout, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type UIStrings } from '../i18n/translations';
import type { LanguageCode } from '../shared/types';

interface WelcomeScreenProps {
  selectedLanguage: LanguageCode;
  strings: UIStrings;
  onSelectLanguage: (lang: LanguageCode) => void;
  onContinue: () => void;
  onPlayGreeting: () => void;
}

export function WelcomeScreen({
  selectedLanguage,
  strings,
  onSelectLanguage,
  onContinue,
  onPlayGreeting,
}: WelcomeScreenProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-[#DCE3D5] bg-[#143622] lg:col-span-6 min-h-[260px] lg:min-h-[480px]">
          <img
            src="/src/assets/images/hero_indian_farm_1795851256437.jpg"
            alt="Lush green irrigated Indian farmland at morning light"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
            <div className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-[#D9F0DC]">
              <Sprout className="h-5 w-5" aria-hidden="true" />
              <span>{strings.brandName}</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight text-balance sm:text-4xl">
              {strings.welcomeTitle}
            </h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-white/90">
              {strings.welcomeSubtitle}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-white/75">
              {strings.welcomePhilosophy}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#DCE3D5] bg-white p-6 sm:p-8 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-[#1C241B]">{strings.chooseLanguage}</h2>
              <button
                type="button"
                onClick={onPlayGreeting}
                aria-label={selectedLanguage === 'hi' ? 'स्वागत सुनें' : 'Listen to welcome'}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-3.5 py-2 text-xs font-semibold text-[#1B5E3A] hover:bg-[#EEF4EC] whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>{selectedLanguage === 'hi' ? 'सुनें' : 'Listen'}</span>
              </button>
            </div>
            <p className="mt-1.5 text-sm text-[#4D5A4B]">
              {selectedLanguage === 'hi'
                ? 'बोलने और सुनने के लिए अपनी पसंदीदा भाषा चुनें।'
                : 'Select your preferred language for speaking and listening.'}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label={strings.chooseLanguage}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = selectedLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectLanguage(lang.code)}
                    className={`flex min-h-[76px] items-center justify-between rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3A] ${
                      isSelected
                        ? 'border-[#1B5E3A] bg-[#EEF4EC] text-[#143622]'
                        : 'border-[#DCE3D5] bg-white text-[#1C241B] hover:bg-[#F7F8F5]'
                    }`}
                  >
                    <div>
                      <div className="text-xl font-bold">{lang.nativeName}</div>
                      <div className="mt-0.5 text-xs text-[#4D5A4B]">
                        {lang.englishName} · {lang.regionHint}
                      </div>
                    </div>
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-[#1B5E3A] bg-[#1B5E3A] text-white'
                          : 'border-[#C9D2C1] bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={onContinue}
              className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1B5E3A] px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#14472B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3A]"
            >
              <span>{strings.continueBtn}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
