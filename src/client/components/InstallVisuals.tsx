import { APP_SHORT_NAME } from "@/lib/app-info";
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  Compass,
  Copy,
  Ellipsis,
  EllipsisVertical,
  Glasses,
  Menu,
  PlusSquare,
  RotateCw,
  Search,
  Star,
} from "lucide-react";
import styles from "./InstallGuide.module.css";

export type InstallVisualScene =
  | "inapp-open-browser"
  | "ios27-menu-share"
  | "ios26-more-share"
  | "ios26-viewmore-add"
  | "ios26-webapp-add"
  | "ios18-share-bar"
  | "ios18-add-sheet"
  | "ios18-confirm-add"
  | "android-chrome-menu"
  | "android-confirm-install";

/**
 * Authentic Apple iOS Share symbol: square tray with upward arrow.
 */
export function AppleShareIcon({
  size = 18,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.1}
      viewBox="0 0 24 24"
      width={size}
    >
      <path d="M12 3v12" />
      <path d="m8 7 4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

/**
 * Overlapping tabs icon matching Safari's bottom-right Tabs button.
 */
function SafariTabsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.9}
      viewBox="0 0 24 24"
      width={size}
    >
      <rect height="11" rx="2.5" width="11" x="4" y="4" />
      <path d="M15 9h2.5A2.5 2.5 0 0 1 20 11.5v6A2.5 2.5 0 0 1 17.5 20h-6A2.5 2.5 0 0 1 9 17.5V15" />
    </svg>
  );
}

export function InstallStepVisual({
  scene,
  browserLabel,
  targetBrowser = "Safari",
}: {
  scene: InstallVisualScene;
  browserLabel?: string;
  targetBrowser?: "Safari" | "Chrome";
}) {
  return (
    <div
      aria-hidden="true"
      className={`${styles.visualStage} mt-3 px-3.5 py-3 select-none overflow-hidden`}
    >
      {scene === "inapp-open-browser" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-white/90 px-3 py-1.5 text-xs shadow-xs">
            <span className="font-semibold text-slate-400">✕</span>
            <span className="truncate font-semibold text-slate-700">
              {browserLabel || "Zalo"} • pinball.aiths.cloud
            </span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-6 w-6 items-center justify-center rounded-full`}
            >
              <Ellipsis size={14} />
            </span>
          </div>
          <div className="ml-auto flex max-w-[220px] items-center justify-between rounded-xl border border-blue-500/25 bg-blue-50/90 px-3 py-2 text-xs font-bold text-[#007aff] shadow-xs">
            <span>Mở bằng {targetBrowser}</span>
            <Compass size={15} />
          </div>
        </div>
      ) : null}

      {/* REAL iOS 27 Safari layout:
          Bottom bar: (<)  ( [≡] pinball.aiths.cloud [↻] )  ([❏])
          Menu popup above [≡]: icons on LEFT, text on RIGHT, "Chia sẻ" at top */}
      {scene === "ios27-menu-share" ? (
        <div className="space-y-2.5">
          {/* Vertical Liquid Glass menu anchored near left side of address pill */}
          <div className={`${styles.safariPopover} ml-8 max-w-[218px] p-1.5`}>
            <div className="flex items-center gap-2.5 rounded-lg bg-[#007aff] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs">
              <AppleShareIcon size={14} />
              <span>Chia sẻ</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 px-2.5 py-1 text-[11px] font-medium text-slate-500">
              <Bookmark size={13} />
              <span>Thêm vào Dấu trang</span>
            </div>
            <div className="flex items-center gap-2.5 px-2.5 py-1 text-[11px] font-medium text-slate-400">
              <Search size={13} />
              <span>Tìm trên trang</span>
            </div>
          </div>

          {/* Authentic iOS 27 Safari bottom bar */}
          <div className="flex items-center gap-2">
            <span
              className={`${styles.safariGlassPill} inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-700`}
            >
              <ChevronLeft size={17} />
            </span>

            <div
              className={`${styles.safariGlassPill} flex h-10 flex-1 min-w-0 items-center justify-between gap-1.5 px-1.5`}
            >
              <span
                className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full`}
              >
                <Menu size={14} />
              </span>
              <span className="truncate text-xs font-semibold text-slate-800">
                pinball.aiths.cloud
              </span>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-slate-600">
                <RotateCw size={13} />
              </span>
            </div>

            <span
              className={`${styles.safariGlassPill} inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-700`}
            >
              <SafariTabsIcon size={16} />
            </span>
          </div>
        </div>
      ) : null}

      {/* REAL iOS 26 Compact Safari layout:
          Bottom bar: (<)  ( pinball.aiths.cloud )  ([•••])
          Menu popup above [•••]: icons on LEFT, text on RIGHT, "Chia sẻ" at top */}
      {scene === "ios26-more-share" ? (
        <div className="space-y-2.5">
          <div className={`${styles.safariPopover} ml-auto max-w-[210px] p-1.5`}>
            <div className="flex items-center gap-2.5 rounded-lg bg-[#007aff] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs">
              <AppleShareIcon size={14} />
              <span>Chia sẻ</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 px-2.5 py-1 text-[11px] font-medium text-slate-500">
              <Bookmark size={13} />
              <span>Thêm vào Dấu trang</span>
            </div>
            <div className="flex items-center gap-2.5 px-2.5 py-1 text-[11px] font-medium text-slate-400">
              <SafariTabsIcon size={13} />
              <span>Tất cả tab</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`${styles.safariGlassPill} inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-700`}
            >
              <ChevronLeft size={17} />
            </span>
            <div
              className={`${styles.safariGlassPill} flex h-10 flex-1 min-w-0 items-center justify-center px-3 text-xs font-semibold text-slate-800 truncate`}
            >
              pinball.aiths.cloud
            </div>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full`}
            >
              <Ellipsis size={17} />
            </span>
          </div>
        </div>
      ) : null}

      {/* REAL iOS 26 & 27 Share Sheet:
          Top: 4 circular action buttons with (⌄) Xem thêm at FAR RIGHT
          Bottom: expanded rounded list with icons on LEFT, "Thêm vào Màn hình chính" highlighted */}
      {scene === "ios26-viewmore-add" ? (
        <div className="space-y-2.5">
          {/* 4-circle action row matching real iOS 26/27 Share Sheet */}
          <div className={`${styles.safariPopover} px-2 py-2.5`}>
            <div className="grid grid-cols-4 gap-1 text-center">
              <div className="flex flex-col items-center gap-1">
                <span className={styles.shareCircleBtn}>
                  <Copy size={15} />
                </span>
                <span className="text-[10.5px] font-medium leading-tight text-slate-600">
                  Sao chép
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className={styles.shareCircleBtn}>
                  <Bookmark size={15} />
                </span>
                <span className="text-[10.5px] font-medium leading-tight text-slate-600">
                  Dấu trang
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className={styles.shareCircleBtn}>
                  <Glasses size={15} />
                </span>
                <span className="text-[10.5px] font-medium leading-tight text-slate-600">
                  Đọc sau
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span
                  className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-[38px] w-[38px] items-center justify-center rounded-full`}
                >
                  <ChevronDown size={18} />
                </span>
                <span className="text-[10.5px] font-bold leading-tight text-[#007aff]">
                  Xem thêm
                </span>
              </div>
            </div>
          </div>

          {/* Expanded action group with icons on the LEFT */}
          <div className={`${styles.safariPopover} divide-y divide-slate-200/70 overflow-hidden`}>
            <div className="flex items-center gap-2.5 px-3 py-1.5 text-[11px] font-medium text-slate-400">
              <Star size={14} />
              <span>Thêm vào Mục ưa thích</span>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-1.5 text-[11px] font-medium text-slate-400">
              <Search size={14} />
              <span>Tìm trên trang</span>
            </div>
            <div className="flex items-center gap-2.5 bg-[#007aff]/10 px-3 py-2 text-xs font-bold text-[#007aff]">
              <span className={`${styles.targetPill} inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md`}>
                <PlusSquare size={14} />
              </span>
              <span>Thêm vào Màn hình chính</span>
            </div>
          </div>
        </div>
      ) : null}

      {scene === "ios26-webapp-add" ? (
        <div className={`${styles.safariPopover} space-y-2 p-2.5`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-400">Hủy</span>
            <span className="font-bold text-slate-800">{APP_SHORT_NAME}</span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} rounded-full px-2.5 py-0.5 text-xs font-bold`}
            >
              Thêm
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50/80 px-2.5 py-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-800">
                Mở dưới dạng ứng dụng web
              </div>
              <div className="text-[11px] font-medium text-emerald-700">
                Giữ BẬT để mở toàn màn hình
              </div>
            </div>
            <div className="flex h-6 w-11 shrink-0 items-center justify-end rounded-full bg-[#34c759] p-0.5 shadow-inner">
              <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
            </div>
          </div>
        </div>
      ) : null}

      {/* REAL iOS 18 Safari bottom toolbar: <  >  [□↑]  📖  ❏ */}
      {scene === "ios18-share-bar" ? (
        <div className="space-y-2">
          <div className="rounded-xl border border-slate-900/10 bg-white/90 px-3 py-1.5 text-center text-xs font-semibold text-slate-700 shadow-xs">
            pinball.aiths.cloud
          </div>
          <div className="flex items-center justify-around rounded-xl border border-slate-900/8 bg-white/75 px-2 py-1 text-slate-500">
            <span className="text-sm font-medium">‹</span>
            <span className="text-sm font-medium opacity-35">›</span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-8 w-8 items-center justify-center rounded-full`}
            >
              <AppleShareIcon size={16} />
            </span>
            <BookOpen size={15} />
            <SafariTabsIcon size={15} />
          </div>
        </div>
      ) : null}

      {/* REAL iOS 18 Share Sheet: text on LEFT, icon on RIGHT */}
      {scene === "ios18-add-sheet" ? (
        <div className={`${styles.safariPopover} divide-y divide-slate-200/70 overflow-hidden`}>
          <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-400">
            <span>Sao chép</span>
            <Copy size={14} />
          </div>
          <div className="flex items-center justify-between bg-[#007aff]/10 px-3 py-2.5 text-xs font-bold text-[#007aff]">
            <span>Thêm vào Màn hình chính</span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-7 w-7 items-center justify-center rounded-lg`}
            >
              <PlusSquare size={15} />
            </span>
          </div>
        </div>
      ) : null}

      {scene === "ios18-confirm-add" ? (
        <div className={`${styles.safariPopover} space-y-2 p-2.5`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-400">Hủy</span>
            <span className="font-bold text-slate-800">Thêm vào MH chính</span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} rounded-full px-2.5 py-0.5 text-xs font-bold`}
            >
              Thêm
            </span>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50/90 px-2.5 py-2">
            <img
              alt=""
              className="h-8 w-8 rounded-lg border border-slate-200 shadow-xs"
              height={32}
              src="/icons/icon-192.png"
              width={32}
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-800">{APP_SHORT_NAME}</div>
              <div className="text-[11px] text-slate-500">Mở trực tiếp từ Màn hình chính</div>
            </div>
          </div>
        </div>
      ) : null}

      {scene === "android-chrome-menu" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-white/90 px-3 py-1.5 text-xs shadow-xs">
            <span className="truncate font-semibold text-slate-700">
              Chrome • pinball.aiths.cloud
            </span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-6 w-6 items-center justify-center rounded-full`}
            >
              <EllipsisVertical size={14} />
            </span>
          </div>
          <div className="ml-auto flex max-w-[225px] items-center justify-between rounded-xl border border-blue-500/25 bg-blue-50/90 px-3 py-2 text-xs font-bold text-[#007aff]">
            <span>Cài đặt ứng dụng</span>
            <PlusSquare size={15} />
          </div>
        </div>
      ) : null}

      {scene === "android-confirm-install" ? (
        <div className={`${styles.safariPopover} flex items-center justify-between gap-2.5 p-2.5`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              alt=""
              className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 shadow-xs"
              height={36}
              src="/icons/icon-192.png"
              width={36}
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-800">{APP_SHORT_NAME}</div>
              <div className="text-[11px] text-slate-500">Thêm biểu tượng ra màn hình</div>
            </div>
          </div>
          <span
            className={`${styles.targetPill} ${styles.targetPulse} shrink-0 rounded-full px-3 py-1.5 text-xs font-bold`}
          >
            Cài đặt
          </span>
        </div>
      ) : null}
    </div>
  );
}
