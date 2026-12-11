import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Card } from '@/components/Card'
import { useStore } from '@/data/useStore'
import { state as S, db, isAll, pname, canEdit, loansFor, loanOutstanding } from '@/data/store.js'
import { recordRepayment, removeLoanWithUndo, removeWithUndo } from '@/data/actions.js'
import { money, num, sum, r2, todayISO, fmtDate, toast } from '@/data/util.js'

const amountInput = 'h-10 w-28 rounded-xl border border-[var(--line)] bg-white/70 px-3 text-[16px] outline-none dark:bg-white/10'

function LoanCard({ l, state }: { l: any; state: any }) {
  const [paying, setPaying] = useState(false)
  const [amt, setAmt] = useState('')
  const [date, setDate] = useState(todayISO())
  const out = loanOutstanding(l), paid = r2(+l.amount - out), pct = +l.amount ? Math.min(100, Math.round(paid / +l.amount * 100)) : 0
  const late = out > 0.004 && l.due && l.due < todayISO(), lent = l.direction === 'lent', mine = canEdit(l)
  const hist: any[] = state.entries.filter((e: any) => e.loanId === l.id && e.loanRole === 'repay').sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''))
  const open = out > 0.004
  return (
    <div className="px-4 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <b className="min-w-0 truncate">{lent ? 'Lent to ' : 'Borrowed from '}{l.counterparty}</b>
        <span className="num shrink-0 font-bold">{open ? money(out) + ' left' : 'Paid off ✓'}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Paid back">
        <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: pct + '%' }} />
      </div>
      <small className={'mt-1 block ' + (late ? 'text-red-700' : 'opacity-70')}>
        {isAll() ? pname(l.person) + ', ' : ''}{money(paid, { whole: true })} of {money(+l.amount, { whole: true })} paid back ({pct}%), since {fmtDate(l.date)}{l.due ? `, ${late ? 'was due' : 'due'} ${fmtDate(l.due)}` : ''}
      </small>
      {hist.length > 0 && (
        <details className="mt-2 text-sm"><summary className="cursor-pointer opacity-80">{hist.length} repayment{hist.length === 1 ? '' : 's'}</summary>
          <ul className="mt-1 grid gap-1">
            {hist.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2"><span>{fmtDate(h.date)}</span><b className="num">{money(+h.amount)}</b>
                {mine && canEdit(h) && <GlassButton size="sm" aria-label="Delete this repayment" onClick={() => removeWithUndo('entries', h.id, 'Repayment deleted')}>Delete</GlassButton>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {mine && (paying ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input className={amountInput} inputMode="decimal" aria-label="Amount paid back" value={amt} autoFocus onChange={(e) => setAmt(e.target.value)} />
          <input className={amountInput + ' w-40'} type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
          <GlassButton size="sm" onClick={() => {
            const a = num(amt), left = loanOutstanding(l)
            if (recordRepayment(l, a, date || todayISO())) { setPaying(false); toast(left - a <= 0.004 ? 'Loan fully paid back' : 'Repayment saved') }
            else toast("Enter an amount up to what's still owed.")
          }}>Save</GlassButton>
          <GlassButton size="sm" onClick={() => setPaying(false)}>Cancel</GlassButton>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          {open && <GlassButton size="sm" onClick={() => { setPaying(true); setAmt(String(out)) }}>{lent ? 'They paid some back' : 'I paid some back'}</GlassButton>}
          {open && <GlassButton size="sm" onClick={() => {
            db.saveDoc('loans', l.id, Object.assign({}, l, { inMonth: !l.inMonth }))
            toast(l.inMonth ? 'Loan kept separate from monthly money' : 'Loan now counts in monthly money')
          }}>{l.inMonth ? 'Counted in monthly money' : 'Kept separate'}</GlassButton>}
          <GlassButton size="sm" aria-label="Delete this loan" onClick={() => removeLoanWithUndo(l.id)}>Delete loan</GlassButton>
        </div>
      ))}
    </div>
  )
}

export function Loans({ onAdd }: { onAdd: () => void }) {
  const { state, ui } = useStore()
  void S
  const mine: any[] = state.ready ? loansFor(ui.view) : []
  const open = mine.filter((l) => loanOutstanding(l) > 0.004).sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999'))
  const done = mine.filter((l) => loanOutstanding(l) <= 0.004)
  const lentOpen = open.filter((l) => l.direction === 'lent'), borrowedOpen = open.filter((l) => l.direction === 'borrowed')
  const panel = 'divide-y divide-[var(--line)] overflow-hidden rounded-[24px] border border-[var(--line)] bg-white/45 dark:bg-white/5'
  return (
    <div className="grid gap-5">
      {!state.readOnly && <div className="flex justify-end"><GlassButton size="md" material="tinted" className="bg-[var(--accent)] text-white" onClick={onAdd}>Add a loan</GlassButton></div>}
      <Card className="grid grid-cols-2 gap-2 p-4 text-center">
        <div><small className="block opacity-70">Owed to {isAll() ? 'the group' : 'you'}</small><b className="num text-[15px]">{money(sum(lentOpen, loanOutstanding))}</b><small className="block opacity-60">{lentOpen.length} open</small></div>
        <div><small className="block opacity-70">{isAll() ? 'Owed by the group' : 'You owe'}</small><b className="num text-[15px]">{money(sum(borrowedOpen, loanOutstanding))}</b><small className="block opacity-60">{borrowedOpen.length} open</small></div>
      </Card>
      {open.length ? <div className={panel}>{open.map((l) => <LoanCard key={l.id} l={l} state={state} />)}</div>
        : <Card className="p-5"><b>No open loans.</b><p className="mt-1 text-sm opacity-70">Loans are kept separate from "left to spend" unless you choose otherwise.</p></Card>}
      {done.length > 0 && (
        <details><summary className="cursor-pointer px-1 text-[13px] font-bold opacity-70">{done.length} paid-off loan{done.length === 1 ? '' : 's'}</summary>
          <div className={panel + ' mt-2'}>{done.map((l) => <LoanCard key={l.id} l={l} state={state} />)}</div>
        </details>
      )}
    </div>
  )
}
