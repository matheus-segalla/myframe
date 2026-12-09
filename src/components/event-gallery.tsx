"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { Check, Clock, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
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
      className={`group relative overflow-hidden rounded-lg border transition-all ${
        isSelected
          ? "border-primary ring-2 ring-primary"
          : "border-border hover:border-foreground/40"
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
        className={`absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full shadow-md transition-colors cursor-pointer ${
          isSelected
            ? "bg-primary text-primary-foreground"
            : "bg-white/90 text-foreground hover:bg-white"
        }`}
      >
        {isSelected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>

      <div className="flex items-center justify-between bg-card px-2.5 py-1.5 text-xs">
        <span className="font-medium">{formatBrl(photo.priceCents)}</span>
        {photo.capturedAt && (
          <span className="text-muted-foreground">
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
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);
  const [cartOpen, setCartOpen] = useState(false);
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
      if (w >= 1024) setColumns(4);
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
    ],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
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
      {/* Barra sticky de filtros: Subálbuns + Faixa de Horário */}
      <div className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-6xl space-y-2.5 px-4 py-3">
          {event.albums.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedAlbumId("")}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedAlbumId === ""
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card hover:bg-accent"
                }`}
              >
                Todas ({event.totalReadyPhotos})
              </button>
              {event.albums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => setSelectedAlbumId(album.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selectedAlbumId === album.id
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card hover:bg-accent"
                  }`}
                >
                  {album.name} ({album.photoCount})
                </button>
              ))}
            </div>
          )}

          {event.timeBuckets.length > 0 && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
              <select
                value={selectedTimeBucket}
                onChange={(e) => setSelectedTimeBucket(e.target.value)}
                aria-label="Filtrar por faixa de horário"
                className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="">Todos os horários</option>
                {event.timeBuckets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label} ({b.count} fotos)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Área da Grade Virtualizada */}
      <div className="mx-auto max-w-6xl px-4 py-6" ref={gridContainerRef}>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] animate-pulse rounded-lg bg-secondary"
              />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">
            Erro ao carregar galeria. Tente recarregar a página.
          </p>
        ) : allPhotos.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            Nenhuma foto disponível para este filtro ainda.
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
                  className="grid grid-cols-2 gap-3 pb-3 sm:grid-cols-3 lg:grid-cols-4"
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
                className="yarl__button inline-flex items-center gap-1.5 rounded-md bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow hover:bg-white cursor-pointer"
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
            "close",
          ],
        }}
      />

      {/* Barra Flutuante do Carrinho */}
      {cartList.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-full border border-border bg-primary px-5 py-3 text-primary-foreground shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <ShoppingBag className="h-4 w-4" />
              <span>
                <strong>{cartList.length}</strong>{" "}
                {cartList.length === 1 ? "foto" : "fotos"} ·{" "}
                <strong>{formatBrl(cartTotalCents)}</strong>
              </span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setCartOpen(true)}
            >
              Ver carrinho
            </Button>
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
    </div>
  );
}
