import { ArrowLeftIcon, ChartNoAxesColumnIcon, SettingsIcon } from "~/classicIcons";
import { GiftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { T, useGT } from "gt-react";
import { memo, useEffect } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { useAtomValue } from "@effect/atom-react";
import { useEnvironmentIdentificationMode } from "../../hooks/useSettings";
import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { useStableCallback } from "../../hooks/useStableCallback";
import { hasMcpFailuresAtom } from "../../state/presentation";
import { useWrappedUnopened } from "../../state/wrappedNotice";
import { cn } from "../../lib/utils";
import { useIssuesSupported, usePullRequestsSupported } from "../../state/environments";

import {
  resolveEnvironmentIdentificationPillLabel,
  resolveSidebarStageBackdropVariant,
  SidebarStageBackdrop,
  useEnvironmentStageLabel,
} from "../SidebarStageBackdrop";
import { Badge } from "../ui/badge";
import {
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
  useSidebarMobile,
} from "../ui/sidebar";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import { IssueGlyph } from "../issue/issuePresentation";
import { isSidebarUtilityPage, useNavigateToMainApp } from "./mainAppLocation";
import { publishSidebarHistoryShelves, type SidebarHistoryShelf } from "./sidebarHistoryShelves";
import { SidebarThreadUndoNotice } from "./SidebarThreadUndoNotice";
import { SidebarNotices } from "./SidebarNotices";
import { SidebarUpdatePill } from "./SidebarUpdatePill";
import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { observeResize } from "~/lib/observeResize";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export const SidebarChromeHeader = memo(function SidebarChromeHeader({
  isElectron,
}: {
  isElectron: boolean;
}) {
  const stageLabel = useEnvironmentStageLabel();
  const environmentIdentificationMode = useEnvironmentIdentificationMode();
  const gt = useGT();
  const backdropVariant = resolveSidebarStageBackdropVariant(
    stageLabel,
    environmentIdentificationMode,
  );
  const pillLabel =
    environmentIdentificationMode === "pill"
      ? resolveEnvironmentIdentificationPillLabel(stageLabel)
      : null;

  return (
    <div
      className={cn(
        // Not positioned: the backdrop fills the whole header row, behind the thread tools beside this.
        "flex h-[var(--workspace-topbar-height)] min-w-0 flex-1 flex-row items-center",
        isElectron && "drag-region",
      )}
    >
      {backdropVariant ? <SidebarStageBackdrop variant={backdropVariant} /> : null}
      <div className="relative top-[calc(var(--workspace-controls-top)-env(safe-area-inset-top))] z-10 ml-[calc(var(--workspace-controls-left)-env(safe-area-inset-left))] flex shrink-0 items-center md:hidden">
        <SidebarTrigger
          variant={backdropVariant ? "media-navigation" : "ghost"}
          className="relative top-auto translate-y-0"
          aria-label={gt`Toggle main sidebar`}
        />
      </div>
      <div className="relative z-10 flex h-8 min-w-0 flex-1 flex-wrap content-start items-center overflow-hidden">
        {/* Full-height spacer for the left titlebar controls so a wrapping badge clips off-row instead of covering them. */}
        <div
          className={cn(
            "hidden h-8 shrink-0 md:block",
            isElectron
              ? "w-[calc(var(--workspace-controls-left)+var(--workspace-titlebar-control-size)*3+0.375rem)]"
              : "w-[var(--workspace-titlebar-content-left)]",
          )}
        />
        {pillLabel ? (
          <div className="ml-2 flex h-8 shrink-0 items-center pr-1 md:ml-0">
            <Badge data-environment-identification="pill" size="sm" variant="secondary">
              {pillLabel}
            </Badge>
          </div>
        ) : null}
      </div>
    </div>
  );
});

export function SidebarBrandWidthProbe({
  isElectron,
  onWidthChange,
}: {
  isElectron: boolean;
  onWidthChange: (width: number) => void;
}) {
  const observeWidth = (probe: HTMLDivElement) => {
    return observeResize(probe, ([entry]) => {
      if (entry) onWidthChange(entry.borderBoxSize[0]?.inlineSize ?? probe.offsetWidth);
    });
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none invisible fixed top-0 left-0 flex w-max border-r border-transparent pr-2"
      ref={observeWidth}
    >
      <div
        className={cn(
          "flex shrink-0",
          isElectron
            ? "ml-[calc(var(--workspace-controls-left)+var(--workspace-titlebar-control-size)*3+0.375rem)]"
            : "ml-[var(--workspace-titlebar-content-left)]",
        )}
      >
        <div className="w-[6.25rem]" />
      </div>
    </div>
  );
}

function SidebarUtilityItem({
  icon,
  isActive = false,
  label,
  onClick,
}: {
  icon: ReactNode;
  isActive?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <SidebarMenuItem className="shrink-0">
      <SharedTooltipTrigger
        render={
          <SidebarMenuButton
            aria-current={isActive ? "page" : undefined}
            aria-label={label}
            isActive={isActive}
            onClick={onClick}
            size="icon"
          >
            {icon}
          </SidebarMenuButton>
        }
        label={label}
      />
    </SidebarMenuItem>
  );
}

interface SidebarHistoryShelfProps {
  snoozedCount: number;
  settledCount: number;
  onRevealShelf: (shelf: SidebarHistoryShelf) => void;
}

const SidebarUtilityMenu = memo(function SidebarUtilityMenu() {
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const gt = useGT();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const activeFooterPage = useLocation({
    select: (location) =>
      isSidebarUtilityPage(location.pathname)
        ? "utility"
        : location.pathname === "/settings" || location.pathname.startsWith("/settings/")
          ? "settings"
          : location.pathname === "/usage" || location.pathname === "/usage/"
            ? "usage"
            : null,
  });
  const isOnUtilityPage = activeFooterPage === "utility";
  const hasMcpFailures = useAtomValue(hasMcpFailuresAtom);
  const isWrappedUnopened = useWrappedUnopened();
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();
  const closeMobileSidebar = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  const handlePullRequestsClick = () => {
    closeMobileSidebar();
    void navigate({
      to: "/pull-requests",
      search: readPullRequestListPreferences(),
    });
  };
  const handleIssuesClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/issues", search: readIssueListPreferences() });
  };
  const handleSettingsClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/settings" });
  };

  const handleUsageClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/usage" });
  };

  const handleWrappedClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/wrapped" });
  };

  const handleBackClick = () => {
    closeMobileSidebar();
    void navigateToMainApp();
  };

  return (
    <SidebarMenu className="flex-row items-center">
      {isOnUtilityPage ? (
        <SidebarMenuItem className="min-w-0 flex-1">
          <SidebarMenuButton onClick={handleBackClick}>
            <ArrowLeftIcon />
            <span>
              <T>Back</T>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ) : (
        <>
          <SidebarUtilityItem
            icon={
              <>
                <SettingsIcon />
                {hasMcpFailures ? (
                  <span
                    aria-hidden
                    className="absolute right-1 top-1 size-2 rounded-full bg-warning ring-2 ring-sidebar"
                  />
                ) : null}
              </>
            }
            isActive={activeFooterPage === "settings"}
            label={gt`Settings`}
            onClick={handleSettingsClick}
          />
          {pullRequestsSupported && !hiddenEntries.includes("pullRequests") ? (
            <SidebarUtilityItem
              icon={<PullRequestGlyph.pullRequest />}
              label={gt`Pull requests`}
              onClick={handlePullRequestsClick}
            />
          ) : null}
          {issuesSupported && !hiddenEntries.includes("issues") ? (
            <SidebarUtilityItem
              icon={<IssueGlyph.issue />}
              label={gt({ context: "sidebar link to the list of issues" })`Issues`}
              onClick={handleIssuesClick}
            />
          ) : null}
          {!hiddenEntries.includes("usage") ? (
            <SidebarUtilityItem
              icon={<ChartNoAxesColumnIcon />}
              isActive={activeFooterPage === "usage"}
              label={gt`Usage`}
              onClick={handleUsageClick}
            />
          ) : null}
          <SidebarUtilityItem
            icon={
              <>
                <GiftIcon />
                {isWrappedUnopened ? (
                  <span
                    aria-hidden
                    className="absolute right-1 top-1 size-2 rounded-full bg-primary ring-2 ring-sidebar"
                  />
                ) : null}
              </>
            }
            label={gt`Wrapped 2026`}
            onClick={handleWrappedClick}
          />
        </>
      )}
      <SidebarThreadUndoNotice />
      <SidebarUpdatePill />
    </SidebarMenu>
  );
});

/**
 * Snoozed and Settled sit collapsed under their headings. The command palette opens one the same
 * way a click on its heading does, after showing a hidden sidebar.
 */
function usePublishHistoryShelves({
  snoozedCount,
  settledCount,
  onRevealShelf,
}: SidebarHistoryShelfProps) {
  const { isMobile, open, openMobile, setOpen, setOpenMobile } = useSidebar();
  const reveal = useStableCallback((shelf: SidebarHistoryShelf) => {
    if (isMobile && !openMobile) setOpenMobile(true);
    if (!isMobile && !open) setOpen(true);
    onRevealShelf(shelf);
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- publishes shelf counts to the command palette's external store
  useEffect(
    () => publishSidebarHistoryShelves({ snoozed: snoozedCount, settled: settledCount, reveal }),
    [snoozedCount, settledCount, reveal],
  );
}

export const SidebarChromeFooter = memo(function SidebarChromeFooter({
  isElectron,
  ...shelves
}: SidebarHistoryShelfProps & { isElectron: boolean }) {
  usePublishHistoryShelves(shelves);
  return (
    <SidebarFooter className="relative">
      <SidebarNotices />
      <div className={cn(isElectron && "drag-region")}>
        <SidebarUtilityMenu />
      </div>
    </SidebarFooter>
  );
});
