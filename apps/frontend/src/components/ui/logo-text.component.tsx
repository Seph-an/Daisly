import { Logo } from '@gitroom/frontend/components/new-layout/logo';

export const LogoTextComponent = () => (
  <span className="inline-flex items-center gap-2">
    <Logo size={33} className="shrink-0" />
    <span aria-hidden="true" className="text-[22px] font-semibold tracking-tight">
      DaiselyPost
    </span>
  </span>
);
