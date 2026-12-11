import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Card } from '@/components/Card'
import { useStore } from '@/data/useStore'
import {
  state as S, db, isAll, pname, canEdit, openBills, billStatus, billDone, remindDays, dueText, recurringMonth, recEntryId,
} from '@/data/store.js'
import { payBill, skipBill, removeWithUndo } from '@/data/actions.js'
import { money, num, monthKey, monthName, dateIn, toast, saveFile } from '@/data/util.js'

const DOT: Record<string, string> = { green: '#2E9E6B', amber: '#E0A030', red: '#C0392B', done: '#9AA0A6', off: '#C9C9C9' }
const panel = 'divide-y divide-[var(--line)] overflow-hidden rounded-[24px] border border-[var(--line)] bg-white/45 dark:bg-white/5'
const Dot = ({ c }: { c: string }) => <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: DOT[c] || DOT.green }} />
const amountInput = 'h-10 w-24 rounded-xl border border-[var(--line)] bg-white/70 px-3 text-[16px] outline-none dark:bg-white/10'

// A calendar file so the phone reminds you even when the app is closed.
function icsFor(r: any) {
  const now = new Date(), first = dateIn(monthKey(now), r.day).replace(/-/g, '')
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const title = ((r.note || r.category || 'Bill') + ' (' + money(+r.amount, { whole: true }) + ')').replace(/[,;]/g, ' ')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pocket Ledger//EN', 'BEGIN:VEVENT', 'UID:pl-' + r.id + '@pocket-ledger', 'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + first, 'RRULE:FREQ=MONTHLY;BYMONTHDAY=' + Math.min(28, +r.day || 1), 'SUMMARY:' + title,
    'DESCRIPTION:Mark it paid in Pocket Ledger', 'BEGIN:VALARM', 'TRIGGER:-P' + remindDays(r) + 'D', 'ACTION:DISPLAY', 'DESCRIPTION:' + title + ' is due soon', 'END:VALARM',
    'BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', 'DESCRIPTION:' + title + ' is due today', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}

export function Bills({ onAdd }: { onAdd: () => void }) {
  const { state, ui } = useStore()
  const [paying, setPaying] = useState<string | null>(null)
  const [amt, setAmt] = useState('')
  const k: string = ui.month
  const due: any[] = state.ready ? openBills(ui.view) : []
  const m = recurringMonth(k, ui.view)
  const list: any[] = state.recurring.filter((r: any) => isAll() || r.person === ui.view).sort((a: any, b: any) => (+a.day || 0) - (+b.day || 0))
  const now = monthKey(new Date())
  const find = (id: string) => S.recurring.find((x: any) => x.id === id)

  return (
    <div className="grid gap-5">
      {!state.readOnly && <div className="flex justify-end"><GlassButton size="md" material="tinted" className="bg-[var(--accent)] text-white" onClick={onAdd}>Add a bill</GlassButton></div>}

      <section>
        <h3 className="mb-2 px-1 text-[13px] font-bold opacity-70">Due soon</h3>
        {!due.length ? <Card className="p-5"><b>All clear</b><p className="mt-1 text-sm opacity-70">Nothing is due soon.</p></Card> : (
          <div className={panel}>
            {due.map((b) => {
              const key = b.r.id + '|' + b.k, mine = canEdit(b.r), isPaying = paying === key
              return (
                <div key={key} className="flex items-start gap-3 px-4 py-3">
                  <Dot c={b.level} />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{b.r.note || b.r.category}</b>
                    <small className="opacity-70">{money(+b.r.amount, { whole: true })}, {dueText(b)}{isAll() ? ', ' + pname(b.r.person) : ''}</small>
                    {mine && (isPaying ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input className={amountInput} inputMode="decimal" aria-label="Amount paid" value={amt} autoFocus onChange={(e) => setAmt(e.target.value)} />
                        <GlassButton size="sm" onClick={() => { payBill(b.r, b.k, num(amt)); setPaying(null); toast('Saved') }}>Save</GlassButton>
                        <GlassButton size="sm" onClick={() => setPaying(null)}>Cancel</GlassButton>
                      </div>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <GlassButton size="sm" onClick={() => { setPaying(key); setAmt(String(+b.r.amount)) }}>{b.r.type === 'income' ? 'Received' : 'Paid'}</GlassButton>
                        <GlassButton size="sm" onClick={() => { skipBill(b.r, b.k); toast('Skipped for ' + monthName(b.k, true)) }}>Skip</GlassButton>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between px-1"><h3 className="text-[13px] font-bold opacity-70">Monthly recurring</h3><span className="text-[13px] opacity-60">{monthName(k)}</span></div>
        {!m.items.length ? <p className="px-1 text-sm opacity-70">Nothing recurring in {monthName(k)} yet. Add rent, phone, internet or electricity and they will be listed here with a total.</p> : (
          <>
            <Card className="mb-3 grid grid-cols-3 gap-2 p-4 text-center">
              {([['Total', m.total], ['Paid so far', m.paid], ['Still to pay', m.toPay]] as [string, number][]).map(([l, v]) => (
                <div key={l}><small className="block opacity-70">{l}</small><b className="num text-[15px]">{money(v)}</b></div>
              ))}
            </Card>
            <div className={panel}>
              {m.items.map((i: any) => {
                const r = i.r, mine = canEdit(r), st = i.status === 'due' ? billStatus(r, k) : null
                const dot = i.status === 'paid' ? 'done' : i.status === 'skipped' ? 'off' : st.left < 0 ? 'red' : st.level
                const word = i.status === 'paid' ? 'paid' : i.status === 'skipped' ? 'skipped' : st.left < 0 ? 'overdue' : 'due'
                return (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <Dot c={dot} />
                    <div className="min-w-0 flex-1"><b className="block truncate">{r.note || r.category}</b><small className="opacity-70">{i.cat}, day {r.day}, {word}{isAll() ? ', ' + pname(r.person) : ''}</small></div>
                    <span className="num font-bold">{money(i.amount)}</span>
                    {mine && (i.status === 'paid'
                      ? <GlassButton size="sm" onClick={() => { db.remove(recEntryId(r, k)); toast('Unmarked, back to still to pay') }}>Undo</GlassButton>
                      : i.status === 'skipped'
                        ? <GlassButton size="sm" onClick={() => db.saveDoc('recurring', r.id, Object.assign({}, r, { skips: (r.skips || []).filter((x: string) => x !== k) }))}>Undo skip</GlassButton>
                        : <GlassButton size="sm" onClick={() => { payBill(r, k, +r.amount); toast((r.note || r.category) + ' paid', { action: 'Undo', onAction: () => db.remove(recEntryId(r, k)) }) }}>Paid</GlassButton>)}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>

      <section>
        <h3 className="mb-2 px-1 text-[13px] font-bold opacity-70">All bills and reminders</h3>
        {!list.length ? <p className="px-1 text-sm opacity-70">No bills or reminders yet. Add rent, phone, electricity or water.</p> : (
          <div className={panel}>
            {list.map((r) => {
              const kk = r.startMonth && r.startMonth > now ? r.startMonth : now
              const done = billDone(r, kk), st = billStatus(r, kk), mine = canEdit(r)
              const dot = r.paused ? 'off' : done ? 'done' : st.left < 0 ? 'red' : st.show ? st.level : 'green'
              const status = r.paused ? 'paused' : done ? 'done for ' + monthName(kk, true) : dueText(st)
              return (
                <div key={r.id} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <Dot c={dot} />
                    <div className="min-w-0 flex-1"><b className="block truncate">{r.note || r.category}</b>
                      <small className="opacity-70">{money(+r.amount)}, day {r.day}, reminds {remindDays(r)} day{remindDays(r) === 1 ? '' : 's'} before{isAll() ? ', ' + pname(r.person) : ''}. {status}</small></div>
                  </div>
                  <div className="mt-2 flex flex-wrap justify-end gap-2">
                    <GlassButton size="sm" onClick={() => { saveFile((r.note || r.category || 'bill').replace(/[^\w -]/g, '') + '.ics', icsFor(r)); toast('Open the file to add it to your calendar') }}>Calendar</GlassButton>
                    {mine && <GlassButton size="sm" onClick={() => { const x = find(r.id); if (x) db.saveDoc('recurring', x.id, Object.assign({}, x, { paused: !x.paused })) }}>{r.paused ? 'Resume' : 'Pause'}</GlassButton>}
                    {mine && <GlassButton size="sm" onClick={() => removeWithUndo('recurring', r.id, 'Reminder deleted')}>Delete</GlassButton>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
