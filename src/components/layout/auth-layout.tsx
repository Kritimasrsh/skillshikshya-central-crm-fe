import { Logo } from "@/components/layout/logo";

/**
 * Sign-in layout: a dark green brand panel on the left (desktop only) and the
 * form on a pale mint panel on the right.
 */
export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full">
      <div className="login-brand-panel relative hidden w-[40%] flex-col items-center justify-between overflow-hidden p-12 lg:flex">
        <div className="login-gradient" />
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
          <Logo markOnly className="h-20 text-white" />
          <p className="font-heading text-center text-3xl font-semibold tracking-tight text-white">
            SkillShikshya Central
          </p>
        </div>
        <p className="relative z-10 text-xs text-white/40">&copy; {new Date().getFullYear()} Skill Shikshya Pvt. Ltd.</p>
      </div>

      <div className="flex flex-1 items-center justify-center bg-[#f7fffc] px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center gap-2 lg:hidden">
            <Logo markOnly className="text-primary-600 h-12" />
            <p className="font-heading text-xl font-semibold tracking-tight text-[#26272c]">SkillShikshya Central</p>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl leading-8 font-semibold tracking-[-0.48px] text-[#26272c]">{title}</h1>
            {description && <p className="font-general-sans mt-1.5 text-sm text-[#676a79]">{description}</p>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}

