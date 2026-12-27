import "server-only";
import type { StaticImageData } from "next/image";
import { palette } from "@/config/palette";
import { site } from "@/config/site";

const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type Letter = { title: string; hello: string | null; text: string[]; button: { label: string; href: string }; photo: StaticImageData | null; foot: string };

/** An email in AFSAIRA's look. Tables and inline styles, because email programs understand little else. */
export function letter({ title, hello, text, button, photo, foot }: Letter) {
  const paragraphs = [...(hello ? [hello] : []), ...text];
  // Asked for through our own image service, which gives a JPEG to programs that cannot show WebP
  const picture = photo && `${site.url}/_next/image?url=${encodeURIComponent(photo.src)}&w=1080&q=75`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${safe(title)}</title></head>
<body style="margin:0;padding:0;background:${palette.ivory};color:${palette.charcoal};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${palette.ivory}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${palette.white}">
<tr><td align="center" style="padding:28px 24px 22px;font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:3px;color:${palette.aubergine}">AFSAIRA</td></tr>
${picture ? `<tr><td><img src="${safe(picture)}" width="560" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ""}
<tr><td style="padding:32px 32px 12px"><h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.25;color:${palette.charcoal}">${safe(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 16px">${safe(p)}</p>`).join("\n")}
<p style="margin:28px 0 24px"><a href="${safe(button.href)}" style="display:inline-block;background:${palette.aubergine};color:${palette.white};text-decoration:none;padding:14px 26px;font-weight:600">${safe(button.label)}</a></p></td></tr>
<tr><td style="padding:20px 32px 30px;border-top:1px dashed ${palette.gold};font-size:14px;color:#6a5b61">${safe(foot)}</td></tr>
</table></td></tr></table></body></html>`;
  return { html, text: `${[title, ...paragraphs, `${button.label}: ${button.href}`, foot].join("\n\n")}\n` };
}
