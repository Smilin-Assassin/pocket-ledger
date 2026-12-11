import { useMemo, useState } from 'react'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { Card } from '@/components/Card'
import { useStore } from '@/data/useStore'
import { inMonth, canEdit, goalName, pname, isAll, isGroup, addedBy, countsMoney, EAT, mealName } from '@/data/store.js'
import { removeWithUndo } from '@/data/actions.js'
import { money, monthName, sum, fmtDate } from '@/data/util.js'

type F = 'all' | 'expense' | 'income' | 'savings'
const FILTERS = [{ value: 'all' as F, label: 'All' }, { value: 'expense' as F, label: 'Spent' }, { value: 'income' as F, label: 'Income' }, { value: 'savings' as F, label: 'Savings' }]
const META: Record<string, [string, string, string]> = {
  expense: ['var(--c4)', 'text-red-800 dark:text-red-300', '−'], income: ['var(--c3)', 'text-emerald-800 dark:text-emerald-300', '+'],
  save: ['var(--c2)', '', '→ '], withdraw: ['var(--c2)', '', '← '], move: ['var(--c6)', '', ''], carryover: ['var(--c3)', 'text-emerald-800 dark:text-emerald-300', '+'],
}
const byNewest = (a: any, b: any) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0)

function titleOf(e: any) {
  if (e.type === 'save') return 'Saved' + (goalName(e.goalId) ? ' for ' + goalName(e.goalId) : '')
  if (e.type === 'withdraw') return 'Took out of savings' + (goalName(e.goalId) ? ' (' + goalName(e.goalId) + ')' : '')
  if (e.type === 'move') return 'Moved between your accounts'
  if (e.type === 'carryover') return 'Carried over to ' + (e.category || 'Other')
  return e.category || 'Untitled'
}

export function Entries({ onEdit }: { onEdit: (id: string) => void }) {
  const { state, ui } = useStore()
  const [filter, setFilter] = useState<F>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const rows = useMemo(() => {
    let es: any[] = inMonth(ui.month)
    if (filter === 'expense') es = es.filter((e) => e.type === 'expense')
    if (filter === 'income') es = es.filter((e) => e.type === 'income')
    if (filter === 'savings') es = es.filter((e) => e.type === 'save' || e.type === 'withdraw')
    const s = q.trim().toLowerCase()
    if (s) es = es.filter((e) => ((e.note || '') + ' ' + (e.category || '') + ' ' + mealName(e.meal) + ' ' + e.amount + ' ' + goalName(e.goalId)).toLowerCase().includes(s))
    return es.sort(byNewest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, q, ui.month, ui.view, state.entries])

  const out = sum(rows.filter((e) => e.type === 'expense'), (e: any) => +e.amount)
  const inc = sum(rows.filter((e) => e.type === 'income'), (e: any) => +e.amount)
  const groups: [string, any[]][] = []
  rows.slice(0, 300).forEach((e) => { const g = groups[groups.length - 1]; if (g && g[0] === e.date) g[1].push(e); else groups.push([e.date, [e]]) })

  return (
    <div className="grid gap-4">
      <div className="flex justify-center"><GlassTabs aria-label="Show" options={FILTERS} value={filter} onValueChange={setFilter} size="md" /></div>
      <input className="h-12 w-full rounded-2xl border border-[var(--line)] bg-white/60 px-4 text-[16px] outline-none dark:bg-white/10" placeholder="Search notes, categories, amounts" value={q} onChange={(e) => setQ(e.target.value)} />
      {!state.ready ? <p className="text-sm opacity-60">Loading your entries…</p> : !rows.length ? (
        <Card className="p-6"><p className="font-bold">Nothing here</p><p className="mt-1 text-sm opacity-70">{q ? 'Nothing matches that search in ' : 'No entries in '}{monthName(ui.month)}.</p></Card>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 text-sm">
            <span><b>{rows.length}</b> entr{rows.length === 1 ? 'y' : 'ies'} in {monthName(ui.month)}</span>
            <span className="num">{out ? <b className="text-red-800 dark:text-red-300">−{money(out)}</b> : null}{out && inc ? '  ' : ''}{inc ? <b className="text-emerald-800 dark:text-emerald-300">+{money(inc)}</b> : null}</span>
          </div>
          {groups.map(([date, list]) => (
            <section key={date}>
              <h3 className="mb-2 px-1 text-[13px] font-bold opacity-70">{fmtDate(date)}</h3>
              <div className="divide-y divide-[var(--line)] overflow-hidden rounded-[24px] border border-[var(--line)] bg-white/45 dark:bg-white/5">
                {list.map((e) => {
                  const m = META[e.type] || ['var(--c6)', '', '']
                  const editable = canEdit(e)
                  const by = isGroup() && !isAll() ? addedBy(e) : ''
                  const sub = [isAll() ? pname(e.person) : '', e.category === EAT ? mealName(e.meal) : '', e.note || (e.type === 'expense' ? 'Spent' : e.type === 'income' ? 'Income' : '')].filter(Boolean).join(', ')
                  return (
                    <div key={e.id} className="px-4 py-3">
                      <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === e.id ? null : e.id)}>
                        <span className="grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white" style={{ background: m[0] }}>{titleOf(e).trim().charAt(0).toUpperCase()}</span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate">{titleOf(e)}{e.split ? <i className="ml-2 rounded-full bg-[var(--hl)] px-2 py-0.5 text-[11px] not-italic text-[var(--hl-ink)]">Split</i> : null}{e.loanId && !countsMoney(e) ? <i className="ml-2 rounded-full bg-[var(--hl)] px-2 py-0.5 text-[11px] not-italic text-[var(--hl-ink)]">Loan · separate</i> : null}</b>
                          <small className="block truncate opacity-70">{sub}{by ? ' · added by ' + by : ''}</small>
                        </span>
                        <span className={`num font-extrabold ${m[1]}`}>{m[2]}{money(+e.amount)}</span>
                      </button>
                      {open === e.id && editable && (
                        <div className="mt-3 flex justify-end gap-2">
                          <GlassButton size="sm" onClick={() => onEdit(e.id)}>Edit</GlassButton>
                          <GlassButton size="sm" onClick={() => { setOpen(null); removeWithUndo('entries', e.id, 'Entry deleted') }}>Delete</GlassButton>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
          {rows.length > 300 && <p className="text-center text-sm opacity-60">Showing the newest 300 of {rows.length}.</p>}
        </>
      )}
    </div>
  )
}
