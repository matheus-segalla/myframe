export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IndexedFace {
  provider: "local" | "aws_rekognition" | "mock";
  externalFaceId?: string | null;
  embedding?: number[] | null;
  confidence?: number | null;
  boundingBox?: BoundingBox | null;
}

export interface FaceMatchResult {
  photoId: string;
  similarity: number; // 0..1
}

export interface FaceRecognitionProvider {
  readonly name: "local" | "aws_rekognition" | "mock";

  /**
   * Extrai e/ou indexa os rostos presentes em uma foto de evento.
   * No modo local/mock retorna embeddings para persistência no pgvector;
   * no modo aws_rekognition indexa na Collection do evento e retorna externalFaceId.
   */
  indexPhotoFaces(input: {
    eventId: string;
    photoId: string;
    imageBuffer: Buffer;
  }): Promise<IndexedFace[]>;

  /**
   * Busca fotos no evento a partir de um embedding já extraído (ex.: browser).
   */
  searchFacesByEmbedding(input: {
    eventId: string;
    embedding: number[];
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]>;

  /**
   * Busca fotos no evento a partir de uma imagem (buffer em memória, descartado após busca).
   */
  searchFacesByImage(input: {
    eventId: string;
    imageBuffer: Buffer;
    threshold: number;
    limit?: number;
  }): Promise<FaceMatchResult[]>;

  /**
   * Remove faces indexadas em provedores externos (ex.: AWS Rekognition) em caso de takedown/expurgo.
   */
  deletePhotoFaces(input: {
    eventId: string;
    photoId: string;
    externalFaceIds: string[];
  }): Promise<void>;
}
