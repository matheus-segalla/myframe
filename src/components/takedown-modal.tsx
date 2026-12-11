"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";

interface TakedownModalProps {
  open?: boolean;
  eventId: string;
  eventTitle: string;
  initialPhotoId: string | null;
  availablePhotos: Array<{ id: string; thumbUrl: string | null }>;
  onClose: () => void;
}

export function TakedownModal({
  open = true,
  eventId,
  eventTitle,
  initialPhotoId,
  availablePhotos,
  onClose,
}: TakedownModalProps) {
  const [photoId, setPhotoId] = useState(
    initialPhotoId || availablePhotos[0]?.id || "",
  );
  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [requesterPhone, setRequesterPhone] = useState("");
  const [reason, setReason] = useState<
    "image_rights" | "minor_privacy" | "offensive_content" | "other"
  >("image_rights");
  const [isMinorRelated, setIsMinorRelated] = useState(false);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/takedown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          photoId,
          requesterName,
          requesterEmail,
          requesterPhone: requesterPhone || null,
          reason,
          isMinorRelated: isMinorRelated || reason === "minor_privacy",
          details: details || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível enviar a solicitação.");
      }
      setSuccessMessage(
        data.message || "Solicitação registrada com sucesso.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar pedido.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      variant="dialog"
      title="Solicitar remoção de imagem (LGPD)"
      description={eventTitle}
      icon={<Flag className="h-4 w-4" />}
      closeDisabled={busy}
    >
      <div className="space-y-4 p-5">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Se você aparece em uma foto de{" "}
          <strong className="font-medium text-foreground">{eventTitle}</strong> e
          deseja solicitar a remoção da galeria pública, preencha os dados
          abaixo (sem necessidade de cadastro).
        </p>

        {successMessage ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-success-border bg-success-subtle p-4 text-sm text-success">
              {successMessage}
            </div>
            <Button type="button" size="lg" className="w-full" onClick={onClose}>
              Fechar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {!initialPhotoId && availablePhotos.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="takedown-photo">Foto a ser removida</Label>
                <select
                  id="takedown-photo"
                  value={photoId}
                  onChange={(e) => setPhotoId(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:h-10"
                  required
                >
                  {availablePhotos.map((p, idx) => (
                    <option key={p.id} value={p.id}>
                      Foto #{idx + 1} ({p.id.slice(0, 8)}...)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="takedown-name">Seu nome completo</Label>
              <Input
                id="takedown-name"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="Nome do titular"
                className="h-11 sm:h-10"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="takedown-email">E-mail para resposta</Label>
                <Input
                  id="takedown-email"
                  type="email"
                  required
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="h-11 sm:h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="takedown-phone">WhatsApp (opcional)</Label>
                <Input
                  id="takedown-phone"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="h-11 sm:h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="takedown-reason">Motivo</Label>
              <select
                id="takedown-reason"
                value={reason}
                onChange={(e) =>
                  setReason(
                    e.target.value as
                      | "image_rights"
                      | "minor_privacy"
                      | "offensive_content"
                      | "other",
                  )
                }
                className="flex h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:h-10"
              >
                <option value="image_rights">
                  Direito de imagem / revogação de uso (LGPD)
                </option>
                <option value="minor_privacy">
                  Proteção de menor de idade (prioridade máxima)
                </option>
                <option value="offensive_content">
                  Conteúdo impróprio ou sensível
                </option>
                <option value="other">Outro motivo</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-secondary/60 p-3 text-xs text-foreground">
              <input
                type="checkbox"
                checked={isMinorRelated || reason === "minor_privacy"}
                onChange={(e) => setIsMinorRelated(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-input accent-primary"
              />
              <span>
                A imagem envolve criança ou adolescente (menor de 18 anos)
              </span>
            </label>

            <div className="space-y-1.5">
              <Label htmlFor="takedown-details">Observações (opcional)</Label>
              <textarea
                id="takedown-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Descreva brevemente o contexto para agilizar a análise..."
                className="flex w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-error-border bg-error-subtle p-3.5 text-sm text-error">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onClose}
                disabled={busy}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="lg"
                className="flex-1"
                disabled={busy || !photoId}
              >
                {busy ? "Enviando..." : "Enviar solicitação de remoção"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
