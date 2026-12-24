import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { BookingPreset } from '../types/kathi';
import { BRAND } from '../config/brand';
import { useScrollReveals } from '../lib/scrollReveals';
import { useMotionReduced } from '../lib/motionPreference';
import { saveData } from '../lib/pageMedia';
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

const BookingDrawer = lazy(() =>
  import('../components/BookingDrawer').then((m) => ({
    default: m.BookingDrawer,
  })),
);

export function HomePage() {
  useSmoothScroll();
  useScrollReveals();

  useEffect(() => initGlobalSfx(), []);

  useDocumentMeta({
    title: 'Kathi Nails | Estudio de Uñas y Portafolio en Cali, Colombia',
    description:
      'Kathi Nails, estudio de uñas en Cali, Colombia. Portafolio de uñas acrílicas con relieve, builder gel, press on, semipermanente, diseño de cejas, pestañas punto a punto y servicio a domicilio.',
    path: '/',
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const reduced = useMotionReduced();
  const [showCurtain, setShowCurtain] = useState(!reduced);
  useEffect(() => {
    if (!showCurtain && !saveData) void import('../components/BookingDrawer').catch(() => {});
  }, [showCurtain]);
  const [studioPrepared, setStudioPrepared] = useState(saveData);
  const markStudioPrepared = useCallback(() => setStudioPrepared(true), []);
  const finishIntro = useCallback(() => setShowCurtain(false), []);
  const [bookingMounted, setBookingMounted] = useState(false);
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | null>(null);
  const [modality, setModality] = useState<(typeof BRAND.modalities)[number]>(BRAND.modalities[0]);

  const openBooking = useCallback((preset?: BookingPreset) => {
    setBookingMounted(true);
    setBookingPreset({ modality, ...preset });
    setBookingOpen(true);
  }, [modality]);

  const closeBooking = useCallback(() => setBookingOpen(false), []);

  return (
    <>
      {showCurtain && !reduced && (
        <IntroCurtain studioPrepared={studioPrepared} onFinished={finishIntro} />
      )}
      <div inert={showCurtain && !reduced} className="min-h-dvh bg-[#F7E4E9] text-[#381A27]">
        <Navbar onOpenBooking={openBooking} />
        <main>
          <HeroSection onOpenBooking={openBooking} />
          <ServicesShowcase modality={modality} setModality={setModality} onOpenBooking={openBooking} />
          <HorizontalAtelierTrack />
          <PortfolioGallery onOpenBooking={openBooking} />
          <NailStudioSection onPrepared={markStudioPrepared} />
          <StudioAndDomicilio value={modality} onChange={setModality} onOpenBooking={openBooking} />
        </main>
        <FinalCtaFooter onOpenBooking={openBooking} />
        <MobileStickyDock onOpenBooking={openBooking} />
        {bookingMounted && (
          <Suspense fallback={null}>
            <BookingDrawer
              open={bookingOpen}
              preset={bookingPreset}
              onClose={closeBooking}
            />
          </Suspense>
        )}
      </div>
    </>
  );
}
