import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessagePage } from "@/components/layout/message-page";
import { TextLink } from "@/components/ui/button-link";
import { ContactList } from "@/components/ui/contact-list";
import { upcomingPages } from "@/config/upcoming";

type Props = PageProps<"/[...slug]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(upcomingPages).map((path) => ({ slug: path.split("/") }));
}

async function findPage(params: Props["params"]) {
  return upcomingPages[(await params).slug.join("/")];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await findPage(params);
  return { title: page?.title, description: page?.message, robots: { index: false } };
}

export default async function UpcomingPage({ params }: Props) {
  const page = await findPage(params);
  if (!page) notFound();

  return (
    <MessagePage title={page.title} message={page.message}>
      {page.showContact && <ContactList className="mt-10 max-w-md" />}
      <TextLink href="/" className="mt-10 self-start">Back to the homepage</TextLink>
    </MessagePage>
  );
}
