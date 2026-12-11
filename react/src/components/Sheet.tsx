import type { ReactNode } from 'react'
import { GlassButton } from '@/components/liquid-glass'

/** A bottom sheet with a title and a Close button. Plain (not glass): a big glass panel is expensive on a phone. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onClick={onClose}>
      <div className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-[var(--bg)] p-5 pb-8 shadow-2xl" onClick={(ev) => ev.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <GlassButton size="sm" onClick={onClose}>Close</GlassButton>
        </div>
        {children}
      </div>
    </div>
  )
}
export const fieldCls = 'h-12 w-full rounded-2xl border border-[var(--line)] bg-white/60 px-4 text-[16px] outline-none dark:bg-white/10'
