import Image from "next/image";

interface MerchantLogoProps {
  src?: string | null;
  alt: string;
  size?: number;
  className?: string;
}

export function MerchantLogo({
  src,
  alt,
  size = 48,
  className,
}: MerchantLogoProps) {
  const resolvedSrc = src && src.trim().length > 0 ? src : "/placeholder-logo.svg";

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      width={size}
      height={size}
      sizes={`${size}px`}
      className={className}
    />
  );
}

export default MerchantLogo;
