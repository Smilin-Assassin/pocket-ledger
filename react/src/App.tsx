import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { app, auth, db, F } from './firebase'
import { makeSpaces } from './data/spaces.js'
import { connect } from './data/store.js'
import { Gate, type GateView } from './auth/Gate'
import { AppShell } from './shell/AppShell'

const spaces = makeSpaces({ F, db, app })

export default function App() {
  const [view, setView] = useState<GateView>('loading')
  const [msg, setMsg] = useState('')
  const [ready, setReady] = useState(false)
  const pending = useRef<User | null>(null)
  const started = useRef(false)
  const joinCode = useRef(new URLSearchParams(location.search).get('join') || '')
  const invite = useRef(new URLSearchParams(location.search).get('invite') || '')

  async function enter(user: User, accessOk = false) {
    setView('loading')
    let admin = false
    if (!accessOk) {
      try {
        const acc = await spaces.ensureAccess(user, invite.current)
        admin = !!acc.admin
      } catch (e: any) {
        const m = spaces.accessMsg(e)
        if (m && !invite.current && !/removed/.test(String(e?.message))) {
          const us0 = await spaces.getSnap(spaces.U(user.uid))
          const d0 = us0 && us0.exists() ? us0.data() : {}
          if (d0.personal || d0.household) return enter(user, true)
        }
        pending.current = user
        setMsg(m)
        setView('invite')
        return
      }
    } else {
      try { admin = !!JSON.parse(localStorage.getItem(spaces.accKey(user.uid)) || '{}').admin } catch { /* ignore */ }
    }
    let us = await spaces.getSnap(spaces.U(user.uid))
    let udata = us && us.exists() ? us.data() : {}
    try {
      if (!udata.personal && udata.household) {
        await spaces.migrate(user, udata.household, udata)
        us = await spaces.getSnap(spaces.U(user.uid))
        udata = us.data()
      }
    } catch (err) {
      console.error(err)
      setMsg("Couldn't finish updating your data. Check your connection and reopen the app.")
      return
    }
    if (!udata.personal) { pending.current = user; setView('setup'); return }
    if (joinCode.current && !(udata.spaces || []).includes(joinCode.current)) {
      try {
        await spaces.joinGroup(user, joinCode.current, udata.name)
        udata.spaces = (udata.spaces || []).concat(joinCode.current)
        localStorage.setItem('pl-space-' + user.uid, joinCode.current)
      } catch (e) { console.error(e) }
      history.replaceState(null, '', location.pathname)
      joinCode.current = ''
    }
    const list = await spaces.loadSpaces(user, udata)
    let cur = ''
    try { cur = localStorage.getItem('pl-space-' + user.uid) || '' } catch { /* ignore */ }
    const space = list.find((s: any) => s.id === cur) || list[0]
    if (started.current) return
    started.current = true
    connect({
      F, db, hid: space.id, space, spaces: list, profile: udata, user, app, sdk: '', admin,
      switchTo: (id: string) => { try { localStorage.setItem('pl-space-' + user.uid, id) } catch { /* ignore */ } location.reload() },
      joinGroup: (code: string) => spaces.joinGroup(user, code, udata.name),
      signOut: async () => { await signOut(auth); location.reload() },
    })
    setReady(true)
  }

  useEffect(() => onAuthStateChanged(auth, (user) => {
    if (started.current) { if (!user) location.reload(); return }
    if (!user) { setView('signin'); return }
    enter(user)
  }), [])

  if (ready) return <AppShell />
  return (
    <Gate
      view={view}
      msg={msg}
      onInvite={async (code) => {
        const user = pending.current!
        try { await spaces.ensureAccess(user, code); enter(user, true); return '' } catch (e: any) { return spaces.accessMsg(e) || "That invite code isn't valid." }
      }}
      onSetup={async (name, code) => {
        const user = auth.currentUser
        if (!user) return ''
        try {
          const personal = await spaces.createPersonal(user, name)
          await F.setDoc(spaces.U(user.uid), { personal, name, email: user.email || '', spaces: [] }, { merge: true })
          const c = spaces.codeFrom(code)
          if (c) { try { await spaces.joinGroup(user, c, name); localStorage.setItem('pl-space-' + user.uid, c) } catch (e) { console.error(e) } }
          enter(user)
          return ''
        } catch { return "Couldn't set up. Check your connection and try again." }
      }}
      onSignOut={async () => { await signOut(auth); location.reload() }}
    />
  )
}
