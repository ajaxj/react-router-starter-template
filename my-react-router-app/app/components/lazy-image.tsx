import { useEffect, useRef, useState } from "react";

type LazyImageProps = {
    src: string;
    alt: string;
    className?: string;
    imgClassName?: string;
    loading?: "lazy" | "eager";
};

export default function LazyImage({
    src,
    alt,
    className = "",
    imgClassName = "",
    loading = "lazy",
}: LazyImageProps) {
    const [loaded, setLoaded] = useState(false);
    const imgRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
        setLoaded(false);
        const img = imgRef.current;
        if (img && img.complete && img.naturalWidth > 0) {
            setLoaded(true);
        }
    }, [src]);

    return (
        <div className={`relative h-full w-full overflow-hidden ${className}`}>
            {!loaded && (
                <div className="image-placeholder absolute inset-0" aria-hidden="true" />
            )}
            <img
                ref={imgRef}
                src={src}
                alt={alt}
                loading={loading}
                decoding="async"
                onLoad={() => setLoaded(true)}
                className={`h-full w-full object-cover transition-opacity duration-500 ease-out ${
                    loaded ? "opacity-100" : "opacity-0"
                } ${imgClassName}`}
            />
        </div>
    );
}