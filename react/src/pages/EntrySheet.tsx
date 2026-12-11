import { useEffect, useMemo, useState } from 'react'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import {
  state, db, meId, catOptions, visibleGoals, goalBalance, totalSavings, changed,
} from '@/data/store.js'
import { money, num, todayISO, toast } from '@/data/util.js'

export const MAX_AMOUNT = 10000000
const isoPlusDays = (n: number) => {
  const x = new Date(Date.now() + n * 864e5)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
}
const dateOk = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d >= '2000-01-01' && d <= isoPlusDays(366)
const agoMin = (t: number) => { const m = Math.round((Date.now() - (t || 0)) / 60e3); return m < 1 ? 'just now' : m === 1 ? 'a minute ago' : m + ' minutes ago' }
function likelyRepeat(e: any) {
  const now = Date.now(), n = (e.note || '').trim().toLowerCase()
  return state.entries.find((x: any) => x.type === e.type && Math.abs(+x.amount - +e.amount) < 0.005 && x.date === e.date && x.person === e.person &&
    now - (x.created || 0) < 10 * 60e3 && (!n || !x.note || x.note.trim().toLowerCase() === n)) || null
}

type T = 'expense' | 'income' | 'save' | 'withdraw'
const TYPES = [
  { value: 'expense' as T, label: 'Spent' }, { value: 'income' as T, label: 'Income' },
  { value: 'save' as T, label: 'Save' }, { value: 'withdraw' as T, label: 'Withdraw' },
]
const field = 'h-12 w-full rounded-2xl border border-[var(--line)] bg-white/60 px-4 text-[16px] outline-none dark:bg-white/10'

/** Add or edit one entry. The rules are the old form's: amount limits, date check, double-tap check for a likely repeat, withdraw limit. */
export function EntrySheet({ editId, onClose, preset }: { editId: string | null; onClose: () => void; preset?: { type: T; goalId: string } }) {
  const old = useMemo(() => (editId ? state.entries.find((x: any) => x.id === editId) : null), [editId])
  const [type, setType] = useState<T>((old && ['expense', 'income', 'save', 'withdraw'].includes(old.type) ? old.type : preset?.type || 'expense') as T)
  const [amount, setAmount] = useState(old ? String(old.amount) : '')
  const [date, setDate] = useState(old?.date || todayISO())
  const [note, setNote] = useState(old?.note || '')
  const [cat, setCat] = useState(old?.category && !['Savings', 'Moved'].includes(old.category) ? old.category : '')
  const [goal, setGoal] = useState(old?.goalId || preset?.goalId || '')
  const [err, setErr] = useState('')
  const [repeatSig, setRepeatSig] = useState('')
  const goalMode = type === 'save' || type === 'withdraw'
  const cats: string[] = catOptions(type)
  const goals: any[] = visibleGoals(meId())
  useEffect(() => { if (!goalMode && cat && !cats.includes(cat) && !old) setCat('') }, [type]) // eslint-disable-line

  function submit() {
    if (state.readOnly) return
    const a = num(amount)
    if (!(a > 0)) return setErr('Enter an amount greater than zero.')
    if (a > MAX_AMOUNT) return setErr("That's over " + money(MAX_AMOUNT, { whole: true }) + '. Check the amount.')
    if (!date) return setErr('Pick a date.')
    if (!dateOk(date)) return setErr('Check the date: ' + date + ' looks like a typo.')
    const e: any = { type, amount: a, date, note: note.trim(), created: Date.now(), person: meId() }
    if (goalMode) { e.goalId = goal || ''; e.category = 'Savings' }
    else e.category = cat || (type === 'income' ? 'Salary' : 'Other')
    if (type === 'withdraw') {
      const avail = e.goalId ? goalBalance(e.goalId) : totalSavings(null, e.person)
      const back = old && old.type === 'withdraw' && old.goalId === e.goalId ? +old.amount : 0
      if (a > avail + back + 0.004) return setErr("That's more than you have saved there (" + money(avail + back) + ').')
    }
    if (!old) {
      const twin = likelyRepeat(e)
      const sig = [e.type, e.amount, e.date, (e.note || '').toLowerCase(), e.category || ''].join('|')
      if (twin && repeatSig !== sig) {
        setRepeatSig(sig)
        return setErr('You added ' + money(twin.amount) + (twin.note ? ' (' + twin.note + ')' : '') + ' ' + agoMin(twin.created) + '. Tap Add again to add another one.')
      }
    }
    if (old) {
      if (old.created) e.created = old.created
      ;['ref', 'refs', 'loanId', 'loanRole', 'recurringId', 'source', 'author', 'importId', 'importLabel', 'moved', 'acctFrom', 'acctTo', 'legs', 'transferId', 'transferGroup', 'transferFrom', 'transferTo', 'sample', 'maybeDup', 'meal', 'split', 'countMonth'].forEach((k) => { if (old[k] !== undefined && e[k] === undefined) e[k] = old[k] })
      db.update(old.id, e)
      toast('Entry updated')
    } else {
      db.add(e)
      toast('Added')
    }
    changed()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onClick={onClose}>
      <div className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-[var(--bg)] p-5 pb-8 shadow-2xl" onClick={(ev) => ev.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{old ? 'Edit entry' : 'Add an entry'}</h2>
          <GlassButton size="sm" onClick={onClose}>Close</GlassButton>
        </div>
        <div className="mb-4 flex justify-center">
          <GlassTabs aria-label="Type" options={TYPES} value={type} onValueChange={setType} size="md" />
        </div>
        <div className="grid gap-3" onFocus={(ev) => (ev.target as HTMLElement).scrollIntoView?.({ block: "center", behavior: "smooth" })}>
          <input className={field} inputMode="decimal" placeholder="Amount" value={amount} autoFocus onChange={(e) => setAmount(e.target.value)} />
          {goalMode ? (
            <select className={field} value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="">{type === 'withdraw' ? 'General savings' : 'General savings (no goal)'}</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          ) : (
            <select className={field} value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">{type === 'income' ? 'Category (Salary)' : 'Category (Other)'}</option>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <input className={field} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
          <div className="sticky bottom-0 -mx-1 bg-[var(--bg)] px-1 pb-1 pt-2"><GlassButton size="lg" className="w-full font-extrabold" onClick={submit}>{old ? 'Update' : 'Add'}</GlassButton></div>
        </div>
      </div>
    </div>
  )
}
