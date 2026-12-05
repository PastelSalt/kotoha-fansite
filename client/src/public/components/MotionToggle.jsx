import { useI18n } from '../../shared/i18n.jsx';
import { useMotionMode } from '../lib/motionPrefs.js';
import { CloverSprite } from './CloverSprite.jsx';

export function MotionToggle() {
  const { t } = useI18n();
  const { isFull, deviceReduces, toggle } = useMotionMode();
  const labelOn = t('motion.on');
  const labelOff = t('motion.off');
  const labelDevice = t('motion.device');
  const text = isFull
    ? (labelOn === 'motion.on' ? 'Motion on' : labelOn)
    : (labelOff === 'motion.off' ? 'Motion off' : labelOff);

  return (
    <button
      className="motion-toggle"
      type="button"
      data-motion-toggle=""
      aria-pressed={isFull}
      disabled={deviceReduces}
      title={deviceReduces ? (labelDevice === 'motion.device' ? 'Your device asks for less motion' : labelDevice) : ''}
      onClick={toggle}
    >
      <CloverSprite symbol="cl-leaf" className="cl" />
      <span data-motion-label="">{text}</span>
    </button>
  );
}
