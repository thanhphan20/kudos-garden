import { Suspense } from "react";
import { Garden } from "@/features/garden2d/Garden";
import { loadGarden } from "@/features/garden2d/loadGarden";
import { GardenTitle } from "@/components/ui/GardenChrome";
import { CopyInviteButton } from "./CopyInviteButton";
import { JoinPrompt } from "./JoinPrompt";

/** The garden page, shared by / and /[workspace]. */
export function GardenScreen({ slug }: { slug: Promise<string> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-8 sm:pt-12">
          <GardenTitle />
          <p role="status" className="sr-only">
            Opening the garden
          </p>
        </main>
      }
    >
      <LoadedGarden slug={slug} />
    </Suspense>
  );
}

async function LoadedGarden({ slug }: { slug: Promise<string> }) {
  const { workspace, me, islands, members, kudos, banner, weekStart } = await loadGarden(
    await slug,
  );

  return (
    <Garden
      key={workspace.slug}
      workspaceName={workspace.name}
      slug={workspace.slug}
      islands={islands}
      members={members}
      kudos={kudos}
      banner={banner}
      weekStart={weekStart}
      meId={me?.id ?? null}
      joinPrompt={me ? undefined : <JoinPrompt />}
      inviteButton={<CopyInviteButton code={workspace.invite_code} />}
    />
  );
}
