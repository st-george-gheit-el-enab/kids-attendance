import * as React from 'react';

/**
 * The one typography layer (his ask, 7 Dec 2026).
 *
 * The screens had hundreds of hand-written font sizes and weights: 622 fontSize and 353
 * fontWeight in .tsx, in eight near-identical sizes (10.5, 11, 12, 12.5, 13, 13.5, 14, 14.5 ...).
 * This component is the one place a screen says how big and how heavy a piece of text is.
 *
 * The scale is taken from the sizes the app already uses, so moving a screen onto it changes
 * nothing you can see. Nothing is emitted for a step you leave out, so a class like att-sub keeps
 * supplying its own weight.
 *
 *   <Txt s={14} w={800}>اسم الأسرة</Txt>
 *   <Txt className="att-sub" s={12}>آخر تحديث</Txt>
 */
export const TXT_SIZES = [9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 18, 19, 20, 22, 24, 26] as const;
export type TxtSize = typeof TXT_SIZES[number];
export type TxtWeight = 400 | 600 | 700 | 800 | 900;

export interface TxtProps extends React.HTMLAttributes<HTMLElement> {
    /** A step on the app scale. Leave it out to keep whatever the class or the parent sets. */
    s?: TxtSize;
    /** A weight on the app scale. Leave it out to keep whatever the class or the parent sets. */
    w?: TxtWeight;
    as?: 'div' | 'span' | 'p' | 'b' | 'strong' | 'label';
    color?: string;
    style?: React.CSSProperties;
    children?: React.ReactNode;
}

export function Txt({ s, w, as = 'div', color, style, children, ...rest }: TxtProps) {
    const Tag = as as any;
    const own: React.CSSProperties = {};
    if (s !== undefined) own.fontSize = s;
    if (w !== undefined) own.fontWeight = w;
    if (color) own.color = color;
    return <Tag {...rest} style={{ ...own, ...(style || {}) }}>{children}</Tag>;
}
