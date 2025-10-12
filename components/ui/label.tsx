export function Label(props: React.LabelHTMLAttributes<HTMLLabelElement>){ return <label {...props} className={(props.className||'')+' block mb-1 text-sm text-zinc-300'} /> }
