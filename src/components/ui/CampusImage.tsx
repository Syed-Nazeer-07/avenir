import Image, { type ImageProps } from "next/image";

// Preserve the tops of the photographed landmarks when compact cards crop the frame.
const landmarkFocalPoints: Record<string, string> = {
  "/images/universities/kuleuven.jpg": "center 18%",
  "/images/destinations/finland.jpg": "center 18%",
  "/images/universities/tuwien.jpg": "center 25%",
  "/images/universities/ghent.jpg": "center 20%",
};

/** Render the same licensed campus photo throughout the catalogue. */
export function CampusImage(props: ImageProps) {
  if (typeof props.src === "string" && !props.src.trim()) {
    return <div className="absolute inset-0 grid place-items-center bg-subtle text-ink-muted" role="img" aria-label="Photograph not yet available"><span className="text-xs font-medium">Photo not yet available</span></div>;
  }
  const focalPoint = typeof props.src === "string" ? landmarkFocalPoints[props.src] : undefined;
  return <Image {...props} alt={props.alt} style={focalPoint ? { objectPosition: focalPoint, ...props.style } : props.style} />;
}
