"use client";

import { useLanguage } from "@/context/LanguageContext";

export default function HamburgerButton({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) {
  const { t } = useLanguage();

  return (
    <button
      className="btn-glass-thin hamburger-btn"
      onClick={onClick}
      aria-label={t(isOpen ? "ariaCloseMenu" : "ariaOpenMenu")}
      aria-expanded={isOpen}
    >
      <span className={`hamburger-icon ${isOpen ? "hamburger-icon-open" : ""}`}>
        <span />
        <span />
        <span />
      </span>
    </button>
  );
}
