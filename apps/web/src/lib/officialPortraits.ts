export const offlinePortraitFiles = [
  'rei-senpai.png', 'shion-butler-1.png', 'mocha-1.png', 'mocha-cafe.webp',
  'yui-sendo.png', 'homura-akaoni.png', 'lyra-wand.webp', 'lyla-bar.webp',
];
export const officialPortraitFiles = [
  ...offlinePortraitFiles, 'mocha-2.png', 'shion-butler-2.png', 'shion-butler-3.png',
  'homura-akaoni-2.png', 'homura-akaoni-3.png',
];
export const officialPortraitWidths = [128, 384, 768] as const;

export function officialPortraitSrcSet(src: unknown) {
  const file = officialPortraitFiles.find(file => src === `/icons/${file}`);
  if (!file) return undefined;
  const name = file.slice(0, file.lastIndexOf('.'));
  return officialPortraitWidths.map(width => `/icons/${name}-${width}.webp ${width}w`).join(', ');
}
