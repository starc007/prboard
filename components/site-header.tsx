import { GitMerge } from "lucide-react";
import { SignInButton } from "@/components/sign-in-button";
import { UserMenu } from "@/components/user-menu";
import type { User } from "@/lib/db";

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className="flex h-14 items-center justify-between">
      <a href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <GitMerge className="size-3.5" aria-hidden="true" />
        </span>
        prboard
      </a>
      {user ? <UserMenu login={user.login} name={user.name} avatarUrl={user.avatar_url} /> : <SignInButton />}
    </header>
  );
}
