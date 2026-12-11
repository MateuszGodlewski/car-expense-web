export const environment = {
  apiBaseUrl: 'https://api.example.com',
  oidc: {
    authority: 'https://auth.example.com/realms/carexpense',
    clientId: 'carexpense-web',
    scope: 'openid profile email',
    responseType: 'code',
    silentRenew: true,
    useRefreshToken: true
  }
};
