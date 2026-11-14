import { Tabs } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useT } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

type TabRoute = { key: string; name: string }

type CarrierTabBarProps = {
  state: { index: number; routes: TabRoute[] }
  emitter: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean }
  }
  navigateToTab: (routeKey: string) => void
}

const TAB_ICONS = {
  index: { ios: 'house.fill', android: 'home', web: 'home' },
  trips: { ios: 'map.fill', android: 'map', web: 'map' },
  browse: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  offers: { ios: 'tag.fill', android: 'sell', web: 'sell' },
  vehicles: { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' },
  profile: { ios: 'person.fill', android: 'person', web: 'person' },
} as const

const TAB_LABEL_KEYS = {
  index: 'tabs.home',
  trips: 'tabs.trips',
  browse: 'tabs.browse',
  offers: 'tabs.offers',
  vehicles: 'tabs.vehicles',
  profile: 'tabs.profile',
} as const

export default function CarrierTabs() {
  const t = useT()
  return (
    <Tabs tabBar={(props) => <CarrierTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="trips" options={{ title: t('tabs.trips') }} />
      <Tabs.Screen name="browse" options={{ title: t('tabs.browse') }} />
      <Tabs.Screen name="offers" options={{ title: t('tabs.offers') }} />
      <Tabs.Screen name="vehicles" options={{ title: t('tabs.vehicles') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  )
}

function CarrierTabBar({ state, emitter, navigateToTab }: CarrierTabBarProps) {
  const insets = useSafeAreaInsets()
  const t = useT()

  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index
        const icon = TAB_ICONS[route.name as keyof typeof TAB_ICONS]
        const labelKey = TAB_LABEL_KEYS[route.name as keyof typeof TAB_LABEL_KEYS]
        if (!icon || !labelKey) {
          return null
        }
        const label = t(labelKey)
        const color = focused ? colors.lime : '#FFFFFF'

        function onPress() {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          })
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key)
          }
        }

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            style={styles.item}
          >
            <SymbolView name={icon} tintColor={color} size={20} />
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    start: 12,
    end: 12,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.petrol,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 2,
    paddingEnd: 2,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 52,
    paddingHorizontal: 1,
  },
  label: {
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
  },
})
