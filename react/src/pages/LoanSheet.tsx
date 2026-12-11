import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Sheet, fieldCls } from '@/components/Sheet'
import { meId } from '@/data/store.js'
import { createLoan } from '@/data/actions.js'
import { num, todayISO, toast } from '@/data/util.js'

/** Add a loan: money you lent or borrowed. */
export function LoanSheet({ onClose }: { onClose: () => void }) {
  const [dir, setDir] = useState('lent')
  const [who, setWho] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [due, setDue] = useState('')
  const [inMonth, setInMonth] = useState(false)
  const [err, setErr] = useState('')

  function save() {
    const a = num(amount)
    if (!(a > 0)) return setErr('Enter the amount.')
    if (!who.trim()) return setErr('Who is it with?')
    createLoan({ direction: dir, counterparty: who.trim(), amount: a, date: date || todayISO(), due, person: meId(), inMonth })
    toast('Loan saved')
    onClose()
  }
  return (
    <Sheet title="Add a loan" onClose={onClose}>
      <div className="grid gap-3">
        <select className={fieldCls} aria-label="Kind of loan" value={dir} onChange={(e) => setDir(e.target.value)}>
          <option value="lent">I lent money</option><option value="borrowed">I borrowed money</option>
        </select>
        <input className={fieldCls} placeholder={dir === 'borrowed' ? 'Who did you borrow from?' : 'Who did you lend to?'} value={who} autoFocus onChange={(e) => setWho(e.target.value)} />
        <input className={fieldCls} inputMode="decimal" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <label className="grid gap-1 text-sm opacity-80">Date<input className={fieldCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="grid gap-1 text-sm opacity-80">Due date (optional)<input className={fieldCls} type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5" checked={inMonth} onChange={(e) => setInMonth(e.target.checked)} />Count it in this month's left to spend</label>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <div className="sticky bottom-0 -mx-1 bg-[var(--bg)] px-1 pb-1 pt-2">
          <GlassButton size="lg" material="tinted" className="w-full bg-[var(--accent)] text-white" onClick={save}>Save loan</GlassButton>
        </div>
      </div>
    </Sheet>
  )
}
