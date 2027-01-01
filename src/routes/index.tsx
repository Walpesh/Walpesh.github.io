import { createFileRoute } from "@tanstack/react-router";
import { TanyaGame } from "@/components/TanyaGame";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <TanyaGame />;
}
