export function dmRoomId(a: string, b: string) {
  return `dm:${[a, b].sort().join(":")}`;
}
