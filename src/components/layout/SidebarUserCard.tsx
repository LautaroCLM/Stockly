import React from 'react';
import { LogOut, SlidersHorizontal } from 'lucide-react';
import { SidebarTooltip } from './SidebarTooltip';

interface SidebarUserCardProps {
  displayName: string;
  avatarInitials: string;
  userEmail?: string;
  /** Menú contraído: avatar y botones apilados, sin nombre ni email. */
  compact: boolean;
  /** Flecha para contraer o expandir el menú, arriba del avatar (solo en PC). */
  collapseToggle?: React.ReactNode;
  isPreferencesActive: boolean;
  onOpenPreferences: () => void;
  onSignOut?: () => void;
}

const iconButton = 'p-1.5 rounded-md transition-colors';

/** Pie del menú lateral: quién usa la app, acceso a sus preferencias y cierre de sesión. */
export const SidebarUserCard: React.FC<SidebarUserCardProps> = ({
  displayName,
  avatarInitials,
  userEmail,
  compact,
  collapseToggle,
  isPreferencesActive,
  onOpenPreferences,
  onSignOut,
}) => {
  const avatar = (
    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary/30 to-surface-3 border border-border flex items-center justify-center text-xs font-bold text-text-primary shrink-0">
      {avatarInitials}
    </div>
  );

  const preferencesButton = (
    <button
      type="button"
      onClick={onOpenPreferences}
      className={`${iconButton} ${
        isPreferencesActive ? 'text-primary bg-primary/10' : 'text-text-muted hover:text-text-primary hover:bg-surface-3'
      }`}
      title={compact ? undefined : 'Mis preferencias'}
      aria-label="Mis preferencias"
    >
      <SlidersHorizontal size={15} />
    </button>
  );

  const signOutButton = onSignOut && (
    <button
      type="button"
      onClick={onSignOut}
      className={`${iconButton} text-text-muted hover:text-danger hover:bg-surface-3`}
      title={compact ? undefined : 'Cerrar sesión'}
      aria-label="Cerrar sesión"
    >
      <LogOut size={15} />
    </button>
  );

  if (compact) {
    return (
      <div className="py-3 border-t border-border shrink-0 bg-surface/50 flex flex-col items-center gap-1">
        {collapseToggle}
        <SidebarTooltip label={userEmail ? `${displayName} · ${userEmail}` : displayName} enabled>
          <div className="mb-1">{avatar}</div>
        </SidebarTooltip>
        <SidebarTooltip label="Mis preferencias" enabled>{preferencesButton}</SidebarTooltip>
        {signOutButton && <SidebarTooltip label="Cerrar sesión" enabled>{signOutButton}</SidebarTooltip>}
      </div>
    );
  }

  return (
    <div className="p-3 border-t border-border shrink-0 bg-surface/50">
      {collapseToggle}
      <div className="flex items-center justify-between gap-1 p-2 rounded-lg bg-surface-2/60 border border-border/60">
        <div className="flex items-center gap-2.5 min-w-0">
          {avatar}
          <div className="flex flex-col min-w-0 whitespace-nowrap">
            <span className="text-xs font-medium text-text-primary truncate" title={displayName}>
              {displayName}
            </span>
            <span className="text-[10px] text-text-muted truncate">{userEmail || 'Sesión activa'}</span>
          </div>
        </div>

        <div className="flex items-center shrink-0">
          {preferencesButton}
          {signOutButton}
        </div>
      </div>
    </div>
  );
};
