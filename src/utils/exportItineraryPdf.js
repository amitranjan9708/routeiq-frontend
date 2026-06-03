import { jsPDF } from 'jspdf';
import { formatTravelDate, formatTravelDateLong } from './formatTravelDate';
import { formatClock, formatDuration } from './buildItinerary';
import { formatCabDistance } from './formatDistance';
import {
  ITINERARY_PDF_TEMPLATE,
  getSegmentColors,
} from '../templates/itineraryTimelineTemplate';

function slugify(text) {
  return String(text || 'journey')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

function segmentTitle(seg) {
  if (seg.type === 'TRAIN') {
    const num = seg.trainNumber ? `${seg.trainNumber} ` : '';
    return `${num}${seg.trainName || 'Train'}`.trim();
  }
  if (seg.type === 'FLIGHT') {
    if (seg.airline) return `${seg.airline} flight`;
    if (seg.flyFrom && seg.flyTo) return `Flight ${seg.flyFrom} → ${seg.flyTo}`;
    return 'Flight';
  }
  return seg.provider || seg.type;
}

function segmentDetails(seg) {
  const lines = [];
  if (seg.type === 'TRAIN' && seg.fullRouteOrigin && seg.fullRouteDestination) {
    lines.push(`Route: ${seg.fullRouteOrigin} → ${seg.fullRouteDestination}`);
  }
  if (seg.runsOn) lines.push(`Runs: ${seg.runsOn}`);
  if (seg.provider && seg.type !== 'TRAIN') lines.push(`via ${seg.provider}`);
  if (seg.type === 'CAB' && formatCabDistance(seg)) {
    lines.push(`Distance: ${formatCabDistance(seg)}`);
  } else if (seg.distanceKm) {
    lines.push(`Distance: ${seg.distanceKm} km`);
  }
  if (seg.type === 'CAB' && seg.avgSpeedKmph) {
    lines.push(`Avg speed: ~${seg.avgSpeedKmph} km/h (incl. traffic buffer)`);
  }
  if (seg.bufferBeforeFlightMins != null && seg.bufferBeforeFlightMins >= 0) {
    lines.push(`Buffer at hub: ${formatDuration(seg.bufferBeforeFlightMins)} before flight`);
  }
  if (seg.isPreviousDayTrain) lines.push('Overnight train (previous calendar day)');
  if (Array.isArray(seg.seatAvailability) && seg.seatAvailability.length) {
    const seats = seg.seatAvailability.filter((s) => s && !/no\s*data/i.test(s)).slice(0, 4);
    if (seats.length) lines.push(`Seats: ${seats.join(' · ')}`);
  }
  return lines;
}

function estimateSegmentHeight(seg, template) {
  const base = template.timeline.minSegmentHeight;
  const detailLines = segmentDetails(seg).length;
  return base + detailLines * 4.5;
}

function drawHeader(doc, y, data, template) {
  const { brand, page, fonts } = template;
  const contentW = page.width - page.margin * 2;

  doc.setFillColor(...brand.primary);
  doc.rect(0, 0, page.width, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.title);
  doc.text(brand.name, page.margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fonts.small);
  doc.text(brand.tagline, page.margin, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.subtitle);
  const routeLine = `${data.origin} → ${data.destination}`;
  doc.text(routeLine, page.margin, 30, { maxWidth: contentW - 50 });

  if (data.dateLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fonts.small);
    doc.text(data.dateLabel, page.width - page.margin, 30, { align: 'right' });
  }

  let metaY = 44;
  doc.setTextColor(...brand.text);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fonts.body);

  const meta = [
    data.dateLong ? `Travel date: ${data.dateLong}` : null,
    `${data.segments.length} segments · ${formatDuration(data.totalDuration)} total`,
    data.hubName ? `Via hub: ${data.hubName}` : null,
  ].filter(Boolean);

  meta.forEach((line) => {
    doc.text(line, page.margin, metaY);
    metaY += 5;
  });

  if (data.savingsReason) {
    metaY += 2;
    doc.setTextColor(...brand.muted);
    doc.setFontSize(fonts.small);
    const wrapped = doc.splitTextToSize(`Insight: ${data.savingsReason}`, contentW);
    doc.text(wrapped, page.margin, metaY);
    metaY += wrapped.length * 4 + 2;
  }

  doc.setDrawColor(...brand.line);
  doc.setLineWidth(0.3);
  doc.line(page.margin, metaY, page.width - page.margin, metaY);

  return metaY + 8;
}

function drawTimelineSegment(doc, seg, index, y, isLast, template) {
  const { brand, timeline, fonts, page } = template;
  const colors = getSegmentColors(seg.type, template);
  const height = estimateSegmentHeight(seg, template);
  const cardRight = timeline.cardX + timeline.cardWidth;

  if (y + height > page.height - page.margin - 25) {
    doc.addPage();
    y = page.margin + 8;
    doc.setDrawColor(...brand.line);
    doc.setLineWidth(timeline.lineWidth);
    doc.line(timeline.railX, y - 4, timeline.railX, y - 4);
  }

  const dotY = y + 8;
  const railBottom = y + height - 4;

  doc.setDrawColor(...brand.line);
  doc.setLineWidth(timeline.lineWidth);
  if (!isLast) {
    doc.line(timeline.railX, dotY + timeline.dotRadius, timeline.railX, railBottom);
  }

  doc.setFillColor(...colors.stroke);
  doc.circle(timeline.railX, dotY, timeline.dotRadius, 'F');
  doc.setDrawColor(...colors.stroke);
  doc.setLineWidth(0.4);
  doc.circle(timeline.railX, dotY, timeline.dotRadius + 1.2, 'S');

  doc.setTextColor(...colors.text);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.time);
  doc.text(formatClock(seg.departureTime), page.margin, dotY + 1);

  doc.setFillColor(...colors.fill);
  doc.setDrawColor(...colors.stroke);
  doc.setLineWidth(0.25);
  doc.roundedRect(timeline.cardX, y, timeline.cardWidth, height - 2, 2, 2, 'FD');

  let textY = y + 6;
  const padX = timeline.cardX + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.section);
  doc.setTextColor(...colors.text);
  doc.text(String(seg.type), padX, textY);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...brand.muted);
  doc.setFontSize(fonts.small);
  doc.text(formatDuration(seg.duration), cardRight - 4, textY, { align: 'right' });

  textY += 5;
  doc.setTextColor(...brand.text);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.body);
  const title = doc.splitTextToSize(segmentTitle(seg), timeline.cardWidth - 28);
  doc.text(title, padX, textY);
  textY += title.length * 4 + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fonts.body);
  doc.setTextColor(...brand.text);
  doc.text(`${seg.originName || '—'}`, padX, textY);
  textY += 4.5;

  const arrow = `→  ${formatClock(seg.arrivalTime)}  ·  ${seg.destinationName || '—'}`;
  const arrowLines = doc.splitTextToSize(arrow, timeline.cardWidth - 8);
  doc.setTextColor(...brand.muted);
  doc.text(arrowLines, padX, textY);
  textY += arrowLines.length * 4 + 1;

  if (seg.cost != null) {
    doc.setTextColor(...brand.text);
    doc.setFont('helvetica', 'bold');
    doc.text(`₹${Number(seg.cost).toLocaleString('en-IN')}`, cardRight - 4, y + height - 6, {
      align: 'right',
    });
  }

  const details = segmentDetails(seg);
  if (details.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fonts.small);
    doc.setTextColor(...brand.muted);
    details.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, timeline.cardWidth - 8);
      doc.text(wrapped, padX, textY);
      textY += wrapped.length * 3.8;
    });
  }

  return y + height;
}

function drawFooter(doc, y, data, template) {
  const { brand, page, fonts } = template;
  const footerY = page.height - page.margin;

  doc.setDrawColor(...brand.line);
  doc.setLineWidth(0.3);
  doc.line(page.margin, footerY - 14, page.width - page.margin, footerY - 14);

  doc.setFillColor(...brand.background);
  doc.roundedRect(page.margin, footerY - 12, page.width - page.margin * 2, 10, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(fonts.section);
  doc.setTextColor(...brand.text);
  doc.text('Total journey cost', page.margin + 4, footerY - 5.5);

  doc.setFontSize(fonts.title - 4);
  doc.setTextColor(...brand.primary);
  doc.text(`₹${Number(data.totalCost).toLocaleString('en-IN')}`, page.width - page.margin - 4, footerY - 5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fonts.small);
  doc.setTextColor(...brand.muted);
  doc.text(
    `Generated ${new Date().toLocaleString('en-IN')} · routeiq`,
    page.margin,
    footerY + 2
  );
}

/**
 * Export resolved itinerary to a timeline PDF.
 * @param {object} data - { origin, destination, segments, totalCost, totalDuration, travelDate, savingsReason, hubName }
 */
export async function exportItineraryPdf(data) {
  const template = ITINERARY_PDF_TEMPLATE;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  const payload = {
    ...data,
    dateLabel: formatTravelDate(data.travelDate),
    dateLong: formatTravelDateLong(data.travelDate),
  };

  let y = drawHeader(doc, template.page.margin, payload, template);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(template.fonts.section);
  doc.setTextColor(...template.brand.text);
  doc.text('Journey timeline', template.page.margin, y);
  y += 8;

  payload.segments.forEach((seg, i) => {
    y = drawTimelineSegment(doc, seg, i, y, i === payload.segments.length - 1, template);
    y += 3;
  });

  drawFooter(doc, y, payload, template);

  const datePart = data.travelDate ? `-${data.travelDate}` : '';
  const filename = `RouteIQ-${slugify(data.origin)}-to-${slugify(data.destination)}${datePart}.pdf`;
  doc.save(filename);
}
