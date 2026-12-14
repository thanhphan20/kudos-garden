import { GardenScreen } from "@/features/workspace/GardenScreen";

export default function Home() {
  return <GardenScreen slug={Promise.resolve("garden")} />;
}
