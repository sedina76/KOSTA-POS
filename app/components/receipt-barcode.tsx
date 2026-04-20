function buildBits(value: string) {
  const padded = `*${value.toUpperCase()}*`;
  return padded
    .split('')
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('0');
}

export default function ReceiptBarcode({ value }: { value: string }) {
  const bits = buildBits(value);
  const barWidth = 2;
  const quietZone = 16;
  const width = bits.length * barWidth + quietZone * 2;
  const height = 72;

  return (
    <div className="mx-auto w-full max-w-[320px] text-center">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-18 w-full" role="img" aria-label={`Barcode ${value}`}>
        <rect x="0" y="0" width={width} height={height} fill="white" />
        {bits.split('').map((bit, index) => {
          if (bit === '0') return null;
          return (
            <rect
              key={index}
              x={quietZone + index * barWidth}
              y={0}
              width={barWidth}
              height={height}
              fill="black"
            />
          );
        })}
      </svg>
      <p className="mt-1 text-[11px] tracking-[0.18em] text-gray-600">{value}</p>
    </div>
  );
}
