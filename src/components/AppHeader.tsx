import logo from "../assets/logo.png";
import RefreshButton from "./RefreshButton";

interface AppHeaderProps {
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function AppHeader({ onRefresh, isRefreshing }: AppHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 shadow-sm backdrop-blur">
      <div className="flex min-w-0 items-center gap-3">
        <img src={logo} alt="" className="h-10 w-10 shrink-0 object-contain" />
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold">Canvas Switcher</h1>
          <p className="truncate text-xs text-text-secondary">
            Navigate Canvas faster, one click away.
          </p>
        </div>
      </div>
      <RefreshButton onClick={onRefresh} isLoading={isRefreshing} />
    </header>
  );
}
