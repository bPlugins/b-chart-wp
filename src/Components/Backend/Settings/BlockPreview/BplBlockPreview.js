import { Button, ToolbarGroup } from '@wordpress/components';
import './style.scss';
const BplBlockPreview = ({ options, value, onChange, premiumProps }) => {
  const { isPremium } = premiumProps || {};

  //pro theme value array
  const proValues = [
    // 'themeOne',
    // 'themeTwo',
    // 'themeThree',
    // 'themeFour',
    // 'themeFive',
    // 'themeSix',
    // 'themeSeven',
    // 'themeEight',
    // 'themeNine',
  ];

  // Must render as a ToolbarGroup so it inherits the block toolbar's own metrics
  // (48px min-height, 6px side padding, right-hand separator). A plain <div> here
  // is skipped by the toolbar's `> .components-toolbar-group` rules, which is what
  // left this group out of line with its neighbours.
  //
  // Class names are deliberately bpbcb-prefixed: bpl-tools ships its own
  // BplBlockPreview component using .bPlBlockPreviewWrapper / .bPl-previewBtn /
  // .bPl-activeBtn, and its stylesheet lands in this bundle through the shared
  // Components barrel. Reusing those names meant its full-height #146EF5 fill was
  // painted under our pill, and the toolbar's white focus inset showed up on the seam.
  return (
    <ToolbarGroup className="bpbcbTypeSwitcher">
      {options?.map((theme, idx) => {
        const isPro = proValues.includes(theme.value);
        const isActive = value === theme.value;

        return (
          <Button key={idx} className={`bpbcbTypeSwitcher-btn ${isActive ? 'bpbcbTypeSwitcher-btn--active' : ''}`} onClick={() => onChange(theme.value)}>
            {theme.label}
            {isPro && !isPremium && <span className={isActive ? 'bpbcbTypeSwitcher-proActive' : 'bpbcbTypeSwitcher-pro'}>Pro</span>}
          </Button>
        );
      })}
    </ToolbarGroup>
  );
};

export default BplBlockPreview;
