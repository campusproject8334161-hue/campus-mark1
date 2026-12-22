import { Hero } from '../../components/common/Page';
import Gallery from '../../components/common/Gallery';
import { gallery } from '../../data/collegeData';
import { links } from '../../data/officialData';

export default function GalleryPage() {
  return <><Hero title="Gallery" /><section className="wrap py-12"><Gallery photos={gallery} className="grid auto-rows-[200px] gap-3 sm:grid-cols-2 lg:grid-cols-3" /><a className="mt-8 inline-block text-brand underline" href={links.officialGallery} target="_blank" rel="noreferrer">View the official college gallery</a></section></>;
}
