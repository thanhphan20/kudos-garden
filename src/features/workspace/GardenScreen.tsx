import { Suspense } from "react";
import { Playfair_Display } from "next/font/google";
import { Garden } from "@/features/garden2d/Garden";
import { loadGarden } from "@/features/garden2d/loadGarden";
import { CopyInviteButton } from "./CopyInviteButton";
import { GardenWelcome } from "./GardenWelcome";
import { JoinPrompt } from "./JoinPrompt";
import styles from "./garden-welcome.module.css";

const welcomeFont = Playfair_Display({
  subsets: ["latin"],
  weight: "700",
  variable: "--welcome-serif",
});

/** The garden page, shared by / and /[workspace]. */
export function GardenScreen({ slug }: { slug: Promise<string> }) {
  return (
    <div className={styles.shell}>
      <GardenWelcome fontClassName={welcomeFont.variable}>
        <Suspense fallback={<p role="status" className="sr-only">Opening the garden</p>}>
          <LoadedGarden slug={slug} />
        </Suspense>
      </GardenWelcome>
    </div>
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
