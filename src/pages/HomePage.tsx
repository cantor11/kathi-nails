import { useEffect, useState } from 'react';
import type { BookingPreset } from '../types/kathi';
import { getConsent } from '../lib/analytics';
import { useGsapScrollReveals } from '../lib/gsapScroll';
import { useSmoothScroll } from '../lib/smoothScroll';
import { initGlobalSfx } from '../lib/soundFx';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { IntroCurtain } from '../components/IntroCurtain';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { HorizontalAtelierTrack } from '../components/HorizontalAtelierTrack';
import { PortfolioGallery } from '../components/PortfolioGallery';
import { ServicesShowcase } from '../components/ServicesShowcase';
import { NailStudioSection } from '../components/NailStudioSection';
import { StudioAndDomicilio } from '../components/StudioAndDomicilio';
import { FinalCtaFooter } from '../components/FinalCtaFooter';
import { MobileStickyDock } from '../components/MobileStickyDock';
import { BookingDrawer } from '../components/BookingDrawer';
import { CookieBanner } from '../components/CookieBanner';

export function HomePage() {
  useSmoothScroll();
  useGsapScrollReveals();

  useEffect(() => initGlobalSfx(), []);

  useDocumentMeta({
    title: 'Kathi Nails | Estudio de Uñas y Portafolio en Cali, Colombia',
    description:
      'Kathi Nails por Angie Diaz en Cali, Colombia. Portafolio de uñas acrílicas con relieve, builder gel, press on, semipermanente, diseño de cejas, pestañas punto a punto y servicio a domicilio.',
    path: '/',
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | null>(null);
  const [cookiesOpen, setCookiesOpen] = useState(() => getConsent() === null);

  const openBooking = (preset?: BookingPreset) => {
    setBookingPreset(preset ?? null);
    setBookingOpen(true);
  };

  return (
    <div className="min-h-dvh bg-[#F7E4E9] text-[#381A27]">
      <IntroCurtain />
      <Navbar onOpenBooking={openBooking} />
      <main>
        <HeroSection onOpenBooking={openBooking} />
        <HorizontalAtelierTrack onOpenBooking={openBooking} />
        <PortfolioGallery onOpenBooking={openBooking} />
        <ServicesShowcase onOpenBooking={openBooking} />
        <NailStudioSection onOpenBooking={openBooking} />
        <StudioAndDomicilio onOpenBooking={openBooking} />
      </main>
      <FinalCtaFooter
        onOpenBooking={openBooking}
        onOpenCookies={() => setCookiesOpen(true)}
      />
      <MobileStickyDock onOpenBooking={openBooking} />
      <BookingDrawer
        open={bookingOpen}
        preset={bookingPreset}
        onClose={() => setBookingOpen(false)}
      />
      <CookieBanner open={cookiesOpen} onClose={() => setCookiesOpen(false)} />
    </div>
  );
}
