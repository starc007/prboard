import { GitMerge } from "lucide-react";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { Tooltip } from "@/components/motion/tooltip";
import { SignInButton } from "@/components/sign-in-button";
import { UserMenu } from "@/components/user-menu";
import { GitHubIcon } from "@/components/github-icon";
import type { User } from "@/lib/db";

const REPO_URL = "https://github.com/starc007/prboard";

/** Shared look for the round icon buttons in the header. */
const ICON_BUTTON =
  "flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className="flex h-14 items-center justify-between">
      <a href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <GitMerge className="size-3.5" aria-hidden="true" />
        </span>
        prboard
      </a>
      <div className="flex items-center gap-2">
        <Tooltip content="Source on GitHub">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Source on GitHub"
            className={ICON_BUTTON}
          >
            <GitHubIcon className="size-3.5" />
          </a>
        </Tooltip>
        <Tooltip content="Switch theme">
          <ThemeToggle
            variant="circle"
            start="top-right"
            className={ICON_BUTTON}
            iconClassName="size-3.5"
          />
        </Tooltip>
        {user ? <UserMenu login={user.login} name={user.name} avatarUrl={user.avatar_url} /> : <SignInButton />}
      </div>
    </header>
  );
}
