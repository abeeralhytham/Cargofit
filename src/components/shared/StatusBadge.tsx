import { Badge } from '@/components/ui/Badge'
import { statusMeta, type StatusKind } from '@/lib/constants'

type Props = {
  kind: StatusKind
  value: string
}

export function StatusBadge({ kind, value }: Props) {
  const meta = statusMeta(kind, value)
  return <Badge label={meta.label} color={meta.color} />
}
