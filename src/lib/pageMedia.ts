import { SERVICES } from '@/data/services';

const connection = (navigator as Navigator & {
  connection?: { saveData?: boolean };
}).connection;

export const saveData = connection?.saveData === true;

function waitForReel(video: HTMLVideoElement, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const check = () => {
      if (video.error) return resolve();
      if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
      // Some WebKit media backends report no ranges even when playback is ready.
      const ranges = video.buffered;
      if (!ranges.length || ranges.end(ranges.length - 1) >= video.duration - 0.05) resolve();
    };
    for (const name of ['canplay', 'canplaythrough', 'progress', 'suspend', 'error']) {
      video.addEventListener(name, check, { signal });
    }
    check();
  });
}

export async function preparePageMedia(signal: AbortSignal) {
  const images = Array.from(document.images).filter((image) =>
    !saveData || image.fetchPriority === 'high',
  );
  const reels = saveData ? [] : Array.from(document.querySelectorAll<HTMLVideoElement>('#galeria video'));

  if (!saveData) {
    const previews = new Set([
      ...reels.map((video) => video.poster),
      ...SERVICES.map((service) => service.image),
    ]);
    for (const src of previews) {
      if (!src) continue;
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = src;
      images.push(image);
    }
  }

  await Promise.allSettled([
    document.fonts.ready,
    !saveData && import('../components/BookingDrawer'),
    ...images.map((image) => {
      image.loading = 'eager';
      return image.decode();
    }),
    ...reels.map((video) => waitForReel(video, signal)),
  ]);
}
