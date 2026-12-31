"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "../wordmark";
import styles from "../home.module.css";
export default function Demo() {
  const [photos, set] = useState<string[]>([]);
  const [error, warn] = useState(false);
  useEffect(
    () => () => photos.forEach((url) => URL.revokeObjectURL(url)),
    [photos],
  );
  return (
    <div className={styles.studio}>
      <header>
        <Wordmark />
        <Link href="/design">Design my event →</Link>
      </header>
      <main className="text-center">
        <small>PRIVATE GUEST DEMO</small>
        <h1>Maya & Jordan</h1>
        <p className="mx-auto">
          Try adding up to six photos to our sample wedding. They stay on your
          device and disappear when you leave.
        </p>
        <label className="relative cursor-pointer focus-within:ring-2 rounded-full w-fit mx-auto">
          <span className={styles.cta}>
            {photos.length ? "Choose different photos" : "Choose photos"}
          </span>
          <input
            aria-label="Choose photos"
            className="absolute inset-0 opacity-0 cursor-pointer"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = "";
              if (!files.length) return;
              if (
                files.length > 6 ||
                files.some(
                  (f) =>
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      f.type,
                    ) || f.size > 20 * 1024 * 1024,
                )
              ) {
                warn(true);
                return;
              }
              warn(false);
              set(files.map((file) => URL.createObjectURL(file)));
            }}
          />
        </label>
        {error && (
          <div role="alert">
            Choose up to six JPEG, PNG or WebP photos, each under 20 MB.
          </div>
        )}
        {!!photos.length && (
          <div role="status">
            Preview only ·{" "}
            <button
              className="underline"
              onClick={() => {
                warn(false);
                set([]);
              }}
            >
              Clear my photos
            </button>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-8">
          {[
            ...photos,
            "/marketing/table.jpg",
            "/marketing/celebration.jpg",
            "/marketing/together.jpg",
          ].map((url, i) => (
            <Image
              key={url}
              alt={i < photos.length ? "Your preview" : "Sample celebration"}
              className="w-full aspect-square rounded-xl object-cover"
              width={350}
              height={350}
              unoptimized
              src={url}
              onError={() => warn(true)}
            />
          ))}
        </div>
        <Link href="/design" className={styles.cta}>
          Create my own gallery
        </Link>
      </main>
    </div>
  );
}
