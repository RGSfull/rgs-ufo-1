export function Input(props: React.InputHTMLAttributes<HTMLInputElement>){
  return <input {...props} className={(props.className||'') + ' w-full px-3 py-2 bg-zinc-800 rounded'} />
}
