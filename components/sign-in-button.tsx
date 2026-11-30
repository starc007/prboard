import { ButtonLink } from "@/components/motion/button/base";
import { GitHubIcon } from "@/components/github-icon";

export function SignInButton({ size = "sm", label = "Connect GitHub" }: { size?: "sm" | "md"; label?: string }) {
  return (
    <ButtonLink href="/api/auth/github" size={size} variant="primary">
      <GitHubIcon className="size-4" />
      {label}
    </ButtonLink>
  );
}
