/**
 * An enum representing the variables that can be used in an SVG template.
 */
enum SvgVar {
  Width = '{{WIDTH}}',
  Height = '{{HEIGHT}}',
  InnerWidth = '{{INNER_WIDTH}}',
  InnerHeight = '{{INNER_HEIGHT}}',
  BgColor = '{{BG_COLOR}}',
  BorderColor = '{{BORDER_COLOR}}',
  Defs = '{{DEFS}}',
  Content = '{{CONTENT}}',

  OffsetX = '{{OFFSET_X}}',
  OffsetY = '{{OFFSET_Y}}',
  StartY = '{{START_Y}}',
  EndY = '{{END_Y}}',
  LineX2 = '{{LINE_X2}}',
  DividerColor = '{{DIVIDER_COLOR}}',

  GradientId = '{{GRADIENT_ID}}',
  Stops = '{{STOPS}}',

  PillWidth = '{{PILL_WIDTH}}',
  PillBg = '{{PILL_BG}}',
  PillBorder = '{{PILL_BORDER}}',
  PillTextColor = '{{PILL_TEXT_COLOR}}',

  Period = '{{PERIOD}}',
  StartDate = '{{STARTDATE}}',
  EndDate = '{{ENDDATE}}',
  Title = '{{TITLE}}',
  TitleY = '{{TITLE_Y}}',
  Subtitle = '{{SUBTITLE}}',
  Location = '{{LOCATION}}',
  Type = '{{TYPE}}',
  Label = '{{LABEL}}',
  LabelX = '{{LABEL_X}}',

  Icons = '{{ICONS}}',
  IconPath = '{{ICON_PATH}}',
  IconColor = '{{ICON_COLOR}}',
}

export default SvgVar;