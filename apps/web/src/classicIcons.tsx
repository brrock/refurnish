import {
  IconAgent,
  IconArchive,
  IconArrowBarLeft,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowTrayDown,
  IconArrowTrayIn,
  IconArrowUp,
  IconArrowUpDown,
  IconArrowUpRight,
  IconArrows,
  IconArrowsClockwise,
  IconArrowsContract,
  IconArrowsRowCollapse,
  IconArrowsRowExpand,
  IconAt,
  IconBarChart,
  IconBlockquote,
  IconBolt,
  IconBoltFill,
  IconBookOpen,
  IconBookmark,
  IconBookmarkFill,
  IconBox,
  IconBranch,
  IconBuilding,
  IconBulb,
  IconCalendar,
  IconCheck,
  IconCheckCheck,
  IconChevron,
  IconChevrons,
  IconChevronsContract,
  IconCircle,
  IconCircleBang,
  IconCircleCheck,
  IconCircleCheckFill,
  IconCircleClock,
  IconCircleDash,
  IconCircleFill,
  IconCircleInfo,
  IconCircleQuestion,
  IconCircleSlash,
  IconCircleX,
  IconClockArrow,
  IconCode,
  IconColorModeDark,
  IconColorModeLight,
  IconComment,
  IconCommentFill,
  IconCommentPlus,
  IconCommit,
  IconCopy,
  IconCursor,
  IconDiffSplit,
  IconDiffStacked,
  IconEnvelope,
  IconEye,
  IconEyeFill,
  IconEyeSlash,
  IconFile,
  IconFileCode,
  IconFileSpreadsheet,
  IconFileText,
  IconFileTree,
  IconFilter,
  IconFolder,
  IconFolderBadgePlus,
  IconFolderCode,
  IconFolderFill,
  IconFolderOpen,
  IconGlobe,
  IconGlobeLines,
  IconHash,
  IconHome,
  IconImage,
  IconInbox,
  IconKey,
  IconLineGraph,
  IconLink,
  IconListCheck,
  IconLoader,
  IconLock,
  IconLogs,
  IconMagnifyingGlass,
  IconMenu,
  IconMerge,
  IconMic,
  IconMicFill,
  IconMicSlash,
  IconMinus,
  IconPaperclip,
  IconParagraph,
  IconPencil,
  IconPerson,
  IconPlus,
  IconServer,
  IconShield,
  IconSidebarLeft,
  IconSidebarRight,
  IconSliders,
  IconSquircleDash,
  IconSquircleDiffstat,
  IconSquirclePencil,
  IconSquircleTerminal,
  IconStar,
  IconStarFill,
  IconStatePush,
  IconSwap,
  IconTag,
  IconTrash,
  IconTriangleBang,
  IconType,
  IconUnlink,
  IconUnlock,
  IconWordWrap,
  IconX,
} from "@pierre/icons/beta";

import { forwardRef, type ReactNode } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
export { createLucideIcon, type LucideIcon, type LucideProps } from "lucide-react";

// Keep existing button sizing, title attributes, focus targets and theme selectors.
// Pierre draws each size separately. Only pass supported drawing sizes to its lookup.
type PierreGlyph = typeof IconChevron;

function pierre(
  name: string,
  Outline: PierreGlyph,
  rotation = 0,
  Filled?: PierreGlyph,
): LucideIcon {
  return forwardRef<SVGSVGElement, LucideProps>(function ClassicIcon(
    {
      size = 24,
      color = "currentColor",
      strokeWidth: _strokeWidth,
      absoluteStrokeWidth: _absolute,
      className = "",
      fill,
      style,
      ...props
    },
    ref,
  ) {
    const Glyph =
      Filled && (fill === "currentColor" || className.includes("fill-current")) ? Filled : Outline;
    const pixelSize = Number(size);
    const drawing = pixelSize <= 12 ? 12 : pixelSize >= 24 && !className ? 24 : 16;
    return (
      <Glyph
        {...{ ref, width: size, height: size }}
        size={drawing}
        className={"lucide lucide-" + name + " " + className}
        aria-hidden={
          props["aria-label"] || props["aria-labelledby"] || props.role ? undefined : true
        }
        color={style?.color ?? (color === "currentColor" ? "" : color)}
        // Many glyphs reach the edge of their box, which a zoomed window can round to a pixel short.
        style={{
          overflow: "visible",
          ...style,
          ...(rotation ? { transform: "rotate(" + rotation + "deg)" } : {}),
        }}
        {...props}
      />
    );
  });
}

// Additional symbols share the 16px grid and rounded terminals.
function draw(name: string, body: ReactNode): LucideIcon {
  return forwardRef<SVGSVGElement, LucideProps>(function ClassicSymbol(
    {
      size = 24,
      color = "currentColor",
      strokeWidth = 2,
      absoluteStrokeWidth,
      className = "",
      style,
      children,
      ...props
    },
    ref,
  ) {
    // Pierre's 16px glyphs are 1.25 wide. The width goes in `style` so a `stroke-*` class sized
    // for a 24 grid cannot thicken these next to them.
    const weight =
      (Number(strokeWidth) / 2) * (absoluteStrokeWidth ? 20 / (Number(size) || 16) : 1.25);
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        ref={ref}
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke={color}
        strokeWidth={weight}
        style={{ strokeWidth: weight, ...style }}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={"lucide lucide-" + name + " " + className}
        aria-hidden={
          props["aria-label"] || props["aria-labelledby"] || props.role ? undefined : true
        }
        {...props}
      >
        {body}
        {children}
      </svg>
    );
  });
}
export const ActivityIcon = /* @__PURE__ */ draw(
  "activity",
  <>
    <path d="M.875 8H4l2-6.5 3.75 13L12 8h3.125" />
  </>,
);
export const AlarmClockIcon = /* @__PURE__ */ draw(
  "alarm-clock",
  <>
    <circle cx="8" cy="8.5" r="5.875" />
    <path d="M8 5.25V8.5L10 10M1 3.5 3.5 1M15 3.5 12.5 1M4 13l-1.75 2M12 13l1.75 2" />
  </>,
);
export const AlarmClockOffIcon = /* @__PURE__ */ draw(
  "alarm-clock-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M5.7 3.2a6 6 0 0 1 7.9 7.85M2.45 6.4a6 6 0 0 0 7.92 7.94M12 1l2.75 2.5M4 13.25l-1.5 2" />
  </>,
);
export const AlertTriangleIcon = /* @__PURE__ */ pierre("alert-triangle", IconTriangleBang);
export const AppWindowIcon = /* @__PURE__ */ draw(
  "app-window",
  <>
    <rect x="0.75" y="1.75" width="14.5" height="12.5" rx="2" />
    <path d="M.75 5.75h14.5" />
    <circle cx="3.25" cy="3.75" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="5.75" cy="3.75" r="0.7" fill="currentColor" stroke="none" />
  </>,
);
export const ArchiveIcon = /* @__PURE__ */ pierre("archive", IconArchive);
export const ArchiveX = /* @__PURE__ */ draw(
  "archive-x",
  <>
    <rect x="1" y="1.5" width="14" height="3.5" rx="1.25" />
    <path d="M2.25 5v7.5a2 2 0 0 0 2 2h7.5a2 2 0 0 0 2-2V5M6 7.75l4 4m0-4-4 4" />
  </>,
);
export const ArrowDownIcon = /* @__PURE__ */ pierre("arrow-down", IconArrowDown);
export const ArrowDownUpIcon = /* @__PURE__ */ pierre("arrow-down-up", IconArrowUpDown);
export const ArrowLeft = /* @__PURE__ */ pierre("arrow-left", IconArrowLeft);
export const ArrowRight = /* @__PURE__ */ pierre("arrow-right", IconArrowRight);
export const ArrowRightLeftIcon = /* @__PURE__ */ pierre("arrow-right-left", IconSwap);
export const ArrowUpIcon = /* @__PURE__ */ pierre("arrow-up", IconArrowUp);
export const ArrowUpCircleIcon = /* @__PURE__ */ pierre("arrow-up-circle", IconStatePush);
export const ArrowUpDownIcon = /* @__PURE__ */ pierre("arrow-up-down", IconArrowUpDown);
export const ArrowUpLeftIcon = /* @__PURE__ */ draw(
  "arrow-up-left",
  <>
    <path d="M3 9.5V3h6.5M3 3l10 10" />
  </>,
);
export const ArrowUpRight = /* @__PURE__ */ pierre("arrow-up-right", IconArrowUpRight);
export const AtSignIcon = /* @__PURE__ */ pierre("at-sign", IconAt);
export const AudioLinesIcon = /* @__PURE__ */ draw(
  "audio-lines",
  <>
    <path d="M1 6.75v2.5m2.8-5.5v8.5M6.6 1v14m2.8-9.75v5.5m2.8-7.75v10M15 6.75v2.5" />
  </>,
);
export const BatteryIcon = /* @__PURE__ */ draw(
  "battery",
  <>
    <rect x="0.75" y="3.5" width="12" height="9" rx="2" />
    <path d="M15.25 6.25v3.5" />
  </>,
);
export const BlocksIcon = /* @__PURE__ */ draw(
  "blocks",
  <>
    <path d="M1 6a1.75 1.75 0 0 1 1.75-1.75H6a.75.75 0 0 1 .75.75v10h-4A1.75 1.75 0 0 1 1 13.25Zm0 3.25h10.25c.41 0 .75.34.75.75v3.25A1.75 1.75 0 0 1 10.25 15h-3.5" />
    <rect x="9.25" y="1" width="5.75" height="5.75" rx="1.25" />
  </>,
);
export const BookmarkIcon = /* @__PURE__ */ pierre("bookmark", IconBookmark, 0, IconBookmarkFill);
export const BookOpenIcon = /* @__PURE__ */ pierre("book-open", IconBookOpen);
export const Bot = /* @__PURE__ */ pierre("bot", IconAgent);
export const Box = /* @__PURE__ */ pierre("box", IconBox);
export const BrainIcon = /* @__PURE__ */ draw(
  "brain",
  <>
    <path d="M8 3a2.25 2.25 0 0 0-4.5 0v.25a3 3 0 0 0-1.84 4.93A3.18 3.18 0 0 0 3 13.6a2.68 2.68 0 0 0 5-1.35Zm0 0a2.25 2.25 0 0 1 4.5 0v.25a3 3 0 0 1 1.84 4.93A3.18 3.18 0 0 1 13 13.6a2.68 2.68 0 0 1-5-1.35M8 5.25a2.5 2.5 0 0 1-2.5 2.5m2.5-2.5a2.5 2.5 0 0 0 2.5 2.5M3 13.6a2.8 2.8 0 0 1 .75-2.85m9.25 2.85a2.8 2.8 0 0 0-.75-2.85" />
  </>,
);
export const BugIcon = /* @__PURE__ */ draw(
  "bug",
  <>
    <rect x="3.75" y="4.5" width="8.5" height="10.75" rx="4.25" />
    <path d="M5.5 5V3.25a2.5 2.5 0 0 1 5 0V5M8 10v5M1.5 4.25l.75 1c.51.68 1.3 1.08 2.15 1.08M14.5 4.25l-.75 1c-.51.68-1.3 1.08-2.15 1.08M.75 9.5h3m8.5 0h3M1.25 14.5l.55-.75a3.2 3.2 0 0 1 2.6-1.32M14.75 14.5l-.55-.75a3.2 3.2 0 0 0-2.6-1.32" />
  </>,
);
export const BuildingIcon = /* @__PURE__ */ pierre("building", IconBuilding);
export const CableIcon = /* @__PURE__ */ draw(
  "cable",
  <>
    <path d="M1.5 1v1.75m3-1.75v1.75m7 10.5V15m3-1.75V15M3 6.75v5.75a2.5 2.5 0 0 0 5 0v-9a2.5 2.5 0 0 1 5 0v5.75M.75 2.75h4.5v2.5c0 .83-.67 1.5-1.5 1.5h-1.5c-.83 0-1.5-.67-1.5-1.5ZM10.75 13.25h4.5v-2.5c0-.83-.67-1.5-1.5-1.5h-1.5c-.83 0-1.5.67-1.5 1.5Z" />
  </>,
);
export const CalendarIcon = /* @__PURE__ */ pierre("calendar", IconCalendar);
export const CalendarArrowDownIcon = /* @__PURE__ */ draw(
  "calendar-arrow-down",
  <>
    <path d="M6 14.5H3A2 2 0 0 1 1 12.5v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M4.5 1v3m7-3v3M1 6.25h14" />
    <path d="M11.5 8.5V15m-3-3 3 3 3-3" />
  </>,
);
export const CalendarArrowUpIcon = /* @__PURE__ */ draw(
  "calendar-arrow-up",
  <>
    <path d="M6 14.5H3A2 2 0 0 1 1 12.5v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M4.5 1v3m7-3v3M1 6.25h14" />
    <path d="M11.5 15V8.5m-3 3 3-3 3 3" />
  </>,
);
export const CalendarClockIcon = /* @__PURE__ */ draw(
  "calendar-clock",
  <>
    <path d="M6 14.5H3A2 2 0 0 1 1 12.5v-8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M4.5 1v3m7-3v3M1 6.25h14" />
    <circle cx="11.5" cy="11.625" r="3.5" />
    <path d="M11.5 10v1.75l1.125.625" />
  </>,
);
export const Camera = /* @__PURE__ */ draw(
  "camera",
  <>
    <path d="M.75 6.25a2 2 0 0 1 2-2H4c.54 0 1.03-.29 1.29-.76l.42-.74c.26-.46.75-.75 1.29-.75h2c.54 0 1.03.29 1.29.75l.42.74c.26.47.75.76 1.29.76h1.25a2 2 0 0 1 2 2V12a2 2 0 0 1-2 2H2.75a2 2 0 0 1-2-2Z" />
    <circle cx="8" cy="9" r="2.5" />
  </>,
);
export const ChartNoAxesColumnIcon = /* @__PURE__ */ pierre("chart-no-axes-column", IconBarChart);
export const Check = /* @__PURE__ */ pierre("check", IconCheck);
export const CheckCheckIcon = /* @__PURE__ */ pierre("check-check", IconCheckCheck);
export const CheckCircle2Icon = /* @__PURE__ */ pierre("check-circle2", IconCircleCheck);
export const ChevronDown = /* @__PURE__ */ pierre("chevron-down", IconChevron);
export const ChevronLeft = /* @__PURE__ */ pierre("chevron-left", IconChevron, 90);
export const ChevronRight = /* @__PURE__ */ pierre("chevron-right", IconChevron, -90);
export const ChevronsDownUpIcon = /* @__PURE__ */ pierre("chevrons-down-up", IconChevronsContract);
export const ChevronsLeftRightEllipsisIcon = /* @__PURE__ */ draw(
  "chevrons-left-right-ellipsis",
  <>
    <path d="M4.5 4.25.75 8l3.75 3.75m7-7.5L15.25 8l-3.75 3.75" />
    <circle cx="5.25" cy="8" r="0.85" fill="currentColor" stroke="none" />
    <circle cx="8" cy="8" r="0.85" fill="currentColor" stroke="none" />
    <circle cx="10.75" cy="8" r="0.85" fill="currentColor" stroke="none" />
  </>,
);
export const ChevronsUpDownIcon = /* @__PURE__ */ pierre("chevrons-up-down", IconChevrons);
export const ChevronUpIcon = /* @__PURE__ */ pierre("chevron-up", IconChevron, 180);
export const CircleIcon = /* @__PURE__ */ pierre("circle", IconCircle, 0, IconCircleFill);
export const CircleAlert = /* @__PURE__ */ pierre("circle-alert", IconCircleBang);
export const CircleArrowUpIcon = /* @__PURE__ */ pierre("circle-arrow-up", IconStatePush);
export const CircleCheckIcon = /* @__PURE__ */ pierre(
  "circle-check",
  IconCircleCheck,
  0,
  IconCircleCheckFill,
);
export const CircleDashedIcon = /* @__PURE__ */ pierre("circle-dashed", IconCircleDash);
export const CircleDotIcon = /* @__PURE__ */ draw(
  "circle-dot",
  <>
    <circle cx="8" cy="8" r="7.125" />
    <circle cx="8" cy="8" r="2.25" fill="currentColor" stroke="none" />
  </>,
);
export const CircleDotDashedIcon = /* @__PURE__ */ draw(
  "circle-dot-dashed",
  <>
    <circle
      cx="8"
      cy="8"
      r="7"
      strokeLinecap="butt"
      strokeDasharray="2.415 1.25"
      strokeDashoffset="-.625"
    />
    <circle cx="8" cy="8" r="2.25" fill="currentColor" stroke="none" />
  </>,
);
export const CircleHelpIcon = /* @__PURE__ */ pierre("circle-help", IconCircleQuestion);
export const CircleSlashIcon = /* @__PURE__ */ pierre("circle-slash", IconCircleSlash);
export const CircleStopIcon = /* @__PURE__ */ draw(
  "circle-stop",
  <>
    <circle cx="8" cy="8" r="7.25" />
    <rect x="5.5" y="5.5" width="5" height="5" rx="1" />
  </>,
);
export const CircleXIcon = /* @__PURE__ */ pierre("circle-x", IconCircleX);
export const ClipboardCopyIcon = /* @__PURE__ */ pierre("clipboard-copy", IconCopy);
export const ClockIcon = /* @__PURE__ */ pierre("clock", IconCircleClock);
export const Clock3Icon = /* @__PURE__ */ pierre("clock3", IconCircleClock);
export const ClockAlertIcon = /* @__PURE__ */ draw(
  "clock-alert",
  <>
    <path d="M14.75 9.875a7 7 0 1 1-4.125-8.375M8 4v4l2.75 1.5M14 1v3.5" />
    <circle cx="14" cy="7" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const CloudIcon = /* @__PURE__ */ draw(
  "cloud",
  <>
    <path d="M4.25 12.75a3.5 3.5 0 0 1-.5-6.96A4.625 4.625 0 0 1 12.625 6a3.5 3.5 0 0 1-.875 6.75Z" />
  </>,
);
export const CloudDownloadIcon = /* @__PURE__ */ draw(
  "cloud-download",
  <>
    <path d="M4.25 11.75a3.5 3.5 0 0 1-.5-6.96A4.625 4.625 0 0 1 12.625 5a3.5 3.5 0 0 1-.875 6.75" />
    <path d="M8 7.5V15m-2.625-2.625L8 15l2.625-2.625" />
  </>,
);
export const CloudOffIcon = /* @__PURE__ */ draw(
  "cloud-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M6 3A4.62 4.62 0 0 1 12.63 6a3.5 3.5 0 0 1 1.85 5.6M3 5.96a3.5 3.5 0 0 0 1.25 6.79h5.5" />
  </>,
);
export const CloudUploadIcon = /* @__PURE__ */ draw(
  "cloud-upload",
  <>
    <path d="M4.25 11.75a3.5 3.5 0 0 1-.5-6.96A4.625 4.625 0 0 1 12.625 5a3.5 3.5 0 0 1-.875 6.75" />
    <path d="M8 15V7.5m-2.625 2.625L8 7.5l2.625 2.625" />
  </>,
);
export const CodeIcon = /* @__PURE__ */ pierre("code", IconCode);
export const Code2Icon = /* @__PURE__ */ pierre("code2", IconCode);
export const Columns2Icon = /* @__PURE__ */ pierre("columns2", IconDiffSplit);
export const CopyIcon = /* @__PURE__ */ pierre("copy", IconCopy);
export const CornerLeftUpIcon = /* @__PURE__ */ draw(
  "corner-left-up",
  <>
    <path d="M1.5 6 6 1.5 10.5 6M6 1.75v9.5c0 1.8 1.45 3.25 3.25 3.25h5.25" />
  </>,
);
export const CornerUpRightIcon = /* @__PURE__ */ draw(
  "corner-up-right",
  <>
    <path d="M10 1.5 14.5 6 10 10.5M14.25 6h-9.5A3.25 3.25 0 0 0 1.5 9.25v5.25" />
  </>,
);
export const CpuIcon = /* @__PURE__ */ draw(
  "cpu",
  <>
    <rect x="2.75" y="2.75" width="10.5" height="10.5" rx="2" />
    <rect x="5.5" y="5.5" width="5" height="5" rx="1" />
    <path d="M5 .75v2M8 .75v2M11 .75v2M5 13.25v2M8 13.25v2M11 13.25v2M.75 5h2m-2 3h2m-2 3h2m10.5-6h2m-2 3h2m-2 3h2" />
  </>,
);
export const DatabaseIcon = /* @__PURE__ */ draw(
  "database",
  <>
    <path d="M2 3.5v9c0 1.52 2.69 2.75 6 2.75s6-1.23 6-2.75v-9M2 8c0 1.52 2.69 2.75 6 2.75s6-1.23 6-2.75" />
    <ellipse cx="8" cy="3.5" rx="6" ry="2.75" />
  </>,
);
export const DownloadIcon = /* @__PURE__ */ pierre("download", IconArrowTrayDown);
export const EllipsisIcon = /* @__PURE__ */ draw(
  "ellipsis",
  <>
    <circle cx="2.5" cy="8" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="8" cy="8" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="13.5" cy="8" r="1.375" fill="currentColor" stroke="none" />
  </>,
);
export const EraserIcon = /* @__PURE__ */ draw(
  "eraser",
  <>
    <path d="M5.75 14.25h-1a1.5 1.5 0 0 1-1.06-.44l-2.5-2.5a1.5 1.5 0 0 1 0-2.12L8.5 1.88a1.5 1.5 0 0 1 2.12 0l4 4a1.5 1.5 0 0 1 0 2.12l-6.25 6.25M3.13 7.25l6.12 6.12M5.5 14.25h9.75" />
  </>,
);
export const ExternalLink = /* @__PURE__ */ pierre("external-link", IconArrowUpRight);
export const EyeIcon = /* @__PURE__ */ pierre("eye", IconEye, 0, IconEyeFill);
export const EyeOffIcon = /* @__PURE__ */ pierre("eye-off", IconEyeSlash);
export const FileIcon = /* @__PURE__ */ pierre("file", IconFile);
export const FileCode2Icon = /* @__PURE__ */ pierre("file-code2", IconFileCode);
export const FileDiff = /* @__PURE__ */ pierre("file-diff", IconSquircleDiffstat);
export const FileJsonIcon = /* @__PURE__ */ pierre("file-json", IconFileCode);
export const Files = /* @__PURE__ */ draw(
  "files",
  <>
    <path d="M6.5 1h4.25L15 5.25V10a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Zm4.25 0v2.25a2 2 0 0 0 2 2H15M1 4v9a2 2 0 0 0 2 2h8" />
  </>,
);
export const FileSearchIcon = /* @__PURE__ */ draw(
  "file-search",
  <>
    <path d="M4.875 14.875H3.5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h6L14 5.5M9.5 1v2a2.5 2.5 0 0 0 2.5 2.5h2" />
    <circle cx="10" cy="10" r="3.125" />
    <path d="m12.25 12.25 2.875 2.875" />
  </>,
);
export const FileSpreadsheetIcon = /* @__PURE__ */ pierre("file-spreadsheet", IconFileSpreadsheet);
export const FileTextIcon = /* @__PURE__ */ pierre("file-text", IconFileText);
export const FilmIcon = /* @__PURE__ */ draw(
  "film",
  <>
    <rect x="1" y="1" width="14" height="14" rx="2" />
    <path d="M4.5 1v14m7-14v14M1 8h14M1 4.5h3.5m7 0H15M1 11.5h3.5m7 0H15" />
  </>,
);
export const FingerprintPatternIcon = /* @__PURE__ */ draw(
  "fingerprint-pattern",
  <>
    <path d="M1.25 8A6.75 6.75 0 0 1 13.5 4.1M14.75 7.25c0 2.3-.22 4-.62 5.5M1 10.75l-.25 1M3.25 14.25c.71-1.7 1.25-4 1.25-6.25a3.5 3.5 0 0 1 7 0M11.25 10.75c-.22 1.52-.57 2.94-1.12 4.25M8 8c0 2.55-.48 5.01-1.38 7.25" />
  </>,
);
export const FlaskConicalIcon = /* @__PURE__ */ draw(
  "flask-conical",
  <>
    <path d="M5 1h6M6 1v4.4c0 .39-.11.77-.32 1.1l-4.02 6.33A1.41 1.41 0 0 0 2.85 15h10.3a1.41 1.41 0 0 0 1.19-2.17L10.32 6.5A2.05 2.05 0 0 1 10 5.4V1M4.1 9h7.8" />
  </>,
);
export const FlaskConicalOffIcon = /* @__PURE__ */ draw(
  "flask-conical-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M5 1h6m-1 0v4.4c0 .39.11.77.32 1.1l1.23 1.93M5 7.58l-3.34 5.25A1.41 1.41 0 0 0 2.85 15H12M4.1 9h2.15" />
  </>,
);
export const FolderIcon = /* @__PURE__ */ pierre("folder", IconFolder, 0, IconFolderFill);
export const FolderClosedIcon = /* @__PURE__ */ pierre("folder-closed", IconFolder);
export const FolderCodeIcon = /* @__PURE__ */ pierre("folder-code", IconFolderCode);
export const FolderGitIcon = /* @__PURE__ */ draw(
  "folder-git",
  <>
    <path d="M13 14.5H3a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h1.5C6 1.5 6.5 3 8.25 3H13a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2Z" />
    <circle cx="5.25" cy="10.75" r="1.375" />
    <circle cx="10.75" cy="6.875" r="1.375" />
    <path d="M5.25 9.375V6m1.375 4.75H8.5a2.25 2.25 0 0 0 2.25-2.25v-.25" />
  </>,
);
export const FolderGit2Icon = /* @__PURE__ */ draw(
  "folder-git2",
  <>
    <path d="M15 6.25V5a2 2 0 0 0-2-2H8.25C6.5 3 6 1.5 4.5 1.5H3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2.5" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <circle cx="13.5" cy="13" r="1.5" />
    <path d="M10 8.5h1.5a2 2 0 0 1 2 2v1M8.5 10v4.5" />
  </>,
);
export const FolderOpenIcon = /* @__PURE__ */ pierre("folder-open", IconFolderOpen);
export const FolderPlusIcon = /* @__PURE__ */ pierre("folder-plus", IconFolderBadgePlus);
export const FolderSearchIcon = /* @__PURE__ */ draw(
  "folder-search",
  <>
    <path d="M15 6.25V5a2 2 0 0 0-2-2H8.25C6.5 3 6 1.5 4.5 1.5H3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2.5M12.25 12.25l2.75 2.75" />
    <circle cx="10" cy="10" r="3.25" />
  </>,
);
export const FolderTree = /* @__PURE__ */ pierre("folder-tree", IconFileTree);
export const FolderXIcon = /* @__PURE__ */ draw(
  "folder-x",
  <>
    <path d="M15 6.25V5a2 2 0 0 0-2-2H8.25C6.5 3 6 1.5 4.5 1.5H3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2.5M8.75 8.5 14.5 14.25M14.5 8.5l-5.75 5.75" />
  </>,
);
export const FoldVerticalIcon = /* @__PURE__ */ pierre("fold-vertical", IconArrowsRowCollapse);
export const GaugeIcon = /* @__PURE__ */ draw(
  "gauge",
  <>
    <path d="M2.45 13.25a7.25 7.25 0 1 1 11.1 0M8 9l4-4.25M3.5 9H4m4-4.5V5" />
    <circle cx="8" cy="9" r="1.55" fill="currentColor" stroke="none" />
  </>,
);
export const GitBranchIcon = /* @__PURE__ */ pierre("git-branch", IconBranch);
export const GitBranchPlusIcon = /* @__PURE__ */ draw(
  "git-branch-plus",
  <>
    <circle cx="3" cy="13" r="2" />
    <circle cx="12.75" cy="3" r="2" />
    <path d="M3 11V1M5 12.5c1.75 0 3-1.5 3-3.375 0-3.25 4.75-1.25 4.75-4.125M12.75 10.25v4.5m-2.25-2.25H15" />
  </>,
);
export const GitCommitIcon = /* @__PURE__ */ pierre("git-commit", IconCommit);
export const GitCommitHorizontalIcon = /* @__PURE__ */ pierre("git-commit-horizontal", IconCommit);
export const GitForkIcon = /* @__PURE__ */ draw(
  "git-fork",
  <>
    <circle cx="3" cy="3" r="2" />
    <circle cx="13" cy="3" r="2" />
    <circle cx="8" cy="13" r="2" />
    <path d="M3 5v.5A2.5 2.5 0 0 0 5.5 8h5A2.5 2.5 0 0 0 13 5.5V5M8 8v3" />
  </>,
);
export const GitMergeIcon = /* @__PURE__ */ pierre("git-merge", IconMerge);
export const GitPullRequestArrowIcon = /* @__PURE__ */ draw(
  "git-pull-request-arrow",
  <>
    <circle cx="3" cy="3" r="2" />
    <circle cx="3" cy="13" r="2" />
    <path d="M3 5v6" />
    <circle cx="13" cy="13" r="2" />
    <path d="M13 11V6.25a3 3 0 0 0-3-3H7.5M9.75 1 7.5 3.25 9.75 5.5" />
  </>,
);
export const GitPullRequestClosedIcon = /* @__PURE__ */ draw(
  "git-pull-request-closed",
  <>
    <circle cx="3" cy="3" r="2" />
    <circle cx="3" cy="13" r="2" />
    <circle cx="13" cy="13" r="2" />
    <path d="M3 5v6m10 0V8m-2.25-6.75 4.5 4.5m0-4.5-4.5 4.5" />
  </>,
);
export const GitPullRequestDraftIcon = /* @__PURE__ */ draw(
  "git-pull-request-draft",
  <>
    <circle cx="3" cy="3" r="2" />
    <circle cx="3" cy="13" r="2" />
    <path d="M3 5v6" />
    <circle cx="13" cy="13" r="2" />
    <circle cx="13" cy="3" r="1" fill="currentColor" stroke="none" />
    <circle cx="13" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </>,
);
export const Globe = /* @__PURE__ */ pierre("globe", IconGlobe);
export const Globe2 = /* @__PURE__ */ pierre("globe2", IconGlobeLines);
export const GripVerticalIcon = /* @__PURE__ */ draw(
  "grip-vertical",
  <>
    <circle cx="5.5" cy="3" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="10.5" cy="3" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="5.5" cy="8" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="10.5" cy="8" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="5.5" cy="13" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="10.5" cy="13" r="1.25" fill="currentColor" stroke="none" />
  </>,
);
export const HammerIcon = /* @__PURE__ */ draw(
  "hammer",
  <>
    <path d="M7.75 6.5 1.46 12.79a1.42 1.42 0 0 0 2 2L9.75 8.5M5.25 1.25h2.6c1.45 0 2.84.58 3.87 1.6l.57.57c.46.46.71 1.08.71 1.73 0 .44.18.86.49 1.17L15 7.83l-2.67 2.67-1.51-1.51c-.31-.31-.73-.49-1.17-.49H9L7.75 7.25v-1.1a5.5 5.5 0 0 0-1.61-3.9Z" />
  </>,
);
export const HardDriveIcon = /* @__PURE__ */ draw(
  "hard-drive",
  <>
    <rect x="1" y="8.25" width="14" height="5.75" rx="2" />
    <path d="m1.125 9.5 2-6A2 2 0 0 1 5 2.125h6A2 2 0 0 1 12.875 3.5l2 6" />
    <circle cx="11.75" cy="11.125" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const HashIcon = /* @__PURE__ */ pierre("hash", IconHash);
export const HeadphonesIcon = /* @__PURE__ */ draw(
  "headphones",
  <>
    <path d="M1.25 11.75V8a6.75 6.75 0 1 1 13.5 0v3.75M1.25 9h2.5c.69 0 1.25.56 1.25 1.25v3.25c0 .69-.56 1.25-1.25 1.25a2.5 2.5 0 0 1-2.5-2.5ZM14.75 9h-2.5c-.69 0-1.25.56-1.25 1.25v3.25c0 .69.56 1.25 1.25 1.25a2.5 2.5 0 0 0 2.5-2.5Z" />
  </>,
);
export const History = /* @__PURE__ */ pierre("history", IconClockArrow);
export const Home = /* @__PURE__ */ pierre("home", IconHome);
export const HourglassIcon = /* @__PURE__ */ draw(
  "hourglass",
  <>
    <path d="M2.5 1h11m-11 14h11M3.5 1v1.5c0 1.22.53 2.38 1.46 3.18L7.65 8l-2.69 2.32A4.2 4.2 0 0 0 3.5 13.5V15m9-14v1.5c0 1.22-.53 2.38-1.46 3.18L8.35 8l2.69 2.32a4.2 4.2 0 0 1 1.46 3.18V15" />
  </>,
);
export const ImageIcon = /* @__PURE__ */ pierre("image", IconImage);
export const InboxIcon = /* @__PURE__ */ pierre("inbox", IconInbox);
export const InfoIcon = /* @__PURE__ */ pierre("info", IconCircleInfo);
export const Keyboard = /* @__PURE__ */ draw(
  "keyboard",
  <>
    <rect x="0.75" y="2.5" width="14.5" height="11" rx="2" />
    <path d="M5 10.75h6" />
    <circle cx="3.5" cy="5.25" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="6.5" cy="5.25" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="9.5" cy="5.25" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="12.5" cy="5.25" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="3.5" cy="8" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="6.5" cy="8" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="9.5" cy="8" r="0.78" fill="currentColor" stroke="none" />
    <circle cx="12.5" cy="8" r="0.78" fill="currentColor" stroke="none" />
  </>,
);
export const KeyRoundIcon = /* @__PURE__ */ pierre("key-round", IconKey);
export const LanguagesIcon = /* @__PURE__ */ draw(
  "languages",
  <>
    <path d="M1 3.25h8.75M5.25.75v2.5m2.75.25C7.58 7.22 4.48 10.06 1.25 11M3.25 6c.57 1.55 1.86 2.97 3.5 3.75m1 5.25 3.28-8.2a.5.5 0 0 1 .94 0l3.28 8.2m-6.3-3h5.1" />
  </>,
);
export const LaptopIcon = /* @__PURE__ */ draw(
  "laptop",
  <>
    <path d="M2.25 11.25v-7.5a1.75 1.75 0 0 1 1.75-1.75h8a1.75 1.75 0 0 1 1.75 1.75v7.5M.75 11.25h14.5v.5A2.25 2.25 0 0 1 13 14H3a2.25 2.25 0 0 1-2.25-2.25Z" />
  </>,
);
export const LayersIcon = /* @__PURE__ */ draw(
  "layers",
  <>
    <path d="M7.1 1.29a2 2 0 0 1 1.8 0l6.01 3.01a.62.62 0 0 1 0 1.1L8.9 8.41a2 2 0 0 1-1.8 0L1.09 5.4a.62.62 0 0 1 0-1.1ZM.95 8l6.15 3.08a2 2 0 0 0 1.8 0L15.05 8M.95 11.2l6.15 3.08a2 2 0 0 0 1.8 0l6.15-3.08" />
  </>,
);
export const LightbulbIcon = /* @__PURE__ */ pierre("lightbulb", IconBulb);
export const LinkIcon = /* @__PURE__ */ pierre("link", IconLink);
export const Link2 = /* @__PURE__ */ pierre("link2", IconLink);
export const Link2OffIcon = /* @__PURE__ */ pierre("link2-off", IconUnlink);
export const ListChecksIcon = /* @__PURE__ */ pierre("list-checks", IconListCheck);
export const ListFilterIcon = /* @__PURE__ */ pierre("list-filter", IconFilter);
export const ListPlusIcon = /* @__PURE__ */ draw(
  "list-plus",
  <>
    <path d="M1 2.5h14M1 8h6M1 13.5h5M12 8.5v6M9 11.5h6" />
  </>,
);
export const ListTodoIcon = /* @__PURE__ */ pierre("list-todo", IconListCheck);
export const ListTreeIcon = /* @__PURE__ */ draw(
  "list-tree",
  <>
    <path d="M1 2h9M2.5 5v6.5a2 2 0 0 0 2 2H6M2.5 5.5a2 2 0 0 0 2 2H6m3 0h6m-6 6h6" />
  </>,
);
export const LoaderCircleIcon = /* @__PURE__ */ pierre("loader-circle", IconLoader);
export const LockIcon = /* @__PURE__ */ pierre("lock", IconLock);
export const LockOpenIcon = /* @__PURE__ */ pierre("lock-open", IconUnlock);
export const LogInIcon = /* @__PURE__ */ pierre("log-in", IconArrowTrayIn);
export const MailIcon = /* @__PURE__ */ pierre("mail", IconEnvelope);
export const MailOpenIcon = /* @__PURE__ */ draw(
  "mail-open",
  <>
    <path d="M.75 7a2 2 0 0 1 .85-1.64l5.25-3.69a2 2 0 0 1 2.3 0l5.25 3.69c.53.37.85.98.85 1.64v5.75a2 2 0 0 1-2 2H2.75a2 2 0 0 1-2-2Zm.25-.75 5.93 3.8a2 2 0 0 0 2.14 0L15 6.25" />
  </>,
);
export const Maximize = /* @__PURE__ */ pierre("maximize", IconArrows);
export const Maximize2Icon = /* @__PURE__ */ pierre("maximize2", IconArrows);
export const MemoryStickIcon = /* @__PURE__ */ draw(
  "memory-stick",
  <>
    <path d="M.75 4.25c0-.97.78-1.75 1.75-1.75h11c.97 0 1.75.78 1.75 1.75v6.5H.75ZM2.5 10.75v2.75m2.75-2.75v2.75M8 10.75v2.75m2.75-2.75v2.75m2.75-2.75v2.75M4.5 5.5v2.25M8 5.5v2.25m3.5-2.25v2.25" />
  </>,
);
export const MessageCircle = /* @__PURE__ */ pierre("message-circle", IconComment);
export const MessageCircleQuestionIcon = /* @__PURE__ */ draw(
  "message-circle-question",
  <>
    <path d="M8 15H1l2.125-2A7 7 0 1 1 8 15Z" />
    <path d="M6.125 5.75C6.125 4.625 7 4.125 8 4.125c1.25 0 1.875.625 1.875 1.625C9.875 7.375 8 7.25 8 8.625" />
    <circle cx="8" cy="11" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const MessageCircleQuestionMarkIcon = /* @__PURE__ */ draw(
  "message-circle-question-mark",
  <>
    <path d="M8 15H1l2.125-2A7 7 0 1 1 8 15Z" />
    <path d="M6.125 5.75C6.125 4.625 7 4.125 8 4.125c1.25 0 1.875.625 1.875 1.625C9.875 7.375 8 7.25 8 8.625" />
    <circle cx="8" cy="11" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const MessageSquareIcon = /* @__PURE__ */ pierre(
  "message-square",
  IconComment,
  0,
  IconCommentFill,
);
export const MessageSquareDashedIcon = /* @__PURE__ */ draw(
  "message-square-dashed",
  <>
    <path d="M1.25 4a3 3 0 0 1 3-3M7 1h2m2.75 0a3 3 0 0 1 3 3m0 2.5v1.75m0 2.5a3 3 0 0 1-3 2.5M9 13.25H6.25L1.25 15V11m0-2.75V6.5" />
  </>,
);
export const MessageSquareOffIcon = /* @__PURE__ */ draw(
  "message-square-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M4.5 1.5h8A2.5 2.5 0 0 1 15 4v6c0 .47-.13.91-.36 1.29M1 4.5V15l4-2.5h4.5" />
  </>,
);
export const MessageSquarePlusIcon = /* @__PURE__ */ pierre("message-square-plus", IconCommentPlus);
export const MessageSquareTextIcon = /* @__PURE__ */ draw(
  "message-square-text",
  <>
    <path d="M1 4a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 15 4v6a2.5 2.5 0 0 1-2.5 2.5H5L1 15Z" />
    <path d="M4.75 5.25h6.5M4.75 8.75h4.5" />
  </>,
);
export const MessageSquareWarningIcon = /* @__PURE__ */ draw(
  "message-square-warning",
  <>
    <path d="M1 4a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 15 4v6a2.5 2.5 0 0 1-2.5 2.5H5L1 15Z" />
    <path d="M8 4.25v3" />
    <circle cx="8" cy="9.875" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const MessagesSquare = /* @__PURE__ */ draw(
  "messages-square",
  <>
    <path d="M1 3.25A2.25 2.25 0 0 1 3.25 1h6A2.25 2.25 0 0 1 11.5 3.25V7a2.25 2.25 0 0 1-2.25 2.25h-5L1 11.5ZM15 5.5v9.625l-3.375-2.25H7A2 2 0 0 1 5.5 12" />
  </>,
);
export const MicIcon = /* @__PURE__ */ pierre("mic", IconMic, 0, IconMicFill);
export const MicOffIcon = /* @__PURE__ */ pierre("mic-off", IconMicSlash);
export const Minimize2Icon = /* @__PURE__ */ pierre("minimize2", IconArrowsContract);
export const Minus = /* @__PURE__ */ pierre("minus", IconMinus);
export const MonitorIcon = /* @__PURE__ */ draw(
  "monitor",
  <>
    <rect x="0.75" y="1.75" width="14.5" height="10" rx="2" />
    <path d="M8 11.75v2.5m-3.25 0h6.5" />
  </>,
);
export const MonitorSmartphoneIcon = /* @__PURE__ */ draw(
  "monitor-smartphone",
  <>
    <path d="M12.75 3.25c0-.97-.78-1.75-1.75-1.75H2.5c-.97 0-1.75.78-1.75 1.75v6c0 .97.78 1.75 1.75 1.75h4.25m-1.5 0v2.75M3 13.75h3.75" />
    <rect x="9.25" y="5.5" width="6" height="9.5" rx="1.5" />
    <path d="M12 12.75h.5" />
  </>,
);
export const MonitorUpIcon = /* @__PURE__ */ draw(
  "monitor-up",
  <>
    <rect x="0.75" y="1.75" width="14.5" height="10" rx="2" />
    <path d="M8 11.75v2.5m-3.25 0h6.5" />
    <path d="M8 9.25v-5m-2.5 2.5L8 4.25l2.5 2.5" />
  </>,
);
export const MoonIcon = /* @__PURE__ */ pierre("moon", IconColorModeDark);
export const MoreHorizontal = /* @__PURE__ */ draw(
  "more-horizontal",
  <>
    <circle cx="2.5" cy="8" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="8" cy="8" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="13.5" cy="8" r="1.375" fill="currentColor" stroke="none" />
  </>,
);
export const MoreVertical = /* @__PURE__ */ draw(
  "more-vertical",
  <>
    <circle cx="8" cy="2.5" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="8" cy="8" r="1.375" fill="currentColor" stroke="none" />
    <circle cx="8" cy="13.5" r="1.375" fill="currentColor" stroke="none" />
  </>,
);
export const MousePointer2 = /* @__PURE__ */ pierre("mouse-pointer2", IconCursor);
export const MousePointerClick = /* @__PURE__ */ pierre("mouse-pointer-click", IconCursor);
export const MoveUpRightIcon = /* @__PURE__ */ pierre("move-up-right", IconArrowUpRight);
export const OctagonAlertIcon = /* @__PURE__ */ draw(
  "octagon-alert",
  <>
    <path d="M5 1h6l4 4v6l-4 4H5l-4-4V5Z" />
    <path d="M8 4.25V8.5" />
    <circle cx="8" cy="11.5" r="1" fill="currentColor" stroke="none" />
  </>,
);
export const OctagonXIcon = /* @__PURE__ */ draw(
  "octagon-x",
  <>
    <path d="M5 1h6l4 4v6l-4 4H5l-4-4V5Z" />
    <path d="M5.5 5.5l5 5m0-5-5 5" />
  </>,
);
export const PackageIcon = /* @__PURE__ */ pierre("package", IconBox);
export const PackagePlusIcon = /* @__PURE__ */ draw(
  "package-plus",
  <>
    <path d="M8 15 1.5 12V4.25L8 1l6.5 3.25v3M1.5 4.25 8 7.5l6.5-3.25M8 7.5V15M5 2.5l6.5 3.25M12.5 9.75v5.5M9.75 12.5h5.5" />
  </>,
);
export const PaintbrushIcon = /* @__PURE__ */ draw(
  "paintbrush",
  <>
    <path d="M5.15 4.9 6.3 3.75a1.8 1.8 0 0 1 2.55 0l.77.77 3.2-3.2a1.33 1.33 0 1 1 1.88 1.88l-3.2 3.2.77.77a1.8 1.8 0 0 1 0 2.55l-1.15 1.15ZM5.6 5.35A7.4 7.4 0 0 1 .85 8.4l5.72 6.64c1.43-.76 3.4-2.76 4.1-4.62M3 10.9l5.78 1.85" />
  </>,
);
export const PaletteIcon = /* @__PURE__ */ draw(
  "palette",
  <>
    <path d="M8 .75a7.25 7.25 0 0 0 0 14.5c1.2 0 1.93-1.31 1.29-2.33l-.37-.6c-.68-1.1.11-2.57 1.42-2.57H12a3.25 3.25 0 0 0 3.25-3.25C15.25 3.41 11.68.75 8 .75Z" />
    <circle cx="4" cy="9" r="1" fill="currentColor" stroke="none" />
    <circle cx="5" cy="5" r="1" fill="currentColor" stroke="none" />
    <circle cx="8.75" cy="3.75" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="6" r="1" fill="currentColor" stroke="none" />
  </>,
);
export const PanelBottomIcon = /* @__PURE__ */ draw(
  "panel-bottom",
  <>
    <path d="M.75 8V3.75a2 2 0 0 1 2-2h10.5a2 2 0 0 1 2 2V8ZM.75 10.5h14.5v1.75a2 2 0 0 1-2 2H2.75a2 2 0 0 1-2-2Z" />
  </>,
);
export const PanelLeftIcon = /* @__PURE__ */ pierre("panel-left", IconSidebarLeft);
export const PanelLeftCloseIcon = /* @__PURE__ */ pierre("panel-left-close", IconArrowBarLeft);
export const PanelRightIcon = /* @__PURE__ */ pierre("panel-right", IconSidebarRight);
export const PanelsTopLeftIcon = /* @__PURE__ */ pierre("panels-top-left", IconSidebarLeft);
export const PaperclipIcon = /* @__PURE__ */ pierre("paperclip", IconPaperclip);
export const PauseIcon = /* @__PURE__ */ draw(
  "pause",
  <>
    <rect x="2.75" y="1.5" width="3.5" height="13" rx="1" />
    <rect x="9.75" y="1.5" width="3.5" height="13" rx="1" />
  </>,
);
export const PencilIcon = /* @__PURE__ */ pierre("pencil", IconPencil);
export const PenLineIcon = /* @__PURE__ */ pierre("pen-line", IconPencil);
export const PictureInPicture2 = /* @__PURE__ */ draw(
  "picture-in-picture2",
  <>
    <rect x="0.75" y="1.75" width="14.5" height="12.5" rx="2" />
    <rect x="7.5" y="7" width="5.25" height="4.75" rx="1" fill="currentColor" stroke="none" />
  </>,
);
export const PilcrowIcon = /* @__PURE__ */ pierre("pilcrow", IconParagraph);
export const PinIcon = /* @__PURE__ */ draw(
  "pin",
  <>
    <path d="M5.25 1h5.5a1.38 1.38 0 0 1 .25 2.74l-.5.09v3.11c0 .57.3 1.09.79 1.38l1.25.74c.59.35.96.99.96 1.68v.26a.75.75 0 0 1-.75.75h-9.5A.75.75 0 0 1 2.5 11v-.26c0-.69.37-1.33.96-1.68l1.25-.74c.49-.29.79-.81.79-1.38V3.83L5 3.74A1.38 1.38 0 0 1 5.25 1ZM8 11.75v3.5" />
  </>,
);
export const PinOffIcon = /* @__PURE__ */ draw(
  "pin-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M5.25 1h5.5a1.38 1.38 0 0 1 .25 2.74l-.5.09v3.11c0 .57.3 1.09.79 1.38l1.25.74M5.15 7.94l-1.69 1.12c-.59.35-.96.99-.96 1.68v.26c0 .41.34.75.75.75h5.5M8 11.75v3.5" />
  </>,
);
export const Play = /* @__PURE__ */ draw(
  "play",
  <>
    <path d="M3 2.55C3 1.48 4.16.82 5.08 1.36l9.14 5.45a1.38 1.38 0 0 1 0 2.38l-9.14 5.45C4.16 15.18 3 14.52 3 13.45Z" />
  </>,
);
export const PlugIcon = /* @__PURE__ */ draw(
  "plug",
  <>
    <path d="M5.5.9V5m5-4.1V5M4 5h8a1 1 0 0 1 1 1v2.25A3.75 3.75 0 0 1 9.25 12h-2.5A3.75 3.75 0 0 1 3 8.25V6a1 1 0 0 1 1-1ZM8 12v3.1" />
  </>,
);
export const Plug2Icon = /* @__PURE__ */ draw(
  "plug2",
  <>
    <path d="M5.5.9V5m5-4.1V5m-8.75 0h12.5M3.25 5v2.25a4.75 4.75 0 1 0 9.5 0V5M8 12v3.1" />
  </>,
);
export const Plus = /* @__PURE__ */ pierre("plus", IconPlus);
export const Power = /* @__PURE__ */ draw(
  "power",
  <>
    <path d="M8 .75v6.5M4.25 3A6.75 6.75 0 1 0 11.75 3" />
  </>,
);
export const PresentationIcon = /* @__PURE__ */ draw(
  "presentation",
  <>
    <path d="M.75 1.75h14.5m-13.25 0V9a1.75 1.75 0 0 0 1.75 1.75h8.5A1.75 1.75 0 0 0 14 9V1.75M8 10.75v2M4.25 15 8 12.75 11.75 15" />
  </>,
);
export const QrCodeIcon = /* @__PURE__ */ draw(
  "qr-code",
  <>
    <rect x="1" y="1" width="5.5" height="5.5" rx="1" />
    <rect x="9.5" y="1" width="5.5" height="5.5" rx="1" />
    <rect x="1" y="9.5" width="5.5" height="5.5" rx="1" />
    <circle cx="3.75" cy="3.75" r="0.85" fill="currentColor" stroke="none" />
    <circle cx="12.25" cy="3.75" r="0.85" fill="currentColor" stroke="none" />
    <circle cx="3.75" cy="12.25" r="0.85" fill="currentColor" stroke="none" />
    <path d="M9.5 9.5h2.75v2.75H15M9.5 12.25V15h2.75" />
    <circle cx="15" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
    <circle cx="15" cy="15" r="0.75" fill="currentColor" stroke="none" />
  </>,
);
export const QuoteIcon = /* @__PURE__ */ pierre("quote", IconBlockquote);
export const RadioTower = /* @__PURE__ */ draw(
  "radio-tower",
  <>
    <path d="M2.75 1.25a7.5 7.5 0 0 0 0 10.5M5 3.5a4.25 4.25 0 0 0 0 6m8.25-8.25a7.5 7.5 0 0 1 0 10.5M11 3.5a4.25 4.25 0 0 1 0 6M5.25 15.25 8 6.5l2.75 8.75" />
    <circle cx="8" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
  </>,
);
export const Redo2Icon = /* @__PURE__ */ draw(
  "redo2",
  <>
    <path d="M10.5 1.75 14.75 6l-4.25 4.25M14.5 6H5a4 4 0 1 0 0 8h3.5" />
  </>,
);
export const RefreshCwIcon = /* @__PURE__ */ pierre("refresh-cw", IconArrowsClockwise);
export const ReplyIcon = /* @__PURE__ */ draw(
  "reply",
  <>
    <path d="M5.75 3 1.25 7.5l4.5 4.5M1.5 7.5h8.25a5 5 0 0 1 5 5V14" />
  </>,
);
export const RotateCcw = /* @__PURE__ */ draw(
  "rotate-ccw",
  <>
    <path d="M1.25 1.75V6H5.5M1.5 6a6.625 6.625 0 1 1 .5 5" />
  </>,
);
export const RotateCwIcon = /* @__PURE__ */ pierre("rotate-cw", IconArrowsClockwise);
export const RouteIcon = /* @__PURE__ */ draw(
  "route",
  <>
    <circle cx="3" cy="13" r="2" />
    <circle cx="13" cy="3" r="2" />
    <path d="M5 13h7.5a2.5 2.5 0 0 0 0-5h-9a2.5 2.5 0 0 1 0-5H11" />
  </>,
);
export const Rows3Icon = /* @__PURE__ */ pierre("rows3", IconDiffStacked);
export const ScaleIcon = /* @__PURE__ */ draw(
  "scale",
  <>
    <path d="M8 1v13.75m-3.75 0h7.5M1.75 4.25c2 0 4.5-.55 6.25-1.5 1.75.95 4.25 1.5 6.25 1.5M3.25 4.25.75 10c.85 1.4 4.15 1.4 5 0ZM12.75 4.25 10.25 10c.85 1.4 4.15 1.4 5 0Z" />
  </>,
);
export const ScanIcon = /* @__PURE__ */ draw(
  "scan",
  <>
    <path d="M5 1H3a2 2 0 0 0-2 2v2m10-4h2a2 2 0 0 1 2 2v2M1 11v2a2 2 0 0 0 2 2h2m6 0h2a2 2 0 0 0 2-2v-2M4 8h8" />
  </>,
);
export const ScrollTextIcon = /* @__PURE__ */ pierre("scroll-text", IconLogs);
export const SearchIcon = /* @__PURE__ */ pierre("search", IconMagnifyingGlass);
export const SendIcon = /* @__PURE__ */ draw(
  "send",
  <>
    <path d="M14.02 1.09a.7.7 0 0 1 .89.89l-4.46 12.54a.74.74 0 0 1-1.38.03L6.75 9.25.94 6.93a.74.74 0 0 1 .03-1.38ZM6.75 9.25l7.8-7.8" />
  </>,
);
export const ServerIcon = /* @__PURE__ */ pierre("server", IconServer);
// The packaged gear has eight teeth, which run together at 16px on a 1x display.
export const SettingsIcon = /* @__PURE__ */ draw(
  "settings",
  <>
    <path d="M6.42 3.15L6.52 1.06L9.48 1.06L9.58 3.15L11.41 4.21L13.28 3.25L14.75 5.81L12.99 6.94L12.99 9.06L14.75 10.19L13.28 12.75L11.41 11.79L9.58 12.85L9.48 14.94L6.52 14.94L6.42 12.85L4.59 11.79L2.72 12.75L1.25 10.19L3.01 9.06L3.01 6.94L1.25 5.81L2.72 3.25L4.59 4.21Z" />
    <circle cx="8" cy="8" r="2.1" />
  </>,
);
export const Settings2Icon = /* @__PURE__ */ pierre("settings2", IconSliders);
export const ShieldIcon = /* @__PURE__ */ pierre("shield", IconShield);
export const ShieldCheckIcon = /* @__PURE__ */ draw(
  "shield-check",
  <>
    <path d="M8 .875 14 3v4.25c0 4.25-2.875 7.125-6 7.875C4.875 14.375 2 11.5 2 7.25V3Z" />
    <path d="m5.125 7.625 2 2 3.875-4" />
  </>,
);
export const ShieldOffIcon = /* @__PURE__ */ draw(
  "shield-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M5.25 1.75 8 .75l6 2.17v4.83c-.1 1.1-.37 2.14-.77 3.05M2 5v2.75c.62 6.39 6 7.5 6 7.5a7.4 7.4 0 0 0 3-1.44" />
  </>,
);
export const ShieldQuestionIcon = /* @__PURE__ */ draw(
  "shield-question",
  <>
    <path d="M8 .875 14 3v4.25c0 4.25-2.875 7.125-6 7.875C4.875 14.375 2 11.5 2 7.25V3Z" />
    <path d="M6.125 5.75C6.125 4.625 7 4.125 8 4.125c1.25 0 1.875.625 1.875 1.625C9.875 7.375 8 7.25 8 8.625" />
    <circle cx="8" cy="11" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const ShuffleIcon = /* @__PURE__ */ draw(
  "shuffle",
  <>
    <path d="M1 3.5h1.75c4.5 0 5.75 9 10.25 9h2m-2.5-2.5 2.5 2.5-2.5 2.5M1 12.5h1.75c1.47 0 2.61-.93 3.65-2.18m3.2-4.64C10.64 4.43 11.78 3.5 13.25 3.5H15M12.5 1 15 3.5 12.5 6" />
  </>,
);
export const SlidersHorizontal = /* @__PURE__ */ pierre("sliders-horizontal", IconSliders);
export const Smartphone = /* @__PURE__ */ draw(
  "smartphone",
  <>
    <rect x="3" y="0.75" width="10" height="14.5" rx="2.25" />
    <path d="M6.75 12.75h2.5" />
  </>,
);
export const SmilePlusIcon = /* @__PURE__ */ draw(
  "smile-plus",
  <>
    <path d="M14.875 7A7 7 0 1 1 9 1.125M5 10a3.5 3.5 0 0 0 6 0M13 1v4m-2-2h4" />
    <circle cx="5.5" cy="6.75" r="0.875" fill="currentColor" stroke="none" />
    <circle cx="10.5" cy="6.75" r="0.875" fill="currentColor" stroke="none" />
  </>,
);
export const Square = /* @__PURE__ */ draw(
  "square",
  <>
    <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.25" />
  </>,
);
export const SquareArrowDownLeftIcon = /* @__PURE__ */ draw(
  "square-arrow-down-left",
  <>
    <rect x="1" y="1" width="14" height="14" rx="2.5" />
    <path d="M11.25 4.75 4.75 11.25m0-4.5v4.5h4.5" />
  </>,
);
export const SquareArrowOutUpRightIcon = /* @__PURE__ */ draw(
  "square-arrow-out-up-right",
  <>
    <path d="M7.25 2H3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.75M9.75 1H15v5.25M15 1 7.5 8.5" />
  </>,
);
export const SquareDashedIcon = /* @__PURE__ */ pierre("square-dashed", IconSquircleDash);
export const SquareMenuIcon = /* @__PURE__ */ pierre("square-menu", IconMenu);
export const SquarePenIcon = /* @__PURE__ */ pierre("square-pen", IconSquirclePencil);
export const SquareSplitHorizontal = /* @__PURE__ */ draw(
  "square-split-horizontal",
  <>
    <rect x="1" y="1.5" width="14" height="13" rx="2" />
    <path d="M8 1.5v13" />
  </>,
);
export const SquareSplitVertical = /* @__PURE__ */ draw(
  "square-split-vertical",
  <>
    <rect x="1" y="1.5" width="14" height="13" rx="2" />
    <path d="M1 8h14" />
  </>,
);
export const StarIcon = /* @__PURE__ */ pierre("star", IconStar, 0, IconStarFill);
export const SunIcon = /* @__PURE__ */ pierre("sun", IconColorModeLight);
export const Table2Icon = /* @__PURE__ */ pierre("table2", IconFileSpreadsheet);
export const TagIcon = /* @__PURE__ */ pierre("tag", IconTag);
export const TargetIcon = /* @__PURE__ */ draw(
  "target",
  <>
    <circle cx="8" cy="8" r="7.25" />
    <circle cx="8" cy="8" r="4" />
    <circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" />
  </>,
);
export const TerminalIcon = /* @__PURE__ */ pierre("terminal", IconSquircleTerminal);
export const TerminalSquare = /* @__PURE__ */ pierre("terminal-square", IconSquircleTerminal);
export const TextIcon = /* @__PURE__ */ draw(
  "text",
  <>
    <path d="M1 2.5h14M1 6.25h10M1 10h14M1 13.75h8" />
  </>,
);
export const TextSearchIcon = /* @__PURE__ */ draw(
  "text-search",
  <>
    <path d="M1 2h14M1 6h5M1 10h3M1 14h5" />
    <circle cx="10" cy="10" r="3.125" />
    <path d="m12.25 12.25 2.875 2.875" />
  </>,
);
export const TextWrapIcon = /* @__PURE__ */ pierre("text-wrap", IconWordWrap);
export const TicketIcon = /* @__PURE__ */ draw(
  "ticket",
  <>
    <path d="M.75 5.75V4c0-.97.78-1.75 1.75-1.75h11c.97 0 1.75.78 1.75 1.75v1.75a2.25 2.25 0 0 0 0 4.5V12c0 .97-.78 1.75-1.75 1.75h-11c-.97 0-1.75-.78-1.75-1.75v-1.75a2.25 2.25 0 0 0 0-4.5ZM10 2.5v2m0 2.75v1.5m0 2.75v2" />
  </>,
);
export const TimerIcon = /* @__PURE__ */ draw(
  "timer",
  <>
    <circle cx="8" cy="9.25" r="5.875" />
    <path d="M6 1h4M8 1v2.25m4.375 1.875L14 3.5M8 9.25l2.25-2.5" />
  </>,
);
export const Trash2 = /* @__PURE__ */ pierre("trash2", IconTrash);
export const TrendingDownIcon = /* @__PURE__ */ draw(
  "trending-down",
  <>
    <path d="M1 4.25 5.25 8.5l3.5-3.5L15 11.25m-5 0h5v-5" />
  </>,
);
export const TrendingUpIcon = /* @__PURE__ */ pierre("trending-up", IconLineGraph);
export const TriangleAlertIcon = /* @__PURE__ */ pierre("triangle-alert", IconTriangleBang);
export const Type = /* @__PURE__ */ pierre("type", IconType);
export const Undo2Icon = /* @__PURE__ */ draw(
  "undo2",
  <>
    <path d="M5.5 1.75 1.25 6l4.25 4.25M1.5 6H11a4 4 0 1 1 0 8H7.5" />
  </>,
);
export const UnfoldVerticalIcon = /* @__PURE__ */ pierre("unfold-vertical", IconArrowsRowExpand);
export const UngroupIcon = /* @__PURE__ */ draw(
  "ungroup",
  <>
    <rect x="1.5" y="1.5" width="8" height="5.25" rx="1.25" />
    <rect x="6.5" y="9.25" width="8" height="5.25" rx="1.25" />
  </>,
);
export const Unlink2 = /* @__PURE__ */ pierre("unlink2", IconUnlink);
export const UnplugIcon = /* @__PURE__ */ pierre("unplug", IconUnlink);
export const UploadIcon = /* @__PURE__ */ draw(
  "upload",
  <>
    <path d="M1 9v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M8 11V1m-4 4 4-4 4 4" />
  </>,
);
export const UserIcon = /* @__PURE__ */ pierre("user", IconPerson);
export const UserCheckIcon = /* @__PURE__ */ draw(
  "user-check",
  <>
    <circle cx="5.75" cy="4.125" r="3" />
    <path d="M5.75 8.875C3.25 8.875 1 10.625 1 12.625c0 1.75 1.625 2.125 4.75 2.125s4.75-.375 4.75-2.125c0-2-2.25-3.75-4.75-3.75Z" />
    <path d="M10.75 7.25 12.25 8.75 15.25 5.5" />
  </>,
);
export const UserLockIcon = /* @__PURE__ */ draw(
  "user-lock",
  <>
    <circle cx="5.75" cy="4.125" r="3" />
    <path d="M8 9.38a5.64 5.64 0 0 0-2.25-.5C3.25 8.88 1 10.62 1 12.62c0 1.75 1.62 2.13 4.75 2.13h1.5M11 9.75V8.5a1.625 1.625 0 0 1 3.25 0v1.25" />
    <rect x="10" y="9.75" width="5.25" height="5.25" rx="1.25" />
  </>,
);
export const UserPlusIcon = /* @__PURE__ */ draw(
  "user-plus",
  <>
    <circle cx="5.75" cy="4.125" r="3" />
    <path d="M5.75 8.875C3.25 8.875 1 10.625 1 12.625c0 1.75 1.625 2.125 4.75 2.125s4.75-.375 4.75-2.125c0-2-2.25-3.75-4.75-3.75Z" />
    <path d="M10.75 6.5h4.5M13 4.25v4.5" />
  </>,
);
export const UserRoundIcon = /* @__PURE__ */ pierre("user-round", IconPerson);
export const UserRoundXIcon = /* @__PURE__ */ draw(
  "user-round-x",
  <>
    <circle cx="5.75" cy="4.125" r="3" />
    <path d="M5.75 8.875C3.25 8.875 1 10.625 1 12.625c0 1.75 1.625 2.125 4.75 2.125s4.75-.375 4.75-2.125c0-2-2.25-3.75-4.75-3.75Z" />
    <path d="m11.25 5 4 4m0-4-4 4" />
  </>,
);
export const UsersIcon = /* @__PURE__ */ draw(
  "users",
  <>
    <circle cx="5.75" cy="4.125" r="3" />
    <path d="M5.75 8.875C3.25 8.875 1 10.625 1 12.625c0 1.75 1.625 2.125 4.75 2.125s4.75-.375 4.75-2.125c0-2-2.25-3.75-4.75-3.75Z" />
    <path d="M10.75 1.375a3 3 0 0 1 0 5.75m1.25 2c2 .75 3 2 3 3.5 0 1.25-.875 1.75-2.25 1.875" />
  </>,
);
export const Volume2Icon = /* @__PURE__ */ draw(
  "volume2",
  <>
    <path d="M.75 6.25c0-.55.45-1 1-1h1.67c.38 0 .74-.14 1.02-.4l2.8-2.59c.48-.44 1.26-.1 1.26.55v10.38c0 .65-.78.99-1.26.55l-2.8-2.59a1.5 1.5 0 0 0-1.02-.4H1.75c-.55 0-1-.45-1-1Z" />
    <path d="M11 5.25a4.25 4.25 0 0 1 0 5.5m2-7.5a7.1 7.1 0 0 1 0 9.5" />
  </>,
);
export const VolumeOffIcon = /* @__PURE__ */ draw(
  "volume-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M6.35 3.14l.89-.88c.48-.44 1.26-.1 1.26.55v2.44M3 5.25H1.75a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1.67c.38 0 .74.14 1.02.4l2.8 2.59c.48.44 1.26.1 1.26-.55v-2M11 5.25A4.25 4.25 0 0 1 12 8m1-4.75a7.1 7.1 0 0 1 1.35 7.82" />
  </>,
);
export const VolumeXIcon = /* @__PURE__ */ draw(
  "volume-x",
  <>
    <path d="M.75 6.25c0-.55.45-1 1-1h1.67c.38 0 .74-.14 1.02-.4l2.8-2.59c.48-.44 1.26-.1 1.26.55v10.38c0 .65-.78.99-1.26.55l-2.8-2.59a1.5 1.5 0 0 0-1.02-.4H1.75c-.55 0-1-.45-1-1Z" />
    <path d="m11.25 6 4 4m0-4-4 4" />
  </>,
);
export const WifiOffIcon = /* @__PURE__ */ draw(
  "wifi-off",
  <>
    <path d="M1.5 1.5l13 13" />
    <path d="M6.25 3.25a11.5 11.5 0 0 1 9 2.5M.75 5.75a12 12 0 0 1 1.88-1.27M3.25 8.75a7.2 7.2 0 0 1 2.21-1.31M10 7.25a7.2 7.2 0 0 1 2.75 1.5M5.75 11.5a3.4 3.4 0 0 1 2.75-.82" />
    <circle cx="8" cy="14" r="1" fill="currentColor" stroke="none" />
  </>,
);
export const WorkflowIcon = /* @__PURE__ */ draw(
  "workflow",
  <>
    <rect x="1" y="1" width="6" height="6" rx="1.5" />
    <rect x="9" y="9" width="6" height="6" rx="1.5" />
    <path d="M4 7v3c0 1.1.9 2 2 2h3" />
  </>,
);
export const WrapTextIcon = /* @__PURE__ */ pierre("wrap-text", IconWordWrap);
export const WrenchIcon = /* @__PURE__ */ draw(
  "wrench",
  <>
    <path d="M14.94 3.96a4.75 4.75 0 0 1-5.87 6.07l-4.61 4.61a2.19 2.19 0 0 1-3.1-3.1l4.61-4.61a4.75 4.75 0 0 1 6.07-5.87L9.02 4.08l.48 2.42 2.42.48Z" />
  </>,
);
export const X = /* @__PURE__ */ pierre("x", IconX);
export const XCircleIcon = /* @__PURE__ */ pierre("xcircle", IconCircleX);
export const ZapIcon = /* @__PURE__ */ pierre("zap", IconBolt, 0, IconBoltFill);
export {
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
  ArrowUpRight as ArrowUpRightIcon,
  Bot as BotIcon,
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  CircleAlert as CircleAlertIcon,
  ExternalLink as ExternalLinkIcon,
  FileDiff as FileDiffIcon,
  FolderTree as FolderTreeIcon,
  Globe as GlobeIcon,
  History as HistoryIcon,
  Keyboard as KeyboardIcon,
  Link2 as Link2Icon,
  Maximize as MaximizeIcon,
  MessageCircle as MessageCircleIcon,
  MessagesSquare as MessagesSquareIcon,
  Minus as MinusIcon,
  MoreHorizontal as MoreHorizontalIcon,
  MousePointer2 as MousePointer2Icon,
  MousePointerClick as MousePointerClickIcon,
  Play as PlayIcon,
  Plus as PlusIcon,
  RotateCcw as RotateCcwIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  Smartphone as SmartphoneIcon,
  Square as SquareIcon,
  Trash2 as Trash2Icon,
  Type as TypeIcon,
  Unlink2 as Unlink2Icon,
  X as XIcon,
};
