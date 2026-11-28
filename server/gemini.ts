import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ConversationMessage,
  CropAnalysisResult,
  DesiCropPlanResult,
  LanguageCode,
  ProgressStatus,
} from '../src/shared/types';
import {
  evaluateTimelineProgressGuard,
  extractMimeAndBase64,
  sanitizeAnalysisResult,
  sanitizeDesiCropPlan,
} from '../src/utils/agriLogic';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('404') ||
    msg.includes('not_found') ||
    msg.includes('not found') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

export function formatFriendlyGeminiError(err: unknown, language: LanguageCode = 'hi'): string {
  const raw = err instanceof Error ? err.message : String(err);
  let extracted = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      extracted = String(parsed.error.message);
    }
  } catch {
    // not raw JSON
  }

  const lower = `${raw} ${extracted}`.toLowerCase();
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return language === 'hi'
      ? 'AI सेवा पर अभी अधिक ट्रैफ़िक है। कृपया कुछ सेकंड बाद "दोबारा कोशिश करें" दबाएं, या नीचे से ऑफ़लाइन देसी गाइड देखें।'
      : 'AI service is temporarily busy due to high demand. Please tap Retry in a few seconds, or view the saved offline crop guide.';
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return language === 'hi'
      ? 'AI सेवा की सीमा अभी पूरी हो गई है। कृपया 30 सेकंड बाद दोबारा कोशिश करें, या ऑफ़लाइन देसी गाइड देखें।'
      : 'AI request quota was temporarily reached. Please wait 30 seconds and retry, or check the saved offline crop guide.';
  }
  if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403')) {
    return language === 'hi'
      ? 'AI कुंजी (API Key) सत्यापन में समस्या है। कृपया सेटिंग्स जांचें या कृषि विशेषज्ञ से जुड़ें।'
      : 'AI API key configuration needs attention. Please check Settings > Secrets or connect with an expert.';
  }
  return extracted || (language === 'hi' ? 'अभी AI उत्तर नहीं बन सका, कृपया दोबारा कोशिश करें।' : 'Unable to complete AI request right now.');
}

function parseGeminiJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('AI response could not be parsed cleanly.');
  }
}

async function generateWithRetry<T>(
  runner: (modelName: string) => Promise<T>,
  primaryModel = 'gemini-4-hydrogen',
  fallbackModel: string | null = 'gemini-3.1-flash-lite'
): Promise<T> {
  const sequence = fallbackModel
    ? [primaryModel, fallbackModel, fallbackModel, primaryModel]
    : [primaryModel, primaryModel];
  const delaysMs = [650, 1400, 2200];
  let lastError: unknown;

  for (let i = 0; i < sequence.length; i++) {
    const model = sequence[i];
    try {
      return await runner(model);
    } catch (err) {
      lastError = err;
      const transient = isTransientError(err);
      console.warn(`Gemini call failed on ${model} (attempt ${i + 1}/${sequence.length}):`, (err as Error)?.message?.slice(0, 160));
      if (!transient || i === sequence.length - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, delaysMs[i] ?? 1500));
    }
  }
  throw lastError;
}

function resolveMediaToPart(mediaUrl?: string, mimeTypeHint?: string) {
  if (!mediaUrl) return null;

  if (mediaUrl.startsWith('data:')) {
    const parsed = extractMimeAndBase64(mediaUrl);
    if (!parsed) return null;
    return {
      inlineData: {
        mimeType: parsed.mimeType,
        data: parsed.data,
      },
    };
  }

  let localPath: string | null = null;
  if (mediaUrl.startsWith('/src/assets/')) {
    localPath = path.resolve(process.cwd(), mediaUrl.slice(1));
  } else if (mediaUrl.startsWith('/uploads/')) {
    localPath = path.resolve(process.cwd(), 'data', mediaUrl.slice(1));
  }

  if (localPath && fs.existsSync(localPath)) {
    const buf = fs.readFileSync(localPath);
    const ext = path.extname(localPath).toLowerCase();
    const inferredMime =
      mimeTypeHint ||
      (ext === '.png'
        ? 'image/png'
        : ext === '.webp'
        ? 'image/webp'
        : ext === '.mp4'
        ? 'video/mp4'
        : ext === '.webm'
        ? 'video/webm'
        : 'image/jpeg');
    return {
      inlineData: {
        mimeType: inferredMime,
        data: buf.toString('base64'),
      },
    };
  }

  return null;
}

function languageInstruction(lang: LanguageCode): string {
  if (lang === 'hi') {
    return 'Respond completely in warm, natural, everyday Hindi (Devanagari script) that an Indian farmer with minimal schooling understands immediately when heard aloud. Do NOT mix unnecessary English words.';
  }
  if (lang === 'mr') {
    return 'Respond in simple, respectful Marathi (Devanagari script) understandable to Indian farmers.';
  }
  if (lang === 'pa') {
    return 'Respond in simple, respectful Punjabi (Gurmukhi script) understandable to Indian farmers.';
  }
  return 'Respond in warm, clear, everyday Indian English understandable to farmers. Avoid dense academic jargon.';
}

export async function analyzeCropWithGemini(params: {
  description: string;
  cropHint?: string;
  language: LanguageCode;
  mediaItems: Array<{ url: string; mimeType?: string; type: 'image' | 'video' }>;
}): Promise<CropAnalysisResult> {
  const ai = getAiClient();
  const hasVisualMedia = params.mediaItems.length > 0;

  const parts: Array<Record<string, unknown>> = [];
  for (const item of params.mediaItems.slice(0, 3)) {
    const part = resolveMediaToPart(item.url, item.mimeType);
    if (part) parts.push(part);
  }

  const promptText = [
    `Farmer's question or description: "${params.description || 'No verbal description provided.'}"`,
    params.cropHint ? `Farmer's mentioned crop: "${params.cropHint}"` : '',
    `Visual media attached: ${hasVisualMedia ? 'Yes' : 'No'}`,
    'CRITICAL AGRICULTURAL REASONING RULES:',
    '1. MULTI-CROP SEPARATION: If the farmer asks about two or more crops in the same message (e.g. wheat yellowing AND growing peas), strictly separate the response into clearly labelled sections: Section 1 for Wheat troubleshooting (yellowing), Section 2 for Pea cultivation and sowing. Never mix the treatment of one crop with cultivation instructions for another.',
    '2. WHEAT YELLOWING DIAGNOSIS (NO BLIND PRESCRIPTIONS): When a farmer reports yellowing in wheat, DO NOT immediately prescribe Jeevamrit, sour buttermilk, pesticides, or chemical fertilizers. Yellowing can stem from various causes (irrigation stress, nutrient deficiency, root stress, or rust). First determine if sufficient diagnostic information is available. If no photo is attached or description is brief, set confidence to "low" and recommendExpert to true, and explicitly ask targeted diagnostic questions.',
    '3. TARGETED DIAGNOSTIC QUESTIONS: In followUpQuestions, ask 1-2 most useful diagnostic questions in conversational Hindi (e.g., when was wheat sown, are older or newer leaves turning yellow, is it across the whole field or in patches, soil moisture / last irrigation).',
    '4. SAFE ACTIONS & THINGS TO AVOID: In practicalNextSteps, state what the farmer can safely do now (check soil moisture, inspect leaf undersides for spots/rust). In safetyPrecautions, state what to avoid until confirmed (avoid arbitrary chemical spraying, excessive watering, or unverified home mixtures).',
    '5. PEA CULTIVATION GUIDANCE: Provide a separate structured guide for starting pea cultivation (sowing time, suitable variety, soil preparation, seed selection/treatment, irrigation, and preventive management) without guaranteeing yield or profit.',
    '6. SOURCE INTEGRITY: Do NOT falsely claim ICAR, KVK, or university accreditation. Provide credibleSourceNote as a transparent preliminary AI observation note.',
    '7. SPOKEN SUMMARY: Provide a warm, clear 4-6 sentence spoken summary that clearly separates wheat troubleshooting from pea cultivation guidance.',
  ]
    .filter(Boolean)
    .join('\n');

  parts.push({ text: promptText });

  const response = await generateWithRetry((modelName) =>
    ai.models.generateContent({
      model: modelName,
      contents: { parts },
      config: {
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        systemInstruction: `You are KrishiVaani, a trustworthy, voice-first agricultural AI advisor for Indian farmers. ${languageInstruction(params.language)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cropIdentified: { type: Type.STRING },
            confidence: { type: Type.STRING, enum: ['high', 'moderate', 'low'] },
            recommendExpert: { type: Type.BOOLEAN },
            uncertaintyReason: { type: Type.STRING },
            symptomsObserved: { type: Type.ARRAY, items: { type: Type.STRING } },
            possibleCauses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  likelihood: { type: Type.STRING, enum: ['possible', 'less_likely'] },
                  category: {
                    type: Type.STRING,
                    enum: ['disease', 'pest', 'nutrition', 'stress', 'irrigation', 'other'],
                  },
                  explanation: { type: Type.STRING },
                },
              },
            },
            followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            preventiveMeasures: { type: Type.ARRAY, items: { type: Type.STRING } },
            practicalNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            safetyPrecautions: { type: Type.ARRAY, items: { type: Type.STRING } },
            credibleSourceNote: { type: Type.STRING },
            spokenSummary: { type: Type.STRING },
            hasSeriousDamageRisk: { type: Type.BOOLEAN },
            needsChemicalCaution: { type: Type.BOOLEAN },
          },
          required: [
            'cropIdentified',
            'confidence',
            'recommendExpert',
            'symptomsObserved',
            'possibleCauses',
            'followUpQuestions',
            'preventiveMeasures',
            'practicalNextSteps',
            'safetyPrecautions',
            'credibleSourceNote',
            'spokenSummary',
          ],
        },
      },
    })
  );

  const parsed = parseGeminiJson<Partial<CropAnalysisResult>>(response.text);
  return sanitizeAnalysisResult(
    parsed,
    hasVisualMedia,
    params.description.trim().length,
    params.language
  );
}

export async function continueFollowUpConversation(params: {
  cropName: string;
  initialDescription: string;
  assessmentSummary: string;
  history: ConversationMessage[];
  farmerReply: string;
  language: LanguageCode;
}): Promise<{ reply: string; suggestExpert: boolean }> {
  const ai = getAiClient();

  const transcript = params.history
    .map((m) => `${m.role === 'farmer' ? 'Farmer' : 'KrishiVaani'}: ${m.text}`)
    .join('\n');

  const response = await generateWithRetry((modelName) =>
    ai.models.generateContent({
      model: modelName,
      contents: [
        `Crop: ${params.cropName}`,
        `Original Question/Problem: ${params.initialDescription}`,
        `Preliminary AI Notes: ${params.assessmentSummary}`,
        transcript ? `Conversation so far:\n${transcript}` : '',
        `Farmer's latest question/answer: "${params.farmerReply}"`,
        'Give a COMPLETE, clear, accurate, step-by-step spoken response directly answering what the farmer just asked. Always prioritize 100% desi, organic, chemical-free farming methods (गोबर खाद, जीवामृत, नीम/छाछ, मल्चिंग, KVK बीज) for great yield and farmer profit without harmful chemicals. Keep it warm, practical, and easy to understand when heard aloud. Ask at most 1 short clarifying question if needed.',
      ]
        .filter(Boolean)
        .join('\n\n'),
      config: {
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        systemInstruction: `You are KrishiVaani, a patient agricultural voice advisor for Indian farmers. ${languageInstruction(params.language)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            suggestExpert: { type: Type.BOOLEAN },
          },
          required: ['reply', 'suggestExpert'],
        },
      },
    })
  );

  const parsed = parseGeminiJson<{
    reply?: string;
    suggestExpert?: boolean;
  }>(response.text);
  return {
    reply:
      parsed.reply?.trim() ||
      (params.language === 'hi'
        ? 'जानकारी साझा करने के लिए धन्यवाद। कृपया नजदीकी कृषि विशेषज्ञ से पुष्टि जरूर कराएं।'
        : 'Thank you for sharing these details. Please consider confirming with an agricultural expert.'),
    suggestExpert: Boolean(parsed.suggestExpert),
  };
}

export async function generateNewFarmerDesiGuide(params: {
  goalOrCrop: string;
  district: string;
  state: string;
  soilType?: string;
  waterAvailability?: string;
  language: LanguageCode;
}): Promise<DesiCropPlanResult> {
  const ai = getAiClient();
  const currentMonth = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  const promptText = [
    `Farmer location: ${params.district}, ${params.state}, India. Current date: ${currentMonth}.`,
    `New farmer's question or crop interest: "${params.goalOrCrop}"`,
    params.soilType ? `Soil condition: ${params.soilType}` : '',
    params.waterAvailability ? `Water availability: ${params.waterAvailability}` : '',
    'You are mentoring a NEW INDIAN FARMER who wants to grow a thriving, top-quality, high-profit crop using 100% DESI, NATURAL, CHEMICAL-FREE farming methods (ZERO synthetic chemical fertilizers like Urea/DAP and ZERO chemical pesticides).',
    'Provide a crystal-clear, practical, end-to-end guide covering:',
    '1. spokenSummary: Warm 5-6 sentence spoken overview telling the farmer directly WHICH crop fits best right now, WHERE to get clean seeds/desi inputs, HOW to grow it step-by-step with zero chemicals, and HOW they will earn good profit.',
    '2. recommendedCrops: 2-3 best crop choices for their goal, location, and season, explaining why each thrives with desi manure, exact duration, and why it brings strong profit.',
    '3. seedAndInputSources: 3-4 exact trustworthy places to source seeds and desi materials (e.g. nearby Krishi Vigyan Kendra KVK, Government Seed Store / सरकारी बीज भंडार, authentic Desi Seed Bank, local Gaushala / dairy for desi cow dung & urine, neem leaves, jaggery, buttermilk).',
    '4. stepByStepDesiGuide: 5-6 clear chronological stages from Day 1 to Harvest (1. खेत की तैयारी और सड़ी गोबर खाद, 2. बीजामृत से देसी बीज उपचार, 3. बुवाई की सही दूरी व गहराई, 4. जीवामृत व सही सिंचाई, 5. नीमास्त्र व खट्टी छाछ से कीट बचाव + मल्चिंग, 6. कटाई, ग्रेडिंग व सही दाम पर बिक्री).',
    '5. desiFormulations: 3 proven chemical-free home-made desi preparations (e.g., बीजामृत, जीवामृत, नीमास्त्र या खट्टी छाछ स्प्रे) with exact farmer-friendly measurements and usage instructions.',
    '6. yieldAndProfitTips: 3-4 smart natural ways to maximize crop yield, reduce input cost to almost zero, and get higher mandi/direct customer price (intercropping, mulching, organic grading, direct sale).',
    '7. followUpQuestions: 2 short conversational questions the farmer might want to explore next.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await generateWithRetry((modelName) =>
    ai.models.generateContent({
      model: modelName,
      contents: promptText,
      config: {
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        systemInstruction: `You are KrishiVaani, an encouraging master mentor for new Indian farmers teaching 100% chemical-free desi natural farming (जैविक / प्राकृतिक खेती) for top yield and profit. NEVER recommend synthetic urea, DAP, or chemical pesticides. ${languageInstruction(params.language)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            planTitle: { type: Type.STRING },
            spokenSummary: { type: Type.STRING },
            recommendedCrops: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  whyBest: { type: Type.STRING },
                  seasonAndDuration: { type: Type.STRING },
                  profitPotential: { type: Type.STRING },
                },
                required: ['name', 'whyBest', 'seasonAndDuration', 'profitPotential'],
              },
            },
            seedAndInputSources: { type: Type.ARRAY, items: { type: Type.STRING } },
            stepByStepDesiGuide: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stage: { type: Type.STRING },
                  timing: { type: Type.STRING },
                  instructions: { type: Type.STRING },
                },
                required: ['stage', 'timing', 'instructions'],
              },
            },
            desiFormulations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  ingredients: { type: Type.STRING },
                  howToMakeAndUse: { type: Type.STRING },
                },
                required: ['name', 'ingredients', 'howToMakeAndUse'],
              },
            },
            yieldAndProfitTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'planTitle',
            'spokenSummary',
            'recommendedCrops',
            'seedAndInputSources',
            'stepByStepDesiGuide',
            'desiFormulations',
            'yieldAndProfitTips',
            'followUpQuestions',
          ],
        },
      },
    })
  );

  const parsed = parseGeminiJson<Partial<DesiCropPlanResult>>(response.text);
  return sanitizeDesiCropPlan(parsed, params.language);
}

export async function compareCropTimelineWithGemini(params: {
  cropName: string;
  previousNote: string;
  previousMediaUrl?: string;
  currentNote: string;
  currentMediaUrl?: string;
  language: LanguageCode;
}): Promise<{
  progressStatus: ProgressStatus;
  comparisonSummary: string;
  confidenceNote: string;
}> {
  const ai = getAiClient();
  const prevPart = resolveMediaToPart(params.previousMediaUrl);
  const currPart = resolveMediaToPart(params.currentMediaUrl);

  const parts: Array<Record<string, unknown>> = [];
  if (prevPart) {
    parts.push({ text: 'Earlier crop photo:' });
    parts.push(prevPart);
  }
  if (currPart) {
    parts.push({ text: 'New follow-up crop photo:' });
    parts.push(currPart);
  }
  parts.push({
    text: [
      `Crop: ${params.cropName}`,
      `Earlier observation: "${params.previousNote}"`,
      `Current farmer note: "${params.currentNote}"`,
      'Compare the earlier state with the follow-up photo/note honestly.',
      'Return progressStatus strictly as one of: "improving", "worsening", "no_change", "unable_to_determine".',
      'CRITICAL: If lighting, angle, crop part, or photo clarity is insufficient to be certain, return "unable_to_determine". Never claim recovery or deterioration without visible evidence.',
    ].join('\n'),
  });

  const response = await generateWithRetry((modelName) =>
    ai.models.generateContent({
      model: modelName,
      contents: { parts },
      config: {
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        systemInstruction: `You are KrishiVaani comparing crop health over time for an Indian farmer. ${languageInstruction(params.language)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            progressStatus: {
              type: Type.STRING,
              enum: ['improving', 'worsening', 'no_change', 'unable_to_determine'],
            },
            comparisonSummary: { type: Type.STRING },
            confidenceNote: { type: Type.STRING },
          },
          required: ['progressStatus', 'comparisonSummary', 'confidenceNote'],
        },
      },
    })
  );

  const parsed = parseGeminiJson<{
    progressStatus?: ProgressStatus;
    comparisonSummary?: string;
    confidenceNote?: string;
  }>(response.text);

  const guardedStatus = evaluateTimelineProgressGuard({
    hasPreviousImage: Boolean(prevPart),
    hasCurrentMedia: Boolean(currPart),
    rawStatus: parsed.progressStatus ?? 'unable_to_determine',
    noteLength: params.currentNote.trim().length,
  });

  return {
    progressStatus: guardedStatus,
    comparisonSummary:
      parsed.comparisonSummary?.trim() ||
      (params.language === 'hi'
        ? 'तस्वीरों के आधार पर स्पष्ट निष्कर्ष निकालना कठिन है। कृपया दिन की साफ रोशनी में एक और तस्वीर जोड़ें।'
        : 'Unable to determine clear change from the available images. Please capture another clear daylight photo.'),
    confidenceNote:
      parsed.confidenceNote?.trim() ||
      (params.language === 'hi'
        ? 'दृश्य तुलना पर आधारित प्रारंभिक आकलन'
        : 'Preliminary visual comparison only'),
  };
}

export async function transcribeFarmerAudio(params: {
  base64Audio: string;
  mimeType: string;
  language: LanguageCode;
}): Promise<string> {
  const ai = getAiClient();
  const langName =
    params.language === 'hi'
      ? 'Hindi (Devanagari script)'
      : params.language === 'mr'
      ? 'Marathi (Devanagari script)'
      : params.language === 'pa'
      ? 'Punjabi (Gurmukhi script)'
      : 'Indian English or Hindi';

  const response = await generateWithRetry(
    (modelName) =>
      ai.models.generateContent({
        model: modelName,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.base64Audio,
              },
            },
            {
              text: `Listen to this Indian farmer's audio clip and transcribe the exact spoken words in ${langName}. Return ONLY the spoken transcript text with no explanation or quotes. If there is only silence or background noise with no speech, return an empty string.`,
            },
          ],
        },
        config: {
          ...(modelName === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      }),
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite'
  );

  const text = (response.text ?? '').trim();
  if (text === '""' || text === "''") return '';
  return text;
}

function splitSpeechChunks(text: string, maxChars = 650): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[।.?!])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if (!s) continue;
    if ((current + ' ' + s).trim().length <= maxChars) {
      current = (current + ' ' + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxChars) {
        current = s;
      } else {
        chunks.push(s.slice(0, maxChars));
        current = s.slice(maxChars);
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 4);
}

let cachedWorkingTtsAttemptIndex: number | null = null;
const ttsAudioCache = new Map<string, string>();
const recentTtsTimestamps: number[] = [];
let ttsCooldownUntil = 0;

function isQuotaError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  );
}

async function synthesizeTtsChunk(
  chunkText: string,
  styleDesc: string
): Promise<Buffer | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const attempts: Array<{
    apiVersion?: string;
    includeSpeechMetadata: boolean;
    includeSpeechConfig: boolean;
  }> = [
    { apiVersion: undefined, includeSpeechMetadata: false, includeSpeechConfig: false },
    { apiVersion: undefined, includeSpeechMetadata: false, includeSpeechConfig: true },
    { apiVersion: undefined, includeSpeechMetadata: true, includeSpeechConfig: true },
    { apiVersion: 'v1alpha', includeSpeechMetadata: true, includeSpeechConfig: true },
  ];

  const order =
    cachedWorkingTtsAttemptIndex !== null
      ? [
          cachedWorkingTtsAttemptIndex,
          ...attempts.map((_, i) => i).filter((i) => i !== cachedWorkingTtsAttemptIndex),
        ]
      : attempts.map((_, i) => i);

  for (const idx of order) {
    const attempt = attempts[idx];
    const client = new GoogleGenAI({
      apiKey,
      ...(attempt.apiVersion ? { apiVersion: attempt.apiVersion } : {}),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const partPayload: Record<string, unknown> = attempt.includeSpeechMetadata
      ? {
          text: chunkText,
          speechMetadata: { style: styleDesc },
        }
      : {
          text: `Read the following aloud naturally in a ${styleDesc}. Speak only the exact text provided:\n\n${chunkText}`,
        };

    const configPayload: Record<string, unknown> = {
      responseModalities: ['AUDIO'],
      ...(attempt.includeSpeechConfig
        ? {
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          }
        : {}),
    };

    try {
      // Single direct call without 429 retry loops to respect the 3 RPM free-tier limit
      const response = await client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [{ role: 'user', parts: [partPayload] }],
        config: configPayload,
      });

      const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        cachedWorkingTtsAttemptIndex = idx;
        return Buffer.from(b64, 'base64');
      }
    } catch (err) {
      if (isQuotaError(err)) {
        // Respect Gemini Free Tier rate limits (3 RPM) and switch silently to browser speech for 60s
        ttsCooldownUntil = Date.now() + 65_000;
        return null;
      }
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      if (!msg.includes('invalid_argument') && !msg.includes('unknown name') && !msg.includes('400')) {
        return null;
      }
    }
  }

  return null;
}

export async function synthesizeFarmerSpeech(params: {
  text: string;
  language: LanguageCode;
  slow?: boolean;
}): Promise<string | null> {
  const cleanText = params.text.replace(/\s+/g, ' ').trim();
  if (!cleanText) return null;

  const cacheKey = `${params.language}:${params.slow !== false ? 'slow' : 'norm'}:${cleanText}`;
  const cached = ttsAudioCache.get(cacheKey);
  if (cached) return cached;

  const now = Date.now();
  if (now < ttsCooldownUntil) {
    return null;
  }

  // Prune timestamps older than 60s and enforce <= 2 calls/min so Free Tier 3 RPM never trips 429
  while (recentTtsTimestamps.length > 0 && now - recentTtsTimestamps[0] > 62_000) {
    recentTtsTimestamps.shift();
  }
  if (recentTtsTimestamps.length >= 2) {
    return null;
  }

  const styleDesc =
    params.language === 'hi'
      ? `warm, calm, patient Indian agricultural advisor speaking slowly and clearly in Hindi${params.slow !== false ? ', measured gentle pace' : ''}`
      : `warm, calm, patient Indian agricultural advisor speaking slowly and clearly${params.slow !== false ? ', measured gentle pace' : ''}`;

  // Use a single bounded request (<= 1400 chars) instead of multiple chunk calls so 1 answer = 1 API call max
  const singleChunk = splitSpeechChunks(cleanText, 1400)[0] || cleanText.slice(0, 1400);
  recentTtsTimestamps.push(now);

  const buf = await synthesizeTtsChunk(singleChunk, styleDesc);
  if (!buf) return null;

  const b64 = buf.toString('base64');
  if (ttsAudioCache.size >= 40) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(cacheKey, b64);
  return b64;
}
