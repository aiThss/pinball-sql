"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, Copy } from "lucide-react";

const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE_PX = 10;
const CLICK_SUPPRESS_MS = 800;
const TOAST_DURATION_MS = 2200;

const EDITABLE_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

type CopyToast = {
  kind: "copied" | "hint" | "error";
  text: string;
};

type ActivePress = {
  pointerId: number;
  element: HTMLElement;
  phone: string;
  startX: number;
  startY: number;
  timerId: number;
};

function resolveElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target;
  if (target instanceof Node) return target.parentElement;
  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = resolveElement(target);
  return Boolean(element?.closest(EDITABLE_SELECTOR));
}

function getCopyPhoneElement(target: EventTarget | null): HTMLElement | null {
  const element = resolveElement(target);
  return element?.closest<HTMLElement>("[data-copy-phone]") ?? null;
}

function matchesSuppressedTarget(target: EventTarget | null, suppressed: HTMLElement): boolean {
  const element = resolveElement(target);
  if (!element) return false;
  if (suppressed.contains(element) || element.contains(suppressed)) return true;

  const targetInteractive = element.closest("a, button");
  const suppressedInteractive = suppressed.closest("a, button");
  return Boolean(targetInteractive && suppressedInteractive && targetInteractive === suppressedInteractive);
}

function execCommandCopy(text: string): boolean {
  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("inputmode", "none");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.width = "1px";
  textarea.style.height = "1px";
  textarea.style.padding = "0";
  textarea.style.border = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  textarea.style.fontSize = "16px";
  textarea.style.setProperty("-webkit-user-select", "text");
  textarea.style.setProperty("user-select", "text");

  document.body.appendChild(textarea);

  let copied = false;
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    window.getSelection()?.removeAllRanges();
    textarea.remove();
  }

  return copied;
}

async function tryAsyncCopy(text: string): Promise<boolean> {
  if (typeof window !== "undefined" && window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand when async clipboard requires a direct release gesture.
    }
  }

  return execCommandCopy(text);
}

function copyInUserGesture(text: string, onSuccess: () => void, onFail: () => void) {
  if (typeof window !== "undefined" && window.isSecureContext && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => onSuccess(),
      () => {
        if (execCommandCopy(text)) {
          onSuccess();
        } else {
          onFail();
        }
      },
    );
    return;
  }

  if (execCommandCopy(text)) {
    onSuccess();
  } else {
    onFail();
  }
}

export default function PhoneLongPressCopyGuard() {
  const [toast, setToast] = useState<CopyToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let activePress: ActivePress | null = null;
    let heldPointerId: number | null = null;
    let longPressedPointerId: number | null = null;
    let pendingReleaseCopy: { phone: string; element: HTMLElement } | null = null;
    let suppressedTarget: HTMLElement | null = null;
    let suppressClickUntil = 0;
    let suppressContextMenuUntil = 0;
    let lastPointerType = "";

    const showToast = (nextToast: CopyToast, durationMs = TOAST_DURATION_MS) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }

      setToast(nextToast);

      if (durationMs > 0) {
        toastTimerRef.current = window.setTimeout(() => {
          setToast(null);
          toastTimerRef.current = null;
        }, durationMs);
      }
    };

    const clearToast = () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToast(null);
    };

    const cancelActivePress = () => {
      if (!activePress) return;
      window.clearTimeout(activePress.timerId);
      activePress.element.removeAttribute("data-phone-pressing");
      activePress = null;
    };

    const resetPendingRelease = (hideHint = false) => {
      if (!pendingReleaseCopy) return;
      pendingReleaseCopy = null;
      if (hideHint) {
        clearToast();
      }
    };

    const handleLongPressFired = async (element: HTMLElement, phone: string, pointerId: number) => {
      if (!activePress || activePress.pointerId !== pointerId) return;

      activePress.element.removeAttribute("data-phone-pressing");
      activePress = null;

      longPressedPointerId = pointerId;
      suppressedTarget = element;
      suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
      suppressContextMenuUntil = Date.now() + CLICK_SUPPRESS_MS;

      try {
        navigator.vibrate?.(18);
      } catch {
        // Ignore browsers without vibration permission.
      }

      const copied = await tryAsyncCopy(phone);
      if (copied) {
        showToast({ kind: "copied", text: `Đã sao chép SĐT: ${phone}` });
        return;
      }

      if (heldPointerId === pointerId) {
        pendingReleaseCopy = { phone, element };
        showToast({ kind: "hint", text: `Thả tay để sao chép: ${phone}` }, 0);
      } else {
        showToast({ kind: "error", text: "Không thể sao chép SĐT trên thiết bị này." });
      }
    };

    const handleSelectStart = (event: Event) => {
      if (!isEditableTarget(event.target)) {
        event.preventDefault();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      lastPointerType = event.pointerType;

      if (!event.isPrimary) {
        cancelActivePress();
        return;
      }

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      const phoneEl = getCopyPhoneElement(event.target);
      if (!phoneEl) return;

      const phone = (phoneEl.getAttribute("data-copy-phone") || "").trim();
      if (!phone) return;

      cancelActivePress();
      resetPendingRelease(true);

      heldPointerId = event.pointerId;
      longPressedPointerId = null;
      phoneEl.setAttribute("data-phone-pressing", "true");

      const timerId = window.setTimeout(() => {
        void handleLongPressFired(phoneEl, phone, event.pointerId);
      }, LONG_PRESS_MS);

      activePress = {
        pointerId: event.pointerId,
        element: phoneEl,
        phone,
        startX: event.clientX,
        startY: event.clientY,
        timerId,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!activePress || event.pointerId !== activePress.pointerId) return;

      const dx = event.clientX - activePress.startX;
      const dy = event.clientY - activePress.startY;
      if (dx * dx + dy * dy > MOVE_TOLERANCE_PX * MOVE_TOLERANCE_PX) {
        cancelActivePress();
        heldPointerId = null;
      }
    };

    const flushPendingReleaseCopy = (shouldPreventDefault?: () => void) => {
      if (!pendingReleaseCopy) return false;

      const { phone, element } = pendingReleaseCopy;
      pendingReleaseCopy = null;
      suppressedTarget = element;
      suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
      suppressContextMenuUntil = Date.now() + CLICK_SUPPRESS_MS;

      copyInUserGesture(
        phone,
        () => showToast({ kind: "copied", text: `Đã sao chép SĐT: ${phone}` }),
        () => showToast({ kind: "error", text: "Không thể sao chép SĐT trên thiết bị này." }),
      );

      shouldPreventDefault?.();
      return true;
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (pendingReleaseCopy) {
        flushPendingReleaseCopy(() => {
          if (event.cancelable) event.preventDefault();
        });
        heldPointerId = null;
        longPressedPointerId = null;
        return;
      }

      if (
        suppressedTarget &&
        (longPressedPointerId !== null || Date.now() < suppressClickUntil) &&
        matchesSuppressedTarget(event.target, suppressedTarget)
      ) {
        suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
        suppressContextMenuUntil = Date.now() + CLICK_SUPPRESS_MS;
        longPressedPointerId = null;
        if (event.cancelable) event.preventDefault();
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (activePress && event.pointerId === activePress.pointerId) {
        cancelActivePress();
      }

      if (heldPointerId === event.pointerId) {
        heldPointerId = null;
      }

      if (longPressedPointerId === event.pointerId) {
        longPressedPointerId = null;
        suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
        suppressContextMenuUntil = Date.now() + CLICK_SUPPRESS_MS;
      }

      if (pendingReleaseCopy) {
        flushPendingReleaseCopy();
      }
    };

    const handlePointerCancel = (event: PointerEvent) => {
      if (activePress && event.pointerId === activePress.pointerId) {
        cancelActivePress();
      }

      if (heldPointerId === event.pointerId) {
        heldPointerId = null;
      }

      if (longPressedPointerId === event.pointerId) {
        longPressedPointerId = null;
      }

      resetPendingRelease(true);
    };

    const handleScroll = () => {
      if (activePress) {
        cancelActivePress();
        heldPointerId = null;
      }
      resetPendingRelease(true);
    };

    const handleClickCapture = (event: MouseEvent) => {
      if (!suppressedTarget || (longPressedPointerId === null && Date.now() >= suppressClickUntil)) {
        suppressedTarget = null;
        suppressClickUntil = 0;
        return;
      }

      if (matchesSuppressedTarget(event.target, suppressedTarget)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }

      suppressedTarget = null;
      suppressClickUntil = 0;
      longPressedPointerId = null;
    };

    const handleContextMenu = (event: MouseEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      const pointerType =
        "pointerType" in event && typeof (event as PointerEvent).pointerType === "string"
          ? (event as PointerEvent).pointerType
          : "";
      const isTouch = pointerType === "touch" || lastPointerType === "touch";

      if (
        isTouch ||
        activePress !== null ||
        longPressedPointerId !== null ||
        pendingReleaseCopy !== null ||
        Date.now() < suppressContextMenuUntil
      ) {
        event.preventDefault();
      }
    };

    const handleWindowBlur = () => {
      cancelActivePress();
      heldPointerId = null;
      longPressedPointerId = null;
      resetPendingRelease(true);
    };

    document.addEventListener("selectstart", handleSelectStart, true);
    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("pointermove", handlePointerMove, true);
    document.addEventListener("touchend", handleTouchEnd, { capture: true, passive: false });
    document.addEventListener("pointerup", handlePointerUp, true);
    document.addEventListener("pointercancel", handlePointerCancel, true);
    document.addEventListener("click", handleClickCapture, true);
    document.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      cancelActivePress();
      resetPendingRelease(false);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      document.removeEventListener("selectstart", handleSelectStart, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("pointermove", handlePointerMove, true);
      document.removeEventListener("touchend", handleTouchEnd, true);
      document.removeEventListener("pointerup", handlePointerUp, true);
      document.removeEventListener("pointercancel", handlePointerCancel, true);
      document.removeEventListener("click", handleClickCapture, true);
      document.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  if (!toast || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+20px)] z-[10050] flex justify-center px-4"
      role="status"
    >
      <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-[#0F172A]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md sm:text-sm">
        {toast.kind === "copied" ? (
          <Check aria-hidden="true" className="shrink-0 text-emerald-400" size={16} />
        ) : toast.kind === "hint" ? (
          <Copy aria-hidden="true" className="shrink-0 text-sky-400" size={15} />
        ) : (
          <AlertCircle aria-hidden="true" className="shrink-0 text-rose-400" size={16} />
        )}
        <span className="truncate">{toast.text}</span>
      </div>
    </div>,
    document.body,
  );
}
