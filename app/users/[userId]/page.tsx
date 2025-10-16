import React from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRelation } from "../../../lib/contacts";
import ProfileActions from "@/components/ProfileActions";

type Props = {
  params: { userId: string };
};

export default async function UserProfilePage({ params }: Props) {
  const userId = params.userId;

  // fetch public user via prisma
  const user = await prisma.user.findUnique({ where: { id: userId } }).catch(() => null);

  // viewer (auth) — use auth() helper if present
  let viewerId: string | null = null;
  try {
    const session = await auth();
    viewerId = (session as any)?.user?.id ?? null;
  } catch {}

  // get relation (server helper)
  const relation = viewerId ? await getRelation(viewerId, userId).catch(() => ({ iSent: null, heSent: null, isMutual: false, contactCount: 0 })) : { iSent: null, heSent: null, isMutual: false, contactCount: 0 };

  return (
    <div className="p-6">
      <div className="max-w-3xl mx-auto bg-white/5 border border-white/10 rounded-xl p-6">
        <div className="flex items-center gap-4">
          <img src={user?.avatarUrl ?? undefined} alt={user?.displayName ?? "U"} className="h-20 w-20 rounded-full object-cover" />
          <div>
            <div className="text-2xl font-semibold">{user?.displayName ?? user?.email ?? "Unknown"}</div>
            <div className="text-sm opacity-70">{user?.email}</div>
            <div className="mt-3">
              {/* ProfileActions is a client component; pass flags as initial state */}
              <ProfileActions
                userId={userId}
                relation={relation}
              />
            </div>
          </div>
        </div>

        {user?.bio && <div className="mt-4 text-sm whitespace-pre-wrap">{user.bio}</div>}
      </div>
    </div>
  );
}
