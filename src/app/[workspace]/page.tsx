import { redirect } from "next/navigation";
import { GardenScreen } from "@/features/workspace/GardenScreen";

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  return (
    <GardenScreen
      slug={params.then(({ workspace }) => {
        // The default garden lives at /.
        if (workspace === "garden") redirect("/");
        return workspace;
      })}
    />
  );
}
