# CarExpenseWeb

Angular frontend for the CarExpense API.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Runtime configuration

The application loads `config.json` before bootstrap. The production build therefore does not contain
environment-specific API or OIDC URLs. Deploy a `config.json` file alongside the built application
assets with this shape:

```json
{
  "apiBaseUrl": "https://api.example.com",
  "oidc": {
    "authority": "https://auth.example.com/realms/carexpense",
    "clientId": "carexpense-web",
    "scope": "openid profile email",
    "responseType": "code",
    "silentRenew": true,
    "useRefreshToken": true
  }
}
```

The login redirect and post-logout redirect are derived from `window.location.origin`. Configure that
exact origin as an allowed redirect URI and web origin in the OIDC provider. The API must allow the
same frontend origin through CORS.

The checked-in [`public/config.json`](public/config.json) contains local development values. Replace
it during deployment or mount a deployment-specific file at the same path.

## API client

With `car-expense-api` running at `http://localhost:8080`, regenerate the committed TypeScript Angular API client from its OpenAPI specification:

```bash
npm run api:generate
```

The generated files are stored in `src/app/core/api` and are included in the repository, so a backend instance is not required to build the application.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
