import React from 'react';

export function Empty({ ic, text }: { ic: React.ReactNode; text: React.ReactNode }) { return <div className="att-empty" data-testid="att-empty"><span className="att-empty-ic">{ic}</span><div>{text}</div></div>; }
