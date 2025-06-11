
import { type NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const widthParam = searchParams.get('width');
  const heightParam = searchParams.get('height');

  const width = widthParam ? parseInt(widthParam, 10) : 256;
  const height = heightParam ? parseInt(heightParam, 10) : 256;

  if (isNaN(width) || isNaN(height) || width <= 0 || height <= 0) {
    return NextResponse.json({ error: 'Invalid width or height parameters' }, { status: 400 });
  }

  try {
    // Directly return SVG string instead of using React/ReactDOMServer
    const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <title>Base Orbling</title>
  <desc>A pink circular creature with a single large eye and a small smile.</desc>
  <circle cx="32" cy="32" r="28" fill="#FFC1CC" stroke="#E7ADC0" stroke-width="3" />
  <ellipse cx="32" cy="28" rx="12" ry="18" fill="white" />
  <circle cx="29" cy="31" r="8" fill="black" />
  <path d="M26 48 Q32 52 38 48" stroke="black" stroke-width="2.5" fill="none" stroke-linecap="round" />
</svg>`;
    return new NextResponse(svgString, {
      status: 200,
      headers: { 'Content-Type': 'image/svg+xml' },
    });
  } catch (error) {
    console.error("Error generating SVG string in API route:", error);
    return NextResponse.json({ error: 'Failed to generate SVG string' }, { status: 500 });
  }
}
