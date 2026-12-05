'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, Bot } from 'lucide-react'
import { useUi } from '@/lib/ui'
import { sahayakReplyKey } from '@/lib/sahayak'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import VoiceInput from '@/components/VoiceInput'

function BotAvatar() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
      <Bot size={17} />
    </span>
  )
}

export default function SahayakChat({ compact = false }) {
  const { u, lang, speechLang } = useUi()
  const [thread, setThread] = useState([])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const scrollRef = useRef(null)
  const typedSeq = useRef(0)

  useEffect(() => {
    // Welcome message from the assistant on first open.
    setThread([
      { id: 'bot-welcome', from: 'bot', text: u('sahayakGreeting') },
    ])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [thread, typing])

  const botReply = async (prompt) => {
    const seq = ++typedSeq.current
    setTyping(true)
    // Small "thinking" delay so the conversation feels alive.
    await new Promise((r) => setTimeout(r, 380 + Math.random() * 420))
    try {
      const res = await fetch('/api/sahayak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, lang: lang || 'en' }),
      })
      const data = res.ok ? await res.json() : null
      let text = null
      if (data?.mode === 'llm' && data.reply) {
        text = data.reply
      } else if (data?.mode === 'rule' && data.key) {
        text = u(data.key)
      } else if (data?.mode === 'secret') {
        text = u('sahayakSecretRefusal')
      }
      if (seq !== typedSeq.current) return
      setTyping(false)
      setThread((prev) => [...prev, { id: 'bot-' + Date.now(), from: 'bot', text: text || u('sahayakFallback') }])
    } catch {
      // Offline / network error → fall back to the deterministic local engine.
      if (seq !== typedSeq.current) return
      setTyping(false)
      setThread((prev) => [...prev, { id: 'bot-' + Date.now(), from: 'bot', text: u(sahayakReplyKey(prompt)) }])
    }
  }

  const send = (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || typing) return
    setThread((prev) => [...prev, { id: 'me-' + Date.now(), from: 'me', text }])
    setDraft('')
    botReply(text)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        className={`flex-1 space-y-4 overflow-y-auto ${compact ? 'px-3 py-3' : 'px-4 py-4'}`}
      >
        {thread.map((m) => (
          <div key={m.id} className={`flex gap-3 ${m.from === 'me' ? 'justify-end' : ''}`}>
            {m.from === 'bot' && <BotAvatar />}
            <div
              className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.from === 'me'
                  ? 'rounded-br-md bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'rounded-bl-md border border-neutral-200 bg-white text-neutral-800 dark:border-white/10 dark:bg-white/5 dark:text-neutral-100'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex gap-3">
            <BotAvatar />
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400" />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-neutral-200 p-3 dark:border-white/10">
        <div className="mb-2 flex items-start gap-1.5">
          <Sparkles size={13} className="mt-0.5 shrink-0 text-blue-500" aria-hidden="true" />
          <p className="text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">{u('sahayakHelp')}</p>
        </div>
        <form onSubmit={send} className="flex items-end gap-2">
          <div className="relative flex-1">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={u('sahayakInput')}
              className="pr-10"
              autoComplete="off"
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2">
              <VoiceInput speechLang={speechLang} onResult={(txt) => setDraft((prev) => (prev ? prev + ' ' : '') + txt)} />
            </div>
          </div>
          <Button type="submit" disabled={typing || !draft.trim()} size="sm" className="h-10 shrink-0 px-3 lg:h-9">>
            <Send size={14} className="mr-1" aria-hidden="true" /> {typing ? '…' : u('sahayakSend')}
          </Button>
        </form>
      </div>
    </div>
  )
}