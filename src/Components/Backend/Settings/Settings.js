import { InspectorControls, BlockControls } from '@wordpress/block-editor';
import { TabPanel } from '@wordpress/components';
import { tabController } from '../../../../../bpl-tools/utils/functions';
import { generalStyleTabs, themePreview } from '../../../utils/options';
import General from './General/General';
import Style from './Style/Style';
import { updateStyle } from '../../../utils/functions';
import { allStyles } from '../../../utils/style';
import BplBlockPreview from '../../Backend/Settings/BlockPreview/BplBlockPreview';
// Imported from its own file, not the ProControls index, so no other Pro control is bundled.
import AdvertiseCard from '../../../../../bpl-tools/ProControls/AdvertiseCard';
import { pricingUrl } from '../../../utils/data';

const Settings = ({ attributes, setAttributes, activeIndex, device, isLiveData = false, hasLiveData = false }) => {
  const { themeStyle } = attributes;

  return (
    <>
      <InspectorControls>
        <TabPanel className="bPlTabPanel wp-block-bpbcb-b-chart" activeClass="activeTab" tabs={generalStyleTabs} onSelect={tabController}>
          {(tab) => (
            <>
              {'general' === tab.name && <General attributes={attributes} setAttributes={setAttributes} activeIndex={activeIndex} device={device} isLiveData={isLiveData} hasLiveData={hasLiveData} />}

              {'style' === tab.name && <Style attributes={attributes} setAttributes={setAttributes} device={device} />}
            </>
          )}
        </TabPanel>
        <AdvertiseCard planLink={pricingUrl} />
      </InspectorControls>

      <BlockControls>
        {/* BplBlockPreview — must stay a direct child so the toolbar treats it as a group */}
        <BplBlockPreview options={themePreview} value={themeStyle} onChange={(val) => updateStyle(val, attributes, setAttributes, allStyles)} />
      </BlockControls>
    </>
  );
};
export default Settings;
