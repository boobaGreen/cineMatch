import React, { useEffect, useRef } from 'react';

/**
 * Textarea compatta che si adatta automaticamente all'altezza del testo,
 * così le note su mobile restano sempre leggibili senza tagli né scroll interno.
 */
export default function AutoTextarea({
  defaultValue = '',
  className = '',
  onBlur,
  placeholder = '',
  rows = 1,
}) {
  const ref = useRef(null);

  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(() => {
    resize();
  }, [defaultValue]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      defaultValue={defaultValue}
      onInput={resize}
      onBlur={onBlur}
      placeholder={placeholder}
      className={`overflow-hidden leading-snug ${className}`}
    />
  );
}
