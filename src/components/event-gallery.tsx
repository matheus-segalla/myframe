"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { Check, Clock, Flag, Plus, ScanFace, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { FaceSearchModal } from "@/components/face-search-modal";
import { TakedownModal } from "@/components/takedown-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCartStore } from "@/lib/cart-store";
import type { PublicPhotoItem, TimeBucketOption } from "@/modules/catalog/public";

interface EventGalleryProps {
  event: {
    id: string;
    slug: string;
    title: string;
    photographerId: string;
    photographerName: string;
    totalReadyPhotos: number;
    allowFaceSearch?: boolean;
    albums: Array<{ id: string; name: string; photoCount: number }>;
    timeBuckets: TimeBucketOption[];
  };
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function GalleryPhotoCard({
  photo,
  onOpenLightbox,
  onToggleSelect,
}: {
  photo: PublicPhotoItem;
  onOpenLightbox: () => void;
  onToggleSelect: () => void;
}) {
  const isSelected = useCartStore((s) => Boolean(s.items[photo.id]));

  return (
    <div
      className={`group relative overflow-hidden rounded-lg border bg-card shadow-2xs transition-all duration-150 ${
        isSelected
          ? "border-primary ring-2 ring-primary/30"
          : "border-border/80 hover:border-primary/50 hover:shadow-sm"
      }`}
    >
      <button
        type="button"
        onClick={onOpenLightbox}
        className="block aspect-[4/3] w-full cursor-pointer overflow-hidden text-left"
        style={{ backgroundColor: photo.dominantColor }}
      >
        {photo.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.thumbUrl}
            alt="Prévia protegida"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Prévia indisponível
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect();
        }}
        aria-label={isSelected ? "Remover foto do carrinho" : "Selecionar foto"}
        className={`absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded border transition-colors duration-100 cursor-pointer ${
          isSelected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-background/90 text-foreground hover:bg-secondary"
        }`}
      >
        {isSelected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>

      <div className="flex items-center justify-between border-t border-border bg-card px-2.5 py-1.5 text-xs">
        <span className="font-mono font-medium text-foreground tabular-nums">
          {formatBrl(photo.priceCents)}
        </span>
        {photo.capturedAt && (
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {new Date(photo.capturedAt).toLocaleTimeString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>
    </div>
  );
}

export function EventGallery({ event }: EventGalleryProps) {
  const router = useRouter();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>("");
  const [selectedTimeBucket, setSelectedTimeBucket] = useState<string>("");
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [faceFilter, setFaceFilter] = useState<{
    photoIds: string[];
    previewUrl: string | null;
  } | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);
  const [cartOpen, setCartOpen] = useState(false);
  const [takedownTargetPhotoId, setTakedownTargetPhotoId] = useState<
    string | null | undefined
  >(undefined);
  const [checkoutStep, setCheckoutStep] = useState<"review" | "form">("review");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerCpf, setBuyerCpf] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [conflictPrompt, setConflictPrompt] = useState<{
    photo: PublicPhotoItem;
    currentEventTitle: string | null | undefined;
  } | null>(null);

  const [columns, setColumns] = useState(2);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      if (w >= 1280) setColumns(5);
      else if (w >= 1024) setColumns(4);
      else if (w >= 640) setColumns(3);
      else setColumns(2);
    };
    updateCols();
    window.addEventListener("resize", updateCols);
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  const cartItems = useCartStore((s) => s.items);
  const togglePhoto = useCartStore((s) => s.togglePhoto);
  const replaceCartAndAdd = useCartStore((s) => s.replaceCartAndAdd);
  const removePhoto = useCartStore((s) => s.removePhoto);
  const clearCart = useCartStore((s) => s.clearCart);

  const cartList = useMemo(() => Object.values(cartItems), [cartItems]);
  const cartTotalCents = useMemo(
    () => cartList.reduce((acc, item) => acc + item.priceCents, 0),
    [cartList],
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
  } = useInfiniteQuery<{ items: PublicPhotoItem[]; nextCursor: string | null }>({
    queryKey: [
      "public-event-photos",
      event.slug,
      selectedAlbumId,
      selectedTimeBucket,
      faceFilter?.photoIds ?? null,
    ],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      if (faceFilter) {
        const res = await fetch(`/api/events/${event.slug}/photos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            limit: 60,
            albumId: selectedAlbumId || undefined,
            timeBucket: selectedTimeBucket || undefined,
            photoIds: faceFilter.photoIds,
            cursor: pageParam ? String(pageParam) : undefined,
          }),
        });
        if (!res.ok) {
          throw new Error("Não foi possível carregar as fotografias.");
        }
        return res.json();
      }

      const sp = new URLSearchParams();
      sp.set("limit", "60");
      if (selectedAlbumId) sp.set("albumId", selectedAlbumId);
      if (selectedTimeBucket) sp.set("timeBucket", selectedTimeBucket);
      if (pageParam) sp.set("cursor", String(pageParam));

      const res = await fetch(`/api/events/${event.slug}/photos?${sp.toString()}`);
      if (!res.ok) {
        throw new Error("Não foi possível carregar as fotografias.");
      }
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const allPhotos = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  const rows = useMemo(() => {
    const grouped: PublicPhotoItem[][] = [];
    for (let i = 0; i < allPhotos.length; i += columns) {
      grouped.push(allPhotos.slice(i, i + columns));
    }
    return grouped;
  }, [allPhotos, columns]);

  const rowVirtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => (columns === 2 ? 210 : 250),
    overscan: 3,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    const lastVirtualRow = virtualRows[virtualRows.length - 1];
    if (!lastVirtualRow) return;
    if (
      lastVirtualRow.index >= rows.length - 3 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [virtualRows, rows.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const clearFaceFilter = useCallback(() => {
    setFaceFilter((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (faceFilter?.previewUrl) {
        URL.revokeObjectURL(faceFilter.previewUrl);
      }
    };
  }, [faceFilter]);

  const handleTogglePhoto = useCallback(
    (photo: PublicPhotoItem) => {
      const res = togglePhoto(
        {
          photographerId: event.photographerId,
          eventId: event.id,
          eventSlug: event.slug,
          eventTitle: event.title,
        },
        {
          id: photo.id,
          thumbUrl: photo.thumbUrl,
          priceCents: photo.priceCents,
          capturedAt: photo.capturedAt,
        },
      );

      if (res.conflict) {
        setConflictPrompt({
          photo,
          currentEventTitle: res.currentEventTitle,
        });
      }
    },
    [togglePhoto, event.photographerId, event.id, event.slug, event.title],
  );

  const lightboxSlides = useMemo(
    () =>
      allPhotos.map((p) => ({
        src: p.previewUrl || p.thumbUrl || "",
        width: p.width,
        height: p.height,
        photo: p,
      })),
    [allPhotos],
  );

  const activeLightboxPhoto =
    lightboxIndex >= 0 ? allPhotos[lightboxIndex] : undefined;
  const isActiveLightboxSelected = activeLightboxPhoto
    ? Boolean(cartItems[activeLightboxPhoto.id])
    : false;

  return (
    <div className="pb-24">
      {/* Barra sticky de filtros: Reconhecimento Facial + Subálbuns + Faixa de Horário */}
      <div className="sticky top-[61px] z-20 border-b border-border bg-background">
        <div className="mx-auto max-w-[1360px] space-y-2.5 px-4 py-3 sm:px-6">
          {event.allowFaceSearch !== false && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={faceFilter ? "outline" : "default"}
                  onClick={() => setFaceModalOpen(true)}
                  className="gap-1.5"
                >
                  <ScanFace className="h-4 w-4" />
                  {faceFilter
                    ? "Buscar com outra foto"
                    : "Encontrar minhas fotos (Reconhecimento Facial)"}
                </Button>

                {faceFilter && (
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1 pl-1.5 pr-2.5 text-xs font-medium text-primary">
                    {faceFilter.previewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={faceFilter.previewUrl}
                        alt="Sua foto de busca"
                        className="h-5 w-5 rounded-full object-cover"
                      />
                    )}
                    <span>
                      Filtro facial ativo ({faceFilter.photoIds.length}{" "}
                      {faceFilter.photoIds.length === 1
                        ? "foto encontrada"
                        : "fotos encontradas"}
                      )
                    </span>
                    <button
                      type="button"
                      onClick={clearFaceFilter}
                      aria-label="Limpar filtro facial"
                      className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {event.albums.length > 0 && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedAlbumId("")}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-100 cursor-pointer ${
                  selectedAlbumId === ""
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                Todas ({event.totalReadyPhotos})
              </button>
              {event.albums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => setSelectedAlbumId(album.id)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-100 cursor-pointer ${
                    selectedAlbumId === album.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {album.name} ({album.photoCount})
                </button>
              ))}
            </div>
          )}

          {event.timeBuckets.length > 0 && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <button
                type="button"
                onClick={() => setSelectedTimeBucket("")}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-100 cursor-pointer ${
                  selectedTimeBucket === ""
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                Todos os horários
              </button>
              {event.timeBuckets.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedTimeBucket(b.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors duration-100 cursor-pointer ${
                    selectedTimeBucket === b.id
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {b.label} ({b.count})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área da Grade Virtualizada */}
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6" ref={gridContainerRef}>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] animate-pulse rounded-sm bg-secondary"
              />
            ))}
          </div>
        ) : error ? (
          <p className="rounded border border-error/30 bg-error/15 p-4 text-sm text-error">
            Erro ao carregar galeria. Tente recarregar a página.
          </p>
        ) : allPhotos.length === 0 ? (
          <div className="rounded-md border border-border bg-card p-10 text-center text-sm text-muted-foreground space-y-3">
            <p>
              {faceFilter
                ? "Nenhuma foto deste evento corresponde ao rosto enviado."
                : "Nenhuma foto disponível para este filtro ainda."}
            </p>
            {faceFilter && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFaceModalOpen(true)}
                >
                  <ScanFace className="h-4 w-4" />
                  Tentar outra foto
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={clearFaceFilter}
                >
                  Limpar filtro facial
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualRows.map((virtualRow) => {
              const rowPhotos = rows[virtualRow.index] ?? [];
              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="grid grid-cols-2 gap-2.5 pb-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                >
                  {rowPhotos.map((photo, colIdx) => {
                    const flatIndex = virtualRow.index * columns + colIdx;
                    return (
                      <GalleryPhotoCard
                        key={photo.id}
                        photo={photo}
                        onOpenLightbox={() => setLightboxIndex(flatIndex)}
                        onToggleSelect={() => handleTogglePhoto(photo)}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {isFetchingNextPage && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Carregando mais fotografias...
          </p>
        )}
      </div>

      {/* Lightbox sobreposto sem desmontar a grade */}
      <Lightbox
        open={lightboxIndex >= 0}
        close={() => setLightboxIndex(-1)}
        index={lightboxIndex}
        slides={lightboxSlides}
        plugins={[Zoom, Counter]}
        styles={{
          container: { backgroundColor: "#090b0f" },
        }}
        on={{
          view: ({ index }) => {
            setLightboxIndex(index);
            if (
              index >= allPhotos.length - 10 &&
              hasNextPage &&
              !isFetchingNextPage
            ) {
              void fetchNextPage();
            }
          },
        }}
        toolbar={{
          buttons: [
            activeLightboxPhoto ? (
              <button
                key="select-photo"
                type="button"
                onClick={() => handleTogglePhoto(activeLightboxPhoto)}
                className={`yarl__button inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isActiveLightboxSelected
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:bg-secondary"
                }`}
              >
                {isActiveLightboxSelected ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Selecionada ({formatBrl(activeLightboxPhoto.priceCents)})
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Selecionar ({formatBrl(activeLightboxPhoto.priceCents)})
                  </>
                )}
              </button>
            ) : null,
            activeLightboxPhoto ? (
              <button
                key="report-photo"
                type="button"
                title="Solicitar remoção desta foto (LGPD)"
                onClick={() => {
                  const id = activeLightboxPhoto.id;
                  setLightboxIndex(-1);
                  setTakedownTargetPhotoId(id);
                }}
                className="yarl__button inline-flex items-center gap-1 rounded border border-error/30 bg-error/15 px-2.5 py-1.5 text-xs font-medium text-error hover:bg-error/25 cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" />
                Remover (LGPD)
              </button>
            ) : null,
            "close",
          ],
        }}
      />

      {/* Barra Flutuante do Carrinho */}
      {cartList.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-md border border-primary/50 bg-card px-3 py-2.5 text-foreground sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-xs font-semibold text-primary-foreground tabular-nums">
                {cartList.length}
              </span>
              <span className="truncate whitespace-nowrap text-xs sm:text-sm">
                <span className="hidden text-muted-foreground sm:inline">
                  {cartList.length === 1 ? "foto" : "fotos"} ·{" "}
                </span>
                <strong className="font-mono text-primary tabular-nums">
                  {formatBrl(cartTotalCents)}
                </strong>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCartOpen(true)}
                aria-label="Ver carrinho"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Carrinho</span>
              </Button>
              <Link
                href="/checkout"
                className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:px-3.5"
              >
                Finalizar Pix
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Revisão do Carrinho */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-card p-6 shadow-2xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Seu Carrinho ({cartList.length})
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-md p-1 hover:bg-accent cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="divide-y divide-border">
              {cartList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-3">
                    {item.thumbUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbUrl}
                        alt="Miniatura selecionada"
                        className="h-12 w-16 rounded object-cover"
                      />
                    )}
                    <div>
                      <p className="font-medium">{formatBrl(item.priceCents)}</p>
                      <p className="text-xs text-muted-foreground">
                        Arquivo digital em alta resolução (sem marca d&apos;água)
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removePhoto(item.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-base font-bold">
                <span>Total</span>
                <span>{formatBrl(cartTotalCents)}</span>
              </div>

              {checkoutStep === "review" ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      clearCart();
                      setCartOpen(false);
                    }}
                  >
                    Limpar carrinho
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setCheckoutError(null);
                      setCheckoutStep("form");
                    }}
                  >
                    Pagar com Pix
                  </Button>
                </div>
              ) : (
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setCheckoutError(null);
                    setCheckoutBusy(true);
                    try {
                      const res = await fetch("/api/orders", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          eventId: event.id,
                          photoIds: cartList.map((i) => i.id),
                          buyerName,
                          buyerEmail,
                          buyerCpf,
                          buyerPhone: buyerPhone || undefined,
                          acceptedTerms,
                        }),
                      });
                      const data = await res.json();
                      if (!res.ok) {
                        setCheckoutError(
                          data.error || "Não foi possível gerar o Pix.",
                        );
                        setCheckoutBusy(false);
                        return;
                      }

                      clearCart();
                      setCartOpen(false);
                      const qrParam = data.pixQrCodeBase64
                        ? `&qr=${encodeURIComponent(data.pixQrCodeBase64)}`
                        : "";
                      router.push(
                        `/pedido/${data.orderId}?token=${encodeURIComponent(data.accessToken)}${qrParam}`,
                      );
                    } catch {
                      setCheckoutError("Erro de conexão ao finalizar pedido.");
                      setCheckoutBusy(false);
                    }
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="buyerName">Nome completo</Label>
                    <Input
                      id="buyerName"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="João da Silva"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="buyerEmail">E-mail (para receber o link)</Label>
                    <Input
                      id="buyerEmail"
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="joao@exemplo.com"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="buyerCpf">CPF (para Pix)</Label>
                      <Input
                        id="buyerCpf"
                        required
                        value={buyerCpf}
                        onChange={(e) => setBuyerCpf(e.target.value)}
                        placeholder="000.000.000-00"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="buyerPhone">WhatsApp (opcional)</Label>
                      <Input
                        id="buyerPhone"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                  </div>
                  <label className="flex items-start gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5"
                      required
                    />
                    <span>
                      Aceito os Termos de Uso da compra de arquivos digitais e a
                      Política de Privacidade (versão configurável pré-Go-Live).
                    </span>
                  </label>
                  {checkoutError && (
                    <p className="rounded-md bg-red-50 p-2.5 text-xs text-red-700">
                      {checkoutError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCheckoutStep("review")}
                      disabled={checkoutBusy}
                    >
                      Voltar
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={checkoutBusy}
                    >
                      {checkoutBusy ? "Gerando Pix..." : "Gerar código Pix"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Conflito 1 Order = 1 Photographer */}
      {conflictPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl bg-card p-6 shadow-2xl">
            <h3 className="text-lg font-bold">
              Finalizar por fotógrafo / evento
            </h3>
            <p className="text-sm text-muted-foreground">
              Seu carrinho já possui fotos de{" "}
              <strong>{conflictPrompt.currentEventTitle || "outro evento"}</strong>.
              No MVP, cada pedido é pago diretamente a um fotógrafo via Pix Split.
              Deseja limpar o carrinho anterior e selecionar esta foto?
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConflictPrompt(null)}
              >
                Manter anterior
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  replaceCartAndAdd(
                    {
                      photographerId: event.photographerId,
                      eventId: event.id,
                      eventSlug: event.slug,
                      eventTitle: event.title,
                    },
                    {
                      id: conflictPrompt.photo.id,
                      thumbUrl: conflictPrompt.photo.thumbUrl,
                      priceCents: conflictPrompt.photo.priceCents,
                      capturedAt: conflictPrompt.photo.capturedAt,
                    },
                  );
                  setConflictPrompt(null);
                }}
              >
                Trocar carrinho
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Rodapé LGPD / Takedown */}
      <footer className="mx-auto mt-10 max-w-6xl border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => setTakedownTargetPhotoId(null)}
          className="inline-flex items-center gap-1.5 underline hover:text-foreground cursor-pointer"
        >
          <Flag className="h-3.5 w-3.5" />
          Solicitar remoção de imagem (LGPD)
        </button>
      </footer>

      {takedownTargetPhotoId !== undefined && (
        <TakedownModal
          eventId={event.id}
          eventTitle={event.title}
          initialPhotoId={takedownTargetPhotoId}
          availablePhotos={allPhotos.map((p) => ({
            id: p.id,
            thumbUrl: p.thumbUrl,
          }))}
          onClose={() => setTakedownTargetPhotoId(undefined)}
        />
      )}

      <FaceSearchModal
        open={faceModalOpen}
        eventSlug={event.slug}
        eventTitle={event.title}
        onClose={() => setFaceModalOpen(false)}
        onMatchesFound={(result) => {
          setFaceFilter((prev) => {
            if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
            return result;
          });
          setLightboxIndex(-1);
        }}
      />
    </div>
  );
}
