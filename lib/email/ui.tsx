import type { CSSProperties, ReactNode } from "react";

/*
 * Launchpad's email design: the app's warm paper, a white card, ink text
 * and the orange accent. Built from tables and inline styles, the only
 * layout every mail app (Gmail, Outlook, Apple Mail) renders the same.
 * System fonts: mail apps ignore web fonts, and Nohemi is not ours to send.
 */

export const color = {
  paper: "#fdfaf5",
  surface: "#ffffff",
  sand: "#f4eee4",
  line: "#ebe4d8",
  ink: "#1a1613",
  muted: "#5f574f",
  accent: "#c2410c",
  accentStrong: "#9a3412",
  accentSoft: "#ffedd8",
  success: "#177a4f",
  successSoft: "#e4f5ec",
  glow1: "#ffcfa3",
  glow2: "#ffe6ad",
  glow3: "#ffd3dc",
};

export const font =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
export const mono =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

const table = {
  role: "presentation",
  cellPadding: 0,
  cellSpacing: 0,
  border: 0,
} as const;

/** The whole email: preview line, wordmark, card and footer. */
export function EmailLayout({
  preview,
  label,
  children,
  footer,
}: {
  /** The line mail apps show next to the subject. */
  preview: string;
  /** A word or two at the top right, e.g. "Sign in". */
  label: string;
  children: ReactNode;
  /** Why the student got this email. */
  footer: string;
}) {
  return (
    <html lang="en">
      {/* An email, not a page: next/head does not apply. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Light only: the design stays as drawn where mail apps allow. */}
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>{preview}</title>
        {/* Phones: more room for the text. Apps without <style> keep the
            desktop spacing, which still works. */}
        <style>{`@media only screen and (max-width: 480px) {
  .card { padding: 30px 22px 28px !important; }
  .heading { font-size: 26px !important; line-height: 32px !important; }
}`}</style>
      </head>
      <body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: color.paper,
          fontFamily: font,
          color: color.ink,
          WebkitTextSizeAdjust: "100%",
        }}
      >
        {/* The preview line, hidden in the email itself. */}
        <div
          style={{
            display: "none",
            maxHeight: 0,
            overflow: "hidden",
            opacity: 0,
            fontSize: 1,
            lineHeight: "1px",
            color: color.paper,
          }}
        >
          {preview}
          {" ‌ ".repeat(60)}
        </div>

        <table {...table} width="100%" style={{ backgroundColor: color.paper }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "40px 16px 48px" }}>
                <table
                  {...table}
                  width="100%"
                  style={{ maxWidth: 560, width: "100%" }}
                >
                  <tbody>
                    {/* Wordmark and label. */}
                    <tr>
                      <td style={{ padding: "0 8px 20px" }}>
                        <table {...table} width="100%">
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  fontSize: 22,
                                  fontWeight: 650,
                                  letterSpacing: "-0.03em",
                                  color: color.ink,
                                }}
                              >
                                <span style={{ color: color.accent }}>●</span>{" "}
                                Launchpad
                              </td>
                              <td
                                align="right"
                                style={{
                                  fontSize: 12,
                                  letterSpacing: "0.12em",
                                  textTransform: "uppercase",
                                  color: color.muted,
                                }}
                              >
                                {label}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>

                    {/* The card, with the app's glow along its top. */}
                    <tr>
                      <td
                        style={{
                          backgroundColor: color.surface,
                          border: `1px solid ${color.line}`,
                          borderRadius: 28,
                          overflow: "hidden",
                        }}
                      >
                        <table {...table} width="100%">
                          <tbody>
                            <tr>
                              <td
                                height={6}
                                style={{
                                  height: 6,
                                  lineHeight: "6px",
                                  fontSize: 0,
                                  backgroundColor: color.glow1,
                                  backgroundImage: `linear-gradient(90deg, ${color.glow2}, ${color.glow1}, ${color.glow3})`,
                                  borderRadius: "28px 28px 0 0",
                                }}
                              >
                                &nbsp;
                              </td>
                            </tr>
                            <tr>
                              <td
                                className="card"
                                style={{ padding: "40px 40px 36px" }}
                              >
                                {children}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>

                    {/* Footer. */}
                    <tr>
                      <td
                        align="center"
                        style={{
                          padding: "28px 24px 0",
                          fontSize: 12,
                          lineHeight: "20px",
                          color: color.muted,
                        }}
                      >
                        {footer}
                        <br />
                        Launchpad · Job-ready, for computer-science graduates
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

/** A small line above the heading, in the accent colour. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p
      style={{
        margin: "0 0 12px",
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: color.accent,
      }}
    >
      {children}
    </p>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1
      className="heading"
      style={{
        margin: "0 0 16px",
        fontSize: 30,
        lineHeight: "36px",
        fontWeight: 650,
        letterSpacing: "-0.025em",
        color: color.ink,
      }}
    >
      {children}
    </h1>
  );
}

export function Paragraph({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <p
      style={{
        margin: "0 0 16px",
        fontSize: 16,
        lineHeight: "26px",
        color: color.muted,
        ...style,
      }}
    >
      {children}
    </p>
  );
}

/** A button every mail app draws: a link inside a coloured cell. */
export function Button({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <table {...table} style={{ margin: "28px 0 8px" }}>
      <tbody>
        <tr>
          <td
            style={{
              backgroundColor: color.accent,
              borderRadius: 999,
            }}
          >
            <a
              href={href}
              target="_blank"
              style={{
                display: "inline-block",
                padding: "15px 30px",
                fontSize: 16,
                fontWeight: 600,
                lineHeight: "20px",
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 999,
              }}
            >
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function Small({ children }: { children: ReactNode }) {
  return (
    <p
      style={{
        margin: "0 0 12px",
        fontSize: 13,
        lineHeight: "20px",
        color: color.muted,
      }}
    >
      {children}
    </p>
  );
}

export function Divider() {
  return (
    <table {...table} width="100%" style={{ margin: "28px 0 24px" }}>
      <tbody>
        <tr>
          <td
            style={{
              borderTop: `1px solid ${color.line}`,
              fontSize: 0,
              lineHeight: 0,
            }}
          >
            &nbsp;
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** The link written out, for when the button does not work. */
export function FallbackLink({ href }: { href: string }) {
  return (
    <>
      <Small>Button not working? Paste this link into your browser:</Small>
      <p
        style={{
          margin: 0,
          fontFamily: mono,
          fontSize: 12,
          lineHeight: "18px",
          wordBreak: "break-all",
        }}
      >
        <a href={href} style={{ color: color.accentStrong }}>
          {href}
        </a>
      </p>
    </>
  );
}

/** A one-time code, large and spaced out. */
export function Code({ children }: { children: string }) {
  return (
    <table {...table} style={{ margin: "24px 0 8px" }}>
      <tbody>
        <tr>
          <td
            style={{
              backgroundColor: color.sand,
              borderRadius: 16,
              // Letter spacing also follows the last digit: less on the right.
              padding: "16px 15px 16px 24px",
              fontFamily: mono,
              fontSize: 30,
              fontWeight: 600,
              letterSpacing: "0.3em",
              color: color.ink,
            }}
          >
            {children}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Numbered steps: a soft circle, a title and a line. */
export function Steps({
  items,
}: {
  items: { title: string; text: string; href?: string }[];
}) {
  return (
    <table {...table} width="100%" style={{ margin: "8px 0 4px" }}>
      <tbody>
        {items.map((item, index) => (
          <tr key={item.title}>
            <td width={44} valign="top" style={{ width: 44, paddingTop: 14 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  backgroundColor: color.accentSoft,
                  color: color.accentStrong,
                  fontSize: 14,
                  fontWeight: 650,
                  lineHeight: "30px",
                  textAlign: "center",
                }}
              >
                {index + 1}
              </div>
            </td>
            <td
              style={{
                padding: "14px 0",
                borderBottom:
                  index < items.length - 1 ? `1px solid ${color.line}` : "none",
              }}
            >
              <p
                style={{
                  margin: "0 0 2px",
                  fontSize: 16,
                  lineHeight: "24px",
                  fontWeight: 600,
                  color: color.ink,
                }}
              >
                {item.href ? (
                  <a
                    href={item.href}
                    style={{ color: color.ink, textDecoration: "none" }}
                  >
                    {item.title} →
                  </a>
                ) : (
                  item.title
                )}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  lineHeight: "22px",
                  color: color.muted,
                }}
              >
                {item.text}
              </p>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A soft box of label-value rows, like a receipt. */
export function Summary({ rows }: { rows: [string, string][] }) {
  return (
    <table
      {...table}
      width="100%"
      style={{
        margin: "24px 0 8px",
        backgroundColor: color.sand,
        borderRadius: 18,
      }}
    >
      <tbody>
        {rows.map(([label, value], index) => (
          <tr key={label}>
            <td
              style={{
                padding: `${index === 0 ? 18 : 8}px 20px ${index === rows.length - 1 ? 18 : 8}px`,
                fontSize: 14,
                color: color.muted,
              }}
            >
              {label}
            </td>
            <td
              align="right"
              style={{
                padding: `${index === 0 ? 18 : 8}px 20px ${index === rows.length - 1 ? 18 : 8}px`,
                fontSize: 14,
                fontWeight: 600,
                color: color.ink,
              }}
            >
              {value}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A list with the accent's check marks. */
export function Checklist({ items }: { items: string[] }) {
  return (
    <table {...table} width="100%" style={{ margin: "4px 0 8px" }}>
      <tbody>
        {items.map((item) => (
          <tr key={item}>
            <td
              width={28}
              valign="top"
              style={{
                width: 28,
                padding: "5px 0",
                fontSize: 15,
                lineHeight: "24px",
                fontWeight: 700,
                color: color.success,
              }}
            >
              ✓
            </td>
            <td
              style={{
                padding: "5px 0",
                fontSize: 15,
                lineHeight: "24px",
                color: color.ink,
              }}
            >
              {item}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
