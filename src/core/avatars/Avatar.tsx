import React from 'react';
import { avatarUrl, poolFor, resolveIndex, type AvatarRole, type AvatarSize } from './index';
import { AVATAR_FILES } from './manifest';

/**
 * A person's avatar. Draws the approved art when the role/gender pool exists and
 * falls back to the first letter on the class colour, exactly like before, when it
 * does not (or the image fails to load).
 */
export function Avatar(props: {
    name: string;
    role: AvatarRole;
    sex?: string | null;
    stage?: string | null;
    pool?: string | null;
    seed: string;
    chosen?: number | null;
    size?: AvatarSize;
    px: number;
    color?: string;
    className?: string;
    style?: React.CSSProperties;
    title?: string;
}) {
    const { name, role, sex, stage, pool: poolProp, seed, chosen, size = '96', px, color, className, style, title } = props;
    const pool = (poolProp && AVATAR_FILES[poolProp] && AVATAR_FILES[poolProp].length) ? poolProp : poolFor(role, sex, stage);
    const idx = resolveIndex(pool, seed, chosen);
    const url = avatarUrl(pool, idx, size);
    const [bad, setBad] = React.useState(false);
    const letter = String(name || ' ').trim().charAt(0) || ' ';
    const base: React.CSSProperties = { width: px, height: px, fontSize: Math.round(px * 0.4), background: color || 'var(--navy)', ...style };
    if (!url || bad) {
        return <div className={'att-avatar ' + (className || '')} style={base} title={title}>{letter}</div>;
    }
    return <img
        className={'att-avatar att-avatar-img ' + (className || '')}
        src={url}
        width={px}
        height={px}
        alt={name}
        title={title || name}
        loading="lazy"
        decoding="async"
        style={{ ...base, background: 'transparent', objectFit: 'cover', padding: 0 }}
        onError={() => setBad(true)}
    />;
}
