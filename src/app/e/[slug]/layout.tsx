import Link from "next/link";
import { notFound } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveTheme } from "@/lib/brands";
import { Menu } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Event, BrandKey, BrandTheme } from "@/types";

export default async function EventLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <h1 className="text-4xl font-bold text-muted-foreground">Setup Required</h1>
          <p className="text-muted-foreground">
            Supabase is not configured. Please set up your environment variables
            to view events.
          </p>
        </div>
      </div>
    );
  }

  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", slug)
    .single<Event>();

  if (!event) notFound();

  const theme = resolveTheme(
    event.brand_key as BrandKey,
    event.theme as Partial<BrandTheme>
  );

  const blurValue = theme.background_blur ?? 0;
  const opacityValue = (theme.background_opacity ?? 50) / 100;
  // Convert hex background color to RGB for the overlay with opacity
  const bgColor = theme.background_color || "#FFFFFF";

  const fontMap: Record<string, string> = {
    "Playfair Display": "var(--font-playfair)",
    "Source Sans Pro": "var(--font-source-sans)",
    "Cormorant Garamond": "var(--font-cormorant)",
    "Inter": "var(--font-inter)",
    "Sacramento": "var(--font-sacramento)",
    "Geist": "var(--font-geist-sans)",
    "Alex Brush": "var(--font-alex-brush)",
    "Montserrat": "var(--font-montserrat)",
    "Lora": "var(--font-lora)",
    "Open Sans": "var(--font-open-sans)",
    "Cinzel": "var(--font-cinzel)",
    "Lato": "var(--font-lato)",
  };

  const headingFont = fontMap[theme.heading_font || "Playfair Display"] || "serif";
  const bodyFont = fontMap[theme.body_font || "Inter"] || "sans-serif";

  return (
    <div
      className="min-h-screen relative"
      style={
        {
          "--event-primary": theme.primary_color,
          "--event-accent": theme.accent_color,
          "--event-bg": bgColor,
          "--event-heading-font": headingFont,
          "--event-body-font": bodyFont,
          backgroundColor: "var(--event-bg)",
          fontFamily: "var(--event-body-font)",
        } as React.CSSProperties
      }
    >
      {/* Background Image Layer */}
      {theme.background_url && (
        <div className="fixed inset-0 z-0">
          <img
            src={theme.background_url}
            alt=""
            className={`w-full h-full ${theme.background_fit === "contain" ? "object-contain" : "object-cover"}`}
            style={{ filter: `blur(${blurValue}px)` }}
          />
          {/* Subtle overlay to ensure text readability */}
          <div 
            className="absolute inset-0" 
            style={{ 
              backgroundColor: bgColor,
              opacity: opacityValue 
            }} 
          />
        </div>
      )}

      <div className="min-h-screen flex flex-col relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 w-full bg-[var(--event-bg)]/80 backdrop-blur-md border-b border-muted/20 shadow-sm transition-all duration-300">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-row sm:flex-col items-center justify-between sm:justify-center py-3 sm:pt-8 sm:pb-4 gap-0 sm:gap-6">
            {theme.logo_url && (
              <Link href={`/e/${slug}`} className="transition-transform hover:scale-105">
                <div className={`relative overflow-hidden flex items-center justify-center bg-white shadow-sm h-12 w-12 sm:h-32 sm:w-32 ${theme.logo_rounded ? 'rounded-full' : 'rounded-lg p-1.5 sm:p-4'}`}>
                  <img
                    src={theme.logo_url}
                    alt="Event logo"
                    className={theme.logo_rounded ? 'h-full w-full object-cover' : 'max-h-full max-w-full object-contain'}
                  />
                </div>
              </Link>
            )}
            
            {/* Desktop Nav */}
            <nav className="hidden sm:flex items-center gap-1 sm:gap-4 text-sm font-medium">
              <Link 
                href={`/e/${slug}`} 
                className="px-3 py-1.5 rounded-full transition-colors hover:bg-muted/50"
                style={{ color: "var(--event-accent)" }}
              >
                Home
              </Link>
              {event.gallery_enabled && (
                <Link 
                  href={`/e/${slug}/gallery`} 
                  className="px-3 py-1.5 rounded-full transition-colors hover:bg-muted/50"
                  style={{ color: "var(--event-accent)" }}
                >
                  Gallery
                </Link>
              )}
              {event.guest_book_enabled && (
                <Link 
                  href={`/e/${slug}/guest-book`} 
                  className="px-3 py-1.5 rounded-full transition-colors hover:bg-muted/50"
                  style={{ color: "var(--event-accent)" }}
                >
                  Guest Book
                </Link>
              )}
            </nav>

            {/* Mobile Nav Trigger */}
            <div className="sm:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button 
                    className="p-2 rounded-full transition-colors hover:bg-muted/50 outline-none"
                    style={{ color: "var(--event-accent)" }}
                  >
                    <Menu className="h-6 w-6" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-2xl p-2 bg-[var(--event-bg)] border-muted/30 shadow-xl">
                  <DropdownMenuItem asChild className="rounded-xl focus:bg-muted/50">
                    <Link href={`/e/${slug}`} className="w-full flex items-center py-3 px-2 font-medium" style={{ color: "var(--event-accent)" }}>
                      Home
                    </Link>
                  </DropdownMenuItem>
                  {event.gallery_enabled && (
                    <DropdownMenuItem asChild className="rounded-xl focus:bg-muted/50">
                      <Link href={`/e/${slug}/gallery`} className="w-full flex items-center py-3 px-2 font-medium" style={{ color: "var(--event-accent)" }}>
                        Gallery
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {event.guest_book_enabled && (
                    <DropdownMenuItem asChild className="rounded-xl focus:bg-muted/50">
                      <Link href={`/e/${slug}/guest-book`} className="w-full flex items-center py-3 px-2 font-medium" style={{ color: "var(--event-accent)" }}>
                        Guest Book
                      </Link>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 flex flex-col">{children}</main>

        {/* Footer disclaimer */}
        {theme.disclaimer_text && (
          <footer className="p-4 text-center">
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {theme.disclaimer_text}
            </p>
          </footer>
        )}
      </div>
    </div>
  );
}
