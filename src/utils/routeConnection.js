/** Flight + cab context for a multi-modal route (train → cab → flight). */
export function getFlightConnectionContext(route) {
  const trainSeg = route.segments?.find((s) => s.type === 'TRAIN');
  const flightSeg = route.segments?.find((s) => s.type === 'FLIGHT');
  const trainIdx = route.segments?.findIndex((s) => s.type === 'TRAIN') ?? -1;

  const cabToAirport =
    trainIdx >= 0
      ? route.segments.slice(trainIdx + 1).find((s) => s.type === 'CAB')
      : route.segments?.find(
          (s) => s.type === 'CAB' && s.destinationName === flightSeg?.originName
        );

  return { trainSeg, flightSeg, cabToAirport };
}
