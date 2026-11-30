"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { GitHubIcon } from "@/components/github-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/motion/dropdown-menu";

type Props = { login: string; name: string | null; avatarUrl: string };

export function UserMenu({ login, name, avatarUrl }: Props) {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <button
          type="button"
          aria-label="Account menu"
          className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card pl-1 pr-2.5 text-sm font-medium outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar src={avatarUrl} name={name ?? login} className="size-6" />
          <span className="max-w-32 truncate">{login}</span>
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>{name ?? login}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => window.open(`https://github.com/${login}`, "_blank", "noopener")}>
          <GitHubIcon />
          Your GitHub profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
