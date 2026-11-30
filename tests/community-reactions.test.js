import { describe, it, expect } from 'vitest'
import {
  addMessage,
  getMessages,
  toggleReaction,
  setTyping,
  getPresence,
  deleteMessage,
} from '@/lib/community'

describe('message reactions (memory fallback)', () => {
  it('starts empty and shows the reaction summary after adding one', async () => {
    const cat = 'reaction-unit-' + Date.now().toString(36)
    const msg = await addMessage(cat, 'Sunita Verma', 'hello everyone', null, 'clxuser1')
    await toggleReaction(cat, msg.id, '👍', { id: 'clxuser2', name: 'Aarav Nair' })

    const data = await getMessages(cat, { id: 'clxuser2', name: 'Aarav Nair' })
    const m = data.messages.find((x) => x.id === msg.id)
    expect(m.reactions['👍']).toEqual({ count: 1, mine: true })
  })

  it('toggles off, and counts distinct users', async () => {
    const cat = 'reaction-unit-' + Date.now().toString(36)
    const msg = await addMessage(cat, 'Sunita Verma', 'hello', null, 'clxuser1')
    await toggleReaction(cat, msg.id, '❤️', { id: 'clxuser2', name: 'Aarav' })
    await toggleReaction(cat, msg.id, '❤️', { id: 'clxuser3', name: 'Diya' })

    let data = await getMessages(cat, { id: 'clxuser2', name: 'Aarav' })
    expect(data.messages.find((x) => x.id === msg.id).reactions['❤️']).toEqual({ count: 2, mine: true })

    await toggleReaction(cat, msg.id, '❤️', { id: 'clxuser2', name: 'Aarav' })
    data = await getMessages(cat, { id: 'clxuser2', name: 'Aarav' })
    expect(data.messages.find((x) => x.id === msg.id).reactions['❤️']).toEqual({ count: 1, mine: false })
  })

  it('rejects emojis outside the allow-list', async () => {
    const ok = await toggleReaction('any-cat', 'any-message', '💣', { id: 'clxuser1', name: 'X' })
    expect(ok).toBe(false)
  })
})

describe('live presence (memory fallback)', () => {
  it('marks a heartbeat as online and a typing flag as active', async () => {
    const cat = 'presence-unit-' + Date.now().toString(36)
    await setTyping(cat, { id: 'clxuser2', name: 'Aarav Nair' }, true)
    const presence = await getPresence(cat)
    const me = presence.find((p) => p.userId === null && p.name === 'Aarav Nair')
    expect(me).toBeTruthy()
    expect(me.typing).toBe(true)
  })
})

describe('deleteMessage permissions (memory fallback)', () => {
  it('lets the author hard-delete their own message for everyone', async () => {
    const cat = 'delete-unit-' + Date.now().toString(36)
    const msg = await addMessage(cat, 'Sunita Verma', 'hi', null, 'clxuser1')
    const ok = await deleteMessage(msg.id, { id: 'clxuser1', name: 'Sunita Verma' }, 'everyone')
    expect(ok).toBe(true)
    const data = await getMessages(cat, { id: 'clxuser1', name: 'Sunita Verma' })
    expect(data.messages.find((x) => x.id === msg.id)).toBeUndefined()
  })

  it('refuses delete-for-everyone from an unrelated member', async () => {
    const cat = 'delete-unit-' + Date.now().toString(36) + 'b'
    const msg = await addMessage(cat, 'Sunita Verma', 'hi', null, 'clxuser1')
    const ok = await deleteMessage(msg.id, { id: 'clxuser99', name: 'Unrelated' }, 'everyone')
    expect(ok).toBe(false)
    const data = await getMessages(cat, { id: 'clxuser99', name: 'Unrelated' })
    expect(data.messages.find((x) => x.id === msg.id)).toBeTruthy()
  })

  it('rejects hard-delete from anonymous viewers', async () => {
    const cat = 'delete-unit-' + Date.now().toString(36) + 'c'
    const msg = await addMessage(cat, 'Sunita Verma', 'hi', null, 'clxuser1')
    const ok = await deleteMessage(msg.id, null, 'everyone')
    expect(ok).toBe(false)
    const data = await getMessages(cat, null)
    expect(data.messages.find((x) => x.id === msg.id)).toBeTruthy()
  })

  it('hides for-self only for the acting viewer', async () => {
    const cat = 'delete-unit-' + Date.now().toString(36) + 'd'
    const msg = await addMessage(cat, 'Sunita Verma', 'hi', null, 'clxuser1')
    await deleteMessage(msg.id, { id: 'clxuser99', name: 'A' }, 'me')
    const mine = await getMessages(cat, { id: 'clxuser99', name: 'A' })
    const other = await getMessages(cat, { id: 'clxuser1', name: 'Sunita Verma' })
    expect(mine.messages.find((x) => x.id === msg.id)).toBeUndefined()
    expect(other.messages.find((x) => x.id === msg.id)).toBeTruthy()
  })
})