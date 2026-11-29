export const PHOTO_BUCKET = "car-photos";

// a photo is either a path in our storage bucket ({userId}/{uuid}.jpg) or a full https link (sample listings)
export const isExternal = (path: string) => path.startsWith("https://");

// public URL of a photo (the bucket is public; only the owner can write to it)
export const photoUrl = (path: string) =>
  isExternal(path) ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
