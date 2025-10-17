import AdminArchiveClient from "@/components/admin/AdminArchiveClient";

export const dynamic = "force-dynamic";

export default function AdminArchivePage() {
  return (
    <main className="mx-auto w-full max-w-screen-lg px-4 md:px-6 py-6 md:py-10">
      <AdminArchiveClient />
    </main>
  );
}
