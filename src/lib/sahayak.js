// Sahayak — the on-site AI assistant for Peer Connect.
// Returns an intent identifier the UI maps to translated reply keys. When an
// LLM is configured (see /api/sahayak) the live chat answers with the model
// instead; this engine is the fast, offline fallback that also powers the
// no-network demo.

const KEYWORDS = {
  greeting: ['hi', 'hello', 'hey', 'namaste', 'namaskar', 'salaam', 'hii', 'helo', 'hola', 'good morning', 'good evening', 'good afternoon', 'kaise', 'kya haal', 'pranam'],
  pension: ['pension', 'retire', 'old age', 'vriddha', 'vrudha', 'pensioner', 'pf form', 'provident', 'sevavruddha'],
  ration: ['ration', 'pds', 'food', 'grain', 'rice', 'wheat', 'khadya', 'annapurna', 'food supply', 'food scheme', 'khadya suraksha', 'poshan'],
  kisan: ['kisan', 'pm-kisan', 'pmkisan', 'farmer', 'crop', 'khet', 'agriculture', 'fasal'],
  ayushman: ['ayushman', 'health insurance', 'hospital', 'pmjay', 'jay', 'health card', 'insurance claim', 'ilaj', 'treatment', 'astha'],
  awas: ['awas', 'housing', 'house', 'ghar', 'pmay', 'home loan', 'shelter', 'makaan'],
  mgnrega: ['mgnrega', 'nrega', 'job', 'wage', 'employment', 'work', 'rozgar', 'labour', 'majdur', 'kam'],
  scheme: ['scheme', 'yojana', 'yojna', 'benefit', 'subsidy', 'entitle', 'scholar', 'what am i', 'eligible', 'apply', 'sarkari', 'free'],
  verify: ['verify', 'verification', 'aadhaar', 'ekyc', 'e-kyc', 'xml', 'otp', 'identity check', 'uidai', 'aadhaar number', 'document'],
  report: ['report', 'grievance', 'complaint', 'shikayat', 'file a', 'issue', 'problem', 'samasya', 'complain', 'darna'],
  community: ['community', 'peer', 'group', 'join', 'chat', 'sath', 'doston', 'forum', 'message', 'sena'],
  location: ['location', 'india', 'pin code', 'pincode', 'district', 'state', 'jagah', 'city', 'village', 'gaon', 'mohalla', 'ward'],
  help: ['help', 'what can you do', 'how do i', 'kya kar sakte', 'options', 'guide', 'suggest', 'menu'],
  site: ['what is sabka adhikar', 'sabka adhikar', 'what is adhikar setu', 'what does this site do', 'what does this website do', 'what is this site', 'how does this app work', 'about the site', 'about adhikar', 'about this website', 'features', 'what can i do here', 'what does this app do', 'what is the website', 'ye website', 'website kya', 'app kya hai', 'platform', 'what are the pages', 'sections'],
  demo: ['demo', 'sandbox', 'try it', 'try the app', 'before signing', 'without signing', 'sample data', 'practice', 'pretend'],
  upload: ['upload', 'photo', 'image', 'file', 'attach', 'attachment', 'size', '1 gb', 'gb', 'mb', 'megabyte', 'gigabyte', 'document', 'share file', 'picture', 'send photo'],
  languages: ['language', 'languages', 'hindi', 'tamil', 'bengali', 'marathi', 'urdu', 'telugu', 'kannada', 'punjabi', 'gujarati', 'malayalam', 'assamese', 'odiya', 'odia', 'translate', 'change language', 'switch language'],
  track: ['track', 'tracking id', 'tracking', 'status', 'follow up', 'follow-up', 'my grievance', 'where is my complaint', 'update on', 'progress', 'pending', 'how do i check'],
  security: ['secure', 'security', 'privacy', 'private', 'safe', 'tamper', 'inspect', 'fake', 'spoof', 'forged', 'hack', 'data safe', 'is my data', 'signature', 'trust', 'trustworthy'],
  thanks: ['thanks', 'thank you', 'dhanyavad', 'shukriya', 'great', 'awesome', 'nice', 'perfect', 'ok done'],
  bye: ['bye', 'goodbye', 'see you', 'tata', 'alvida', 'ok bye'],
}

// Credentials / secrets must never be surfaced by the assistant. If a visitor
// asks for a password, key, OTP value, access code or any secret, we refuse
// before anything is sent to the model (the model data never contains secrets
// either — they live only in server environment variables).
const CRED_HARD = /(password|passcode|credentials?|secret|api[ _-]?key|access[ _-]?(key|code|password)|private[ _-]?key)/i
const ASK_HARD = /(what|whats|which|where|who|how|give|reveal|show|share|tell|find|send|leak|forgot|reset|recover|need|want|know|my|mine|type|enter|have|is it|please)/i
const OTP_VALUE = /\b(otp|pin|verification code|auth code|one-time password)\b/i
const NOT_VALUE_ASK = /(didn|did not|not|wrong|invalid|error|failed|issue with|problem with|don'?t|dont|again|resend|receive|expired|stuck|why)/i

export function isSecretRequest(text) {
  const lower = String(text || '').slice(0, 400).toLowerCase()
  if (!lower.trim()) return false
  if (CRED_HARD.test(lower)) {
    if (ASK_HARD.test(lower)) return true
    if (lower.trim().split(/\s+/).length <= 2) return true
  }
  if (OTP_VALUE.test(lower)) {
    if (NOT_VALUE_ASK.test(lower)) return false
    if (/(what|whats|what'?s|my|our|give me|show me|tell me|send me|need|want|please)\b/.test(lower)) return true
  }
  return false
}

function escWord(w) {
  return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Keyword matching uses whole-word boundaries so short keywords like "hi" do
// not trigger inside ordinary words ("which", "this") and phrases match only
// where they actually occur.
function match(text, words) {
  const t = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/gi, ' ')
  return words.some((w) => {
    const e = escWord(w)
    return new RegExp(`(^|[^a-z0-9])${e}([^a-z0-9]|$)`).test(t)
  })
}

function findIntent(text) {
  const t = String(text || '').trim()
  if (!t) return 'greeting'
  if (isSecretRequest(t)) return 'secret'
  // Greetings/salutations and closers first so they are not swallowed by more
  // generic topics (e.g. "hello, report" → greeting is fine).
  if (match(t, KEYWORDS.greeting) && t.length < 60) return 'greeting'
  if (match(t, KEYWORDS.bye)) return 'bye'
  if (match(t, KEYWORDS.thanks)) return 'thanks'
  if (match(t, KEYWORDS.help)) return 'help'
  if (match(t, KEYWORDS.site)) return 'site'
  if (match(t, KEYWORDS.demo)) return 'demo'
  if (match(t, KEYWORDS.upload)) return 'upload'
  if (match(t, KEYWORDS.languages)) return 'languages'
  if (match(t, KEYWORDS.track)) return 'track'
  if (match(t, KEYWORDS.security)) return 'security'
  if (match(t, KEYWORDS.pension)) return 'pension'
  if (match(t, KEYWORDS.ration)) return 'ration'
  if (match(t, KEYWORDS.kisan)) return 'kisan'
  if (match(t, KEYWORDS.ayushman)) return 'ayushman'
  if (match(t, KEYWORDS.awas)) return 'awas'
  if (match(t, KEYWORDS.mgnrega)) return 'mgnrega'
  if (match(t, KEYWORDS.verify)) return 'verify'
  if (match(t, KEYWORDS.report)) return 'report'
  if (match(t, KEYWORDS.community)) return 'community'
  if (match(t, KEYWORDS.location)) return 'location'
  if (match(t, KEYWORDS.scheme)) return 'scheme'
  return 'fallback'
}

// Quick-reply chips shown under the assistant thread so a conversation can
// start with one tap. Keys are UI translation keys.
export const SAHAYAK_CHIPS = [
  'sahayakChipSite',
  'sahayakChipHelp',
  'sahayakChipPension',
  'sahayakChipVerify',
  'sahayakChipReport',
  'sahayakChipCommunity',
  'sahayakChipScheme',
]

// Map an intent to a UI translation key. The values live in the translation
// dictionaries so the assistant answers in the citizen's chosen language.
export function sahayakReplyKey(text) {
  const map = {
    greeting: 'sahayakGreeting',
    pension: 'sahayakPension',
    ration: 'sahayakRation',
    kisan: 'sahayakKisan',
    ayushman: 'sahayakAyushman',
    awas: 'sahayakAwas',
    mgnrega: 'sahayakMgnrega',
    scheme: 'sahayakScheme',
    verify: 'sahayakVerify',
    report: 'sahayakReport',
    community: 'sahayakCommunity',
    location: 'sahayakLocation',
    help: 'sahayakHelp',
    site: 'sahayakSite',
    demo: 'sahayakDemo',
    upload: 'sahayakUpload',
    languages: 'sahayakLanguages',
    track: 'sahayakTrack',
    security: 'sahayakSecurity',
    thanks: 'sahayakThanks',
    bye: 'sahayakBye',
    secret: 'sahayakSecretRefusal',
    fallback: 'sahayakFallback',
  }
  return map[findIntent(text)]
}