import Link from 'next/link'
import NewGroupButton from '../../groups/NewGroupButton'

async function getGroups(){ const res=await fetch(`${process.env.NEXTAUTH_URL||''}/api/groups`,{cache:'no-store'}); if(!res.ok) throw new Error('Failed'); return res.json() as Promise<{groups:{id:string,name:string,isChannel:boolean,createdAt:string}[]}> }
export default async function GroupsPage(){ let d:Awaited<ReturnType<typeof getGroups>>; try{ d=await getGroups() }catch{ d={groups:[]} as any }
  return (
    <main className="min-h-dvh p-6 text-white">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-2xl">Skupiny/Kanály</h1>
        <NewGroupButton />
      </div>
      {d.groups.length===0 ? <p className="text-zinc-400">Zatím žádné skupiny.</p> : (
        <ul className="space-y-2">
          {d.groups.map(g=> (
            <li key={g.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
              <div>
                <div className="font-medium">{g.name}</div>
                <div className="text-xs text-zinc-400">{g.isChannel?'Channel':'Group'}</div>
              </div>
              <div className="flex gap-2">
                <Link className="text-xs px-2 py-1 rounded bg-zinc-800 border border-zinc-700 hover:border-[var(--rgsgold)]" href={`/groups/${g.id}`}>Vstoupit</Link>
                <form action={`/api/groups/${g.id}`} method="post" onSubmit={(e)=>{ e.preventDefault(); fetch(`/api/groups/${g.id}`,{method:'DELETE'}).then(()=>location.reload()) }}>
                  <button className="text-xs px-2 py-1 rounded bg-zinc-800 border border-zinc-700 hover:border-red-500">Smazat</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
