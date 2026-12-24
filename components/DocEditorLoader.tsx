"use client";

import dynamic from "next/dynamic";

// O editor do BlockNote acessa `window` durante a criação, então não pode rodar durante o SSR do Next.
// `ssr: false` só funciona dentro de um componente cliente, por isso usamos este módulo intermediário —
// os server components (página do workspace e páginas compartilhadas) importam daqui.
export const DocEditor = dynamic(() => import("@/components/DocEditor").then((m) => m.DocEditor), {
  ssr: false,
});

/* export const DocViewer = dynamic(() => import("@/components/DocViewer").then((m) => m.DocViewer), {
  ssr: false,
}); */