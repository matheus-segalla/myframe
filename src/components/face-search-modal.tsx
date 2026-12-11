"use client";

import {
  AlertCircle,
  Camera,
  Loader2,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

interface FaceSearchModalProps {
  open: boolean;
  eventSlug: string;
  eventTitle: string;
  onClose: () => void;
  onMatchesFound: (result: {
    photoIds: string[];
    previewUrl: string | null;
  }) => void;
}

type InputMode = "upload" | "camera";

let browserHumanPromise: Promise<import("@vladmandic/human").Human> | null =
  null;

async function getBrowserHuman() {
  if (!browserHumanPromise) {
    browserHumanPromise = (async () => {
      const humanUrl = "/models/human/human.esm.js";
      const { Human } = (await import(
        /* webpackIgnore: true */ humanUrl
      )) as typeof import("@vladmandic/human");
      const human = new Human({
        modelBasePath: "/models/human/",
        backend: "webgl",
        cacheSensitivity: 0,
        async: true,
        filter: { enabled: false },
        face: {
          enabled: true,
          detector: {
            enabled: true,
            rotation: true,
            maxDetected: 5,
            minConfidence: 0.4,
            return: false,
          },
          mesh: { enabled: true },
          description: { enabled: true },
          emotion: { enabled: false },
          iris: { enabled: false },
          antispoof: { enabled: false },
          liveness: { enabled: false },
        },
        body: { enabled: false },
        hand: { enabled: false },
        object: { enabled: false },
        gesture: { enabled: false },
        segmentation: { enabled: false },
      });
      await human.load();
      await human.warmup();
      return human;
    })();
  }
  return browserHumanPromise;
}

async function extractEmbeddingInBrowser(file: File): Promise<number[]> {
  const human = await getBrowserHuman();
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      el.src = objectUrl;
    });

    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Contexto gráfico indisponível no navegador.");
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const result = await human.detect(canvas);
    const faces = (result.face ?? []).filter(
      (f) => f.embedding && f.embedding.length === 1024,
    );

    if (faces.length === 0) {
      throw new Error(
        "Não detectamos um rosto nítido nessa foto. Tente uma selfie de frente e bem iluminada.",
      );
    }

    const primary = [...faces].sort((a, b) => {
      const [, , aw = 0, ah = 0] = a.boxRaw ?? [];
      const [, , bw = 0, bh = 0] = b.boxRaw ?? [];
      return bw * bh - aw * ah;
    })[0]!;

    return Array.from(primary.embedding!);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function FaceSearchModal({
  open,
  eventSlug,
  eventTitle,
  onClose,
  onMatchesFound,
}: FaceSearchModalProps) {
  const [mode, setMode] = useState<InputMode>("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setError(null);
    setStatusText(null);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    return () => {
      stopCamera();
    };
  }, [open, stopCamera]);

  const startCamera = useCallback(async () => {
    setError(null);
    stopCamera();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Seu navegador não suporta acesso à câmera.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setError(
        "Não foi possível acessar a câmera. Verifique as permissões ou envie uma foto da galeria.",
      );
      setMode("upload");
    }
  }, [stopCamera]);

  const handleModeChange = (nextMode: InputMode) => {
    setMode(nextMode);
    setError(null);
    if (nextMode === "camera") {
      clearSelection();
      void startCamera();
    } else {
      stopCamera();
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Selecione um arquivo de imagem válido (JPG, PNG ou WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("A foto deve ter no máximo 5 MB.");
      return;
    }
    setError(null);
    setSelectedFile(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleCaptureSelfie = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setError("Aguarde a câmera inicializar antes de capturar.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Falha ao capturar imagem da câmera.");
          return;
        }
        const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
        stopCamera();
        setSelectedFile(file);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(file);
        });
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleSearch = async () => {
    if (!selectedFile || !consentAccepted) return;
    setBusy(true);
    setError(null);

    try {
      setStatusText("Preparando reconhecimento facial...");
      const metaRes = await fetch(`/api/events/${eventSlug}/face-search`);
      const meta = (await metaRes.json().catch(() => ({}))) as {
        clientExtractionSupported?: boolean;
        error?: string;
      };

      if (!metaRes.ok) {
        throw new Error(meta.error || "Reconhecimento facial indisponível.");
      }

      let searchRes: Response;

      if (meta.clientExtractionSupported) {
        setStatusText("Analisando rosto na sua foto (no seu dispositivo)...");
        const embedding = await extractEmbeddingInBrowser(selectedFile);

        setStatusText("Buscando suas fotos neste evento...");
        searchRes = await fetch(`/api/events/${eventSlug}/face-search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            consentAccepted: true,
            embedding,
          }),
        });
      } else {
        setStatusText("Buscando suas fotos neste evento...");
        const formData = new FormData();
        formData.append("consentAccepted", "true");
        formData.append("file", selectedFile);
        searchRes = await fetch(`/api/events/${eventSlug}/face-search`, {
          method: "POST",
          body: formData,
        });
      }

      const data = (await searchRes.json().catch(() => ({}))) as {
        matchedPhotoIds?: string[];
        error?: string;
      };

      if (!searchRes.ok) {
        throw new Error(
          data.error || "Não foi possível concluir a busca facial.",
        );
      }

      const thumbPreviewUrl = URL.createObjectURL(selectedFile);
      onMatchesFound({
        photoIds: data.matchedPhotoIds ?? [],
        previewUrl: thumbPreviewUrl,
      });
      clearSelection();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado no reconhecimento facial.",
      );
    } finally {
      setBusy(false);
      setStatusText(null);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="face-search-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ScanFace className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="face-search-title"
                className="text-base font-semibold text-foreground"
              >
                Encontrar minhas fotos
              </h2>
              <p className="text-xs text-muted-foreground line-clamp-1">
                {eventTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Seletor de Modo: Upload vs Câmera */}
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/70 p-1">
            <button
              type="button"
              onClick={() => handleModeChange("upload")}
              disabled={busy}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === "upload"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UploadCloud className="h-4 w-4" />
              Enviar foto
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("camera")}
              disabled={busy}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === "camera"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Camera className="h-4 w-4" />
              Tirar selfie
            </button>
          </div>

          {/* Área de Preview / Upload / Câmera */}
          {previewUrl ? (
            <div className="relative overflow-hidden rounded-lg border border-border bg-secondary/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Foto selecionada para reconhecimento"
                className="mx-auto max-h-64 w-full object-contain"
              />
              {!busy && (
                <button
                  type="button"
                  onClick={() => {
                    clearSelection();
                    if (mode === "camera") void startCamera();
                  }}
                  className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border border-border bg-card/95 px-2.5 py-1.5 text-xs font-medium text-foreground shadow-xs hover:bg-secondary cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Trocar foto
                </button>
              )}
            </div>
          ) : mode === "camera" ? (
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-black">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full -scale-x-100 object-cover"
                />
                {cameraActive && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-36 rounded-full border-2 border-dashed border-white/70" />
                  </div>
                )}
              </div>
              <Button
                type="button"
                onClick={handleCaptureSelfie}
                disabled={!cameraActive || busy}
                className="w-full"
              >
                <Camera className="h-4 w-4" />
                Capturar selfie
              </Button>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0] ?? null);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-secondary/30 px-4 py-8 text-center transition-colors hover:border-primary/60 hover:bg-secondary/50"
            >
              <UploadCloud className="mb-2 h-8 w-8 text-primary" />
              <p className="text-sm font-medium text-foreground">
                Clique para escolher ou arraste sua foto aqui
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Prefira uma foto de rosto nítido, de frente e sem óculos escuros (máx. 5 MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </div>
          )}

          {/* Consentimento LGPD */}
          <label className="flex items-start gap-2.5 rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              disabled={busy}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span className="leading-relaxed">
              <strong className="inline-flex items-center gap-1 text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Privacidade (LGPD):
              </strong>{" "}
              Autorizo o uso temporário desta imagem apenas para localizar minhas fotos neste evento. A foto enviada não será armazenada.
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusText && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-primary">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>{statusText}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSearch}
              disabled={!selectedFile || !consentAccepted || busy}
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Buscando...
                </>
              ) : (
                <>
                  <ScanFace className="h-4 w-4" />
                  Buscar minhas fotos
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
