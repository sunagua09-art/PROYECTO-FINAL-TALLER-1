import { Component, input } from '@angular/core';
import { NavigationMenuGroup } from '../../../core/models/library.models';

@Component({
  selector: 'app-module-card',
  templateUrl: './module-card.component.html'
})
export class ModuleCardComponent {
  readonly group = input.required<NavigationMenuGroup>();
}