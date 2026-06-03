/**
 * Timeline PDF layout template for RouteIQ itineraries.
 * All measurements in mm (A4: 210 × 297).
 */
export const ITINERARY_PDF_TEMPLATE = {
  page: { width: 210, height: 297, margin: 18 },

  brand: {
    name: 'RouteIQ',
    tagline: 'Multi-modal journey itinerary',
    primary: [19, 65, 177],
    text: [32, 33, 36],
    muted: [95, 99, 104],
    line: [218, 220, 224],
    background: [248, 249, 250],
  },

  segmentColors: {
    FLIGHT: { fill: [232, 240, 254], stroke: [19, 65, 177], text: [19, 65, 177] },
    TRAIN: { fill: [232, 245, 233], stroke: [46, 125, 50], text: [27, 94, 32] },
    CAB: { fill: [255, 243, 224], stroke: [230, 81, 0], text: [230, 81, 0] },
    BUS: { fill: [252, 228, 236], stroke: [198, 40, 40], text: [198, 40, 40] },
    METRO: { fill: [224, 242, 241], stroke: [0, 105, 92], text: [0, 105, 92] },
    WALKING: { fill: [245, 245, 245], stroke: [97, 97, 97], text: [66, 66, 66] },
    DEFAULT: { fill: [245, 245, 245], stroke: [97, 97, 97], text: [66, 66, 66] },
  },

  timeline: {
    railX: 32,
    dotRadius: 2.2,
    cardX: 42,
    cardWidth: 150,
    minSegmentHeight: 28,
    lineWidth: 0.6,
  },

  fonts: {
    title: 20,
    subtitle: 11,
    section: 10,
    body: 9,
    small: 8,
    time: 11,
  },
};

export function getSegmentColors(type, template = ITINERARY_PDF_TEMPLATE) {
  return template.segmentColors[type] || template.segmentColors.DEFAULT;
}
