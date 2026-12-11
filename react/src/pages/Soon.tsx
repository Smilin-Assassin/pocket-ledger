import { GlassCard } from '@/components/liquid-glass'
export function Soon({ name }: { name: string }) {
  return (
    <GlassCard className="p-6">
      <p className="font-bold">{name}</p>
      <p className="mt-1 text-sm opacity-70">This page isn't in the React version yet. It's next in line. Your current app still has it.</p>
    </GlassCard>
  )
}
