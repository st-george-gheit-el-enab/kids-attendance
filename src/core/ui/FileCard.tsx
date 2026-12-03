import React from 'react';

// Standalone shims for the hosted kit's wrappers.
export const FileCard: React.FC<{ dir?: string; lang?: string; children?: React.ReactNode }> = ({ dir, lang, children }) => <div dir={dir} lang={lang} className="att-filecard">{children}</div>;
