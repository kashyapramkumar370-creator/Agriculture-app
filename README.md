# KrishiVaani (कृषिवाणी) 🌾🎙️

> **"Technology should not expect farmers to understand computers. Technology should understand farmers."**

KrishiVaani is a state-of-the-art, voice-first AI agricultural assistant built specifically for Indian farmers. It enables farmers to speak naturally in Hindi or regional languages, share crop photos or short videos, receive evidence-based agricultural guidance, connect with human agricultural experts when AI is uncertain, share observations with nearby farmers, and access critical advice even when offline in rural areas with poor internet connectivity.

---

## 🚀 Key Features

1. **Voice-First Natural Interface**: 
   - Farmers can tap the giant microphone button or use live voice interaction to ask questions naturally in Hindi, Marathi, Punjabi, or English.
   - Text-to-speech feedback speaks answers automatically in a calm, patient advisor voice.

2. **Live Photo & Video Card (Multimodal Diagnostics)**:
   - Built-in live camera stream (`getUserMedia`) with cascading fallbacks, instant photo capture, video recording, and gallery upload support.
   - Client-side image compression downscales large phone photos (~5-15MB) into lightweight JPEGs to prevent payload failures and timeouts.

3. **Evidence-First Agricultural Reasoning & Multi-Crop Separation**:
   - Handles multi-crop queries (e.g. wheat yellowing + pea cultivation) by separating them into distinct, structured sections.
   - Evidence-first diagnosis for crop symptoms (like wheat yellowing) with targeted follow-up questions, safe actions now, and things to avoid until confirmed.

4. **100% Desi & Organic New Crop Guide**:
   - Master mentor guide for beginner farmers wanting to grow high-profit crops using natural, chemical-free methods (aged cow dung manure, Beejamrut, Jeevamrut, Neemastr, and KVK/desi seeds).

5. **Offline Resilience & Sync Queue**:
   - LocalStorage caching and offline advisory matching ensure critical crop guides and recent reports remain accessible during poor connectivity.
   - Automatic background synchronization (`syncPendingReports`) once internet reconnects.

6. **Expert Connect & Community Network**:
   - Seamless escalation to certified agricultural experts when cases are uncertain or risk is high.
   - Observation-based community network with non-alarmist regional pest/disease alert clusters.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons.
- **Backend**: Node.js, Express (`server.ts`).
- **AI Engine**: `@google/genai` (Gemini models for multimodal analysis, transcription, and conversational guidance).
- **Storage & Offline**: File system persistence (`/data`), localStorage caching, service worker sync queues.

---

## ⚙️ Getting Started & Installation

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/kashyapramkumar370-creator/Agriculture-app.git
   cd Agriculture-app
