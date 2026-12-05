import Condition from '../Common/theme/BarChartTheme/Condition';
import CandlestickChart from '../Common/theme/CandlestickChartTheme/CandlestickChart';
import FunnelChart from '../Common/theme/FunnelChartTheme/FunnelChart';
import {GaugeChart} from '../Common/theme/GaugeChartTheme/GaugeChart';
import HeatmapChart from '../Common/theme/HeatmapChartTheme/HeatmapChart';

import LineCondition from '../Common/theme/LineCharTheme/LineCondition';
import PieCharts from '../Common/theme/PieCharts';
import RadarChart from '../Common/theme/RadarChart';
import ScatterCharts from '../Common/theme/ScatterCharts';

const themeMap = {
  themeOne: Condition,
  themeTwo: PieCharts,
  themeThree: LineCondition, 
  themeFour: ScatterCharts,
  themeFive: RadarChart,
  themeSix: GaugeChart,
  themeSeven: FunnelChart,
  themeEight: HeatmapChart,
  themeNine: CandlestickChart,
};

const Theme = (props) => {
  const { attributes } = props;
  const { themeStyle } = attributes;
  const SelectedComponent = themeMap[themeStyle] || Condition;

  return <SelectedComponent {...props} />;
};

export default Theme;
