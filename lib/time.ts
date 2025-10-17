export function fmtTime(iso: string | number | Date) {
  const d = iso instanceof Date
    ? iso
    : new Date(typeof iso === 'number' ? iso : String(iso))
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
