"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_EDIT,
  type PhotoEdit,
  type Portrait,
  PhotoProblem,
  preparePortrait,
  type Step,
} from "@/lib/linkedin/portrait";

/*
 * The LinkedIn photo being made and the banner's wording, kept while the
 * app is open (moving between screens keeps them). The photo is never
 * uploaded: it exists only in this browser tab.
 */

export type PhotoState =
  | { status: "empty" }
  | { status: "working"; step: Step | "reading" }
  | { status: "ready"; portrait: Portrait }
  | { status: "failed"; message: string };

/** Wording changed on the banner; what is unset comes from the profile. */
export type BannerWords = { headline?: string; detail?: string; link?: string };

type Media = {
  photo: PhotoState;
  edit: PhotoEdit;
  banner: BannerWords;
};

export const PHOTO_COLOURS = [
  "#e8ecf1",
  "#f1e9dd",
  "#d7e3f4",
  "#dde8dc",
  "#ffffff",
  "#1f3a5f",
  "#2a2a2e",
];

let media: Media = {
  photo: { status: "empty" },
  edit: DEFAULT_EDIT,
  banner: {},
};
let run = 0;
const listeners = new Set<() => void>();

function set(patch: Partial<Media>) {
  media = { ...media, ...patch };
  for (const listener of listeners) listener();
}

export function useLinkedinMedia(): Media {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => media,
    () => media,
  );
}

export function getLinkedinMedia(): Media {
  return media;
}

/** Reads a picture into a portrait; a newer picture wins over an older one. */
export async function choosePhoto(file: File) {
  const mine = ++run;
  // A new picture starts framed on the face; the look and frame stay.
  set({
    photo: { status: "working", step: "reading" },
    edit: { ...media.edit, centre: null, zoom: 1, turn: 0, straighten: 0 },
  });
  try {
    const portrait = await preparePortrait(file, (step) => {
      if (mine === run) set({ photo: { status: "working", step } });
    });
    if (mine === run) set({ photo: { status: "ready", portrait } });
  } catch (error) {
    if (mine !== run) return;
    console.warn("Photo tool:", error);
    set({
      photo: {
        status: "failed",
        message:
          error instanceof PhotoProblem
            ? error.message
            : "This picture could not be processed. Try another one.",
      },
    });
  }
}

export function clearPhoto() {
  run += 1;
  set({ photo: { status: "empty" } });
}

export function editPhoto(patch: Partial<PhotoEdit>) {
  set({ edit: { ...media.edit, ...patch } });
}

/** The edit as it is now, to put back on Cancel. */
export function photoEditSnapshot(): PhotoEdit {
  return media.edit;
}

export function restorePhotoEdit(edit: PhotoEdit) {
  set({ edit });
}

export function setBannerWords(words: BannerWords) {
  set({ banner: { ...media.banner, ...words } });
}

export function resetBannerWords() {
  set({ banner: {} });
}
