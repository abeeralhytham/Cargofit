import { Tabs } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useT } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'

type TabRoute = { key: string; name: string }

type CustomerTabBarProps = {
  state: { index: number; routes: TabRoute[] }
  emitter: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean }
  }
  navigateToTab: (routeKey: string) => void
}

export default function CustomerTabs() {
  const t = useT()
  return (
    <Tabs
      tabBar={(props) => <CustomerTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="new-request" options={{ title: t('tabs.newRequest') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  )
}

function CustomerTabBar({ state, emitter, navigateToTab }: CustomerTabBarProps) {
  const insets = useSafeAreaInsets()
  const t = useT()

  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index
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

        if (route.name === 'new-request') {
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={t('customer.newRequestCard')}
              onPress={onPress}
              style={styles.addHit}
            >
              <View style={styles.addButton}>
                <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={colors.petrol} size={30} />
              </View>
            </Pressable>
          )
        }

        const home = route.name === 'index'
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={home ? t('tabs.home') : t('tabs.profile')}
            onPress={onPress}
            style={styles.item}
          >
            <SymbolView
              name={
                home
                  ? { ios: 'house.fill', android: 'home', web: 'home' }
                  : { ios: 'person.fill', android: 'person', web: 'person' }
              }
              tintColor={color}
              size={22}
            />
            <Text style={[styles.label, { color }]}>{home ? t('tabs.home') : t('tabs.profile')}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    start: 16,
    end: 16,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.petrol,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 8,
    paddingEnd: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 52,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  addHit: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    top: -30,
  },
  addButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
    borderWidth: 4,
    borderColor: colors.ice,
  },
})
