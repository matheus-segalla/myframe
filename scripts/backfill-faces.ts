import "@/lib/load-env";
import { prisma } from "@/lib/prisma";
import { indexFacesForPhoto } from "@/modules/face-recognition";

async function main() {
  const photos = await prisma.photo.findMany({
    where: {
      status: "ready",
      deletedAt: null,
      faceIndexedAt: null,
      event: {
        allowFaceSearch: true,
        deletedAt: null,
      },
    },
    select: { id: true, eventId: true },
    orderBy: { createdAt: "desc" },
  });

  console.log(`[backfill-faces] ${photos.length} foto(s) pendente(s) de indexação.`);

  let totalFaces = 0;
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i]!;
    try {
      const res = await indexFacesForPhoto(p.id);
      totalFaces += res.faceCount;
      console.log(
        `[${i + 1}/${photos.length}] Foto ${p.id}: ${res.faceCount} rosto(s).`,
      );
    } catch (err) {
      console.error(`[${i + 1}/${photos.length}] Erro na foto ${p.id}:`, err);
    }
  }

  console.log(`[backfill-faces] Concluído. Total de rostos indexados: ${totalFaces}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("[backfill-faces] Falha fatal:", err);
  process.exit(1);
});
