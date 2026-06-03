/** Format train fare from erail/MCP (per-class) for UI. */

const CLASS_ORDER = ['1A', '2A', '3A', '3E', 'SL', '2S', 'CC', 'FC'];

export function formatTrainPrice(seg) {
  if (!seg?.cost || seg.cost <= 0) {
    return { amount: null, label: 'Check fare', note: 'erail' };
  }
  const cls = seg.fareClass ? `${seg.fareClass} · ` : '';
  return {
    amount: `₹${seg.cost.toLocaleString('en-IN')}`,
    label: `${cls}₹${seg.cost.toLocaleString('en-IN')}`.replace(/^ · /, ''),
    note: seg.fareIsLive ? 'erail General' : 'estimate',
    fareClass: seg.fareClass,
  };
}

export function fareByClassRows(fareByClass) {
  if (!fareByClass || typeof fareByClass !== 'object') return [];
  const rows = [];
  for (const cls of CLASS_ORDER) {
    const fare = fareByClass[cls];
    if (typeof fare === 'number' && fare > 0) {
      rows.push({ class: cls, fare });
    }
  }
  for (const [cls, fare] of Object.entries(fareByClass)) {
    if (CLASS_ORDER.includes(cls)) continue;
    if (typeof fare === 'number' && fare > 0) rows.push({ class: cls, fare });
  }
  return rows;
}

/** Lowest General-quota fare across classes (for sorting / “from” label). */
export function minFareFromClasses(fareByClass) {
  const rows = fareByClassRows(fareByClass);
  if (!rows.length) return null;
  return Math.min(...rows.map((r) => r.fare));
}

export function displayTrainPrice(opt) {
  const rows = fareByClassRows(opt?.fareByClass);
  if (rows.length > 0) {
    const min = Math.min(...rows.map((r) => r.fare));
    return {
      amount: `₹${min.toLocaleString('en-IN')}`,
      from: rows.length > 1,
      note: opt.fareIsLive ? 'erail · General' : 'estimate',
      rows,
      missing: false,
    };
  }
  const p = formatTrainPrice(opt);
  return {
    amount: p.amount,
    from: false,
    note: p.note,
    rows: [],
    missing: !p.amount,
    missingReason:
      opt?.trainNumber && opt.fareIsLive === false
        ? 'erail did not publish fares for this train'
        : null,
  };
}
