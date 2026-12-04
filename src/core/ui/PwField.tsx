import React, { useState } from 'react';
import { I } from '../i18n/icons';

type Props = {
    value: string;
    onChange: (v: string) => void;
    lang?: string;
    testid?: string;
    placeholder?: string;
    autoComplete?: string;
    maxLength?: number;
    onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    onBlur?: () => void;
    inputStyle?: React.CSSProperties;
    disabled?: boolean;
    readOnly?: boolean;
    eyeTestid?: string;
};

// Password input with a show/hide eye button at the end of the field.
// Works by mouse, touch and keyboard (Tab to the button, Enter/Space toggles).
export function PwField({ value, onChange, lang, testid, placeholder, autoComplete, maxLength, onKeyDown, onBlur, inputStyle, disabled, readOnly, eyeTestid }: Props) {
    const [show, setShow] = useState(false);
    const ar = lang === 'ar';
    const label = show ? (ar ? 'إخفاء كلمة السر' : 'Hide password') : (ar ? 'إظهار كلمة السر' : 'Show password');
    return (
        <div style={{ position: 'relative', display: 'block' }}>
            <input
                type={show ? 'text' : 'password'}
                dir="ltr"
                data-testid={testid}
                autoComplete={autoComplete}
                placeholder={placeholder}
                maxLength={maxLength}
                disabled={disabled}
                readOnly={readOnly}
                value={value}
                onChange={e => onChange(e.target.value)}
                onKeyDown={onKeyDown}
                onBlur={onBlur}
                style={{ textAlign: 'left', paddingRight: 44, ...inputStyle }}
            />
            <button
                type="button"
                data-testid={eyeTestid || (testid ? testid + '-eye' : 'pw-eye')}
                aria-label={label}
                aria-pressed={show}
                title={label}
                tabIndex={0}
                disabled={disabled}
                onClick={() => setShow(s => !s)}
                style={{ position: 'absolute', top: '50%', right: 6, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, minWidth: 32, padding: 0, border: 'none', background: 'transparent', color: 'var(--sub, #667085)', cursor: 'pointer', borderRadius: 8, lineHeight: 1 }}
            >{show ? I.eyeOff : I.eye}</button>
        </div>
    );
}
