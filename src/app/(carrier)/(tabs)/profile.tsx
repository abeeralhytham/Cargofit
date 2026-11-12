import { en } from '@/lib/i18n/en'
import { Text } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Screen } from '@/components/ui/Screen'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { text } from '@/theme/typography'

/** Signed-in profile and sign out. Editing full_name and phone comes later. */
export default function CarrierProfileScreen() {
  const { profile, session, signOut } = useAuth()

  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <Text style={text.title}>{en.profile.title}</Text>
      <Card>
        <Text style={text.heading}>{profile?.full_name}</Text>
        {profile ? <StatusBadge kind="role" value={profile.role} /> : null}
        {session?.user.email ? (
          <>
            <Text style={text.caption}>{en.profile.email}</Text>
            <Text style={text.body}>{session.user.email}</Text>
          </>
        ) : null}
        {profile?.phone ? (
          <>
            <Text style={text.caption}>{en.profile.phone}</Text>
            <Text style={text.body}>{profile.phone}</Text>
          </>
        ) : null}
      </Card>
      <Button label={en.auth.signOut} variant="secondary" onPress={() => void signOut()} />
    </Screen>
  )
}
