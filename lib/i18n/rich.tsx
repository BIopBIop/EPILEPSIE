import { Fragment, type ReactNode } from "react";

// Texte traduit contenant des éléments React : chaque {nom} reçoit un nœud (mise en gras,
// lien…). La phrase reste entière dans le dictionnaire, chaque langue place les éléments
// où sa grammaire le demande.
//
//   rich(t.home.emergencyText, { samu: <strong>15</strong>, eu: <strong>112</strong> })
//
// Un {nom} absent de `nodes` reste écrit tel quel, comme avec format().
export function rich(template: string, nodes: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    if (name && Object.hasOwn(nodes, name)) return <Fragment key={index}>{nodes[name]}</Fragment>;
    return part;
  });
}
