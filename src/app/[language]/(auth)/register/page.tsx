import { redirect } from 'next/navigation';

export default async function RegisterRedirectPage({
  params,
}: {
  params: Promise<{ language: string }>;
}) {
  const { language } = await params;
  redirect(`/${language || 'vi'}/dang-ky`);
}
