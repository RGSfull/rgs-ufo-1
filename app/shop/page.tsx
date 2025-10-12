import BackBar from '@/app/(core)/home/BackBar'

export default function ShopPage() {
  return (
    <main className="min-h-dvh text-white flex flex-col items-center">
      <div className="w-full max-w-[480px]">
        <BackBar title="Shop — Tržiště relikvií" />
        <section className="p-4 space-y-3 text-zinc-300">
          <p>
            V této sekci bude možné nakupovat, prodávat a spravovat digitální
            i fyzické artefakty řádu. Tržiště je momentálně ve výstavbě.
          </p>
        </section>
      </div>
    </main>
  )
}