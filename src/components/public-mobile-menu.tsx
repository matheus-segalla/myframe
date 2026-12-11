"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, Camera, Menu, ShoppingBag } from "lucide-react";
import { Modal } from "@/components/ui/modal";

export function PublicMobileMenu({
  activeRoute,
}: {
  activeRoute?: "home" | "events" | "orders";
}) {
  const [open, setOpen] = useState(false);

  const items = [
    {
      href: "/eventos",
      label: "Eventos",
      icon: Calendar,
      active: activeRoute === "events",
    },
    {
      href: "/meus-pedidos",
      label: "Meus pedidos",
      icon: ShoppingBag,
      active: activeRoute === "orders",
    },
    {
      href: "/cadastro-fotografo",
      label: "Sou fotógrafo",
      icon: Camera,
      active: false,
    },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menu de navegação"
        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-secondary/70 text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
      >
        <Menu className="h-4 w-4" />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        variant="drawer"
        title="Menu"
        description="Navegue pela vitrine MyFrame"
      >
        <nav className="flex flex-col gap-1.5 p-4" aria-label="Menu mobile">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors duration-150 ease-out ${
                  item.active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </Modal>
    </>
  );
}
