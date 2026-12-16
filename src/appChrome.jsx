// Shared page chrome for every app: one top bar and one hero card, so all apps look like one product.
// Each app passes its own accent color; layout, type and spacing stay the same everywhere.

const UI_FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'DM Sans', system-ui, sans-serif";
const INK = "#1D1D1F";
const SUB = "#6E6E73";

// Readable text color (dark or white) on top of an accent color.
export function onAccent(hex) {
  const h = (hex || "#888").replace("#", "");
  const n = h.length === 3 ? h.split("").map(c => c + c).join("") : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.36 ? "#1D1D1F" : "#FFFFFF";
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

const barBtn = {
  height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
  background: "transparent", border: "none", borderRadius: 980, cursor: "pointer",
  color: INK, fontFamily: UI_FONT, fontSize: 13, fontWeight: 500, flexShrink: 0,
  transition: "background 0.15s ease",
};
const hoverOn = e => { e.currentTarget.style.background = "rgba(0,0,0,0.05)"; };
const hoverOff = e => { e.currentTarget.style.background = "transparent"; };

/**
 * AppTopBar
 * name:    app name without "Ace It" (e.g. "Flash Cards")
 * accent:  app color (used for the app mark and "Ace It")
 * mark:    small icon/character shown in the app mark
 * onMenu:  opens the app's menu (omit to hide the menu button)
 * onBack:  back to the galaxy
 * onHome:  click on the app name (optional)
 * tabs:    [{ label, active, onClick, icon? }]
 * right:   extra buttons placed before the account area
 * user / openAuth / onAvatar: account area
 */
export function AppTopBar({ name, accent, mark, onMenu, onBack, onHome, tabs, right, user, openAuth, onAvatar, titleNode, className = "" }) {
  return (
    <nav className={`aig-topbar ${className}`} style={{
      position: "sticky", top: 0, zIndex: 100, height: 60,
      background: "rgba(255,255,255,0.82)",
      backdropFilter: "saturate(180%) blur(20px)", WebkitBackdropFilter: "saturate(180%) blur(20px)",
      borderBottom: "0.5px solid rgba(0,0,0,0.12)",
      display: "flex", alignItems: "center", gap: 8, padding: "0 16px",
      fontFamily: UI_FONT, WebkitFontSmoothing: "antialiased",
    }}>
      <style>{`
        .aig-topbar .aig-tabs::-webkit-scrollbar{display:none}
        @media (max-width: 760px){
          .aig-topbar{padding:0 10px!important;gap:4px!important}
          .aig-topbar .aig-tabs{position:static!important;transform:none!important;flex:1 1 auto;min-width:0;margin-left:4px}
          .aig-topbar .aig-tabs button{padding:0 10px!important;font-size:12px!important}
          .aig-topbar .aig-tab-label-hideable{display:none}
          .aig-topbar .aig-sep{display:none}
          .aig-topbar .aig-username{display:none}
          .aig-topbar .aig-appname{display:none}
        }
        @media (max-width: 1100px){ .aig-topbar .aig-username{display:none} }
        @media (max-width: 1700px){ .aig-topbar .aig-tabs-many .aig-tab-label-hideable{display:none} }
      `}</style>

      {onMenu && (
        <button aria-label="Open menu" onClick={onMenu} style={{ ...barBtn, width: 34 }} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
          <MenuIcon />
        </button>
      )}
      {onBack && (
        <button aria-label="Back to Galaxy" onClick={onBack} style={{ ...barBtn, padding: "0 12px 0 8px", color: SUB }} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
          <span className="aig-hide-sm">Galaxy</span>
        </button>
      )}
      <div className="aig-sep" style={{ width: 0.5, height: 20, background: "rgba(0,0,0,0.15)", margin: "0 6px", flexShrink: 0 }} />
      <div onClick={onHome} role={onHome ? "button" : undefined} tabIndex={onHome ? 0 : undefined}
        onKeyDown={e => { if (onHome && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onHome(); } }}
        style={{ display: "flex", alignItems: "center", gap: 10, cursor: onHome ? "pointer" : "default", minWidth: 0 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: onAccent(accent), flexShrink: 0, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.08)" }}>{mark}</div>
        {!titleNode && <span className="aig-appname" style={{ fontSize: 16, fontWeight: 600, color: INK, letterSpacing: -0.2, whiteSpace: "nowrap" }}>
          <span className="aig-hide-sm" style={{ color: SUB, fontWeight: 500 }}>Ace It </span>{name}
        </span>}
      </div>
      {titleNode && <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, overflow: "hidden", fontSize: 14 }}>{titleNode}</div>}

      {tabs && tabs.length > 0 && (
        <div className={tabs.length > 4 ? "aig-tabs aig-tabs-many" : "aig-tabs"} role="tablist" style={{
          position: "absolute", left: "50%", transform: "translateX(-50%)",
          display: "flex", gap: 2, padding: 3, borderRadius: 10, background: "rgba(0,0,0,0.05)",
          overflowX: "auto", scrollbarWidth: "none", maxWidth: "calc(100vw - 120px)",
        }}>
          {tabs.map(t => (
            <button key={t.label} role="tab" aria-selected={!!t.active} aria-label={t.label} onClick={t.onClick}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6, height: 28, padding: "0 14px",
                border: "none", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap",
                fontFamily: UI_FONT, fontSize: 13, fontWeight: t.active ? 600 : 500,
                color: t.active ? INK : SUB,
                background: t.active ? "#fff" : "transparent",
                boxShadow: t.active ? "0 1px 3px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.04)" : "none",
                transition: "background 0.15s ease, color 0.15s ease",
              }}>
              {t.icon}<span className={t.icon ? "aig-tab-label aig-tab-label-hideable" : "aig-tab-label"}>{t.label}</span>
            </button>
          ))}
        </div>
      )}

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {right}
        {user ? (
          <button onClick={onAvatar} aria-label="Account" style={{ ...barBtn, padding: "0 4px 0 10px", cursor: onAvatar ? "pointer" : "default" }}
            onMouseEnter={onAvatar ? hoverOn : undefined} onMouseLeave={onAvatar ? hoverOff : undefined}>
            <span className="aig-username" style={{ fontSize: 13, fontWeight: 500, color: INK }}>{user.name}</span>
            <span style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#9B7FFF,#F5D96A)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, color: "rgba(0,0,0,0.75)" }}>{user.avatar || (user.name || "?")[0]}</span>
          </button>
        ) : openAuth ? (
          <>
            <button onClick={() => openAuth("login")} style={{ ...barBtn, padding: "0 12px" }} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>Log in</button>
            <button onClick={() => openAuth("signup")} style={{ ...barBtn, padding: "0 14px", background: INK, color: "#fff" }}>Sign up</button>
          </>
        ) : null}
      </div>
    </nav>
  );
}

/** Pill button used inside the hero. variant: "primary" | "secondary" */
export function HeroButton({ children, onClick, variant = "primary", accent, disabled, ariaLabel }) {
  const primary = variant === "primary";
  return (
    <button onClick={onClick} disabled={disabled} aria-label={ariaLabel}
      style={{
        height: 44, padding: "0 22px", borderRadius: 980, cursor: disabled ? "default" : "pointer",
        fontFamily: UI_FONT, fontSize: 15, fontWeight: 600, letterSpacing: -0.1, whiteSpace: "nowrap",
        border: primary ? "none" : `1px solid ${accent}66`,
        background: primary ? accent : "transparent",
        color: primary ? onAccent(accent) : accent,
        opacity: disabled ? 0.5 : 1,
        transition: "transform 0.15s ease, filter 0.15s ease, background 0.15s ease",
      }}
      onMouseEnter={e => { if (!disabled) { if (primary) e.currentTarget.style.filter = "brightness(1.08)"; else e.currentTarget.style.background = `${accent}14`; } }}
      onMouseLeave={e => { e.currentTarget.style.filter = "none"; if (!primary) e.currentTarget.style.background = "transparent"; }}>
      {children}
    </button>
  );
}

/**
 * AppHero: dark rounded card at the top of each app's home page.
 * eyebrow:  short line above the title
 * title:    main headline; accentText (optional) is appended in the accent color
 * subtitle: one or two sentences
 * actions:  buttons (use HeroButton)
 * stats:    [{ value, label }] shown in a row along the bottom of the card
 * above:    small line shown above the eyebrow (e.g. "Welcome back, Larry")
 */
export function AppHero({ accent, eyebrow, title, accentText, accentFirst = false, subtitle, actions, stats, above, children, maxWidth = 1120 }) {
  return (
    <div style={{ maxWidth, margin: "0 auto", padding: "24px 24px 0", boxSizing: "content-box" }} className="aig-hero-wrap">
      <style>{`@media (max-width:640px){.aig-hero-wrap{padding:12px 12px 0!important}.aig-hero{border-radius:22px!important}}`}</style>
      <section className="aig-hero" style={{
        position: "relative", overflow: "hidden", borderRadius: 28, textAlign: "center",
        background: `radial-gradient(900px 360px at 50% -12%, ${accent}2E, transparent 65%), linear-gradient(180deg, #19191D 0%, #111113 100%)`,
        border: "0.5px solid rgba(255,255,255,0.08)",
        boxShadow: "0 30px 60px -30px rgba(0,0,0,0.35)",
        color: "#F5F5F7", fontFamily: UI_FONT, WebkitFontSmoothing: "antialiased",
      }}>
        <div style={{ padding: "clamp(44px,7vw,80px) clamp(20px,5vw,56px) clamp(40px,6vw,64px)" }}>
          {above && <div style={{ fontSize: 14, color: "rgba(245,245,247,0.6)", marginBottom: 10 }}>{above}</div>}
          {eyebrow && <div style={{ fontSize: 15, fontWeight: 600, color: accent, marginBottom: 12, letterSpacing: -0.1 }}>{eyebrow}</div>}
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "clamp(36px,5.6vw,64px)", fontWeight: 800, lineHeight: 1.05, letterSpacing: -1.2, margin: "0 auto", maxWidth: 820, color: "#F5F5F7" }}>
            {accentFirst && accentText ? <><span style={{ color: accent }}>{accentText}</span> {title}</> : <>{title}{accentText ? <> <span style={{ color: accent }}>{accentText}</span></> : null}</>}
          </h1>
          {subtitle && <p style={{ fontSize: "clamp(16px,1.6vw,19px)", lineHeight: 1.5, color: "rgba(245,245,247,0.62)", maxWidth: 580, margin: "18px auto 0", letterSpacing: -0.1 }}>{subtitle}</p>}
          {actions && <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 30 }}>{actions}</div>}
          {children}
        </div>
        {stats && stats.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))`, borderTop: "0.5px solid rgba(255,255,255,0.1)" }} className="aig-hero-stats">
            <style>{`@media (max-width:640px){.aig-hero-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}.aig-hero-stats>div:nth-child(2n+1){border-left:none!important}.aig-hero-stats>div:nth-child(n+3){border-top:0.5px solid rgba(255,255,255,0.1)}}`}</style>
            {stats.map((s, i) => (
              <div key={s.label} style={{ padding: "20px 12px 22px", borderLeft: i ? "0.5px solid rgba(255,255,255,0.1)" : "none" }}>
                <div style={{ fontSize: 28, fontWeight: 600, color: "#F5F5F7", fontVariantNumeric: "tabular-nums lining-nums", letterSpacing: -0.5 }}>{s.value}</div>
                <div style={{ fontSize: 12, color: "rgba(245,245,247,0.5)", marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Inner pages ────────────────────────────────────────────────────────────
// Shared look for pages behind the tabs (My Library, All Maps, Goals, …).
// PAGE_WRAP is the page container (same width as the AppHero card on home
// pages). PageHeader is a left-aligned large title with a small accent
// eyebrow, optional subtitle, and actions on the right.
export const PAGE_MAX = 1120;
export const PAGE_WRAP = { maxWidth: PAGE_MAX, margin: "0 auto", padding: "44px 24px 80px", boxSizing: "content-box", width: "auto" };
export const PAGE_CSS = `@media (max-width:640px){.aig-page{padding:28px 16px 64px!important}.aig-ph-row{flex-direction:column;align-items:flex-start!important;gap:14px!important}.aig-ph-row>div{flex:0 0 auto!important;width:100%}.aig-ph-row>div:last-child{width:auto}.aig-ph h1{font-size:32px!important}}`;
export function PageHeader({ accent = "#1A1814", eyebrow, title, subtitle, actions, center = false, below, style }) {
  return (
    <header className="aig-ph" style={{ fontFamily: UI_FONT, WebkitFontSmoothing: "antialiased", marginBottom: 28, ...style }}>
      <style>{PAGE_CSS}</style>
      <div className="aig-ph-row" style={{ display: "flex", alignItems: "flex-end", justifyContent: center ? "center" : "space-between", gap: 20, flexWrap: "wrap", textAlign: center ? "center" : "left", paddingBottom: 22, borderBottom: "0.5px solid rgba(0,0,0,0.1)" }}>
        <div style={{ minWidth: 0, flex: center ? "0 1 auto" : "1 1 320px" }}>
          {eyebrow && <div style={{ fontSize: 13, fontWeight: 600, color: accentText(accent), marginBottom: 6, letterSpacing: -0.05 }}>{eyebrow}</div>}
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 40, fontWeight: 800, lineHeight: 1.08, letterSpacing: -0.9, margin: 0, color: "#1D1D1F" }}>{title}</h1>
          {subtitle && <p style={{ fontSize: 16, lineHeight: 1.5, color: "#6E6E73", margin: center ? "8px auto 0" : "8px 0 0", maxWidth: 640, letterSpacing: -0.1 }}>{subtitle}</p>}
        </div>
        {actions && <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>{actions}</div>}
      </div>
      {below}
    </header>
  );
}

// Light accents (yellow, mint) are too pale for small text on the cream
// background, so darken them for eyebrow text.
export function accentText(hex) {
  const h = (hex || "").replace("#", "");
  if (h.length !== 6) return hex;
  const n = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const L = n.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
  if (lum < 0.3) return hex;
  const k = lum > 0.55 ? 0.55 : 0.7;
  return "#" + [0, 2, 4].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
}

// Pill button for header actions, in the app's accent.
export function PageAction({ children, onClick, accent = "#1A1814", variant = "primary", ariaLabel, disabled }) {
  const primary = variant === "primary";
  return (
    <button onClick={onClick} aria-label={ariaLabel} disabled={disabled} style={{
      fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, letterSpacing: -0.1, cursor: disabled ? "default" : "pointer",
      padding: "9px 18px", borderRadius: 980, opacity: disabled ? 0.5 : 1,
      background: primary ? accent : "rgba(0,0,0,0.05)", color: primary ? onAccent(accent) : "#1D1D1F",
      border: "none", whiteSpace: "nowrap",
    }}>{children}</button>
  );
}
