"use client";
import { useState, useEffect } from "react";
import { readDraft, themeFor, key, designs, type Draft } from "@/lib/design";
import { EventForm } from "./event-form";
import Link from "next/link";
export function DesignedEvent({ paid = false }: { paid?: boolean }) {
  const [draft, set] = useState<Draft | null | undefined>();
  useEffect(() => {
    set(readDraft());
  }, []);
  if (draft === undefined) return <p>Checking for a saved design…</p>;
  if (!draft)
    return (
      <>
        <Link className="underline block mb-4" href="/design">
          Design an event before continuing
        </Link>
        {paid && <EventForm mode="create" />}
      </>
    );
  return (
    <>
      <div className="p-5 mb-5 rounded-lg border space-y-2">
        <b>
          {draft.name} · {designs[draft.design][0]}
        </b>
        <p>{themeFor(draft).subheading_text}</p>
        <Link className="underline mr-6" href="/design">
          Edit design
        </Link>
        <button
          type="button"
          className="underline"
          onClick={() => {
            localStorage.removeItem(key);
            set(null);
          }}
        >
          Discard draft
        </button>
      </div>
      {paid && <EventForm mode="create" draft={draft} />}
    </>
  );
}
