import { supabase } from "@/lib/supabase";
import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";

const imageTypes: Record<string, string> = {
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const videoTypes: Record<string, string> = {
  mov: "video/quicktime",
  mp4: "video/mp4",
  webm: "video/webm",
};

export const uploadMedia = async ({
  userId,
  fileUri,
  isVideo = false,
}: {
  userId: string;
  fileUri: string;
  isVideo?: boolean;
}): Promise<string | false> => {
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: "base64",
  });

  const sourceExtension = fileUri.split(/[?#]/, 1)[0].match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
  const mediaTypes = isVideo ? videoTypes : imageTypes;
  const extension = sourceExtension && Object.hasOwn(mediaTypes, sourceExtension)
    ? sourceExtension
    : isVideo ? "mp4" : "png";
  const contentType = mediaTypes[extension];
  const filePath = `${userId}/${Date.now()}.${extension}`;

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("user_media")
    .upload(filePath, decode(base64), { contentType });

  if (uploadError) {
    console.error("Upload error:", uploadError);
    return false;
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from("user_media")
    .createSignedUrl(uploadData.path, 31536000); // 1 year — TODO: cron to refresh before expiry

  if (signedError) {
    console.error("Signed URL error:", signedError);
    return false;
  }

  return signedData.signedUrl;
};
