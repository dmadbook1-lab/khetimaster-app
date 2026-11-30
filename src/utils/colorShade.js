// '#159447', -0.2 -> the same colour 20% darker (positive: lighter)
export const shade = (hex, amount) => {
  const value = parseInt(String(hex).replace('#', ''), 16);
  const target = amount < 0 ? 0 : 255;
  const ratio = Math.abs(amount);

  const channels = [16, 8, 0].map(bits => {
    const channel = (value >> bits) & 255;
    return Math.round(channel + (target - channel) * ratio)
      .toString(16)
      .padStart(2, '0');
  });

  return `#${channels.join('')}`;
};
