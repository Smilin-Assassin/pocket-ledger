import { GlassButton } from '@/components/liquid-glass'
import { Card } from '@/components/Card'
import { useStore } from '@/data/useStore'
import { state as S, db, isGroup, isAll, people, pname, canEdit, visibleGoals, goalBalance, totalSavings, meId, groupName } from '@/data/store.js'
import { removeWithUndo } from '@/data/actions.js'
import { money, sum, monthKey, monthName, monthsBetween } from '@/data/util.js'

export function Goals({ onNew, onEdit, onAddMoney }: { onNew: () => void; onEdit: (g: any) => void; onAddMoney: (id: string) => void }) {
  const { state, ui } = useStore()
  const nowK = monthKey(new Date())
  const vg: any[] = state.ready ? visibleGoals() : []
  const inGoals = sum(vg, (g: any) => goalBalance(g.id, ui.view)), total = totalSavings(), pool = total - inGoals
  return (
    <div className="grid gap-5">
      {!state.readOnly && <div className="flex justify-end"><GlassButton size="md" className="font-extrabold" onClick={onNew}>New goal</GlassButton></div>}
      <p className="px-1 text-sm opacity-70">
        {isGroup() ? 'Goals here are shared with everyone in ' + groupName() + '. ' : ''}Tap Add money to put savings toward a goal.
      </p>
      <Card className="p-4 text-center">
        <small className="block opacity-70">{isAll() ? 'Total savings' : ui.view === meId() ? 'Your savings' : pname(ui.view) + "'s savings"}</small>
        <b className="num text-[17px]">{money(total, { whole: true })}</b>
        {state.goals.length > 0 && Math.abs(pool) >= 0.005 && <small className="mt-1 block opacity-70">Not in a goal: {money(pool)}</small>}
      </Card>
      {!vg.length ? <Card className="p-5"><b>No goals yet.</b><p className="mt-1 text-sm opacity-70">Create one for a phone, a trip, or anything else, then put money toward it.</p></Card> : (
        <div className="grid gap-3">
          {vg.slice().sort((a, b) => (a.created || 0) - (b.created || 0)).map((g) => {
            const bal = goalBalance(g.id), tgt = +g.target || 0, pct = tgt ? Math.min(100, Math.round(bal / tgt * 100)) : 0, done = tgt && bal >= tgt
            let plan: string
            if (done) plan = 'Goal reached'
            else if (g.by) { const m = monthsBetween(nowK, g.by); plan = m <= 0 ? 'Target date passed' : money((tgt - bal) / m, { whole: true }) + '/month to make ' + monthName(g.by, true) }
            else plan = money(Math.max(tgt - bal, 0), { whole: true }) + ' to go'
            const mine = canEdit(g)
            return (
              <Card key={g.id} className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <b className="min-w-0 truncate">{g.name}<small className="ml-2 font-semibold opacity-60">{g.owner === 'shared' ? 'Shared' : g.owner === meId() ? 'Yours' : pname(g.owner)}</small></b>
                  <span className="num font-extrabold">{pct}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={g.name + ' progress'}>
                  <div className="h-full rounded-full bg-[var(--ink)]" style={{ width: pct + '%' }} />
                </div>
                <div className="num mt-1 flex flex-wrap justify-between gap-x-3 text-sm opacity-80"><span>{money(bal, { whole: true })} of {money(tgt, { whole: true })}</span><span>{plan}</span></div>
                {g.owner === 'shared' && bal !== 0 && <small className="num mt-1 block opacity-70">{people().map((x: any) => (x.id === meId() ? 'You' : x.name) + ' ' + money(goalBalance(g.id, x.id), { whole: true })).join(', ')}</small>}
                {!state.readOnly && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <GlassButton size="sm" onClick={() => onAddMoney(g.id)}>Add money</GlassButton>
                    {mine && <GlassButton size="sm" onClick={() => onEdit(g)}>Edit</GlassButton>}
                    {mine && <GlassButton size="sm" aria-label="Delete goal" onClick={() => {
                      // keep the money: this goal's savings move to general savings (Undo puts them back)
                      const moved = S.entries.filter((x: any) => x.goalId === g.id && canEdit(x)).map((e: any) => Object.assign({}, e))
                      moved.forEach((e: any) => db.update(e.id, Object.assign({}, e, { goalId: '' })))
                      removeWithUndo('goals', g.id, 'Goal deleted. Its savings stay in your total.', () => moved.forEach((e: any) => db.update(e.id, e)))
                    }}>Delete</GlassButton>}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
