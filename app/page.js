import { LenisProvider } from "@/components/lenis-provider";
import { StoryShell } from "@/components/story-shell";

export default function HomePage() {
  return (
    <>
      <LenisProvider />
      <StoryShell />
    </>
  );
}
