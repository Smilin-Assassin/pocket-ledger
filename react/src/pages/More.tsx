import { Card } from '@/components/Card'

export type Sub = 'loans'
const ITEMS: { id: Sub | null; label: string; note: string }[] = [
  { id: 'loans', label: 'Loans', note: 'Money you lent or borrowed, and paying it back' },
  { id: null, label: 'Goals', note: 'Saving towards something' },
  { id: null, label: 'Settings', note: 'Currency, people and backup' },
]

export function More({ onOpen }: { onOpen: (s: Sub) => void }) {
  return (
    <div className="grid gap-4">
      <div className="divide-y divide-[var(--line)] overflow-hidden rounded-[24px] border border-[var(--line)] bg-white/45 dark:bg-white/5">
        {ITEMS.map((i) => (
          <button key={i.label} type="button" disabled={!i.id} onClick={() => i.id && onOpen(i.id)}
            className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left disabled:opacity-50">
            <span><b className="block">{i.label}</b><small className="opacity-70">{i.note}</small></span>
            <span aria-hidden className="text-xl opacity-50">{i.id ? '›' : ''}</span>
          </button>
        ))}
      </div>
      <Card className="p-5"><p className="text-sm opacity-70">The rest of these pages isn't in the React version yet. They're coming next. Your current app still has them.</p></Card>
    </div>
  )
}
