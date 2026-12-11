import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Sheet, fieldCls } from '@/components/Sheet'
import { EXP_CATS, INC_CATS, meId } from '@/data/store.js'
import { createRecurring } from '@/data/actions.js'
import { num, monthKey, toast } from '@/data/util.js'

const CATS: string[] = [...new Set<string>([...EXP_CATS, ...INC_CATS])]

/** Add a monthly bill or reminder. Nothing is added to Entries until you tap Paid. */
export function BillSheet({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [day, setDay] = useState('')
  const [remind, setRemind] = useState('7')
  const [type, setType] = useState('expense')
  const [cat, setCat] = useState('Rent & bills')
  const [err, setErr] = useState('')

  function save() {
    const a = num(amount), d = parseInt(day, 10)
    if (!name.trim()) return setErr('Give it a name, like Electricity.')
    if (!(a > 0)) return setErr('Enter the usual amount.')
    if (!(d >= 1 && d <= 31)) return setErr("Enter the day of the month it's due (1-31).")
    createRecurring({ type, amount: a, category: cat, note: name.trim(), person: meId(), day: d, remindDays: remind, startMonth: monthKey(new Date()) })
    toast('Reminder saved')
    onClose()
  }
  return (
    <Sheet title="Add a bill or reminder" onClose={onClose}>
      <div className="grid gap-3">
        <input className={fieldCls} placeholder="Name, like Electricity" value={name} autoFocus onChange={(e) => setName(e.target.value)} />
        <input className={fieldCls} inputMode="decimal" placeholder="Usual amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input className={fieldCls} inputMode="numeric" placeholder="Day of the month it is due (1-31)" value={day} onChange={(e) => setDay(e.target.value)} />
        <select className={fieldCls} value={remind} onChange={(e) => setRemind(e.target.value)}>
          {['3', '5', '7', '10', '14'].map((d) => <option key={d} value={d}>Remind me {d} days before</option>)}
        </select>
        <select className={fieldCls} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="expense">Money out (a bill)</option><option value="income">Money in</option>
        </select>
        <select className={fieldCls} value={cat} onChange={(e) => setCat(e.target.value)}>
          {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <div className="sticky bottom-0 -mx-1 bg-[var(--bg)] px-1 pb-1 pt-2">
          <GlassButton size="lg" material="tinted" className="w-full bg-[var(--accent)] text-white" onClick={save}>Save reminder</GlassButton>
        </div>
        <p className="text-sm opacity-70">Bills turn green, then amber, then red as the due day gets close. Nothing is added until you tap Paid.</p>
      </div>
    </Sheet>
  )
}
