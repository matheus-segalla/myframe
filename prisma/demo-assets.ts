import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

export interface DemoPhotoSpec {
  code: string;
  eventSlug: string;
  albumSlug: string;
  title: string;
  subtitle: string;
  bibNumber: string;
  width: number;
  height: number;
  bgStart: string;
  bgEnd: string;
  accent: string;
  capturedAtIso: string;
  thumbKey: string;
  previewKey: string;
  originalKey: string;
}

export const DEMO_PHOTOS: DemoPhotoSpec[] = [
  {
    code: "01",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "largada-km-5",
    title: "Largada Elite — Pelotão A",
    subtitle: "Km 1 · Av. Paulista",
    bibNumber: "1042",
    width: 1200,
    height: 800,
    bgStart: "#0f172a",
    bgEnd: "#1d4ed8",
    accent: "#38bdf8",
    capturedAtIso: "2026-12-06T09:15:00.000Z", // 06:15 BRT
    thumbKey: "demo/thumbs/demo-01-thumb.webp",
    previewKey: "demo/previews/demo-01-preview.webp",
    originalKey: "demo/originals/demo-01.jpg",
  },
  {
    code: "02",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "largada-km-5",
    title: "Ritmo Forte no Viaduto",
    subtitle: "Km 3 · Centro",
    bibNumber: "2188",
    width: 800,
    height: 1200,
    bgStart: "#1e1b4b",
    bgEnd: "#7c3aed",
    accent: "#f472b6",
    capturedAtIso: "2026-12-06T09:22:00.000Z", // 06:22 BRT
    thumbKey: "demo/thumbs/demo-02-thumb.webp",
    previewKey: "demo/previews/demo-02-preview.webp",
    originalKey: "demo/originals/demo-02.jpg",
  },
  {
    code: "03",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "largada-km-5",
    title: "Passagem Km 5",
    subtitle: "Km 5 · Hidratação",
    bibNumber: "0874",
    width: 1200,
    height: 800,
    bgStart: "#064e3b",
    bgEnd: "#059669",
    accent: "#34d399",
    capturedAtIso: "2026-12-06T09:42:00.000Z", // 06:42 BRT
    thumbKey: "demo/thumbs/demo-03-thumb.webp",
    previewKey: "demo/previews/demo-03-preview.webp",
    originalKey: "demo/originals/demo-03.jpg",
  },
  {
    code: "04",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "largada-km-5",
    title: "Dupla na Subida",
    subtitle: "Km 5 · Parque",
    bibNumber: "1530",
    width: 1200,
    height: 800,
    bgStart: "#312e81",
    bgEnd: "#0284c7",
    accent: "#fbbf24",
    capturedAtIso: "2026-12-06T09:48:00.000Z", // 06:48 BRT
    thumbKey: "demo/thumbs/demo-04-thumb.webp",
    previewKey: "demo/previews/demo-04-preview.webp",
    originalKey: "demo/originals/demo-04.jpg",
  },
  {
    code: "05",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "chegada-podio",
    title: "Sprint Final Reta",
    subtitle: "Km 21 · Chegada",
    bibNumber: "1042",
    width: 800,
    height: 1200,
    bgStart: "#7c2d12",
    bgEnd: "#ea580c",
    accent: "#fde047",
    capturedAtIso: "2026-12-06T10:18:00.000Z", // 07:18 BRT
    thumbKey: "demo/thumbs/demo-05-thumb.webp",
    previewKey: "demo/previews/demo-05-preview.webp",
    originalKey: "demo/originals/demo-05.jpg",
  },
  {
    code: "06",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "chegada-podio",
    title: "Cruzando o Pórtico",
    subtitle: "Chegada · Tempo Oficial",
    bibNumber: "3309",
    width: 1200,
    height: 800,
    bgStart: "#0f172a",
    bgEnd: "#0d9488",
    accent: "#5eead4",
    capturedAtIso: "2026-12-06T10:25:00.000Z", // 07:25 BRT
    thumbKey: "demo/thumbs/demo-06-thumb.webp",
    previewKey: "demo/previews/demo-06-preview.webp",
    originalKey: "demo/originals/demo-06.jpg",
  },
  {
    code: "07",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "chegada-podio",
    title: "Comemoração com Medalha",
    subtitle: "Área VIP · Pódio",
    bibNumber: "2188",
    width: 800,
    height: 1200,
    bgStart: "#4c1d95",
    bgEnd: "#db2777",
    accent: "#fbcfe8",
    capturedAtIso: "2026-12-06T10:50:00.000Z", // 07:50 BRT
    thumbKey: "demo/thumbs/demo-07-thumb.webp",
    previewKey: "demo/previews/demo-07-preview.webp",
    originalKey: "demo/originals/demo-07.jpg",
  },
  {
    code: "08",
    eventSlug: "meia-maratona-sp-demo",
    albumSlug: "chegada-podio",
    title: "Pódio Geral Masculino",
    subtitle: "Premiação Oficial",
    bibNumber: "0012",
    width: 1200,
    height: 800,
    bgStart: "#1e293b",
    bgEnd: "#b45309",
    accent: "#fcd34d",
    capturedAtIso: "2026-12-06T11:10:00.000Z", // 08:10 BRT
    thumbKey: "demo/thumbs/demo-08-thumb.webp",
    previewKey: "demo/previews/demo-08-preview.webp",
    originalKey: "demo/originals/demo-08.jpg",
  },
  {
    code: "09",
    eventSlug: "copa-arena-mtb-demo",
    albumSlug: "trilha-subida",
    title: "Single Track da Serra",
    subtitle: "Km 12 · Mata Atlântica",
    bibNumber: "412",
    width: 1200,
    height: 800,
    bgStart: "#14532d",
    bgEnd: "#15803d",
    accent: "#bef264",
    capturedAtIso: "2026-12-07T11:15:00.000Z", // 08:15 BRT
    thumbKey: "demo/thumbs/demo-09-thumb.webp",
    previewKey: "demo/previews/demo-09-preview.webp",
    originalKey: "demo/originals/demo-09.jpg",
  },
  {
    code: "10",
    eventSlug: "copa-arena-mtb-demo",
    albumSlug: "trilha-subida",
    title: "Subida do Mirante",
    subtitle: "Km 18 · Altimetria Máx",
    bibNumber: "509",
    width: 800,
    height: 1200,
    bgStart: "#3f2e18",
    bgEnd: "#a16207",
    accent: "#fde047",
    capturedAtIso: "2026-12-07T11:45:00.000Z", // 08:45 BRT
    thumbKey: "demo/thumbs/demo-10-thumb.webp",
    previewKey: "demo/previews/demo-10-preview.webp",
    originalKey: "demo/originals/demo-10.jpg",
  },
  {
    code: "11",
    eventSlug: "copa-arena-mtb-demo",
    albumSlug: "sprint-final-mtb",
    title: "Curva em Alta Velocidade",
    subtitle: "Km 34 · Estrada de Terra",
    bibNumber: "118",
    width: 1200,
    height: 800,
    bgStart: "#7f1d1d",
    bgEnd: "#dc2626",
    accent: "#fca5a5",
    capturedAtIso: "2026-12-07T12:20:00.000Z", // 09:20 BRT
    thumbKey: "demo/thumbs/demo-11-thumb.webp",
    previewKey: "demo/previews/demo-11-preview.webp",
    originalKey: "demo/originals/demo-11.jpg",
  },
  {
    code: "12",
    eventSlug: "copa-arena-mtb-demo",
    albumSlug: "sprint-final-mtb",
    title: "Chegada Arena MTB",
    subtitle: "Km 40 · Pórtico Final",
    bibNumber: "412",
    width: 1200,
    height: 800,
    bgStart: "#0f172a",
    bgEnd: "#4338ca",
    accent: "#a5b4fc",
    capturedAtIso: "2026-12-07T12:50:00.000Z", // 09:50 BRT
    thumbKey: "demo/thumbs/demo-12-thumb.webp",
    previewKey: "demo/previews/demo-12-preview.webp",
    originalKey: "demo/originals/demo-12.jpg",
  },
];

function buildBaseSvg(spec: DemoPhotoSpec, watermark: boolean): string {
  const { width, height, bgStart, bgEnd, accent, title, subtitle, bibNumber, code } = spec;
  const cx = Math.round(width * 0.5);
  const cy = Math.round(height * 0.45);
  const r1 = Math.round(Math.min(width, height) * 0.28);
  const r2 = Math.round(Math.min(width, height) * 0.16);

  const watermarkLayer = watermark
    ? `
    <defs>
      <pattern id="wm" width="260" height="180" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
        <text x="12" y="75" fill="rgba(255,255,255,0.22)" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="3">
          MYFRAME DEMO
        </text>
        <text x="45" y="145" fill="rgba(255,255,255,0.14)" font-family="Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="2">
          PRÉVIA PROTEGIDA
        </text>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#wm)" />
  `
    : "";

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)" />

    <!-- Elementos gráficos esportivos -->
    <circle cx="${cx}" cy="${cy}" r="${r1}" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="6" />
    <circle cx="${cx}" cy="${cy}" r="${r2}" fill="${accent}" fill-opacity="0.12" />
    <path d="M 0 ${Math.round(height * 0.78)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.68)} ${width} ${Math.round(height * 0.84)} L ${width} ${height} L 0 ${height} Z" fill="rgba(0,0,0,0.28)" />

    <!-- Badge número de peito -->
    <rect x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.07)}" width="150" height="54" rx="12" fill="rgba(15,23,42,0.72)" stroke="${accent}" stroke-opacity="0.6" stroke-width="2" />
    <text x="${Math.round(width * 0.06) + 75}" y="${Math.round(height * 0.07) + 35}" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="24" font-weight="800">
      #${bibNumber}
    </text>

    <!-- Tag de foto demo -->
    <rect x="${width - 140}" y="${Math.round(height * 0.07)}" width="96" height="36" rx="18" fill="rgba(255,255,255,0.16)" />
    <text x="${width - 92}" y="${Math.round(height * 0.07) + 23}" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="14" font-weight="700">
      DEMO ${code}
    </text>

    <!-- Texto principal -->
    <text x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.87)}" fill="#ffffff" font-family="Arial, sans-serif" font-size="${width > 900 ? 40 : 34}" font-weight="800">
      ${title}
    </text>
    <text x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.87) + 38}" fill="${accent}" font-family="Arial, sans-serif" font-size="${width > 900 ? 22 : 19}" font-weight="600">
      ${subtitle} · ${watermark ? "Prévia com marca d'água" : "Original em Alta Resolução"}
    </text>

    ${watermarkLayer}
  </svg>
  `.trim();
}

export async function ensureDemoImagesGenerated(publicDir: string): Promise<void> {
  mkdirSync(path.join(publicDir, "demo", "thumbs"), { recursive: true });
  mkdirSync(path.join(publicDir, "demo", "previews"), { recursive: true });
  mkdirSync(path.join(publicDir, "demo", "originals"), { recursive: true });

  for (const spec of DEMO_PHOTOS) {
    const thumbPath = path.join(publicDir, spec.thumbKey);
    const previewPath = path.join(publicDir, spec.previewKey);
    const originalPath = path.join(publicDir, spec.originalKey);

    if (existsSync(thumbPath) && existsSync(previewPath) && existsSync(originalPath)) {
      continue;
    }

    const watermarkedSvg = Buffer.from(buildBaseSvg(spec, true));
    const cleanOriginalSvg = Buffer.from(buildBaseSvg(spec, false));

    const thumbWidth = spec.width > spec.height ? 400 : 267;

    if (!existsSync(previewPath)) {
      await sharp(watermarkedSvg)
        .webp({ quality: 82 })
        .toFile(previewPath);
    }

    if (!existsSync(thumbPath)) {
      await sharp(watermarkedSvg)
        .resize({ width: thumbWidth })
        .webp({ quality: 78 })
        .toFile(thumbPath);
    }

    if (!existsSync(originalPath)) {
      await sharp(cleanOriginalSvg)
        .jpeg({ quality: 92, mozjpeg: true })
        .toFile(originalPath);
    }
  }
}
