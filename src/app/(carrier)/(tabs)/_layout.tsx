import { Tabs } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

type TabRoute = { key: string; name: string }

type CarrierTabBarProps = {
  state: { index: number; routes: TabRoute[] }
  emitter: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean }
  }
  navigateToTab: (routeKey: string) => void
}

const TAB_META = {
  index: {
    label: en.tabs.home,
    icon: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  trips: {
    label: en.tabs.trips,
    icon: { ios: 'map.fill', android: 'map', web: 'map' },
  },
  browse: {
    label: en.tabs.browse,
    icon: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  },
  offers: {
    label: en.tabs.offers,
    icon: { ios: 'tag.fill', android: 'sell', web: 'sell' },
  },
  vehicles: {
    label: en.tabs.vehicles,
    icon: { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' },
  },
  profile: {
    label: en.tabs.profile,
    icon: { ios: 'person.fill', android: 'person', web: 'person' },
  },
} as const

export default function CarrierTabs() {
  return (
    <Tabs tabBar={(props) => <CarrierTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: en.tabs.home }} />
      <Tabs.Screen name="trips" options={{ title: en.tabs.trips }} />
      <Tabs.Screen name="browse" options={{ title: en.tabs.browse }} />
      <Tabs.Screen name="offers" options={{ title: en.tabs.offers }} />
      <Tabs.Screen name="vehicles" options={{ title: en.tabs.vehicles }} />
      <Tabs.Screen name="profile" options={{ title: en.tabs.profile }} />
    </Tabs>
  )
}

function CarrierTabBar({ state, emitter, navigateToTab }: CarrierTabBarProps) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index
        const meta = TAB_META[route.name as keyof typeof TAB_META]
        if (!meta) {
          return null
        }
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
            accessibilityLabel={meta.label}
            onPress={onPress}
            style={styles.item}
          >
            <SymbolView name={meta.icon} tintColor={color} size={20} />
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {meta.label}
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
