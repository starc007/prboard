import { GitMerge } from "lucide-react";
import { SignInButton } from "@/components/sign-in-button";

export function JoinCard() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <GitMerge className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col">
          <h2 className="text-sm font-medium">Join the board</h2>
          <p className="text-xs text-muted-foreground">See your rank and merged PRs by month.</p>
        </div>
      </div>
      <SignInButton label="Connect GitHub" />
      <p className="text-xs text-muted-foreground">
        Counts public and private PRs. Only counts are stored, never repo names or code.
      </p>
    </div>
  );
}
