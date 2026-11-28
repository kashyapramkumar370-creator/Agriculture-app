import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { UIStrings } from '../i18n/translations';
import type {
  ExpertCase,
  ExpertCaseStatus,
  ExpertGuidance,
  ExpertProfile,
} from '../shared/types';

interface ExpertDashboardProps {
  strings: UIStrings;
  expert: ExpertProfile;
  cases: ExpertCase[];
  onUpdateStatus: (caseId: string, status: ExpertCaseStatus) => Promise<void>;
  onRequestFollowUp: (caseId: string, note: string) => Promise<void>;
  onSubmitResponse: (
    caseId: string,
    guidance: Omit<
      ExpertGuidance,
      'id' | 'expertId' | 'expertName' | 'expertTitle' | 'submittedAt' | 'isDemoResponse'
    >
  ) => Promise<void>;
  onSwitchToFarmerApp: () => void;
}

export function ExpertDashboard({
  strings,
  expert,
  cases,
  onUpdateStatus,
  onRequestFollowUp,
  onSubmitResponse,
  onSwitchToFarmerApp,
}: ExpertDashboardProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | ExpertCaseStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(cases[0]?.id || null);

  // Expert response form state
  const [verifiedObservations, setVerifiedObservations] = useState('');
  const [possibleDiagnosis, setPossibleDiagnosis] = useState('');
  const [nextStepsText, setNextStepsText] = useState('');
  const [preventiveText, setPreventiveText] = useState('');
  const [treatmentGuidance, setTreatmentGuidance] = useState('');
  const [safetyInstructions, setSafetyInstructions] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');
  const [audioSummaryText, setAudioSummaryText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedBanner, setSubmittedBanner] = useState(false);
  const [showRequestFollowUp, setShowRequestFollowUp] = useState(false);
  const [followUpRequestInput, setFollowUpRequestInput] = useState('');
  const [requestingFollowUp, setRequestingFollowUp] = useState(false);

  const pendingCount = cases.filter((c) => c.status === 'pending').length;
  const activeCount = cases.filter((c) => c.status === 'active').length;
  const completedCount = cases.filter((c) => c.status === 'completed').length;

  const filteredCases = cases.filter((c) => {
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.cropName.toLowerCase().includes(q) ||
      c.farmerName.toLowerCase().includes(q) ||
      c.farmerDistrict.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeCase = cases.find((c) => c.id === selectedCaseId) || filteredCases[0] || null;

  const handlePrefillSuggested = () => {
    if (!activeCase) return;
    setVerifiedObservations(
      `Reviewed ${activeCase.cropName} media and farmer transcript (${activeCase.farmerDistrict}). Symptoms visible match early foliar stress/lesions requiring field hygiene.`
    );
    setPossibleDiagnosis(
      activeCase.aiAssessment.possibleCauses[0]?.name ||
        'Suspected foliar infection / environmental stress (field confirmation recommended)'
    );
    setNextStepsText(
      [
        'Inspect 10-15 plants across different corners of the plot for spread pattern.',
        'Improve field drainage if standing water is present.',
        'Consult local KVK center before choosing any chemical spray.',
      ].join('\n')
    );
    setPreventiveText(
      [
        'Avoid walking directly from affected patches into healthy rows.',
        'Maintain balanced potassium and nitrogen nutrition.',
      ].join('\n')
    );
    setTreatmentGuidance(
      'Prioritize drainage and monitoring first. Only apply KVK-recommended targeted fungicide/treatment if upper canopy lesions increase.'
    );
    setSafetyInstructions(
      'Always wear gloves, mask, and full sleeves during any spray. Never spray against wind or near water channels.'
    );
    setFollowUpInstructions('Upload a clear daylight follow-up photograph after 5-7 days.');
    setAudioSummaryText(
      `नमस्ते ${activeCase.farmerName} जी, आपकी ${activeCase.cropName} की फोटो की जांच कर ली गई है। अभी खेत में जल निकासी ठीक रखें और बिना सही मात्रा जाने कोई तेज दवा न छिड़कें। 5 से 7 दिन बाद नई फोटो जरूर भेजें।`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    if (!verifiedObservations.trim() || !possibleDiagnosis.trim()) {
      setFormError('Verified observations and possible diagnosis are required.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    setSubmittedBanner(false);
    try {
      await onSubmitResponse(activeCase.id, {
        verifiedObservations: verifiedObservations.trim(),
        possibleDiagnosis: possibleDiagnosis.trim(),
        recommendedNextSteps: nextStepsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        preventiveMeasures: preventiveText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        treatmentGuidance: treatmentGuidance.trim(),
        safetyInstructions: safetyInstructions.trim(),
        followUpInstructions: followUpInstructions.trim(),
        audioSummaryText:
          audioSummaryText.trim() || `${verifiedObservations.trim()} ${possibleDiagnosis.trim()}`,
      });
      setSubmittedBanner(true);
      setVerifiedObservations('');
      setPossibleDiagnosis('');
      setNextStepsText('');
      setPreventiveText('');
      setTreatmentGuidance('');
      setSafetyInstructions('');
      setFollowUpInstructions('');
      setAudioSummaryText('');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Expert Header & Demo Notice */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE3D5] bg-white p-5">
        <div className="flex items-center gap-4">
          <img
            src={expert.avatarUrl}
            alt={expert.name}
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-xl object-cover border border-[#DCE3D5]"
          />
          <div>
            <h1 className="text-xl font-bold text-[#1C241B] sm:text-2xl">
              {strings.expertDashboardTitle}
            </h1>
            <p className="text-xs text-[#4D5A4B]">
              {expert.name} · {expert.title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSwitchToFarmerApp}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE3D5] bg-[#F7F8F5] px-4 py-2 text-xs font-semibold text-[#1C241B] hover:bg-[#EEF4EC]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.farmerModeLabel}</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E7C697] bg-[#FDF6EB] px-4 py-2.5 text-xs font-medium text-[#78350F]">
        {strings.expertDemoNote}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#DCE3D5] bg-white p-4">
          <div className="text-xs font-medium text-[#4D5A4B]">{strings.expertPending}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
            {pendingCount}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCE3D5] bg-white p-4">
          <div className="text-xs font-medium text-[#4D5A4B]">{strings.expertActive}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#1C241B] tabular-nums">
            {activeCount}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCE3D5] bg-white p-4">
          <div className="text-xs font-medium text-[#4D5A4B]">{strings.expertCompleted}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#15803D] tabular-nums">
            {completedCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <section className="space-y-3 rounded-2xl border border-[#DCE3D5] bg-white p-4 lg:col-span-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#4D5A4B]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search crop, farmer, district..."
              className="min-h-[40px] w-full rounded-xl border border-[#DCE3D5] pl-9 pr-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl bg-[#EEF2E8] p-1">
            {(['all', 'pending', 'active', 'needs_followup', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`min-h-[34px] flex-1 rounded-lg px-2 py-1 text-xs font-semibold capitalize whitespace-nowrap ${
                  filterStatus === st ? 'bg-white text-[#1C241B] shadow-xs' : 'text-[#4D5A4B]'
                }`}
              >
                {st === 'needs_followup' ? 'Follow-up' : st}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredCases.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#4D5A4B]">No matching cases.</p>
            ) : (
              filteredCases.map((c) => {
                const isSelected = activeCase?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setSubmittedBanner(false);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[#1B5E3A] bg-[#EEF4EC]'
                        : 'border-[#E7ECE2] bg-white hover:bg-[#FAFBF9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1C241B]">{c.cropName}</span>
                      <span className="font-mono text-[11px] font-semibold uppercase text-[#4D5A4B]">
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#4D5A4B] tabular-nums">
                      {c.farmerName} · {c.farmerDistrict} ·{' '}
                      {new Date(c.createdAt).toLocaleDateString()}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[#354233]">
                      {c.farmerVoiceTranscript}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Case Review & Response Submission */}
        <section className="space-y-5 rounded-2xl border border-[#DCE3D5] bg-white p-6 lg:col-span-8">
          {!activeCase ? (
            <div className="py-12 text-center text-sm text-[#4D5A4B]">
              Select a farmer case from the queue to inspect details and submit guidance.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7ECE2] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#4D5A4B] tabular-nums">
                    <span className="font-mono">{activeCase.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(activeCase.createdAt).toLocaleDateString()}</span>
                    <span aria-hidden="true">·</span>
                    <span>Prior reports: {activeCase.previousReportsCount}</span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#1C241B]">
                    {activeCase.cropName} — {activeCase.farmerName} ({activeCase.farmerDistrict})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeCase.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(activeCase.id, 'active')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCE3D5] bg-[#F7F8F5] px-3 py-1.5 text-xs font-semibold text-[#1C241B]"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Active</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowRequestFollowUp((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E7C697] bg-[#FDF6EB] px-3 py-1.5 text-xs font-semibold text-[#78350F]"
                  >
                    <span>Request More Photos / Info</span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {activeCase.consentApproved ? 'Consent Verified' : 'No Consent'}
                    </span>
                  </span>
                </div>
              </div>

              {showRequestFollowUp && (
                <div className="space-y-2.5 rounded-2xl border border-[#E7C697] bg-[#FDF6EB] p-4">
                  <label htmlFor="req-fu-note" className="block text-xs font-bold text-[#78350F]">
                    Ask farmer for clearer daylight photos or missing field details
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="req-fu-note"
                      type="text"
                      value={followUpRequestInput}
                      onChange={(e) => setFollowUpRequestInput(e.target.value)}
                      placeholder="e.g. Please upload a close-up daylight photo of the underside of 2-3 leaves."
                      className="min-h-[40px] flex-1 rounded-xl border border-[#E7C697] bg-white px-3 text-xs text-[#1C241B]"
                    />
                    <button
                      type="button"
                      disabled={requestingFollowUp || !followUpRequestInput.trim()}
                      onClick={async () => {
                        if (!followUpRequestInput.trim()) return;
                        setRequestingFollowUp(true);
                        try {
                          await onRequestFollowUp(activeCase.id, followUpRequestInput.trim());
                          setFollowUpRequestInput('');
                          setShowRequestFollowUp(false);
                        } finally {
                          setRequestingFollowUp(false);
                        }
                      }}
                      className="min-h-[40px] rounded-xl bg-[#B45309] px-4 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Send Follow-up Request
                    </button>
                  </div>
                </div>
              )}

              {activeCase.followUpRequestNote && activeCase.status === 'needs_followup' && (
                <div className="rounded-xl border border-[#E7C697] bg-[#FDF6EB] p-3 text-xs text-[#78350F]">
                  <strong>Requested from farmer:</strong> {activeCase.followUpRequestNote}
                </div>
              )}

              {/* Farmer Voice Transcript + Media + AI Uncertainty */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      Farmer Voice Description (Transcript)
                    </div>
                    <p className="mt-1 rounded-xl bg-[#F7F8F5] p-3 text-sm text-[#1C241B]">
                      {activeCase.farmerVoiceTranscript}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[#4D5A4B]">
                      AI Preliminary Assessment & Uncertainty
                    </div>
                    <div className="mt-1 space-y-2 rounded-xl border border-[#E7C697] bg-[#FDF6EB] p-3 text-xs text-[#78350F]">
                      <div className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>AI Confidence: {activeCase.aiAssessment.confidence}</span>
                      </div>
                      <p>{activeCase.aiUncertaintyReason}</p>
                      <p>
                        Possible:{' '}
                        {activeCase.aiAssessment.possibleCauses.map((p) => p.name).join('; ')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#4D5A4B]">
                    Submitted Field Photos / Videos ({activeCase.media.length}) & Follow-ups (
                    {activeCase.followUpMedia.length})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[...activeCase.media, ...activeCase.followUpMedia].map((m) => (
                      <div
                        key={m.id}
                        className="overflow-hidden rounded-xl border border-[#DCE3D5] bg-[#F7F8F5]"
                      >
                        {m.type === 'video' ? (
                          <video src={m.url} controls className="h-28 w-full object-cover" />
                        ) : (
                          <img
                            src={m.url}
                            alt={m.caption || activeCase.cropName}
                            referrerPolicy="no-referrer"
                            className="h-28 w-full object-cover"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Response History */}
              {activeCase.expertResponses.length > 0 && (
                <div className="space-y-2 border-t border-[#E7ECE2] pt-4">
                  <h3 className="text-sm font-bold text-[#1C241B]">
                    Submitted Expert Response History ({activeCase.expertResponses.length})
                  </h3>
                  {activeCase.expertResponses.map((resp) => (
                    <div
                      key={resp.id}
                      className="rounded-xl border border-[#DCE3D5] bg-[#EEF4EC] p-4 text-xs text-[#143622]"
                    >
                      <div className="font-bold">
                        {resp.expertName} · {new Date(resp.submittedAt).toLocaleString()}
                      </div>
                      <p className="mt-1">
                        <strong>Observations:</strong> {resp.verifiedObservations}
                      </p>
                      <p className="mt-1">
                        <strong>Diagnosis:</strong> {resp.possibleDiagnosis}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Expert Response Submission Form */}
              <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#E7ECE2] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-base font-bold text-[#1C241B]">
                    <FileText className="h-4 w-4 text-[#1B5E3A]" aria-hidden="true" />
                    <span>Submit Verified Expert Guidance</span>
                  </h3>
                  <button
                    type="button"
                    onClick={handlePrefillSuggested}
                    className="min-h-[36px] rounded-lg border border-[#DCE3D5] bg-[#F7F8F5] px-3 py-1 text-xs font-semibold text-[#1B5E3A] hover:bg-[#EEF4EC]"
                  >
                    Fill Draft Template
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="exp-obs" className="block text-xs font-semibold text-[#4D5A4B]">
                      Verified Observations *
                    </label>
                    <textarea
                      id="exp-obs"
                      rows={2}
                      value={verifiedObservations}
                      onChange={(e) => setVerifiedObservations(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-diag" className="block text-xs font-semibold text-[#4D5A4B]">
                      Possible Diagnosis *
                    </label>
                    <textarea
                      id="exp-diag"
                      rows={2}
                      value={possibleDiagnosis}
                      onChange={(e) => setPossibleDiagnosis(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-steps" className="block text-xs font-semibold text-[#4D5A4B]">
                      Recommended Next Steps (one per line)
                    </label>
                    <textarea
                      id="exp-steps"
                      rows={3}
                      value={nextStepsText}
                      onChange={(e) => setNextStepsText(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-prev" className="block text-xs font-semibold text-[#4D5A4B]">
                      Preventive Measures (one per line)
                    </label>
                    <textarea
                      id="exp-prev"
                      rows={3}
                      value={preventiveText}
                      onChange={(e) => setPreventiveText(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-treat" className="block text-xs font-semibold text-[#4D5A4B]">
                      Treatment Guidance
                    </label>
                    <textarea
                      id="exp-treat"
                      rows={2}
                      value={treatmentGuidance}
                      onChange={(e) => setTreatmentGuidance(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-safe" className="block text-xs font-semibold text-[#4D5A4B]">
                      Safety Instructions
                    </label>
                    <textarea
                      id="exp-safe"
                      rows={2}
                      value={safetyInstructions}
                      onChange={(e) => setSafetyInstructions(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE3D5] p-2.5 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="exp-follow" className="block text-xs font-semibold text-[#4D5A4B]">
                      Follow-up Instructions
                    </label>
                    <input
                      id="exp-follow"
                      type="text"
                      value={followUpInstructions}
                      onChange={(e) => setFollowUpInstructions(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DCE3D5] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="exp-audio" className="block text-xs font-semibold text-[#4D5A4B]">
                      Voice Summary for Farmer (Hindi/English)
                    </label>
                    <input
                      id="exp-audio"
                      type="text"
                      value={audioSummaryText}
                      onChange={(e) => setAudioSummaryText(e.target.value)}
                      placeholder="Simple spoken explanation for farmer audio playback..."
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DCE3D5] px-3 text-xs"
                    />
                  </div>
                </div>

                {formError && <p className="text-xs font-semibold text-[#B91C1C]">{formError}</p>}

                {submittedBanner && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#EEF4EC] p-3 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      Response delivered to farmer (text + voice playback ready) and case marked
                      completed.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14472B] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Submit Verified Response to Farmer</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
