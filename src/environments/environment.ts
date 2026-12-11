export const environment = {
  apiBaseUrl: 'http://localhost:8080',
  oidc: {
    authority: 'http://localhost:8081/realms/carexpense',
    clientId: 'carexpense-web',
    scope: 'openid profile email',
    responseType: 'code',
    silentRenew: true,
    useRefreshToken: true
  }
};
