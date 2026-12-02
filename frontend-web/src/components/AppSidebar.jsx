import {
  Bookmark,
  Heart,
  HandHeart,
  LogOut,
  MapPin,
  PartyPopper,
  FileText,
  MessageSquare,
  User,
  Settings,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/logo.png";
import { useAuth } from "@/auth/useAuth";
import { canAccessAdmin } from "@/auth/adminAccess";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { initialsOf } from "@/lib/initials";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";

// O link do perfil depende do usuário logado, por isso os grupos são montados a partir do id.
const navGroups = (userId, unreadMessages, isAdmin) => [
  {
    label: "Principal",
    items: [
      { title: "Adotar", url: "/adoptions", icon: Heart },
      { title: "Pets perdidos", url: "/lost", icon: MapPin },
      { title: "Reencontros", url: "/reunions", icon: PartyPopper },
    ],
  },
  {
    label: "Gerenciar",
    items: [
      {
        title: "Meus anúncios",
        url: "/my-posts",
        icon: FileText,
        activeOn: ["/posts/create", "/posts/:id/edit"],
      },
      { title: "Favoritos", url: "/favorites", icon: Bookmark },
      { title: "Minhas adoções", url: "/my-adoptions", icon: HandHeart },
      {
        title: "Mensagens",
        url: "/messages",
        icon: MessageSquare,
        badge: unreadMessages,
      },
    ],
  },
  {
    label: "Conta",
    items: [
      { title: "Meu perfil", url: `/users/${userId}`, icon: User },
      { title: "Configurações", url: "/settings", icon: Settings },
    ],
  },
  ...(isAdmin
    ? [
        {
          label: "Administração",
          items: [
            { title: "Painel administrativo", url: "/admin", icon: LayoutDashboard },
            {
              title: "Moderação de anúncios",
              url: "/admin/moderation",
              icon: ShieldCheck,
              activeOn: ["/admin/moderation/:id"],
            },
          ],
        },
      ]
    : []),
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const unreadMessages = useUnreadMessages(user?.id);

  const initials = user?.name ? initialsOf(user.name) : "US";

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="pt-4 pb-2">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:flex-col">
          <Link
            to="/home"
            aria-label="Mais Patinhas"
            className="flex min-w-0 items-center gap-2.5 rounded-md ring-sidebar-ring outline-hidden focus-visible:ring-2"
          >
            <img src={logo} alt="" className="size-8 shrink-0" />
            <span className="font-heading text-xl leading-none whitespace-nowrap group-data-[collapsible=icon]:hidden">
              Mais Patinhas
            </span>
          </Link>
          <SidebarTrigger className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:size-8" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {navGroups(user?.id, unreadMessages, canAccessAdmin(user)).map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[0.6875rem] font-semibold tracking-wider text-sidebar-foreground/70 uppercase group-data-[collapsible=icon]:pointer-events-none">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={
                        location.pathname === item.url ||
                        item.activeOn?.some((pattern) =>
                          matchPath(pattern, location.pathname),
                        )
                      }
                      tooltip={item.title}
                      className="h-9 font-medium text-sidebar-foreground/80 transition-colors data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:hover:bg-primary data-active:hover:text-primary-foreground"
                    >
                      <Link to={item.url}>
                        <item.icon data-icon="inline-start" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.badge > 0 && (
                      <SidebarMenuBadge
                        aria-label={`${item.badge} não lidas`}
                        className="top-1/2 right-2 h-5 peer-data-[size=default]/menu-button:top-1/2 min-w-5 -translate-y-1/2 rounded-full bg-primary/20 px-1.5 text-[0.6875rem] leading-none font-semibold text-foreground peer-data-active/menu-button:bg-primary-foreground/15 peer-data-active/menu-button:text-primary-foreground"
                      >
                        {item.badge > 99 ? "99+" : item.badge}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border py-3">
        <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-2">
          <Avatar className="size-8 shrink-0">
            {user?.avatar_url && <AvatarImage src={user.avatar_url} alt="" />}
            <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-medium">
              {user?.name ?? "Usuário"}
            </span>
            {user?.email && (
              <span className="truncate text-xs text-sidebar-foreground/70">
                {user.email}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleLogout}
            aria-label="Sair"
            title="Sair"
            className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:size-8"
          >
            <LogOut />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
