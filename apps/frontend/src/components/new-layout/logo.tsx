import Image from 'next/image';

export const Logo = ({ size = 60, className = 'mt-[8px]' }) => (
  <Image
    src="/digital-daisy.png"
    alt="DaiselyPost"
    width={size}
    height={size}
    className={className}
    unoptimized
  />
);
