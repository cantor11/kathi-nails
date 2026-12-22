import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './studioMap.css';
import { BRAND } from '@/config/brand';
import { saveData } from '@/lib/pageMedia';
import { isMotionEnabled } from '@/lib/motionPreference';

const center = BRAND.coordinates;
const zoom = 17;

export function mountStudioMap(host: HTMLElement, onZoom: (min: boolean, max: boolean) => void) {
  const animate = isMotionEnabled() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map(host, {
    center, zoom, minZoom: 11, maxZoom: 19,
    zoomControl: false, attributionControl: false, scrollWheelZoom: false,
    dragging: !matchMedia('(pointer: coarse)').matches,
    touchZoom: true, zoomAnimation: animate, fadeAnimation: animate, inertia: animate,
  });
  L.marker(center, {
    interactive: false, keyboard: false,
    icon: L.divIcon({
      className: 'studio-pin', iconSize: [118, 58], iconAnchor: [59, 58],
      html: '<span>Kathi Nails</span>',
    }),
  }).addTo(map);

  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, keepBuffer: 1, updateWhenIdle: true,
    referrerPolicy: 'strict-origin-when-cross-origin',
  });
  // The local drawing covers 520 × 420 metres, centred on the same marker.
  const bounds = L.latLngBounds(
    [center.lat - 210 / 111100, center.lng - 260 / 110900],
    [center.lat + 210 / 111100, center.lng + 260 / 110900],
  );
  const local = L.imageOverlay('/media/editorial/plano-estudio.svg', bounds);
  function constrainLocal() {
    map.setMinZoom(Math.min(19, map.getBoundsZoom(bounds, true)));
    map.setMaxBounds(bounds);
  }
  function useLocal() {
    tiles.remove();
    local.addTo(map);
    constrainLocal();
    map.setView(center, Math.max(zoom, map.getMinZoom()), { animate: false });
  }
  if (saveData) useLocal();
  else tiles.once('tileerror', useLocal).addTo(map);

  function update() {
    onZoom(map.getZoom() <= map.getMinZoom(), map.getZoom() >= map.getMaxZoom());
  }
  map.on('zoomend zoomlevelschange', update);
  update();
  const resize = new ResizeObserver(() => {
    map.invalidateSize({ animate: false });
    if (map.hasLayer(local)) constrainLocal();
  });
  resize.observe(host);
  return {
    // Leaflet ignores new setView calls during a zoom transition. Keep rapid button taps responsive.
    zoomIn: () => map.zoomIn(1, { animate: false }),
    zoomOut: () => map.zoomOut(1, { animate: false }),
    recenter: () => map.setView(center, Math.max(map.getMinZoom(), zoom), { animate: false }),
    destroy() {
      resize.disconnect();
      map.remove();
    },
  };
}
