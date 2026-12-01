export const officialPortraitNames = ['mocha-1', 'mocha-2', 'rei-senpai', 'shion-butler-1', 'shion-butler-2'] as const;
export const officialPortraitWidths = [128, 384, 768] as const;

export function officialPortraitSrcSet(src: unknown) {
  const name = officialPortraitNames.find(name => src === `/icons/${name}.png`);
  return name && officialPortraitWidths.map(width => `/icons/${name}-${width}.webp ${width}w`).join(', ');
}
