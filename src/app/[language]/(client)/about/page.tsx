import type { Metadata } from 'next';
import AboutView from '@/components/pages/about/client/AboutView';
import { DEFAULT_ABOUT_DATA } from '@/components/pages/about/about.constants';
import { aboutService } from '@/services/about.service';

export const dynamic = 'force-dynamic';

async function fetchAboutPageData() {
  try {
    return await aboutService.getPublicAbout();
  } catch {
    return DEFAULT_ABOUT_DATA;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const data = await fetchAboutPageData();
  const title = data.settings.seoTitle || data.settings.heroTitle || 'Giới thiệu | CMS';
  const description = data.settings.seoDescription || data.settings.heroDescription || undefined;
  const ogImage = data.settings.seoOgImageUrl || undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function AboutPage() {
  const data = await fetchAboutPageData();
  return <AboutView data={data} />;
}
