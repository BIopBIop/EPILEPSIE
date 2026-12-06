"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/lib/i18n/I18nProvider";

type ArticleReaderProps = {
  title: string;
  sourceName: string;
  contentHtml: string; // HTML déjà nettoyé côté serveur
  url: string;
  imageUrl: string | null;
  imageAlt: string;
};

// Mise en forme maison du contenu : le HTML des sites sources est nettoyé (classes et
// styles supprimés), on le stylise donc ici avec les jetons de couleur du thème.
const CONTENT_CLASSES = [
  "text-base leading-7 text-ink",
  "[&>*+*]:mt-4",
  "[&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold",
  "[&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold",
  "[&_h4]:mt-4 [&_h4]:text-lg [&_h4]:font-semibold",
  "[&_a]:font-medium [&_a]:text-brand-text [&_a]:underline",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mt-1",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-brand-line [&_blockquote]:pl-4 [&_blockquote]:italic",
  "[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg",
  "[&_figcaption]:mt-2 [&_figcaption]:text-sm [&_figcaption]:text-ink-muted",
  "[&_table]:block [&_table]:overflow-x-auto [&_table]:text-sm",
  "[&_th]:border [&_th]:border-line [&_th]:p-2 [&_td]:border [&_td]:border-line [&_td]:p-2",
  "[&_hr]:border-line",
].join(" ");

export default function ArticleReader({
  title,
  sourceName,
  contentHtml,
  url,
  imageUrl,
  imageAlt,
}: ArticleReaderProps) {
  const [open, setOpen] = useState(false);
  const { t, format } = useI18n();
  const ar = t.information.articles;

  return (
    <>
      <Button size="sm" icon="book" className="w-fit" onClick={() => setOpen(true)}>
        {ar.read}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        eyebrow={sourceName}
        closeLabel={ar.close}
      >
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={imageAlt}
            referrerPolicy="no-referrer"
            className="max-h-72 w-full rounded-lg object-cover"
          />
        )}

        <div
          lang="fr"
          className={CONTENT_CLASSES}
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-text underline underline-offset-4"
        >
          {format(ar.readOn, { source: sourceName })}
          <Icon name="external" />
          <span className="sr-only">{t.information.newTab}</span>
        </a>
      </Dialog>
    </>
  );
}