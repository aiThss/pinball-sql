import { APP_SHORT_NAME } from "@/lib/app-info";
import { ChevronDown, ChevronLeft, Compass, Ellipsis, EllipsisVertical, PlusSquare } from "lucide-react";
import styles from "./InstallGuide.module.css";

export type InstallVisualScene =
  | "inapp-open-browser"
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
              {browserLabel || "Zalo"} • pinball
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

      {scene === "ios26-more-share" ? (
        <div className="space-y-2.5">
          {/* Popover showing Share inside ••• menu */}
          <div className={`${styles.safariPopover} ml-auto max-w-[196px] p-1.5`}>
            <div className="flex items-center justify-between rounded-lg bg-[#007aff] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs">
              <span>Chia sẻ</span>
              <AppleShareIcon size={14} />
            </div>
            <div className="mt-0.5 flex items-center justify-between px-2.5 py-1 text-[11px] font-medium text-slate-400">
              <span>Thêm dấu trang</span>
              <span>☆</span>
            </div>
          </div>

          {/* iOS 26/27 Liquid Glass Compact floating bottom bar */}
          <div className="flex items-center gap-2">
            <span
              className={`${styles.safariGlassPill} inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-500`}
            >
              <ChevronLeft size={16} />
            </span>
            <div
              className={`${styles.safariGlassPill} flex h-9 flex-1 items-center justify-center px-3 text-xs font-semibold text-slate-700 truncate`}
            >
              Safari • pinball
            </div>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full`}
            >
              <Ellipsis size={17} />
            </span>
          </div>
        </div>
      ) : null}

      {scene === "ios26-viewmore-add" ? (
        <div className={`${styles.safariPopover} divide-y divide-slate-200/70 overflow-hidden`}>
          <div className="flex items-center justify-between bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-500">
            <span>Xem thêm (View More)</span>
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200/80 text-slate-600">
              <ChevronDown size={13} />
            </span>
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

      {scene === "ios18-share-bar" ? (
        <div className="space-y-2">
          <div className="rounded-xl border border-slate-900/10 bg-white/90 px-3 py-1.5 text-center text-xs font-semibold text-slate-700 shadow-xs">
            Safari • pinball
          </div>
          <div className="flex items-center justify-around rounded-xl border border-slate-900/8 bg-white/75 px-2 py-1 text-slate-400">
            <span className="text-sm font-medium">‹</span>
            <span className="text-sm font-medium opacity-40">›</span>
            <span
              className={`${styles.targetPill} ${styles.targetPulse} inline-flex h-8 w-8 items-center justify-center rounded-full`}
            >
              <AppleShareIcon size={16} />
            </span>
            <span className="text-xs">☆</span>
            <span className="text-xs">❏</span>
          </div>
        </div>
      ) : null}

      {scene === "ios18-add-sheet" ? (
        <div className={`${styles.safariPopover} divide-y divide-slate-200/70 overflow-hidden`}>
          <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-400">
            <span>Sao chép</span>
            <span>⧉</span>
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
            <span className="truncate font-semibold text-slate-700">Chrome • pinball</span>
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
