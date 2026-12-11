import { GlassCard } from '@/components/liquid-glass'
import { useStore } from '@/data/useStore'
import {
  monthTotals, totalSavings, inMonth, countsMoney, openBills, openLoans, loanOutstanding, visibleGoals, goalBalance, isAll, groupName, isMine, pname,
} from '@/data/store.js'
import { money, monthKey, monthName, shiftMonth, sum } from '@/data/util.js'

const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)']

function Ring({ rows }: { rows: [string, number][] }) {
  const total = sum(rows, (r: [string, number]) => r[1])
  const R = 96, C = 2 * Math.PI * R
  let off = 0
  return (
    <svg viewBox="0 0 264 264" className="absolute inset-0 size-full -rotate-90" aria-hidden>
      <circle cx="132" cy="132" r={R} fill="none" stroke="var(--line)" strokeWidth="26" opacity=".5" />
      {total > 0 && rows.map(([c, v], i) => {
        const len = Math.max(0, (v / total) * C - 5)
        const el = <circle key={c} cx="132" cy="132" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="26" strokeLinecap="round" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />
        off += (v / total) * C
        return el
      })}
    </svg>
  )
}

export function Home() {
  const { state, ui } = useStore()
  const t = monthTotals(ui.month), prev = monthTotals(shiftMonth(ui.month, -1))
  const isPast = ui.month < monthKey(new Date())
  const es = inMonth(ui.month).filter((e: any) => e.type === 'expense' && countsMoney(e))
  const by: Record<string, number> = {}
  es.forEach((e: any) => { const c = e.category || 'Other'; by[c] = (by[c] || 0) + +e.amount })
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1])
  const who = ui.view
  const bills = openBills(who), loans = openLoans(who)
  const iOwe = sum(loans.filter((l: any) => l.direction === 'borrowed'), loanOutstanding)
  const owed = sum(loans.filter((l: any) => l.direction === 'lent'), loanOutstanding)
  const gs = visibleGoals(who).filter((g: any) => +g.target > 0)
  const best = gs.map((g: any) => ({ g, p: Math.min(100, Math.round((goalBalance(g.id) / +g.target) * 100)) })).sort((a: any, b: any) => b.p - a.p)[0]
  const delta = (a: number, b: number) => (!b ? ' ' : Math.abs(a - b) < 0.005 ? 'same as last month' : (a > b ? '+' : '−') + money(Math.abs(a - b), { whole: true }) + ' vs last month')

  const heading = isAll() ? 'Left to spend this month: ' + groupName() : isMine(ui.view) ? 'Left to spend this month' : 'Left to spend this month: ' + pname(ui.view)
  const Stat = ({ label, value, hint }: { label: string; value: string; hint: string }) => (
    <div><div className="text-[13px] opacity-70">{label}</div><div className="num text-[20px] font-extrabold">{value}</div><div className="text-xs opacity-60">{hint}</div></div>
  )
  return (
    <div className="grid gap-5">
      <section className="flex flex-col items-center">
        <div className="relative size-64">
          <Ring rows={rows} />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
            <div className="text-[12px] opacity-70">{heading}</div>
            <div className={`num whitespace-nowrap text-[19px] leading-tight font-extrabold ${t.left < 0 ? 'text-red-700' : ''}`}>{money(t.left)}</div>
          </div>
        </div>
        {!state.ready && <p className="mt-2 text-sm opacity-60">Loading your numbers…</p>}
      </section>

      <GlassCard className="p-5">
        <h2 className="mb-4 text-lg font-extrabold">This month</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          <Stat label="Income" value={money(t.income)} hint={delta(t.income, prev.income)} />
          <Stat label="Spent" value={money(t.spent)} hint={delta(t.spent, prev.spent)} />
          <Stat label="Saved this month" value={money(t.netSaved)} hint={t.withdraw ? money(t.withdraw) + ' withdrawn' : ' '} />
          <Stat label="Total savings" value={money(totalSavings(isPast ? ui.month : null))} hint={isPast ? 'at end of ' + monthName(ui.month, true) : 'across all goals'} />
        </div>
      </GlassCard>

      <div className="grid grid-cols-2 gap-4">
        <GlassCard className="p-4">
          <div className="text-[13px] opacity-70">Bills due</div>
          <div className="text-[18px] font-extrabold">{bills.length ? bills.length + ' due' : 'All clear'}</div>
          <div className="text-xs opacity-60">{bills.length ? (bills[0].r.note || bills[0].r.category) : 'Nothing due soon'}</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-[13px] opacity-70">Loans</div>
          <div className="num text-[18px] font-extrabold">{loans.length ? money(iOwe, { whole: true }) : 'None'}</div>
          <div className="text-xs opacity-60">{loans.length ? 'owed to you ' + money(owed, { whole: true }) : 'No open loans'}</div>
        </GlassCard>
        <GlassCard className="col-span-2 p-4">
          <div className="text-[13px] opacity-70">Goals</div>
          <div className="text-[18px] font-extrabold">{best ? best.p + '%' : 'None'}</div>
          <div className="text-xs opacity-60">{best ? best.g.name + (gs.length > 1 ? ' and ' + (gs.length - 1) + ' more' : '') : 'No goals yet'}</div>
        </GlassCard>
      </div>
    </div>
  )
}
