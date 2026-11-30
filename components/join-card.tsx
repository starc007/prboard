import { Lock } from "lucide-react";
import { Frame } from "@/components/frame";
import { SignInButton } from "@/components/sign-in-button";

export function JoinCard() {
  return (
    <Frame
      header={<h2 className="text-sm font-medium">Join the board</h2>}
      innerClassName="flex flex-col gap-3 p-4"
    >
      <p className="text-sm text-muted-foreground">See your rank and merged PRs by month.</p>
      <SignInButton label="Connect GitHub" />
      <div className="flex flex-col gap-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
        <p>Counts public repos only. GitHub only shows us your public data.</p>
        <a
          href="/api/auth/github?private=1"
          className="inline-flex items-center gap-1.5 self-start font-medium text-foreground underline-offset-4 hover:underline"
        >
          <Lock className="size-3" aria-hidden="true" />
          Connect with private repos
        </a>
        <p>Needs GitHub&apos;s private repo access. Only counts are stored, never repo names or code.</p>
      </div>
    </Frame>
  );
}
