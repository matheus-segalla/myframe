"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  Camera,
  Check,
  ChevronDown,
  Clock,
  Flag,
  Folder,
  Plus,
  ScanFace,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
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
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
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
  const [imageLoaded, setImageLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setImageLoaded(true);
    } else {
      setImageLoaded(false);
    }
  }, [photo.thumbUrl]);

  return (
    <div
      className={`group relative overflow-hidden rounded-lg bg-muted transition-all duration-150 ease-out ${
        isSelected
          ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
          : "ring-1 ring-border/70 hover:ring-primary/50"
      }`}
    >
      <button
        type="button"
        onClick={onOpenLightbox}
        className="relative block aspect-[4/3] w-full cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        style={{ backgroundColor: photo.dominantColor }}
      >
        {photo.thumbUrl ? (
          <>
            {!imageLoaded && (
              <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={photo.thumbUrl}
              alt="Prévia protegida"
              loading="lazy"
              decoding="async"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageLoaded(true)}
              className={`h-full w-full object-cover transition-[opacity,transform] duration-200 ease-out group-hover:scale-[1.02] ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Prévia indisponível
          </div>
        )}
      </button>

      {/* Botão de seleção ≥ 44px no canto superior direito sem cobrir rostos */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect();
        }}
        aria-label={isSelected ? "Remover foto do carrinho" : "Selecionar foto"}
        aria-pressed={isSelected}
        className="absolute right-1 top-1 inline-flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      >
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-150 ease-out ${
            isSelected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-white/30 bg-black/60 text-white backdrop-blur-[2px] group-hover:bg-black/75"
          }`}
        >
          {isSelected ? (
            <Check className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </span>
      </button>

      {/* Metadado discreto sobre o canto inferior esquerdo (sem barra fixa) */}
      <div className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-[2px] tabular-nums">
        <span>{formatBrl(photo.priceCents)}</span>
        {photo.capturedAt && (
          <span className="hidden text-white/75 sm:inline">
            ·{" "}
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

  useEffect(() => {
    if (event.allowFaceSearch === false) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("selfie") === "1") {
      url.searchParams.delete("selfie");
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, "", nextUrl);
      const frame = window.requestAnimationFrame(() => {
        setFaceModalOpen(true);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [event.allowFaceSearch]);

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
    estimateSize: () => (columns === 2 ? 155 : 210),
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
      {/* Barra sticky unificada: Busca Facial em destaque + Selects de Horário e Álbum */}
      <div className="sticky top-[61px] z-20 border-b border-border bg-card/95 backdrop-blur-sm sm:top-[65px]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            {event.allowFaceSearch !== false && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={faceFilter ? "outline" : "default"}
                  onClick={() => setFaceModalOpen(true)}
                  className={
                    faceFilter
                      ? "h-11 w-full gap-2 sm:w-auto"
                      : "h-11 w-full gap-2 bg-primary text-primary-foreground hover:bg-brand-accent sm:w-auto"
                  }
                >
                  <ScanFace className="h-4 w-4 shrink-0" />
                  <span>
                    {faceFilter ? "Trocar selfie" : "Encontrar com selfie"}
                  </span>
                </Button>

                {faceFilter && (
                  <div className="inline-flex min-h-10 items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1 pl-1.5 pr-2 text-xs font-medium text-primary tabular-nums">
                    {faceFilter.previewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={faceFilter.previewUrl}
                        alt="Sua foto de busca"
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    )}
                    <span>
                      {faceFilter.photoIds.length}{" "}
                      {faceFilter.photoIds.length === 1
                        ? "foto encontrada"
                        : "fotos encontradas"}
                    </span>
                    <button
                      type="button"
                      onClick={clearFaceFilter}
                      aria-label="Limpar filtro facial"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 ease-out hover:bg-primary/20"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {event.allowFaceSearch !== false &&
              (event.timeBuckets.length > 0 || event.albums.length > 0) && (
                <span
                  aria-hidden="true"
                  className="hidden h-6 w-px bg-border lg:block"
                />
              )}

            {(event.timeBuckets.length > 0 || event.albums.length > 0) && (
              <div
                className={`grid gap-2 sm:flex sm:items-center ${
                  event.timeBuckets.length > 0 && event.albums.length > 0
                    ? "grid-cols-2"
                    : "grid-cols-1"
                }`}
              >
                {event.timeBuckets.length > 0 && (
                  <div className="relative sm:min-w-[200px]">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <select
                      aria-label="Filtrar por horário"
                      value={selectedTimeBucket}
                      onChange={(e) => setSelectedTimeBucket(e.target.value)}
                      className="flex h-11 w-full appearance-none rounded-lg border border-input bg-background pl-9 pr-8 text-xs font-medium text-foreground tabular-nums transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:text-sm"
                    >
                      <option value="">Todos os horários</option>
                      {event.timeBuckets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label} ({b.count})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                )}

                {event.albums.length > 0 && (
                  <div className="relative sm:min-w-[200px]">
                    <Folder className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <select
                      aria-label="Filtrar por álbum"
                      value={selectedAlbumId}
                      onChange={(e) => setSelectedAlbumId(e.target.value)}
                      className="flex h-11 w-full appearance-none rounded-lg border border-input bg-background pl-9 pr-8 text-xs font-medium text-foreground tabular-nums transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:text-sm"
                    >
                      <option value="">
                        Todos os álbuns ({event.totalReadyPhotos})
                      </option>
                      {event.albums.map((album) => (
                        <option key={album.id} value={album.id}>
                          {album.name} ({album.photoCount})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {(selectedTimeBucket || selectedAlbumId || faceFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTimeBucket("");
                  setSelectedAlbumId("");
                  clearFaceFilter();
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                Limpar filtros
              </button>
            )}
            <span className="text-xs text-muted-foreground tabular-nums">
              {allPhotos.length.toLocaleString("pt-BR")}{" "}
              {allPhotos.length === 1 ? "foto exibida" : "fotos exibidas"}
            </span>
          </div>
        </div>
      </div>

      {/* Área da Grade Virtualizada */}
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6" ref={gridContainerRef}>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <Skeleton
                key={`gallery-skeleton-${idx}`}
                className="aspect-[4/3] w-full rounded-lg"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-lg border border-error-border bg-error-subtle p-4 text-sm text-error">
            Erro ao carregar galeria. Tente recarregar a página.
          </div>
        ) : allPhotos.length === 0 ? (
          <EmptyState
            icon={
              faceFilter ? (
                <ScanFace className="h-5 w-5" />
              ) : (
                <Camera className="h-5 w-5" />
              )
            }
            title={
              faceFilter
                ? "Nenhuma foto encontrada para este rosto"
                : "Nenhuma foto disponível"
            }
            description={
              faceFilter
                ? "Não encontramos correspondências para a foto enviada. Tente outra selfie bem iluminada ou limpe o filtro."
                : "Nenhuma foto disponível para este filtro no momento."
            }
            action={
              faceFilter ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => setFaceModalOpen(true)}
                  >
                    <ScanFace className="h-4 w-4" />
                    Tentar outra foto
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="ghost"
                    onClick={clearFaceFilter}
                  >
                    Limpar filtro facial
                  </Button>
                </div>
              ) : selectedAlbumId || selectedTimeBucket ? (
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    setSelectedAlbumId("");
                    setSelectedTimeBucket("");
                  }}
                >
                  Limpar filtros
                </Button>
              ) : undefined
            }
          />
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
          <div className="grid grid-cols-2 gap-2.5 pt-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: columns }).map((_, idx) => (
              <Skeleton
                key={`nextpage-skeleton-${idx}`}
                className="aspect-[4/3] w-full rounded-lg"
              />
            ))}
          </div>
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
          container: { backgroundColor: "#09090b" },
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
                className={`yarl__button inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold tabular-nums transition-colors duration-150 ease-out cursor-pointer ${
                  isActiveLightboxSelected
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {isActiveLightboxSelected ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>
                      Selecionada ({formatBrl(activeLightboxPhoto.priceCents)})
                    </span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>
                      Selecionar ({formatBrl(activeLightboxPhoto.priceCents)})
                    </span>
                  </>
                )}
              </button>
            ) : null,
            activeLightboxPhoto ? (
              <button
                key="report-photo"
                type="button"
                title="Solicitar remoção desta foto (LGPD)"
                aria-label="Solicitar remoção desta foto (LGPD)"
                onClick={() => {
                  const id = activeLightboxPhoto.id;
                  setLightboxIndex(-1);
                  setTakedownTargetPhotoId(id);
                }}
                className="yarl__button inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-error/40 bg-error/20 px-3 text-xs font-medium text-white transition-colors duration-150 ease-out hover:bg-error/30 cursor-pointer"
              >
                <Flag className="h-4 w-4" />
                <span className="hidden sm:inline">Remover (LGPD)</span>
              </button>
            ) : null,
            "close",
          ],
        }}
      />

      {/* Barra Flutuante do Carrinho */}
      {cartList.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-xl border border-border bg-card/95 px-3.5 py-2.5 text-foreground backdrop-blur-sm sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5 text-sm">
              <span className="inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground tabular-nums">
                {cartList.length}
              </span>
              <span className="truncate whitespace-nowrap text-xs sm:text-sm">
                <span className="hidden text-muted-foreground sm:inline">
                  {cartList.length === 1 ? "foto" : "fotos"} ·{" "}
                </span>
                <strong className="font-semibold text-primary tabular-nums">
                  {formatBrl(cartTotalCents)}
                </strong>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCartOpen(true)}
                aria-label="Ver carrinho"
                className="h-11 px-3 sm:px-4"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="hidden sm:inline">Carrinho</span>
              </Button>
              <Link
                href="/checkout"
                className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-sm"
              >
                Finalizar Pix
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Drawer de Revisão do Carrinho */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        variant="drawer"
        title={`Seu Carrinho (${cartList.length})`}
        description={event.title}
        icon={<ShoppingBag className="h-4 w-4" />}
        closeDisabled={checkoutBusy}
      >
        <div className="flex min-h-full flex-col justify-between p-5">
          <div className="divide-y divide-border">
            {cartList.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.thumbUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbUrl}
                      alt="Miniatura selecionada"
                      className="h-12 w-16 shrink-0 rounded-md object-cover bg-muted"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground tabular-nums">
                      {formatBrl(item.priceCents)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Arquivo digital em alta resolução (sem marca d&apos;água)
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remover foto do carrinho"
                  onClick={() => removePhoto(item.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-4 border-t border-border pt-4">
            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="text-primary tabular-nums">
                {formatBrl(cartTotalCents)}
              </span>
            </div>

            {checkoutStep === "review" ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    clearCart();
                    setCartOpen(false);
                  }}
                >
                  Limpar carrinho
                </Button>
                <Button
                  type="button"
                  size="lg"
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
                className="space-y-3.5"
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
                    className="h-11 sm:h-10"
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
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="buyerCpf">CPF (para Pix)</Label>
                    <Input
                      id="buyerCpf"
                      required
                      value={buyerCpf}
                      onChange={(e) => setBuyerCpf(e.target.value)}
                      placeholder="000.000.000-00"
                      className="h-11 sm:h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="buyerPhone">WhatsApp (opcional)</Label>
                    <Input
                      id="buyerPhone"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="h-11 sm:h-10"
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-primary"
                    required
                  />
                  <span className="leading-relaxed">
                    Aceito os Termos de Uso da compra de arquivos digitais e a
                    Política de Privacidade (versão configurável pré-Go-Live).
                  </span>
                </label>
                {checkoutError && (
                  <p className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
                    {checkoutError}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => setCheckoutStep("review")}
                    disabled={checkoutBusy}
                  >
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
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
      </Modal>

      {/* Modal de Conflito 1 Order = 1 Photographer */}
      <Modal
        open={Boolean(conflictPrompt)}
        onClose={() => setConflictPrompt(null)}
        variant="dialog"
        title="Finalizar por fotógrafo / evento"
      >
        {conflictPrompt && (
          <div className="space-y-4 p-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Seu carrinho já possui fotos de{" "}
              <strong className="font-medium text-foreground">
                {conflictPrompt.currentEventTitle || "outro evento"}
              </strong>
              . No MVP, cada pedido é pago diretamente a um fotógrafo via Pix
              Split. Deseja limpar o carrinho anterior e selecionar esta foto?
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={() => setConflictPrompt(null)}
              >
                Manter anterior
              </Button>
              <Button
                type="button"
                size="lg"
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
        )}
      </Modal>

      {/* Rodapé LGPD / Takedown */}
      <footer className="mx-auto mt-10 max-w-[1360px] border-t border-border px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        <button
          type="button"
          onClick={() => setTakedownTargetPhotoId(null)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 underline underline-offset-4 transition-colors duration-150 ease-out hover:text-foreground cursor-pointer"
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
