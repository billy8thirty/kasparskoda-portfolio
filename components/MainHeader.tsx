import Link from "next/link";
import NavLinks from "@/components/NavLinks";

export default function MainHeader({ logo, logoSize }: { logo: string; logoSize?: { width: number; height: number } | null }) {
  return (
    <header box-="round" shear-="top">
      <div className="flex justify-end">
        <span>Navigation</span>
      </div>
      <div className="content flex justify-between items-center gap-[2ch]">
        <Link href="/" className="flex items-center gap-[1ch] min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={logoSize?.width} height={logoSize?.height} className="block h-[2lh] w-auto shrink-0" />
          <h1 className="truncate">Kaspar Skoda</h1>
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
