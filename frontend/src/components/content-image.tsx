'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { imagePlaceholders } from '@/lib/image-placeholders';

export default function ContentImage({ src, alt, fallback = imagePlaceholders.services, onError, ...props }: ImageProps & { fallback?: string }) {
  const [failedSource, setFailedSource] = useState<ImageProps['src']>();
  const source = !src || src === failedSource ? fallback : src;
  return <Image {...props} alt={alt} src={source} onError={event => {
    if (source !== fallback) setFailedSource(src);
    onError?.(event);
  }} />;
}
