import { useState, type FormEvent, type ReactNode } from 'react'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '@/firebase'
import { GlassButton, } from '@/components/liquid-glass'
import { Card } from '@/components/Card'

export type GateView = 'loading' | 'signin' | 'invite' | 'setup'

const AUTH_MSG: Record<string, string> = {
  'auth/invalid-credential': "That email and password don't match. Check them, or create an account if you're new.",
  'auth/wrong-password': "That password isn't right for this email.",
  'auth/user-not-found': "There's no account with that email yet. Use Create account.",
  'auth/email-already-in-use': "There's already an account with that email. Use Sign in instead.",
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': "That email address doesn't look right.",
  'auth/missing-password': 'Enter your password.',
  'auth/network-request-failed': 'You seem to be offline. Connect to the internet to sign in.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
}
const authErr = (e: any) => AUTH_MSG[e?.code] || 'Something went wrong. Check your connection and try again.'

const field = 'h-12 w-full rounded-2xl border border-[var(--line)] bg-white/50 px-4 text-[16px] outline-none dark:bg-white/10'

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-5 py-10">
      <Card className="w-full p-6">
        <h1 className="mb-1 text-2xl font-extrabold">Pocket Ledger</h1>
        <p className="mb-5 text-sm opacity-70">{title}</p>
        {children}
      </Card>
    </main>
  )
}

export function Gate(p: {
  view: GateView
  msg: string
  onInvite: (code: string) => Promise<string>
  onSetup: (name: string, code: string) => Promise<string>
  onSignOut: () => void
}) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [text, setText] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  if (p.view === 'loading') {
    return <Frame title="Opening…">{p.msg && <p className="text-sm text-red-700">{p.msg}</p>}</Frame>
  }

  if (p.view === 'invite') {
    return (
      <Frame title="You need an invite to join. Paste the link or code you were sent.">
        <input className={field} placeholder="Invite link or code" value={text} onChange={(e) => setText(e.target.value)} />
        {(err || p.msg) && <p className="mt-3 text-sm text-red-700">{err || p.msg}</p>}
        <div className="mt-4 flex gap-3">
          <GlassButton disabled={busy} onClick={async () => {
            setBusy(true)
            const m = text.match(/invite=([A-Za-z0-9]+)/)
            const c = m ? m[1] : text.trim()
            setErr(/^[A-Za-z0-9]{6,40}$/.test(c) ? await p.onInvite(c) : 'Paste the invite link or code you were sent.')
            setBusy(false)
          }}>Continue</GlassButton>
          <GlassButton onClick={p.onSignOut}>Sign out</GlassButton>
        </div>
      </Frame>
    )
  }

  if (p.view === 'setup') {
    return (
      <Frame title="Welcome! What should we call you?">
        <input className={field} placeholder="Your name" value={text} onChange={(e) => setText(e.target.value)} />
        <input className={`${field} mt-3`} placeholder="Group invite link (optional)" value={code} onChange={(e) => setCode(e.target.value)} />
        {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
        <div className="mt-4 flex gap-3">
          <GlassButton disabled={busy} onClick={async () => {
            if (!text.trim()) return setErr('Enter your name.')
            setBusy(true)
            setErr(await p.onSetup(text.trim(), code))
            setBusy(false)
          }}>Continue</GlassButton>
          <GlassButton onClick={p.onSignOut}>Sign out</GlassButton>
        </div>
      </Frame>
    )
  }

  async function signIn(e: FormEvent) {
    e.preventDefault()
    setErr(''); setOk(''); setBusy(true)
    try { await signInWithEmailAndPassword(auth, email.trim(), pass) } catch (x) { setErr(authErr(x)) }
    setBusy(false)
  }
  return (
    <Frame title="Sign in to see your money.">
      <form onSubmit={signIn} className="grid gap-3">
        <input className={field} type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={field} type="password" autoComplete="current-password" placeholder="Password" value={pass} onChange={(e) => setPass(e.target.value)} />
        {err && <p className="text-sm text-red-700">{err}</p>}
        {ok && <p className="text-sm text-green-800">{ok}</p>}
        <div className="mt-1 flex flex-wrap gap-3">
          <GlassButton type="submit" disabled={busy}>Sign in</GlassButton>
          <GlassButton type="button" disabled={busy} onClick={async () => {
            setErr(''); setOk('')
            if (!email.trim()) return setErr('Enter your email first.')
            setBusy(true)
            try { await createUserWithEmailAndPassword(auth, email.trim(), pass) } catch (x) { setErr(authErr(x)) }
            setBusy(false)
          }}>Create account</GlassButton>
        </div>
        <button type="button" className="mt-1 self-start text-sm underline opacity-70" onClick={async () => {
          setErr(''); setOk('')
          if (!email.trim()) return setErr('Type your email above, then tap Forgot password again.')
          try { await sendPasswordResetEmail(auth, email.trim()); setOk('Check your inbox for a link to set a new password.') } catch (x) { setErr(authErr(x)) }
        }}>Forgot password?</button>
      </form>
    </Frame>
  )
}
