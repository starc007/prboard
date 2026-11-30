const LINK = "font-medium text-foreground underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 py-6 text-xs text-muted-foreground">
      <span>
        Built by{" "}
        <a href="https://x.com/saurra3h" target="_blank" rel="noreferrer" className={LINK}>
          @saurra3h
        </a>
      </span>
      <span>
        Built with{" "}
        <a href="https://beui.dev" target="_blank" rel="noreferrer" className={LINK}>
          beUI.dev
        </a>
      </span>
    </footer>
  );
}
