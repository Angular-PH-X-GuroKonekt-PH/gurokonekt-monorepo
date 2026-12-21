export const environment = {
  production: false,
  /** Same API as the web app's default (test) environment. */
  apiUrl: 'https://test-api.gurokonekt.com/api',
  /** Web app origin; email links (e.g. verify-email) open here. */
  webAppUrl: 'https://test-portal.gurokonekt.com',
  landingPageUrl: 'https://gurokonekt.com',
  google: {
    /** Web OAuth client ID (public). Google issues ID tokens for this audience on Android. */
    serverClientId: '756426391318-o8q58l4co27d61gn2gaf485n5ppmhqo0.apps.googleusercontent.com',
    /** iOS OAuth client ID (public). Empty disables Google sign-up on iOS. */
    iosClientId: '',
  },
};
