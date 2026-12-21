import Image, { type ImageProps } from "next/image";

/** Never request an empty image URL or substitute an unrelated campus photo. */
export function CampusImage(props: ImageProps) {
  if (typeof props.src === "string" && !props.src.trim()) {
    return <div className="absolute inset-0 grid place-items-center bg-[#EDEAF0] text-[#56505A]" role="img" aria-label="Photograph not yet available"><span className="text-xs font-medium">Photo not yet available</span></div>;
  }
  return <Image {...props} />;
}
