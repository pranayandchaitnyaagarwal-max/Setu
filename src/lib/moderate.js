// Content moderation. We use a large multi-language blocklist (Latin/romanised
// AND native scripts) as a fast, deterministic first pass, and — when an LLM key
// is configured — an LLM as a multilingual safety net that catches slurs in any
// language/script the list doesn't yet contain. Anything that trips the filter
// is rejected at submit time, so the content is never stored or displayed.
//
// Matching rules:
//   * Native-script terms (non-ASCII)        -> substring match (scripts are
//     distinct, so this is safe and won't false-positive in English).
//   * Terms containing a space (phrases)      -> substring match.
//   * Terms ending in '*' (stems)             -> prefix match, so variants like
//     chutiyapa / fucking / raped are caught.
//   * Everything else (Latin words)           -> word-boundary match on both
//     sides, so "ass" doesn't match "assassin" and "puta" doesn't match
//     "computadora".

function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Normalize text to defeat common obfuscation: leet-speak, repeated letters, and
// punctuation/spaces inserted between letters. "f*u*c*k" -> "fuck", "fuuuck" ->
// "fuck", "sh1t" -> "shit", "a$$hole" -> "asshole". Word spaces are preserved
// so legitimate words keep their boundaries.
export function normalize(s) {
  let n = String(s || '').toLowerCase()
  const map = {
    $: 's', '@': 'a', '!': 'i', '0': 'o', '1': 'i', '3': 'e', '4': 'a',
    '5': 's', '7': 't', '8': 'b', '2': 'z', '9': 'g', '*': '',
  }
  for (const [k, v] of Object.entries(map)) n = n.split(k).join(v)
  n = n.replace(/[^a-z0-9\s]/g, '')
  n = n.replace(/(.)\1{2,}/g, '$1') // collapse 3+ repeated letters (elongated slurs)
  return n
}

const BLOCKLIST = [
  // ---------- English profanity / slurs ----------
  'abuse', 'arse', 'arsehole', 'ass', 'asshole', 'bastard', 'bitch', 'bitches',
  'bloody', 'bullshit', 'cock', 'cocksucker', 'crap', 'cunt', 'damn', 'dick',
  'dickhead', 'dyke', 'faggot', 'fuck', 'fucker', 'fucking', 'goddamn', 'jizz', 'kike',
  'motherfucker', 'nigga', 'nigger', 'piss', 'pissed', 'pussy', 'queer', 'retard',
  'retarded', 'scumbag', 'sexist', 'shag', 'sheepshagger', 'shit', 'slut', 'spic',
  'slag', 'skank', 'twat', 'wanker', 'whore', 'wench', 'stupid', 'idiot', 'moron',
  'loser', 'racist', 'hate',
  // threats / violence
  'kill', 'killer', 'killing', 'murder', 'bomb', 'terrorist', 'rape', 'raped',
  'rapist', 'genocide', 'ethnic cleansing',
  // sexual / illegal
  'cum', 'semen', 'ejaculate', 'pedo', 'pedophile', 'bestiality', 'necrophilia',
  'incest', 'beastiality',

  // ---------- Romanised Hindi / Urdu (stems = * only where safe) ----------
  'chutiya*', 'chutia*', 'bhosdi', 'bhosadi', 'bhosd*', 'madarchod', 'madarch*',
  'behenchod', 'behench*', 'gaand', 'gandu', 'randi', 'rand', 'harami', 'kutta',
  'kutiya', 'suar', 'gadha', 'bewakoof', 'loda', 'lund', 'lawda', 'sala', 'saala',
  'tatti', 'kaminey', 'kamina', 'chakka', 'hijra', 'betichod', 'randibaaz',
  'lapad', 'dala', 'gasht', 'bc',

  // ---------- Romanised Tamil ----------
  'punda', 'pundai', 'oombu', 'oombal', 'thevidiya', 'koothi', 'lanja', 'baadu',
  'baad', 'lavada',
  // ---------- Romanised Telugu ----------
  'bayata', 'gudu', 'guntalu', 'laccha', 'potti', 'lodu',
  // ---------- Romanised Kannada ----------
  'hunn',
  // ---------- Romanised Malayalam ----------
  'pavadam', 'pavan', 'thendi',
  // ---------- Romanised Bengali ----------
  'magi', 'beshya', 'harami', 'gadha',
  // ---------- Romanised Gujarati / Marathi / Punjabi ----------
  'baydi', 'bhanda',

  // ---------- Spanish ----------
  'puta', 'puto', 'putas', 'cabron', 'maricon', 'joder', 'mierda', 'pendejo',
  'hijo de puta', 'coño', 'cojones', 'culero', 'verga', 'pinche', 'culo',
  // ---------- Portuguese ----------
  'viado', 'caralho', 'buceta', 'punheta', 'filho da puta',
  // ---------- French ----------
  'putain', 'merde', 'connard', 'salope', 'encul', 'bite', 'fils de pute',
  // ---------- Italian ----------
  'puttana', 'cazzo', 'stronzo', 'figa', 'troia',
  // ---------- German ----------
  'arschloch', 'scheisse', 'scheiße', 'ficken', 'ficker', 'hurensohn',
  'miststück', 'schlampe',
  // ---------- Russian (translit) ----------
  'suka', 'blyad', 'pidor', 'pizda', 'pidoras', 'mudak', 'ebat',
  // ---------- Filipino / Indonesian ----------
  'gago', 'tangina', 'bobo', 'putang ina', 'anjing', 'kampret', 'kontol',
  // ---------- Arabic (translit, clear slurs) ----------
  'sharmoota', 'sharmuta', 'kahba', 'ibn el haram',

  // ---------- Native scripts ----------
  // Devanagari (Hindi/Marathi)
  'चुत', 'चुतिया', 'भोसड़ी', 'भोसदी', 'मादरचोद', 'बहनचोद', 'गांड', 'गंड', 'रंडी',
  'हरामी', 'लंड', 'लुंड', 'लोडा', 'कमीना', 'चाक्का', 'गांडू', 'बेवकूफ', 'साला',
  'बेटीचोद', 'रंडीबाज़',
  // Tamil
  'புண்ட', 'ஓம்ப', 'தேவிடியா', 'கூதி', 'லன்ஜ', 'பாவாட', 'புண்டை',
  // Telugu
  'బాడు', 'బాయట', 'గూడు', 'లచ్చ', 'పొట్టి',
  // Kannada
  'ಹುಣ್ಣ', 'ಗಾಂಡ',
  // Malayalam
  'പുണ്ട', 'പാവാട', 'തേവിടിയ',
  // Bengali
  'মাগি', 'বেশ্যা', 'হারামি', 'গাধা', 'বেটিচোদ',
  // Gujarati
  'બાયડી', 'ગાંડ',
  // Gurmukhi (Punjabi)
  'ਬੇਵਕੂਫ਼', 'ਗਾਂਡ',
  // Cyrillic (Russian)
  'сука', 'бляд', 'пидор', 'пизда', 'мудак', 'ебат', 'пидорас',

  // ---------- Extra clear slurs (unambiguous, well-known offensive terms) ----------
  'motherfuckerz', 'fucktard', 'fuckwit', 'fuckface', 'cuntz', 'bitchass',
  'slutbag', 'slutmuffin', 'whorebag', 'whoreface', 'shithead', 'shitbag',
  'scrote', 'smegma', 'clit', 'clitoris', 'dildo', 'jerkoff', 'wank',
  'wanking', 'masturbat', 'orgasm', 'boner', 'porn', 'sexting', 'mofo',
  'assfuck',   'dickhead', 'dickface', 'twatwaffle', 'asswiped', 'assed',
  'kys', 'kill yourself', 'neck yourself', 'r4pe', 'r-pe',
  'fucj', 'fuk', 'fucc', 'fck', 'fick', 'fuc',
  // Indian (Romanised) — unambiguous abusive terms
  'madarchodni', 'behenchod', 'bhenchod', 'maderchod', 'makkichod', 'betichod',
  'chudai', 'chudava', 'randibaaz', 'randwa', 'haramkhor', 'hijra',
  'chakka', 'bhosrika', 'bhonsrika', 'gaandfat', 'gaandu', 'gandu',
  'kaminey', 'kamina', 'kutte', 'kutiya', 'chutiya', 'chutia', 'landi',
  'lawda', 'lawde', 'lode', 'loda', 'lund', 'lauda', 'saale', 'mc',
  // Additional regional (Romanised) — clearly derogatory
  'luntha', 'chava', 'pavada', 'khanda', 'thendi', 'pungali', 'panchami',
  // Native-script additions
  'चूत', 'चूतिया', 'गांड', 'गंडू', 'लौड़ा', 'लोडा', 'भोसड़ीके', 'मादरचोदनी',
]

export function moderate(text) {
  const raw = String(text || '')
  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, reason: 'empty' }
  if (trimmed.length > 2000) return { ok: false, reason: 'too_long' }
  const lower = trimmed.toLowerCase()
  const norm = normalize(trimmed)
  // Whitespace-collapsed form catches spaced-out obfuscation like "a s s",
  // "f * u * c k" (as "fuck") or "c h u t" without harming normal words.
  const tight = norm.replace(/\s+/g, '')
  for (const term of BLOCKLIST) {
    // Native-script term -> substring on the original text (scripts are distinct)
    if (/[^\x00-\x7F]/.test(term)) {
      if (trimmed.includes(term)) return { ok: false, reason: 'inappropriate' }
      continue
    }
    // Phrase (contains a space) -> substring on both original and normalized
    if (term.includes(' ')) {
      if (lower.includes(term) || norm.includes(term) || tight.includes(term.replace(/\s+/g, ''))) return { ok: false, reason: 'inappropriate' }
      continue
    }
    // Stem (ends with '*') -> prefix match on normalized
    if (term.endsWith('*')) {
      const t = esc(term.slice(0, -1))
      if (new RegExp(`(^|[^a-z])${t}`, 'i').test(norm)) return { ok: false, reason: 'inappropriate' }
      if (new RegExp(`(^|[^a-z])${t}`, 'i').test(tight)) return { ok: false, reason: 'inappropriate' }
      continue
    }
    // Plain Latin word -> word-boundary on both sides (normalized catches obfuscation)
    const t = esc(term)
    if (new RegExp(`(^|[^a-z])${t}([^a-z]|$)`, 'i').test(lower)) return { ok: false, reason: 'inappropriate' }
    if (new RegExp(`(^|[^a-z])${t}([^a-z]|$)`, 'i').test(norm)) return { ok: false, reason: 'inappropriate' }
    if (new RegExp(`(^|[^a-z])${t}([^a-z]|$)`, 'i').test(tight)) return { ok: false, reason: 'inappropriate' }
  }
  return { ok: true }
}

// Optional AI moderation. If an LLM API key is configured (LLM_API_KEY), we ask
// the model to judge the text in ANY language (including transliteration);
// otherwise we fall back to the heuristic above. Configure via Vercel env:
//   LLM_API_KEY   – an OpenAI-compatible API key (e.g. Groq, free tier)
//   LLM_BASE_URL  – default https://api.groq.com/openai/v1
//   LLM_MODEL     – default llama-3.1-8b-instant
export async function moderateAsync(text) {
  const raw = String(text || '').trim()
  if (!raw) return { ok: false, reason: 'empty' }
  if (raw.length > 2000) return { ok: false, reason: 'too_long' }

  // The heuristic blocklist is always a hard block — it must never be
  // overruled by the LLM, otherwise obvious slurs could slip through if the
  // model is lenient.
  const heuristic = moderate(raw)
  if (!heuristic.ok) return heuristic

  const key = process.env.LLM_API_KEY
  const base = process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1'
  const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'

  if (!key) return heuristic

  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content:
              'You are a strict profanity and abuse moderator for a civic welfare platform. The input may contain TYPOS, misspellings, leet-speak, or obfuscation (e.g. "fucj" means "fuck", "sh1t" means "shit", "a$$" means "ass"). Decide if the text contains swearing, slurs, hate speech, sexual content, harassment, or abuse in ANY language (including transliterated text like "chutiya", "puta", "сука"). Be strict: when in doubt, answer "yes". Reply with exactly one word: yes or no.',
          },
          { role: 'user', content: raw.slice(0, 2000) },
        ],
      }),
    })
    if (!res.ok) return heuristic
    const data = await res.json()
    const answer = (data?.choices?.[0]?.message?.content || '').toLowerCase().trim()
    if (answer.startsWith('yes')) return { ok: false, reason: 'inappropriate' }
    return { ok: true }
  } catch {
    return heuristic
  }
}
