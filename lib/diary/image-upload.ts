import { createClient } from "@/lib/supabase/client";

export const MAX_IMAGES_PER_ENTRY = 2;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    default:
      return "jpg";
  }
}

async function maybeCompressImage(file: File): Promise<Blob> {
  // Preserve GIFs and small files untouched
  if (file.type === "image/gif" || file.size <= 1_200_000) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;

      if (width <= maxDim && height <= maxDim && file.size <= 2_000_000) {
        resolve(file);
        return;
      }

      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob ?? file);
        },
        "image/webp",
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadDiaryImage(
  file: File,
  userId: string,
  entryId: string
): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, WebP, or GIF images are supported.");
  }

  const processed = await maybeCompressImage(file);
  if (processed.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Image is too large. Maximum file size is 5 MB.");
  }

  const finalMime = processed.type || file.type;
  const ext = getExtensionFromMime(finalMime);
  const storagePath = `${userId}/${entryId}/${crypto.randomUUID()}.${ext}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("diary-images")
    .upload(storagePath, processed, {
      contentType: finalMime,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "Failed to upload image.");
  }

  return `/api/diary-image?path=${encodeURIComponent(storagePath)}`;
}

export async function deleteEntryImagesFromStorage(
  userId: string,
  entryId: string
): Promise<void> {
  const supabase = createClient();
  const folder = `${userId}/${entryId}`;
  const paths: string[] = [];
  let offset = 0;

  while (true) {
    const { data: files, error } = await supabase.storage
      .from("diary-images")
      .list(folder, { limit: 100, offset });

    if (error) {
      throw new Error(error.message || "Could not list entry photos.");
    }
    if (!files || files.length === 0) break;

    paths.push(...files.map((file) => `${folder}/${file.name}`));
    if (files.length < 100) break;
    offset += files.length;
  }

  if (paths.length === 0) return;

  const { error: removeError } = await supabase.storage
    .from("diary-images")
    .remove(paths);
  if (removeError) {
    throw new Error(removeError.message || "Could not delete entry photos.");
  }
}
