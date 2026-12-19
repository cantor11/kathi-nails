import { useState } from 'react';
import type { BookingPreset } from '../types/kathi';
import { getConsent } from '../lib/analytics';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { ScrollytellingCraft } from '../components/ScrollytellingCraft';
import { ServicesShowcase } from '../components/ServicesShowcase';
import { PortfolioGallery } from '../components/PortfolioGallery';
import { StudioAndDomicilio } from '../components/StudioAndDomicilio';
import { FinalCtaFooter } from '../components/FinalCtaFooter';
import { MobileStickyDock } from '../components/MobileStickyDock';
import { BookingDrawer } from '../components/BookingDrawer';
import { CookieBanner } from '../components/CookieBanner';

export function HomePage() {
  useDocumentMeta({
    title: 'Kathi Nails | Estudio de Uñas y Belleza en Cali, Colombia',
    description:
      'Kathi Nails por Angie Diaz en Cali, Colombia. Uñas acrílicas, builder gel, press on, semipermanente, diseño de cejas, pestañas punto a punto y servicio a domicilio.',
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
      <Navbar onOpenBooking={openBooking} />
      <main>
        <HeroSection onOpenBooking={openBooking} />
        <ScrollytellingCraft onOpenBooking={openBooking} />
        <ServicesShowcase onOpenBooking={openBooking} />
        <PortfolioGallery onOpenBooking={openBooking} />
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
