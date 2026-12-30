import { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore, type ToastVariant } from '../../stores/toast.store';

const VARIANT_CONFIG: Record<
  ToastVariant,
  {
    label: string;
    accent: string;
    badgeBg: string;
    badgeBorder: string;
  }
> = {
  success: {
    label: 'Success',
    accent: '#16a34a',
    badgeBg: '#f0fdf4',
    badgeBorder: '#bbf7d0',
  },
  error: {
    label: 'Error',
    accent: '#dc2626',
    badgeBg: '#fef2f2',
    badgeBorder: '#fecaca',
  },
  info: {
    label: 'Info',
    accent: '#2563eb',
    badgeBg: '#eff6ff',
    badgeBorder: '#bfdbfe',
  },
};

function ToastIcon({ variant, color }: { variant: ToastVariant; color: string }) {
  if (variant === 'success') return <CheckCircle2 size={17} style={{ color, flexShrink: 0 }} />;
  if (variant === 'error') return <AlertCircle size={17} style={{ color, flexShrink: 0 }} />;
  return <Info size={17} style={{ color, flexShrink: 0 }} />;
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);
  const [hovered, setHovered] = useState(false);

  if (toasts.length === 0) return null;

  const ordered = [...toasts].reverse();

  return (
    <>
      <style>{`
        @keyframes toastSlideIn {
          0% {
            opacity: 0.65;
            clip-path: inset(0 100% 0 0 round 12px);
          }
          100% {
            opacity: 1;
            clip-path: inset(0 0% 0 0 round 12px);
          }
        }
        @keyframes ninjaScrollRoll {
          0% {
            left: 0%;
            opacity: 1;
            transform: translateX(-50%) rotate(0deg);
          }
          85% {
            left: 100%;
            opacity: 1;
            transform: translateX(-50%) rotate(540deg);
          }
          100% {
            left: 102%;
            opacity: 0;
            transform: translateX(-50%) rotate(600deg);
          }
        }
        @keyframes toastProgress {
          from {
            transform: scaleX(1);
          }
          to {
            transform: scaleX(0);
          }
        }
      `}</style>
      <div
        aria-live="polite"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          position: 'fixed',
          top: '1.15rem',
          right: '1.15rem',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          gap: hovered ? '0.65rem' : '0px',
          maxWidth: '370px',
          width: 'calc(100vw - 2.3rem)',
          pointerEvents: 'auto',
        }}
      >
        {ordered.map((item, idx) => {
          const cfg = VARIANT_CONFIG[item.variant];
          const isStacked = !hovered && idx > 0;
          return (
            <div
              key={item.id}
              role="status"
              style={{
                pointerEvents: 'auto',
                position: 'relative',
                marginTop: idx === 0 ? 0 : hovered ? '0px' : '-64px',
                zIndex: ordered.length - idx,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '0.85rem 0.9rem 0.95rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(255, 255, 255, 0.97)',
                backdropFilter: 'blur(8px)',
                border: '1px solid #e2e8f0',
                boxShadow:
                  '0 12px 28px -6px rgba(15, 23, 42, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.08)',
                transformOrigin: 'top center',
                transform: isStacked
                  ? `scale(${1 - idx * 0.04})`
                  : 'scale(1)',
                opacity: isStacked && idx > 3 ? 0 : 1,
                transition:
                  'margin-top 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.38s ease',
                animation: idx === 0 ? 'toastSlideIn 1.25s cubic-bezier(0.22, 1, 0.36, 1) forwards' : undefined,
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9px',
                  backgroundColor: cfg.badgeBg,
                  border: `1px solid ${cfg.badgeBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ToastIcon variant={item.variant} color={cfg.accent} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: cfg.accent,
                    letterSpacing: '0.01em',
                    marginBottom: '0.12rem',
                  }}
                >
                  {cfg.label}
                </div>
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    color: '#1e293b',
                    lineHeight: 1.4,
                    wordBreak: 'break-word',
                  }}
                >
                  {item.message}
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '7px',
                  width: '24px',
                  height: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b',
                  flexShrink: 0,
                }}
              >
                <X size={13} />
              </button>

              {idx === 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    width: '10px',
                    background: 'linear-gradient(90deg, #4c1d95 0%, #8b5cf6 50%, #4c1d95 100%)',
                    borderRadius: '999px',
                    boxShadow: '0 0 10px rgba(109, 40, 217, 0.45)',
                    pointerEvents: 'none',
                    zIndex: 5,
                    animation: 'ninjaScrollRoll 1.25s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: '3px',
                  backgroundColor: cfg.accent,
                  opacity: 0.75,
                  transformOrigin: 'left center',
                  animation: 'toastProgress 3.5s linear forwards',
                }}
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
