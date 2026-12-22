"use client";

import { getCachedVideos, invalidateVideosCache } from "@/lib/cache";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_IMAGES = 10;

/**
 * Uploads up to 10 images at once and saves them as a single carousel post
 * in trooflix:videos, so the post appears on both the home feed and profiles.
 */
export async function uploadPhotoPost(
  fileList: FileList | File[],
  opts?: {
    title?: string;
    description?: string;
    category?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<any> {
  const files = Array.from(fileList || []);
  const valid = files.filter((f) => ALLOWED_TYPES.has(f.type) && f.size <= MAX_BYTES);
  if (valid.length !== files.length) {
    throw new Error("Only JPG, PNG, WebP, or AVIF images up to 20 MB each are supported.");
  }
  if (!valid.length) throw new Error("Choose at least one image.");

  const selected = valid.slice(0, MAX_IMAGES);
  const images: string[] = [];
  for (let i = 0; i < selected.length; i++) {
    const file = selected[i];
    const signed = await fetch("/api/profile-feature/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: file.type, size: file.size }),
    }).then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not prepare upload");
      return data;
    });

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", signed.uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed"));
      xhr.onerror = () => reject(new Error("Network error while uploading"));
      xhr.send(file);
    });
    images.push(signed.publicUrl);
    opts?.onProgress?.(Math.round(((i + 1) / selected.length) * 90));
  }

  const saved = await fetch("/api/image-posts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      images,
      title: opts?.title || "Photos",
      description: opts?.description || "",
      category: opts?.category || "Photos",
    }),
  }).then(async (r) => {
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Could not save photo post");
    return data;
  });

  invalidateVideosCache();
  getCachedVideos({ force: true }).catch(() => {});
  opts?.onProgress?.(100);
  return saved.post;
}
