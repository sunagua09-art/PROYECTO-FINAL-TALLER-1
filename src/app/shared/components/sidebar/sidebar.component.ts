import { Component, inject, input, output } from '@angular/core';
import type { NavigationMenuGroup, NavigationProcess } from '../../../core/models/library.models';
import { LanguageService } from '../../../core/services/language.service';
import { menuLabelKey, processLabelKey } from '../../data/menu.data';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html'
})
export class SidebarComponent {
  readonly language = inject(LanguageService);
  readonly open = input(false);
  readonly authenticated = input(false);
  readonly menus = input<NavigationMenuGroup[]>([]);
  readonly loading = input(false);
  readonly error = input('');
  readonly selectedProcessId = input<number | null>(null);
  readonly closeMenu = output<void>();
  readonly processSelected = output<NavigationProcess>();

  menuLabel(nombre: string): string {
    const key = menuLabelKey(nombre);
    return key ? this.language.text(key) : nombre;
  }

  processLabel(process: NavigationProcess): string {
    const key = processLabelKey(process.enlace, process.nombre);
    return key ? this.language.text(key) : process.nombre;
  }
}