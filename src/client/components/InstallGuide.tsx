"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppLink, useAppRouter } from "../lib/router";
import {
  Apple,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Compass,
  Download,
  HelpCircle,
  MonitorSmartphone,
  Smartphone,
  Sparkles,
  Ticket,
} from "lucide-react";
import { APP_NAME, APP_SHORT_NAME } from "@/lib/app-info";
import {
  getInAppBrowserLabel,
  getInstallEnvironment,
  type InstallPlatformTab,
} from "../lib/install-env";
import LiquidGlassTabBar, { type LiquidGlassTabItem } from "./LiquidGlassTabBar";
import { AppleShareIcon, InstallStepVisual, type InstallVisualScene } from "./InstallVisuals";
import styles from "./InstallGuide.module.css";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform?: string }>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent;
  }
}

interface GuideStep {
  title: ReactNode;
  hint?: ReactNode;
  scene: InstallVisualScene;
}

function InlineShareBadge() {
  return (
    <span className="mx-0.5 inline-flex items-center justify-center rounded-md border border-blue-500/20 bg-blue-50/90 px-1 py-0.5 align-text-bottom text-[#007aff]">
      <AppleShareIcon size={13} />
    </span>
  );
}

const IOS_MODERN_STEPS: GuideStep[] = [
  {
    title: (
      <>
        Bấm nút <strong>•••</strong> cạnh thanh địa chỉ rồi chọn &ldquo;Chia sẻ&rdquo;{" "}
        <InlineShareBadge />
      </>
    ),
    hint: (
      <>
        Nếu đã đổi Safari sang thanh Dưới hoặc Trên, bấm thẳng biểu tượng Chia sẻ{" "}
        <InlineShareBadge />.
      </>
    ),
    scene: "ios26-more-share",
  },
  {
    title: 'Bấm "Xem thêm" (nếu rút gọn) rồi chọn "Thêm vào Màn hình chính"',
    scene: "ios26-viewmore-add",
  },
  {
    title: 'Giữ BẬT "Mở dưới dạng ứng dụng web" rồi bấm "Thêm"',
    hint: "Sau đó mở biểu tượng app ngay ngoài Màn hình chính.",
    scene: "ios26-webapp-add",
  },
];

const IOS_18_STEPS: GuideStep[] = [
  {
    title: (
      <>
        Mở bằng Safari, bấm nút Chia sẻ <InlineShareBadge /> ở giữa thanh dưới cùng
      </>
    ),
    scene: "ios18-share-bar",
  },
  {
    title: 'Kéo xuống và chọn "Thêm vào Màn hình chính"',
    scene: "ios18-add-sheet",
  },
  {
    title: 'Bấm "Thêm" ở góc trên bên phải rồi mở app ngoài Màn hình chính',
    scene: "ios18-confirm-add",
  },
];

const ANDROID_STEPS: GuideStep[] = [
  {
    title: 'Mở bằng Chrome, bấm nút ⋮ góc trên bên phải rồi chọn "Cài đặt ứng dụng"',
    hint: 'Một số máy hiển thị là "Thêm vào màn hình chính".',
    scene: "android-chrome-menu",
  },
  {
    title: 'Bấm "Cài đặt" để đưa biểu tượng app ra màn hình chính',
    scene: "android-confirm-install",
  },
];

const TAB_META: Record<
  InstallPlatformTab,
  { heading: string; subtitle: string; steps: GuideStep[] }
> = {
  "ios-modern": {
    heading: "iPhone iOS 26 – 27 (Safari)",
    subtitle: "Thanh địa chỉ nổi Liquid Glass — 3 bước nhanh.",
    steps: IOS_MODERN_STEPS,
  },
  "ios-18": {
    heading: "iPhone iOS 18 (Safari)",
    subtitle: "Thanh công cụ Safari truyền thống — 3 bước nhanh.",
    steps: IOS_18_STEPS,
  },
  android: {
    heading: "Android (Chrome)",
    subtitle: "Cài trực tiếp không cần qua cửa hàng ứng dụng.",
    steps: ANDROID_STEPS,
  },
};

export default function InstallGuide() {
  const router = useAppRouter();
  const [env] = useState(() => getInstallEnvironment());
  const [activeTab, setActiveTab] = useState<InstallPlatformTab>(() => env.defaultTab);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== "undefined" ? window.__pwaInstallPrompt ?? null : null
  );
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Keep /install in fixed Light Liquid Glass mode so iOS status bar blends cleanly.
  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyBg = document.body.style.backgroundColor;
    const prevColorScheme = document.documentElement.style.colorScheme;
    const themeMetas = Array.from(
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    );
    const prevMetaValues = themeMetas.map((meta) => meta.getAttribute("content"));

    document.documentElement.style.backgroundColor = "#eef0f4";
    document.body.style.backgroundColor = "#eef0f4";
    document.documentElement.style.colorScheme = "light";
    themeMetas.forEach((meta) => meta.setAttribute("content", "#eef0f4"));

    return () => {
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.backgroundColor = prevBodyBg;
      document.documentElement.style.colorScheme = prevColorScheme;
      themeMetas.forEach((meta, idx) => {
        const value = prevMetaValues[idx];
        if (value !== null) meta.setAttribute("content", value);
      });
    };
  }, []);

  useEffect(() => {
    if (env.isStandalone) {
      router.replace("/");
    }
  }, [env.isStandalone, router]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const deferred = event as BeforeInstallPromptEvent;
      window.__pwaInstallPrompt = deferred;
      setInstallPrompt(deferred);
    };

    const handleInstalled = () => {
      setInstalled(true);
      window.__pwaInstallPrompt = undefined;
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function promptInstall() {
    if (!installPrompt) return;

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);

    window.__pwaInstallPrompt = undefined;
    setInstallPrompt(null);

    if (choice?.outcome === "accepted") {
      setInstalled(true);
    }
  }

  const tabItems = useMemo<LiquidGlassTabItem[]>(
    () => [
      {
        id: "ios-modern",
        label: "iOS 26–27",
        icon: <Sparkles aria-hidden="true" />,
        tone: "blue",
      },
      {
        id: "ios-18",
        label: "iOS 18",
        icon: <Apple aria-hidden="true" />,
        tone: "orange",
      },
      {
        id: "android",
        label: "Android",
        icon: <MonitorSmartphone aria-hidden="true" />,
        tone: "green",
      },
    ],
    []
  );

  const activeMeta = TAB_META[activeTab];
  const inAppLabel = env.inAppBrowser ? getInAppBrowserLabel(env.inAppBrowser) : null;
  const targetBrowser: "Safari" | "Chrome" = env.isAndroid ? "Chrome" : "Safari";
  const canPrompt = Boolean(installPrompt);

  return (
    <main className={styles.page}>
      <div aria-hidden="true" className={styles.backdrop} />

      <header className={styles.stickyHeader}>
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <AppLink className={styles.backButton} href="/">
            <ChevronLeft aria-hidden="true" size={18} />
            Quay lại
          </AppLink>
          <div className={styles.brandChip}>
            <Ticket aria-hidden="true" className="text-[#007aff]" size={16} />
            <span>{APP_SHORT_NAME}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-4 px-4 pt-6 pb-12">
        {/* Compact Hero */}
        <section className="text-center">
          <div className="flex justify-center">
            <div className={styles.appIconFrame}>
              <img
                alt={`${APP_NAME} icon`}
                className="h-18 w-18 rounded-[20px] object-cover"
                height={72}
                src="/icons/icon-192.png"
                width={72}
              />
            </div>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1d1d1f] sm:text-[26px]">
            Thêm {APP_SHORT_NAME} vào màn hình chính
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-[#4b5563]">
            Mở nhanh toàn màn hình tại quầy, hiển thị đúng biểu tượng như ứng dụng.
          </p>

          {installed ? (
            <div
              className={`${styles.successAlert} mt-4 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold`}
            >
              <CheckCircle2 aria-hidden="true" className="shrink-0" size={18} />
              <span>Đã cài xong! Bạn có thể mở app ngay từ Màn hình chính.</span>
            </div>
          ) : null}

          {canPrompt && !env.inAppBrowser ? (
            <div className="mt-4">
              <button
                className={`${styles.primaryCta} w-full sm:w-auto cursor-pointer`}
                onClick={() => void promptInstall()}
                type="button"
              >
                <Download aria-hidden="true" size={17} />
                Cài app ngay (1 chạm)
              </button>
            </div>
          ) : null}
        </section>

        {/* Dedicated In-App Browser Card (Zalo / Messenger / Facebook / Telegram) */}
        {inAppLabel ? (
          <section aria-label="Thoát trình duyệt nhúng" className={`${styles.amberAlert} p-4`}>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-800">
                <Compass aria-hidden="true" size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-extrabold text-amber-950">
                  Đang mở trong {inAppLabel} — chuyển sang {targetBrowser} trước
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-amber-900/90">
                  Bấm dấu <strong>•••</strong> ở góc phải trên cùng rồi chọn{" "}
                  <strong>Mở bằng {targetBrowser}</strong> để cài app có đủ biểu tượng.
                </p>
              </div>
            </div>
            <InstallStepVisual
              browserLabel={inAppLabel}
              scene="inapp-open-browser"
              targetBrowser={targetBrowser}
            />
          </section>
        ) : null}

        {/* Gentle note when opened in Chrome/Edge on iPhone */}
        {env.isIOSThirdPartyBrowser ? (
          <div
            className={`${styles.infoAlert} flex items-start gap-2.5 px-4 py-3 text-xs leading-5 font-medium`}
          >
            <Smartphone aria-hidden="true" className="mt-0.5 shrink-0 text-[#007aff]" size={16} />
            <span>
              Bạn đang mở bằng trình duyệt phụ trên iPhone. Khuyên dùng <strong>Safari</strong> cho
              ổn định nhất, hoặc xem mục <em>Chrome iOS</em> ở cuối trang.
            </span>
          </div>
        ) : null}

        {/* Version Switcher — Reuses native LiquidGlassTabBar */}
        <section aria-label="Chọn hệ điều hành" className="space-y-3">
          <LiquidGlassTabBar
            activeId={activeTab}
            ariaLabel="Chọn phiên bản iOS hoặc Android"
            items={tabItems}
            onActiveChange={(id) => setActiveTab(id as InstallPlatformTab)}
            theme="light"
          />

          {/* Steps Container */}
          <div className={`${styles.glassCard} p-4 sm:p-5`}>
            <div className="mb-3.5 flex items-baseline justify-between gap-2 px-0.5">
              <div>
                <h2 className="text-base font-extrabold text-[#1d1d1f]">{activeMeta.heading}</h2>
                <p className="text-xs text-[#6e737c]">{activeMeta.subtitle}</p>
              </div>
              {activeTab !== "android" ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-blue-500/20 bg-blue-50/80 px-2.5 py-1 text-[11px] font-bold text-[#007aff]">
                  <AppleShareIcon size={12} />
                  Safari
                </span>
              ) : null}
            </div>

            {activeTab === "android" && canPrompt ? (
              <button
                className={`${styles.primaryCta} mb-3.5 w-full cursor-pointer`}
                onClick={() => void promptInstall()}
                type="button"
              >
                <Download aria-hidden="true" size={17} />
                Cài app ngay
              </button>
            ) : null}

            <ol className="space-y-3">
              {activeMeta.steps.map((step, index) => (
                <li className={`${styles.stepCard} p-3.5`} key={`${activeTab}-${step.scene}`}>
                  <div className="flex items-start gap-3">
                    <span className={styles.stepBadge}>{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-bold leading-snug text-[#1d1d1f]">
                        {step.title}
                      </p>
                      {step.hint ? (
                        <p className="mt-1 text-xs leading-5 text-[#6e737c]">{step.hint}</p>
                      ) : null}
                    </div>
                  </div>
                  <InstallStepVisual scene={step.scene} />
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Collapsible Troubleshooting & Chrome iOS */}
        <section className={`${styles.glassCard} overflow-hidden`}>
          <button
            aria-expanded={showHelp}
            className={styles.troubleButton}
            onClick={() => setShowHelp((prev) => !prev)}
            type="button"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle aria-hidden="true" className="text-[#007aff]" size={18} />
              <span>Không thấy nút hoặc đang dùng Chrome iOS?</span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`shrink-0 text-[#6e737c] transition-transform duration-200 ${
                showHelp ? "rotate-180" : ""
              }`}
              size={18}
            />
          </button>

          {showHelp ? (
            <div className="space-y-2.5 border-t border-slate-900/8 px-4 pt-3 pb-4 text-xs leading-5 text-[#4b5563]">
              <p>
                <strong className="text-[#1d1d1f]">Không thấy "Thêm vào Màn hình chính":</strong>{" "}
                Kéo xuống cuối bảng Chia sẻ → bấm <strong>Sửa tác vụ (Edit Actions)</strong> → bấm
                dấu <strong>+</strong> xanh để bật lại.
              </p>
              <p>
                <strong className="text-[#1d1d1f]">
                  Mở app vẫn thấy thanh địa chỉ Safari (iOS 26–27):
                </strong>{" "}
                Xóa biểu tượng cũ, thêm lại và nhớ giữ <strong>BẬT</strong> công tắc{" "}
                <em>Mở dưới dạng ứng dụng web</em>.
              </p>
              <p>
                <strong className="text-[#1d1d1f]">Thanh Safari tự ẩn khi cuộn:</strong> Chạm nhẹ
                vào thanh địa chỉ thu nhỏ ở mép dưới màn hình để thanh công cụ hiện lại.
              </p>
              <p>
                <strong className="text-[#1d1d1f]">Cài từ Chrome / Edge trên iPhone:</strong> Bấm
                biểu tượng{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#007aff]">
                  Chia sẻ <AppleShareIcon className="inline" size={12} />
                </span>{" "}
                ngay cạnh thanh địa chỉ trên cùng → chọn <strong>Thêm vào Màn hình chính</strong>{" "}
                <em>(khuyên dùng Safari nếu gặp lỗi icon)</em>.
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
