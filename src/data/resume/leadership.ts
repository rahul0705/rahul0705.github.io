export function scopeCount(value: string) {
  if (!/^(?:~?[1-9]\d*|[1-9]\d*\+)$/.test(value)) throw new Error(`Invalid leadership count: ${value}`);
  return Number(value.replace(/[~+]/g, ''));
}

export function peakEngineers(values: (string | undefined)[]) {
  let peak: string | undefined;
  for (const value of values) {
    if (value && scopeCount(value) > (peak ? scopeCount(peak) : 0)) peak = value;
  }
  return peak;
}
