import Link from "next/link";
import Image from "next/image";
export function Wordmark() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight"
    >
      <Image alt="" src="/mark.svg" width={36} height={36} unoptimized />
      QRPhoto
    </Link>
  );
}
