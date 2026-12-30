import type { ReactNode } from "react";
export const PageAuth = ({ children }: { children: ReactNode }) => (
  <main className="auth"><div className="cadre-auth"><a href="/" className="mb-7 block w-fit"><img src="/img-monmenu/monmenu-logo.svg" alt="MonMenu, accueil" className="h-[42px]" /></a>{children}</div></main>
);
