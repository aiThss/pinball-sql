"use client";

import { useEffect, useState } from "react";
import { AppLink, useAppPathname } from "../lib/router";
import { Download, Ellipsis, Menu, X } from "lucide-react";
import { APP_SHORT_NAME } from "@/lib/app-info";
import {
  getInAppBrowserLabel,
  getInstallEnvironment,
  type InAppBrowserKind,
} from "../lib/install-env";
import { AppleShareIcon } from "./InstallVisuals";
import styles from "./InstallGuide.module.css";

type NudgeKind = "inapp" | "ios-safari-27" | "ios-safari-26" | "ios-safari-18" | "android-chrome";

const dismissSessionKey = "pinball_install_nudge_dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function wasDismissedThisSession() {
  try {
    return window.sessionStorage.getItem(dismissSessionKey) === "true";
  } catch {
    return false;
  }
}

function resolveNudgeState(): {
  kind: NudgeKind | null;
  inAppBrowser: InAppBrowserKind;
  isAndroid: boolean;
} {
  const env = getInstallEnvironment();

  if (env.isStandalone) {
    return { kind: null, inAppBrowser: null, isAndroid: env.isAndroid };
  }

  if (env.inAppBrowser) {
    return { kind: "inapp", inAppBrowser: env.inAppBrowser, isAndroid: env.isAndroid };
  }

  if (env.isIOSSafari) {
    if (env.iosMajorVersion !== null && env.iosMajorVersion < 26) {
      return { kind: "ios-safari-18", inAppBrowser: null, isAndroid: false };
    }
    if (env.iosMajorVersion === 26) {
      return { kind: "ios-safari-26", inAppBrowser: null, isAndroid: false };
    }
    return { kind: "ios-safari-27", inAppBrowser: null, isAndroid: false };
  }

  if (env.isAndroidChrome) {
    return { kind: "android-chrome", inAppBrowser: null, isAndroid: true };
  }

  return { kind: null, inAppBrowser: null, isAndroid: env.isAndroid };
}

export default function InstallNudge() {
  const pathname = useAppPathname();
  const [nudgeInfo] = useState(() => resolveNudgeState());
  const [dismissed, setDismissed] = useState(() =>
    nudgeInfo.kind !== "inapp" ? wasDismissedThisSession() : false
  );
  const [canNativePrompt, setCanNativePrompt] = useState(() =>
    typeof window !== "undefined" ? Boolean(window.__pwaInstallPrompt) : false
  );

  useEffect(() => {
    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      window.__pwaInstallPrompt = e as BeforeInstallPromptEvent;
      setCanNativePrompt(true);
    }

    function handleAppInstalled() {
      window.__pwaInstallPrompt = undefined;
      setCanNativePrompt(false);
      setDismissed(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  function dismiss() {
    if (nudgeInfo.kind !== "inapp") {
      try {
        window.sessionStorage.setItem(dismissSessionKey, "true");
      } catch {
        // Some in-app browsers block storage; closing for this render is still useful.
      }
    }
    setDismissed(true);
  }

  async function triggerNativeInstall() {
    const prompt = window.__pwaInstallPrompt;
    if (!prompt) {
      dismiss();
      return;
    }

    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") {
      window.__pwaInstallPrompt = undefined;
      setCanNativePrompt(false);
    }
    dismiss();
  }

  if (!nudgeInfo.kind || dismissed || pathname === "/install") {
    return null;
  }

  const { kind, inAppBrowser, isAndroid } = nudgeInfo;
  const isInApp = kind === "inapp";
  const isAndroidChrome = kind === "android-chrome";
  const isIOS27 = kind === "ios-safari-27";
  const isIOS26 = kind === "ios-safari-26";
  const inAppName = inAppBrowser ? getInAppBrowserLabel(inAppBrowser) : "trình duyệt trong app";

  const description = isInApp
    ? `Đang mở trong ${inAppName}. Bấm dấu ••• ở góc phải trên cùng rồi chọn Mở bằng ${
        isAndroid ? "Chrome" : "Safari"
      } để cài app chuẩn.`
    : isAndroidChrome
      ? canNativePrompt
        ? "Bấm nút bên dưới để cài app ra màn hình chính ngay trong 1 chạm."
        : 'Bấm dấu ⋮ ở góc phải trên cùng rồi chọn "Cài đặt ứng dụng".'
      : isIOS27
        ? "Trên Safari, bấm ≡ bên trái trong thanh địa chỉ → Chia sẻ → Xem thêm → Thêm vào Màn hình chính."
        : isIOS26
          ? "Trên Safari, bấm ••• góc phải dưới → Chia sẻ → Xem thêm → Thêm vào Màn hình chính."
          : "Trên Safari, bấm Chia sẻ (□↑) rồi chọn Thêm vào Màn hình chính.";

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] sm:px-4">
      <section
        aria-label="Hướng dẫn cài app"
        className={`${styles.nudgeCard} mx-auto max-w-md p-4`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`${styles.nudgeIconBadge} ${isInApp ? styles.nudgeIconBadgeAmber : ""}`}
          >
            {isInApp || isIOS26 ? (
              <Ellipsis aria-hidden="true" size={20} />
            ) : isIOS27 ? (
              <Menu aria-hidden="true" size={20} />
            ) : isAndroidChrome ? (
              <Download aria-hidden="true" size={20} />
            ) : (
              <AppleShareIcon size={20} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-extrabold text-[#1d1d1f]">
              Cài {APP_SHORT_NAME} lên màn hình chính
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#4b5563]">{description}</p>
          </div>
          <button
            aria-label="Đóng hướng dẫn cài app"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6e737c] transition hover:bg-slate-900/6 cursor-pointer"
            onClick={dismiss}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        {isInApp ? (
          <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2">
            <AppLink className={styles.primaryCta} href="/install" onClick={dismiss}>
              Xem hướng dẫn
            </AppLink>
            <button
              className={`${styles.secondaryCta} cursor-pointer`}
              onClick={dismiss}
              type="button"
            >
              Đã hiểu
            </button>
          </div>
        ) : isAndroidChrome ? (
          <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2">
            {canNativePrompt ? (
              <button
                className={`${styles.primaryCta} cursor-pointer`}
                onClick={() => void triggerNativeInstall()}
                type="button"
              >
                <Download aria-hidden="true" size={16} />
                Cài đặt ngay
              </button>
            ) : (
              <AppLink className={styles.primaryCta} href="/install" onClick={dismiss}>
                <Download aria-hidden="true" size={16} />
                Xem hướng dẫn
              </AppLink>
            )}
            <button
              className={`${styles.secondaryCta} cursor-pointer`}
              onClick={dismiss}
              type="button"
            >
              Để sau
            </button>
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2">
            <AppLink className={styles.primaryCta} href="/install" onClick={dismiss}>
              <Download aria-hidden="true" size={16} />
              Xem hướng dẫn
            </AppLink>
            <button
              className={`${styles.secondaryCta} cursor-pointer`}
              onClick={dismiss}
              type="button"
            >
              Để sau
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
