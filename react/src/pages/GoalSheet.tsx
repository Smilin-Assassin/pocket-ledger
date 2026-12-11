import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Sheet, fieldCls } from '@/components/Sheet'
import { db, isGroup, meId } from '@/data/store.js'
import { num, toast } from '@/data/util.js'

/** Create or edit a savings goal. */
export function GoalSheet({ goal, onClose }: { goal: any | null; onClose: () => void }) {
  const [name, setName] = useState(goal?.name || '')
  const [target, setTarget] = useState(goal ? String(goal.target) : '')
  const [by, setBy] = useState(goal?.by || '')
  const [err, setErr] = useState('')
  function save() {
    const t = num(target)
    if (!name.trim()) return setErr('Give the goal a name.')
    if (!(t > 0)) return setErr('Enter a target amount greater than zero.')
    db.saveGoal(goal ? goal.id : null, { name: name.trim(), target: t, by: by || '', owner: goal ? goal.owner : isGroup() ? 'shared' : meId(), created: goal ? goal.created || Date.now() : Date.now() })
    toast(goal ? 'Goal updated' : 'Goal created')
    onClose()
  }
  return (
    <Sheet title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <div className="grid gap-3">
        <input className={fieldCls} placeholder="Goal name, like New phone" value={name} autoFocus onChange={(e) => setName(e.target.value)} />
        <input className={fieldCls} inputMode="decimal" placeholder="Target amount" value={target} onChange={(e) => setTarget(e.target.value)} />
        <label className="grid gap-1 text-sm opacity-80">Reach it by (optional)<input className={fieldCls} type="month" value={by} onChange={(e) => setBy(e.target.value)} /></label>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <div className="sticky bottom-0 -mx-1 bg-[var(--bg)] px-1 pb-1 pt-2">
          <GlassButton size="lg" className="w-full font-extrabold" onClick={save}>{goal ? 'Save changes' : 'Create goal'}</GlassButton>
        </div>
      </div>
    </Sheet>
  )
}
