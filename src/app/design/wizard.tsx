"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Wordmark } from "../wordmark";
import styles from "../home.module.css";
import {
  designs,
  occasions,
  key,
  readDraft,
  themeFor,
  type Draft,
} from "@/lib/design";
import { CONTACT_URL } from "@/lib/site";
import { EVENT_PRICE } from "@/lib/event-price";
const initial: Draft = {
  occasion: "Wedding",
  name: "",
  date: "",
  design: 0,
  welcome: "We’d love to see your favorite moments.",
  gallery: false,
  saved: 0,
};
export function Wizard({ enabled }: { enabled: boolean }) {
  const [d, set] = useState(initial);
  const [step, go] = useState(0);
  const [error, warn] = useState("");
  useEffect(() => {
    const stored = readDraft();
    if (stored) set(stored);
  }, []);
  const theme = themeFor(d);
  function change(fields: Partial<Draft>) {
    set({ ...d, ...fields });
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ ...d, saved: Date.now() }));
      warn("");
      return true;
    } catch {
      warn("Allow browser storage to keep your design through checkout.");
      return false;
    }
  }
  return (
    <div className={styles.studio}>
      <header>
        <Wordmark />
        <Link href="/help">Need help?</Link>
      </header>
      <main>
        <small>STEP {step + 1} OF 4</small>
        <h1>
          {
            [
              "What’s the occasion?",
              "Choose a look",
              "Welcome your guests",
              "Your guest preview",
            ][step]
          }
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!save()) return;
            if (step === 3) {
              window.location.assign(
                enabled ? "/admin/events/new" : CONTACT_URL,
              );
              return;
            }
            go(step + 1);
            window.scrollTo(0, 0);
          }}
        >
          {step === 0 && (
            <>
              <label>
                Event type
                <select
                  value={d.occasion}
                  onChange={(e) =>
                    change({
                      occasion: e.target.value,
                      design: (e.target.selectedIndex * 2) % 20,
                    })
                  }
                >
                  {occasions.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label>
                Event name
                <input
                  value={d.name}
                  maxLength={80}
                  required
                  pattern=".*\S.*"
                  placeholder="Maya & Jordan"
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <label>
                Event date (optional)
                <input
                  type="date"
                  min="1900-01-01"
                  max="9999-12-31"
                  value={d.date}
                  onChange={(e) => change({ date: e.target.value })}
                />
              </label>
              <p>
                The date appears in your greeting. You can set upload times
                separately after publishing.
              </p>
            </>
          )}
          {step === 1 && (
            <div className={styles.swatches}>
              {designs.map(([title, bg, ink, , font], i) => (
                <button
                  key={title}
                  type="button"
                  aria-pressed={d.design === i}
                  onClick={() => change({ design: i })}
                  style={{ background: "#" + bg, color: "#" + ink }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-" + font + ")",
                      fontSize: 32,
                    }}
                  >
                    Aa
                  </span>
                  <span className="text-sm">{title}</span>
                </button>
              ))}
            </div>
          )}
          {step === 2 && (
            <>
              <label>
                Welcome message
                <textarea
                  required
                  maxLength={140}
                  value={d.welcome}
                  onChange={(e) => change({ welcome: e.target.value })}
                />
              </label>
              <label>
                Photo visibility
                <select
                  value={Number(d.gallery)}
                  onChange={(e) => change({ gallery: e.target.value === "1" })}
                >
                  <option value="0">Host only</option>
                  <option value="1">Anyone with the event link</option>
                </select>
              </label>
              <p>
                Anyone with the link can upload. Add a passcode in event
                settings before sharing if needed.
              </p>
            </>
          )}
          {step === 3 && (
            <>
              <div
                className={styles.preview}
                style={{
                  background: theme.background_color,
                  color: theme.accent_color,
                  fontFamily: "var(--font-" + designs[d.design][4] + ")",
                }}
              >
                <h2>{theme.heading_text}</h2>
                <p>{theme.subheading_text}</p>
                <div
                  style={{
                    background: theme.accent_color,
                    color: theme.primary_color,
                  }}
                  className="rounded-full py-4 font-sans"
                >
                  Upload Photos
                </div>
                {d.gallery && (
                  <div className="mt-4 font-sans">View Gallery</div>
                )}
              </div>
              <p>
                {enabled
                  ? "Sign in or create a host account, then pay " +
                    EVENT_PRICE +
                    " once and confirm your event link."
                  : "Online checkout is unavailable. Email us to arrange your event."}{" "}
                Keep using this browser so your design follows you through
                setup.
              </p>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            {step > 0 && (
              <button type="button" onClick={() => go(step - 1)}>
                Back
              </button>
            )}
            <button
              className={styles.cta}
              disabled={step === 2 && !d.welcome.trim()}
              type="submit"
            >
              {
                [
                  "Choose design",
                  "Personalize",
                  "Preview event",
                  enabled ? "Continue to host setup" : "Contact QRPhoto",
                ][step]
              }
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(key);
                set(initial);
                go(0);
              }}
            >
              Start over
            </button>
          </div>
          <div className="text-xs mt-6">
            Each step saves a draft in this browser for up to seven days. Start
            over to clear it.
          </div>
        </form>
      </main>
    </div>
  );
}
