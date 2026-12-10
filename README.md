# 📢 Raise: just say your problem

**Voice-first civic complaints for India.** A citizen speaks their problem in Tamil, Hindi, Bengali, English, or a mix of them. Raise understands it, finds the right department and area, reads it back for confirmation, files it, and sends updates back by voice. The official gets a **spoken daily brief** of what citizens are actually saying.

> No portal. No login maze. No forms. No running behind anyone for updates.

Built for the **Scaler × Wispr Flow "India Runs on Voice" hackathon**, theme: *Public infrastructure and civic services*.

---

## ▶️ Run it (one command)

```bash
docker compose up --build
```

Then open in **Google Chrome**:

| Page | URL |
|---|---|
| Citizen app | http://localhost:3000/ |
| Official console | http://localhost:3000/official |

**No API keys are needed.** Without keys, Raise runs in **demo mode**:
- **Voice** uses Chrome's built-in speech recognition and speech synthesis (Tamil, Hindi, Bengali, English).
- **Understanding** uses a built-in multilingual rule engine.

The app shows a "key not set" note at the bottom of each page so you know which mode you're in.

Without Docker: `node server.js`. It needs Node 18 or newer and has **zero npm dependencies**.

### Optional: switch on full AI
Copy `.env.example` to `.env` and add keys:

| Key | What it switches on |
|---|---|
| `SARVAM_API_KEY` | Sarvam AI speech-to-text (22 Indian languages, auto language detection, phone-quality audio) and Indian-voice text-to-speech |
| `LLM_API_KEY` (+ `LLM_BASE_URL`, `LLM_MODEL`) | An LLM for understanding free-form speech, the AI-written daily brief and answers to officials' questions. Works with any OpenAI-compatible API. |

If a paid service fails or goes down, Raise **automatically falls back** to the browser voice and the rule engine, so the core flow never breaks.

---

## 🌐 Languages
- **Built in (voice and text):** Tamil, Hindi, Bengali, English, written in respectful everyday language (common English words like "complaint" are fine, slang is avoided).
- **16 more Indian languages** through the 🌐 *More* menu: Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Nepali, Maithili, Konkani, Sindhi, Sanskrit, Dogri, Manipuri. The screen is translated by Google Translate, Raise listens in that language, and with a Sarvam key the speech is translated to English for understanding. Spoken replies read the translated screen text. (Needs internet.)

## 🎙️ The core voice flow (end to end)

1. **Citizen taps the mic and speaks**, for example *"அண்ணா நகர் 5வது தெருவில் மூணு நாளா தண்ணி வரல"* ("No water on Anna Nagar 5th street for 3 days").
2. **Raise understands it**: category (water), department (Water Supply), area and ward (Anna Nagar, Ward 8), urgency (high, because it has lasted 3+ days).
3. **It reads back in the same language**: *"அண்ணா நகர் பகுதியில் குடிநீர் பிரச்சனை. இது சரியா?"* ("Water problem in Anna Nagar. Is this correct?")
4. **Citizen says "ஆமாம்" / "हाँ" / "yes"**, or taps the big green button.
5. **The complaint is filed**, and the tracking number is spoken digit by digit: *"R A, 1 0 3 1"*.
6. **The official console updates live.** The issue joins its cluster, the ward map heats up, and it shows up in tomorrow's spoken brief.
7. **The official taps "Resolve"** and every citizen who reported that issue gets the update in their own language, with a ▶ play button.

## 📷 Photo (optional)
- In the app, the citizen can add a photo before confirming. The read-back card shows **City · Area · Ward · Issue · Photo (Uploaded / Not uploaded)**.
- They can also **add a photo later** from "My complaints", using the same phone number.
- **Phone-call channel (roadmap):** if a caller says "yes" to adding a photo, the agent says: *"Open Raise with this same number and add the picture. Your complaint will be registered once the photo is added. Or say 'skip photo' to register it now without one."*
- Photos are resized on the phone (max 1280 px) before upload, so it works on slow networks.

## 🛟 When things go wrong

| Situation | What Raise does |
|---|---|
| Silence or too short | "I didn't hear anything. Press the button and tell me your problem." |
| Noise or a low-confidence short phrase | Doesn't guess. Asks them to hold the phone closer and say it again. |
| Recognition unsure | Never files directly. Always reads back and asks for confirmation. Flags "check transcript" for the official. |
| No location mentioned | Asks only one thing: "Which street or area is this?", then merges the answer. |
| Two problems in one sentence | "I heard 2 different problems. I will file them separately." |
| Wrong understanding | Citizen says "no", Raise asks "What should I change?" and the correction is applied by voice. |
| Spoke a different language than selected | Quietly switches to the language they spoke. |
| Fails twice in a row | Offers a human callback: "Shall someone from our team call you?" The request shows up on the official console. |
| Same issue already reported in the area | Links them: "Others have also reported this. I have added your voice to it." The issue gets more priority. |
| Not a complaint ("hello") | Explains what Raise can help with. |
| Mic blocked or unsupported browser | Explains and opens the type-instead box. |
| Sarvam / LLM down or out of credits | Falls back to the browser voice and the rule engine automatically. |

## 📞 Call Raise (phone line)

People with basic phones can file a complaint by calling a number. No app, no data plan.

**Flow:** pick language (1 Tamil, 2 Hindi, 3 Bengali, 4 English) -> say the problem and place -> Raise reads it back -> press 1 to confirm -> complaint number is read out -> press 1 for another. If Raise cannot understand after 3 tries, it records a callback request for the officials.

- **Try it now, no number needed:** open `/call` (browser demo, same call flow). Chrome gives voice; typing works everywhere.
- **Real phone number:** the server speaks Twilio-style webhooks. Buy/rent a number from a provider that supports it, then set the number's voice webhook (HTTP POST) to `https://YOUR-HOST/api/call/twilio`. Set `TWILIO_AUTH_TOKEN` and `PUBLIC_URL` to reject fake requests.
- Complaints from calls show up in the official console like app complaints (source: call).

**Honest limits:** a toll-free 1800 number needs telecom registration and business KYC (weeks, not hours). Tamil and Bengali call-voice names depend on the provider, and phone speech recognition for Tamil and Bengali is weaker than Sarvam AI; recording the call and sending it to Sarvam STT is the planned upgrade. Not tested on a live phone line yet.

## ♿ Easy mode (accessibility)
Built for the people portals leave out, and it works for everyone.

| Feature | Who it helps |
|---|---|
| Voice in, voice out, in everyday spoken language (not formal or literary) | People who can't read or write well, first-time smartphone users |
| 🔠 Big letters | Elderly people, low vision |
| 🌓 Strong colours (high contrast) | Low vision, bright sunlight |
| 🐢 Slow voice | Elderly people, hard of hearing |
| 👆 Tap anywhere to speak | Blind users, shaky hands, motor difficulties |
| 🔊 Read the screen aloud (tap any text to hear it) | Blind and low-literacy users |
| ⌨️ Space bar to talk, screen-reader labels, visible focus | Keyboard and screen-reader users |
| 📳 Vibration when listening starts and when a complaint is filed | Deaf-blind users, noisy places |
| ✍️ Type instead | People who can't speak, or who are in a quiet place |

## 🏛️ Official console
- **Today's Brief**: a spoken summary of the top issues, with trends against yesterday, in English, Hindi, Tamil or Bengali.
- **Ask by voice**: for example *"Which wards still have pending water complaints?"*
- **Issue clusters** (same problem plus same area), a **ward heat map**, **callback requests**
- **🔊 Hear citizen**: plays each complaint aloud in the citizen's own language
- **Live 🔔 alert** the moment a new voice complaint arrives
- **One-tap status updates** with an optional note, delivered to citizens as voice updates in their language

## 🧱 Architecture

```
Browser (citizen / official)
  ├─ voice.js   mic → Sarvam STT (if key) → else Chrome speech recognition
  │             text → Sarvam TTS (if key) → else browser speech synthesis
  └─ fetch /api/*
Node.js server (no dependencies)
  ├─ lib/analyze.js  LLM (if key) → else multilingual rule engine
  ├─ lib/brief.js    clusters, trends, spoken brief, Q&A
  ├─ lib/store.js    JSON-file storage, duplicate linking
  ├─ lib/sarvam.js   Sarvam AI connector
  └─ lib/llm.js      any OpenAI-compatible LLM
```

Sample data: 30 fictional complaints across Chennai, Patna and Kolkata (5 areas each). Use "Reset demo data" on the official console to restore it.

Run the rule-engine checks with `npm test`.

## Prototype limits (honest)
- OTP login is skipped: the phone number is just an identifier.
- The phone-call channel (toll-free number with the same AI voice agent) is on the roadmap, not in this build.
- Browser speech recognition quality depends on Chrome. Sarvam gives much better accuracy for dialects and mixed speech.

### How the phone line treats KYC (silent verification)

- Each district has its own dedicated number (`lib/geo.js`, placeholders for now). The number dialled decides the district.
- While the caller talks, Raise silently checks whether their phone number belongs to a KYC-verified citizen (signed in with DigiLocker / Aadhaar OTP in the app). The agent never mentions it mid-call.
- The complaint is always saved. Verified callers: normal priority. Unverified callers: saved as **unverified**, ranked below verified ones, and after filing they hear a short notice. A link is sent by SMS, so any phone, including feature phones, can receive it.
- They have **24 hours** to verify. Verifying in time upgrades their complaints automatically; after that they stay unverified.
- The same issue already reported (same district, category and area) is merged and counted as an *unverified supporter*.
- Officials see an "Unverified" tag with the KYC deadline and an "Unverified" filter.
- Demo: The SMS is written to an outbox shown on `/call`, and is really sent through Fast2SMS Quick SMS when `FAST2SMS_API_KEY` is set (real phone-line calls only; set `FAST2SMS_ALLOW_SIM=1` to test from the browser demo with your own number); a real SMS provider plugs into `store.addMessage` (India needs a TRAI DLT-registered sender ID and template). Number `+91 98765 43210` is a pre-verified demo citizen; `+91 90000 11122` is not.
- People without a smartphone: the call and SMS work on any phone. Verification itself can be assisted at a CSC / panchayat office (plan, not built).


## Chennai first (current build)

- Raise is fully built for **Chennai**. Patna and Kolkata show as "coming soon" in the app, the officials' screen and on the phone line (a call to those numbers gets a short "launching soon" message).
- **Places:** about 158 Chennai localities with Tamil spellings (`lib/chennai_places.js`), taken from the Greater Chennai Corporation ward names and the Wikipedia neighbourhood list. Ward numbers are only recorded when the caller says one, because the corporation's ward-to-locality mapping is still being rechecked. Please have a Tamil speaker proof-read the Tamil names.
- **Phone line:** the caller hears the welcome and then says the language (Tamil, English or Hindi for Chennai; no keypad). Silence repeats the menu once; an unclear answer asks once more; after that Raise carries on in Tamil.
- **Natural voice:** set `SARVAM_API_KEY` on Vercel (Production + Preview). Without it every phone and browser falls back to the flat built-in browser voice.


## The complaint loop (closes only when the citizen says it's fixed)

- **Time limits and escalation.** Each department has a time limit, counted from the citizen's first call
  (demo defaults in `lib/store.js`, `SLA_HOURS`). Past the limit, the complaint moves up a level:
  ward officer → zonal officer → head of department. Forwarding never resets the clock.
- **One-tap forward.** Wrong department? The official sends it on from the dashboard. Same complaint number,
  history kept, the citizen is told and never has to file again.
- **"Is it really fixed?"** When an official marks a complaint fixed, it is not closed. The citizen gets an SMS with a
  link (`/fix?t=…`), sees the question in their app, or is asked on their next call. "Yes" closes it. "No" reopens it,
  one level up, with a fresh time limit. No answer in 3 days: closed as "no reply".
  Real SMS only for complaints from a real phone call (or `FAST2SMS_ALLOW_SIM=1` while testing).
- **Pilot numbers** (dashboard + `GET /api/pilot`): complaints filed, median time to file, share by phone call,
  first-ever complaints (one optional tap after filing), right department first time, fixes confirmed / reopened.
  Sample data is left out.
- Demo: `/fix?t=demo1002` opens the "is it fixed?" page for a sample complaint.

## Private admin area (owner only)

`/Private-Area`: service status (voice, SMS, storage), city numbers, the latest SMS messages, and "Reset demo data".
Sign-in name is `ADMIN_USER` (default `Hari`); the password is the `ADMIN_PASSWORD` environment variable and is never
stored in the code. Without `ADMIN_PASSWORD` the area stays locked. Five wrong tries lock it for 10 minutes.
The old public `/api/reset` is gone.

## Real phone number (Sarvam Voice Agents)

A Sarvam Voice Agent on a real number talks to the caller and calls these Raise endpoints as API tools
(POST, JSON; pass the caller's number from the "User Identifier" call-context variable):

- `/api/agent/pending` `{phone, language}` → `{has_pending, complaint_id, say}`: ask "is it fixed?" first if needed
- `/api/agent/fix-answer` `{phone, language, complaint_id, fixed}` → `{say}`
- `/api/agent/file` `{phone, language, problem, area}` → `{ok, complaint_ids, department, say}` or `{need: 'area'|'problem', say}`
- `/api/agent/status` `{phone, language}` → `{say}`

Optional: set `RAISE_AGENT_KEY` and send it as header `x-raise-key` from the agent tools.
Understanding uses Sarvam's own model (`sarvam-105b`) through `SARVAM_API_KEY` when no `LLM_API_KEY` is set;
clear complaints are still handled instantly by the rule engine.
