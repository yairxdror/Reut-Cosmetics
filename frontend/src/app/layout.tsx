import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import { AdminProvider } from "@/context/AdminContext";
import { HealthDeclarationDraftProvider } from "@/context/HealthDeclarationDraftContext";
import { LANGUAGE_COOKIE_NAME, LANGUAGE_RESTORING_CLASS, PRERENDERED_LANGUAGE } from "@/lib/language";
import SiteChrome from "@/components/SiteChrome";

// The "Reut" wordmark in the top bar and the footer (Latin only; no Hebrew
// glyphs). Used unmodified: its license reserves the name "Gabriela" for the
// original, so a subset would need renaming.
const gabriela = localFont({
  src: "../assets/fonts/Gabriela-Regular.ttf",
  variable: "--font-gabriela",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  // Bilingual so Hebrew searches for the brand name find the site too — the
  // English name still leads, matching the logo/wordmark. This tag isn't
  // part of the page's visible design (browser tab + search results only),
  // so it doesn't need to visually match the logo.
  // Every other page puts its own name first, in both languages for the same
  // reason (and because the title is fixed at build time, before the visitor's
  // language is known).
  title: { default: "רעות קוסמטיקה | Reut Cosmetics", template: "%s | Reut Cosmetics" },
  description: "רעות קוסמטיקה (קוסמטיקס) - איפור קבוע, עיצוב גבות ואיפור כלות | Reut Cosmetics - permanent makeup, eyebrow design & bridal makeup",
  appleWebApp: {
    capable: true,
    title: "Reut Cosmetics",
    statusBarStyle: "black-translucent",
  },
  // Google Search Console domain-ownership verification — do not remove,
  // it keeps the site verified there even after the initial check passes.
  verification: {
    google: "mi0lRb-iOTedfUQfW2QVjuc7J9hhmJJqWdobtLAqsCY",
  },
};

// viewportFit: "cover" is what makes env(safe-area-inset-*) resolve to real
// values on notched/rounded-corner phones instead of always being 0 — needed
// so fixed/floating UI near the screen edges can stay clear of the notch.
// themeColor tints Android Chrome's own address bar/status bar to match the
// page (the cream background, not the PWA manifest's dark install-splash
// color, which is a separate, already-deliberate choice for a different
// context) instead of leaving it default white/gray.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf8f2", // --color-cream from the palette in globals.css
};

// Pages are always rendered in Hebrew (PRERENDERED_LANGUAGE): the live site
// is a static export with no server to read the language cookie, and next dev
// does the same so it behaves like the live site. Only the Hebrew text ships
// with the page; LanguageProvider downloads and applies a saved English
// choice in the browser.
//
// Runs before the first paint. When the saved language differs from the one
// the page was rendered in, hide the page until LanguageProvider has switched
// it (it removes the class) — otherwise an English visitor would see the
// Hebrew page flash first on every load. The timeout shows the page anyway
// if the app never gets that far (for example, a script failed to load).
const restoreLanguageScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${LANGUAGE_COOKIE_NAME}=(he|en)(?:;|$)/),r=document.documentElement;if(m&&m[1]!==r.lang){r.classList.add("${LANGUAGE_RESTORING_CLASS}");setTimeout(function(){r.classList.remove("${LANGUAGE_RESTORING_CLASS}")},4000)}}catch(e){}})();`;

// The nav bar ends before the page's scrollbar (see .nav-bar in globals.css).
// Measure this browser's scrollbar width before the first paint, so the bar
// doesn't jump narrower once the app loads; SiteChrome then keeps it exact
// (including 0 on a page too short to scroll). Overlay scrollbars measure 0.
const scrollbarWidthScript = `(function(){try{var r=document.documentElement,d=document.createElement("div");d.style.cssText="position:absolute;top:-200px;width:100px;height:100px;overflow:scroll;visibility:hidden";r.appendChild(d);var w=d.offsetWidth-d.clientWidth;r.removeChild(d);if(w>0)r.style.setProperty("--page-scrollbar-width",w+"px")}catch(e){}})();`;

// The browser inside Android apps (a link opened from Instagram, say)
// multiplies every text by the phone's own text-size setting, and unlike in
// Chrome no CSS can turn that off (see text-size-adjust in globals.css). So
// measure it, and when there is any, divide every font size in the stylesheet
// by it. The root's size is left alone (its rules are in %): rem also sets
// the spacing, which the phone doesn't touch. Runs once the stylesheet is in,
// before the first paint, and again after loading for any that came later.
const fixedTextSizeScript = `(function(){try{
var r=document.documentElement,d=document.createElement("div");
d.style.cssText="position:absolute;visibility:hidden;font-size:100px";
r.appendChild(d);var k=parseFloat(getComputedStyle(d).fontSize)/100;r.removeChild(d);
if(!(k>0)||Math.abs(k-1)<0.01)return;
var done=[];
function fix(rules){for(var i=0;i<rules.length;i++){var x=rules[i],v=x.style&&x.style.fontSize;
if(v&&/rem|px|vw/.test(v))x.style.setProperty("font-size","calc(("+v+") / "+k+")",x.style.getPropertyPriority("font-size"));
if(x.cssRules)fix(x.cssRules)}}
function run(){for(var i=0;i<document.styleSheets.length;i++){var s=document.styleSheets[i];if(done.indexOf(s)>=0)continue;
try{fix(s.cssRules);done.push(s);
if(done.length===1){s.insertRule("body{font-size:calc(1rem / "+k+")}",0);s.insertRule(":where(button,input,select,textarea){font-size:calc(13.333px / "+k+")}",0)}
}catch(e){}}}
run();document.addEventListener("DOMContentLoaded",run);window.addEventListener("load",run);
}catch(e){}})();`;

// Text/image selection and copying is blocked site-wide (see globals.css'
// .no-select rules), but only on real production builds — a developer
// running the site locally still needs to select and copy text.
const isProduction = process.env.NODE_ENV === "production";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang={PRERENDERED_LANGUAGE}
      dir={PRERENDERED_LANGUAGE === "he" ? "rtl" : "ltr"}
      className={isProduction ? "no-select" : undefined}
      // restoreLanguageScript may add a class, and scrollbarWidthScript a
      // style, here before hydration.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreLanguageScript }} />
        <script dangerouslySetInnerHTML={{ __html: scrollbarWidthScript }} />
        <script dangerouslySetInnerHTML={{ __html: fixedTextSizeScript }} />
      </head>
      <body className={gabriela.variable}>
        <LanguageProvider>
          <AdminProvider>
            <SiteChrome>
              <HealthDeclarationDraftProvider>{children}</HealthDeclarationDraftProvider>
            </SiteChrome>
          </AdminProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
