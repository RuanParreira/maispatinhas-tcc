import { ShieldAlert } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { canAccessAdmin } from "@/auth/adminAccess";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function AdminGate() {
  const { user } = useAuth();
  if (canAccessAdmin(user)) return <Outlet />;

  return (
    <Empty variant="card">
      <EmptyHeader>
        <EmptyMedia variant="brand"><ShieldAlert /></EmptyMedia>
        <EmptyTitle>Acesso restrito</EmptyTitle>
        <EmptyDescription>Esta área é exclusiva para administradores.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link to="/adoptions">Voltar para Adotar</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
