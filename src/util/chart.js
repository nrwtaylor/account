export function calculateYAxisTicks(dataMin, dataMax) {
  const dataRange = dataMax - dataMin;
  const roughInterval = dataRange / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughInterval)));
  const multipliers = [1, 2, 4, 5, 10];
  let tickInterval = magnitude;
  for (const mult of multipliers) {
    const testInterval = magnitude * mult;
    const numTicks = Math.ceil(dataRange / testInterval);
    if (numTicks >= 3 && numTicks <= 5) { tickInterval = testInterval; break; }
  }
  const minTick = Math.floor(dataMin / tickInterval) * tickInterval;
  const maxTick = Math.ceil(dataMax / tickInterval) * tickInterval;
  const ticks = [];
  for (let tick = minTick; tick <= maxTick; tick += tickInterval) ticks.push(tick);
  if (ticks.length < 4) {
    tickInterval = tickInterval / 2;
    ticks.length = 0;
    const newMinTick = Math.floor(dataMin / tickInterval) * tickInterval;
    const newMaxTick = Math.ceil(dataMax / tickInterval) * tickInterval;
    for (let tick = newMinTick; tick <= newMaxTick; tick += tickInterval) ticks.push(tick);
  }
  return { ticks, min: ticks[0], max: ticks[ticks.length - 1], interval: tickInterval };
}
