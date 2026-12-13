import Link from "next/link";
import Image from "next/image";

export default function Brand() {
  return (
    <Link href="/">
      <Image src="/images/logo.png" alt="nodebench" width={170} height={25}
        className="w-[140px] sm:w-[170px] h-auto" priority />
    </Link>
  );
}
