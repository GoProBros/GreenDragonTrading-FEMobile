/**
 * CustomTabBar — glass-morphism bottom tab bar for MainNavigator.
 */

import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, Text, LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightCallbackContext, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { Primary, Neutral, Semantic, Gradients, darkColors } from '@/constants';
import { useTheme } from '@/context';
import { useNotifications } from '@/context';
import {
  DashboardIcon,
  AIIcon,
  GroupHubIcon,
  DashboardIconV2,
} from './tabIcons';

export const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { unreadCount, unreadDirectCount } = useNotifications();
  const totalGroupHubUnread = unreadCount + unreadDirectCount;
  const setTabBarHeight = React.useContext(BottomTabBarHeightCallbackContext);
  const bottomPadding =
    Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 0) +
    (Platform.OS === 'android' ? 8 : 0);

  const handleLayout = React.useCallback(
    (e: LayoutChangeEvent) => {
      setTabBarHeight?.(e.nativeEvent.layout.height);
    },
    [setTabBarHeight],
  );

  return (
    <View style={styles.tabBarContainer} onLayout={handleLayout}>
      <LinearGradient
        colors={colors.gradientTabBar}
        style={[styles.tabBarGradient, { borderTopColor: colors.borderFaint, paddingBottom: bottomPadding }]}
      >
        {/* Top border glow */}
        <LinearGradient
          colors={[Primary[500], 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topGlow}
        />

        <View style={styles.tabBarContent}>
          {state.routes.map((route, index: number) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({ type: 'tabLongPress', target: route.key });
            };

            // Special handling for AI, Dashboard, GroupHub center buttons
            if (route.name === 'AI' || route.name === 'Dashboard' || route.name === 'GroupHub') {
              const isAI = route.name === 'AI';
              const isDashboard = route.name === 'Dashboard';
              const isGroupHub = route.name === 'GroupHub';

              let gradientColors: readonly [string, string];
              let IconComponent: React.ComponentType<{ focused: boolean; size: number }>;
              let backgroundSize = 44;

              if (isAI) {
                gradientColors = Gradients.dangerDeep;
                IconComponent = AIIcon;
              } else if (isDashboard) {
                gradientColors = Gradients.accentPink;
                IconComponent = DashboardIconV2;
                backgroundSize = 52;
              } else {
                gradientColors = Gradients.cyanTeal;
                IconComponent = GroupHubIcon;
                backgroundSize = 52;
              }

              return (
                <View key={index} style={styles.centerButtonWrapper}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={isFocused ? { selected: true } : {}}
                    accessibilityLabel={options.tabBarAccessibilityLabel}
                    testID={(options as { tabBarTestID?: string }).tabBarTestID}
                    onPress={onPress}
                    onLongPress={onLongPress}
                    style={styles.centerButtonContainer}
                  >
                    <View style={[styles.centerButtonOuter, isFocused && styles.centerButtonOuterActive]}>
                      {isFocused ? (
                        !isAI ? (
                          <View style={[styles.hexagonContainer, { width: backgroundSize, height: backgroundSize }]}>
                            <Svg
                              width={backgroundSize}
                              height={backgroundSize}
                              viewBox="0 0 44 44"
                              style={{ position: 'absolute' }}
                            >
                              <Defs>
                                <SvgLinearGradient
                                  id={isDashboard ? 'hexGradient' : 'rhombusGradient'}
                                  x1="0"
                                  y1="0"
                                  x2="1"
                                  y2="1"
                                >
                                  <Stop offset="0" stopColor={gradientColors[0]} />
                                  <Stop offset="1" stopColor={gradientColors[1]} />
                                </SvgLinearGradient>
                              </Defs>
                              <Path
                                d={
                                  isDashboard
                                    ? 'M22 2L38.5 12V32L22 42L5.5 32V12L22 2Z'
                                    : 'M22 4L40 22L22 40L4 22Z'
                                }
                                fill={`url(#${isDashboard ? 'hexGradient' : 'rhombusGradient'})`}
                              />
                            </Svg>
                            <View style={{ zIndex: 1 }}>
                              <IconComponent focused={isFocused} size={22} />
                            </View>
                          </View>
                        ) : (
                          <LinearGradient
                            colors={gradientColors}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.centerButtonGradient}
                          >
                            <IconComponent focused={isFocused} size={22} />
                          </LinearGradient>
                        )
                      ) : (
                        <View style={styles.centerButtonGradient}>
                          <IconComponent focused={isFocused} size={22} />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Notification badge for GroupHub */}
                  {isGroupHub && totalGroupHubUnread > 0 && (
                    <View style={styles.notifBadge}>
                      <Text style={styles.notifBadgeText}>
                        {totalGroupHubUnread > 99 ? '99+' : String(totalGroupHubUnread)}
                      </Text>
                    </View>
                  )}
                </View>
              );
            }

            // PriceBoard tab (standard)
            return (
              <TouchableOpacity
                key={index}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={(options as { tabBarTestID?: string }).tabBarTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabButton}
              >
                <View style={[styles.iconContainer, isFocused && styles.iconContainerActive]}>
                  {route.name === 'PriceBoard' && (
                    <LinearGradient
                      colors={isFocused ? Gradients.primaryTeal : ['transparent', 'transparent']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <DashboardIcon focused={isFocused} size={24} />
                    </LinearGradient>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 0,
    borderTopWidth: 0,
  },
  tabBarGradient: {
    paddingTop: 8,
    borderTopWidth: 1,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.3,
  },
  tabBarContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  iconContainerActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  centerButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
  },
  centerButtonOuter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  centerButtonOuterActive: {
    borderColor: 'transparent',
  },
  centerButtonGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hexagonContainer: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 0,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Semantic.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: darkColors.bgScreen,
    zIndex: 10,
  },
  notifBadgeText: {
    color: Neutral.white,
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 13,
  },
});
