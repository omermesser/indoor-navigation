// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'chevron.left': 'chevron-left',
  'chevron.up': 'expand-less',
  'chevron.down': 'expand-more',
  'magnifyingglass': 'search',
  'map': 'map',
  'qrcode.viewfinder': 'qr-code-scanner',
  'star': 'star-border',
  'star.fill': 'star',
  'person.crop.circle.fill': 'account-circle',
  'line.3.horizontal': 'menu',
  'gearshape': 'settings',
  'location.north.fill': 'near-me',
  'eye': 'visibility',
  'eye.slash': 'visibility-off',
  'checkmark': 'check',
  'checkmark.circle.fill': 'check-circle',
  'arrow.up': 'north',
  'arrow.turn.up.left': 'turn-left',
  'arrow.turn.up.right': 'turn-right',
  'arrow.right.to.line': 'arrow-forward',
  'arrow.up.arrow.down': 'swap-vert',
  'xmark': 'close',
  'building.2': 'domain',
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
