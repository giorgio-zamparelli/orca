// Bare expo-notifications defaults to sandbox entitlements while non-dev push-token.ts reports production, silently losing TestFlight/App Store pushes.
// Derive APNs mode from release workflow env; Expo still supplies app.json, including Fastlane version/buildNumber rewrites, for everything else.
const APS_ENVIRONMENT =
  process.env.ORCA_IOS_APS_ENVIRONMENT === 'production' ? 'production' : 'development'

// A build signed by another Apple team needs a bundle ID that team owns, and a name that tells it
// apart from the App Store app. The watch target derives its own ID and name from these.
const IOS_BUNDLE_ID = process.env.ORCA_IOS_BUNDLE_ID
const IOS_DISPLAY_NAME = process.env.ORCA_IOS_DISPLAY_NAME
const IOS_TEAM_ID = process.env.ORCA_IOS_TEAM_ID

module.exports = ({ config }) => ({
  ...config,
  // `expo run` installs a dev-client build cached for the current native fingerprint instead of
  // rebuilding; scripts/native-client.mjs populates the cache.
  buildCacheProvider: { plugin: './scripts/native-build-cache.cjs' },
  ios: {
    ...config.ios,
    ...(IOS_BUNDLE_ID ? { bundleIdentifier: IOS_BUNDLE_ID } : {}),
    ...(IOS_TEAM_ID ? { appleTeamId: IOS_TEAM_ID } : {}),
    infoPlist: {
      ...config.ios?.infoPlist,
      ...(IOS_DISPLAY_NAME ? { CFBundleDisplayName: IOS_DISPLAY_NAME } : {})
    },
    entitlements: { ...config.ios?.entitlements, 'aps-environment': APS_ENVIRONMENT }
  },
  plugins: (config.plugins ?? []).map((plugin) =>
    plugin === 'expo-notifications'
      ? [
          'expo-notifications',
          {
            enableBackgroundRemoteNotifications: true,
            mode: APS_ENVIRONMENT,
            icon: './assets/notification-icon.png'
          }
        ]
      : plugin
  )
})
