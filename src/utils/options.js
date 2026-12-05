import { __ } from '@wordpress/i18n';

export const generalStyleTabs = [
	{ name: 'general', title: __( 'General', 'b-chart' ) },
	{ name: 'style', title: __( 'Style', 'b-chart' ) },
];

// ThemeOptions Option
export const themeOptions = [
	{ label: 'Bar Chart', value: 'themeOne' },
	{ label: 'Pie Chart', value: 'themeTwo' },
	{ label: 'Line Chart', value: 'themeThree' },
	{ label: 'Scatter Chart', value: 'themeFour' },
	{ label: 'Radar Chart', value: 'themeFive' },
	{ label: 'Gauge Chart', value: 'themeSix' },
	{ label: 'Funnel Chart', value: 'themeSeven' },
	{ label: 'Heatmap Chart', value: 'themeEight' },
	{ label: 'Candlestick Chart', value: 'themeNine' },
];
// BarChat Option
export const barChartType = [
	{ label: 'Column ', value: 'column' },
	{ label: 'Grouped ', value: 'grouped' },
	{ label: 'Stacked ', value: 'stacked' },
];
// BarChat Option
export const barChartOptions = [
	{ label: 'Vertical', value: 'vertical' },
	{ label: 'Horizontal', value: 'horizontal' },
];
// BarChat "Value Format"
export const barChartValueFormat = [
	{ label: 'Number', value: 'number' },
	{ label: 'Percent (%)', value: 'percent' },
];

export const pieChartValueFormat = [
	{ label: 'Inside', value: 'inside' },
	{ label: 'Outside', value: 'outside' },
];

export const pieValueDisplayOptions = [
	{ label: 'Number', value: 'number' },
	{ label: 'Percentage', value: 'percentage' }
];

// LineChat Option
export const lineChartType = [
	{ label: 'Simple', value: 'simple' },
	{ label: 'Multi', value: 'multi' },
];
export const lineChartStyle = [
	{ label: 'Solid', value: 'solid' },
	{ label: 'Dashed', value: 'dashed' },
	{ label: 'Dotted', value: 'dotted' },
];
export const curveType = [
	{ label: 'Linear', value: 'linear' },
	{ label: 'Smooth', value: 'smooth' },
	{ label: 'Step', value: 'step' },
];
export const pointStyle = [
	{ label: 'Circle', value: 'circle' },
	{ label: 'Square', value: 'square' },
	{ label: 'Triangle', value: 'triangle' },
	{ label: 'Plus', value: 'plus' },
	{ label: 'Star', value: 'star' },
	{ label: 'None', value: 'none' },
];
export const fillAreaType = [
	{ label: 'None', value: 'none' },
	{ label: 'Start - Fill To Bottom', value: 'start' },
	{ label: 'End - Fill To Top', value: 'end' },
	{ label: 'Between - Fill Between', value: 'between' },
];
export const singleFillAreaType = [
	{ label: 'None', value: 'none' },
	{ label: 'Start - Fill To Bottom', value: 'start' },
	{ label: 'End - Fill To Top', value: 'end' },
];

export const scatterPointStyle = [
	{ label: 'Circle', value: 'circle' },
	{ label: 'Square', value: 'square' },
	{ label: 'Triangle', value: 'triangle' },
	{ label: 'Plus', value: 'plus' },
	{ label: 'Star', value: 'star' },
	{ label: 'Diamond', value: 'diamond' },
];

export const radarPointStyle = [
	{ label: 'Circle', value: 'circle' },
	{ label: 'Square', value: 'square' },
	{ label: 'Triangle', value: 'triangle' },
	{ label: 'Star', value: 'star' },
];

// GaugeChart Option
export const gaugeChartType = [
	{ label: 'Full', value: 'full' },
	{ label: 'Half', value: 'half' },
	{ label: 'Quarter', value: 'quarter' },
	{ label: 'Semi Circular', value: 'semicircular' },
];
// GaugeChart Option
export const needleStyle = [
	{ label: 'Line', value: 'line' },
	{ label: 'Arrow', value: 'arrow' },
	{ label: 'Triangle', value: 'triangle' },
];
// GaugeChart Option
export const showValue = [
	{ label: 'Inside Gauge', value: 'inside' },
	{ label: 'Below Gauge', value: 'below' },
];

//GaugeChart Label Format
export const gaugeChartValueFormat = [
	{ label: 'Number', value: 'number' },
	{ label: 'Percentage', value: 'percentage' },
	{ label: 'Currency', value: 'currency' },
];

// HeatmapChart Option
export const cellShape = [
	{ label: 'Square', value: 'square' },
	{ label: 'Circle', value: 'circle' },
	{ label: 'Rounded', value: 'rounded' },
];
export const colorScale = [
	{ label: 'Sequential', value: 'sequential' },
	{ label: 'Diverging', value: 'diverging' },
	{ label: 'Custom', value: 'custom' },
];
export const heatmapValueFormat = [
	{ label: 'Number', value: 'number' },
	{ label: 'Percent (%)', value: 'percent' },
];

// ThemePreview
export const themePreview = [
  {
    label: "Bar Chart",
    value: "themeOne",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/10/image.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Pie Chart",
    value: "themeTwo",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Line Chart",
    value: "themeThree",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Scatter Chart",
    value: "themeFour",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Radar Chart",
    value: "themeFive",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Gauge Chart",
    value: "themeSix",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Funnel Chart",
    value: "themeSeven",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Heatmap Chart",
    value: "themeEight",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
  {
    label: "Candlestick Chart",
    value: "themeNine",
    img: "https://templates.bplugins.com/wp-content/uploads/2025/09/horizantal.png",
    height: "auto",
    width: "160px",
  },
];
