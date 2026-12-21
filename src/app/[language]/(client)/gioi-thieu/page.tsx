import { redirect } from 'next/navigation';

export default async function LegacyAboutRedirect({
  params,
}: {
  params: Promise<{ language: string }>;
}) {
  const { language } = await params;
  redirect(`/${language}/about`);
}
