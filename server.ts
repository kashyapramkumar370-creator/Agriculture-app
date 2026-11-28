import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeCropWithGemini,
  compareCropTimelineWithGemini,
  continueFollowUpConversation,
  formatFriendlyGeminiError,
  generateNewFarmerDesiGuide,
  synthesizeFarmerSpeech,
  transcribeFarmerAudio,
} from './server/gemini';
import {
  addExpertGuidanceToCase,
  getBootstrapData,
  getUploadsDir,
  loadDb,
  saveDb,
  saveMediaDataUrl,
} from './server/store';
import type {
  CommunityPost,
  ConversationMessage,
  CropReport,
  ExpertCase,
  ExpertCaseStatus,
  ExpertGuidance,
  LanguageCode,
  MediaAttachment,
} from './src/shared/types';
import { detectCommunityAlertClusters, extractMimeAndBase64 } from './src/utils/agriLogic';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // Serve persisted user-uploaded images and videos
  app.use('/uploads', express.static(getUploadsDir()));

  // Bootstrap all persisted farmer, expert, report, and community state
  app.get('/api/bootstrap', (_req, res) => {
    try {
      res.json(getBootstrapData());
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Update farmer profile & language preferences
  app.patch('/api/profile', (req, res) => {
    try {
      const db = loadDb();
      const body = req.body ?? {};
      db.farmer = {
        ...db.farmer,
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
        ...(typeof body.village === 'string' ? { village: body.village.trim() } : {}),
        ...(typeof body.district === 'string' && body.district.trim()
          ? { district: body.district.trim() }
          : {}),
        ...(typeof body.state === 'string' ? { state: body.state.trim() } : {}),
        ...(body.preferredLanguage ? { preferredLanguage: body.preferredLanguage } : {}),
        ...(Array.isArray(body.primaryCrops) ? { primaryCrops: body.primaryCrops } : {}),
        ...(typeof body.communityAlertsOptIn === 'boolean'
          ? { communityAlertsOptIn: body.communityAlertsOptIn }
          : {}),
        ...(typeof body.locationConsent === 'boolean'
          ? { locationConsent: body.locationConsent }
          : {}),
        ...(body.voiceSpeed === 'slow' || body.voiceSpeed === 'normal'
          ? { voiceSpeed: body.voiceSpeed }
          : {}),
      };
      saveDb(db);
      res.json({
        farmer: db.farmer,
        communityAlerts: db.farmer.communityAlertsOptIn
          ? detectCommunityAlertClusters(db.communityPosts, 2)
          : [],
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Multimodal crop analysis via Gemini
  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const {
        description = '',
        cropHint = '',
        language = 'hi',
        media = [],
      } = req.body as {
        description?: string;
        cropHint?: string;
        language?: LanguageCode;
        media?: Array<{ url: string; mimeType?: string; type: 'image' | 'video' }>;
      };

      if (!description.trim() && (!Array.isArray(media) || media.length === 0)) {
        return res.status(400).json({
          error: 'Please speak/describe your crop problem or attach a photo/video.',
        });
      }

      const persistedMedia: MediaAttachment[] = (media || []).map((item, idx) => {
        if (item.url.startsWith('data:')) {
          const saved = saveMediaDataUrl(item.url, item.type);
          return {
            id: `med-${Date.now()}-${idx}`,
            type: item.type,
            url: saved.url,
            mimeType: saved.mimeType,
            createdAt: new Date().toISOString(),
          };
        }
        return {
          id: `med-${Date.now()}-${idx}`,
          type: item.type,
          url: item.url,
          mimeType: item.mimeType,
          createdAt: new Date().toISOString(),
        };
      });

      const analysis = await analyzeCropWithGemini({
        description,
        cropHint,
        language,
        mediaItems: persistedMedia,
      });

      res.json({ analysis, media: persistedMedia });
    } catch (err) {
      console.error('AI analyze error:', err);
      res.status(500).json({
        error: formatFriendlyGeminiError(err, req.body?.language),
      });
    }
  });

  // Conversational follow-up turn via Gemini
  app.post('/api/ai/followup', async (req, res) => {
    try {
      const {
        cropName,
        initialDescription,
        assessmentSummary,
        history = [],
        farmerReply,
        language = 'hi',
      } = req.body as {
        cropName: string;
        initialDescription: string;
        assessmentSummary: string;
        history?: ConversationMessage[];
        farmerReply: string;
        language?: LanguageCode;
      };

      if (!farmerReply?.trim()) {
        return res.status(400).json({ error: 'Reply text is required.' });
      }

      const result = await continueFollowUpConversation({
        cropName: cropName || 'Crop',
        initialDescription: initialDescription || '',
        assessmentSummary: assessmentSummary || '',
        history,
        farmerReply,
        language,
      });

      res.json(result);
    } catch (err) {
      console.error('AI followup error:', err);
      res.status(500).json({ error: formatFriendlyGeminiError(err, req.body?.language) });
    }
  });

  // Beginner Farmer 100% Desi / Chemical-Free New Crop Guide via Gemini
  app.post('/api/ai/new-crop-guide', async (req, res) => {
    try {
      const db = loadDb();
      const {
        goalOrCrop = '',
        soilType = '',
        waterAvailability = '',
        language = db.farmer.preferredLanguage || 'hi',
      } = req.body as {
        goalOrCrop?: string;
        soilType?: string;
        waterAvailability?: string;
        language?: LanguageCode;
      };

      const guide = await generateNewFarmerDesiGuide({
        goalOrCrop:
          goalOrCrop.trim() ||
          (language === 'hi'
            ? 'इस मौसम की सबसे बढ़िया और मुनाफे वाली फसल बिना केमिकल देसी तरीके से उगानी है'
            : 'Best profitable crop to grow right now using 100% desi chemical-free farming'),
        district: db.farmer.district,
        state: db.farmer.state,
        soilType,
        waterAvailability,
        language,
      });

      res.json({ guide });
    } catch (err) {
      console.error('New crop guide error:', err);
      res.status(500).json({ error: formatFriendlyGeminiError(err, req.body?.language) });
    }
  });

  // Audio transcription via Gemini 3.5 Transcribe (Free Tier)
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const { audioDataUrl, language = 'hi' } = req.body as {
        audioDataUrl?: string;
        language?: LanguageCode;
      };
      if (!audioDataUrl) {
        return res.status(400).json({ error: 'Audio recording is required.' });
      }
      const parsed = extractMimeAndBase64(audioDataUrl);
      if (!parsed) {
        return res.status(400).json({ error: 'Invalid audio format.' });
      }

      const transcript = await transcribeFarmerAudio({
        base64Audio: parsed.data,
        mimeType: parsed.mimeType,
        language,
      });
      res.json({ transcript, engine: 'gemini' });
    } catch (err) {
      console.error('Transcription error:', err);
      res.status(500).json({ error: formatFriendlyGeminiError(err, req.body?.language) });
    }
  });

  // Text-to-Speech WAV via Gemini 3.8 Flash Lite TTS with graceful Free-Tier fallback
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language = 'hi', slow = true } = req.body as {
        text?: string;
        language?: LanguageCode;
        slow?: boolean;
      };
      if (!text?.trim()) {
        return res.status(400).json({ error: 'Text is required for speech generation.' });
      }
      const audioBase64 = await synthesizeFarmerSpeech({ text, language, slow });
      return res.json({
        audioBase64,
        mimeType: 'audio/wav',
        fallback: audioBase64 ? 'gemini' : 'browser',
      });
    } catch {
      return res.json({
        audioBase64: null,
        mimeType: 'audio/wav',
        fallback: 'browser',
      });
    }
  });

  // Save a crop report to history
  app.post('/api/reports', (req, res) => {
    try {
      const db = loadDb();
      const body = req.body as Partial<CropReport>;
      if (!body.description && (!body.media || body.media.length === 0)) {
        return res.status(400).json({ error: 'Report must include description or media.' });
      }

      const now = new Date().toISOString();
      const persistedMedia: MediaAttachment[] = (body.media ?? []).map((m, i) => {
        if (m.url.startsWith('data:')) {
          const saved = saveMediaDataUrl(m.url, m.type);
          return { ...m, id: m.id || `med-${Date.now()}-${i}`, url: saved.url, mimeType: saved.mimeType };
        }
        return m;
      });

      const newReport: CropReport = {
        id: `rep-${Date.now()}`,
        farmerId: db.farmer.id,
        farmerName: db.farmer.name,
        village: db.farmer.village,
        district: db.farmer.district,
        state: db.farmer.state,
        cropName: body.cropName || body.preliminaryAssessment?.cropIdentified || 'फसल (Crop)',
        language: body.language || db.farmer.preferredLanguage,
        createdAt: now,
        updatedAt: now,
        description: body.description || '',
        media: persistedMedia,
        preliminaryAssessment: body.preliminaryAssessment!,
        followUpMessages: body.followUpMessages ?? [],
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: now,
            note: body.description || 'Initial crop observation saved.',
            mediaUrl: persistedMedia[0]?.url,
            mediaType: persistedMedia[0]?.type,
            progressStatus: 'initial',
            comparisonSummary:
              (body.language || db.farmer.preferredLanguage) === 'hi'
                ? 'प्रारंभिक रिपोर्ट दर्ज की गई।'
                : 'Initial baseline observation recorded.',
            confidenceNote:
              (body.language || db.farmer.preferredLanguage) === 'hi'
                ? 'प्रारंभिक अवलोकन'
                : 'Initial observation',
          },
        ],
      };

      db.reports = [newReport, ...db.reports];
      saveDb(db);
      res.status(201).json({ report: newReport });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Append follow-up messages to an existing report
  app.post('/api/reports/:id/followup', async (req, res) => {
    try {
      const db = loadDb();
      const report = db.reports.find((r) => r.id === req.params.id);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      const { farmerReply, language = report.language } = req.body as {
        farmerReply?: string;
        language?: LanguageCode;
      };
      if (!farmerReply?.trim()) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }

      const farmerMsg: ConversationMessage = {
        id: `msg-${Date.now()}-f`,
        role: 'farmer',
        text: farmerReply.trim(),
        createdAt: new Date().toISOString(),
      };

      const aiRes = await continueFollowUpConversation({
        cropName: report.cropName,
        initialDescription: report.description,
        assessmentSummary: report.preliminaryAssessment.spokenSummary,
        history: report.followUpMessages,
        farmerReply: farmerReply.trim(),
        language,
      });

      const assistantMsg: ConversationMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: aiRes.reply,
        createdAt: new Date().toISOString(),
      };

      report.followUpMessages.push(farmerMsg, assistantMsg);
      report.updatedAt = new Date().toISOString();
      saveDb(db);

      res.json({ report, suggestExpert: aiRes.suggestExpert });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Submit follow-up photo/video to compare crop health timeline
  app.post('/api/reports/:id/timeline', async (req, res) => {
    try {
      const db = loadDb();
      const report = db.reports.find((r) => r.id === req.params.id);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      const {
        note = '',
        mediaUrl,
        mediaType = 'image',
        language = report.language,
      } = req.body as {
        note?: string;
        mediaUrl?: string;
        mediaType?: 'image' | 'video';
        language?: LanguageCode;
      };

      let finalUrl = mediaUrl;
      let mimeType: string | undefined;
      if (mediaUrl && mediaUrl.startsWith('data:')) {
        const saved = saveMediaDataUrl(mediaUrl, 'followup');
        finalUrl = saved.url;
        mimeType = saved.mimeType;
      }

      const previousEntry = report.timeline[report.timeline.length - 1];
      const comparison = await compareCropTimelineWithGemini({
        cropName: report.cropName,
        previousNote: previousEntry?.note || report.description,
        previousMediaUrl: previousEntry?.mediaUrl || report.media[0]?.url,
        currentNote: note || 'Follow-up observation submitted.',
        currentMediaUrl: finalUrl,
        language,
      });

      const now = new Date().toISOString();
      if (finalUrl) {
        const newMedia: MediaAttachment = {
          id: `med-${Date.now()}`,
          type: mediaType,
          url: finalUrl,
          mimeType,
          caption: note || 'Follow-up observation',
          createdAt: now,
        };
        report.media.push(newMedia);

        if (report.expertCaseId) {
          const linkedCase = db.expertCases.find((c) => c.id === report.expertCaseId);
          if (linkedCase) {
            linkedCase.followUpMedia.push(newMedia);
            linkedCase.updatedAt = now;
          }
        }
      }

      report.timeline.push({
        id: `tl-${Date.now()}`,
        date: now,
        note: note || (language === 'hi' ? 'नई फॉलो-अप तस्वीर जोड़ी गई' : 'Follow-up photo added'),
        mediaUrl: finalUrl,
        mediaType,
        progressStatus: comparison.progressStatus,
        comparisonSummary: comparison.comparisonSummary,
        confidenceNote: comparison.confidenceNote,
      });
      report.updatedAt = now;

      saveDb(db);
      res.json({ report });
    } catch (err) {
      console.error('Timeline comparison error:', err);
      res.status(500).json({ error: formatFriendlyGeminiError(err, req.body?.language) });
    }
  });

  // Farmer submits a case to the Agricultural Expert Connect queue
  app.post('/api/expert-cases', (req, res) => {
    try {
      const db = loadDb();
      const { reportId, consentApproved, farmerNote } = req.body as {
        reportId: string;
        consentApproved: boolean;
        farmerNote?: string;
      };
      if (!consentApproved) {
        return res.status(400).json({ error: 'Farmer consent is required before sharing case.' });
      }
      const report = db.reports.find((r) => r.id === reportId);
      if (!report) {
        return res.status(404).json({ error: 'Crop report not found.' });
      }

      if (report.expertCaseId) {
        const existing = db.expertCases.find((c) => c.id === report.expertCaseId);
        if (existing) {
          return res.json({ expertCase: existing, report });
        }
      }

      const now = new Date().toISOString();
      const newCase: ExpertCase = {
        id: `exp-case-${Date.now()}`,
        reportId: report.id,
        farmerId: report.farmerId,
        farmerName: report.farmerName,
        farmerDistrict: report.district,
        farmerState: report.state,
        cropName: report.cropName,
        createdAt: now,
        updatedAt: now,
        status: 'pending',
        consentApproved: true,
        farmerVoiceTranscript: farmerNote?.trim()
          ? `${report.description}\n(${farmerNote.trim()})`
          : report.description,
        media: report.media,
        aiAssessment: report.preliminaryAssessment,
        aiUncertaintyReason:
          report.preliminaryAssessment.uncertaintyReason ||
          'Farmer requested human agricultural expert verification.',
        previousReportsCount: Math.max(0, db.reports.length - 1),
        followUpMedia: [],
        expertResponses: [],
        isDemoWorkflow: true,
      };

      report.expertCaseId = newCase.id;
      report.updatedAt = now;
      db.expertCases = [newCase, ...db.expertCases];
      saveDb(db);

      res.status(201).json({ expertCase: newCase, report });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Expert updates case review status
  app.patch('/api/expert-cases/:id/status', (req, res) => {
    try {
      const db = loadDb();
      const target = db.expertCases.find((c) => c.id === req.params.id);
      if (!target) return res.status(404).json({ error: 'Case not found' });
      const { status } = req.body as { status?: ExpertCaseStatus };
      if (
        status !== 'pending' &&
        status !== 'active' &&
        status !== 'needs_followup' &&
        status !== 'completed'
      ) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      target.status = status;
      target.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ expertCase: target });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Expert requests additional photos or field information from the farmer
  app.post('/api/expert-cases/:id/request-followup', (req, res) => {
    try {
      const db = loadDb();
      const target = db.expertCases.find((c) => c.id === req.params.id);
      if (!target) return res.status(404).json({ error: 'Case not found' });
      const note = (req.body?.note as string)?.trim();
      if (!note) {
        return res.status(400).json({ error: 'Follow-up request details are required.' });
      }
      target.status = 'needs_followup';
      target.followUpRequestNote = note;
      target.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ expertCase: target });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Expert submits verified guidance response
  app.post('/api/expert-cases/:id/respond', (req, res) => {
    try {
      const db = loadDb();
      const body = req.body as Partial<ExpertGuidance>;
      if (!body.verifiedObservations?.trim() || !body.possibleDiagnosis?.trim()) {
        return res.status(400).json({
          error: 'Verified observations and possible diagnosis are required.',
        });
      }

      const guidance: ExpertGuidance = {
        id: `guid-${Date.now()}`,
        expertId: db.expert.id,
        expertName: db.expert.name,
        expertTitle: db.expert.title,
        submittedAt: new Date().toISOString(),
        verifiedObservations: body.verifiedObservations.trim(),
        possibleDiagnosis: body.possibleDiagnosis.trim(),
        recommendedNextSteps: Array.isArray(body.recommendedNextSteps)
          ? body.recommendedNextSteps.filter(Boolean)
          : [],
        preventiveMeasures: Array.isArray(body.preventiveMeasures)
          ? body.preventiveMeasures.filter(Boolean)
          : [],
        treatmentGuidance: body.treatmentGuidance?.trim() || 'Follow preventive care first.',
        safetyInstructions:
          body.safetyInstructions?.trim() ||
          'Wear protective gear and consult KVK before any chemical spray.',
        followUpInstructions:
          body.followUpInstructions?.trim() || 'Upload a follow-up photo after 5-7 days.',
        audioSummaryText:
          body.audioSummaryText?.trim() ||
          `${body.verifiedObservations.trim()} ${body.possibleDiagnosis.trim()}`,
        isDemoResponse: true,
      };

      const result = addExpertGuidanceToCase(req.params.id, guidance);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Farmer Community: create shared crop report
  app.post('/api/community/posts', (req, res) => {
    try {
      const db = loadDb();
      const body = req.body as {
        reportId?: string;
        isAnonymous?: boolean;
        shareAudience?: CommunityPost['shareAudience'];
        title?: string;
        summary?: string;
        cropName?: string;
        symptoms?: string[];
        mediaUrl?: string;
      };

      if (!body.title?.trim() || !body.summary?.trim()) {
        return res.status(400).json({ error: 'Title and summary are required to share.' });
      }

      const newPost: CommunityPost = {
        id: `post-${Date.now()}`,
        reportId: body.reportId,
        authorName: body.isAnonymous ? 'अनाम किसान (Anonymous)' : db.farmer.name,
        isAnonymous: Boolean(body.isAnonymous),
        district: db.farmer.locationConsent ? db.farmer.district : 'Protected Area',
        state: db.farmer.locationConsent ? db.farmer.state : 'India',
        cropName: body.cropName || 'फसल (Crop)',
        shareAudience: body.shareAudience || 'community',
        title: body.title.trim(),
        summary: body.summary.trim(),
        symptoms: Array.isArray(body.symptoms) ? body.symptoms.filter(Boolean) : [],
        mediaUrl: body.mediaUrl,
        createdAt: new Date().toISOString(),
        similarReportsCount: 0,
        similarReporters: [],
        replies: [],
      };

      db.communityPosts = [newPost, ...db.communityPosts];
      if (body.reportId) {
        const rep = db.reports.find((r) => r.id === body.reportId);
        if (rep) rep.sharedPostId = newPost.id;
      }
      saveDb(db);

      const alerts = db.farmer.communityAlertsOptIn
        ? detectCommunityAlertClusters(db.communityPosts, 2)
        : [];
      res.status(201).json({ post: newPost, communityAlerts: alerts });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Other farmers report similar symptoms in their field
  app.post('/api/community/posts/:id/similar', (req, res) => {
    try {
      const db = loadDb();
      const post = db.communityPosts.find((p) => p.id === req.params.id);
      if (!post) return res.status(404).json({ error: 'Community post not found' });

      const reporter = (req.body?.reporterName as string)?.trim() || db.farmer.name;
      if (!post.similarReporters.includes(reporter)) {
        post.similarReporters.push(reporter);
        post.similarReportsCount += 1;
      }
      saveDb(db);

      const alerts = db.farmer.communityAlertsOptIn
        ? detectCommunityAlertClusters(db.communityPosts, 2)
        : [];
      res.json({ post, communityAlerts: alerts });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Reply / discuss on a community post
  app.post('/api/community/posts/:id/reply', (req, res) => {
    try {
      const db = loadDb();
      const post = db.communityPosts.find((p) => p.id === req.params.id);
      if (!post) return res.status(404).json({ error: 'Community post not found' });

      const text = (req.body?.text as string)?.trim();
      if (!text) return res.status(400).json({ error: 'Reply text is required.' });

      post.replies.push({
        id: `creply-${Date.now()}`,
        authorName: db.farmer.name,
        district: db.farmer.locationConsent ? db.farmer.district : 'India',
        text,
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
      res.json({ post });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Report / flag a community post for moderation
  app.post('/api/community/posts/:id/report', (req, res) => {
    try {
      const db = loadDb();
      const post = db.communityPosts.find((p) => p.id === req.params.id);
      if (!post) return res.status(404).json({ error: 'Community post not found' });
      post.reportedCount = (post.reportedCount || 0) + 1;
      saveDb(db);
      res.json({ post });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KrishiVaani server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
