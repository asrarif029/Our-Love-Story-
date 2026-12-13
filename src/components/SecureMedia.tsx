import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authFetch } from '../lib/firebase.ts';

export function useSecureMediaUrl(src: string | undefined): {
  resolvedUrl: string;
  loading: boolean;
  failed: boolean;
} {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!src) {
      setResolvedUrl('');
      setFailed(true);
      return;
    }

    if (!src.startsWith('/api/media/')) {
      setResolvedUrl(src);
      setLoading(false);
      setFailed(false);
      return;
    }

    let cancelled = false;
    let createdObjectUrl = '';
    setLoading(true);
    setFailed(false);

    authFetch(src)
      .then(async (res) => {
        if (!res.ok) throw new Error('Media load failed');
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        createdObjectUrl = URL.createObjectURL(blob);
        setResolvedUrl(createdObjectUrl);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [src]);

  return { resolvedUrl, loading, failed };
}

interface SecureImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SecureImage({ src, alt, className = '', fallbackTitle }: SecureImageProps) {
  const { resolvedUrl, loading, failed } = useSecureMediaUrl(src);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (failed || imgError || (!loading && !resolvedUrl)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#3B202D] via-[#2A1620] to-[#1A0E14] text-[#E7A6B9]/70 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Heart className="w-7 h-7 mb-2 text-[#D4AF70]/70" strokeWidth={1.5} />
        <span className="font-serif text-base text-[#F4E9E9]/85">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  if (loading && !resolvedUrl) {
    return (
      <div
        className={`animate-pulse bg-[#3B202D]/60 ${className}`}
        aria-label={`Loading ${alt}`}
      />
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={className}
    />
  );
}
