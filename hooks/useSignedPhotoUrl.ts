import { useEffect, useState } from 'react';
import { getSignedSymptomPhotoUrl } from '../lib/supabase';

export function useSignedPhotoUrl(photoPath: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!photoPath) {
      setUrl(null);
      return;
    }
    getSignedSymptomPhotoUrl(photoPath)
      .then((signed) => {
        if (active) setUrl(signed);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [photoPath]);

  return url;
}
