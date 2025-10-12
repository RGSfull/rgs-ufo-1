export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement>){
  return <button {...props} className={(props.className||'')+ ' px-4 py-2 rounded bg-[var(--rgsgold)] text-black'} />
}
