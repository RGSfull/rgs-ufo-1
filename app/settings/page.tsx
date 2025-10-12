import BackBar from '@/app/(core)/home/BackBar'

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
        </section>
      </div>
    </main>
  )
}