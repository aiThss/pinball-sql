export type InstallPlatformTab = "ios-modern" | "ios-18" | "android";
export type ModernIOSVariant = "ios-27" | "ios-26";
export type InAppBrowserKind = "zalo" | "facebook" | "messenger" | "telegram" | null;

export interface InstallEnvironment {
  isIOS: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  isIOSSafari: boolean;
  isIOSThirdPartyBrowser: boolean;
  isAndroidChrome: boolean;
  iosMajorVersion: number | null;
  inAppBrowser: InAppBrowserKind;
  defaultTab: InstallPlatformTab;
  defaultModernVariant: ModernIOSVariant;
}

const DEFAULT_ENV: InstallEnvironment = {
  isIOS: false,
  isAndroid: false,
  isStandalone: false,
  isIOSSafari: false,
  isIOSThirdPartyBrowser: false,
  isAndroidChrome: false,
  iosMajorVersion: null,
  inAppBrowser: null,
  defaultTab: "ios-modern",
  defaultModernVariant: "ios-27",
};

export function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
}

export function isStandaloneMode(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(navigatorWithStandalone.standalone)
  );
}

export function detectInAppBrowser(userAgent: string): InAppBrowserKind {
  if (/Zalo/i.test(userAgent)) return "zalo";
  if (/Messenger|FB_IAB\/MESSENGER|Orca/i.test(userAgent)) return "messenger";
  if (/FBAN|FBAV|FB_IAB/i.test(userAgent)) return "facebook";
  if (/Telegram/i.test(userAgent)) return "telegram";
  return null;
}

/**
 * Safari on iOS 26+ freezes `CPU iPhone OS 18_6` in the User-Agent string for privacy,
 * while `Version/26.x` / `Version/27.x` continues to reflect the true Safari/iOS generation.
 */
export function parseIOSMajorVersion(userAgent: string): number | null {
  const versionMatch = userAgent.match(/Version\/(\d+)(?:\.\d+)?/i);
  if (versionMatch) {
    const parsed = Number.parseInt(versionMatch[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }

  const osMatch = userAgent.match(/(?:iPhone|CPU) OS (\d+)_/i);
  if (osMatch) {
    const parsed = Number.parseInt(osMatch[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }

  return null;
}

export function getInAppBrowserLabel(kind: Exclude<InAppBrowserKind, null>): string {
  switch (kind) {
    case "zalo":
      return "Zalo";
    case "messenger":
      return "Messenger";
    case "facebook":
      return "Facebook";
    case "telegram":
      return "Telegram";
  }
}

export function getInstallEnvironment(): InstallEnvironment {
  if (typeof navigator === "undefined") return DEFAULT_ENV;

  const userAgent = navigator.userAgent;
  const isIOS = isIOSDevice();
  const isAndroid = isAndroidDevice();
  const isStandalone = isStandaloneMode();
  const inAppBrowser = detectInAppBrowser(userAgent);
  const isIOSThirdPartyBrowser =
    isIOS && !inAppBrowser && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent);
  const isIOSSafari =
    isIOS && !inAppBrowser && !isIOSThirdPartyBrowser && /Safari/i.test(userAgent);
  const isAndroidChrome = isAndroid && !inAppBrowser && /Chrome/i.test(userAgent);
  const iosMajorVersion = isIOS ? parseIOSMajorVersion(userAgent) : null;

  let defaultTab: InstallPlatformTab = "ios-modern";
  if (isAndroid) {
    defaultTab = "android";
  } else if (isIOS && iosMajorVersion !== null && iosMajorVersion < 26) {
    defaultTab = "ios-18";
  }

  const defaultModernVariant: ModernIOSVariant =
    iosMajorVersion === 26 ? "ios-26" : "ios-27";

  return {
    isIOS,
    isAndroid,
    isStandalone,
    isIOSSafari,
    isIOSThirdPartyBrowser,
    isAndroidChrome,
    iosMajorVersion,
    inAppBrowser,
    defaultTab,
    defaultModernVariant,
  };
}
