import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

// Area de quem entrou com uma conta. A sessao fica no navegador, por isso nao e renderizada no servidor.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: isAdmin } = await supabase.rpc("registrar_acesso");
    return { isAdmin: isAdmin === true, email: data.user.email ?? "", userId: data.user.id };
  },
  component: () => <Outlet />,
});