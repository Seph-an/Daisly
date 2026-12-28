'use client';
import { FC, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import Link from 'next/link';

export const MenuItem: FC<{
  label: string;
  icon: ReactNode;
  path: string;
  onClick?: () => void;
}> = ({ label, icon, path, onClick }) => {
  const currentPath = usePathname();
  const isActive = currentPath === path || currentPath.startsWith(path + '/');

  const className = clsx(
    'group flex w-full min-w-0 shrink-0 flex-col items-center justify-center gap-[5px] h-[56px] minCustom:h-[62px] rounded-[12px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-btnPrimary',
    isActive
      ? 'text-textItemFocused bg-boxFocused'
      : 'text-textItemBlur hover:text-newTextColor'
  );

  const inner = (
    <>
      <span
        aria-hidden="true"
        className={clsx(
          'flex h-[24px] w-[24px] items-center justify-center [&>svg]:h-[22px] [&>svg]:w-[22px] motion-safe:transition-transform motion-safe:group-hover:-translate-y-[2px]',
          !isActive && 'text-[#00D9AB]'
        )}
      >
        {icon}
      </span>
      {/* Keep long translations within the rail. The title holds the full label. */}
      <div className="w-full shrink-0 truncate text-[11px] leading-[14px] text-center">
        {label}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button onClick={onClick} title={label} className={className}>
        {inner}
      </button>
    );
  }

  return (
    <Link
      prefetch={true}
      href={path}
      aria-current={isActive ? 'page' : undefined}
      title={label}
      {...(path.indexOf('http') === 0 && { target: '_blank' })}
      className={className}
    >
      {inner}
    </Link>
  );
};
