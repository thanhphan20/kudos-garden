import { Suspense } from "react";
import { Garden } from "@/features/garden2d/Garden";
import { loadGarden } from "@/features/garden2d/loadGarden";
import { ThankButton } from "@/features/kudos/ThankPanel";
import { CopyInviteButton } from "./CopyInviteButton";
import { JoinPrompt } from "./JoinPrompt";

/** The garden page, shared by / and /[workspace]. */
export function GardenScreen({ slug }: { slug: Promise<string> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-8 sm:pt-12">
          <p role="status" className="text-sm text-ink-2">
            Loading garden…
          </p>
        </main>
      }
    >
      <LoadedGarden slug={slug} />
    </Suspense>
  );
}

async function LoadedGarden({ slug }: { slug: Promise<string> }) {
  const { workspace, me, members, kudos, weekStart } = await loadGarden(await slug);

  return (
    <>
      <header className="flex justify-end border-b border-[var(--line)] px-4 py-2">
        <CopyInviteButton code={workspace.invite_code} />
      </header>
      <Garden
        workspaceName={workspace.name}
        slug={workspace.slug}
        members={members}
        kudos={kudos}
        weekStart={weekStart}
        joinPrompt={me ? undefined : <JoinPrompt />}
        thankButton={
          <ThankButton
            slug={workspace.slug}
            members={members.filter((member) => !member.hidden)}
            meId={me?.id ?? null}
          />
        }
      />
    </>
  );
}
