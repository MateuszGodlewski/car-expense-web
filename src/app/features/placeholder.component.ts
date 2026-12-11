import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  template: `
    <section class="p-8">
      <h2 class="text-2xl font-bold">{{ titleKey | transloco }}</h2>
      <p class="mt-2 text-slate-600">{{ 'placeholder.description' | transloco }}</p>
    </section>
  `,
  imports: [TranslocoPipe]
})
export class PlaceholderComponent {
  protected readonly titleKey = inject(ActivatedRoute).snapshot.data['titleKey'] as string;
}
