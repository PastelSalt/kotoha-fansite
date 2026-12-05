import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Calendar,
  CalendarDays,
  CalendarHeart,
  ChartColumn,
  Check,
  CircleAlert,
  CirclePlay,
  Clock,
  Crown,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  History,
  ImagePlus,
  Images,
  Info,
  KeyRound,
  Languages,
  Layers,
  LayoutDashboard,
  Link,
  Loader,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MousePointerClick,
  Newspaper,
  Pencil,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  UserRound,
  UserRoundCog,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useI18n } from '../../shared/i18n.jsx';

const ICONS = {
  archive: Archive,
  'archive-restore': ArchiveRestore,
  'arrow-right': ArrowRight,
  calendar: Calendar,
  'calendar-days': CalendarDays,
  'calendar-heart': CalendarHeart,
  'chart-column': ChartColumn,
  check: Check,
  'circle-alert': CircleAlert,
  'circle-play': CirclePlay,
  clock: Clock,
  crown: Crown,
  'disc-3': Disc3,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  globe: Globe,
  history: History,
  'image-plus': ImagePlus,
  images: Images,
  info: Info,
  'key-round': KeyRound,
  languages: Languages,
  layers: Layers,
  'layout-dashboard': LayoutDashboard,
  link: Link,
  loader: Loader,
  'log-in': LogIn,
  'log-out': LogOut,
  'map-pin': MapPin,
  menu: Menu,
  'mouse-pointer-click': MousePointerClick,
  newspaper: Newspaper,
  pencil: Pencil,
  plus: Plus,
  'shield-check': ShieldCheck,
  'sliders-horizontal': SlidersHorizontal,
  smartphone: Smartphone,
  sparkles: Sparkles,
  sun: Sun,
  timer: Timer,
  'trash-2': Trash2,
  trophy: Trophy,
  upload: Upload,
  'user-plus': UserPlus,
  'user-round': UserRound,
  'user-round-cog': UserRoundCog,
  users: Users,
  'user-x': UserX,
  x: X,
};

export function AdminIcon({ name }) {
  const Cmp = ICONS[name] || Info;
  return <Cmp className="lucide" aria-hidden="true" />;
}

export function AdminClover({ variant = '', className = '' }) {
  const cls = ['cl', variant && `cl--${variant}`, className].filter(Boolean).join(' ');
  return (
    <svg className={cls} aria-hidden="true" focusable="false">
      <use href="/assets/svg/v2-sprite.svg#cl-leaf" />
    </svg>
  );
}

export function Sticker({ children, small = false, pink = false }) {
  const cls = ['sticker', small && 'sticker--sm', pink && 'sticker--pink'].filter(Boolean).join(' ');
  return (
    <span className={cls}>
      <AdminClover variant="white" />
      <span>{children}</span>
    </span>
  );
}

export function StateBox({ text, kind = 'empty', small = false, action = null }) {
  const cls = ['state', small && 'state--small', kind === 'error' && 'state--error'].filter(Boolean).join(' ');
  return (
    <div className={cls} role={kind === 'error' ? 'alert' : undefined}>
      {kind === 'error' ? <AdminIcon name="circle-alert" /> : <AdminClover variant={small ? '' : 'pink'} />}
      <p>{text}</p>
      {action}
    </div>
  );
}

export function StatusPill({ status }) {
  const { t } = useI18n();
  return <span className={`pill pill--${status}`}>{t(`common.${status}`)}</span>;
}

export function PageHead({ titleKey, hintKey, actions = null }) {
  const { t } = useI18n();
  return (
    <div className="page-head">
      <div className="page-head__text">
        <h1><Sticker>{t(titleKey)}</Sticker></h1>
        {hintKey && <p>{t(hintKey)}</p>}
      </div>
      {actions && <div className="toolbar">{actions}</div>}
    </div>
  );
}
