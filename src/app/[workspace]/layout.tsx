import { Suspense, type ReactNode } from "react";
import { getWorkspaceContext } from "@/features/workspace/context";
import { CopyInviteButton } from "@/features/workspace/CopyInviteButton";

type Props = { children: ReactNode; params: Promise<{ workspace: string }> };

export default function WorkspaceLayout(props: Props) {
  return (
    <Suspense fallback={<p className="p-4 text-ink-2">Loading…</p>}>
      <Workspace {...props} />
    </Suspense>
  );
}

/** Nothing below the layout renders until membership is confirmed. */
async function Workspace({ children, params }: Props) {
  const { workspace } = await getWorkspaceContext((await params).workspace);

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-4 py-2">
        <p className="truncate font-heading text-lg font-semibold">{workspace.name}</p>
        <CopyInviteButton code={workspace.invite_code} />
      </header>
      {children}
    </>
  );
}
