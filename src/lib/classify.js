export const KNOWN_CATEGORIES = [
  'Biometric Failure',
  'Wrongful Exclusion',
  'Wage Delay',
  'Benefit Not Received',
  'Pension Delayed',
  'Ration Card Issue',
  'Housing Subsidy',
  'School Scholarship',
  'Healthcare Access',
  'Water Supply',
  'Road / Infrastructure',
  'Electricity',
  'Job / Employment',
  'Aadhaar Linking',
]

async function llmClassify(issue) {
  const key = process.env.LLM_API_KEY
  const base = process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1'
  const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'
  if (!key) return null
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
              "You help a civic welfare platform group citizen complaints. Given a citizen's problem, either match it to one of the EXISTING categories (list them) or, if it clearly does not fit any, invent a short sensible new category name (2-5 words, title case). Also say if it is new or existing. Reply STRICTLY as JSON with exactly two keys: {\"category\": \"<short name>\", \"new\": true/false}. Only reply with the JSON, nothing else.",
          },
          {
            role: 'user',
            content:
              'EXISTING CATEGORIES:\n' + KNOWN_CATEGORIES.join('\n') + '\n\nCITIZEN PROBLEM: ' + String(issue).slice(0, 800),
          },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const raw = (data?.choices?.[0]?.message?.content || '').trim()
    const m = raw.match(/\{[\s\S]*\}/)
    if (!m) return null
    const parsed = JSON.parse(m[0])
    const category = String(parsed.category || '').trim().slice(0, 60)
    if (!category) return null
    return { category, new: parsed.new === true }
  } catch {
    return null
  }
}

function keywordClassify(issue) {
  const lower = String(issue).toLowerCase()
  const rules = [
    ['Biometric Failure', /biometric|fingerprint|iris|aadhaar.*not match/i],
    ['Wrongful Exclusion', /wrongful|excluded|left out|not in list|not eligible wrongly/i],
    ['Wage Delay', /wage|salary|pay(ment| ment)?.*delay|payment pending/i],
    ['Pension Delayed', /pension|old age|senior citizen.*pay/i],
    ['Ration Card Issue', /ration|pds|food.*card|grocery.*card/i],
    ['Housing Subsidy', /housing|home|house|pmay|house.*subsidy/i],
    ['School Scholarship', /scholarship|student.*aid|education.*fee|scst.*scholarship/i],
    ['Healthcare Access', /hospital|health|medical|treatment|astha|insurance|ayushman/i],
    ['Water Supply', /water|drinking water|pipeline/i],
    ['Road / Infrastructure', /road|drainage|street|pothole|infrastructure|bridge/i],
    ['Electricity', /electricity|power|electric|light.*bill|transformer/i],
    ['Job / Employment', /job|employment|mnrega|nrega|work.*days|mgnrega/i],
    ['Aadhaar Linking', /aadhaar.*link|link.*aadhaar|aadhaar.*update/i],
    ['Benefit Not Received', /benefit|not received|didn't get|did not get|cheque|money.*not/i],
  ]
  for (const [name, re] of rules) {
    if (re.test(lower)) return { category: name, new: false }
  }
  const first = String(issue).trim().split(/\s+/).slice(0, 4).join(' ')
  const base = first ? first.charAt(0).toUpperCase() + first.slice(1) : 'New Issue'
  return { category: base.slice(0, 40), new: true }
}

export async function classify(issue) {
  const llm = await llmClassify(issue)
  return llm || keywordClassify(issue)
}
