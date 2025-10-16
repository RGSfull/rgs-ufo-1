import BackBar from '@/app/(core)/home/BackBar'
import Link from 'next/link'

export default function SettingsPage() {
  return (
    <main className="min-h-dvh text-white flex flex-col items-center">
      <div className="w-full max-w-[480px]">
        <BackBar title="Nastavení" />
        <section className="p-4 space-y-3 text-zinc-300">
          <p>
            Zde můžeš upravit svůj profil, přepnout téma aplikace, změnit
            heslo, exportovat data nebo spravovat přístupové klíče k systému
            řádu.
          </p>
          <div className="mt-4">
            <Link
              href="/settings/profile"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/10 hover:bg-white/15 text-white"
            >
              Upravit profil
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}