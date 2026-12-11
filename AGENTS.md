You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## Project Context (`car-expense-web`)

- **Domain:** Web client for **CarExpense** – a platform for tracking vehicle fuel consumption, maintenance costs, repairs, insurance, and Total Cost of Ownership (TCO).
- **Backend Integration:** Communicates via REST API with `car-expense-api` (Spring Boot). Prefer strongly typed DTO interfaces matching OpenAPI specifications.
- **API Client Generation:** With `car-expense-api` running at `http://localhost:8080`, run `npm run api:generate` to regenerate the committed TypeScript Angular client in `src/app/core/api`.
- **Authentication:** Keep OIDC integration in `src/app/core/auth/` (`auth.interceptor.ts`, `auth.guard.ts`, and `auth.service.ts`). Use `AuthService` signals (`isAuthenticated`, `userName`) and methods (`login`, `logout`) in components instead of injecting `OidcSecurityService` directly.
- **Vehicle State:** Use `VehicleContextService` in `src/app/core/state/` for active vehicle selection and vehicle-list state.
- **Feature Structure:** Keep feature-specific UI in `src/app/features/`; the Garage feature lives in `src/app/features/garage/`.
- **Styling & UI:** Use **Tailwind CSS** utility classes for layout and spacing, paired with Angular Material for complex UI widgets (tables, datepickers, dialogs, charts).
- **Internationalization (i18n):** Use **Transloco** for all user-facing text. Never hardcode Polish or English UI labels directly in HTML templates or TypeScript files – always add translation keys to `en.json` and `pl.json`.
- **Financial & Measurement Formatting:** Always format monetary amounts, fuel volume (liters), and odometer readings consistently using locale-aware pipes or formatters.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

## Git & Verification

- Follow Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`, `refactor:`).
- Always verify changes by running `npm run build` and `npm test` before finishing a task.
