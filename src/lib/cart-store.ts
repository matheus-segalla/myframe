"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartPhotoItem {
  id: string;
  thumbUrl: string | null;
  priceCents: number;
  capturedAt: string | null;
}

export interface CartEventContext {
  photographerId: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
}

interface CartState {
  photographerId: string | null;
  eventId: string | null;
  eventSlug: string | null;
  eventTitle: string | null;
  items: Record<string, CartPhotoItem>;
  togglePhoto: (
    ctx: CartEventContext,
    photo: CartPhotoItem,
  ) => { conflict: boolean; currentEventTitle?: string | null };
  replaceCartAndAdd: (ctx: CartEventContext, photo: CartPhotoItem) => void;
  removePhoto: (photoId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      photographerId: null,
      eventId: null,
      eventSlug: null,
      eventTitle: null,
      items: {},

      togglePhoto: (ctx, photo) => {
        const state = get();
        const existingCount = Object.keys(state.items).length;

        if (
          existingCount > 0 &&
          state.photographerId &&
          state.photographerId !== ctx.photographerId
        ) {
          return {
            conflict: true,
            currentEventTitle: state.eventTitle,
          };
        }

        const nextItems = { ...state.items };
        if (nextItems[photo.id]) {
          delete nextItems[photo.id];
          const remaining = Object.keys(nextItems).length;
          set({
            items: nextItems,
            ...(remaining === 0
              ? {
                  photographerId: null,
                  eventId: null,
                  eventSlug: null,
                  eventTitle: null,
                }
              : {}),
          });
        } else {
          nextItems[photo.id] = photo;
          set({
            photographerId: ctx.photographerId,
            eventId: ctx.eventId,
            eventSlug: ctx.eventSlug,
            eventTitle: ctx.eventTitle,
            items: nextItems,
          });
        }

        return { conflict: false };
      },

      replaceCartAndAdd: (ctx, photo) => {
        set({
          photographerId: ctx.photographerId,
          eventId: ctx.eventId,
          eventSlug: ctx.eventSlug,
          eventTitle: ctx.eventTitle,
          items: { [photo.id]: photo },
        });
      },

      removePhoto: (photoId) => {
        const state = get();
        const nextItems = { ...state.items };
        delete nextItems[photoId];
        const remaining = Object.keys(nextItems).length;
        set({
          items: nextItems,
          ...(remaining === 0
            ? {
                photographerId: null,
                eventId: null,
                eventSlug: null,
                eventTitle: null,
              }
            : {}),
        });
      },

      clearCart: () => {
        set({
          photographerId: null,
          eventId: null,
          eventSlug: null,
          eventTitle: null,
          items: {},
        });
      },
    }),
    {
      name: "myframe-cart-v1",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
