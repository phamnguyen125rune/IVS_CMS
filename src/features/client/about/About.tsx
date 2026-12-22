import { aboutService } from '@/services/about.service';

import AboutView from './AboutView';

export default async function About() {
  const data = await aboutService.getPublicAbout();
  return <AboutView data={data} />;
}
