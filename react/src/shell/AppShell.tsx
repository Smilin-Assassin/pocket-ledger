import { useEffect, useState } from 'react'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { useStore } from '@/data/useStore'
import { changed } from '@/data/store.js'
import { monthName, shiftMonth } from '@/data/util.js'
import { Home } from '@/pages/Home'
import { Entries } from '@/pages/Entries'
import { EntrySheet } from '@/pages/EntrySheet'
import { Bills } from '@/pages/Bills'
import { BillSheet } from '@/pages/BillSheet'
import { More, type Sub } from '@/pages/More'
import { Loans } from '@/pages/Loans'
import { LoanSheet } from '@/pages/LoanSheet'
import { Goals } from '@/pages/Goals'
import { GoalSheet } from '@/pages/GoalSheet'
import { IBill, IDots, IGrid, IHome, IList, IMore, IMoon, INext, IPlus, IPrev, ISun } from './icons'

type Page = 'home' | 'entries' | 'bills' | 'more'
const TABS = [
  { value: 'home' as Page, label: 'Dashboard', icon: <IHome /> },
  { value: 'entries' as Page, label: 'Entries', icon: <IList /> },
  { value: 'bills' as Page, label: 'Bills', icon: <IBill /> },
  { value: 'more' as Page, label: 'More', icon: <IMore /> },
]

export function AppShell() {
  const { ui } = useStore()
  const [page, setPage] = useState<Page>('home')
  const [sheet, setSheet] = useState<{ id: string | null; preset?: { type: 'save'; goalId: string } } | null>(null)
  const [billSheet, setBillSheet] = useState(false)
  const [loanSheet, setLoanSheet] = useState(false)
  const [goalSheet, setGoalSheet] = useState<{ goal: any | null } | null>(null)
  const [sub, setSub] = useState<Sub | null>(null)
  const pick = (v: Page) => { setSub(null); setPage(v) }
  const [dark, setDark] = useState(document.documentElement.getAttribute('data-theme') === 'dark')
  const [wall, setWall] = useState<'grid' | 'dots'>(document.documentElement.getAttribute('data-wall') === 'dots' ? 'dots' : 'grid')
  useEffect(() => {
    if (wall === 'dots') document.documentElement.setAttribute('data-wall', 'dots'); else document.documentElement.removeAttribute('data-wall')
    try { localStorage.setItem('pl-wall', wall) } catch { /* ignore */ }
  }, [wall])
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    try { localStorage.setItem('pl-mode', dark ? 'dark' : 'light') } catch { /* ignore */ }
  }, [dark])
  const go = (d: number) => { ui.month = shiftMonth(ui.month, d); changed() }

  return (
    <div className="mx-auto max-w-xl px-4 pt-[max(16px,env(safe-area-inset-top))] pb-40">
      <header className="mb-4 flex items-center justify-between gap-3">
        {page === 'more' && sub && <GlassButton size="sm" aria-label="Back" icon={<IPrev />} onClick={() => setSub(null)} />}
        <h1 className="mr-auto text-[26px] font-extrabold">{page === 'more' && sub ? (sub === 'loans' ? 'Loans' : 'Goals') : TABS.find((t) => t.value === page)!.label}</h1>
        <div className="flex items-center gap-2">
        <GlassButton size="sm" aria-label={wall === 'grid' ? 'Switch to dotted wallpaper' : 'Switch to grid wallpaper'} icon={wall === 'grid' ? <IDots /> : <IGrid />} onClick={() => setWall(wall === 'grid' ? 'dots' : 'grid')} />
        <GlassButton size="sm" aria-label={dark ? 'Switch to Light' : 'Switch to Dark'} icon={dark ? <ISun /> : <IMoon />} onClick={() => setDark(!dark)} />
        </div>
      </header>
      <div className="mb-5 flex items-center gap-2">
        <GlassButton size="sm" aria-label="Previous month" icon={<IPrev />} onClick={() => go(-1)} />
        <span className="min-w-36 text-center text-[16px] font-bold">{monthName(ui.month)}</span>
        <GlassButton size="sm" aria-label="Next month" icon={<INext />} onClick={() => go(1)} />
      </div>
      {page === 'home' ? <Home /> : page === 'entries' ? <Entries onEdit={(id) => setSheet({ id })} /> : page === 'bills' ? <Bills onAdd={() => setBillSheet(true)} /> : sub === 'loans' ? <Loans onAdd={() => setLoanSheet(true)} /> : sub === 'goals' ? <Goals onNew={() => setGoalSheet({ goal: null })} onEdit={(g) => setGoalSheet({ goal: g })} onAddMoney={(id) => setSheet({ id: null, preset: { type: 'save', goalId: id } })} /> : <More onOpen={setSub} />}
      {goalSheet && <GoalSheet goal={goalSheet.goal} onClose={() => setGoalSheet(null)} />}
      {loanSheet && <LoanSheet onClose={() => setLoanSheet(false)} />}
      {billSheet && <BillSheet onClose={() => setBillSheet(false)} />}
      {sheet && <EntrySheet editId={sheet.id} preset={sheet.preset} onClose={() => setSheet(null)} />}

      {!sheet && !billSheet && !loanSheet && !goalSheet && <nav aria-label="Pages" className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
        <GlassTabs aria-label="Pages" options={TABS.map((t) => ({ ...t, 'aria-label': t.label, label: undefined }))} value={page} onValueChange={pick} size="lg" />
        <GlassButton aria-label="Add entry" className="size-12 shrink-0 !px-0" icon={<IPlus />} onClick={() => setSheet({ id: null })} />
      </nav>}
    </div>
  )
}
