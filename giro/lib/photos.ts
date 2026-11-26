export const PHOTO_BUCKET = "car-photos";

// public URL of a stored photo (the bucket is public; only the owner can write to it)
export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
