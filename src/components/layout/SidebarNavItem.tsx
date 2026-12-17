import React from 'react';
import { Boxes } from 'lucide-react';
import type { NavItem } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { NAV_ICONS } from './navIcons';
import { SidebarTooltip } from './SidebarTooltip';

const DOT_COLORS: Record<NonNullable<NavItem['badgeVariant']>, string> = {
  primary: 'bg-primary',
  warning: 'bg-warning',
  accent: 'bg-accent',
  neutral: 'bg-text-muted',
};

interface SidebarNavItemProps {
  item: NavItem;
  isActive: boolean;
  /** Menú contraído: solo el ícono, con el nombre en un globito al pasar el mouse. */
  compact: boolean;
  /** Modo ultra: el fondo del activo lo dibuja la píldora elástica del menú, no el botón. */
  pill?: boolean;
  onSelect: () => void;
}

/** Un módulo del menú lateral: ícono, nombre y su indicador (en modo contraído, un punto sobre el ícono). */
export const SidebarNavItem: React.FC<SidebarNavItemProps> = ({ item, isActive, compact, pill = false, onSelect }) => {
  const IconComponent = NAV_ICONS[item.iconName] || Boxes;
  const tooltip = item.badge ? `${item.label} (${item.badge})` : item.label;

  return (
    <SidebarTooltip label={tooltip} enabled={compact}>
      <button
        type="button"
        onClick={onSelect}
        data-sound="nav"
        aria-label={compact ? tooltip : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center py-2 rounded-lg text-xs font-medium transition-all group ${
          compact ? 'justify-center px-0' : 'justify-between px-3'
        } ${pill ? 'duration-200 active:scale-[0.98]' : ''} ${
          isActive
            ? pill
              ? 'text-primary-light font-semibold'
              : 'bg-primary/10 text-primary-light font-semibold border-l-2 border-primary shadow-sm'
            : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative shrink-0">
            <IconComponent
              size={16}
              className={`transition-colors ${
                isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-secondary'
              }`}
            />
            {compact && item.badge && (
              <span
                className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ring-2 ring-surface ${
                  DOT_COLORS[item.badgeVariant || 'neutral']
                }`}
              />
            )}
          </span>
          {!compact && <span className="truncate whitespace-nowrap">{item.label}</span>}
        </div>

        {!compact && item.badge && (
          <Badge
            variant={item.badgeVariant || 'neutral'}
            size="sm"
            className="text-[10px] px-1.5 py-0 shrink-0"
          >
            {item.badge}
          </Badge>
        )}
      </button>
    </SidebarTooltip>
  );
};
