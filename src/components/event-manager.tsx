"use client";

import { useQuery } from "@tanstack/react-query";
import {
  FolderUp,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  prepareUploadItems,
  runBatchUpload,
  type UploadItemStatus,
  type UploadQueueItem,
} from "@/lib/batch-uploader";

interface AlbumItem {
  id: string;
  name: string;
  sortOrder: number;
  photoCount: number;
}

interface BatchSummary {
  id: string;
  albumId: string | null;
  totalFiles: number;
  uploadedFiles: number;
  processedFiles: number;
  failedFiles: number;
  status: string;
  createdAt: string;
}

export interface EventDetailProps {
  event: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    eventDate: string;
    locationCity: string;
    locationState: string;
    organizerName: string | null;
    defaultPhotoPriceCents: number;
    isPrivate: boolean;
    hasMinorsDeclared: boolean;
    allowFaceSearch?: boolean;
    status: string;
    expiresAt: string;
    totalPhotos: number;
    albums: AlbumItem[];
    uploadBatches: BatchSummary[];
  };
  storageConfigured: boolean;
  initialTab?: "upload" | "albums" | "settings";
}

type FilterTab = "all" | "active" | "done" | "duplicate" | "failed";
const DOM_PAGE_LIMIT = 50;

export function EventManager({
  event,
  storageConfigured,
  initialTab = "upload",
}: EventDetailProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"upload" | "albums" | "settings">(
    initialTab,
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Estado de Subálbuns
  const [newAlbumName, setNewAlbumName] = useState("");
  const [albumBusy, setAlbumBusy] = useState(false);
  const [albumError, setAlbumError] = useState<string | null>(null);

  // Estado de Configurações do Evento
  const [status, setStatus] = useState(event.status);
  const [priceBrl, setPriceBrl] = useState(
    (event.defaultPhotoPriceCents / 100).toFixed(2).replace(".", ","),
  );
  const [isPrivate, setIsPrivate] = useState(event.isPrivate);
  const [allowFaceSearch, setAllowFaceSearch] = useState(
    event.allowFaceSearch ?? true,
  );
  const [newAccessCode, setNewAccessCode] = useState("");
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsBusy, setSettingsBusy] = useState(false);

  // Estado do Uploader em Massa
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>("");
  const [queueItems, setQueueItems] = useState<UploadQueueItem[]>([]);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [visiblePage, setVisiblePage] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(
    event.uploadBatches[0]?.id ?? null,
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute("webkitdirectory", "");
      folderInputRef.current.setAttribute("directory", "");
    }
  }, [activeTab]);

  // Proteção contra fechar aba durante upload ativo
  useEffect(() => {
    if (!isUploading) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isUploading]);

  // Polling de status do lote ativo no servidor
  const { data: batchStatusData } = useQuery<{
    batch: BatchSummary;
    counts: Record<string, number>;
    pollingIntervalMs: number;
  }>({
    queryKey: ["upload-batch-status", activeBatchId],
    enabled: Boolean(activeBatchId),
    queryFn: async () => {
      const res = await fetch(`/api/uploads/batches/${activeBatchId}/status`);
      if (!res.ok) throw new Error("Falha ao consultar status do lote");
      return res.json();
    },
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 3000;
      const terminal =
        data.batch.status === "completed" || data.batch.status === "failed";
      return terminal ? false : data.pollingIntervalMs || 3000;
    },
  });

  const stats = useMemo(() => {
    let queued = 0;
    let active = 0;
    let done = 0;
    let duplicate = 0;
    let failed = 0;
    let totalBytes = 0;
    let uploadedBytes = 0;

    for (const item of queueItems) {
      if (item.status === "queued") queued++;
      else if (item.status === "hashing" || item.status === "uploading") active++;
      else if (item.status === "done") done++;
      else if (item.status === "skipped_duplicate") duplicate++;
      else if (item.status === "failed" || item.status === "rejected_local")
        failed++;

      if (item.status !== "rejected_local") {
        totalBytes += item.sizeBytes;
        uploadedBytes += Math.round((item.sizeBytes * item.progress) / 100);
      }
    }

    const total = queueItems.length;
    const completedTotal = done + duplicate;
    const overallPct =
      totalBytes > 0 ? Math.round((uploadedBytes / totalBytes) * 100) : 0;

    return {
      total,
      queued,
      active,
      done,
      duplicate,
      failed,
      completedTotal,
      overallPct,
    };
  }, [queueItems]);

  const filteredItems = useMemo(() => {
    return queueItems.filter((item) => {
      if (filterTab === "all") return true;
      if (filterTab === "active")
        return (
          item.status === "queued" ||
          item.status === "hashing" ||
          item.status === "uploading"
        );
      if (filterTab === "done") return item.status === "done";
      if (filterTab === "duplicate") return item.status === "skipped_duplicate";
      if (filterTab === "failed")
        return item.status === "failed" || item.status === "rejected_local";
      return true;
    });
  }, [queueItems, filterTab]);

  const visibleItems = useMemo(() => {
    const start = (visiblePage - 1) * DOM_PAGE_LIMIT;
    return filteredItems.slice(start, start + DOM_PAGE_LIMIT);
  }, [filteredItems, visiblePage]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / DOM_PAGE_LIMIT),
  );

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const prepared = prepareUploadItems(Array.from(fileList));
    setQueueItems((prev) => [...prev, ...prepared]);
    setUploadError(null);
    setVisiblePage(1);
  };

  const handleItemUpdate = useCallback(
    (clientId: string, patch: Partial<UploadQueueItem>) => {
      setQueueItems((prev) =>
        prev.map((item) =>
          item.clientId === clientId ? { ...item, ...patch } : item,
        ),
      );
    },
    [],
  );

  async function startUpload(onlyRetryFailed = false) {
    setUploadError(null);
    const itemsToProcess = onlyRetryFailed
      ? queueItems.map((i) =>
          i.status === "failed"
            ? { ...i, status: "queued" as UploadItemStatus, error: undefined }
            : i,
        )
      : queueItems;

    if (onlyRetryFailed) {
      setQueueItems(itemsToProcess);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsUploading(true);

    try {
      await runBatchUpload({
        eventId: event.id,
        albumId: selectedAlbumId || null,
        items: itemsToProcess,
        signal: controller.signal,
        onItemUpdate: handleItemUpdate,
        onBatchCreated: (batchId) => setActiveBatchId(batchId),
      });
      router.refresh();
    } catch (err) {
      if (!controller.signal.aborted) {
        setUploadError(
          err instanceof Error ? err.message : "Erro durante o envio em lote.",
        );
      }
    } finally {
      setIsUploading(false);
      abortControllerRef.current = null;
    }
  }

  function handlePauseUpload() {
    abortControllerRef.current?.abort();
    setIsUploading(false);
  }

  async function handleCreateAlbum(e: React.FormEvent) {
    e.preventDefault();
    setAlbumError(null);
    if (!newAlbumName.trim()) return;

    setAlbumBusy(true);
    try {
      const res = await fetch(`/api/photographer/events/${event.id}/albums`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAlbumName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAlbumError(data.error || "Erro ao criar subálbum.");
      } else {
        setNewAlbumName("");
        router.refresh();
      }
    } catch {
      setAlbumError("Falha de conexão ao criar subálbum.");
    } finally {
      setAlbumBusy(false);
    }
  }

  async function handleDeleteAlbum(albumId: string) {
    setAlbumError(null);
    setAlbumBusy(true);
    try {
      const res = await fetch(
        `/api/photographer/events/${event.id}/albums/${albumId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAlbumError(data.error || "Erro ao remover subálbum.");
      } else {
        if (selectedAlbumId === albumId) setSelectedAlbumId("");
        router.refresh();
      }
    } finally {
      setAlbumBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsMsg(null);
    const normalized = priceBrl.replace(/\./g, "").replace(",", ".").trim();
    const priceCents = Math.round(Number(normalized) * 100);
    if (!Number.isFinite(priceCents) || priceCents <= 0) {
      setSettingsMsg("Informe um preço válido maior que zero.");
      return;
    }

    setSettingsBusy(true);
    try {
      const res = await fetch(`/api/photographer/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultPhotoPriceCents: priceCents,
          status,
          isPrivate,
          allowFaceSearch,
          ...(newAccessCode.trim() ? { accessCode: newAccessCode.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsMsg(data.error || "Não foi possível salvar.");
      } else {
        setNewAccessCode("");
        setSettingsMsg("Alterações salvas com sucesso.");
        router.refresh();
      }
    } catch {
      setSettingsMsg("Erro de conexão ao salvar configurações.");
    } finally {
      setSettingsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <Button
          variant={activeTab === "upload" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("upload")}
        >
          Upload em Massa
        </Button>
        <Button
          variant={activeTab === "albums" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("albums")}
        >
          Subálbuns ({event.albums.length})
        </Button>
        <Button
          variant={activeTab === "settings" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("settings")}
        >
          Configurações & Publicação
        </Button>
      </div>

      {activeTab === "upload" && (
        <div className="space-y-4">
          {!storageConfigured && (
            <div className="rounded border border-warning/30 bg-warning/15 p-4 text-xs text-warning">
              <strong>Cloudflare R2 ainda não configurado no `.env`:</strong>{" "}
              <span className="text-foreground/85">
                você já pode selecionar ou arrastar pastas e testar a validação
                local, mas o envio direto para o bucket requer configurar{" "}
                <code className="font-mono">S3_ENDPOINT</code>,{" "}
                <code className="font-mono">S3_ACCESS_KEY_ID</code> e{" "}
                <code className="font-mono">S3_SECRET_ACCESS_KEY</code> conforme{" "}
                <code className="font-mono">docs/EXTERNAL_SETUP_GUIDE.md</code>.
              </span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Enviar Fotografias para o Evento
              </CardTitle>
              <CardDescription>
                Upload direto do navegador para o Cloudflare R2 (Single-PUT até
                15 MB, Multipart acima), com cálculo SHA-256 sob demanda para
                evitar duplicatas e permitir retomada.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="albumSelect">Subálbum destino (opcional)</Label>
                  <select
                    id="albumSelect"
                    value={selectedAlbumId}
                    onChange={(e) => setSelectedAlbumId(e.target.value)}
                    disabled={isUploading}
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                  >
                    <option value="">Sem subálbum (raiz do evento)</option>
                    {event.albums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.photoCount} fotos)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  <input
                    ref={filesInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploading}
                    onClick={() => filesInputRef.current?.click()}
                  >
                    <UploadCloud className="h-4 w-4" />
                    Selecionar fotos
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploading}
                    onClick={() => folderInputRef.current?.click()}
                  >
                    <FolderUp className="h-4 w-4" />
                    Selecionar pasta
                  </Button>
                </div>
              </div>

              {/* Zona de Drag & Drop (sem gerar miniaturas locais) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isUploading) setIsDraggingOver(true);
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(false);
                  if (!isUploading && e.dataTransfer.files?.length) {
                    handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-2 rounded border border-dashed p-6 text-center transition-colors ${
                  isDraggingOver
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary/50"
                }`}
              >
                <UploadCloud className="h-7 w-7 text-primary" />
                <p className="text-sm font-medium text-foreground">
                  Arraste fotos ou pastas aqui para enviar em lote
                </p>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG ou WebP · Sem pré-visualização local para não travar o
                  navegador em lotes de milhares de arquivos
                </p>
              </div>

              {queueItems.length > 0 && (
                <div className="space-y-4 rounded-md border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 text-sm">
                      <p className="font-medium">
                        Progresso do lote: {stats.completedTotal} /{" "}
                        {stats.total} ({stats.overallPct}%)
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Enviadas: {stats.done} · Duplicadas puladas:{" "}
                        {stats.duplicate} · Pendentes: {stats.queued} · Falhas:{" "}
                        {stats.failed}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!isUploading ? (
                        <>
                          {stats.queued > 0 && (
                            <Button
                              size="sm"
                              onClick={() => void startUpload(false)}
                            >
                              <Play className="h-4 w-4" />
                              Iniciar / Retomar envio
                            </Button>
                          )}
                          {queueItems.some((i) => i.status === "failed") && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void startUpload(true)}
                            >
                              <RefreshCw className="h-4 w-4" />
                              Tentar falhos
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setQueueItems([])}
                          >
                            Limpar lista
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={handlePauseUpload}
                        >
                          <Pause className="h-4 w-4" />
                          Pausar
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${stats.overallPct}%` }}
                    />
                  </div>

                  {uploadError && (
                    <p className="rounded border border-error/30 bg-error/15 p-3 text-xs text-error">
                      {uploadError}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 text-xs">
                    {(
                      [
                        ["all", `Todas (${stats.total})`],
                        ["active", `Na fila/Enviando (${stats.queued + stats.active})`],
                        ["done", `Enviadas (${stats.done})`],
                        ["duplicate", `Duplicadas (${stats.duplicate})`],
                        ["failed", `Falhas (${stats.failed})`],
                      ] as const
                    ).map(([key, label]) => (
                      <Button
                        key={key}
                        size="sm"
                        variant={filterTab === key ? "default" : "outline"}
                        onClick={() => {
                          setFilterTab(key);
                          setVisiblePage(1);
                        }}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>

                  <div className="divide-y divide-border rounded-md border border-border text-xs">
                    {visibleItems.map((item) => (
                      <div
                        key={item.clientId}
                        className="flex items-center justify-between gap-3 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{item.filename}</p>
                          <p className="text-muted-foreground">
                            {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                            {item.error ? ` · ${item.error}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-10 text-right tabular-nums">
                            {item.progress}%
                          </span>
                          <Badge
                            variant={
                              item.status === "done" ||
                              item.status === "skipped_duplicate"
                                ? "success"
                                : item.status === "failed" ||
                                    item.status === "rejected_local"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {item.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Página {visiblePage} de {totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={visiblePage <= 1}
                          onClick={() => setVisiblePage((p) => p - 1)}
                        >
                          Anterior
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={visiblePage >= totalPages}
                          onClick={() => setVisiblePage((p) => p + 1)}
                        >
                          Próxima
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {batchStatusData && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-secondary/50 p-4 text-xs">
                  <div>
                    <p className="font-semibold">
                      Status do último lote no servidor ({batchStatusData.batch.status}):
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      Enviadas p/ R2: {batchStatusData.counts.uploaded ?? 0} · Em
                      processamento: {batchStatusData.counts.processing ?? 0} ·
                      Prontas: {batchStatusData.counts.ready ?? 0} · Falhas:{" "}
                      {(batchStatusData.counts.failed ?? 0) +
                        (batchStatusData.counts.rejected ?? 0)}
                    </p>
                  </div>
                  {(batchStatusData.counts.failed ?? 0) > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await fetch(
                          `/api/uploads/batches/${batchStatusData.batch.id}/retry-failed`,
                          { method: "POST" },
                        );
                        router.refresh();
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reprocessar falhos no servidor
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "albums" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Subálbuns do Evento</CardTitle>
            <CardDescription>
              Organize por quadra, categoria, largada ou faixa de horário para
              facilitar a descoberta pelos compradores sem reconhecimento facial.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateAlbum} className="flex gap-2">
              <Input
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                placeholder="Ex.: Quadra 1 — Manhã (08h–10h)"
                required
              />
              <Button type="submit" disabled={albumBusy}>
                <Plus className="h-4 w-4" />
                Adicionar
              </Button>
            </form>

            {albumError && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {albumError}
              </p>
            )}

            {event.albums.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum subálbum criado ainda.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-md border border-border">
                {event.albums.map((album) => (
                  <div
                    key={album.id}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-medium">{album.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({album.photoCount} fotos)
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={albumBusy}
                      onClick={() => void handleDeleteAlbum(album.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Configurações e Publicação do Evento
            </CardTitle>
            <CardDescription>
              Ajuste preço único por foto, visibilidade e senha de acesso privado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="editStatus">Status do evento</Label>
                  <select
                    id="editStatus"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={event.status === "removed"}
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                  >
                    <option value="draft">Rascunho</option>
                    <option value="published">Publicado</option>
                    <option value="archived">Arquivado</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="editPrice">Preço por foto (R$)</Label>
                  <Input
                    id="editPrice"
                    value={priceBrl}
                    onChange={(e) => setPriceBrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-md border border-border p-4">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    disabled={event.hasMinorsDeclared}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                  />
                  <Lock className="h-4 w-4" />
                  <span>Galeria privada protegida por senha (`noindex`)</span>
                </label>

                {isPrivate && (
                  <div className="space-y-2">
                    <Label htmlFor="newAccessCode">
                      Nova senha de acesso (deixe em branco para manter a atual)
                    </Label>
                    <Input
                      id="newAccessCode"
                      value={newAccessCode}
                      onChange={(e) => setNewAccessCode(e.target.value)}
                      placeholder="Mínimo 4 caracteres"
                    />
                  </div>
                )}

                <label className="flex items-start gap-2 pt-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allowFaceSearch}
                    onChange={(e) => setAllowFaceSearch(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="font-medium">
                      Permitir busca por reconhecimento facial neste evento
                    </span>
                    {event.hasMinorsDeclared && (
                      <span className="block text-xs text-muted-foreground">
                        Atenção: este evento possui menores declarados (LGPD Art. 14). Mantenha ativo apenas com autorização expressa dos responsáveis.
                      </span>
                    )}
                  </span>
                </label>
              </div>

              {settingsMsg && (
                <p className="rounded-md bg-secondary p-3 text-sm">
                  {settingsMsg}
                </p>
              )}

              <Button type="submit" disabled={settingsBusy}>
                {settingsBusy ? "Salvando..." : "Salvar configurações"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
